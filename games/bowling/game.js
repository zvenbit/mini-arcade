import {camp,control,readSave,writeSave} from '../shared/camp.js';
import {rack,roll,step} from './logic.js';
const {ui,detail}=camp({id:'bowling',title:'口袋保龄球',eyebrow:'PINEWOOD LANES',emblem:'●',help:'在球道下半区向前滑动投球。也可移动瞄准线后按空格。',restart},['倒瓶','最佳']);
const canvas=document.createElement('canvas');
canvas.width=600;canvas.height=600;canvas.tabIndex=0;canvas.setAttribute('aria-label','保龄球道，左右键调整角度，空格投球');ui.surface.append(canvas);
const ctx=canvas.getContext('2d');
let pins,ball,round,attempt,total,angle,speed,startX,elapsed,rolling,drag,lastTime=0;
let best=readSave('bowling:best',0);
function project(x,y){const depth=.55+.45*y/145;return [(50+(x-50)*depth)*6,28+y*3.77];}
function dot(x,y,r,colors){
  const paint=ctx.createRadialGradient(x-r*.35,y-r*.45,r*.02,x,y,r);
  colors.forEach(([at,col])=>paint.addColorStop(at,col));
  ctx.fillStyle=paint;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function line(a,b,color,width){
  ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function draw(){
  const wood=ctx.createLinearGradient(0,0,0,600);
  wood.addColorStop(0,'#a86939');wood.addColorStop(.45,'#ecc18a');wood.addColorStop(1,'#d8a065');
  ctx.fillStyle='#1a423c';ctx.fillRect(0,0,600,600);
  ctx.beginPath();[project(0,0),project(100,0),project(100,146),project(0,146)].forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=wood;ctx.fill();
  for(let x=12;x<90;x+=6)line(project(x,0),project(x,145),'#97602f40',1.5);
  for(const x of [5,95])line(project(x,0),project(x,145),'#634937',12);
  for(let i=-3;i<=3;i++){const [x,y]=project(50+i*6,84+Math.abs(i)*1.7);ctx.fillStyle='#895432';ctx.beginPath();ctx.moveTo(x,y-4);ctx.lineTo(x+3,y+3);ctx.lineTo(x-3,y+3);ctx.fill();}
  if(!rolling&&!ui.blocked){ctx.setLineDash([7,6]);line(project(startX,125),project(startX+Math.tan(angle*Math.PI/180)*78,47),'#fff5c6',3);ctx.setLineDash([]);}
  for(const p of [...pins].sort((a,b)=>a.y-b.y)){
    if(p.removed||p.y<0||p.x<0||p.x>100)continue;
    const [x,y]=project(p.x,p.y);
    ctx.save();ctx.translate(x,y);if(p.down)ctx.rotate(p.vx<0?-1.1:1.1);
    ctx.fillStyle='#573a2e55';ctx.beginPath();ctx.ellipse(3,1,11,4,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(-6,0);ctx.bezierCurveTo(-14,-8,-3,-15,-4,-20);ctx.bezierCurveTo(-10,-35,10,-35,4,-20);ctx.bezierCurveTo(3,-15,14,-8,6,0);ctx.closePath();
    const ivory=ctx.createLinearGradient(-9,0,9,0);ivory.addColorStop(0,'#d7bda0');ivory.addColorStop(.45,'#fff9e8');ivory.addColorStop(1,'#bea48b');ctx.fillStyle=ivory;ctx.fill();line([-4,-18],[4,-18],'#d75337',3);ctx.restore();
  }
  if(ball.y>=0){
    const [x,y]=project(ball.x,ball.y),r=14+ball.y*.1;
    dot(x,y-r*.4,r,[[0,'#baf6df'],[.25,'#5bc0ac'],[.72,'#197672'],[1,'#144d50']]);
    for(const [dx,dy] of [[-.27,-.34],[.03,-.48],[.16,-.17]])dot(x+dx*r,y-r*.4+dy*r,r*.09,[[0,'#173b38'],[1,'#28615b']]);
  }
}
function status(){
  ui.score(total,best);ui.status('第 '+round+' / 3 轮 · 第 '+attempt+' 投');
  detail.textContent='角度 '+Math.round(angle)+'° · 力度 '+Math.round(speed/1.9)+'%';draw();
}
function ready(){
  const startingSpots=[42,61,36];
  startX=startingSpots[round-1];angle=0;speed=135;drag=null;rolling=false;ball=roll(startX,0,0);status();
}
function restart(){round=1;attempt=1;total=0;pins=rack();ui.hide();ready();}
function shoot(){if(ui.blocked||rolling)return;ball=roll(startX,angle,speed);rolling=true;elapsed=0;ui.sound('racket');}
function result(){
  rolling=false;
  const down=pins.filter(p=>p.down&&!p.removed);
  total+=down.length;for(const pin of down)pin.removed=true;
  const cleared=pins.every(p=>p.removed);
  const label=cleared?(attempt===1?'全中！':'补中！'):down.length?'击倒 '+down.length+' 瓶':'这球擦过去了';
  if(cleared||attempt===2){
    if(round===3){best=Math.max(total,best);writeSave('bowling:best',best);ui.score(total,best);ui.show('win','三轮完赛',label+' · 总计 '+total+' / 30 瓶','再打一场',restart);draw();return;}
    round++;attempt=1;pins=rack();
  }else attempt++;
  ready();ui.status(label+' · 第 '+round+' 轮第 '+attempt+' 投');
}
function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
function swipe(e){
  const r=canvas.getBoundingClientRect();
  return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary||ui.blocked||rolling)return;
  const point=swipe(e);if(point.y<.5)return;
  drag={...point,id:e.pointerId,time:performance.now()};canvas.setPointerCapture(e.pointerId);
  startX=clamp(50+(point.x-.5)*106,12,88);ball=roll(startX,0,0);draw();
};
function adjust(point){
  const dy=drag.y-point.y;if(dy<.025)return false;
  angle=clamp(Math.atan2(point.x-drag.x,dy)*180/Math.PI,-30,30);
  speed=clamp(70+dy*70000/Math.max(80,performance.now()-drag.time),75,190);status();return true;
}
canvas.onpointermove=e=>{if(drag?.id===e.pointerId)adjust(swipe(e));};
canvas.onpointerup=e=>{if(drag?.id!==e.pointerId)return;const valid=adjust(swipe(e));drag=null;if(valid)shoot();};
canvas.onpointercancel=()=>drag=null;ui.onPause(()=>drag=null);
function aim(delta){if(!rolling&&!ui.blocked){angle=clamp(angle+delta,-30,30);status();}}
control(ui,'向左瞄准',()=>aim(-2));control(ui,'投球',shoot);control(ui,'向右瞄准',()=>aim(2));
document.addEventListener('keydown',e=>{
  if(ui.blocked||rolling)return;
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)shoot();}
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){e.preventDefault();
    if(e.code==='ArrowLeft'||e.code==='ArrowRight')aim(e.code==='ArrowLeft'?-2:2);
    else {speed=clamp(speed+(e.code==='ArrowUp'?8:-8),75,190);status();}
  }
});
function frame(now){
  if(rolling&&!ui.blocked){
    const dt=Math.min(.045,(now-lastTime)/1000);elapsed+=dt;let impacts=0;
    for(let i=0;i<6;i++)impacts+=step(ball,pins,dt/6);
    if(impacts)ui.sound('brick');draw();
    if(ball.y< -35||elapsed>3.2)result();
  }
  lastTime=now;requestAnimationFrame(frame);
}
restart();requestAnimationFrame(frame);
