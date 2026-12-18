'use strict';

const main=document.querySelector('main'),header=document.querySelector('header'),modal=document.querySelector('dialog');
const icons={
  back:'<path d="M20 12H4m7 7-7-7 7-7"/>',
  next:'<path d="m9 5 7 7-7 7"/>',
  close:'<path d="M5 5l14 14M5 19 19 5"/>',
  book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1m6 0 4-1m-14 4 4 1m6 0 4-1"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
  solo:'<path d="m3 2 4 1 12 13-3 3L3 6zM13 21l8-8m-3.5 4.5 4 4M21 2l-4 1-4 4 3 3 5-4zM8 13l-3 3 3 3 3-3M3 13l8 8m-4-4-5 5"/>',
  local:'<circle cx="12" cy="8" r="3.4"/><path d="M5.8 20v-1c0-7 12.4-7 12.4 0v1zM18 6a3 3 0 0 1 0 6m1 2q4 0 4 5h-2M6 6a3 3 0 0 0 0 6m-1 2q-4 0-4 5h2"/>',
  moon:'<path d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11ZM17 2v7m-3.5-3.5h7"/>',
  sun:'<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 4v3"/>',
  log:'<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2"/>',
  check:'<path d="m4 13 5 5L20 6"/>'
};
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[name]+'</svg>';
const face=role=>'<i class="face '+role+'" aria-hidden="true"></i>';
const btn=(action,label,cls='',attrs='')=>'<button class="'+cls+'" data-act="'+action+'" '+attrs+'>'+label+'</button>';
const primary=(action,label,disabled=false)=>btn(action,label,'primary',disabled?'disabled':'');
const gold=t=>'<div class="kicker">'+t+'</div>';
const row=html=>'<div class="row">'+html+'</div>';
const heading=(k,h,p='')=>gold(k)+'<h2>'+h+'</h2>'+(p?'<p>'+p+'</p>':'');
const key='moon-werewolf-v1';
let game=null,local=false,size=9,preferred='random',open=false,selected=null,statement='suspect';
let sound=false,audio=null,timer=0;

