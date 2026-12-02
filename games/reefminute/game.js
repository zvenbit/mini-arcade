import {camp,readSave,writeSave} from '../shared/camp.js';
import {element} from '../shared/market-ui.js';
import {newDive,spawnFish,advance,playerWidth,fishWidth} from './logic.js';

const {ui,detail}=camp({id:'reefminute',title:'小鱼长大',eyebrow:'A MINUTE IN THE REEF',emblem:'≈',restart,
  help:'按住水面拖动，或用方向键 / WASD 游动。吃掉小鱼会长大。头顶有红色叹号的鱼会咬你。'},['得分','剩余时间']);
const sea=element(ui.surface,'div','sea');
const player=element(sea,'span','swimmer player-fish');
const hearts=element(ui.surface,'b','reef-hearts');
const keys=new Set(), nodes=new Map();
const directions={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]};
let state,pointer,last,best=Number(readSave('reefminute:best',0))||0;
function restart(){
  nodes.forEach(node=>node.remove());nodes.clear();
  state=newDive();
  for(let i=0;i<8;i++)spawnFish(state,Math.random,true);
  pointer=null;keys.clear();ui.hide();draw();
  ui.status('吃 4 条小鱼，长大一次');
  ui.show('ready','潜入珊瑚湾','跟着手指或方向键游动，躲开红色叹号，试试能长多大。','开始游泳',()=>{ui.hide();ui.sound('start');});
}
function position(node,x,y,width,face){
  node.style.left=x+'%';node.style.top=y+'%';node.style.width=width+'%';node.style.setProperty('--face',face);
}
function draw(){
  const width=playerWidth(state.eaten);
  position(player,state.x,state.y,width,state.face);player.classList.toggle('shield',state.shield>0);
  const live=new Set();
  state.fish.forEach(fish=>{
    live.add(fish.id);
    let node=nodes.get(fish.id);
    if(!node){node=element(sea,'span','swimmer species'+fish.kind);nodes.set(fish.id,node);}
    position(node,fish.x,fish.y,fishWidth(fish.kind),fish.face);
    node.classList.toggle('danger',fishWidth(fish.kind)>=width);
  });
  nodes.forEach((node,id)=>{if(!live.has(id)){node.remove();nodes.delete(id);}});
  hearts.textContent='♥'.repeat(state.hearts)+'♡'.repeat(3-state.hearts);
  hearts.ariaLabel='剩余 '+state.hearts+' 颗心';
  ui.score(state.points,Math.ceil(60-state.elapsed)+' 秒');
  detail.textContent='已吃 '+state.eaten+' 条 · '+(state.eaten<4?'长大还差 '+(4-state.eaten)+' 条':state.eaten<10?'长大还差 '+(10-state.eaten)+' 条':'已长成大鱼')+' · 纪录 '+best+' 分';
}
function aim(e){
  const box=sea.getBoundingClientRect();
  pointer={id:e.pointerId,x:(e.clientX-box.left)/box.width*100,y:(e.clientY-box.top)/box.height*100};
}
sea.onpointerdown=e=>{if(!ui.blocked&&e.isPrimary&&e.button===0){sea.setPointerCapture(e.pointerId);aim(e);}};
sea.onpointermove=e=>{if(pointer?.id===e.pointerId)aim(e);};
sea.onlostpointercapture=sea.onpointercancel=sea.onpointerup=e=>{if(pointer?.id===e.pointerId)pointer=null;};
document.addEventListener('keydown',e=>{
  if(!ui.blocked&&directions[e.code]&&!e.metaKey&&!e.ctrlKey){e.preventDefault();keys.add(e.code);pointer=null;}
});
document.addEventListener('keyup',e=>keys.delete(e.code));
ui.onPause(()=>{keys.clear();pointer=null;});
function frame(time){
  const dt=Math.min(.06,(time-(last??time))/1000);last=time;
  if(!ui.blocked){
    let x=0,y=0;
    if(pointer){x=pointer.x-state.x;y=pointer.y-state.y;}
    else for(const key of keys){x+=100*directions[key][0];y+=100*directions[key][1];}
    for(const event of advance(state,dt,{x,y})){
      ui.sound({hit:'miss',eat:'eat',grow:'clear'}[event]);
      ui.status({hit:'被咬到了，趁闪光游开',eat:'吃到一条小鱼',grow:'长大了！可以吃更大的鱼'}[event]);
    }
    draw();
    if(!state.hearts||state.elapsed>=60){
      best=Math.max(best,state.points);writeSave('reefminute:best',best);draw();
      ui.show(state.hearts?'win':'over',state.hearts?'珊瑚湾的一分钟':'下次再来探险','吃了 '+state.eaten+' 条鱼，获得 '+state.points+' 分。','再游一次',restart);
    }
  }
  requestAnimationFrame(frame);
}
restart();requestAnimationFrame(frame);
