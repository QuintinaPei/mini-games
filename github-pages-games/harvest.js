'use strict';

const lateOrderPenalty = 40;
const wiltWindow = 950;
const firstRipenTimes = [0, 280, 460, 2_750, 3_020, 3_290, 5_400, 5_700, 5_960];
const chainMinimum = 3;
const basketCapacity = 6;
const crops = {
  corn: {name: '玉米', points: 10, grow: 6_100, ripe: 5_200, tip: '紫玉米也算进玉米订单，收下能得双倍基础分。'},
  purple: {name: '紫玉米', points: 20, grow: 6_400, ripe: 4_800},
  radish: {name: '萝卜', points: 10, grow: 4_300, ripe: 4_800, tip: '萝卜长得快，收完很快又能长一轮。'},
  sweetpotato: {name: '红薯', points: 18, grow: 7_600, ripe: 4_700, tip: '红薯长得慢一些，每次收获的基础分更高。'},
  cabbage: {name: '白菜', points: 12, grow: 6_200, ripe: 6_600, tip: '白菜成熟后能在地里多等一会儿。'},
  potato: {name: '土豆', points: 14, grow: 6_300, ripe: 4_600, amount: 2, tip: '一窝土豆点一次收两份，都算进订单。'},
  tomato: {name: '西红柿', points: 20, grow: 5_400, ripe: 3_150, tip: '西红柿得分高，变红后要抓紧收。'},
};
const levels = [
  {crop: 'corn', stop: 1, title: '玉米开张单', seconds: 25, bonus: 30, goals: {corn: 5},
    field: ['corn', 'purple', 'corn', 'corn', 'corn', 'purple', 'corn', 'corn', 'corn']},
  {crop: 'radish', stop: 2, title: '萝卜稳妥单', seconds: 25, bonus: 35, goals: {radish: 5, corn: 2},
    field: ['radish', 'corn', 'radish', 'radish', 'radish', 'corn', 'corn', 'radish', 'radish']},
  {crop: 'sweetpotato', stop: 2, title: '红薯加急单', seconds: 16, bonus: 85, rush: true, goals: {sweetpotato: 5, radish: 3},
    field: ['sweetpotato', 'radish', 'sweetpotato', 'sweetpotato', 'radish', 'sweetpotato', 'sweetpotato', 'radish', 'sweetpotato']},
  {crop: 'cabbage', stop: 3, title: '白菜稳妥单', seconds: 25, bonus: 40, goals: {cabbage: 6, sweetpotato: 3},
    field: ['cabbage', 'sweetpotato', 'cabbage', 'cabbage', 'cabbage', 'sweetpotato', 'sweetpotato', 'cabbage', 'cabbage']},
  {crop: 'potato', stop: 3, title: '土豆加急单', seconds: 15, bonus: 100, rush: true, goals: {potato: 8, cabbage: 3},
    field: ['potato', 'cabbage', 'potato', 'potato', 'cabbage', 'potato', 'cabbage', 'potato', 'potato']},
  {crop: 'tomato', stop: 4, title: '番茄加单', seconds: 15, bonus: 170, rush: true, goals: {tomato: 6, potato: 4, cabbage: 2},
    field: ['tomato', 'potato', 'tomato', 'cabbage', 'tomato', 'tomato', 'potato', 'cabbage', 'tomato']},
];
const nextOrders = {1: [1, 2], 2: [3, 4], 3: [5]};
const harvestMilestone = 60;
const achievements = [
  {id: 'first-corn', title: '第一株玉米', description: '收下第一株成熟玉米。', meets: ({corn}) => corn},
  {id: 'first-purple', title: '紫色收获', description: '收下第一株紫玉米。', meets: ({purple}) => purple},
  {id: 'first-order', title: '首单送达', description: '成功交付一张订单。', meets: ({ordersDelivered}) => ordersDelivered >= 1},
  {id: 'streak-eight', title: '连收达人', description: '连续收割 8 次。', meets: ({combo}) => combo >= 8},
  {id: 'three-orders', title: '三单全齐', description: '一轮挑战中交付三张订单。', meets: ({ordersDelivered}) => ordersDelivered >= 3},
  {id: 'time-to-spare', title: '抢在钟响前', description: '交单时还剩至少 15 秒。', meets: ({cleared, remaining}) => cleared && remaining >= 15_000},
  {id: 'score-450', title: '满篮丰收', description: '单轮得分达到 450 分。', meets: ({points}) => points >= 450},
  {id: 'harvest-sixty', title: '田里常客', description: '累计完成 60 次收割。', meets: ({harvested}) => harvested >= harvestMilestone},
];
const phaseLabels = {growing: '生长中', ripe: '可收割', overripe: '已过熟', resting: '已收下'};
const actionLabels = {
  ready: '开始收割', running: '暂停', paused: '继续收割',
  choosing: '选订单', failed: '重试订单', settled: '再赶一次集',
};
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const grid = document.querySelector('#plots');
const trail = document.querySelector('#harvest-trail');
const chainReward = document.querySelector('#chain-reward');
const basketButton = document.querySelector('#basket');
const basketStatus = document.querySelector('#basket-status');
const template = document.querySelector('#plot-template');
const timeDisplay = document.querySelector('#time');
const timeTrack = document.querySelector('#time-track');
const scoreDisplay = document.querySelector('#score');
const bestDisplay = document.querySelector('#best');
const streakDisplay = document.querySelector('#streak');
const mainAction = document.querySelector('#main-action');
const soundButton = document.querySelector('#sound');
const soundState = document.querySelector('#sound-state');
const overlay = document.querySelector('#overlay');
const messageTitle = document.querySelector('#message-title');
const messageDetail = document.querySelector('#message-detail');
const messageAction = document.querySelector('#message-action');
const marketChoices = document.querySelector('#market-choices');
const announcement = document.querySelector('#announcement');
const orderNumber = document.querySelector('#order-number');
const orderTargets = document.querySelector('#order-targets');
const cropHint = document.querySelector('#crop-hint');
const levelButton = document.querySelector('#level-button');
const levelCount = document.querySelector('#level-count');
const levelDialog = document.querySelector('#level-dialog');
const levelList = document.querySelector('#level-list');
const achievementButton = document.querySelector('#achievement-button');
const achievementCount = document.querySelector('#achievement-count');
const achievementDialog = document.querySelector('#achievement-dialog');
const achievementList = document.querySelector('#achievement-list');
const achievementToast = document.querySelector('#achievement-toast');

