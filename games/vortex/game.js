import {camp} from '../shared/camp.js';
import {element} from '../shared/market-ui.js';
import {stage,record,sprites,clamp,keys} from '../shared/series.js';
import {city,consume,rivalStep} from './logic.js?v=motion2';
const {ui,detail}=camp({id:'vortex',title:'黑洞吞吞乐',eyebrow:'Pocket city',help:'拖动或用方向键移动，先吞小物件。红洞追来时横向躲开，撞上扣 3 秒。它冲刺后变金，反吞加 120 分。',restart},['得分','最高']);
const {canvas,ctx,label,stamp,point,loop}=stage(ui,'迷你城市');
const images=sprites('treasure-toys',16).slice(8),score=record(ui,'vortex');
const start=element(ui.surface,'button','start-game','开始吞噬');
let s,target,pressed,bursts;
function restart(){
  ui.hide();start.hidden=false;s=city(Date.now());score(0);
  pressed=new Set();bursts=[];target=null;ui.status('先吞路锥 · 躲开红洞');info();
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
function drawRival(t){
  const {mode,x,y,dx,dy,time}=s.rival;
  if(mode==='away')return;
  const gold=mode==='gold';
  const size=gold?23:33+Math.sin(t*6)*1.8;
  ctx.save();
  ctx.translate(x,y);
  if(mode==='aim'){
    ctx.save();
    ctx.rotate(Math.atan2(dy,dx));
    ctx.fillStyle='#ec183c47';ctx.fillRect(0,-29,342,58);
    ctx.strokeStyle='#ffede7';ctx.lineWidth=5;
    ctx.setLineDash([16,10]);ctx.lineDashOffset=-time*50;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(342,0);ctx.stroke();
    ctx.restore();
  }
  ctx.shadowColor=gold?'#ffbc33':'#fd284c';ctx.shadowBlur=14;
  const g=ctx.createRadialGradient(0,0,2,0,0,size);
  g.addColorStop(0,gold?'#fff3af':'#1f051b');
  g.addColorStop(.63,gold?'#ffc229':'#49041f');
  g.addColorStop(.87,gold?'#f38209':'#ff1a44');
  g.addColorStop(1,'#fff1cb');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,size,0,Math.PI*2);ctx.fill();
  ctx.shadowBlur=0;
  if(gold){
    label('★',0,0,22);label('+120',0,-39,20,'#fff083');
  }else{
    for(const side of [-1,1]){
      ctx.fillStyle='#fff1d5';ctx.beginPath();
      ctx.ellipse(side*10,0,8,4,-side*.48,0,Math.PI*2);ctx.fill();
    }
    if(mode==='aim')label('躲开！',0,y<68?54:-54,24,'#ffdf9e');
  }
  ctx.restore();
}
restart();
loop(dt=>{
  if(!start.hidden)return;
  const dx=target?target.x-s.x:100*(pressed.has('ArrowRight')-pressed.has('ArrowLeft'));
  const dy=target?target.y-s.y:100*(pressed.has('ArrowDown')-pressed.has('ArrowUp'));
  const k=Math.min(1,dt*(240+s.r*.8)/(Math.hypot(dx,dy)||1));
  s.x=clamp(s.x+dx*k,8,712);s.y=clamp(s.y+dy*k,8,712);
  consume(s,dt,p=>{
    ui.sound(p.r>=40?'comboBell':'eat');
    score(s.score);info();bursts.push({x:s.x,y:s.y,age:0,text:'+'+Math.round(p.r/4)*5});
    if(s.rival.mode==='hunt')ui.status(s.r>=58?'楼房也能吞了':s.r>=32?'可以吞下巴士了':'继续吞下小物件');
  });
  const event=rivalStep(s,dt);
  if(event==='hit'){
    ui.sound('miss');ui.status('撞到红洞，扣 3 秒');
    bursts.push({x:s.x,y:s.y,age:0,text:'−3 秒',hit:true});
  }else if(event==='aim'){
    ui.sound('countBeat');ui.status('红洞冲刺，横向躲开！');
  }else if(event==='gold'){
    ui.sound('hint');ui.status('趁现在，吞掉金洞！');
  }else if(event==='catch'){
    score(s.score);ui.sound('dish');ui.status('反吞成功，奖励 120 分！');
    bursts.push({x:s.x,y:s.y,age:0,text:'+120'});
  }else if(s.rival.mode==='hunt'&&s.rival.time+dt>2.8&&s.rival.time<=2.8){
    ui.status('注意红洞的位置');
  }
  bursts=bursts.filter(b=>(b.age+=dt)<.75);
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
    // Keep the player visible even while passing under a larger building.
    if(!p.falling&&Math.hypot(p.x-x,p.y-y)<p.r+r*.85)ctx.globalAlpha=.5;
    stamp(images[p.k],p.x,p.y,width,width,p.angle);
    ctx.globalAlpha=1;
  }
  ctx.strokeStyle='#f7e6ff';ctx.lineWidth=2.5;
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
  if(s.elapsed<2.5)label('你 ▼',clamp(x,36,684),Math.max(24,y-r-24),22);
  drawRival(t);
  if(s.shield>1.12){
    ctx.fillStyle='rgba(250,25,42,'+((s.shield-1.12)*.48)+')';ctx.fillRect(0,0,720,720);
  }
  for(const b of bursts)label(b.text,clamp(b.x,48,672),Math.max(25,b.y-90*b.age-24),b.hit?35:25,b.hit?'#ff9d99':'#fff180');
  label(Math.ceil(s.remaining)+' 秒',360,25,27);
});
