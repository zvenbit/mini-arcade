import {campaign,element} from '../shared/market-ui.js';
import {control} from '../shared/camp.js';
import {rounded,gradient} from '../shared/club-canvas.js';
import {keys,stage,clamp} from '../shared/series.js';
import {levelData,dig,advance} from './logic.js';
const game=campaign({id:'sandflow',title:'挖沙引球',eyebrow:'Sunny cove',help:'划开沙子，引导小球进同色桶。可以先挖再放球，卡住时继续挖。方向键移动，空格挖沙，回车放球。'},['入桶','总数'],load);
const {ui,detail}=game;
const {canvas,ctx,loop,point,label}=stage(ui,'海滩沙坑');
const mask=document.createElement('canvas');mask.width=mask.height=180;
const layer=mask.getContext('2d');
const colors=['#f33744','#1298f7','#9a43ee'];
const release=element(ui.surface,'button','pour-balls','放球 ▶');
let s,last,dust,tip,cursor,showCursor,space,dirty,total;
function load(level){
  s=levelData(level);last=null;dust=[];tip=false;showCursor=space=false;dirty=true;
  total=s.balls.length;cursor={...s.routes[0][0]};release.hidden=false;
  ui.score(0,total);ui.status('先划出通道，再放球');
  detail.textContent=s.bins.length+' 色沙道 · '+(s.rocks.some(r=>r.spin)?'小心转板':'绕开岩石');
}
function launch(){
  if(ui.blocked||s.running)return;
  s.running=true;tip=false;release.hidden=true;ui.sound('pour');ui.status('球卡住时，继续挖沙');
}
release.onclick=launch;
control(ui,'路线提示',()=>{
  if(ui.blocked)return;
  tip=!tip;ui.sound('hint');
});
function carve(p){
  const removed=dig(s,last||p,p);
  last=p;
  if(!removed)return;
  if(!dirty&&dust.length<12)ui.sound('move');
  dirty=true;
  for(let i=0;i<Math.min(6,removed);i++)dust.push({x:p.x+Math.random()*48-24,y:p.y,v:Math.random()*180-90,t:.36});
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary||ui.blocked)return;
  canvas.setPointerCapture(e.pointerId);showCursor=false;last=null;carve(point(e));
};
canvas.onpointermove=e=>{if(e.isPrimary&&!ui.blocked&&canvas.hasPointerCapture(e.pointerId))carve(point(e));};
ui.onPause=canvas.onpointercancel=canvas.onpointerup=()=>{last=null;space=false;};
function move(dx,dy){
  showCursor=true;cursor.x=clamp(cursor.x+dx*14,0,720);cursor.y=clamp(cursor.y+dy*14,60,645);
  if(space)carve(cursor);
}
keys(ui,{ArrowLeft:()=>move(-1,0),ArrowRight:()=>move(1,0),ArrowUp:()=>move(0,-1),ArrowDown:()=>move(0,1),
  Space:()=>{space=showCursor=true;carve(cursor);},Enter:e=>{if(!e.target.matches('button'))launch();}
},{Space:()=>{space=false;last=null;}});
function tunnel(){
  if(dirty){
    layer.clearRect(0,0,180,180);layer.fillStyle='#964811';
    for(let y=26;y<155;y++)for(let x=0;x<180;x++){
      if(!s.sand[y*180+x])layer.fillRect(x,y,1,1);
    }
    dirty=false;
  }
  ctx.save();ctx.shadowColor='#723007';ctx.shadowBlur=9;ctx.shadowOffsetY=4;
  ctx.drawImage(mask,0,0,720,720);ctx.restore();
}
function marble(x,y,r,color){
  ctx.beginPath();ctx.arc(x,y,r,0,7);
  const g=ctx.createRadialGradient(x-r*.36,y-r*.41,0,x,y,r);
  g.addColorStop(0,'white');g.addColorStop(.4,color);g.addColorStop(.86,color);g.addColorStop(1,'#47203d');
  ctx.fillStyle=g;ctx.fill();
}
game.restart();
loop(dt=>{
  const prev=s.received;
  advance(s,dt);
  for(const b of dust){b.t-=dt;b.x+=b.v*dt;b.y+=dt*(.15-b.t)*820;}
  dust=dust.filter(b=>b.t>0);
  if(s.received!==prev){ui.score(s.received,total);ui.sound('eat');}
  if(s.missed)ui.show('over','有小球跑偏了','试试在桶口上方收窄通道。','再挖一次',game.restart);
  else if(!s.balls.length)game.complete('彩球全部到站');
},()=>{
  tunnel();
  rounded(ctx,0,0,720,47,0,'#84401199');
  label(s.running?'继续挖沙 · 别让彩球串色':'划开沙子 · 同色入桶',301,24,24);
  for(const b of s.bins){
    const w=b.width,x=b.x,c=colors[b.color];
    rounded(ctx,x-w*.44,644,w*.88,72,17,gradient(ctx,x-w*.44,0,w*.88,0,['#682436',c,'#ffffffaa',c,'#582136']));
    rounded(ctx,x-w/2,630,w,24,12,c);rounded(ctx,x-w*.45,634,w*.9,12,8,'#431720a6');
    label((5-s.balls.filter(p=>p.color===b.color).length)+' / 5',x,680,24);
  }
  for(const r of s.rocks){
    ctx.save();ctx.translate(r.x,r.y);
    if(r.spin){
      ctx.rotate(s.time*2);rounded(ctx,-r.r,-9,r.r*2,18,9,'#5d3928');rounded(ctx,-r.r,-8,r.r*2,10,7,'#de9352');marble(0,0,9,'#fbc12c');
    }else{
      ctx.beginPath();ctx.arc(0,0,r.r,0,7);ctx.fillStyle=gradient(ctx,-r.r,-r.r,r.r,r.r*2,['#e4dace','#97897c','#493432']);ctx.fill();
      ctx.fillStyle='#f2e7d780';ctx.beginPath();ctx.ellipse(-r.r*.31,-r.r*.48,r.r*.35,r.r*.13,-.49,0,7);ctx.fill();
    }
    ctx.restore();
  }
  if(tip)s.routes.forEach((path,i)=>{
    ctx.beginPath();ctx.lineWidth=7;ctx.lineCap='round';ctx.strokeStyle=colors[i];
    ctx.setLineDash([9,12]);for(const p of path)ctx.lineTo(p.x,p.y);ctx.stroke();ctx.setLineDash([]);
  });
  for(const b of dust){ctx.fillStyle='#ffe399';ctx.fillRect(b.x,b.y,5,5);}
  for(const b of s.bins){
    const src=s.routes[b.color][0];
    rounded(ctx,src.x-42,56,84,48,15,'#64270488');
    rounded(ctx,src.x-42,100,84,5,2,colors[b.color]);
  }
  for(const p of s.balls)marble(p.x,p.y,10,colors[p.color]);
  if(showCursor){ctx.beginPath();ctx.arc(cursor.x,cursor.y,36,0,7);ctx.strokeStyle='white';ctx.lineWidth=4;ctx.stroke();}
});