function readPreference(key, fallback) {
  try {
    return localStorage.getItem('corn-harvest.' + key) ?? fallback;
  } catch {
    return fallback;
  }
}

function savePreference(key, value) {
  try {
    localStorage.setItem('corn-harvest.' + key, String(value));
  } catch {
    // A round can still run when browser storage is unavailable.
  }
}

function loadAchievements() {
  let saved;
  try {
    saved = JSON.parse(readPreference('achievements', '{}'));
  } catch {
    saved = {};
  }
  const harvested = Number.isSafeInteger(saved?.harvested) && saved.harvested >= 0 ? saved.harvested : 0;
  const ids = Array.isArray(saved?.earned) ? saved.earned : [];
  return {harvested, earned: new Set(achievements.filter(item => ids.includes(item.id)).map(item => item.id))};
}

const achievementProgress = loadAchievements();
let achievementAnimation;

function drawAchievementCount() {
  const count = achievementProgress.earned.size + ' / ' + achievements.length;
  achievementCount.textContent = count;
  achievementButton.setAttribute('aria-label', '成就册，已解锁 ' + count);
}

function syncAchievements() {
  const saved = loadAchievements();
  achievementProgress.harvested = Math.max(saved.harvested, achievementProgress.harvested);
  for (const id of saved.earned) achievementProgress.earned.add(id);
}

