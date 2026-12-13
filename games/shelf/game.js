import {campaign,element} from '../shared/market-ui.js';
import {control,keyboardGrid} from '../shared/camp.js';
import {shelves,swap,hint} from './logic.js';
const names='牛奶 蜂蜜 礼物 汽水 甜甜圈 茶壶 小鸭 蛋糕 南瓜 闹钟 草莓派 熊猫'.split(' ');
const game=campaign({id:'shelf',title:'货架整理师',eyebrow:'Little market',help:'拖动交换，或依次点两件商品。每个木格摆满三件同款即可收走。'},['已整理','步数'],load);
const {ui,detail}=game;
const board=element(ui.surface,'div','shelves');
let slots,buttons,history,selected,drag;
function load(level){
  endDrag();slots=shelves(level);history=[];selected=-1;board.replaceChildren();
  const cols=slots.length>24?3:2;
  board.style.gridTemplateColumns='repeat('+cols+',1fr)';
  board.style.gridTemplateRows='repeat('+Math.ceil(slots.length/3/cols)+',1fr)';
  let shelf;
  buttons=slots.map((_,i)=>{
    if(i%3===0)shelf=element(board,'div','rack');
    const b=element(shelf,'button','goods');
    b.dataset.i=i;
    b.onclick=e=>{if(!e.detail)pick(i);};
    return b;
  });
  keyboardGrid(board,buttons,cols*3);paint();
}
function paint(){
  slots.forEach((v,i)=>{
    const b=buttons[i];
    b.className='goods'+(selected===i?' chosen':'');
    b.setAttribute('aria-label',v===-1?'空位':names[v]);
    b.style.backgroundImage=v===-1?'none':'url(../../assets/bazaar-goods'+v+'.webp)';
  });
  const total=slots.length/3-1,left=slots.filter(x=>x>=0).length/3;
  ui.score((total-left)+' / '+total,history.length);
  ui.status(selected<0?'同一格集齐三件':'再选一个位置交换');
  detail.textContent='还剩 '+left+' 组商品';
  if(!left)game.complete('货架清空啦');
}
function pick(i){
  if(ui.blocked)return;
  if(selected===-1||selected===i||slots[selected]===slots[i]){
    selected=selected===i||slots[i]===-1?-1:i;
    ui.sound('tap');paint();return;
  }
  history.push(slots.slice());
  const groups=swap(slots,selected,i);
  selected=-1;paint();ui.sound(groups.length?'dish':'place');
  for(const k of groups)buttons[k].parentNode.animate([{background:'#fff59a',transform:'scale(1.08)'},{}],300);
}
function endDrag(){drag?.ghost?.remove();drag=null;}
ui.onPause(endDrag);
board.onpointerdown=e=>{
  const b=e.target.closest('button');
  if(!b||!e.isPrimary||e.button||ui.blocked)return;
  board.setPointerCapture(e.pointerId);
  drag={i:+b.dataset.i,x:e.clientX,y:e.clientY};
};
board.onpointermove=e=>{
  if(!drag||!e.isPrimary||slots[drag.i]<0)return;
  if(!drag.ghost){
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
    drag.ghost=element(document.body,'div','drag-goods');
    drag.ghost.style.backgroundImage=buttons[drag.i].style.backgroundImage;
    drag.ghost.style.width=buttons[drag.i].offsetWidth+'px';
  }
  drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
};
board.onpointerup=e=>{
  if(!drag||!e.isPrimary)return;
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.goods');
  if(target){
    if(drag.ghost)selected=drag.i;
    pick(+target.dataset.i);
  }
  endDrag();
};
board.onpointercancel=endDrag;
control(ui,'提示',()=>{
  if(ui.blocked)return;
  selected=-1;paint();for(const i of hint(slots))buttons[i].classList.add('chosen');
  ui.sound('hint');ui.status('交换两个亮起的位置');
});
control(ui,'撤回',()=>{
  if(ui.blocked||!history.length)return;
  slots=history.pop();selected=-1;paint();ui.sound('undo');
});
game.restart();
