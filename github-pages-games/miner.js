'use strict';

const width = 720;
const swingLimit = 1.32;
const restingLength = 26;
const gold = 'gold';
const big = 'big';
const gem = 'gem';
const rock = 'rock';
const box = 'box';
const cart = 'cart';
const amber = 'amber';
const sand = 'sand';
const ores = {
  [gold]: { name: '小金块', value: 95, size: 22, speed: 435, color: '#ffc46a' },
  [big]: { name: '大金块', value: 230, size: 33, speed: 305, color: '#ffd076' },
  [gem]: { name: '紫晶', value: 185, size: 19, speed: 530, color: '#e5a7ff' },
  [rock]: { name: '石头', value: 15, size: 31, speed: 172, color: '#aba0aa' },
  [box]: { name: '藏宝箱', value: 330, size: 25, speed: 355, color: '#ffd486' },
  [cart]: { name: '矿车', value: 280, size: 26, speed: 400, color: '#ffb67d' },
  [amber]: { name: '琥珀', value: 275, size: 23, speed: 470, color: '#ffab60' },
  [sand]: { name: '时砂晶', value: 115, seconds: 4, size: 20, speed: 520, color: '#96f6dc' },
};

const openingLevels = [
  {
    name: '浅层砂岩', time: 44, target: 260,
    hint: '先抓近处的小金块。连续捞到三件值钱货，额外奖励 65 金。',
    items: [[gold, 30, 26], [gold, 61, 25], [gold, 78, 48], [gold, 21, 59], [big, 47, 59], [gem, 62, 87], [rock, 39, 84], [rock, 82, 79]],
  },
  {
    name: '碎石坡', time: 42, target: 390,
    hint: '大金块很值钱，但收钩比紫晶慢。勾到石头可以剪绳。',
    items: [[gold, 18, 35], [gold, 54, 25], [rock, 72, 30], [big, 76, 59], [rock, 39, 53], [gem, 58, 62], [big, 23, 76], [gold, 41, 89], [rock, 56, 91]],
  },
  {
    name: '紫晶井', time: 40, target: 560,
    hint: '紫晶虽小，拉得快。用它们攒连抓奖励。',
    items: [[gem, 37, 20], [gem, 64, 28], [rock, 24, 40], [gold, 50, 46], [big, 76, 52], [gem, 20, 70], [big, 33, 78], [rock, 64, 68], [gem, 54, 84], [gold, 78, 84]],
  },
  {
    name: '废弃金库', time: 39, target: 675,
    hint: '地下埋了两个藏宝箱，每个值 330 金。',
    items: [[rock, 41, 25], [gold, 61, 21], [gold, 21, 34], [rock, 77, 37], [box, 31, 54], [gem, 52, 58], [big, 69, 59], [rock, 17, 78], [box, 52, 89], [gold, 76, 81], [gem, 39, 83]],
  },
  {
    name: '旧矿车道', time: 38, target: 820,
    hint: '矿车会来回开，每辆值 280 金。把钩放到它前面一点。',
    items: [[gold, 35, 23], [gem, 63, 25], [rock, 77, 28], [cart, 40, 46, 15, 85], [big, 22, 71], [gem, 44, 70], [box, 63, 73], [rock, 80, 72], [gold, 30, 89], [big, 77, 91]],
  },
  {
    name: '断层深处', time: 36, target: 950,
    hint: '大石头挡住了几条路线，瞄准石头两侧露出来的矿物。',
    items: [[gem, 37, 22], [rock, 53, 23], [gold, 70, 28], [rock, 23, 37], [box, 37, 48], [big, 63, 46], [rock, 77, 50], [gem, 20, 67], [gem, 55, 72], [rock, 39, 75], [box, 69, 89], [big, 26, 89], [gold, 82, 81]],
  },
  {
    name: '双轨矿巷', time: 34, target: 1120,
    hint: '两辆矿车朝相反方向开。错过一辆，瞄准另一辆。',
    items: [[gem, 42, 19], [gold, 66, 22], [cart, 27, 37, 14, 85], [rock, 17, 51], [gem, 53, 55], [box, 76, 52], [cart, 73, 68, 85, 16], [big, 22, 88], [rock, 39, 89], [box, 54, 89], [gem, 72, 90], [big, 84, 88]],
  },
  {
    name: '主金脉', time: 34, target: 1340,
    hint: '抓住藏宝箱和矿车，连抓三件再拿一笔奖励。',
    items: [[gem, 29, 26], [big, 49, 24], [rock, 68, 30], [cart, 55, 47, 13, 86], [box, 18, 66], [gem, 35, 62], [rock, 56, 62], [big, 74, 62], [gem, 82, 76], [box, 29, 87], [big, 47, 88], [box, 66, 88], [gold, 82, 92]],
  },
];

const formations = [
  { name: '矿口', extra: 0, items: [[gem, 27, 20], [gold, 48, 17], [big, 71, 22], [rock, 22, 39], ['feature', 41, 37], [gem, 65, 43], [big, 81, 44], [box, 16, 65], [gold, 35, 61], ['feature', 55, 67], [rock, 72, 66], [gem, 26, 86], [big, 46, 87], ['jackpot', 67, 88], [box, 85, 87]] },
  { name: '井字岔路', extra: 65, items: [[gold, 44, 17], [gem, 60, 18], ['feature', 28, 32], [rock, 48, 38], [big, 72, 34], [box, 21, 52], [big, 36, 54], [gem, 63, 58], ['jackpot', 83, 57], [gem, 12, 78], ['feature', 30, 83], [box, 47, 77], [big, 56, 95], [rock, 71, 79], [gem, 85, 87]] },
  { name: '单轨搬运', extra: 100, items: [[gem, 31, 18], [big, 54, 23], [gold, 74, 22], ['feature', 24, 33], [rock, 69, 41], [cart, 20, 48, 12, 88], [box, 15, 70], [gem, 32, 67], ['jackpot', 51, 65], [big, 77, 70], [gem, 89, 77], [rock, 25, 88], [box, 43, 89], ['feature', 63, 88], [big, 80, 93]] },
  { name: '晶石断层', extra: 145, items: [[rock, 37, 21], [gem, 57, 22], [big, 68, 22], [box, 24, 39], ['feature', 47, 40], ['jackpot', 76, 43], [gem, 15, 58], [big, 34, 59], [rock, 61, 57], ['feature', 85, 63], [box, 23, 82], [big, 44, 77], [gem, 57, 94], [gem, 73, 81], [box, 88, 89]] },
  { name: '双车交会', extra: 175, items: [[gem, 27, 19], ['feature', 46, 16], [big, 64, 24], [rock, 78, 29], [cart, 22, 37, 14, 84], [big, 18, 54], ['jackpot', 41, 54], [gem, 64, 49], [box, 83, 54], [cart, 71, 70, 86, 13], [gem, 14, 86], [box, 32, 88], ['feature', 50, 91], [big, 69, 89], [box, 87, 89]] },
  { name: '深层金库', extra: 235, items: [[gem, 25, 22], [big, 46, 16], ['feature', 66, 22], [box, 29, 40], [rock, 52, 39], [big, 77, 41], [gem, 13, 59], [box, 38, 59], ['jackpot', 61, 62], [gem, 87, 61], [big, 18, 83], ['feature', 34, 83], [box, 50, 86], [big, 70, 86], [box, 86, 88]] },
];

const districts = [
  { name: '琥珀岭', base: 1320, time: 39, tint: '#612817ab', feature: amber, jackpot: big, hint: '琥珀值 275 金，拉得比大金块快。' },
  { name: '回声井', base: 1440, time: 38, tint: '#253444aa', feature: sand, jackpot: amber, hint: '捞到青色时砂晶，倒计时会加 4 秒。' },
  { name: '铁轨城', base: 1560, time: 37, tint: '#3e2929bb', feature: amber, jackpot: box, hint: '矿车经过绳索路线时，提前一点放钩。' },
  { name: '绿晶洞', base: 1680, time: 36, tint: '#1a4e3e99', feature: sand, jackpot: box, hint: '先收近处的时砂晶，为深处的藏宝箱留时间。' },
  { name: '熔岩边缘', base: 1800, time: 35, tint: '#741f2099', feature: amber, jackpot: box, hint: '优先抓琥珀和宝箱，连抓三件能多赚 65 金。' },
  { name: '星光矿巷', base: 1910, time: 34, tint: '#27225eaa', feature: sand, jackpot: amber, hint: '时间紧，先捞时砂晶，再往深处挖。' },
  { name: '黄金王库', base: 2040, time: 34, tint: '#623c12bb', feature: amber, jackpot: box, hint: '每一钩都算数。先扫近处，再往深处抓宝箱。' },
];

