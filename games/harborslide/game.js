import {camp,picker,control,readSave,writeSave} from '../shared/camp.js';
import {moves,moved,route,cleared} from './logic.js';
import {ports} from './levels.js';
const {ui,detail,settings}=camp({id:'harborslide',title:'木板闯关',eyebrow:'WOODWORK PUZZLE',emblem:'▦',help:'让带金箭头的红木板从右侧出口滑出。沿木纹拖动，或先选木板再点亮起的目标格。每次连续滑动算一步。',restart},['已用步数','最少步数']);
const saved=readSave('harborslide:port',{})||{};
let level=Number.isInteger(saved.level)&&ports[saved.level]?saved.level:0,boats,positions,start,history,selected,legal,buttons,drag;
const pickerEl=picker(settings,'关卡',ports.map((_,i)=>[i,'第 '+(i+1)+' 关']),level,v=>{level=Number(v);restart();});
const undo=control(ui,'撤回一步',()=>{if(!ui.blocked&&history.length){cancelDrag();positions=history.pop();selected=0;ui.sound('undo');paint();save();}});
control(ui,'提示一步',()=>{
  if(ui.blocked)return;
  cancelDrag();const first=route(boats,positions)?.[0];
  if(first){selected=first[0];paint(first[1]);ui.sound('hint');ui.status('把选中木板的一端滑到金色标记');}
});
const grid=document.createElement('div');grid.className='plank-grid';ui.surface.append(grid);
const gate=document.createElement('b');gate.className='plank-gate';gate.textContent='出口 ›';ui.surface.append(gate);
const cells=Array.from({length:36},(_,cell)=>{
  const b=document.createElement('button');b.className='berth';b.tabIndex=-1;b.setAttribute('aria-label','滑动到第 '+(cell+1)+' 格');
  b.onclick=()=>{const move=legal.find(([i,to])=>i===selected&&landing(to)===cell);if(move)slide(move[1]);};grid.append(b);return b;
});
function save(){writeSave('harborslide:port',{level,history,positions});}
function landing(to){return to>positions[selected]?to+(boats[selected][1]-1)*boats[selected][0]:to;}
function slide(to){
  if(ui.blocked||!legal.some(([i,p])=>i===selected&&p===to))return;
  history.push(positions);positions=moved(positions,[selected,to]);ui.sound('slide');paint();save();
  if(cleared(positions))ui.show('win','红木板滑出了机关','用了 '+history.length+' 步 · 最少 '+ports[level][2]+' 步',level===49?'回到首关':'进入下一关',()=>{level=(level+1)%ports.length;restart();});
}
function paint(hint){
  legal=moves(boats,positions);ui.score(history.length,ports[level][2]);undo.disabled=!history.length;
  cells.forEach((b,i)=>{b.classList.toggle('available',legal.some(([boat,to])=>boat===selected&&landing(to)===i));b.classList.toggle('hinted',hint!==undefined&&landing(hint)===i);});
  buttons.forEach((b,i)=>{
    const [step,len]=boats[i],at=positions[i];b.style.left=(at%6)*100/6+'%';b.style.top=Math.floor(at/6)*100/6+'%';
    b.style.width=(step===1?len:1)*100/6+'%';b.style.height=(step===6?len:1)*100/6+'%';
    b.classList.toggle('selected',i===selected);
  });
  if(hint!==undefined){const dir=(hint-positions[selected])/boats[selected][0];detail.textContent='提示：'+buttons[selected].ariaLabel+'，'+(boats[selected][0]===1?(dir>0?'向右':'向左'):(dir>0?'向下':'向上'))+Math.abs(dir)+' 格';}
  else detail.textContent='第 '+(level+1)+' / 50 关 · 红木板要向右滑出';
}
// Preview stays between the nearest blockers; only release commits a move.
function beginDrag(e,index){
  if(ui.blocked||drag||!e.isPrimary||e.button!==0)return;
  selected=index;paint();
  const stride=boats[index][0],vertical=stride===6,at=positions[index];
  const offsets=legal.filter(([i])=>i===index).map(([,to])=>(to-at)/stride);
  drag={pointer:e.pointerId,button:buttons[index],index,stride,vertical,
    origin:vertical?e.clientY:e.clientX,minimum:Math.min(0,...offsets),maximum:Math.max(0,...offsets)};
  drag.button.classList.add('dragging');drag.button.setPointerCapture(e.pointerId);
}
function followDrag(e){
  if(!drag||e.pointerId!==drag.pointer)return 0;
  const {vertical,origin,index,minimum,maximum}=drag;
  const pixels=(vertical?e.clientY:e.clientX)-origin;
  const unit=(vertical?grid.clientHeight:grid.clientWidth)/6;
  const delta=Math.max(minimum,Math.min(maximum,pixels/unit));
  const base=vertical?Math.floor(positions[index]/6):positions[index]%6;
  drag.button.style[vertical?'top':'left']=(base+delta)*100/6+'%';
  return delta;
}
function cancelDrag(){
  if(!drag)return;
  const {button,pointer}=drag;drag=null;
  button.classList.remove('dragging');
  if(button.hasPointerCapture(pointer))button.releasePointerCapture(pointer);
  paint();
}
function finishDrag(e){
  if(!drag||drag.pointer!==e.pointerId)return;
  const delta=followDrag(e),{index,stride}=drag;
  const steps=Math.sign(delta)*Math.floor(Math.abs(delta)+.5);
  const dest=positions[index]+steps*stride;
  cancelDrag();if(steps)slide(dest);
}
ui.onPause(cancelDrag);
function restart(restore=false){
  cancelDrag();
  [boats,start]=ports[level];positions=start.slice();history=[];selected=0;drag=null;pickerEl.value=level;
  if(restore===true&&Array.isArray(saved.history)&&Array.isArray(saved.positions)){
    // Replay stored moves to reject overlapping or out-of-bounds boats.
    for(const next of [...saved.history.slice(1),saved.positions]){
      if(!Array.isArray(next))break;
      const action=moves(boats,positions).find(m=>moved(positions,m).join(',')===next.join(','));
      if(!action)break;
      history.push(positions);positions=next;
    }
    if(cleared(positions)){positions=start.slice();history=[];}
  }
  grid.querySelectorAll('.plank').forEach(el=>el.remove());
  buttons=boats.map(([stride],i)=>{
    const b=document.createElement('button');b.className='plank '+(stride===6?'vertical':'horizontal');b.dataset.wood=i===0?'red':String(1+i%3);
    b.style.setProperty('--length',boats[i][1]);
    b.ariaLabel=i===0?'红木板':'第 '+(i+1)+' 块木板';b.innerHTML='<i></i>';grid.append(b);
    b.onpointerdown=e=>beginDrag(e,i);b.onpointermove=followDrag;b.onpointerup=finishDrag;
    b.onpointercancel=b.onlostpointercapture=e=>{if(drag?.pointer===e.pointerId)cancelDrag();};
    b.onclick=()=>{if(!ui.blocked){selected=i;paint();}};
    b.onkeydown=e=>{
      if(ui.blocked||drag)return;
      const dir={ArrowRight:1,ArrowLeft:-1,ArrowUp:-6,ArrowDown:6}[e.key];
      if(!dir)return;e.preventDefault();selected=i;paint();if(Math.abs(dir)===stride)slide(positions[i]+dir);
    };
    return b;
  });
  ui.hide();paint();ui.status('为红木板让出右侧通道');save();
}
restart(true);
