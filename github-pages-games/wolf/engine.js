'use strict';

const roles = {
  wolf: ['狼人', '每晚与同伴选一名好人袭击。白天隐藏身份，争取让好人被放逐。'],
  seer: ['预言家', '每晚查验一名其他玩家，得知对方是狼人还是好人。'],
  witch: ['女巫', '各有一瓶解药和毒药。一夜只能用一瓶，可以自救。用完解药后看不到袭击目标。'],
  hunter: ['猎人', '遭袭或被放逐时可以开枪，带走一名在场玩家。中毒时无法开枪。'],
  town: ['村民', '通过发言与票型寻找狼人。保护真正的预言家，投票放逐可疑的人。']
};
const decks = {
  6:  ['wolf','wolf','seer','witch','town','town'],
  9:  ['wolf','wolf','wolf','seer','witch','hunter','town','town','town'],
  12: ['wolf','wolf','wolf','wolf','seer','witch','hunter','town','town','town','town','town']
};
const pick = list => list[Math.floor(Math.random()*list.length)];
const seat = id => id + ' 号';
const seats = ids => ids.map(seat).join('、');
const pack = p => p.role === 'wolf';
const botNames = ['小满','青禾','松风','鹿鸣','白露','星野','阿岚','木槿','长安','北辰','冬青'];
function shuffle(items) {
  const a = items.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function leaders(votes) {
  const counts = {};
  for (const id of Object.values(votes)) if (id) counts[id]=(counts[id]||0)+1;
  const max=Math.max(...Object.values(counts));
  return Object.keys(counts).map(Number).filter(id=>counts[id]===max);
}

class Match {
  constructor(size,local,preferred='random'){
    this.local=local;
    const deck=shuffle(decks[size]);
    if(!local && deck.includes(preferred)){
      const i=deck.indexOf(preferred);
      [deck[i],deck[0]]=[deck[0],deck[i]];
    }
    this.players=deck.map((role,i)=>({id:i+1,role,alive:true,checks:[],note:0,
      name:local?'':i===0?'你':botNames[i-1]}));
    this.log=[];
    this.ballots=[];
    this.speeches=[];
    this.cure=this.poison=true;
    this.day=0;
    this.startNight();
  }
  player(id){return this.players[id-1]}
  get living(){return this.players.filter(p=>p.alive)}
  get human(){return this.player(1)}
  get current(){return this.player(this.queue[0])}
  get aliveIds(){return this.living.map(p=>p.id)}
  get wolves(){return this.living.filter(pack)}
  others(p){return this.living.filter(t=>t!==p)}
  record(line){this.log.push('第 '+this.day+' 天 · '+line)}
  startNight(){
    this.day++;
    this.phase='night';
    this.round=1;
    this.attacks={};
    this.target=this.saved=this.poisoned=0;
    this.tie=[];
    this.queue=this.aliveIds;
    this.automate();
  }
  // Everyone takes a turn, so passing the phone never identifies a special role.
  get task(){
    const p=this.current;
    if(this.phase!=='night')return this.phase;
    if(this.round===1 && (pack(p)||p.role==='seer'))return p.role;
    if(this.round===2 && p.role==='witch')return 'witch';
    return 'rest';
  }
  choices(){
    const p=this.current, ids=this.others(p).map(t=>t.id);
    switch(this.task){
      case 'wolf':return ids.filter(id=>!pack(this.player(id)));
      case 'seer':return ids.filter(id=>!p.checks.some(c=>c.id===id));
      case 'witch':return this.poison?ids:[];
      case 'vote':return ids.filter(id=>!this.tie.length||this.tie.includes(id));
      default:return ids;
    }
  }
  // Advance automatic seats up to the next human input or public report.
  automate(){
    while(['night','vote','shot'].includes(this.phase)){
      if(!this.queue.length){
        if(this.phase==='vote'){this.tally();return}
        if(this.round===1){
          this.target=pick(leaders(this.attacks))||0;
          this.round=2;
          const witch=this.living.find(p=>p.role==='witch');
          if(witch && (this.cure||this.poison)){
            this.queue=this.local?this.aliveIds:[witch.id];
            continue;
          }
        }
        this.dawn();
        return;
      }
      if(this.local || (this.current.id===1 && !(this.task==='rest' && this.round===2)))return;
      this.apply(this.botAction());
    }
  }
  act(id){
    if(!this.current || !['night','vote','shot'].includes(this.phase))return false;
    const canSave=this.task==='witch' && this.cure && this.target;
    const canPass=this.task!=='wolf' && (this.task!=='seer'||!this.choices().length);
    if(!(this.choices().includes(id) || (id===0 && canPass) || (id===-1 && canSave)))return false;
    this.apply(id);
    this.automate();
    return true;
  }
  apply(id){
    const p=this.current;
    switch(this.task){
      case 'wolf':this.attacks[p.id]=id;break;
      case 'seer':if(id)p.checks.push({day:this.day,id,wolf:pack(this.player(id))});break;
      case 'witch':
        if(id===-1){this.saved=this.target;this.cure=false}
        if(id>0){this.poisoned=id;this.poison=false}
        break;
      case 'rest':if(id)p.note=id;break;
      case 'vote':this.votes[p.id]=id;break;
      case 'shot':
        if(id){this.remove(id);this.report.push('猎人开枪带走了 '+this.reveal(id))}
        else this.report.push('猎人放弃开枪');
        this.publish('shotResult');
        break;
    }
    this.queue.shift();
  }
  remove(id){this.player(id).alive=false}
  reveal(id){return seat(id)+'（'+roles[this.player(id).role][0]+'）'}
  dawn(){
    const dead=[...new Set([this.saved?0:this.target,this.poisoned].filter(Boolean))].sort((a,b)=>a-b);
    dead.forEach(id=>this.remove(id));
    this.report=[dead.length?'昨夜出局 · '+dead.map(id=>this.reveal(id)).join('、'):'平安夜，昨晚无人出局'];
    this.after='talk';
    this.shooter=dead.find(id=>this.player(id).role==='hunter' && id!==this.poisoned);
    this.publish('dawn');
  }
  startVote(){
    this.phase='vote';
    this.queue=this.aliveIds;
    this.votes={};
    this.automate();
  }
  tally(){
    const top=leaders(this.votes);
    this.ballots.push(this.votes);
    this.after='night';
    this.report=[];
    this.shooter=0;
    if(top.length===1){
      const id=top[0];
      this.remove(id);
      this.report.push(this.reveal(id)+' 被放逐');
      if(this.player(id).role==='hunter')this.shooter=id;
    }else if(top.length && !this.tie.length){
      this.tie=top;
      this.report.push(seats(top)+' 平票，进入加投');
      this.after='runoff';
    }else this.report.push((top.length?'再次平票':'全员弃票')+'，无人被放逐');
    this.report.push(Object.entries(this.votes).map(([id,v])=>id+' → '+(v||'弃')).join('　'));
    this.publish('tally');
  }
  publish(phase){
    this.phase=phase;
    this.report.forEach(line=>this.record(line));
    const n=this.wolves.length;
    this.winner=this.shooter?null:!this.living.length?'平局':!n?'好人':n*2>=this.living.length?'狼人':null;
  }
  next(){
    if(!['dawn','tally','shotResult'].includes(this.phase))return;
    if(this.shooter){
      this.queue=[this.shooter];this.shooter=0;
      this.phase='shot';this.report=[];this.automate();
    }else if(this.winner)this.phase='over';
    else if(this.after==='night')this.startNight();
    else if(this.after==='runoff')this.startVote();
    else this.discuss();
  }
  // Bots use their own checks, pack knowledge and public statements and votes.
  suspicion(p,t){
    const known=p.checks.find(c=>c.id===t.id);
    if(known)return known.wolf?100:-100;
    if(pack(p) && pack(t))return -8;
    let score=0;
    for(const v of this.ballots.slice(-3)){
      const target=this.player(v[t.id]);
      if(target && !target.alive)score+=pack(target)?-1.3:1;
      if(v[t.id]===p.id)score+=0.7;
    }
    for(const s of this.speeches){
      const speaker=this.player(s.by);
      const weight=!speaker.alive?(pack(speaker)?-0.4:1.4):1;
      if(s.id===t.id)score+=weight*({suspect:0.55,trust:-0.4,bad:1.55,good:-1.1}[s.type]||0);
      if(s.by===t.id && ['bad','good'].includes(s.type)){
        const check=this.player(s.id);
        if(p.role==='seer'||(!check.alive && pack(check)!==(s.type==='bad')))score+=4;
        else score-=0.5;
      }
    }
    return score;
  }
  best(p,ids){
    return ids.map(id=>({id,score:this.suspicion(p,this.player(id))+Math.random()*2.3}))
      .sort((a,b)=>b.score-a.score)[0]?.id||0;
  }
  botAction(){
    const p=this.current, ids=this.choices();
    switch(this.task){
      case 'wolf':{
        if(this.attacks[1])return this.attacks[1];
        const claimed=ids.filter(id=>this.speeches.some(s=>s.by===id && ['bad','good'].includes(s.type)));
        const first=ids.filter(id=>id!==1);
        return pick(claimed.length?claimed:this.day===1 && first.length?first:ids);
      }
      case 'seer':return pick(ids)||0;
      case 'witch':{
        if(this.cure && this.target && (p.id===this.target||this.day>1||Math.random()<0.55))return -1;
        const id=this.best(p,ids);
        return id && this.day>1 && this.suspicion(p,this.player(id))>1? id:0;
      }
      case 'vote':case 'shot':return this.best(p,ids);
      default:return 0;
    }
  }
  discuss(){
    this.phase='talk';
    this.lines=[];
    if(this.local)return;
    const bots=shuffle(this.living.filter(p=>p.id!==1));
    const breakAt=this.human.alive?Math.floor(bots.length/2):bots.length;
    this.remaining=bots.slice(breakAt).map(p=>p.id);
    bots.slice(0,breakAt).forEach(p=>this.speakBot(p));
    if(!this.human.alive)this.phase='debate';
  }
  speakBot(p){
    const checks=p.checks.filter(c=>this.player(c.id).alive);
    const info=checks.find(c=>c.wolf)||checks.at(-1);
    if(info)return this.say(p,info.wolf?'bad':'good',info.id);
    const id=this.best(p,this.others(p).map(t=>t.id));
    const counter=pack(p) && this.lines.some(s=>s.type==='bad' && s.id===p.id);
    if(counter||pack(p) && Math.random()<0.18)return this.say(p,'bad',id);
    const defend=this.others(p).filter(t=>t.id!==id);
    if(defend.length && Math.random()<0.22)return this.say(p,'trust',pick(defend).id);
    this.say(p,'suspect',id);
  }
  say(p,type,id){
    const target=seat(id);
    const last=this.ballots.at(-1)?.[id];
    const reason=last && !this.player(last).alive && !pack(this.player(last));
    const words={
      bad:'我是预言家，查到 '+target+' 是狼人。',
      good:'我跳预言家，'+target+' 是我验过的好人。',
      trust:pick(['我暂时相信 '+target+'，这轮先留着。','我觉得 '+target+' 像好人。']),
      suspect:reason?target+' 投过出局的好人，我想听解释。':pick(['我怀疑 '+target+'，这轮想投他。','我更想听 '+target+' 解释自己的身份。',target+' 嫌疑很大，建议重点看。']),
      pass:'我先听听其他人的意见。'
    };
    const s={by:p.id,type,id,text:words[type]};
    this.lines.push(s);this.speeches.push(s);
    this.record(seat(p.id)+' · '+s.text);
  }
  speak(type,id){
    if(this.phase!=='talk'||this.local||!this.human.alive)return;
    if(type!=='pass' && !this.others(this.human).some(p=>p.id===id))return;
    this.say(this.human,type,id);
    this.remaining.forEach(i=>this.speakBot(this.player(i)));
    this.phase='debate';
  }
}
if(typeof module!=='undefined')module.exports={Match,decks,roles};