const deeperLevels = districts.flatMap((district, districtIndex) => formations.map((formation, routeIndex) => {
  const mirror = districtIndex % 2 === 1;
  const offset = (districtIndex % 3 - 1) * 3;
  return {
    name: `${district.name} · ${formation.name}`,
    time: district.time - Math.floor(routeIndex / 2),
    target: district.base + formation.extra,
    hint: district.hint,
    tint: district.tint,
    upgrade: routeIndex === formations.length - 1,
    items: formation.items.map(([type, x, y, start, end], index) => {
      const ore = type === 'feature' ? district.feature : type === 'jackpot' ? district.jackpot : type;
      const shiftedY = y + (index % 2 ? offset : -offset);
      if (ore === cart) return [ore, x, shiftedY, mirror ? 100 - start : start, mirror ? 100 - end : end];
      return [ore, mirror ? 100 - x : x, shiftedY];
    }),
  };
}));

const levels = [...openingLevels, ...deeperLevels];
const openingGoalIncreases = [200, 350, 500, 650, 800, 950, 1050, 1150];
let runningGoal = 0;
const cumulativeGoals = levels.map(({ target }, index) => {
  runningGoal += openingGoalIncreases[index] ?? Math.round(target * .88 / 50) * 50;
  return runningGoal;
});
const gearLimit = 8;
const extraCutLimit = 4;
const parameters = new URLSearchParams(location.search);
const requestedMode = parameters.get('mode');
const relayCode = parameters.get('room');
const legacyCode = new URLSearchParams(location.hash.slice(1)).get('join');
const guestCode = relayCode ?? legacyCode;
let usesRelay = parameters.get('transport') !== 'direct' && (relayCode !== null || legacyCode === null);
const guest = guestCode !== null;
const online = requestedMode === 'online' || guest;
const duo = online || requestedMode !== 'solo';
const checkpointKey = online ? 'online-checkpoint' : duo ? 'duo-checkpoint' : 'checkpoint';
const bestKey = online ? 'online-best' : duo ? 'duo-best' : 'best';

const byId = (id) => document.getElementById(id);
const ui = Object.fromEntries(['mine', 'field', 'stage', 'stage-total', 'score', 'target', 'round-gain', 'goal-note', 'time', 'pause', 'next', 'curtain', 'dialog-kicker', 'dialog-title', 'dialog-copy', 'play', 'perks', 'reel', 'shears', 'mine-name', 'mission-copy', 'progress', 'status', 'best', 'sound', 'amber-entry', 'sand-entry'].map((id) => [id, byId(id)]));
const ctx = ui.field.getContext('2d');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const number = new Intl.NumberFormat('zh-CN');
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

function save(key, value) {
  try { localStorage.setItem(`gold-vein.${key}`, String(value)); } catch { /* The game also runs with storage disabled. */ }
}
function load(key) {
  try { return localStorage.getItem(`gold-vein.${key}`); } catch { return null; }
}

let best = guest ? 0 : Math.max(0, Number(load(bestKey)) || 0);
let soundOn = load('sound') === 'true';
let audio;
const state = {
  mode: 'ready', index: 0, bank: 0, score: 0, gears: 0, extraCuts: 0,
  chain: 0, remaining: 0, elapsed: 0, items: [], effects: [],
};

function miner(name, x, side, color, prefix = '') {
  return {
    name, x, side, color,
    hook: 'aim', length: restingLength, phase: 0, angle: 0, caught: null, cuts: 2, cutFlash: 0, cheer: 0,
    castButton: byId(`${prefix}cast`), castLabel: byId(`${prefix}cast-label`), cutButton: byId(`${prefix}cut`), cutsLabel: byId(`${prefix}cuts`),
  };
}

const cornMiner = miner('玉米君', duo ? 194 : width / 2, -1, '#ffd997');
const rexMiner = duo ? miner('小暴龙', 526, 1, '#ff932e', 'rival-') : null;
const miners = duo ? [cornMiner, rexMiner] : [cornMiner];
const onlinePlayer = guest ? rexMiner : cornMiner;
const roomUi = online ? Object.fromEntries(['room-role', 'room-status', 'invite', 'invite-dialog', 'invite-url', 'invite-note', 'invite-copy', 'invite-public', 'invite-close'].map((id) => [id, byId(id)])) : null;
const hostRoomKey = 'gold-vein.active-host-room-v2';
let room;
let inviteCopyAttempt = 0;
let roomStatus = 'idle';
let guestVisible = true;
let round = Date.now();
let lastSnapshot = 0;
let lastSent = 0;
let pendingAction = 0;
const roomReady = () => !online || roomStatus === 'connected';
let height = online ? 560 : 455;
let originY = height * .16;
let pixelScale = 1;
const stage = () => levels[state.index];
const goal = (index = state.index) => duo ? Math.ceil(cumulativeGoals[index] * 1.12 / 50) * 50 : cumulativeGoals[index];
const totalGold = () => state.bank + (state.mode === 'passed' || state.mode === 'finished' ? 0 : state.score);
const goldToGo = () => Math.max(0, goal() - totalGold());
const allReady = () => miners.every(({ hook }) => hook === 'aim');
const playerMessage = (player, message) => {
  ui.status.textContent = duo ? `${player.name}：${message}` : message;
};

function saveCheckpoint(cleared = false) {
  const { index, bank, gears, extraCuts, score } = state;
  save(checkpointKey, JSON.stringify({ index, bank, gears, extraCuts, cleared, score: cleared ? score : 0 }));
}

function restoreCheckpoint() {
  let checkpoint;
  try { checkpoint = JSON.parse(load(checkpointKey)); } catch { return null; }
  if (!checkpoint) return null;
  const { index, bank, gears, extraCuts, cleared, score } = checkpoint;
  if (![index, bank, gears, extraCuts, score].every((value) => Number.isSafeInteger(value) && value >= 0)) return null;
  if (index >= levels.length || gears > gearLimit || extraCuts > extraCutLimit) return null;
  if (cleared && (index === levels.length - 1 || bank < score)) return null;
  Object.assign(state, { index, bank, gears, extraCuts });
  return cleared ? score : null;
}

function availableUpgrades() {
  if (state.index >= openingLevels.length - 1 && !stage().upgrade) return [];
  const choices = [];
  if (state.gears < gearLimit) choices.push('gears');
  if (state.extraCuts < extraCutLimit) choices.push('extraCuts');
  return choices;
}

function resize() {
  const rect = ui.field.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const nextHeight = online ? 560 : rect.height * width / rect.width;
  if (state.mode === 'playing' && Math.abs(nextHeight - height) > 30) {
    for (const player of miners) {
      if (player.hook === 'out') player.hook = 'in';
    }
  }
  height = nextHeight;
  originY = height * .156;
  ui.field.width = Math.round(rect.width * dpr);
  ui.field.height = Math.round(rect.height * dpr);
  pixelScale = ui.field.width / width;
  draw();
}

function sound(...notes) {
  if (!soundOn) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    audio ||= new Audio();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    notes.forEach(([frequency, delay, duration, type = 'sine']) => {
      const time = audio.currentTime + delay;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.type = type;
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(.001, time);
      volume.gain.exponentialRampToValueAtTime(.075, time + .015);
      volume.gain.exponentialRampToValueAtTime(.001, time + duration);
      tone.connect(volume).connect(audio.destination);
      tone.start(time);
      tone.stop(time + duration);
    });
  } catch { /* Audio is optional. */ }
}

function setSound() {
  ui.sound.textContent = soundOn ? '音效开' : '音效关';
  ui.sound.setAttribute('aria-pressed', String(soundOn));
}

function prepare() {
  round++;
  Object.assign(state, { score: 0, chain: 0, elapsed: 0, remaining: stage().time, effects: [] });
  for (const player of miners) {
    const phase = player.side * .38;
    Object.assign(player, { cuts: 2 + state.extraCuts, phase, angle: Math.sin(phase) * swingLimit, hook: 'aim', length: restingLength, caught: null, cutFlash: 0, cheer: 0 });
  }
  state.items = stage().items.map(([type, x, y, start, end], id) => ({ type, x, y, start, end, id }));
  displayStage();
  ui.status.textContent = duo ? '共用收益和倒计时，剪绳次数各自计算' : '抓钩会自动左右摆动';
  sync();
}

function displayStage() {
  ui['mine-name'].textContent = stage().name;
  ui['mission-copy'].textContent = stage().hint;
  ui['amber-entry'].hidden = !stage().items.some(([type]) => type === amber);
  ui['sand-entry'].hidden = !stage().items.some(([type]) => type === sand);
  ui.mine.style.setProperty('--cave-tint', stage().tint || '#190e1899');
  ui.progress.max = goal();
  ui.stage.textContent = String(state.index + 1).padStart(2, '0');
  ui['stage-total'].textContent = levels.length;
  ui.target.textContent = number.format(goal());
}

