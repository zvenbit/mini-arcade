import {campaign,element} from '../shared/market-ui.js';
import {control} from '../shared/camp.js';
import {keys} from '../shared/series.js';
import {weave,pull,nextColumn} from './logic.js';
const game=campaign({id:'yarn',title:'毛线工坊',eyebrow:'Cozy stitches',help:'看线谱，从左往右织。点每列最下方的线团，暂存格里的线会自动补上。'},['已织','暂存'],load);
const {ui,detail}=game;
const cloth=element(ui.surface,'div','cloth');
const pattern=element(ui.surface,'div','thread-plan');
const basket=element(ui.surface,'div','basket');
const names=['粉','蓝','黄','绿'];
const cells=Array.from({length:49},()=>element(cloth,'i',''));
let state,history;
function load(level){state=weave(level);history=[];paint();}
function ball(parent,color){
  const node=element(parent,'span','wool');
  if(color!=null){
    node.style.backgroundImage='url(../../assets/bazaar-goods'+(12+color)+'.webp)';
    node.setAttribute('aria-label',names[color]+'色');
  }
  return node;
}
function paint(){
  const {index,plan,stacks,held,title}=state;
  for(const cell of cells)cell.className='';
  plan.forEach((item,k)=>item.cells.forEach(i=>{
    cells[i].className='stitch shade'+item.color+(k<index?' done':k===index?' current':'');
  }));
  pattern.replaceChildren();basket.replaceChildren();
  element(pattern,'b','','线谱');
  for(let j=0;j<5;j++)ball(pattern,plan[index+j]?.color);
  element(pattern,'b','','暂存');
  for(let j=0;j<2;j++)ball(pattern,held[j]);
  stacks.forEach((stack,i)=>{
    const b=element(basket,'button','skein');
    const top=stack.at(-1);
    b.disabled=!stack.length;
    b.setAttribute('aria-label','第 '+(i+1)+' 列 '+(names[top]||'空'));
    for(const color of stack.slice(-3))ball(b,color);
    element(b,'b','',stack.length);
    b.onclick=()=>take(i);
  });
  ui.score(index+' / '+plan.length,held.length+' / 2');
  detail.textContent='针织图案 · '+title;
  if(index===plan.length)game.complete('「'+title+'」织好了');
  else ui.status('下一团 · '+names[plan[index].color]+'色');
}
function take(i){
  if(ui.blocked||!state.stacks[i]?.length)return;
  const prev=structuredClone(state);
  if(!pull(state,i)){ui.status('暂存已满，试试撤回');ui.sound('blocked');return;}
  history.push(prev);paint();
  ui.sound(prev.index<state.index?'melody'+prev.plan[prev.index].color:'place');
}
control(ui,'提示',()=>{
  if(ui.blocked)return;
  const i=nextColumn(state);
  if(i<0)ui.status('线团被挡住了，请撤回');
  else basket.children[i].classList.add('suggest');
  ui.sound('hint');
});
control(ui,'撤回',()=>{
  if(ui.blocked||!history.length)return;
  state=history.pop();paint();ui.sound('undo');
});
keys(ui,Object.fromEntries([1,2,3,4].map(n=>['Digit'+n,()=>take(n-1)])));
game.restart();