function tone(hz,delay=0,duration=0.23){
  if(!sound||!audio)return;
  const at=audio.currentTime+delay, osc=audio.createOscillator(),gain=audio.createGain();
  osc.frequency.value=hz;
  gain.gain.setValueAtTime(0,at);
  gain.gain.linearRampToValueAtTime(.055,at+.016);
  gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
  osc.connect(gain).connect(audio.destination);osc.start(at);osc.stop(at+duration);
}
function setHeader(){
  const left=game?btn('quit',icon('back')+'退出对局','link'):'<a class="link" href="index.html">'+icon('back')+'小游戏合集</a>';
  header.innerHTML=left+'<div>'+(game?btn('log',icon('log')+'记录','link'):'')+btn('rules',icon('book')+(game?'规则':'玩法说明'),'link')+
    btn('audio',icon(sound?'sound':'mute'),'sound','aria-label="'+(sound?'关闭音效':'开启音效')+'"')+'</div>';
}
function home(){
  const mode=(id,label,sub)=>btn(id,icon(id)+'<span><b>'+label+'</b><small>'+sub+'</small></span>'+icon('next'),'mode '+id);
  return '<section class="menu"><h1>狼人杀</h1><div class="brand"><i></i>WEREWOLF<i></i></div>'+
    mode('solo','单人对战','与电脑玩家一较高下')+mode('local','同桌聚会','多人共用一部手机')+
    btn('guide','<span>'+Object.keys(roles).map(face).join('')+'</span>角色图鉴'+icon('next'),'guide')+'</section>';
}
function show(title,body){
  modal.innerHTML=btn('close',icon('close'),'close','aria-label="关闭"')+'<h2 id="modal-title">'+title+'</h2>'+body;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function guide(){
  show('角色图鉴',Object.entries(roles).map(([id,[name,desc]])=>'<article>'+face(id)+'<div><b>'+name+'</b><p>'+desc+'</p></div></article>').join(''));
}
function rules(){
  show('玩法说明','<div class="rules"><b>获胜条件</b><p>好人要找出并放逐全部狼人。狼人存活人数达到好人人数时获胜。猎人先结算技能，若全员出局则平局。</p>'+
    '<b>入夜</b><p>狼人选择袭击目标，票多者遇袭，平票随机。预言家查验身份，女巫随后用药。出局时公开身份。</p>'+
    '<b>白天</b><p>依次发言，然后秘密投票，结算时公开票型。不能投自己。最高票同票时，全员在平票者中加投一次，再平票或全员弃票则无人出局。</p>'+
    '<b>单人对战</b><p>你是 1 号。选择发言立场和对象，电脑玩家会参考发言、查验和历史投票。你出局后可以继续观战。</p>'+
    '<b>同桌聚会</b><p>按座位号传手机，其他人请移开视线。上半夜狼人和预言家行动，下半夜女巫用药，其他人也要接过手机保密。夜间标记只对本人可见。白天请当面讨论。</p></div>'+btn('guide','查看角色图鉴 '+icon('next'),'secondary'));
}
function setup(){
  const counts=Object.keys(roles).filter(r=>decks[size].includes(r));
  const opt=(act,value,html,on)=>btn(act+':'+value,html,on?'chosen':'','aria-pressed="'+on+'"');
  show(local?'同桌聚会':'单人对战',
    '<p>'+(local?'一人一座，按顺序传递手机，系统担任法官。':'你坐在 1 号位，其他座位由电脑玩家参与。')+'</p>'+
    '<h3>对局人数</h3>'+row([6,9,12].map(n=>opt('size',n,n+' 人',n===size)).join(''))+
    '<h3>'+(local?'身份配置':'选择身份')+'</h3><div class="deck">'+(!local?opt('pick','random',face('hidden')+'随机',preferred==='random'):'')+
    counts.map(r=>{
      const card=face(r)+roles[r][0]+' ×'+decks[size].filter(id=>id===r).length;
      return local?'<div>'+card+'</div>':opt('pick',r,card,preferred===r);
    }).join('')+'</div>'+primary('start',local?'开始发牌':'进入游戏'));
}
function identity(p){
  const extra=pack(p)?'在场狼队友 · '+(seats(game.wolves.filter(t=>t!==p).map(t=>t.id))||'无'):
    p.role==='seer'?p.checks.map(c=>seat(c.id)+(c.wolf?' 是狼人':' 是好人')).join('　'):
    p.role==='witch'?'解药 ×'+Number(game.cure)+'　毒药 ×'+Number(game.poison):'';
  return '<div class="identity">'+face(p.role)+'<div><b>'+seat(p.id)+' · '+roles[p.role][0]+'</b><p>'+roles[p.role][1]+'</p>'+
    (extra?'<strong>'+extra+'</strong>':'')+'</div></div>';
}
function board(active=false,reveal=false){
  const g=game,me=g.local?null:g.human;
  const allowed=active?(g.phase==='talk'?g.others(me).map(p=>p.id):g.choices()):[];
  return '<div class="board n'+g.players.length+'">'+g.players.map(p=>{
    const known=me?.checks.find(c=>c.id===p.id);
    const visible=reveal || !p.alive || me===p || (me && pack(me) && pack(p)) || known?.wolf;
    const label=visible?roles[p.role][0]:known?'好人':p.name;
    const cls='seat '+(p.alive?'':'dead ')+(active && selected===p.id?'chosen ':'')+(me===p?'mine':'');
    const html='<b>'+seat(p.id)+'</b><small>'+(me===p?'你 · ':'')+label+(p.alive?'':' · 出局')+'</small>';
    return active && allowed.includes(p.id)?btn('target:'+p.id,html,cls):'<div class="'+cls+'">'+html+'</div>';
  }).join('')+'</div>';
}
function privateTurn(){
  const g=game,p=g.current,night=g.phase==='night',task=g.task;
  const title=night?'第 '+g.day+' 夜 · '+(g.round===1?'上半夜':'下半夜'):task==='shot'?'猎人时刻':g.tie.length?'平票加投':'放逐投票';
  if(!open && (g.local || night && g.day===1 && g.round===1)){
    return '<div class="pass">'+gold(title)+face('hidden')+'<h2>'+(g.local?'请交给 '+seat(p.id):'你的身份已就位')+'</h2><p>'+
      (g.local?'请其他玩家移开视线，确认座位后再打开。':'你是 1 号玩家，准备好进入第一个夜晚。')+'</p>'+
      primary('open',icon('lock')+(night?'查看身份':task==='shot'?'查看技能':'开始投票'))+'</div>';
  }
  const checkResult=g.pendingCheck?seat(g.pendingCheck)+(pack(g.player(g.pendingCheck))?' 是狼人':' 是好人'):'';
  if(checkResult)return heading(title,'查验结果')+face(checkResult.includes('狼人')?'wolf':'hidden')+'<h2>'+checkResult+'</h2>'+primary('finish',g.local?'隐藏并传递':'结束查验');
  let h,tip='',action,opts='',canSkip=true;
  const available=g.choices().length;
  if(task==='wolf'){h='选择袭击目标';action='确认袭击';canSkip=false;tip=g.local?'同伴分开选择，平票随机决定目标。':'你的狼队友会跟随你的选择。'}
  if(task==='seer'){h=available?'选择查验对象':'已查验所有在场玩家';action='确认查验';canSkip=!available}
  if(task==='witch'){
    h=g.cure?'今晚 '+seat(g.target)+' 遇袭':'女巫请行动';
    tip=g.poison?'选择座位用毒药，每晚只能使用一瓶药。':'毒药已用完。';
    action='使用毒药';
    if(g.cure)opts=btn('target:-1','用解药救 '+seat(g.target),selected===-1?'chosen':'secondary');
  }
  if(task==='rest'){
    const later=g.round===1 && p.role==='witch' && (g.cure||g.poison);
    h=later?'下半夜再用药':'静候天亮';
    tip='本轮无需使用技能。可私下标记怀疑对象。';
    action='标记';
  }
  if(task==='vote'){h=g.tie.length?'加投 · '+seats(g.tie):'投票放逐一人';action='确认投票';tip='投票结束后公开所有选票。'}
  if(task==='shot'){h='猎人要开枪吗？';action='确认开枪'}
  const note=p.note && g.player(p.note).alive?'<p>你的标记 · '+seat(p.note)+'</p>':'';
  const skip={vote:'弃票',shot:'放弃开枪',rest:g.local?'隐藏并传递':p.role==='witch' && (g.cure||g.poison)?'进入下半夜':'结束夜晚',witch:'不用药',seer:'继续'}[task];
  return gold(title)+(night||g.local?identity(p):'')+'<h2>'+h+'</h2><p>'+tip+'</p>'+note+
    (available?board(true):'')+opts+row((canSkip?btn('pass',skip,'secondary'):'')+
    (available||selected===-1?primary('confirm',selected===-1?'确认救人':action+(selected?' · '+seat(selected):''),selected===null):''));
}
function discussion(){
  const g=game,waiting=g.phase==='talk';
  if(g.local)return heading('第 '+g.day+' 天','自由讨论','按座位轮流发言，讨论结束后传手机投票。')+
    board()+row(btn('timer','开始计时 · 3:00','secondary')+primary('vote','进入投票'));
  const lines=g.lines.map(s=>'<div class="speech '+(s.by===1?'self':'')+'"><b>'+seat(s.by)+' '+g.player(s.by).name+'</b><span>'+s.text+'</span></div>').join('');
  return heading('第 '+g.day+' 天',waiting?'轮到你发言':'发言结束')+'<div class="lines">'+lines+'</div>'+
    (waiting?'<h3>选择发言和对象</h3>'+row([['suspect','怀疑'],['trust','信任'],['bad','验出狼人'],['good','验出好人']].map(([id,label])=>btn('stance:'+id,label,statement===id?'chosen':'')).join(''))+
    board(true)+row(btn('silent','跳过发言','secondary')+primary('speak','发言'+(selected?' · '+seat(selected):''),!selected)):
    board()+primary('vote',g.human.alive?'进入投票':'查看投票结果'));
}
function content(){
  const g=game,phase=g.phase;
  if(['night','vote','shot'].includes(phase))return privateTurn();
  if(['talk','debate'].includes(phase))return discussion();
  if(phase==='over')return heading('终局揭晓',g.winner==='平局'?'平局':g.winner+'阵营获胜',
    '共 '+g.day+' 天'+(g.local?'':'　你的身份 · '+roles[g.human.role][0]))+
    '<div class="final">'+g.players.map(p=>'<div>'+face(p.role)+seat(p.id)+' · '+roles[p.role][0]+'</div>').join('')+'</div>'+
    row(btn('home','返回大厅','secondary')+primary('again','再来一局'));
  const label=g.shooter?'猎人行动':g.winner?'查看结局':{talk:'进入讨论',runoff:'开始加投',night:'进入下一夜'}[g.after];
  return heading('第 '+g.day+' 天',{dawn:'天亮了',tally:'投票结果',shotResult:'猎人行动'}[phase])+
    '<div class="report">'+g.report.join('<br>')+'</div>'+board()+primary('next',label);
}
function save(){
  try{
    if(game)sessionStorage.setItem(key,JSON.stringify(game));
    else sessionStorage.removeItem(key);
  }catch{}
}
function render(){
  clearInterval(timer);
  document.body.className=!game?'home':game.phase==='night'?'night':'day';
  setHeader();
  main.innerHTML=game?'<section class="panel">'+content()+'</section>':home();
  if(game?.phase==='debate'){
    const lines=main.querySelector('.lines');
    lines.scrollTop=lines.scrollHeight;
  }
  save();
}
function advance(){
  selected=null;open=false;statement='suspect';
  render();
  window.scrollTo(0,0);
  if(game?.phase==='dawn'){tone(440);tone(660,.16,.65)}
  if(game?.phase==='over')[392,494,587,784].forEach((n,i)=>tone(n,i*.14,.7));
}
function commit(id){
  if(game.task==='seer' && id){
    game.pendingCheck=id;
    render();return;
  }
  if(game.act(id))advance();
}
function countdown(button){
  if(button.dataset.running){clearInterval(timer);button.removeAttribute('data-running');button.textContent='重新计时 · 3:00';return}
  const end=Date.now()+180000;
  button.dataset.running='1';
  function tick(){
    const left=Math.max(0,Math.ceil((end-Date.now())/1000));
    button.textContent='停止 · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
    if(!left){clearInterval(timer);button.textContent='时间到 · 再计时';button.removeAttribute('data-running');tone(660,0,.7)}
  }
  tick();timer=setInterval(tick,250);
}
// Re-cover the private screen when someone switches apps during a handoff.
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && game?.local && open){
    open=false;
    selected=null;
    render();
  }
});
document.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button||button.disabled)return;
  const [id,v]=button.dataset.act.split(':');
  if(id==='open' && game.local && e.detail>1)return;
  if(id==='audio'){
    if(!audio && window.AudioContext)audio=new AudioContext();
    audio?.resume();sound=!sound;setHeader();
  }
  tone(330);
  switch(id){
    case 'solo':case 'local':local=id==='local';preferred='random';setup();break;
    case 'size':size=Number(v);if(!decks[size].includes(preferred))preferred='random';setup();break;
    case 'pick':preferred=v;setup();break;
    case 'again':game=null;advance();setup();break;
    case 'start':modal.close();game=new Match(size,local,preferred);advance();break;
    case 'close':modal.close();break;
    case 'guide':guide();break;
    case 'rules':rules();break;
    case 'quit':show('退出对局？','<p>本局进度会清除。</p>'+row(btn('close','继续游戏','secondary')+primary('home','确认退出')));break;
    case 'home':modal.close();game=null;advance();break;
    case 'log':show('对局记录',(!game.local?identity(game.human):'')+
      (game.log.length?game.log.slice().reverse().map(line=>'<p class="entry">'+line+'</p>').join(''):'<p>天亮后会在这里记录公开事件。</p>'));break;
    case 'open':open=true;render();break;
    case 'target':selected=Number(v);render();break;
    case 'stance':statement=v;render();break;
    case 'pass':commit(0);break;
    case 'confirm':commit(selected);break;
    case 'finish':game.act(game.pendingCheck);delete game.pendingCheck;advance();break;
    case 'timer':countdown(button);break;
    case 'next':game.next();advance();break;
    case 'vote':game.startVote();advance();break;
    case 'silent':game.speak('pass',0);advance();break;
    case 'speak':game.speak(statement,selected);advance();break;
  }
});
try{
  const data=JSON.parse(sessionStorage.getItem(key));
  if(data){game=Object.assign(Object.create(Match.prototype),data);local=game.local;size=game.players.length}
}catch{}
document.querySelector('.sparks').innerHTML=Array.from({length:32},()=>'<i style="left:'+Math.random()*100+'%;animation-delay:-'+Math.random()*16+'s;animation-duration:'+(8+Math.random()*8)+'s"></i>').join('');
render();
