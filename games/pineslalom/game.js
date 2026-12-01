import {camp,control,readSave,writeSave} from '../shared/camp.js';
import {newRun,steer,advance} from './logic.js';
import {alpineSlope} from './scene.js';
const {ui,detail}=camp({id:'pineslalom',title:'林间滑雪',eyebrow:'PINE RIDGE SLALOM',emblem:'❄',help:'滑进成对旗杆之间。按住 ← → 转弯，或直接在雪道上拖动。漏过三道旗门结束。',restart},['通过旗门','最高']);
const canvas=document.createElement('canvas');canvas.width=canvas.height=700;canvas.tabIndex=0;canvas.setAttribute('aria-label','林间滑雪道');ui.surface.append(canvas);
const draw=alpineSlope(canvas);let lean=0;
let state,held=new Set(),pointer=null,last=0,result='',best=readSave('pineslalom:best',0),trail=[];
function info(){
  ui.score(state.passed,best);detail.textContent='剩余机会 '+(3-state.missed)+' / 3';
  ui.status(result==='gate'?'穿门成功！':result==='miss'?'错过旗门了':'对准前方的双旗');
}
function restart(){state=newRun();lean=0;trail=[];held.clear();pointer=null;result='';ui.hide();info();}
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!ui.blocked){
    const dir=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'));
    if(dir)steer(state,state.x+dir*86*dt);
    const oldX=state.x,event=advance(state,dt);
    const turning=dt?Math.max(-1,Math.min(1,(state.x-oldX)/(dt*75))):0;
    lean+=(turning-lean)*Math.min(1,dt*10);
    if(!trail.length||state.distance-trail.at(-1).distance>1.1)trail.push({x:state.x,distance:state.distance});
    while(trail.length&&state.distance-trail[0].distance>32)trail.shift();
    if(event){
      result=event;
      if(state.passed>best){best=state.passed;writeSave('pineslalom:best',best);}
      info();ui.sound(event==='gate'?'score':'miss');
      if(state.missed===3)ui.show('over','抵达休息站','本次穿过 '+state.passed+' 道旗门。','再滑一趟',restart);
    }
  }
  draw(state,trail,lean,result);requestAnimationFrame(frame);
}
function slide(e){const rect=canvas.getBoundingClientRect();steer(state,(e.clientX-rect.left)*100/rect.width);}
canvas.onpointerdown=e=>{if(ui.blocked||!e.isPrimary||e.button!==0)return;pointer=e.pointerId;canvas.setPointerCapture(pointer);slide(e);};
canvas.onpointermove=e=>{if(pointer===e.pointerId)slide(e);};
canvas.onpointerup=canvas.onpointercancel=()=>pointer=null;
for(const [label,d] of [['向左切',-1],['向右切',1]])control(ui,label,()=>{if(!ui.blocked)steer(state,state.aim+d*14);});
document.addEventListener('keydown',e=>{if(!ui.blocked&&['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();held.add(e.code);}});
document.addEventListener('keyup',e=>held.delete(e.code));ui.onPause(()=>{held.clear();pointer=null;});
restart();ui.show('ready','雪道开放了','看准前方双旗，从中间滑过去。','出发',restart);requestAnimationFrame(frame);
