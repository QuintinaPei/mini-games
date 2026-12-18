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

    wake() {
      if (this.peer?.disconnected && !this.peer.destroyed) this.peer.reconnect();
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

  class RelayRoom {
    constructor({ code, guest, onStatus, onMessage }) {
      this.code = code;
      this.guest = guest;
      this.onStatus = onStatus;
      this.onMessage = onMessage;
      this.seq = 0;
      this.lastSeen = 0;
      this.token = sessionCode(`gold-vein.relay.${guest ? 'guest' : 'host'}.${code}`);
      this.session = randomCode();

      this.pendingInputs = [];
      this.inputId = 0;
      this.receivedId = 0;
      this.admitted = false;
      this.hadConnection = false;
      this.partner = null;

      this.generation = 0;
    }

    setStatus(status) {
      this.admitted = status === 'connected';
      this.hadConnection ||= this.admitted;
      if (this.status === status) return;
      this.status = status;
      this.onStatus(status);
    }

    async connect() {
      this.close();
      if (!validCode.test(this.code)) return this.setStatus('invalid');
      const gen = this.generation;
      this.active = true;
      this.setStatus('connecting');
      this.timeout = setTimeout(() => {
        if (gen === this.generation && !this.subscribed) this.fail();
      }, 14000);
      try {
        if (!window.mqtt) await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'mqtt.min.js?v=5.14.1';
          script.onload = resolve;
          script.onerror = reject;
          document.head.append(script);
        });
        // Only the hash is exposed to the public broker. The invitation is the secret.
        const secret = Uint8Array.from(this.code.match(/../g), b => parseInt(b, 16));
        const key = await crypto.subtle.importKey('raw', secret, 'AES-GCM', false, ['encrypt','decrypt']);
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', secret));
        if (gen !== this.generation) return;
        this.key = key;
        const topic = 'goldvein/v3/' + [...hash].map(b => b.toString(16).padStart(2,'0')).join('');
        this.out = topic + (this.guest ? '/g' : '/h');
        const incoming = topic + (this.guest ? '/h' : '/g');
        const client = this.client = window.mqtt.connect('wss://broker.emqx.io:8084/mqtt', {
          clientId: 'gv' + randomCode().slice(0,20), clean: true,
          keepalive: 12, reconnectPeriod: 1800, connectTimeout: 9000, resubscribe: false, queueQoSZero: false
        });
        client.on('error', () => {}); // close/reconnect and the deadline handle transport errors
        client.on('close', () => {
          if (gen !== this.generation) return;
          if (this.subscribed) this.started = performance.now();
          this.subscribed = false;
          if (this.hadConnection || this.status === 'waiting') this.setStatus('reconnecting');
          clearTimeout(this.timeout);
          this.timeout = setTimeout(() => {
            if (gen === this.generation && !this.subscribed) this.fail();
          }, 16000);
        });
        client.on('connect', () => client.subscribe(incoming, {qos:0}, (error, grants) => {
          if (gen !== this.generation) return;
          if (error || grants?.[0]?.qos !== 0) return this.fail();
          clearTimeout(this.timeout);
          this.subscribed = true;
          this.started = performance.now();
          if (!this.guest && !this.hadConnection) this.setStatus('waiting');
          clearInterval(this.timer);
          this.timer = setInterval(() => this.tick(), 1000);
          this.tick();
        }));
        client.on('message', (name, bytes, packet) => {
          if (gen === this.generation && name === incoming && !packet.retain && bytes.length >= 29 && bytes.length <= 32768)
            this.receive(bytes, gen);
        });
      } catch { if (gen === this.generation) this.fail(); }
    }

    fail() {
      this.close();
      this.setStatus('unreachable');
    }

    async publish(data) {
      if (!this.subscribed || !this.client?.connected) return;
      const client = this.client;
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const plain = new TextEncoder().encode(JSON.stringify({
        ...data, guest:this.guest, from:this.session, seq:++this.seq
      }));
      try {
        const body = await crypto.subtle.encrypt({name:'AES-GCM', iv}, this.key, plain);
        if (this.client !== client || !client.connected) return;
        const frame = new Uint8Array(12 + body.byteLength);
        frame.set(iv);
        frame.set(new Uint8Array(body),12);
        client.publish(this.out, frame, {qos:0,retain:false});
      } catch { if (this.client === client) this.fail(); }
    }

    async receive(bytes, gen) {
      let data;
      try {
        const raw = await crypto.subtle.decrypt({name:'AES-GCM', iv:bytes.subarray(0,12)}, this.key, bytes.subarray(12));
        data = JSON.parse(new TextDecoder().decode(raw));
      } catch { return; }
      if (gen !== this.generation || data.guest !== !this.guest || !validCode.test(data.from)) return;
      const now = performance.now();
      if (this.guest) {
        if (data.to !== this.session) return;
        if (data.full) {
          this.close();
          this.setStatus('full');
          return;
        }
        if (this.remote === data.from && data.seq <= this.lastSeq) return;
        this.remote = data.from;
        this.lastSeq = data.seq;
        this.lastSeen = now;
        this.updateGuest(data);
      } else {
        if (this.partner && data.token !== this.seat && now - this.lastSeen < 12000) {
          this.publish({to:data.from, full:true});
          return;
        }
        if (this.partner === data.from && data.seq <= this.lastSeq) return;
        this.lastSeq = data.seq;
        this.lastSeen = now;
        this.seat = data.token;
        const reply = !this.admitted || this.partner !== data.from || data.input.length;
        this.updateHost({...data, partner:data.from});
        if (reply) this.broadcast();
      }
    }

    broadcast() {
      if (this.partner && this.snapshot) this.publish({to:this.partner, snapshot:this.snapshot, ack:this.receivedId});
    }

    tick() {
      const now = performance.now();
      if (!this.subscribed) {
        if (now - this.started > 20000) this.fail();
        return;
      }
      if (this.admitted && now - this.lastSeen > 6500) this.setStatus('reconnecting');
      if (this.guest) {
        if (!this.admitted && now - Math.max(this.started,this.lastSeen) > 15000) this.setStatus('missing');
        this.publish({token:this.token, visible:!document.hidden, input:this.pendingInputs});
      }
    }

    wake() {
      if (!this.active) return;
      if (!this.client?.connected && this.client) this.connect();
      else if (this.subscribed) this.tick();
    }

    send(message) {
      if (!this.active || !this.admitted) return false;
      if (!this.guest) {
        this.snapshot = message;
        this.broadcast();
      } else {
        if (message.type !== 'presence') {
          if (this.pendingInputs.length >= 16) return false;
          this.pendingInputs.push({id:++this.inputId,message});
        }
        this.tick();
      }
      return true;
    }

    updateGuest(data) {
      this.stopOnNewRound(data.snapshot);
      this.pendingInputs = this.pendingInputs.filter(({ id }) => id > data.ack);
      this.setStatus('connected');

      if (data.snapshot) {
        this.onMessage(data.snapshot);
      }
    }

    stopOnNewRound(snapshot) {
      if (!snapshot) return;
      if (snapshot.mode !== 'playing' || snapshot.round !== this.round) this.pendingInputs = [];
      this.round = snapshot.round;
    }

    updateHost(data) {
      if (data.partner !== this.partner) {
        if (this.partner && this.admitted) this.setStatus('reconnecting');
        this.partner = data.partner;
        this.receivedId = 0;
        this.remoteVisible = undefined;
      }
      this.setStatus(this.partner ? 'connected' : this.hadConnection ? 'reconnecting' : 'waiting');
      if (!this.partner) return;
      if (this.remoteVisible !== data.visible) {
        this.remoteVisible = data.visible;
        this.onMessage({ type: 'presence', visible: data.visible });
      }
      for (const entry of data.input) {
        if (entry.id <= this.receivedId) continue;
        this.receivedId = entry.id;
        this.onMessage(entry.message);
      }
    }

    close() {
      this.generation++;
      clearInterval(this.timer);
      clearTimeout(this.timeout);
      this.subscribed = false;
      this.client?.end(true);
      this.client = null;
      this.active = false;
      this.admitted = false;
      this.pendingInputs = [];
    }
  }

  return { Room, RelayRoom, sessionCode, validCode };
})();
