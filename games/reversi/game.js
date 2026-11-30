import {camp,picker,keyboardGrid,control} from '../shared/camp.js';
import {initial,moves,apply,choose} from './logic.js';

let board, side, options, history, mode='cpu', timer;
const {ui,settings,detail}=camp({id:'reversi',title:'黑白翻棋',eyebrow:'WOODLAND REVERSI',emblem:'◐',help:'点亮点落子，或用方向键选格、回车落子。',restart},['黑棋','白棋']);
picker(settings,'对战方式',[['cpu','人机 · 我执黑'],['two','双人同屏']],mode,v=>{mode=v;restart();});
ui.surface.className='disc-grid';
const cells=Array.from({length:64},(_,i)=>{
  const b=document.createElement('button');
  b.onclick=()=>{if (!ui.blocked && (side===1 || mode==='two')) play(options.find(m=>m.i===i));};
  ui.surface.append(b);return b;
});
keyboardGrid(ui.surface,cells,8);
const undo=control(ui,'↶ 悔棋',()=>{
  if (!history.length || ui.mode==='paused') return;
  clearTimeout(timer);
  let previous=history.pop();
  while(mode==='cpu' && previous.side===2 && history.length) previous=history.pop();
  ({board,side}=previous);detail.textContent='已悔棋，金点表示可落子的位置。';ui.hide();ui.sound('undo');render();
});
function render(changed=[]) {
  options=moves(board,side);
  for (const [i,b] of cells.entries()) {
    b.className=board[i]===1?'black':board[i]===2?'white':options.some(m=>m.i===i)?'legal':'';
    b.classList.toggle('flipped',changed.includes(i));
    b.setAttribute('aria-label',`第${(i>>3)+1}行第${i%8+1}列，${['空位','黑棋','白棋'][board[i]]}`);
  }
  ui.score(board.filter(x=>x===1).length,board.filter(x=>x===2).length);
  ui.status(mode==='cpu' && side===2?'白棋思考中…':`轮到${side===1?'黑':'白'}棋 · 可下 ${options.length} 处`);
  undo.disabled=!history.length;
}
function cpu() {
  if(mode!=='cpu'||side!==2||!options.length)return;
  timer=setTimeout(()=>{if(ui.blocked){if(ui.mode==='paused')cpu();return;}play(choose(board,options,side));},400);
}
function play(move) {
  if (!move) return;
  history.push({board,side});
  board=apply(board,move,side);side=3-side;
  detail.textContent='';
  if (!moves(board,side).length) {detail.textContent=`${side===1?'黑':'白'}棋无棋可下，跳过本手。`;side=3-side;}
  render(move.captured);ui.sound('flip');
  if (!options.length) {
    const black=board.filter(x=>x===1).length, white=board.filter(x=>x===2).length;
    ui.show(mode==='cpu' && white>black?'over':'win',black===white?'平局':black>white?'黑棋胜出':'白棋胜出',`黑棋 ${black} · 白棋 ${white}`,'再来一局',restart);
  } else cpu();
}
function restart(){clearTimeout(timer);board=initial();side=1;history=[];detail.textContent='黑棋先行，金点表示可落子的位置。';ui.hide();render();}
restart();