function setMode(mode) {
  state.mode = mode;
  ui.curtain.hidden = mode === 'playing';
  const choices = mode === 'passed' ? availableUpgrades() : [];
  ui.perks.hidden = choices.length === 0;
  ui.play.hidden = choices.length > 0;
  ui.reel.hidden = !choices.includes('gears');
  ui.shears.hidden = !choices.includes('extraCuts');
  ui.perks.classList.toggle('one-choice', choices.length === 1);
  const level = `第 ${ui.stage.textContent} 矿区`;
  const instructions = online ? '两台手机各控制一只抓钩，收益和倒计时共用。' : duo ? '同一台设备上，点矿洞两边或按 A 和 L 分别放钩。' : '看准抓钩的方向，点矿洞或「放钩」。';
  const titles = {
    ready: [level, state.index ? stage().name : online ? '双人挖矿' : duo ? '同屏双人' : '第一铲金', `${instructions}累计达到 ${number.format(goal())} 金就能过关。`, state.index ? '继续挖矿' : duo && !online ? '开始同屏' : '开始挖矿'],
    paused: [level, '歇一会儿', '回来就能接着挖。', '继续挖矿'],
    passed: [`${level} · 已达标`, '矿区拿下！', `本关 +${number.format(state.score)} 金，累计 ${number.format(state.bank)} 金带入下一关。${choices.length ? '选一项升级继续。' : ''}`, '下一关'],
    failed: [level, '还差一点', `距离通关还差 ${number.format(goldToGo())} 金。重试时，从本关开始前的 ${number.format(state.bank)} 金继续。`, '重试本关'],
    finished: ['全部矿区已通过', duo ? '金库合伙人！' : '玉米君拿下金库！', `${levels.length} 个矿区共赚了 ${number.format(state.bank)} 金。`, '再挖一轮'],
  };
  if (mode !== 'playing') {
    const [kicker, title, copy, button] = titles[mode];
    ui['dialog-kicker'].textContent = kicker;
    ui['dialog-title'].textContent = title;
    ui['dialog-copy'].textContent = copy;
    ui.play.textContent = button;
  }
  ui.play.disabled = false;
  byId('room-shortcut').hidden = mode !== 'ready' || online || !duo;
  if (online) renderRoom();
  sync();
  if (online && !guest && roomReady()) sendSnapshot();
}

function sync() {
  const playing = state.mode === 'playing' && roomReady();
  const latestTime = String(Math.ceil(state.remaining));
  if (ui.time.textContent !== latestTime) {
    ui.time.textContent = latestTime;
    ui.time.closest('.meter').classList.toggle('is-low', state.remaining <= 8);
  }
  const gold = totalGold();
  const needed = goldToGo();
  ui.score.textContent = number.format(gold);
  ui['round-gain'].textContent = `本关 +${number.format(state.score)} 金`;
  ui['goal-note'].textContent = needed ? `再挖 ${number.format(needed)} 金即可过关`
    : state.index === levels.length - 1 ? '最后一关已达标' : '已达标，超额收益也会带入下一关';
  ui.best.textContent = number.format(best);
  ui.progress.value = Math.min(gold, goal());
  for (const player of miners) {
    player.cutsLabel.textContent = `×${player.cuts}`;
    player.castButton.disabled = !playing || player.hook !== 'aim' || state.remaining <= 0 || (guest && pendingAction > performance.now());
    player.castLabel.textContent = { aim: '放钩', out: '放钩中', in: '收钩中' }[player.hook];
    player.cutButton.disabled = !playing || player.cuts === 0 || !player.caught;
  }
  ui.pause.disabled = !playing || guest;
  ui.next.hidden = !playing || guest || needed > 0;
  ui.next.disabled = !allReady();
  ui.mine.classList.toggle('playing', playing);
}

function start() {
  if (!roomReady()) {
    if (!guest && (roomStatus === 'waiting' || roomStatus === 'reconnecting')) showInvite();
    else connectRoom();
    return;
  }
  if (guest || (online && !guestVisible)) return;
  if (state.mode === 'passed') {
    if (!availableUpgrades().length) advance();
    return;
  }
  if (state.mode === 'finished') {
    Object.assign(state, { index: 0, bank: 0, gears: 0, extraCuts: 0 });
    prepare();
  } else if (state.mode === 'failed') {
    prepare();
  }
  setMode('playing');
  sound([261, 0, .11, 'triangle'], [392, .08, .13, 'triangle']);
}

function advance(upgrade) {
  if (state.mode !== 'passed' || guest || !roomReady() || (online && !guestVisible)) return;
  const choices = availableUpgrades();
  if (choices.length && !choices.includes(upgrade)) return;
  if (upgrade) state[upgrade]++;
  state.index++;
  prepare();
  saveCheckpoint();
  setMode('playing');
  sound([261, 0, .11, 'triangle'], [392, .08, .13, 'triangle']);
}

function castHook(player, aim) {
  if (state.mode !== 'playing' || player.hook !== 'aim' || state.remaining <= 0) return;
  if (Number.isFinite(aim)) player.angle = clamp(aim, -swingLimit, swingLimit);
  player.hook = 'out';
  playerMessage(player, '抓钩已出发');
  sound([player.side === -1 ? 238 : 290, 0, .13, 'triangle']);
  sync();
}

function cutLine(player) {
  if (state.mode !== 'playing' || !player.caught || !player.cuts) return;
  const { x, y } = hookPosition(player);
  burst(x, y, '#c7a788', '已剪绳');
  player.caught = null;
  player.cuts--;
  state.chain = 0;
  player.cutFlash = .4;
  playerMessage(player, '已剪掉货物，正在快速收钩');
  sound([128, 0, .13, 'triangle']);
  sync();
}

function hookPosition(player, length = player.length) {
  return { x: player.x + Math.sin(player.angle) * length, y: originY + Math.cos(player.angle) * length };
}

function itemPosition(item) {
  let x = item.x;
  if (item.type === cart) {
    const travel = (state.elapsed / 4.7 + .12) % 2;
    const fraction = travel > 1 ? 2 - travel : travel;
    x = item.start + (item.end - item.start) * fraction;
  }
  const top = originY + 43;
  const y = top + (height - 28 - top) * item.y / 100;
  return { x: x * width / 100, y };
}

function finish() {
  if (state.mode !== 'playing') return;
  if (goldToGo()) {
    setMode('failed');
    ui.play.focus({ preventScroll: true });
    sound([220, 0, .16], [147, .15, .23]);
    return;
  }
  state.bank = totalGold();
  if (state.bank > best) {
    best = state.bank;
    save(bestKey, best);
  }
  const final = state.index === levels.length - 1;
  if (final) save(checkpointKey, '');
  else saveCheckpoint(true);
  setMode(final ? 'finished' : 'passed');
  const continueButton = !ui.play.hidden ? ui.play : ui.reel.hidden ? ui.shears : ui.reel;
  continueButton.focus({ preventScroll: true });
  sound([392, 0, .14, 'triangle'], [523, .1, .17, 'triangle'], [659, .22, .23, 'triangle']);
}

function deposit(player) {
  if (player.caught) {
    const ore = ores[player.caught.type];
    state.chain = ore.value > 15 ? state.chain + 1 : 0;
    const bonus = state.chain > 0 && state.chain % 3 === 0 ? 65 : 0;
    state.score += ore.value + bonus;
    state.remaining += ore.seconds || 0;
    const reward = `${ore.seconds ? '+4 秒  ' : ''}+${ore.value}${bonus ? '  连抓 +65' : ''}`;
    burst(player.x, originY + 47, ore.color, reward);
    playerMessage(player, !goldToGo()
      ? `抓到${ore.name}，已达标。可以结算或继续挖。`
      : `抓到${ore.name} +${ore.value} 金${ore.seconds ? '，时间 +4 秒' : ''}${bonus ? '，连抓 +65 金' : ''}`);
    sound([ore.value > 15 ? 523 : 196, 0, .12, 'triangle'], [bonus ? 880 : 659, .075, .15]);
    player.caught = null;
    player.cheer = .55;
  }
  player.hook = 'aim';
  sync();
}

function update(dt) {
  if (state.mode !== 'playing') return;
  state.elapsed += dt;
  const clock = Math.ceil(state.remaining);
  state.remaining = Math.max(0, state.remaining - dt);
  if (Math.ceil(state.remaining) !== clock) sync();
  for (const effect of state.effects) effect.age += dt;
  state.effects = state.effects.filter((effect) => effect.age < .9);
  for (const player of miners) updateHook(player, dt);
  if (allReady() && (state.remaining === 0 || state.items.length === 0)) finish();
}