function recordAchievements(at, varieties) {
  syncAchievements();
  achievementProgress.harvested += varieties.length;
  const result = {
    harvested: achievementProgress.harvested,
    corn: varieties.includes('corn') || varieties.includes('purple'),
    purple: varieties.includes('purple'),
    combo: streak,
    ordersDelivered: deliveredOrders.length,
    cleared: state === 'choosing' || state === 'settled',
    remaining: deadline - at,
    points: score,
  };
  const unlocked = achievements.filter(item => !achievementProgress.earned.has(item.id) && item.meets(result));
  for (const item of unlocked) achievementProgress.earned.add(item.id);
  savePreference('achievements', JSON.stringify({
    harvested: achievementProgress.harvested,
    earned: [...achievementProgress.earned],
  }));
  drawAchievementCount();
  if (unlocked.length === 0) return;

  achievementToast.textContent = '成就解锁 · ' + unlocked.map(item => item.title).join('、');
  achievementAnimation?.cancel();
  achievementAnimation = achievementToast.animate(
    [{opacity: 0}, {opacity: 1, offset: 0.11}, {opacity: 1, offset: 0.83}, {opacity: 0}],
    {duration: 2_600},
  );
}

function showAchievements() {
  if (state === 'running') pauseRound(false);
  syncAchievements();
  drawAchievementCount();
  const entries = achievements.map(item => {
    const earned = achievementProgress.earned.has(item.id);
    const row = document.createElement('li');
    row.dataset.earned = String(earned);
    const kernel = document.createElement('i');
    kernel.className = 'kernel';
    kernel.setAttribute('aria-hidden', 'true');
    const detail = document.createElement('span');
    const title = document.createElement('strong');
    title.className = 'achievement-name';
    title.textContent = item.title;
    const description = document.createElement('span');
    description.className = 'achievement-desc';
    description.textContent = item.description;
    detail.append(title, description);
    const status = document.createElement('span');
    status.className = 'achievement-state';
    status.textContent = earned ? '已解锁' : '未解锁';
    if (!earned && item.id === 'harvest-sixty') {
      status.textContent = achievementProgress.harvested + ' / ' + harvestMilestone;
    }
    row.append(kernel, detail, status);
    return row;
  });
  achievementList.replaceChildren(...entries);
  achievementDialog.showModal();
}

const plots = firstRipenTimes.map((ripensAt, index) => {
  const button = template.content.firstElementChild.cloneNode(true);
  const number = index + 1;
  button.querySelector('.plot-key').textContent = number;
  const plot = {
    number, button, ripensAt, restUntil: 0, phase: '',
    label: button.querySelector('.plot-label'),
    feedback: button.querySelector('.plot-feedback'),
    canvas: button.querySelector('.plant'),
  };
  button.addEventListener('click', event => {
    if (!event.detail || !window.PointerEvent) harvest(plot);
  });
  grid.append(button);
  return plot;
});
const plotForButton = new Map(plots.map(plot => [plot.button, plot]));

function readUnlockedOrders() {
  const legacyIndex = Number(readPreference('unlocked-level', '0'));
  const unlocked = new Set([0]);
  for (let index = 1; index < levels.length && index <= legacyIndex; index++) unlocked.add(index);
  try {
    const saved = JSON.parse(readPreference('unlocked-orders', '[]'));
    if (Array.isArray(saved)) {
      for (const index of saved) {
        if (Number.isInteger(index) && index >= 0 && index < levels.length) unlocked.add(index);
      }
    }
  } catch {
    // Legacy unlocks still work if a newer save is invalid.
  }
  return unlocked;
}

const savedBest = Number(readPreference('market-best', '0'));
let best = Number.isSafeInteger(savedBest) && savedBest > 0 ? savedBest : 0;
let soundEnabled = readPreference('sound', 'false') === 'true';
let audioContext;
let state = 'ready';
let score = 0;
let streak = 0;
let deliveredOrders = [];
const unlockedOrders = readUnlockedOrders();
let levelIndex = 0;
let practice = false;
let levelStartScore = 0;
let goalCounts;
let deadline;
let swipe;
let basketCharge = 0;
let chainAnimation;
let elapsed = 0;
let startedAt = 0;
let timer;

function roundTime() {
  return elapsed + (state === 'running' ? performance.now() - startedAt : 0);
}

