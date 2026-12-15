import {campaign,element} from '../shared/market-ui.js';
import {control} from '../shared/camp.js';
import {keys} from '../shared/series.js';
import {weave,pull,nextColumn} from './logic.js?v=motion2';
const game=campaign({id:'yarn',title:'毛线工坊',eyebrow:'Cozy stitches',help:'从左往右看线谱，点每列最下方的线团。压住目标的线要先暂存，轮到它时会自动织入。每关可提示 3 次。'},['已织','暂存'],load);
const {ui,detail}=game;
const cloth=element(ui.surface,'div','cloth');
const pattern=element(ui.surface,'div','thread-plan');
const basket=element(ui.surface,'div','basket');
const names=['粉','蓝','黄','绿'];
const cells=Array.from({length:81},()=>element(cloth,'i',''));
let state,history,hints,stuck;
function load(level){state=weave(level);history=[];hints=3;paint();}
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
  const done=index===plan.length;
  stuck=!done&&nextColumn(state)<0;
  hint.textContent='提示 · '+hints;
  hint.disabled=stuck||!hints;
  undo.disabled=!history.length;
  undo.textContent=stuck?'退回可解位置':'撤回';
  pattern.classList.toggle('full',held.length===2);
  detail.textContent='针织图案 · '+title;
  if(done)return game.complete('「'+title+'」织好了');
  const color=plan[index].color;
  const buried=!stacks.some(stack=>stack.at(-1)===color);
  ui.status(stuck?'卡线了，请撤回':names[color]+'色'+(buried?'在下面，先暂存挡住它的线团':' · 下一团'));
}
function take(i){
  if(ui.blocked||stuck||!state.stacks[i]?.length)return;
  const prev=structuredClone(state);
  if(!pull(state,i)){ui.status('暂存已满，先选线谱第一团');ui.sound('blocked');return;}
  history.push(prev);paint();
  const count=state.index-prev.index;
  for(const item of state.plan.slice(prev.index,state.index)){
    for(const i of item.cells)cells[i].animate([{scale:.4},{scale:1.18},{scale:1}],240);
  }
  ui.sound(stuck?'miss':count>1?'comboBell':count?'melody'+prev.plan[prev.index].color:'place');
}
const hint=control(ui,'提示',()=>{
  if(ui.blocked||!hints||stuck)return;
  const i=nextColumn(state);
  if(basket.children[i].classList.contains('suggest'))return;
  basket.children[i].classList.add('suggest');
  hint.textContent='提示 · '+(--hints);
  hint.disabled=!hints;
  ui.sound('hint');
});
const undo=control(ui,'撤回',()=>{
  if(ui.blocked||!history.length)return;
  state=history.pop();paint();ui.sound('undo');
});
keys(ui,Object.fromEntries([1,2,3,4].map(n=>['Digit'+n,()=>take(n-1)])));
game.restart();
