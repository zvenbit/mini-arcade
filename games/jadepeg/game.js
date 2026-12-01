import {camp,control,picker,keyboardGrid,readSave,writeSave} from '../shared/camp.js';
import {center,valid,jumps,jump,legal,opening} from './logic.js';
import {routes} from './levels.js';
const {ui,settings,detail}=camp({id:'jadepeg',title:'独子棋',eyebrow:'THE JADE BOARD',emblem:'◉',help:'直线跳过一颗相邻玉珠，落在空孔，被跳过的珠子收走。最后一珠要落在金色星标的中心孔。',restart},['剩余玉珠','已通关']);
let level=0,board,history,selected=-1;
const cleared=new Set(readSave('jadepeg:cleared',[]));
const menu=picker(settings,'棋谱',routes.map((_,i)=>[i,'第 '+(i+1)+' 关']),0,v=>{level=Number(v);restart();});
const cells=valid.map((active,i)=>{
  const node=document.createElement(active?'button':'span');
  if(active){node.type='button';node.onclick=()=>choose(i);}
  if(i===center){
    const aura=document.createElement('i');aura.className='goal-aura';aura.setAttribute('aria-hidden','true');node.append(aura);
  }
  ui.surface.append(node);return node;
});
keyboardGrid(ui.surface,cells,7,i=>valid[i]);
cells[0].tabIndex=-1;cells[2].tabIndex=0;
const undo=control(ui,'悔一步',()=>{
  if(!history.length||ui.mode==='paused')return;
  board=history.pop();selected=-1;ui.hide();ui.sound('undo');render();
});
function render(){
  const moves=jumps.filter(m=>legal(board,m));
  cells.forEach((b,i)=>{
    if(!valid[i])return;
    const available=moves.some(m=>m.from===selected&&m.to===i);
    b.className=[board.has(i)?'peg':'hole',i===center?'goal':'',i===selected?'chosen':'',available?'available':''].join(' ');
    b.setAttribute('aria-label','第'+(Math.floor(i/7)+1)+'行第'+(i%7+1)+'列，'+(board.has(i)?'玉珠':'空孔')+(i===center?'，中心目标孔':'')+(available?'，可落子':''));
  });
  undo.disabled=!history.length;ui.score(board.size,cleared.size);
  detail.textContent='棋谱 '+(level+1)+' / 50 · '+(cleared.has(level)?'已解开':'留一珠在金色星标处');
  ui.status(selected<0?'选择一颗可以跳跃的玉珠':'点亮圈落子，或改选另一颗珠子');
  if(moves.length)return;
  if(board.size===1&&board.has(center)){
    cleared.add(level);writeSave('jadepeg:cleared',[...cleared]);ui.score(1,cleared.size);
    ui.show('win','玉珠归心','这张棋谱解开了。',level===49?'回到第一关':'下一张棋谱',()=>{level=(level+1)%routes.length;restart();});
  }else ui.show('over','这条路走不通了','可以悔一步，换个方向再跳。','重新摆棋',restart);
}
function choose(i){
  if(ui.blocked)return;
  if(board.has(i)){selected=i===selected?-1:i;ui.sound('tap');render();return;}
  const move=jumps.find(m=>m.from===selected&&m.to===i&&legal(board,m));
  if(!move){ui.sound('blocked');return;}
  const from=cells[move.from].getBoundingClientRect(),to=cells[i].getBoundingClientRect();
  history.push(board);board=jump(board,move);selected=-1;ui.sound('place');render();
  const dx=from.left-to.left,dy=from.top-to.top;
  cells[i].style.setProperty('--from-x',dx+'px');cells[i].style.setProperty('--from-y',dy+'px');
  cells[i].style.setProperty('--mid-x',dx/2+'px');cells[i].style.setProperty('--mid-y',(dy/2-to.height*.46)+'px');
  cells[i].classList.add('jumped');
}
function restart(){menu.value=level;board=opening(routes[level]);selected=-1;history=[];ui.hide();render();}
restart();
