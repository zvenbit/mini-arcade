import {control} from '../shared/camp.js';
import {campaign,element} from '../shared/market-ui.js';
import {unpack,items,exposed,collect,undo} from './logic.js';

const view = campaign({id:'pockettrio',title:'口袋叠叠消',eyebrow:'POCKET TRIOS',emblem:'✣',
  help:'收起最上层的物件，凑齐三个同款就消除。口袋有七格，每关可以撤回一步。用方向键选牌，回车取牌。'},
  ['已消组数','口袋'],reset);
const {ui,detail} = view;
const label = element(ui.surface,'div','stage-seal');
const board = element(ui.surface,'div','gear-board');
board.setAttribute('aria-label','露营物件牌堆');
const tray = element(ui.surface,'div','gear-tray');
const slots = Array.from({length:7},()=>element(tray,'span','gear-slot'));
const back = control(ui,'撤回一步',takeBack);
const feedback = element(ui.surface,'div','match-feedback');
feedback.setAttribute('aria-hidden','true');
let state,level,buttons,feedbackTimer;

function reset(n) {
  level = n;
  state = unpack(n);
  clearTimeout(feedbackTimer);
  feedback.hidden = true;
  board.replaceChildren();
  const {cols,rows,tiles} = state.layout;
  const width = Math.min(100/cols, 23);
  buttons = tiles.map(t=>{
    const b = element(board,'button','gear-tile');
    b.type = 'button';
    b.dataset.id = t.id;
    b.style.left = (50 + (t.x-cols/2)*width)+'%';
    b.style.top = (50 + (t.y-rows/2)*width*1.2 - t.z*.32)+'%';
    b.style.width = width+'%';
    b.style.zIndex = t.z+1;
    b.setAttribute('aria-label',items[t.kind]+'，第 '+(t.z+1)+' 层');
    icon(b,t.kind);
    b.onclick = ()=>pick(t.id);
    return b;
  });
  label.textContent = '行囊 '+String(n).padStart(2,'0')+'　·　'+tiles.length+' 件';
  ui.status('先看看上层有哪些相同物件');
  draw();
}
function icon(parent,kind) {
  const face = element(parent,'i','gear-icon');
  face.style.backgroundPosition = ((kind%4)*100/3)+'% '+((1+Math.floor(kind/4))*100/3)+'%';
}
function draw() {
  const {tiles} = state.layout;
  tiles.forEach(t=>{
    const node = buttons[t.id];
    node.hidden = state.removed.has(t.id);
    node.disabled = !exposed(state.layout,state.removed,t.id);
  });
  slots.forEach((slot,i)=>{
    slot.replaceChildren();
    slot.classList.toggle('filled',i<state.tray.length);
    if (i<state.tray.length) icon(slot,state.tray[i]);
  });
  const count = state.tray.length;
  tray.classList.toggle('nearly-full',count>=5);
  tray.ariaLabel = '口袋中有 '+count+' 件物品：'+state.tray.map(k=>items[k]).join('、');
  back.disabled = state.undoUsed || !state.last;
  back.textContent = state.undoUsed ? '已用过撤回' : '撤回一步';
  ui.score((state.removed.size-count)/3+' / '+tiles.length/3,count+' / 7');
  detail.textContent = count>=5 ? '还剩 '+(7-count)+' 个空格，优先凑齐口袋里的物件。' : '牌堆剩 '+(tiles.length-state.removed.size)+' 件 · 撤回机会 '+(state.undoUsed?0:1);
}
function takeBack() {
  if ((ui.blocked && ui.mode!=='over') || !undo(state)) return;
  ui.hide(); ui.sound('undo'); ui.status('这一步已撤回');
  feedback.hidden = true;
  draw();
}
function pick(id) {
  if (ui.blocked) return;
  const result = collect(state,id);
  if (!result) return;
  const name = items[state.layout.tiles[id].kind];
  ui.sound(result==='match'?'match':'flip');
  if (result==='match') {
    ui.status('收齐三件'+name);
    clearTimeout(feedbackTimer);
    feedback.textContent = name+' × 3';
    feedback.hidden = false;
    feedback.animate?.([{transform:'translate(-50%,4px)',opacity:.2},{transform:'translate(-50%,0)',opacity:1}],{duration:120});
    feedbackTimer = setTimeout(()=>feedback.hidden=true,700);
  } else ui.status('已收起'+name);
  const hadFocus = document.activeElement===buttons[id];
  draw();
  if (state.phase==='won') view.complete('行囊收拾好了！');
  else if (state.phase==='lost') ui.show('over','口袋装满了',state.undoUsed?'换个取牌顺序，再试一次。':'还可以撤回刚才那张牌，试试另一组。',state.undoUsed?'重新整理':'撤回一步',state.undoUsed?view.restart:takeBack);
  else if (hadFocus) nearest(id)?.focus({preventScroll:true});
}
function nearest(from,dir) {
  const origin = state.layout.tiles[from];
  let best,score=Infinity;
  for (const t of state.layout.tiles) {
    if (from===t.id || !exposed(state.layout,state.removed,t.id)) continue;
    const x=t.x-origin.x,y=t.y-origin.y;
    const along=dir ? x*dir[0]+y*dir[1] : 0;
    if (dir && along<=0) continue;
    const distance = Math.hypot(x,y)+(dir ? 2*Math.abs(x*dir[1]-y*dir[0]) : 0);
    if (distance<score) {score=distance;best=buttons[t.id];}
  }
  return best;
}
board.addEventListener('keydown',e=>{
  const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.code];
  if (!dir || !e.target.matches('.gear-tile') || ui.blocked) return;
  e.preventDefault();
  nearest(Number(e.target.dataset.id),dir)?.focus({preventScroll:true});
});
view.restart();
