import {camp,picker,control,readSave,writeSave} from '../shared/camp.js';
import {courses,step,radius} from './logic.js';
let level=0,ball,shots,angle,power,drag=null,moving=false,last=0;
const records=readSave('marbles:records',{});
const {ui,settings,detail}=camp({id:'marbles',title:'弹珠落袋',eyebrow:'AMBER POCKETS',emblem:'◉',help:'在台面向后拖，松手弹出。键盘 ← → 瞄准，↑ ↓ 调力度，空格击球。',restart},['杆数','本关最佳']);
const menu=picker(settings,`选择球台（共 ${courses.length} 关）`,courses.map((_,i)=>[i,`第 ${i+1} 台`]),0,v=>{level=Number(v);restart();});
const canvas=document.createElement('canvas');canvas.width=canvas.height=640;canvas.tabIndex=0;canvas.setAttribute('aria-label','弹珠球台，向后拖动击球');ui.surface.append(canvas);
const ctx=canvas.getContext('2d');
function disk(x,y,r,colors){
  const fill=ctx.createRadialGradient(x-r*.35,y-r*.42,0,x,y,r);
  colors.forEach(([stop,color])=>fill.addColorStop(stop,color));ctx.fillStyle=fill;
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function draw(){
  ctx.setTransform(6.4,0,0,6.4,0,0);ctx.clearRect(0,0,100,100);
  const [,hole,pins]=courses[level];
  disk(...hole,5.8,[[0,'#0e2b29'],[.78,'#071d1b'],[.82,'#61482a'],[.91,'#ffdf8b'],[1,'#98672d']]);
  for(const [x,y,r] of pins)disk(x,y,r,[[0,'#fff2bc'],[.3,'#e0b264'],[.78,'#946030'],[.92,'#f0cf81'],[1,'#4e3929']]);
  if (!moving && !ui.blocked){
    ctx.strokeStyle='#ffedbb';ctx.lineWidth=.55;ctx.setLineDash([1.2,1.4]);ctx.beginPath();ctx.moveTo(ball.x,ball.y);
    const len=5+power/3;ctx.lineTo(ball.x+Math.cos(angle)*len,ball.y+Math.sin(angle)*len);ctx.stroke();ctx.setLineDash([]);
  }
  disk(ball.x,ball.y,radius,[[0,'#fffdea'],[.15,'#fff4ac'],[.48,'#ffc155'],[.82,'#bf6a14'],[1,'#753815']]);
}
function update(){ui.score(shots,records[level]||'—');ui.status(moving?'弹珠滚动中':`第 ${level+1} / ${courses.length} 关 · 瞄准铜圈洞口`);detail.textContent=`力度 ${Math.round(power)}% · 方向 ${Math.round(angle*180/Math.PI)}°`;draw();}
function restart(){
  const [x,y]=courses[level][0];ball={x,y,vx:0,vy:0};moving=false;drag=null;shots=0;power=65;
  angle=Math.atan2(courses[level][1][1]-y,courses[level][1][0]-x);
  ui.hide();update();
}
function shoot(){if(moving||ui.blocked)return;const speed=power*1.25;ball.vx=Math.cos(angle)*speed;ball.vy=Math.sin(angle)*speed;shots++;moving=true;ui.sound('racket');update();}
function next(){level=(level+1)%courses.length;menu.value=level;restart();}
function finish(){
  moving=false;[ball.x,ball.y]=courses[level][1];records[level]=Math.min(records[level]||Infinity,shots);writeSave('marbles:records',records);
  update();ui.show('win','弹珠入袋！',`第 ${level+1} 台 · ${shots} 杆 · 最佳 ${records[level]} 杆`,level===courses.length-1?'再巡一圈':'下一张球台',next);draw();
}
function frame(now){
  if(!ui.blocked && moving){
    const dt=Math.min(.05,(now-last)/1000);
    for(let i=0;i<6;i++){
      const event=step(ball,courses[level],dt/6);
      if(event==='pocket'){finish();break;}
      if(event==='bounce')ui.sound('bounce');
    }
    if(moving && !ball.vx&&!ball.vy){moving=false;update();}
    draw();
  }
  last=now;requestAnimationFrame(frame);
}
function aim(e){
  const r=canvas.getBoundingClientRect(),dx=(drag.x-e.clientX)*100/r.width,dy=(drag.y-e.clientY)*100/r.height;
  if(Math.hypot(dx,dy)<1.3)return false;
  angle=Math.atan2(dy,dx);power=Math.max(12,Math.min(100,Math.hypot(dx,dy)*3));update();return true;
}
canvas.onpointerdown=e=>{if(ui.blocked||moving||!e.isPrimary)return;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId};};
canvas.onpointermove=e=>{if(drag?.id===e.pointerId)aim(e);};
canvas.onpointerup=e=>{if(drag?.id!==e.pointerId)return;const valid=aim(e);drag=null;if(valid)shoot();};
canvas.onpointercancel=()=>{drag=null;};ui.onPause(()=>{drag=null;});
document.addEventListener('keydown',e=>{
  if(ui.blocked||moving||e.target.tagName==='SELECT'||(e.code==='Space' && e.target.tagName==='BUTTON'))return;
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))return;
  e.preventDefault();
  if(e.code==='Space'){if(!e.repeat)shoot();return;}
  if(e.code==='ArrowLeft')angle-=Math.PI/60;
  if(e.code==='ArrowRight')angle+=Math.PI/60;
  if(e.code==='ArrowUp')power=Math.min(100,power+4);
  if(e.code==='ArrowDown')power=Math.max(12,power-4);
  update();
});
control(ui,'击球',shoot);restart();requestAnimationFrame(frame);