function drawClock(at) {
  const remaining = Math.max(0, deadline - at);
  const seconds = Math.ceil(remaining / 1_000);
  timeDisplay.textContent = seconds;
  timeDisplay.dateTime = 'PT' + seconds + 'S';
  timeTrack.max = deadline;
  timeTrack.value = remaining;
  timeTrack.dataset.low = String(seconds <= 10);
}

function drawStats() {
  scoreDisplay.value = score;
  streakDisplay.value = streak;
  bestDisplay.value = best;
}

function drawBasket() {
  const charged = basketCharge >= basketCapacity;
  const ready = plots.some(plot => plot.phase === 'ripe');
  basketButton.dataset.charged = String(charged);
  basketButton.disabled = state !== 'running' || !charged || !ready;
  const label = charged
    ? (ready ? '已充能，点一下清场' : '已充能，等作物成熟')
    : (basketCharge > 0 ? '收割充能 ' + basketCharge + ' / ' + basketCapacity : '连划 3 格充能');
  if (basketStatus.textContent !== label) basketStatus.textContent = label;
}

function currentLevel() {
  return levels[levelIndex];
}

function drawOrder() {
  const order = currentLevel();
  const position = practice ? '练习' : (order.stop === 4 ? '加单' : '第 ' + order.stop + ' 单');
  orderNumber.textContent = position + ' · ' + crops[order.crop].name;
  const targets = Object.entries(order.goals).map(([kind, amount]) => {
    const label = document.createElement('span');
    label.className = 'order-target';
    label.textContent = crops[kind].name + ' ' + Math.min(goalCounts[kind] ?? 0, amount) + ' / ' + amount;
    return label;
  });
  orderTargets.replaceChildren(...targets);
}

function drawLevelCount() {
  const count = unlockedOrders.size + ' / ' + levels.length;
  levelCount.textContent = count;
  levelButton.setAttribute('aria-label', '订单与作物，已解锁 ' + count);
}

function saveBest() {
  if (score <= best) return;
  best = score;
  savePreference('market-best', best);
}

function setPlotPhase(plot, phase) {
  if (phase === plot.phase) return;
  plot.phase = phase;
  plot.button.dataset.phase = phase;
  const name = crops[plot.variety].name;
  plot.button.setAttribute('aria-label', '第 ' + plot.number + ' 块，' + name + '，' + phaseLabels[phase]);
  if (phase === 'ripe') plot.label.textContent = name + '可收';
  else if (phase === 'growing') plot.label.textContent = name;
  else plot.label.textContent = phase === 'overripe' ? '已过熟' : '';
  drawCrop(plot.canvas, plot.variety, phase);
}

function setState(next) {
  state = next;
  mainAction.textContent = actionLabels[state];
  marketChoices.hidden = true;
  messageAction.hidden = false;
  const playable = state === 'running';
  if (!playable) clearSwipe();
  for (const plot of plots) {
    plot.button.setAttribute('aria-disabled', String(!playable));
    plot.button.tabIndex = playable ? 0 : -1;
  }
  overlay.hidden = state === 'ready' || state === 'running';
  drawBasket();
}

function plantAgain(plot, at) {
  plot.ripensAt = at + crops[plot.variety].grow + Math.floor(Math.random() * 2_500);
}

function updateField(at) {
  let spoiled = false;
  for (const plot of plots) {
    if (swipe?.path.includes(plot)) continue;
    const age = at - plot.ripensAt;
    const ripeWindow = crops[plot.variety].ripe;
    if (age >= ripeWindow && plot.phase !== 'overripe') spoiled = true;
    if (age >= ripeWindow + wiltWindow) plantAgain(plot, at);

    if (at < plot.restUntil) setPlotPhase(plot, 'resting');
    else if (at < plot.ripensAt) setPlotPhase(plot, 'growing');
    else if (age < ripeWindow) setPlotPhase(plot, 'ripe');
    else setPlotPhase(plot, 'overripe');
  }
  if (spoiled && streak > 0) {
    streak = 0;
    drawStats();
  }
  drawBasket();
}