function updateHook(player, dt) {
  player.cutFlash = Math.max(0, player.cutFlash - dt);
  player.cheer = Math.max(0, player.cheer - dt);
  if (player.hook === 'aim') {
    player.phase += dt * (1.37 + Math.min(state.index, 18) * .065);
    player.angle = Math.sin(player.phase) * swingLimit;
    return;
  }
  if (player.hook === 'in') {
    const speed = player.caught ? ores[player.caught.type].speed * (1 + state.gears * .16) : 800;
    player.length = Math.max(restingLength, player.length - dt * speed);
    if (player.length === restingLength) deposit(player);
    return;
  }
  const previous = player.length;
  player.length += dt * 845;
  const { item, distance } = traceHook(player, previous, player.length);
  if (item) {
    const ore = ores[item.type];
    player.length = distance;
    player.caught = item;
    state.items = state.items.filter((other) => other !== item);
    player.hook = 'in';
    const point = itemPosition(item);
    burst(point.x, point.y, ore.color);
    playerMessage(player, item.type === rock ? '勾到石头。可以剪绳快速收回。' : `勾到${ore.name}，正在拉回`);
    sound([item.type === rock ? 142 : 465, 0, .12, 'triangle']);
    sync();
    return;
  }
  const { x, y } = hookPosition(player);
  if (x < 13 || x > width - 13 || y > height - 15) {
    player.hook = 'in';
    playerMessage(player, '这一钩抓空了');
    sync();
  }
}

function traceHook(player, from, to) {
  const dirX = Math.sin(player.angle);
  const dirY = Math.cos(player.angle);
  let hit = null;
  let distance = Infinity;
  for (const item of state.items) {
    const point = itemPosition(item);
    const dx = point.x - player.x;
    const dy = point.y - originY;
    const center = dx * dirX + dy * dirY;
    const side = dx * dirY - dy * dirX;
    const radius = ores[item.type].size + (state.index < 2 ? 7 : 4);
    if (Math.abs(side) > radius) continue;
    const edge = Math.sqrt(radius ** 2 - side ** 2);
    const entry = Math.max(from, center - edge);
    if (entry <= to && center + edge >= from && entry < distance) {
      distance = entry;
      hit = item;
    }
  }
  return { item: hit, distance };
}

function renderRoom() {
  const status = {
    idle: '创建房间后，复制邀请链接发给好友。',
    connecting: guest ? '正在加入房间…' : '正在创建房间…',
    waiting: '房间已建立，等好友打开邀请链接。',
    connected: guestVisible ? '两位矿工已连接' : '好友暂时离开了游戏',
    reconnecting: guest ? '连接中断，正在重连…' : '连接中断，等好友回来。',
    missing: '房主还没在线。请房主打开好友房后再试。',
    full: usesRelay ? '好友席已被占用。换了浏览器的话，关闭原页面后稍等片刻。' : '旧房间已有一位好友，请房主分享新的邀请。',
    invalid: '邀请链接有误，请让房主重新分享。',
    unreachable: '联机暂时失败。可以换个网络，或用系统浏览器重试。',
  };
  roomUi['room-status'].textContent = status[roomStatus];
  roomUi.invite.hidden = guest || roomStatus !== 'connected';

  if (!roomReady()) {
    ui.curtain.hidden = false;
    ui.perks.hidden = true;
    ui['dialog-kicker'].textContent = guest ? '小暴龙' : '玉米君';
    ui['dialog-title'].textContent = guest ? '加入好友房' : '好友联机';
    ui['dialog-copy'].textContent = status[roomStatus];
    ui.play.hidden = roomStatus === 'invalid';
    ui.play.disabled = roomStatus === 'connecting' || (guest && roomStatus === 'reconnecting');
    const inviteReady = !guest && (roomStatus === 'waiting' || roomStatus === 'reconnecting');
    ui.play.textContent = inviteReady ? '复制邀请链接' : roomStatus === 'idle' ? '创建好友房' : ui.play.disabled ? '连接中…' : '重新连接';
    return;
  }

  if (guest) {
    ui.play.hidden = true;
    ui.perks.hidden = true;
    if (state.mode === 'ready' || state.mode === 'paused') ui['dialog-copy'].textContent = '你控制小暴龙，等房主开始。';
    if (state.mode === 'passed' || state.mode === 'failed' || state.mode === 'finished') ui['dialog-copy'].textContent += ' 等房主继续。';
  } else if (!guestVisible) {
    ui.play.disabled = true;
    ui.reel.disabled = true;
    ui.shears.disabled = true;
    ui['dialog-copy'].textContent = '等好友回到游戏后继续。';
  } else {
    ui.reel.disabled = false;
    ui.shears.disabled = false;
  }
}

function connectRoom() {
  if (!online || ['connecting', 'waiting', 'connected', 'reconnecting', 'invalid'].includes(roomStatus)) return;
  if (location.protocol === 'file:' && !guest) {
    showInvite();
    return;
  }
  if (!room) {
    const code = guest ? guestCode : minerRooms.sessionCode('gold-vein.host-room-v2');
    room = makeRoom(code);
  }
  room.connect();
}

function makeRoom(code) {
  const Transport = usesRelay ? minerRooms.RelayRoom : minerRooms.Room;
  return new Transport({ code, guest, onStatus: setRoomStatus, onMessage: roomMessage });
}

function rememberHostRoom() {
  try {
    sessionStorage.setItem(hostRoomKey, JSON.stringify({ code: room.code, relay: usesRelay, invited: !!room.invited, savedAt: Date.now() }));
  } catch { /* The room still works without session storage. */ }
}

function resumeHostRoom() {
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(hostRoomKey)); } catch { return; }
  if (!saved || !minerRooms.validCode.test(saved.code) || typeof saved.relay !== 'boolean') return;
  if (!Number.isSafeInteger(saved.savedAt) || Date.now() - saved.savedAt > 3_600_000) return;
  usesRelay = saved.relay;
  room = makeRoom(saved.code);
  room.invited = saved.invited === true;
  room.connect();
}

function setRoomStatus(status) {
  if (!guest && usesRelay && status === 'unreachable' && !room.invited && room.needsOpen && !room.hadConnection) {
    room.close();
    room = null;
    usesRelay = false;
    roomStatus = 'idle';
    connectRoom();
    return;
  }
  roomStatus = status;
  if (!guest && (status === 'waiting' || status === 'connected')) rememberHostRoom();
  pendingAction = 0;
  if (!guest && state.mode === 'playing' && !roomReady()) setMode('paused');
  else setMode(state.mode);
  if (guest && status === 'connected') room.send({ type: 'presence', visible: !document.hidden });
}

function showInvite() {
  const local = location.protocol === 'file:';
  if (guest || (!local && !room)) return;
  const dialog = roomUi['invite-dialog'];
  const field = roomUi['invite-url'];
  const note = roomUi['invite-note'];
  field.hidden = local;
  roomUi['invite-copy'].hidden = local;
  roomUi['invite-public'].hidden = !local;
  roomUi['invite-close'].textContent = local ? '关闭' : '返回房间';
  if (local) {
    note.textContent = '打开 GitHub 公开版创建好友房，就能生成朋友可以打开的链接。';
  } else {
    const invite = new URL(location.href);
    invite.search = new URLSearchParams({ mode: 'online', room: room.code }).toString();
    if (!usesRelay) invite.searchParams.set('transport', 'direct');
    invite.hash = '';
    field.value = invite.href;
    note.textContent = '长按上方链接也可手动复制。复制后到微信聊天粘贴发送。';
    room.invited = true;
    rememberHostRoom();
  }
  if (!dialog.hasAttribute('open')) {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else {
      dialog.setAttribute('data-fallback', '');
      dialog.setAttribute('open', '');
      roomUi['invite-close'].focus();
    }
  }
  if (!local) copyInvitation();
}

async function copyInvitation() {
  const dialog = roomUi['invite-dialog'];
  const field = roomUi['invite-url'];
  const note = roomUi['invite-note'];
  const attempt = ++inviteCopyAttempt;
  const isCurrent = () => attempt === inviteCopyAttempt && dialog.hasAttribute('open');
  let copied = false;
  try {
    await navigator.clipboard.writeText(field.value);
    copied = true;
  } catch { /* Try selecting the visible link for browsers with limited clipboard access. */ }
  if (!isCurrent()) return;
  if (!copied) {
    field.focus({ preventScroll: true });
    field.select();
    try { copied = document.execCommand('copy'); } catch { /* Keep the link selected for manual copy. */ }
  }
  note.textContent = copied ? '链接已复制。切到微信聊天粘贴发送，再回来等好友。' : '长按上面的链接选择「复制」，再到微信聊天粘贴发送。';
}

