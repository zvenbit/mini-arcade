import {camp} from '../shared/camp.js';
import {element} from '../shared/market-ui.js';
import {stage,record,sprites,clamp,keys} from '../shared/series.js';
import {city,consume} from './logic.js';
const {ui,detail}=camp({id:'vortex',title:'黑洞吞吞乐',eyebrow:'Pocket city',help:'按住拖动或用方向键移动。先吃路锥和垃圾桶，洞口变大就能吞下汽车和楼房。',restart},['得分','最高']);
const {canvas,ctx,label,stamp,point,loop}=stage(ui,'迷你城市');
const images=sprites('treasure-toys',16).slice(8),score=record(ui,'vortex');
const start=element(ui.surface,'button','start-game','开始吞噬');
let s,target,pressed,bursts;
function restart(){
  ui.hide();start.hidden=false;s=city(Date.now());score(0);
  pressed=new Set();bursts=[];target=null;ui.status('从小路锥开始');info();
}
function info(){
  detail.textContent='已吞下 '+s.count+' / 60 · 洞口 '+Math.round(s.r*2);
}
function begin(){if(!start.hidden){start.hidden=true;ui.sound('start');}}
start.onclick=begin;
canvas.onpointerdown=e=>{
  if(ui.blocked||!e.isPrimary)return;
  begin();target=point(e);canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{if(e.isPrimary&&canvas.hasPointerCapture(e.pointerId))target=point(e);};
canvas.onpointerup=canvas.onpointercancel=()=>target=null;
ui.onPause=()=>{target=null;pressed.clear();};
const down={},up={};
for(const key of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight']){
  down[key]=()=>{begin();pressed.add(key);};up[key]=()=>pressed.delete(key);
}
keys(ui,down,up);
restart();
loop(dt=>{
  if(!start.hidden)return;
  const dx=target?target.x-s.x:100*(pressed.has('ArrowRight')-pressed.has('ArrowLeft'));
  const dy=target?target.y-s.y:100*(pressed.has('ArrowDown')-pressed.has('ArrowUp'));
  const k=Math.min(1,dt*(284+s.r*1.35)/(Math.hypot(dx,dy)||1));
  s.x=clamp(s.x+dx*k,8,712);s.y=clamp(s.y+dy*k,8,712);
  consume(s,dt,p=>{
    ui.sound(p.r>=40?'comboBell':'eat');
    score(s.score);info();bursts.push({x:s.x,y:s.y,age:0,value:Math.round(p.r/4)*5});
    ui.status(s.r>=58?'整座城市都能吞下':s.r>=32?'可以吞下巴士了':'继续吞下小物件');
  });
  bursts=bursts.filter(b=>(b.age+=dt)<.5);
  if(!s.objects.length||s.remaining<=0){
    const won=!s.objects.length;
    ui.show(won?'win':'over',won?'城市清空啦':'时间到',s.count+' 件物品 · '+s.score+' 分','再来一局');
  }
},t=>{
  const {x,y,r}=s;
  const g=ctx.createRadialGradient(x,y,0,x,y,r*1.2);
  ['#030011','#070124','#380677','#bc61ff','#fff1ff','#7c1eff55'].forEach((c,i)=>g.addColorStop([0,.52,.7,.8,.84,1][i],c));
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*1.2,0,7);ctx.fill();
  ctx.lineWidth=3;ctx.strokeStyle='#db9aff';
  for(let k=0;k<3;k++){
    ctx.beginPath();ctx.arc(x,y,r*.66,t*4+k*2.1,t*4+k*2.1+1.1);ctx.stroke();
  }
  for(const p of s.objects){
    const width=p.r*1.86*(1-(p.falling||0));
    stamp(images[p.k],p.x,p.y,width,width,p.angle);
  }
  for(const b of bursts)label('+'+b.value,b.x,b.y-90*b.age-24,25,'#fff180');
  label(Math.ceil(s.remaining)+' 秒',360,25,27);
});
