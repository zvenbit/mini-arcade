import {camp} from '../shared/camp.js';
import {rounded,gradient} from '../shared/club-canvas.js';
import {keys,clamp,stage,record,sprites} from '../shared/series.js';
import {fruit,radii,step} from './logic.js';
const {ui,detail}=camp({id:'melon',title:'合成大西瓜',eyebrow:'Summer orchard',help:'移动瞄准，松手投放。相同水果碰撞会合成更大的水果。方向键移动，空格投放。',restart},['得分','最高']);
const {canvas,ctx,loop,stamp,label,point}=stage(ui,'水果箱');
const images=sprites('bazaar-fruit',9),score=record(ui,'melon');
const pick=()=>Math.floor(Math.random()*4);
let world,current,next,x,cool,bursts,held;
function restart(){
  ui.hide();world={items:[],score:0,danger:0};
  current=0;next=0;cool=0;x=360;bursts=[];held=false;score(0);
  ui.status('别让水果堆过虚线');detail.textContent='超过警戒线 2 秒后结束';
}
function aim(v){x=clamp(v,42+radii[current],678-radii[current]);}
function drop(){
  if(cool>0||ui.blocked)return;
  world.items.push(fruit(current,x,64));current=next;next=pick();aim(x);
  cool=.45;ui.sound('drop');
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary||ui.blocked)return;
  canvas.setPointerCapture(e.pointerId);held=true;aim(point(e).x);
};
canvas.onpointermove=e=>{if(!ui.blocked&&e.isPrimary)aim(point(e).x);};
canvas.onpointerup=e=>{if(e.isPrimary&&held){held=false;aim(point(e).x);drop();}};
ui.onPause=canvas.onpointercancel=()=>held=false;
keys(ui,{ArrowLeft:()=>aim(x-23),ArrowRight:()=>aim(x+23),Space:drop});
restart();
loop(dt=>{
  cool-=dt;
  step(world,dt,m=>{
    score(world.score);ui.sound(m.kind>=6?'clear':'merge');
    bursts.push({x:m.x,y:m.y,t:.46,value:2**m.kind});
    if(m.kind===8)detail.textContent='合成大西瓜啦！继续冲分';
  });
  bursts=bursts.filter(b=>(b.t-=dt)>0);
  if(world.danger>=2)ui.show('over','果箱装满啦','这次收获 '+world.score+' 分','再来一箱');
},()=>{
  rounded(ctx,35,135,650,560,25,'#fffce654');
  const wood=gradient(ctx,0,0,0,17,['#ffe0a0','#c4772d']);
  for(const left of [21,678])rounded(ctx,left,128,21,574,9,'#b6692d');
  rounded(ctx,16,684,688,28,9,wood);
  ctx.setLineDash([12,9]);ctx.lineWidth=4;ctx.strokeStyle=world.danger?'#ef3c32':'#ffffffee';
  ctx.beginPath();ctx.moveTo(42,139);ctx.lineTo(678,139);ctx.stroke();ctx.setLineDash([]);
  for(const p of world.items)stamp(images[p.kind],p.x,p.y,p.r*2,p.r*2,p.angle);
  if(cool<=0){
    ctx.fillStyle='#fffffb99';ctx.fillRect(x-1,84,3,580);
    stamp(images[current],x,64,radii[current]*2);
  }
  const left=x>475?25:510;
  rounded(ctx,left,25,184,71,35,'#103e46ba');label('下一个',left+58,61,24);
  stamp(images[next],left+142,60,60);
  if(world.danger)label('警戒 · '+(2-world.danger).toFixed(1),360,162,28,'#ffbd8b');
  for(const b of bursts)label('+'+b.value,b.x,b.y-100*(.46-b.t),35,'#ffe767');
});