function closeInvite() {
  const dialog = roomUi['invite-dialog'];
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
}

function roomMessage(message) {
  if (guest) {
    if (message.type === 'state') receiveSnapshot(message);
    return;
  }
  if (message.type === 'presence' && typeof message.visible === 'boolean') {
    guestVisible = message.visible;
    setMode(!guestVisible && state.mode === 'playing' ? 'paused' : state.mode);
    return;
  }
  if (message.round !== round || !roomReady() || !guestVisible) return;
  if (message.type === 'cast' && Number.isFinite(message.aim) && Math.abs(message.aim) <= swingLimit) castHook(rexMiner, message.aim);
  if (message.type === 'cut') cutLine(rexMiner);
}

function sendSnapshot() {
  if (!room?.admitted) return;
  lastSent = performance.now();
  room.send({
    type: 'state', round, index: state.index, mode: state.mode, score: state.score,
    remaining: state.remaining, elapsed: state.elapsed, gears: state.gears, extraCuts: state.extraCuts,
    best, bank: state.bank, status: ui.status.textContent, effects: state.effects,
    items: state.items.map(({ id }) => id),
    hooks: miners.map(({ angle, phase, hook, length, caught, cuts, cutFlash, cheer }) => ({ angle, phase, hook, length, caught: caught?.id ?? null, cuts, cutFlash, cheer })),
  });
}

function receiveSnapshot(message) {
  const { index, mode, hooks, items, effects } = message;
  if (!Number.isInteger(index) || !levels[index] || !['ready', 'playing', 'paused', 'passed', 'failed', 'finished'].includes(mode)) return;
  if (!Array.isArray(hooks) || hooks.length !== 2 || !Array.isArray(items) || !Array.isArray(effects)) return;
  const changed = index !== state.index || message.round !== round;
  const previousMode = state.mode;
  const previousScore = state.score;
  const source = levels[index].items;
  const decodeOre = (id) => {
    if (!Number.isInteger(id) || !source[id]) return null;
    const [type, x, y, start, end] = source[id];
    return { type, x, y, start, end, id };
  };
  const { score, remaining, elapsed, gears, extraCuts, bank } = message;
  Object.assign(state, { index, score, remaining, elapsed, gears, extraCuts, bank, effects: effects.slice(0, 18) });
  state.items = items.map(decodeOre).filter(Boolean);
  round = message.round;
  best = message.best;
  lastSnapshot = performance.now();
  for (let index = 0; index < miners.length; index++) {
    const { angle, phase, hook, length, caught, cuts, cutFlash, cheer } = hooks[index];
    Object.assign(miners[index], { angle, phase, hook, length, caught: decodeOre(caught), cuts, cutFlash, cheer });
  }
  if (rexMiner.hook !== 'aim' || changed) pendingAction = 0;
  if (ui.status.textContent !== message.status) ui.status.textContent = message.status;
  if (changed) displayStage();
  if (changed || mode !== previousMode) setMode(mode);
  else sync();
  if (!changed && score > previousScore) sound([523, 0, .1, 'triangle'], [659, .07, .12]);
}

function playerAction(player, action) {
  if (!roomReady() || state.mode !== 'playing') return;
  if (online && player !== onlinePlayer) return;
  if (!guest) {
    if (action === 'cast') castHook(player);
    else cutLine(player);
    return;
  }
  if (action === 'cast') {
    if (player.castButton.disabled) return;
    if (room.send({ type: 'cast', round, aim: player.angle })) {
      pendingAction = performance.now() + 420;
      sound([290, 0, .13, 'triangle']);
    }
  } else if (!player.cutButton.disabled) {
    room.send({ type: 'cut', round });
  }
  sync();
}

function projectGuest(dt, now) {
  if (!roomReady() || state.mode !== 'playing' || now - lastSnapshot > (usesRelay ? 520 : 250)) return;
  state.elapsed += dt;
  state.remaining = Math.max(0, state.remaining - dt);
  const speed = 1.37 + Math.min(state.index, 18) * .065;
  for (const player of miners) {
    if (player.hook === 'aim') {
      player.phase += dt * speed;
      player.angle = Math.sin(player.phase) * swingLimit;
    } else if (player.hook === 'out') {
      player.length += dt * 845;
    } else {
      const returnSpeed = player.caught ? ores[player.caught.type].speed * (1 + state.gears * .16) : 800;
      player.length = Math.max(restingLength, player.length - dt * returnSpeed);
    }
    player.cheer = Math.max(0, player.cheer - dt);
  }
  for (const effect of state.effects) effect.age = Math.min(.89, effect.age + dt);
}

function polygon(points, fill, outline, line = 1) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = line; ctx.stroke(); }
}

function roundRect(x, y, w, h, radius, fill, stroke, line = 1) {
  ctx.beginPath();
  const r = Math.min(radius, w / 2, h / 2);
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = line; ctx.stroke(); }
}

function circle(x, y, r, fill, outline, line = 1) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = line; ctx.stroke(); }
}

function glow(x, y, radius, color, strength) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, `${color}${strength}`);
  light.addColorStop(1, `${color}00`);
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawStone(type, id) {
  const stone = type === rock;
  const gradient = ctx.createLinearGradient(-21, -29, 19, 22);
  gradient.addColorStop(0, stone ? '#8b7a83' : '#ffe190');
  gradient.addColorStop(.48, stone ? '#665761' : '#eda634');
  gradient.addColorStop(1, stone ? '#40343f' : '#b76420');
  const rim = [[-32, 3], [-23, -17], [-7, -25], [14, -23], [30, -8], [32, 9], [17, 22], [-14, 23], [-28, 15]];
  ctx.rotate((id % 5 - 2) * .105);
  polygon(rim, gradient, stone ? '#ae98a288' : '#ffce77', 2.2);
  polygon([rim[0], rim[1], rim[2], [-9, -8], [-17, 7]], stone ? '#a18c96' : '#ffe28e');
  polygon([rim[2], rim[3], rim[4], [10, -5], [-9, -8]], stone ? '#74636e' : '#ffc057');
  polygon([rim[4], rim[5], rim[6], [9, 10], [10, -5]], stone ? '#51424d' : '#d4802a');
  polygon([rim[6], rim[7], rim[8], [-17, 7], [9, 10]], stone ? '#4b3c47' : '#bc671e');
  polygon([[-17, 7], [-9, -8], [10, -5], [9, 10]], stone ? '#7a6671' : '#ffd16a');
  if (stone) {
    strokePath([[-21, 2], [-13, 0], [-8, 5], [2, 4]], '#50434d', 1.35);
    strokePath([[12, 11], [17, 9], [19, 3]], '#9e899780', 1.1);
  } else {
    polygon([[-23, -12], [-14, -18], [-13, -15], [-19, -10]], '#fff4c4');
    circle(13, 4, 1.7, '#fff4c4');
    strokePath([[2, -18], [9, -17], [14, -14]], '#fff0b7aa', 1.25);
  }
}

const gemColors = {
  [gem]: ['#b970e9', '#e0b1ff', '#f3cbff', '#da9cff', '#a362de', '#8b46c6', '#db97fa', '#6c35b6', '#fff3ff'],
  [amber]: ['#d48330', '#ffe1a0', '#fff1b6', '#ffd075', '#f4a343', '#b84d26', '#ffd16e', '#a14228', '#fff5c5'],
  [sand]: ['#55bfc0', '#bbffe9', '#e5fff2', '#abf4e5', '#65d5d1', '#419b9f', '#8deed5', '#247783', '#f2fff9'],
};

function drawGem(type) {
  const [base, rim, topLeft, topCenter, topRight, bottomLeft, bottomCenter, bottomRight, shine] = gemColors[type];
  const left = [-25, -4];
  const top = [-13, -17];
  const right = [25, -4];
  const bottom = [0, 25];
  polygon([left, top, [13, -17], right, bottom], base, rim, 2.4);
  polygon([left, top, [-5, -15], [-10, -2]], topLeft);
  polygon([[-10, -2], [-5, -15], [6, -15], [11, -2]], topCenter);
  polygon([[11, -2], [6, -15], [13, -17], right], topRight);
  polygon([left, [-10, -2], bottom], bottomLeft);
  polygon([[-10, -2], [11, -2], bottom], bottomCenter);
  polygon([[11, -2], right, bottom], bottomRight);
  polygon([[-16, -7], [-12, -12], [-9, -8], [-12, -5]], shine);
  if (type === sand) {
    polygon([[-5, -6], [5, -6], [1, 1], [5, 8], [-5, 8], [-1, 1]], '#f3ffdd', '#39948f', 1.2);
  }
}

