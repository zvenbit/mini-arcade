import {camp,control,readSave,writeSave} from '../shared/camp.js';
import {muzzle,danger,position,opening,ammo,aim,trajectory,attach,addRow,crossed} from './logic.js';

const {ui,detail}=camp({id:'campbubbles',title:'营地泡泡龙',eyebrow:'CAMP BUBBLES',emblem:'◉',
  help:'点按发射，或按住拖动瞄准、松开发射。可借两壁反弹，连上三颗同色即可消除。左右键瞄准，空格发射。',restart},['得分','最佳']);
const field=document.createElement('canvas');
field.tabIndex=0;field.setAttribute('aria-label','泡泡发射区，可用左右方向键瞄准，空格发射');
ui.surface.append(field);
const ctx=field.getContext('2d');
const colors=['#d94c48','#eba83c','#2dabad','#7863d6'],marks=['●','✦','◆','☾'];
let board,phase,current,nextColor,angle,score,misses,flight,route,particles,drag=null,last=0;
let best=Number(readSave('campbubbles:best',0))||0;
function resize(){
  const size=Math.max(1,Math.round(field.clientWidth*Math.min(window.devicePixelRatio||1,2)));
  field.width=field.height=size;ctx.setTransform(size/100,0,0,size/100,0,0);draw();
}
function sphere(x,y,color,r=4.78){
  const grad=ctx.createRadialGradient(x-r*.36,y-r*.48,r*.04,x+r*.08,y+r*.2,r*1.24);
  grad.addColorStop(0,'#fff7dd');grad.addColorStop(.18,colors[color]);grad.addColorStop(.58,colors[color]);grad.addColorStop(1,'#152f3c');
  ctx.fillStyle=grad;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
  ctx.strokeStyle='#ffedc5b0';ctx.lineWidth=.26;ctx.stroke();
  ctx.fillStyle='#fff9db';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+r+'px Georgia';ctx.fillText(marks[color],x,y+r*.16);
}
function draw(){
  if(!board)return;
  ctx.clearRect(0,0,100,100);
  ctx.strokeStyle='#fbc493b0';ctx.lineWidth=.35;ctx.setLineDash([1.6,1.5]);ctx.beginPath();ctx.moveTo(0,danger);ctx.lineTo(100,danger);ctx.stroke();ctx.setLineDash([]);
  for(const [id,color] of board){const p=position(id,phase);sphere(p.x,p.y,color);}
  ctx.save();ctx.translate(muzzle.x,muzzle.y);ctx.rotate(angle*Math.PI/180);
  if(!flight){ctx.strokeStyle='#ffedaaab';ctx.setLineDash([.35,1.8]);ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(0,-26);ctx.stroke();ctx.setLineDash([]);}
  const brass=ctx.createLinearGradient(-4,0,4,0);brass.addColorStop(0,'#6f452b');brass.addColorStop(.4,'#ffd986');brass.addColorStop(1,'#a67138');
  ctx.fillStyle=brass;ctx.fillRect(-3.8,-10,7.6,12);ctx.fillRect(-4.5,-10,9,1.8);ctx.restore();
  sphere(muzzle.x,muzzle.y,current);sphere(65,94,nextColor,3.1);
  ctx.font='bold 2.5px sans-serif';ctx.fillStyle='#fff0ca';ctx.fillText('下一颗',75,94);
  if(flight)sphere(flight.x,flight.y,current);
  for(const p of particles){ctx.globalAlpha=Math.max(0,1-p.age/p.life);sphere(p.x,p.y,p.color,p.radius); }
  ctx.globalAlpha=1;
}
function update(message){
  ui.score(score,best);detail.textContent='再有 '+(5-misses)+' 次未消除，泡泡将下移一排';ui.status(message);
  route=trajectory(board,phase,angle);draw();
}
function restart(){
  board=opening();phase=0;score=0;misses=0;angle=0;flight=null;particles=[];drag=null;
  current=ammo(board);nextColor=ammo(board);ui.hide();update('把同色泡泡连起来');
}
function resolve(cell){
  flight=null;
  if(cell===undefined){ui.show('over','营地上空已满','得分 '+score,'再来一局',restart);return;}
  const previous=new Map(board);previous.set(cell,current);
  const outcome=attach(board,phase,cell,current);board=outcome.board;
  let message='泡泡已接上';
  if(outcome.popped.length){
    score+=outcome.popped.length*10+outcome.fallen.length*20;
    if(score>best){best=score;writeSave('campbubbles:best',best);}
    for(const id of [...outcome.popped,...outcome.fallen]){
      const falls=outcome.fallen.includes(id);
      particles.push({...position(id,phase),age:0,life:falls ? .48 : .22,radius:falls?3.5:2.1,color:previous.get(id),vy:falls?28:-8});
    }
    ui.sound('match');message='消除 '+outcome.popped.length+' 颗'+(outcome.fallen.length?'，掉落 '+outcome.fallen.length+' 颗':'');
  }else{
    ui.sound('place');misses++;
    if(misses===5){({board,phase}=addRow(board,phase));misses=0;message='新一排泡泡落下了';}
  }
  if(board.size){
    current=[...board.values()].includes(nextColor)?nextColor:ammo(board);nextColor=ammo(board);
  }
  update(message);
  if(!board.size)ui.show('win','营地的夜空清干净了','本局 '+score+' 分','再来一局',restart);
  else if(crossed(board,phase))ui.show('over','泡泡到达警戒线','本局 '+score+' 分','再试一次',restart);
}
function steer(value){if(!ui.blocked&&!flight){angle=Math.max(-70,Math.min(70,value));route=trajectory(board,phase,angle);draw();}}
function fire(){
  if(ui.blocked||flight)return;
  flight={...muzzle,segment:1,route};ui.sound('jump');draw();
}
function point(e){
  const rect=field.getBoundingClientRect();
  steer(aim((e.clientX-rect.left)*100/rect.width,(e.clientY-rect.top)*100/rect.height));
}
field.onpointerdown=e=>{
  if(ui.blocked||flight||!e.isPrimary||e.button!==0)return;
  drag=e.pointerId;field.setPointerCapture(drag);point(e);
};
field.onpointermove=e=>{if(drag===e.pointerId||(drag===null&&e.pointerType==='mouse'))point(e);};
field.onpointerup=e=>{if(drag===e.pointerId){drag=null;point(e);fire();}};
field.onpointercancel=field.onlostpointercapture=()=>{drag=null;};
document.addEventListener('keydown',e=>{
  if(ui.blocked||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();steer(angle+(e.code==='ArrowLeft'?-3:3));}
  if(e.code==='Space'&&!(e.target.tagName==='BUTTON'&&e.target.getClientRects().length)){e.preventDefault();if(!e.repeat)fire();}
});
control(ui,'向左瞄',()=>steer(angle-5));control(ui,'发射',fire);control(ui,'向右瞄',()=>steer(angle+5));
function tick(time){
  const dt=Math.min(.05,(time-last)/1000);last=time;
  if(!ui.blocked&&(flight||particles.length)){
    for(const p of particles){p.age+=dt;p.y+=p.vy*dt;p.vy+=24*dt;}particles=particles.filter(p=>p.age<p.life);
    let travel=155*dt;
    while(flight&&travel>0){
      const to=flight.route.points[flight.segment],dx=to.x-flight.x,dy=to.y-flight.y,d=Math.hypot(dx,dy);
      if(travel<d){flight.x+=dx*travel/d;flight.y+=dy*travel/d;break;}
      travel-=d;flight.x=to.x;flight.y=to.y;
      if(++flight.segment===flight.route.points.length)resolve(flight.route.cell);else ui.sound('bounce');
    }
    draw();
  }
  requestAnimationFrame(tick);
}
ui.onPause(()=>{drag=null;});restart();new ResizeObserver(resize).observe(field);resize();requestAnimationFrame(tick);
