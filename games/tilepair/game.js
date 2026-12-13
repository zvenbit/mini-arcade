import {campaign,element} from '../shared/market-ui.js';
import {control,keyboardGrid} from '../shared/camp.js';
import {deal,free,pair} from './logic.js';
const game=campaign({id:'tilepair',title:'麻将对对碰',eyebrow:'Jade garden',help:'只选亮牌。牌顶没有遮挡，左边或右边有空位，就可以取出配对。'},['已配对','可选'],load);
const {ui,detail}=game;
const names='一二三四五六七八九';
const suits='東南西北中發白';
let board,history,selected,buttons,w,focus;
function face(t){
  const n=t.face%9+1;
  if(t.face>=27)return suits[t.face-27];
  return names[n-1]+'筒条萬'[Math.floor(t.face/9)];
}
function decorate(b,t){
  const n=t.face%9+1;
  if(t.face>=18){
    const mark=element(b,'strong','',face(t));mark.style.whiteSpace='pre-line';
    if(t.face<27)mark.textContent=names[n-1]+'\n萬';
    else mark.classList.add('wind');
    return;
  }
  const pips=element(b,'span','pips');
  pips.style.gridTemplateColumns='repeat('+(n<=3?1:n<=6?2:3)+',1fr)';
  for(let k=0;k<n;k++)element(pips,'i',t.face<9?'dot':'stick');
  if(n===1)pips.classList.add('single');
}
function load(level){
  const layout=deal(level);board=layout.board;w=layout.w;
  selected=null;history=[];ui.surface.replaceChildren();
  const size=Math.min(89/w,87/layout.h/1.21);
  buttons=board.map(t=>{
    const b=element(ui.surface,'button','tile');
    b.style.cssText='width:'+size+'%;left:'+(49+(t.x-w/2)*size+t.z*.89)+'%;top:'+(49+(t.y-layout.h/2)*size*1.21-t.z*1.15)+'%;z-index:'+(t.z*10+t.y+1);
    b.setAttribute('aria-label',face(t));decorate(b,t);b.onclick=()=>pick(t);
    return b;
  });
  focus=keyboardGrid(ui.surface,buttons,1,i=>!buttons[i].disabled);paint();
}
function paint(){
  let available=0;
  board.forEach((t,i)=>{
    const b=buttons[i];
    b.hidden=t.gone;b.disabled=!free(board,t);b.className='tile'+(t===selected?' active':'');
    b.tabIndex=!b.disabled&&available===0?0:-1;
    if(!b.disabled)available++;
  });
  ui.score(history.length+' / '+board.length/2,available);
  detail.textContent='剩余 '+(board.length/2-history.length)+' 对';
  ui.status(selected?'再找一张「'+face(selected)+'」':'找两张相同的亮牌');
  if(history.length*2===board.length)game.complete('牌桌清空啦');
}
function pick(t){
  if(ui.blocked||!free(board,t))return;
  if(selected&&selected!==t&&selected.face===t.face){
    history.push([selected,t]);selected.gone=t.gone=true;selected=null;
    ui.sound('match');paint();
    const index=buttons.findIndex(b=>!b.disabled);
    if(index>=0)focus(index);
    return;
  }
  ui.sound(!selected||selected===t?'tap':'miss');selected=selected===t?null:t;paint();
}
control(ui,'提示',()=>{
  if(ui.blocked)return;
  selected=null;paint();
  for(const t of pair(board))buttons[board.indexOf(t)].classList.add('active');
  ui.sound('hint');
});
control(ui,'撤回',()=>{
  if(ui.blocked||!history.length)return;
  for(const t of history.pop())t.gone=false;
  selected=null;paint();ui.sound('undo');
});
game.restart();