function drawBox() {
  roundRect(-30, -11, 60, 32, 5, '#8d4426', '#e2a05e', 2);
  roundRect(-30, -21, 60, 19, 7, '#bb7542', '#ffca76', 2);
  roundRect(-29, -6, 58, 5, 1, '#4d2a1b');
  for (const x of [-21, 17]) roundRect(x, -19, 5, 37, 1, '#db9a55');
  roundRect(-7, -6, 14, 15, 2, '#ffd07e', '#5e331b', 1.4);
  circle(0, 1, 2.4, '#63391f');
  ctx.fillStyle = '#63391f';
  ctx.fillRect(-1, 2, 2, 4);
}

function drawCart() {
  polygon([[-22, -15], [-9, -25], [5, -19], [16, -23], [25, -13]], '#fbc268', '#ffc984', 1.4);
  polygon([[-31, -15], [31, -15], [25, 10], [-25, 10]], '#a85b3a', '#f0a879', 2);
  polygon([[-30, -12], [30, -12], [28, -7], [-28, -7]], '#f1a874');
  polygon([[-24, 1], [25, 1], [24, 7], [-23, 7]], '#6d3c32');
  for (const x of [-17, 17]) {
    circle(x, 13, 8, '#462e2c', '#d59168', 1.4);
    circle(x, 13, 2.5, '#e1a18a');
  }
}

function drawOre(item, x, y, scale = 1) {
  const { size, color } = ores[item.type];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 31 * scale, size / 31 * scale);
  ctx.beginPath();
  ctx.ellipse(3, 19, 31, 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#100b0f8c';
  ctx.fill();
  if (item.type !== rock) glow(0, 0, 53, color, '35');
  if (gemColors[item.type]) drawGem(item.type);
  else if (item.type === box) drawBox();
  else if (item.type === cart) drawCart();
  else drawStone(item.type, item.id);
  if (!reducedMotion && state.mode === 'playing' && [gold, big, gem, amber].includes(item.type)) {
    const blink = (state.elapsed + item.id * .74) % 3.9;
    if (blink < .38) {
      ctx.globalAlpha = Math.sin(blink / .38 * Math.PI) * .86;
      polygon([[-12, -22], [-9, -17], [-4, -15], [-9, -13], [-12, -7], [-14, -13], [-20, -15], [-14, -17]], '#fff8d7');
    }
  }
  ctx.restore();
}

function drawRig(player) {
  ctx.save();
  ctx.translate(player.x, originY);
  const copper = player.side === 1;
  const wood = ctx.createLinearGradient(0, -10, 0, 13);
  wood.addColorStop(0, '#825033');
  wood.addColorStop(.45, '#583525');
  wood.addColorStop(1, '#38221f');
  roundRect(-126, -7, 252, 19, 4, wood, '#261713', 2.7);
  polygon([[-125, -6], [-114, -14], [113, -14], [124, -6]], '#a9784c', '#d89a5f', 1.1);
  for (const x of [-104, -68, 68, 104]) {
    strokePath([[x - 10, -2], [x + 16, -2], [x + 26, 0]], '#bb825041', 1.4);
    circle(x, 4, 2.5, '#2b1a16', '#b47d4e', 1.3);
  }
  strokePath([[-118, 9], [118, 9]], '#201510c0', 2);
  polygon([[-43, -13], [-32, -48], [-19, -48], [-25, -13]], '#7d4a2e', '#bd8754', 1.8);
  polygon([[43, -13], [32, -48], [19, -48], [25, -13]], '#623b27', '#a97347', 1.8);
  roundRect(-39, -51, 78, 13, 4, '#8c5e39', '#d6a36b', 1.8);
  strokePath([[-33, -47], [-7, -47], [9, -45], [34, -46]], '#f3bc774f', 1.3);
  roundRect(-23, -39, 46, 36, 6, copper ? '#5b3835' : '#614130', copper ? '#d38e6f' : '#c38952', 2);
  circle(0, -19, 16, copper ? '#a75e44' : '#ad742f', copper ? '#f9bb93' : '#f2be6f', 2);
  circle(0, -19, 10, copper ? '#693831' : '#774723', copper ? '#d08464' : '#d9924a', 2);
  ctx.save();
  ctx.translate(0, -19);
  ctx.rotate(player.length * .06 + player.angle);
  for (let index = 0; index < 4; index++) {
    ctx.rotate(Math.PI / 2);
    roundRect(-2, -10, 4, 10, 1, player.color);
  }
  ctx.restore();
  circle(0, -19, 4, player.color);
  circle(0, 0, 7, '#3a241b', player.color, 2);
  const lampX = -player.side * 94;
  roundRect(lampX - 8, -14, 16, 3, 1.5, '#50322b');
  roundRect(lampX - 5, -31, 10, 17, 3, '#a96942', '#553126', 1.4);
  roundRect(lampX - 3, -27, 6, 10, 1.5, '#ffdd89');
  glow(lampX, -23, 23, '#ffad55', '6b');
  strokePath([[lampX - 5, -29], [lampX, -35], [lampX + 5, -29]], '#6f4c37', 1.5);
  ctx.restore();
}

function strokePath(points, color, lineWidth) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function minerPose(player) {
  const hauling = player.hook === 'in';
  const releasing = player.hook === 'out';
  const movement = reducedMotion ? 0 : Math.sin(state.elapsed * 12);
  const pull = hauling ? 3 + movement * 4 : releasing ? -6 : 0;
  const lean = hauling ? -3 + movement * 1.5 : releasing ? 3 : 0;
  const size = clamp((originY - 7) / 79, .76, 1.24);
  const grip = [38 - pull, -27 + pull * .45];
  return { lean, size, grip, releasing };
}

function drawLever(grip) {
  roundRect(33, -9, 17, 7, 2, '#925e36', '#4b321e', 1.6);
  strokePath([[42, -7], grip], '#4b3222', 6);
  strokePath([[42, -7], grip], '#d1a071', 2.7);
}

function drawCornMiner(player) {
  const { lean, size, grip, releasing } = minerPose(player);
  const edge = '#442b20';
  ctx.save();
  ctx.translate(player.x - 74, originY - 7);
  ctx.scale(size, size);

  // Seat, boots and bent legs keep the character grounded on the deck.
  strokePath([[-25, -4], [-22, -25], [-4, -25], [0, -5]], '#3d281d', 7);
  strokePath([[-25, -4], [-22, -25], [-4, -25], [0, -5]], '#ac7045', 3.5);
  roundRect(-30, -29, 34, 8, 3, '#d18b4b', edge, 2);
  strokePath([[1, -27], [24, -22], [16, -11]], '#2f503e', 11);
  roundRect(13, -13, 20, 10, 4, '#5c3827', '#311d18', 2);
  strokePath([[-10, -25], [12, -18], [6, -10]], '#254332', 14);
  strokePath([[-10, -25], [12, -18], [6, -10]], '#65845a', 10);
  roundRect(0, -12, 20, 11, 4, '#925532', '#38241b', 2);
  strokePath([[1, -4], [17, -4]], '#bd8059', 1.8);

  drawLever(grip);

  ctx.save();
  ctx.translate(lean, 0);
  roundRect(-22, -44, 30, 21, 9, '#567850', '#2c4839', 2);
  polygon([[-20, -41], [-10, -34], [-15, -26], [-23, -30]], '#82a96a');
  strokePath([[-15, -41], [-12, -31]], '#d29b56', 3);
  strokePath([[1, -42], [2, -32]], '#d29b56', 3);
  circle(-12, -31, 2, '#f9c87b');
  circle(2, -32, 2, '#f9c87b');

  // The husk and the kernels at the back of the cob stay clear of the face.
  polygon([[-22, -50], [-28, -57], [-30, -46], [-20, -34], [-10, -33]], '#79974f', '#354d32', 1.8);
  polygon([[7, -47], [18, -55], [17, -43], [7, -32], [-3, -32]], '#527648', '#354d32', 1.8);
  const cornLight = ctx.createLinearGradient(-24, -63, 12, -37);
  cornLight.addColorStop(0, '#fff0a0');
  cornLight.addColorStop(.58, '#ffdb72');
  cornLight.addColorStop(1, '#e8a237');
  ctx.beginPath();
  ctx.moveTo(-24, -57);
  ctx.bezierCurveTo(-24, -73, 5, -73, 12, -61);
  ctx.bezierCurveTo(22, -41, 10, -33, -4, -35);
  ctx.bezierCurveTo(-19, -35, -25, -40, -24, -57);
  ctx.closePath();
  ctx.fillStyle = cornLight;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#784823';
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(-25, -67);
  ctx.lineTo(-15, -67);
  ctx.quadraticCurveTo(-20, -52, -11, -34);
  ctx.lineTo(-29, -34);
  ctx.closePath();
  ctx.fillStyle = '#d78a2990';
  ctx.fill();
  for (const [x, y] of [[-25, -59], [-24, -51], [-21, -43]]) {
    roundRect(x, y, 7.5, 5.4, 2.4, '#f9c455');
  }
  ctx.restore();
  const blink = !reducedMotion && state.elapsed > 0 && state.elapsed % 4.8 > 4.65;
  const eyeShift = releasing ? 1 : 0;
  for (const x of [-6, 6]) {
    if (blink) strokePath([[x - 2, -51], [x + 2, -51]], '#4a3023', 2);
    else {
      circle(x, -51, 3.8, '#fff6dd');
      circle(x + .8 + eyeShift, -50.5, 2.1, '#4a3023');
    }
  }
  ctx.beginPath();
  ctx.moveTo(-3, -44);
  ctx.quadraticCurveTo(2, player.cheer > 0 ? -36 : -39, 7, -44);
  ctx.strokeStyle = '#713d27';
  ctx.lineWidth = 1.9;
  ctx.stroke();

  // Helmet and headlamp sit above the cob.
  ctx.beginPath();
  ctx.moveTo(-27, -62);
  ctx.quadraticCurveTo(-25, -78, -8, -79);
  ctx.quadraticCurveTo(9, -82, 17, -64);
  ctx.closePath();
  ctx.fillStyle = '#be782d';
  ctx.fill();
  ctx.strokeStyle = '#664020';
  ctx.lineWidth = 2;
  ctx.stroke();
  strokePath([[-20, -71], [-11, -75], [-4, -75]], '#f6cb73', 2.6);
  roundRect(-31, -65, 54, 7, 3.5, '#f4b958', '#754820', 2);
  roundRect(1, -75, 15, 13, 4, '#583e2c', '#8e5e39', 1.3);
  circle(11, -69, 5.3, '#ffe8a3', '#ffbf65', 1.3);
  circle(12, -70, 2, '#fff7cf');
  ctx.restore();

  // The hand follows the lever on every cast and pumps the handle during retrieval.
  strokePath([[lean + 3, -36], [17, grip[1]], grip], '#294634', 10);
  strokePath([[lean + 3, -36], [17, grip[1]], grip], '#71975d', 6.3);
  circle(grip[0], grip[1], 5.7, '#f1c584', '#63442a', 1.6);
  ctx.restore();
}