function prepareField() {
  const level = currentLevel();
  for (const [index, plot] of plots.entries()) {
    plot.animation?.cancel();
    plot.variety = level.field[index];
    const initial = firstRipenTimes[(index + levelIndex * 3) % plots.length];
    plot.ripensAt = Math.max(0, initial + Math.round((crops[plot.variety].grow - crops.corn.grow) / 2));
    plot.restUntil = 0;
    plot.phase = '';
    plot.button.dataset.variety = plot.variety;
  }
  updateField(0);
}

function gameTick() {
  if (state !== 'running') return;
  const at = roundTime();
  drawClock(at);
  if (at >= deadline) {
    endLevel(at, false);
    return;
  }
  updateField(at);
  timer = window.setTimeout(gameTick, 80);
}

function resetLevel() {
  window.clearTimeout(timer);
  achievementAnimation?.cancel();
  chainAnimation?.cancel();
  clearSwipe();
  basketCharge = 0;
  elapsed = 0;
  score = levelStartScore;
  streak = 0;
  goalCounts = Object.create(null);
  deadline = currentLevel().seconds * 1_000;
  cropHint.textContent = crops[currentLevel().crop].tip;
  prepareField();
  drawClock(0);
  drawOrder();
  drawStats();
}

function selectLevel(index, practiceMode = false) {
  levelIndex = index;
  practice = practiceMode;
  levelStartScore = 0;
  deliveredOrders = [];
  resetLevel();
  setState('ready');
}

function startRound() {
  resetLevel();
  startedAt = performance.now();
  setState('running');
  announcement.textContent = currentLevel().title + '开始，按订单收割。';
  gameTick();
}

function pauseRound(moveFocus = true) {
  elapsed = roundTime();
  window.clearTimeout(timer);
  if (elapsed >= deadline) {
    endLevel(elapsed, false);
    return;
  }
  updateField(elapsed);
  drawClock(elapsed);
  messageTitle.textContent = '已暂停';
  messageDetail.textContent = '还剩 ' + Math.ceil((deadline - elapsed) / 1_000) + ' 秒可以收割。';
  messageAction.textContent = '继续收割';
  setState('paused');
  if (moveFocus) messageAction.focus({preventScroll: true});
}

function resumeRound() {
  startedAt = performance.now();
  setState('running');
  gameTick();
}

function syncUnlockedOrders() {
  for (const index of readUnlockedOrders()) unlockedOrders.add(index);
}

function takeOrder(index) {
  levelStartScore = score;
  levelIndex = index;
  startRound();
  mainAction.focus({preventScroll: true});
}

function announceMessage() {
  announcement.textContent = messageTitle.textContent + messageDetail.textContent;
}

function closeMarket(title, points = score, note = '') {
  score = points;
  if (!practice) saveBest();
  drawStats();
  setState('settled');
  messageTitle.textContent = title;
  const names = deliveredOrders.map(kind => crops[kind].name).join('、');
  messageDetail.textContent = note + '已交 ' + deliveredOrders.length + ' 单（' + names + '），带回 ' + score + ' 分。';
  messageAction.textContent = mainAction.textContent;
  messageAction.focus({preventScroll: true});
  announceMessage();
}

function makeOrderChoice(index) {
  const order = levels[index];
  const button = document.createElement('button');
  button.type = 'button';
  button.className = order.rush ? 'market-choice rush' : 'market-choice';
  const name = document.createElement('strong');
  name.textContent = order.title;
  const bonus = document.createElement('b');
  bonus.textContent = '交单 +' + order.bonus;
  const info = document.createElement('small');
  const requirements = Object.entries(order.goals)
    .map(([kind, amount]) => crops[kind].name + ' ' + amount).join(' · ');
  info.textContent = order.seconds + ' 秒 · ' + requirements;
  if (order.stop === 4) info.textContent += ' · 超时扣 ' + lateOrderPenalty + ' 分';
  button.append(name, bonus, info);
  button.addEventListener('click', () => takeOrder(index));
  return button;
}

