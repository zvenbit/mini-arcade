import {camp,picker,readSave,writeSave} from '../shared/camp.js';
import {chart,closest,windowGood,suites} from './logic.js';
const {ui,detail,settings}=camp({id:'valleybeat',title:'跟随节拍',eyebrow:'FOLLOW THE BEAT',emblem:'♫',help:'太阳到左鼓按 F，月牙到右鼓按 J；也可点鼓面。跟着前四声预备拍，音符碰到金线时敲。',restart},['得分','连击']);
let level=Number(readSave('valleybeat:level',0));if(!Number.isInteger(level)||level<0||level>=50)level=0;
const menu=picker(settings,'乐谱',Array.from({length:50},(_,i)=>[i,suites[Math.floor(i/10)][0]+' · 第 '+(i+1)+' 首']),level,v=>{level=Number(v);restart();});
const lanes=document.createElement('div');lanes.className='beat-lanes';ui.surface.append(lanes);
const flash=document.createElement('span');flash.className='beat-call';ui.surface.append(flash);
const pads=[0,1].map(i=>{
  const b=document.createElement('button');b.className='drum lane-'+i;b.textContent=i?'☾　J':'☀　F';b.ariaLabel=i?'月鼓 J':'日鼓 F';ui.surface.append(b);
  b.onpointerdown=e=>{if(e.button===0){e.preventDefault();strike(i);}};
  b.onclick=e=>{if(e.detail===0)strike(i);};return b;
});
const fx=document.createElement('div');fx.className='rhythm-fx';fx.setAttribute('aria-hidden','true');
const streak=document.createElement('b');streak.className='streak';streak.hidden=true;fx.append(streak);ui.surface.append(fx);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function resetFeedback(){
  streak.hidden=true;fx.querySelectorAll('.impact').forEach(el=>el.remove());
}
function hitEffect(lane,perfect){
  const burst=document.createElement('span');
  burst.className='impact side-'+lane+(perfect?' perfect':'');fx.append(burst);
  burst.addEventListener('animationend',()=>burst.remove(),{once:true});
  if(combo<2)return;
  const milestone=combo%5===0;
  streak.hidden=false;streak.textContent=combo+' 连击';streak.classList.toggle('milestone',milestone);
  streak.getAnimations().forEach(anim=>anim.cancel());
  if(!reduced.matches)streak.animate([
    {transform:'translateX(-50%) scale(.84)',opacity:.8},
    {transform:'translateX(-50%) scale('+(milestone?'1.28':'1.12')+')',offset:.38},
    {transform:'translateX(-50%) scale(1)',opacity:1}
  ],{duration:milestone?410:220,easing:'ease-out'});
  if(milestone)ui.sound('comboBell');
}
let tune,elapsed,lastBeat,points,combo,peak,hits,clock=0,flashUntil=0,nodes;
function restart(){
  resetFeedback();tune=chart(level);elapsed=points=combo=peak=hits=0;lastBeat=-1;menu.value=level;writeSave('valleybeat:level',level);
  lanes.replaceChildren();nodes=tune.notes.map(n=>{
    const note=document.createElement('span');note.className='note lane-'+n.lane;note.textContent=n.lane?'☾':'☀';note.hidden=true;lanes.append(note);return note;
  });flash.textContent='';ui.hide();ui.score(0,0);detail.textContent='第 '+(level+1)+' 首 · '+Math.round(60/tune.beat)+' BPM · 最佳 '+(Number(readSave('valleybeat:best:'+level,0))||0)+' 分';
  ui.status('太阳在左，月牙在右');ui.show('ready','准备敲鼓','先听四拍，等第一个音符落到金线上。','开始演奏',()=>ui.hide());
}
function feedback(text){flash.textContent=text;flashUntil=elapsed+.38;}
function strike(lane){
  if(ui.blocked)return;
  if(!reduced.matches)pads[lane].animate([{filter:'brightness(1.65)',transform:'scale(.96)'},{filter:'none'}],{duration:130});
  ui.sound(lane?'moonDrum':'sunDrum');
  const i=closest(tune.notes,elapsed,lane);
  if(i<0){streak.hidden=true;combo=0;ui.score(points,combo);feedback('空拍');return;}
  const n=tune.notes[i],perfect=Math.abs(elapsed-n.time)<.079;
  n.state='hit';hits++;combo++;peak=Math.max(peak,combo);points+=(perfect?100:65)+Math.min(25,combo);
  hitEffect(lane,perfect);feedback(perfect?'正中拍心':'合拍');ui.score(points,combo);
}
function finish(){
  const rate=Math.round(hits/tune.notes.length*100),won=hits/tune.notes.length>=.65;
  const key='valleybeat:best:'+level;if(points>Number(readSave(key,0)))writeSave(key,points);
  ui.show(won?'win':'over',won?'合奏完成':'再听一次节奏','命中 '+rate+'% · 最长连击 '+peak,won&&level<49?'下一首':'再奏一遍',()=>{if(won&&level<49)level++;restart();});
}
function tick(t){
  const dt=Math.min(.06,(t-clock)/1000);clock=t;
  if(!ui.blocked){
    elapsed+=dt;const beat=Math.floor(elapsed/tune.beat);
    if(beat!==lastBeat){
      lastBeat=beat;ui.sound(beat<4?'countBeat':'melody'+suites[Math.floor(level/10)][1][(beat-4+level)%8]);
      if(beat<4)feedback(String(4-beat));
    }
    if(elapsed>flashUntil)flash.textContent='';
    tune.notes.forEach((n,i)=>{
      const offset=n.time-elapsed,el=nodes[i];
      if(!n.state&&offset < -windowGood){n.state='miss';streak.hidden=true;combo=0;ui.score(points,0);feedback('漏拍');}
      el.hidden=Boolean(n.state)||offset>tune.beat*3;
      if(!el.hidden)el.style.top=(86-offset/(tune.beat*3)*85)+'%';
    });
    if(elapsed>=tune.end)finish();
  }
  requestAnimationFrame(tick);
}
document.addEventListener('keydown',e=>{if(!ui.blocked&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&['KeyF','KeyJ'].includes(e.code)){e.preventDefault();strike(Number(e.code==='KeyJ'));}});
restart();requestAnimationFrame(tick);