function drawRexMiner(player) {
  const { lean, size, grip } = minerPose(player);
  ctx.save();
  ctx.translate(player.x + 70, originY - 7);
  ctx.scale(-size * 1.08, size);

  const edge = '#542d29';
  strokePath([[-25, -4], [-22, -25], [-4, -25], [0, -5]], '#453126', 7);
  strokePath([[-25, -4], [-22, -25], [-4, -25], [0, -5]], '#b68552', 3.5);
  roundRect(-31, -29, 34, 8, 3, '#b77746', '#513626', 2);
  drawLever(grip);

  ctx.beginPath();
  ctx.moveTo(-10, -39);
  ctx.bezierCurveTo(-25, -26, -40, -23, -52, -32);
  ctx.bezierCurveTo(-48, -13, -27, -11, -12, -22);
  ctx.closePath();
  const tail = ctx.createLinearGradient(-45, -34, -15, -19);
  tail.addColorStop(0, '#ff9737');
  tail.addColorStop(1, '#e9551c');
  ctx.fillStyle = tail;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  polygon([[-43, -28], [-40, -36], [-34, -28], [-30, -37], [-25, -31]], '#ba4926', edge, 1.5);
  strokePath([[-45, -26], [-38, -23], [-31, -23]], '#ffbc76', 1.3);

  strokePath([[4, -29], [24, -22], [15, -10]], '#602f2b', 12);
  roundRect(13, -12, 20, 9, 4, '#495969', edge, 2);
  strokePath([[-10, -24], [12, -17], [6, -8]], edge, 15);
  strokePath([[-10, -24], [12, -17], [6, -8]], '#ef691f', 10);
  roundRect(0, -11, 20, 10, 4.5, '#c88c57', '#4e3223', 2);
  strokePath([[3, -4], [17, -4]], '#f1cb8a', 1.5);

  ctx.save();
  ctx.translate(lean, 0);
  roundRect(-22, -46, 30, 24, 10, '#375778', '#263e51', 2);
  roundRect(-9, -38, 13, 11, 3, '#577ba0');
  strokePath([[-16, -40], [-13, -30]], '#e2ab65', 2.2);
  circle(-13, -31, 2, '#f6d388');

  const scales = ctx.createLinearGradient(-25, -73, 17, -35);
  scales.addColorStop(0, '#ffb458');
  scales.addColorStop(.57, '#ff790f');
  scales.addColorStop(1, '#de490f');
  ctx.beginPath();
  ctx.moveTo(-25, -49);
  ctx.bezierCurveTo(-29, -76, 6, -82, 13, -60);
  ctx.bezierCurveTo(30, -64, 35, -46, 22, -40);
  ctx.bezierCurveTo(11, -33, -21, -34, -25, -49);
  ctx.closePath();
  ctx.fillStyle = scales;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  polygon([[-26, -52], [-30, -61], [-23, -62], [-25, -69], [-16, -69]], '#c44b26', edge, 1.4);
  polygon([[2, -46], [14, -49], [28, -49], [24, -42], [10, -37], [-3, -38]], '#ffd4a0');
  strokePath([[13, -57], [18, -58], [23, -57]], '#ffbc76', 1.5);
  circle(22, -55, 2.2, '#783e2c');
  circle(2, -55, 5, '#fff3cf');
  const blink = !reducedMotion && state.elapsed > 0 && (state.elapsed + 2) % 5.2 > 5.04;
  if (blink) strokePath([[-2, -54], [5, -54]], edge, 2.7);
  else {
    circle(4, -54.5, 2.5, '#452724');
    circle(4.6, -55.2, .65, '#fff9e3');
  }
  strokePath([[8, -46], [15, player.cheer > 0 ? -41 : -44], [23, -47]], '#733a2b', 2);
  polygon([[19, -45], [22, -46], [21, -42]], '#fff3cf');
  for (const x of [-17, -12, -7]) circle(x, -47, 1.3, '#c65a3b');

  strokePath([[-23, -65], [-10, -69], [11, -66]], '#45595d', 5.4);
  roundRect(-15, -75, 14, 12, 3, '#b87943', '#573d2e', 1.8);
  roundRect(-5, -75, 15, 12, 3, '#e6a960', '#573d2e', 1.8);
  roundRect(-2, -73, 9, 7, 2, '#96bbd9', '#405674', 1.4);
  strokePath([[0, -71], [3, -71]], '#eef6ff', 1.2);
  ctx.restore();

  strokePath([[lean + 2, -35], [16, grip[1]], grip], edge, 10);
  strokePath([[lean + 2, -35], [16, grip[1]], grip], '#f47929', 6.6);
  circle(grip[0], grip[1], 5.8, '#ffac67', '#934a30', 1.8);
  ctx.restore();
}

function drawTrack(item) {
  const { y } = itemPosition(item);
  const x1 = Math.min(item.start, item.end) * width / 100 - 17;
  const x2 = Math.max(item.start, item.end) * width / 100 + 17;
  ctx.fillStyle = '#9a6e5840';
  for (let x = x1; x < x2; x += 24) ctx.fillRect(x, y + 16, 7, 10);
  roundRect(x1, y + 18, x2 - x1, 3, 1, '#c38e6a66');
}

