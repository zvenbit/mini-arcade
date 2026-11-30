import {camp,control,readSave,writeSave} from '../shared/camp.js';
import {land} from './logic.js';
const {ui,detail}=camp({id:'cloudtower',title:'云端叠叠塔',eyebrow:'CLOUD CABINS',emblem:'⌂',help:'点画面或按空格把木屋落下。错开的部分会掉落。',restart},['层数','最高']);
let best=readSave('cloudtower:best',0),floors,moving,activeNode,dir,chain,last=0;
function cabin(x,width,bottom,style='') {
  const el=document.createElement('div');
  el.className='cabin '+style;
  Object.assign(el.style,{left:x+'%',width:width+'%',bottom:bottom+'%'});
  ui.surface.append(el);
  return el;
}
function paint(){
  ui.surface.replaceChildren();
  const visible=floors.slice(-9);
  visible.forEach((f,i)=>cabin(f.x,f.width,4+i*7.65,f.perfect?'lamp':''));
  activeNode=cabin(moving.x,moving.width,4+visible.length*7.65,'moving');
}
function startLayer(){
  dir=floors.length%2?1:-1;
  const width=floors.at(-1).width;
  moving={x:dir===1?0:100-width,width};
  paint();
}
function update(){
  ui.score(floors.length-1,best);
  detail.textContent=chain?'连续对齐 × '+chain:'保留的屋身越宽，下一层越好接。';
}
function restart(){
  floors=[{x:27,width:46}];chain=0;ui.hide();ui.status('看准底层，落下木屋');startLayer();update();
}
function drop(){
  if(ui.blocked)return;
  const next=land(floors.at(-1),moving);
  if(!next.width){ui.show('over','木屋落空了','这座塔盖了 '+(floors.length-1)+' 层。','再盖一座',restart);return;}
  const left=next.x>moving.x;
  const chipWidth=moving.width-next.width,chipX=left?moving.x:next.x+next.width;
  chain=next.perfect?chain+1:0;floors.push(next);
  ui.sound(next.perfect?'glow'+Math.min(chain-1,3):'place');
  ui.status(next.perfect?'正好对齐，窗灯亮了！':'搭稳了，再来一层');
  if(floors.length-1>best){best=floors.length-1;writeSave('cloudtower:best',best);}
  startLayer();update();
  if(chipWidth>.1){
    const chip=cabin(chipX,chipWidth,4+(Math.min(floors.length,9)-1)*7.65,'chip');
    const animation=chip.animate([{transform:'translateY(0)'},{transform:'translateY(180%) rotate('+(left?-28:28)+'deg)',opacity:0}],{duration:290});
    animation.onfinish=()=>chip.remove();
  }
}
ui.surface.onclick=drop;control(ui,'落下木屋',drop);
document.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)drop();}});
function frame(now){
  if(!ui.blocked){
    moving.x+=dir*Math.min(78,25+floors.length*1.9)*Math.min(.05,(now-last)/1000);
    if(moving.x<=0||moving.x>=100-moving.width){moving.x=Math.max(0,Math.min(100-moving.width,moving.x));dir*=-1;}
    activeNode.style.left=moving.x+'%';
  }
  last=now;requestAnimationFrame(frame);
}
restart();ui.show('ready','云端第一层','让移动的木屋对准下方的屋身。','开始搭建',restart);requestAnimationFrame(frame);