function chooseNextOrder() {
  const stop = currentLevel().stop;
  const choices = nextOrders[stop];
  syncUnlockedOrders();
  for (const index of choices) unlockedOrders.add(index);
  savePreference('unlocked-orders', JSON.stringify([...unlockedOrders]));
  drawLevelCount();
  setState('choosing');
  messageTitle.textContent = stop === 3 ? '收摊，还是接加单？' : '下一单接哪张？';
  messageDetail.textContent = '已交 ' + deliveredOrders.length + ' 单 · ' + score + ' 分';
  marketChoices.replaceChildren(...choices.map(makeOrderChoice));
  marketChoices.hidden = false;
  messageAction.hidden = stop !== 3;
  messageAction.textContent = '收摊结算';
  marketChoices.firstElementChild?.focus({preventScroll: true});
  announceMessage();
}

function endLevel(at, cleared) {
  elapsed = Math.min(at, deadline);
  window.clearTimeout(timer);
  drawClock(elapsed);
  const stop = currentLevel().stop;
  if (cleared) {
    if (practice) closeMarket('练习订单完成！');
    else if (stop === 4) closeMarket('番茄加单也交齐了！');
    else chooseNextOrder();
    playTone(620, 0.28, 940);
    return;
  }
  if (stop === 4 && !practice) {
    closeMarket('番茄加单超时', Math.max(0, levelStartScore - lateOrderPenalty),
      '加单超时，扣 ' + lateOrderPenalty + ' 分。');
    return;
  }
  setState('failed');
  messageTitle.textContent = '订单超时';
  messageDetail.textContent = '这单还差 ' + remainingCrops() + '。';
  messageAction.textContent = mainAction.textContent;
  if (!practice && deliveredOrders.length) {
    const cashOut = document.createElement('button');
    cashOut.type = 'button';
    cashOut.className = 'market-choice';
    cashOut.textContent = '带着 ' + levelStartScore + ' 分收摊';
    cashOut.addEventListener('click', () => closeMarket('今天收摊了', levelStartScore));
    marketChoices.replaceChildren(cashOut);
    marketChoices.hidden = false;
  }
  messageAction.focus({preventScroll: true});
  announceMessage();
}

function remainingCrops() {
  return Object.entries(currentLevel().goals)
    .map(([kind, amount]) => [kind, amount - (goalCounts[kind] ?? 0)])
    .filter(([, amount]) => amount > 0)
    .map(([kind, amount]) => amount + ' 份' + crops[kind].name)
    .join('、');
}

function mainControl() {
  if (state === 'running') pauseRound();
  else if (state === 'paused') resumeRound();
  else if (state === 'settled') selectLevel(0);
  else if (state === 'choosing') marketChoices.firstElementChild?.focus({preventScroll: true});
  else startRound();
}

function showLevels() {
  if (state === 'running') pauseRound(false);
  syncUnlockedOrders();
  drawLevelCount();
  const buttons = levels.map((level, index) => {
    const crop = crops[level.crop];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'level-option';
    button.disabled = !unlockedOrders.has(index);
    const icon = document.createElement('canvas');
    icon.className = 'plant';
    icon.width = 86;
    icon.height = 88;
    icon.setAttribute('aria-hidden', 'true');
    drawCrop(icon, level.crop);
    const detail = document.createElement('span');
    const title = document.createElement('strong');
    title.className = 'achievement-name';
    title.textContent = level.title;
    const description = document.createElement('span');
    description.className = 'achievement-desc';
    description.textContent = crop.tip;
    detail.append(title, description);
    const status = document.createElement('span');
    status.className = 'achievement-state';
    status.textContent = button.disabled ? '未解锁' : (index === levelIndex ? '当前订单' : '可练习');
    button.append(icon, detail, status);
    button.addEventListener('click', () => {
      levelDialog.close();
      if (index !== levelIndex || ['failed', 'settled'].includes(state)) selectLevel(index, index !== 0);
    });
    return button;
  });
  levelList.replaceChildren(...buttons);
  levelDialog.showModal();
}