function drawAim(player) {
  if (player.hook !== 'aim' || state.mode !== 'playing' || state.remaining <= 0) return;
  const start = restingLength + 14;
  const dx = Math.sin(player.angle);
  const bottom = (height - 15 - originY) / Math.cos(player.angle);
  const side = dx < 0 ? (13 - player.x) / dx : dx > 0 ? (width - 13 - player.x) / dx : Infinity;
  const limit = Math.min(bottom, side);
  const { item, distance } = traceHook(player, restingLength, limit);
  const preview = item ? Math.max(start + 1, distance) : Math.min(limit, state.index < 2 ? 265 : 168);
  const point = hookPosition(player, start);
  const end = hookPosition(player, preview);
  const fade = ctx.createLinearGradient(point.x, point.y, end.x, end.y);
  fade.addColorStop(0, `${player.color}e6`);
  fade.addColorStop(1, `${player.color}${item ? '9b' : '00'}`);
  ctx.save();
  ctx.setLineDash(player.side === 1 ? [3, 8] : [7, 9]);
  ctx.strokeStyle = fade;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(point.x, point.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  if (item) {
    const { x, y } = itemPosition(item);
    const radius = ores[item.type].size + (player.side === 1 ? 9 : 5);
    const startAngle = player.side === 1 ? -.75 : .03;
    ctx.setLineDash([]);
    ctx.strokeStyle = `${player.color}cc`;
    ctx.lineWidth = 2;
    for (const offset of [0, Math.PI]) {
      ctx.beginPath();
      ctx.arc(x, y, radius, startAngle + offset, startAngle + offset + 1.02);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHook(player) {
  drawAim(player);
  const { x, y } = hookPosition(player);
  if (player.caught) drawOre(player.caught, x + Math.sin(player.angle) * 13, y + 14, .86);
  ctx.strokeStyle = player.cutFlash > 0 ? '#ffc889' : `${player.color}ce`;
  ctx.lineWidth = 2.7;
  ctx.beginPath();
  ctx.moveTo(player.x, originY);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-player.angle);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.bezierCurveTo(4, 3, 15, 5, 13, 12);
    ctx.quadraticCurveTo(13, 20, player.caught ? 5 : 10, 20);
    ctx.strokeStyle = '#342518';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = player.color;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }
  circle(0, -2, 4.7, '#bc8353', player.color, 1.5);
  ctx.restore();
}

function drawAtmosphere() {
  for (const player of miners) {
    glow(player.x - player.side * 94, originY - 18, 108, '#ffa45e', '25');
  }
  if (reducedMotion) return;
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const phase = state.elapsed * .29 + i * 2.6;
    const x = 42 + i * 151 % 633 + Math.sin(phase) * 21;
    const y = originY + 19 + i * 51 % 155 + Math.cos(phase * .69) * 13;
    ctx.globalAlpha = .17 + .1 * Math.cos(phase);
    circle(x, y, .8 + i % 3 * .24, '#ffd697');
  }
  ctx.restore();
}

function burst(x, y, color, label = '') {
  state.effects.push({ x, y, color, label, age: 0 });
}

function drawEffects() {
  for (const { x, y, color, label, age } of state.effects) {
    ctx.save();
    ctx.globalAlpha = 1 - age / .9;
    ctx.fillStyle = color;
    if (!reducedMotion) {
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        const length = 12 + age * (42 + i % 3 * 20);
        circle(x + Math.cos(angle) * length, y + Math.sin(angle) * length + age ** 2 * 30, 2.2, color);
      }
    }
    if (label) {
      ctx.font = '800 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#281814';
      const rise = y - (reducedMotion ? 30 : 20 + age * 60);
      ctx.strokeText(label, x, rise);
      ctx.fillText(label, x, rise);
    }
    ctx.restore();
  }
}

function draw() {
  ctx.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
  ctx.clearRect(0, 0, width, height);
  drawAtmosphere();
  for (const item of stage().items) {
    if (item[0] === cart) drawTrack({ type: cart, y: item[2], start: item[3], end: item[4] });
  }
  for (const item of state.items) {
    const { x, y } = itemPosition(item);
    drawOre(item, x, y);
  }
  for (const player of miners) drawRig(player);
  for (const player of miners) drawHook(player);
  drawCornMiner(cornMiner);
  if (rexMiner) drawRexMiner(rexMiner);
  drawEffects();
}

ui.play.addEventListener('click', start);
ui.reel.addEventListener('click', () => advance('gears'));
ui.shears.addEventListener('click', () => advance('extraCuts'));

function bindAction(button, action) {
  button.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') {
      event.preventDefault();
      action();
    }
  });
  button.addEventListener('click', (event) => {
    if (event.pointerType !== 'touch') action();
  });
}

for (const player of miners) {
  bindAction(player.castButton, () => playerAction(player, 'cast'));
  bindAction(player.cutButton, () => playerAction(player, 'cut'));
}
ui.field.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  const rect = ui.field.getBoundingClientRect();
  const player = online ? onlinePlayer : duo && event.clientX >= rect.left + rect.width / 2 ? rexMiner : cornMiner;
  playerAction(player, 'cast');
});
ui.pause.addEventListener('click', () => {
  if (guest || !roomReady()) return;
  setMode('paused');
  ui.play.focus({ preventScroll: true });
});
ui.next.addEventListener('click', () => {
  if (!guest && roomReady() && state.mode === 'playing' && !goldToGo() && allReady()) finish();
});
ui.sound.addEventListener('click', () => {
  soundOn = !soundOn;
  save('sound', soundOn);
  setSound();
  sound([523, 0, .12, 'triangle']);
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) room?.wake();
  if (guest) {
    room?.send({ type: 'presence', visible: !document.hidden });
  } else if (document.hidden && state.mode === 'playing') {
    setMode('paused');
  }
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted) room?.wake();
});
window.addEventListener('keydown', (event) => {
  if (roomUi?.['invite-dialog'].hasAttribute('open')) {
    if (event.code === 'Escape' && roomUi['invite-dialog'].hasAttribute('data-fallback')) closeInvite();
    return;
  }
  const onControl = event.target.closest?.('button, a');
  if (event.repeat || event.altKey || event.metaKey || event.ctrlKey) return;
  const mainPlayer = online ? onlinePlayer : cornMiner;
  if (event.code === 'Space' && (!onControl || onControl === mainPlayer.castButton)) {
    event.preventDefault();
    if (state.mode === 'playing') playerAction(mainPlayer, 'cast');
    else if (!ui.play.hidden) start();
  }
  if (event.code === 'KeyA') playerAction(cornMiner, 'cast');
  if (event.code === 'KeyS' || event.code === 'KeyX') playerAction(cornMiner, 'cut');
  if (duo && event.code === 'KeyL') playerAction(rexMiner, 'cast');
  if (duo && event.code === 'KeyK') playerAction(rexMiner, 'cut');
  if (!guest && event.code === 'Escape' && ['playing', 'paused'].includes(state.mode)) {
    if (state.mode === 'paused') start();
    else ui.pause.click();
  }
});

byId('controls').classList.toggle('duo', duo && !online);
byId('controls').classList.toggle('online', online);
byId('rival-controls').hidden = !duo || (online && !guest);
byId('corn-controls').hidden = guest;
ui.pause.hidden = guest;
if (online) {
  ui.mine.classList.add('online');
  byId('room-bar').hidden = false;
  byId('room-bar').classList.toggle('guest', guest);
  roomUi['room-role'].textContent = guest ? '你是小暴龙 · 好友' : '你是玉米君 · 房主';
  roomUi.invite.addEventListener('click', showInvite);
  roomUi['invite-copy'].addEventListener('click', copyInvitation);
  roomUi['invite-close'].addEventListener('click', closeInvite);
  byId('online-mode').href = 'miner.html';
  byId('online-mode').textContent = '同屏版';
  byId('subtitle').textContent = '玉米君和小暴龙 · 好友联机';
  ui.field.setAttribute('aria-label', `好友联机矿洞。你控制${onlinePlayer.name}，点击矿洞或按空格放钩。`);
  onlinePlayer.cutButton.title = guest ? '按 K 剪绳' : '按 S 剪绳';
  byId('shears').querySelector('span').textContent = '以后每关两人各多剪 1 次';
} else if (!duo) {
  byId('switch-mode').href = 'miner.html';
  byId('switch-mode').textContent = '双人版';
  byId('subtitle').textContent = '和玉米君一起闯 50 关';
  byId('corn-key').textContent = '空格';
  ui.field.setAttribute('aria-label', '玉米君坐在绞盘旁挖矿。点击矿洞或按空格键放钩。');
} else {
  cornMiner.cutButton.title = '按 S 剪绳';
  rexMiner.cutButton.title = '按 K 剪绳';
  byId('shears').querySelector('span').textContent = '以后每关两人各多剪 1 次';
}

const clearedScore = guest ? null : restoreCheckpoint();
prepare();
if (clearedScore !== null) state.score = clearedScore;
setMode(clearedScore !== null ? 'passed' : 'ready');
setSound();
new ResizeObserver(resize).observe(ui.mine);
if (guest) connectRoom();
else if (online) resumeHostRoom();
let previousTime = performance.now();
let previousMode;
let drawnSnapshot;
function frame(now) {
  const dt = clamp((now - previousTime) / 1000, 0, .05);
  if (guest) projectGuest(dt, now);
  else update(dt);
  previousTime = now;
  if (state.mode === 'playing' || state.mode !== previousMode || drawnSnapshot !== lastSnapshot) draw();
  if (online && !guest && roomReady() && now - lastSent > (state.mode === 'playing' ? 65 : 800)) sendSnapshot();
  previousMode = state.mode;
  drawnSnapshot = lastSnapshot;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
