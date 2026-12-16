'use strict';

const minerRooms = (() => {
  const protocol = 'gold-vein-1';
  const validCode = /^[a-f0-9]{32}$/;
  let loadingLibrary;

  function randomCode() {
    return [...crypto.getRandomValues(new Uint8Array(16))]
      .map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  function sessionCode(key) {
    try {
      const saved = sessionStorage.getItem(key);
      if (validCode.test(saved || '')) return saved;
      const code = randomCode();
      sessionStorage.setItem(key, code);
      return code;
    } catch { return randomCode(); }
  }

  function loadLibrary() {
    if (window.Peer) return Promise.resolve();
    if (!loadingLibrary) {
      loadingLibrary = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = new URL('peerjs.min.js?v=1.5.5', location.href);
        script.onload = resolve;
        script.onerror = () => {
          script.remove();
          loadingLibrary = null;
          reject(new Error('PeerJS did not load'));
        };
        document.head.append(script);
      });
    }
    return loadingLibrary;
  }

  class Room {
    constructor({ code, guest, onStatus, onMessage }) {
      this.code = code;
      this.guest = guest;
      this.onStatus = onStatus;
      this.onMessage = onMessage;
      this.peer = null;
      this.channel = null;
      this.admitted = false;
      this.guestToken = null;
      this.generation = 0;
      this.hadConnection = false;
      this.attempts = 0;
      this.timeout = 0;
      this.retry = 0;
    }

    async connect() {
      this.close();
      const generation = this.generation;
      if (!validCode.test(this.code)) {
        this.onStatus('invalid');
        return;
      }
      this.onStatus('connecting');
      this.timeout = setTimeout(() => this.closeWithStatus('unreachable'), 12000);
      try {
        await loadLibrary();
        if (generation !== this.generation) return;
        const options = {
          host: '0.peerjs.com', port: 443, path: '/', secure: true,
          config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] },
        };
        const address = `gold-vein-${this.code}`;
        const peer = this.guest ? new window.Peer(options) : new window.Peer(address, options);
        this.peer = peer;
        peer.on('open', () => {
          if (this.peer !== peer) return;
          if (this.guest) {
            const token = sessionCode(`gold-vein.guest.${this.code}`);
            this.attach(peer.connect(address, { reliable: true, serialization: 'json', metadata: { protocol, token } }));
          } else {
            clearTimeout(this.timeout);
            this.onStatus(this.hadConnection ? 'reconnecting' : 'waiting');
          }
        });
        peer.on('connection', (channel) => {
          const { protocol: version, token } = channel.metadata || {};
          const occupied = this.channel && (!this.guestToken || token !== this.guestToken);
          if (this.peer !== peer || this.guest || version !== protocol || !validCode.test(token || '') || occupied || (this.guestToken && token !== this.guestToken)) {
            channel.on('open', () => {
              channel.send({ type: 'rejected' });
              setTimeout(() => channel.close(), 350);
            });
            return;
          }
          if (this.channel) {
            const previous = this.channel;
            this.channel = null;
            this.admitted = false;
            previous.close();
            this.onStatus('reconnecting');
          }
          this.attach(channel, token);
        });
        peer.on('disconnected', () => {
          if (this.peer !== peer) return;
          if (!this.channel?.open) this.onStatus('reconnecting');
          setTimeout(() => {
            if (this.peer === peer && peer.disconnected && !peer.destroyed) peer.reconnect();
          }, 1500);
        });
        peer.on('error', (error) => {
          if (this.peer !== peer || this.admitted) return;
          if (error.type === 'peer-unavailable') this.retryGuest('missing');
          else if (error.type !== 'disconnected' || !peer.disconnected) this.retryGuest('unreachable');
        });
      } catch {
        if (generation === this.generation) this.closeWithStatus('unreachable');
      }
    }

    attach(channel, guestToken) {
      this.channel = channel;
      if (!this.guest) {
        this.timeout = setTimeout(() => {
          if (this.channel === channel && !channel.open) {
            this.channel = null;
            channel.close();
          }
        }, 11000);
      }
      channel.on('open', () => {
        if (this.channel !== channel || this.guest) return;
        this.guestToken = guestToken;
        channel.send({ type: 'welcome', protocol });
        this.admit();
      });
      channel.on('data', (message) => {
        if (this.channel !== channel || !message || typeof message !== 'object') return;
        if (this.guest && !this.admitted) {
          if (message.type === 'welcome' && message.protocol === protocol) this.admit();
          else if (message.type === 'rejected') this.closeWithStatus('full');
          return;
        }
        if (this.admitted) this.onMessage(message);
      });
      const lost = () => {
        if (this.channel !== channel) return;
        this.channel = null;
        this.admitted = false;
        clearTimeout(this.timeout);
        channel.close();
        if (this.guest) this.retryGuest('unreachable');
        else this.onStatus(this.hadConnection ? 'reconnecting' : 'waiting');
      };
      channel.on('close', lost);
      channel.on('error', lost);
    }

    admit() {
      clearTimeout(this.timeout);
      this.admitted = true;
      this.hadConnection = true;
      this.attempts = 0;
      this.onStatus('connected');
    }

    retryGuest(message) {
      if (this.guest && this.hadConnection && this.attempts < 3) {
        this.close();
        this.onStatus('reconnecting');
        this.retry = setTimeout(() => this.connect(), 900 * ++this.attempts);
      } else {
        this.closeWithStatus(message);
      }
    }

    send(message) {
      if (!this.admitted || !this.channel?.open) return false;
      if (this.channel.dataChannel.bufferedAmount > 65536 && message.type === 'state') return false;
      this.channel.send(message);
      return true;
    }

    closeWithStatus(status) {
      this.close();
      this.onStatus(status);
    }

    close() {
      this.generation++;
      clearTimeout(this.timeout);
      clearTimeout(this.retry);
      const peer = this.peer;
      this.peer = null;
      this.channel = null;
      this.admitted = false;
      peer?.destroy();
    }
  }

  return { Room, sessionCode, validCode };
})();
