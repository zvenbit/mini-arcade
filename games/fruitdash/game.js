import {camp} from '../shared/camp.js';
import {element} from '../shared/market-ui.js';
import {stage,keys,sprites,record,clamp} from '../shared/series.js';
import {cut,toss} from './logic.js';
const {ui,detail}=camp({id:'fruitdash',title:'水果切切乐',eyebrow:'Juice bar',help:'划过水果，一笔连切会加分。左右键移动辅助线，按空格竖切。金色蜜瓜加 2 秒。',restart},['得分','最高']);
const {canvas,ctx,point,stamp,loop,label}=stage(ui,'滑动切水果');
const images=sprites('bazaar-fruit',9),score=record(ui,'fruitdash');
const colors=['#f33','#7173ec','#ff5879','#c66fff','#ffa024','#aeec30','#ffd160','#ffe752'];
const start=element(ui.surface,'button','start-game','开始切水果');
let s,last,path,halves,splashes,line;
function restart(){
  ui.hide();score(0);start.hidden=false;line=360;path=[];halves=[];splashes=[];last=null;
  s={score:0,fruit:[],combo:0,remaining:45,delay:0};
  detail.textContent='金色蜜瓜 · 加 2 秒';ui.status('一笔连切，逐个加分');
}
start.onclick=()=>{start.hidden=true;ui.sound('start');};
function slice(p){
  if(!start.hidden||ui.blocked)return;
  cut(s,last||p,p);
  for(const f of s.fruit.filter(f=>f.cut)){
    ui.sound(f.k===7?'dish':s.combo>1?'comboBell':'flip');score(s.score);
    for(const side of [-1,1])halves.push({...f,side,vx:side*210,vy:f.vy*.15-125,age:0});
    for(let i=0;i<17;i++)splashes.push({...f,vx:Math.random()*620-310,vy:Math.random()*600-400,age:0});
  }
  s.fruit=s.fruit.filter(f=>!f.cut);
  path.push({...p,t:.17,begin:!last});last=p;
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary)return;
  canvas.setPointerCapture(e.pointerId);s.combo=0;slice(point(e));
};
canvas.onpointermove=e=>{if(last&&e.isPrimary)slice(point(e));};
canvas.onpointerup=e=>{if(e.isPrimary){if(last)slice(point(e));last=null;}};
ui.onPause=canvas.onpointercancel=()=>last=null;
keys(ui,{ArrowLeft:()=>line=clamp(line-34,30,690),ArrowRight:()=>line=clamp(line+34,30,690),Space:e=>{
  if(e.repeat)return;
  if(!start.hidden)return start.click();
  s.combo=0;slice({x:line,y:720});slice({x:line,y:0});last=null;
}});
function travel(f,dt){
  f.vy+=1220*dt;f.x+=dt*f.vx;f.y+=dt*f.vy;f.angle+=f.spin*dt;
}
restart();
loop(dt=>{
  if(!start.hidden)return;
  s.remaining-=dt;s.delay-=dt;
  if(s.delay<=0){
    for(let i=0;i<(s.remaining>30?3:4);i++)s.fruit.push(toss());
    s.delay=1.23;s.combo=0;
  }
  for(const f of [...s.fruit,...halves,...splashes])travel(f,dt);
  s.fruit=s.fruit.filter(f=>f.y<820);
  halves=halves.filter(h=>(h.age+=dt)<.65);
  splashes=splashes.filter(h=>(h.age+=dt)<.38);
  path=path.filter(p=>(p.t-=dt)>0);
  if(s.remaining<=0)ui.show('over','果汁做好了','本局拿到 '+s.score+' 分','再来一杯');
},t=>{
  if(!start.hidden){
    for(const [k,x,y,r] of [[2,161,345,149],[4,355,248,225],[7,542,377,184],[1,308,465,116]])stamp(images[k],x,y+15*Math.sin(t*2+k),r,r,.3*Math.sin(t+k));
    return;
  }
  label(Math.ceil(s.remaining)+' 秒',360,57,36);
  ctx.fillStyle='#fffcda33';ctx.fillRect(line,95,2,625);
  for(const f of s.fruit)stamp(images[f.k],f.x,f.y,f.r*2,f.r*2,f.angle);
  for(const h of halves){
    ctx.save();ctx.translate(h.x,h.y);ctx.rotate(h.age*h.side*4);
    ctx.beginPath();ctx.rect(0,-h.r,h.side*h.r,h.r*2);ctx.clip();
    stamp(images[h.k],0,0,h.r*2);ctx.restore();
    if(h.side===1)label(h.k===7?'+2 秒':'+'+h.bonus,h.x,h.y-75,28,'#fff685');
  }
  for(const b of splashes){
    ctx.beginPath();ctx.fillStyle=colors[b.k];ctx.arc(b.x,b.y,7*(1-b.age/.38),0,7);ctx.fill();
  }
  ctx.lineCap='round';ctx.strokeStyle='#fffeeb';
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];if(b.begin)continue;
    ctx.lineWidth=72*b.t;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
  if(s.combo>1&&path.length)label(s.combo+' 连切',360,131,49,'#ffd54f');
});
