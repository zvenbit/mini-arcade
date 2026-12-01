import {camp,control,readSave,writeSave} from '../shared/camp.js';
import {basket,advanceShot} from './logic.js';
import {forestCourt} from './scene.js';
const {ui,detail}=camp({id:'acornhoops',title:'橡果投篮',eyebrow:'ACORN FIELD CLUB',emblem:'◉',help:'在场上向左下拖动并松手，把橡果抛进藤篮。← → 调角度，↑ ↓ 调力度，空格投掷。',restart},['得分','最高']);
const canvas=document.createElement('canvas');canvas.width=canvas.height=700;canvas.tabIndex=0;canvas.setAttribute('aria-label','森林投篮场');ui.surface.append(canvas);
const draw=forestCourt(canvas);let clock=0;
let angle,power,attempt,score,streak,shot,drag,phase,age,last=0,best=readSave('acornhoops:best',0);
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function info(message){
  ui.score(score,best);ui.status(message||'第 '+(attempt+1)+' / 10 投');
  detail.textContent='仰角 '+Math.round(angle)+'° · 力度 '+Math.round(power)+' · 连中 '+streak;
}
function restart(){angle=60;power=88;attempt=score=streak=0;shot=drag=null;age=0;phase='aim';ui.hide();info();}
function shoot(){
  if(ui.blocked||phase!=='aim')return;
  shot={angle,power,time:0};drag=null;phase='flight';ui.sound('jump');info('橡果在空中');
}
function land(result){
  phase=result;age=0;
  if(result==='basket'){
    streak++;const points=2+Math.min(3,streak-1);score+=points;
    if(score>best){best=score;writeSave('acornhoops:best',best);}
    ui.sound('score');info('投进了！ ＋'+points+' 分');
  }else{streak=0;ui.sound('miss');info('擦篮而过');}
}
function next(){
  if(attempt===9){
    phase='end';ui.show('win','十投结束','本局 '+score+' 分 · 最高 '+best+' 分','再投十颗',restart);
  }else{attempt++;phase='aim';shot=null;info();}
}
function frame(now){
  let dt=Math.min(.05,(now-last)/1000);last=now;
  if(!ui.blocked){
    clock+=dt;
    if(phase==='flight'){
      while(dt>0&&phase==='flight'){const step=Math.min(dt,1/120);const result=advanceShot(shot,step,basket(attempt));dt-=step;if(result!=='flight')land(result);}
    }else if(phase==='basket'||phase==='miss'){age+=dt;if(age>.55)next();}
  }
  draw({phase,shot,angle,power,attempt,age,drag,clock});requestAnimationFrame(frame);
}
function adjust(da,dp){
  if(ui.blocked||phase!=='aim')return;
  angle=clamp(angle+da,24,82);power=clamp(power+dp,50,114);info();
}
function aim(e){
  const rect=canvas.getBoundingClientRect();
  const dx=(drag.x-e.clientX)*100/rect.width,dy=(e.clientY-drag.y)*100/rect.height;
  if(Math.hypot(dx,dy)<3)return false;
  angle=clamp(Math.atan2(dy,dx)*180/Math.PI,24,82);
  power=clamp(46+Math.hypot(dx,dy)*2,50,114);info();return true;
}
canvas.onpointerdown=e=>{if(ui.blocked||phase!=='aim'||!e.isPrimary||e.button!==0)return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);};
canvas.onpointermove=e=>{if(drag?.id===e.pointerId)aim(e);};
canvas.onpointerup=e=>{if(drag?.id!==e.pointerId)return;const valid=aim(e);drag=null;if(valid)shoot();};
canvas.onpointercancel=()=>drag=null;ui.onPause(()=>drag=null);
const keys={ArrowLeft:[2,0],ArrowRight:[-2,0],ArrowUp:[0,3],ArrowDown:[0,-3]};
for(const [text,da,dp] of [['仰角＋',2,0],['仰角－',-2,0],['力度＋',0,3],['力度－',0,-3]])control(ui,text,()=>adjust(da,dp));
control(ui,'投掷',shoot);
document.addEventListener('keydown',e=>{
  if(ui.blocked)return;
  if(keys[e.code]){e.preventDefault();adjust(...keys[e.code]);}
  else if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)shoot();}
});
restart();requestAnimationFrame(frame);