function showFeedback(plot, text) {
  plot.animation?.cancel();
  plot.feedback.textContent = text;
  const frames = reducedMotion.matches
    ? [{opacity: 1}, {opacity: 1, offset: 0.65}, {opacity: 0}]
    : [
        {opacity: 1, transform: 'translateY(2px) scale(0.9)'},
        {opacity: 1, transform: 'translateY(-8px) scale(1)', offset: 0.4},
        {opacity: 0, transform: 'translateY(-24px) scale(1)'},
      ];
  plot.animation = plot.feedback.animate(frames, {duration: 560, easing: 'ease-out'});
}

function deliverOrder(at) {
  deliveredOrders.push(currentLevel().crop);
  score += currentLevel().bonus;
  drawStats();
  drawOrder();
  endLevel(at, true);
}

function canHarvest(at) {
  if (state !== 'running') return false;
  if (at < deadline) return true;
  endLevel(at, false);
  return false;
}

function harvest(plot) {
  if (swipe) return;
  const at = roundTime();
  if (!canHarvest(at)) return;
  updateField(at);
  if (plot.phase !== 'ripe') {
    if (plot.phase === 'growing') {
      showFeedback(plot, '还没熟');
      announcement.textContent = '第 ' + plot.number + ' 块还没熟。';
    }
    return;
  }
  collectPlots([plot], at, 'tap');
}

function collectPlots(group, at, method) {
  const varieties = [];
  let gained = 0;
  for (const plot of group) {
    streak += 1;
    varieties.push(plot.variety);
    const crop = crops[plot.variety];
    const kind = plot.variety === 'purple' ? 'corn' : plot.variety;
    goalCounts[kind] = (goalCounts[kind] ?? 0) + (crop.amount ?? 1);
    const points = crop.points + (streak >= 3 ? 5 : 0);
    gained += points;
    plot.restUntil = at + 480;
    plantAgain(plot, at);
    setPlotPhase(plot, 'resting');
    showFeedback(plot, '+' + points);
  }

  const linked = method === 'swipe' && group.length >= chainMinimum;
  if (method === 'basket') basketCharge = 0;
  else if (linked) basketCharge = basketCapacity;
  else basketCharge = Math.min(basketCapacity, basketCharge + group.length);
  if (linked) gained += (group.length - chainMinimum + 1) * 15;
  score += gained;
  drawBasket();

  if (group.length > 1 || method === 'basket') {
    const action = method === 'basket' ? '丰收篮收下 ' : '一笔连收 ';
    chainReward.textContent = action + group.length + ' 格 · +' + gained + ' 分';
    chainAnimation?.cancel();
    chainAnimation = chainReward.animate(
      [{opacity: 1}, {opacity: 1, offset: 0.75}, {opacity: 0}],
      {duration: 1_550},
    );
  }
  if (Object.entries(currentLevel().goals).every(([item, amount]) => goalCounts[item] >= amount)) {
    deliverOrder(at);
  } else {
    drawOrder();
    drawStats();
    announcement.textContent = '收下 ' + group.length + ' 格作物，加 ' + gained + ' 分。';
    playTone(520 + Math.min(streak, 8) * 26, 0.13, 750 + Math.min(streak, 8) * 20);
  }
  recordAchievements(at, varieties);
}

function useBasket() {
  if (swipe || basketCharge < basketCapacity) return;
  const at = roundTime();
  if (!canHarvest(at)) return;
  updateField(at);
  const group = plots.filter(plot => plot.phase === 'ripe');
  if (group.length) collectPlots(group, at, 'basket');
}

function drawTrail() {
  const path = swipe?.path ?? [];
  trail.hidden = path.length < 2;
  if (trail.hidden) return;
  const board = grid.getBoundingClientRect();
  const scale = Math.min(window.devicePixelRatio || 1, 3);
  trail.width = Math.round(board.width * scale);
  trail.height = Math.round(board.height * scale);
  const ctx = trail.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const plot of path) {
    const cell = plot.button.getBoundingClientRect();
    const x = cell.left + cell.width / 2 - board.left;
    const y = cell.top + cell.height / 2 - board.top;
    if (plot === path[0]) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = '#755024c2';
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.strokeStyle = '#ffe5a0';
  ctx.lineWidth = 7;
  ctx.stroke();
}

