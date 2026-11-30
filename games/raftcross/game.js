import {camp,control,picker,readSave,writeSave} from '../shared/camp.js';
import {advance,bank,jump,lanesFor,offsetAt,riverCount} from './logic.js';
const {ui,detail,settings}=camp({id:'raftcross',title:'木筏过河',eyebrow:'RIVER RUN',emblem:'≈',help:'等木筏漂到面前再跳。滑动画面、方向键或下方按钮都能移动。',restart},['当前河段','剩余机会']);
const directions={ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
const rowY=row=>(bank+.5-row)*100/(bank+1);
let crossed,lives,lanes,state,logs,frog,last=0,pointer=null;
for(const pose of ['jump','land']){const image=new Image();image.src='../../assets/river-frog-'+pose+'.webp';}
let leap=null,facing=1,startAt=0;
const menu=picker(settings,'选择河段',Array.from({length:riverCount},(_,i)=>[i,'第 '+(i+1)+' 段']),0,value=>{startAt=Number(value);restart();});
let best=readSave('raftcross:best',0);
function paint(){
  lanes.forEach((lane,i)=>{
    const start=offsetAt(lane,state.time)-lane.spacing;
    logs[i].forEach((el,j)=>el.style.left=(start+j*lane.spacing)+'%');
  });
  const t=leap?Math.min(1,leap.elapsed/.22):1;
  const travel=t*t*(3-2*t);
  const x=leap?leap.x+(state.x-leap.x)*travel:state.x;
  const y=leap?rowY(leap.row)+(rowY(state.row)-rowY(leap.row))*travel-5*Math.sin(Math.PI*t):rowY(state.row);
  frog.style.left=x+'%';frog.style.top=y+'%';
  frog.style.setProperty('--face',facing);
  frog.dataset.pose=leap?(t<.76?'jump':'land'):'rest';
}
function launch(){
  leap=null;facing=1;menu.value=crossed;lanes=lanesFor(crossed);state={x:50,row:0,time:0};pointer=null;
  ui.surface.replaceChildren();
  logs=lanes.map((lane,i)=>Array.from({length:Math.ceil(100/lane.spacing)+3},()=>{
    const el=document.createElement('i');el.className='river-log';el.style.width=lane.width+'%';el.style.top=rowY(i+1)+'%';
    ui.surface.append(el);return el;
  }));
  frog=document.createElement('span');frog.className='river-frog';frog.setAttribute('aria-label','青蛙');frog.setAttribute('role','img');
  ui.surface.append(frog);ui.hide();ui.score(Math.min(riverCount,crossed+1),lives);ui.status('河段 '+(crossed+1)+' / '+riverCount);detail.textContent='已渡过的最高河段：'+best+' · 共 '+riverCount+' 段';paint();
}
function restart(){crossed=startAt;lives=3;launch();}
function splash(){
  pointer=null;lives--;ui.score(Math.min(riverCount,crossed+1),lives);ui.sound('pour');
  ui.show(lives?'ready':'over',lives?'扑通，落水了':'这次漂流结束了',lives?'还有 '+lives+' 次机会，从岸边再试。':'本次渡过 '+(crossed-startAt)+' 段河流。',lives?'回到岸边':'重新出发',lives?launch:restart);
}
function hop(key){
  if(ui.blocked||leap)return;
  const [dx,dy]=directions[key];
  if(dx)facing=dx;
  leap={x:state.x,row:state.row,elapsed:0,result:jump(state,lanes,dx,dy)};
  ui.sound('jump');paint();
}
function landed(result){
  if(result==='water'){splash();return;}
  if(result==='shore'){
    crossed++;best=Math.max(best,crossed);writeSave('raftcross:best',best);ui.score(Math.min(riverCount,crossed+1),lives);
    const finished=crossed===riverCount;
    ui.show('win',finished?'抵达营地！':'登上对岸！','第 '+crossed+' 段渡河成功。',finished?'再走一趟':'下一段河流',finished?()=>{startAt=0;restart();}:launch);
  }
}
for(const [key,label] of Object.entries({ArrowLeft:'←',ArrowUp:'↑',ArrowDown:'↓',ArrowRight:'→'})){
  const b=control(ui,label,()=>hop(key));b.setAttribute('aria-label',{ArrowLeft:'向左跳',ArrowUp:'向前跳',ArrowDown:'向后跳',ArrowRight:'向右跳'}[key]);
}
document.addEventListener('keydown',e=>{if(directions[e.key]&&!ui.blocked&&e.target.tagName!=='SELECT'){e.preventDefault();hop(e.key);}});
ui.surface.onpointerdown=e=>{
  if(ui.blocked||!e.isPrimary)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY};ui.surface.setPointerCapture(e.pointerId);
};
ui.surface.onpointerup=e=>{
  if(pointer?.id!==e.pointerId)return;
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer=null;
  hop(Math.max(Math.abs(dx),Math.abs(dy))<10?'ArrowUp':Math.abs(dx)>Math.abs(dy)?(dx>0?'ArrowRight':'ArrowLeft'):(dy>0?'ArrowDown':'ArrowUp'));
};
ui.surface.onpointercancel=()=>pointer=null;ui.onPause(()=>pointer=null);
function frame(now){
  if(!ui.blocked){
    const dt=Math.min(.05,(now-last)/1000);
    const onScreen=advance(state,lanes,dt);
    if(leap){
      leap.elapsed+=dt;
      if(!onScreen)leap.result='water';
      if(leap.elapsed>=.22){const result=leap.result;leap=null;landed(result);}
      paint();
    }else if(onScreen)paint();else splash();
  }
  last=now;requestAnimationFrame(frame);
}
restart();ui.show('ready','沿木筏出发','跳上木筏，连续穿过五排水道就能上岸。','开始渡河',restart);requestAnimationFrame(frame);
