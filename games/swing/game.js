import {camp} from '../shared/camp.js';
import {stage,keys,record,sprites} from '../shared/series.js';
import {canGrab,hook,start,move,release,grab} from './logic.js';
const {ui,detail}=camp({id:'swing',title:'森林荡秋千',eyebrow:'Forest flight',help:'按住屏幕或空格抓藤，向右上荡起时松手。飞向下一颗橡果时再按住。',restart},['飞跃','最远']);
const {canvas,ctx,label,stamp,loop}=stage(ui,'森林藤蔓');
const [squirrel,nut]=sprites('sprint-sport',2),score=record(ui,'swing');
let s,cam,previous;
function restart(){
  ui.hide();s=start();cam=0;previous=0;score(0);
  detail.textContent='橡果亮起时可以抓住';
  ui.status('抓住藤蔓，向右上方飞跃');
}
function hold(){
  if(ui.blocked||s.holding)return;
  if(s.mode==='waiting')ui.sound('start');
  grab(s);
}
function up(){if(!ui.blocked&&s.holding){release(s);ui.sound('jump');}}
canvas.onpointerdown=e=>{if(e.isPrimary){canvas.setPointerCapture(e.pointerId);hold();}};
canvas.onpointercancel=canvas.onpointerup=e=>{if(e.isPrimary)up();};
keys(ui,{Space:hold},{Space:up});
ui.onPause=()=>{s.holding=false;};
function vine(x,y,u,v,width){
  ctx.lineCap='round';
  for(const [color,scale] of [['#34571f',1],['#84af32',.66],['#e6eb76',.22]]){
    ctx.lineWidth=width*scale;ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
}
restart();
loop(dt=>{
  const lost=move(s,dt);
  cam=Math.max(0,s.x-202,cam-100*dt);
  if(s.i!==previous){
    previous=s.i;
    score(s.i);ui.sound('score');
  }
  if(lost)ui.show('over','落到溪水里啦','飞过了 '+s.i+' 段藤蔓','再荡一次');
},t=>{
  const waiting=s.mode==='waiting';
  ctx.fillStyle='#10432639';ctx.fillRect(0,0,720,720);
  for(let i=s.i;i<=s.i+2;i++){
    const h=hook(i),x=h.x-cam;
    vine(x,-10,x,h.y,16);
    if(i===s.i&&s.mode!=='fly')vine(x,h.y,s.x-cam,s.y,11);
    if(i===s.i+1&&s.mode==='fly'&&canGrab(s)){
      ctx.save();ctx.shadowBlur=30;ctx.shadowColor='gold';ctx.fillStyle='#fff4a7de';
      ctx.beginPath();ctx.arc(x,h.y,51+4*Math.sin(t*8),0,7);ctx.fill();ctx.restore();
      label('抓住！',x,h.y+77,29);
    }
    stamp(nut,x,h.y,63,79);
  }
  for(let i=0;i<22;i++){
    const x=((i*137-cam*.6-t*25)%800+800)%800;
    ctx.fillStyle='#ffef98';ctx.beginPath();ctx.ellipse(x,(i*197+t*25)%730,8,3,t+i,0,7);ctx.fill();
  }
  stamp(squirrel,s.x-cam,s.y+29,141,137,s.mode==='fly'?Math.atan2(s.vy,500)*.48:-s.angle*.34);
  if(waiting)label('按住抓藤 · 松手飞跃',360,576,36);
  else if(s.mode==='swing'&&s.omega>0&&s.angle>0)label('松手飞跃 ↗',s.x-cam,s.y+128,27);
});