function clearSwipe() {
  if (!swipe) return;
  const {id, path} = swipe;
  swipe = undefined;
  for (const plot of path) delete plot.button.dataset.linked;
  trail.hidden = true;
  if (grid.hasPointerCapture(id)) grid.releasePointerCapture(id);
}

function addToSwipe(plot) {
  if (!plot || plot.phase !== 'ripe') return;
  const path = swipe.path;
  if (path.length >= 2 && path.at(-2) === plot) {
    delete path.pop().button.dataset.linked;
    drawTrail();
    return;
  }
  if (path.includes(plot)) return;
  const tail = path.at(-1);
  if (tail) {
    const xDistance = Math.abs((plot.number - 1) % 3 - (tail.number - 1) % 3);
    const yDistance = Math.abs(Math.floor((plot.number - 1) / 3) - Math.floor((tail.number - 1) / 3));
    if (Math.max(xDistance, yDistance) > 1) return;
  }
  path.push(plot);
  plot.button.dataset.linked = 'true';
  drawTrail();
}

function traceSwipe(event) {
  if (swipe?.id !== event.pointerId) return;
  const dx = event.clientX - swipe.x;
  const dy = event.clientY - swipe.y;
  const samples = Math.max(1, Math.min(75, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 14)));
  for (let i = 1; i <= samples; i++) {
    const x = swipe.x + dx * i / samples;
    const y = swipe.y + dy * i / samples;
    const button = document.elementFromPoint(x, y)?.closest('.plot');
    addToSwipe(plotForButton.get(button));
  }
  swipe.x = event.clientX;
  swipe.y = event.clientY;
}

function startSwipe(event) {
  if (!event.isPrimary || event.button !== 0 || swipe) return;
  const first = plotForButton.get(event.target.closest('.plot'));
  const at = roundTime();
  if (!first || !canHarvest(at)) return;
  updateField(at);
  swipe = {id: event.pointerId, first, path: [], x: event.clientX, y: event.clientY};
  grid.setPointerCapture(event.pointerId);
  addToSwipe(first);
}

function finishSwipe(event) {
  if (swipe?.id !== event.pointerId) return;
  const at = roundTime();
  if (!canHarvest(at)) return;
  traceSwipe(event);
  const {first, path} = swipe;
  updateField(at);
  clearSwipe();
  if (path.length) collectPlots(path, at, 'swipe');
  else harvest(first);
}

function cancelSwipe(event) {
  if (swipe?.id === event.pointerId) clearSwipe();
}

function drawSoundButton() {
  soundButton.setAttribute('aria-pressed', String(soundEnabled));
  soundState.textContent = soundEnabled ? '开' : '关';
}

function playTone(frequency, duration, endFrequency) {
  if (!soundEnabled) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audioContext ??= new Audio();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
    volume.gain.setValueAtTime(0.11, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(volume).connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  } catch {
    // Audio restrictions do not interrupt play.
  }
}

mainAction.addEventListener('click', mainControl);
basketButton.addEventListener('click', useBasket);
grid.addEventListener('pointerdown', startSwipe);
grid.addEventListener('pointermove', traceSwipe);
grid.addEventListener('pointerup', finishSwipe);
grid.addEventListener('pointercancel', cancelSwipe);
grid.addEventListener('lostpointercapture', cancelSwipe);
window.addEventListener('resize', drawTrail);
levelButton.addEventListener('click', showLevels);
achievementButton.addEventListener('click', showAchievements);
messageAction.addEventListener('click', () => {
  if (state === 'choosing' && currentLevel().stop === 3) {
    closeMarket('三单交齐，收摊！');
  } else {
    mainControl();
    if (state === 'running' || state === 'ready') mainAction.focus({preventScroll: true});
  }
});

soundButton.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  drawSoundButton();
  savePreference('sound', soundEnabled);
  playTone(490, 0.14, 660);
});

document.addEventListener('keydown', event => {
  if (state !== 'running' || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (!/^[1-9]$/.test(event.key)) return;
  event.preventDefault();
  harvest(plots[Number(event.key) - 1]);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'running') pauseRound();
});

selectLevel(levelIndex);
drawLevelCount();
drawAchievementCount();
drawSoundButton();
