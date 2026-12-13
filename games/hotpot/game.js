import {campaign, element} from '../shared/market-ui.js';
import {keyboardGrid} from '../shared/camp.js';
import {foods, images, menu, outcome, pick} from './logic.js';

const game = campaign({
  id:'hotpot', title:'欢乐捞火锅', eyebrow:'HOTPOT HOUSE',
  help:'看小票夹食材，顺序随意。已打勾的不用再夹，夹错三次或超时就打烊。方向键选食材，回车夹取。'
}, ['已上菜','剩余秒数'], load);
const {ui, detail} = game;
const pot = element(ui.surface, 'div', 'broth');
const ticket = element(ui.surface, 'div', 'ticket');
const timer = element(ui.surface, 'div', 'pot-time');
const bar = element(timer, 'div', 'pot-bar');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let state, items, lastTime, seconds;
function foodImage(node, kind) {
  node.style.backgroundImage = 'url("../../assets/playday-' + images[kind] + '.webp")';
  node.ariaLabel = foods[kind];
}
function load(level) {
  state = menu(level);
  pot.replaceChildren();
  items = state.slots.map((kind,i) => {
    const button = element(pot,'button','portion');
    const piece = element(button,'i','bite');
    foodImage(piece,kind);
    button.ariaLabel = foods[kind];
    button.onclick = () => take(i);
    return button;
  });
  keyboardGrid(pot,items,Math.ceil(items.length/2));
  for (let i = 0; i < 12; i++) {
    const bubble = element(pot, 'span','boil');
    const angle = i * 2.4;
    const radius = 12 + (i * 7 % 25);
    bubble.style.left = (50 + Math.cos(angle) * radius) + '%';
    bubble.style.top = (46 + Math.sin(angle) * radius) + '%';
    bubble.style.animationDelay = -i * .23 + 's';
  }
  ui.status('夹第一口开始计时，照小票上菜');
  seconds = state.duration;
  updateOrder();
  moveFood();
}
function updateOrder() {
  ticket.replaceChildren();
  const current = state.orders[state.served] || [];
  element(ticket,'b','',current.length ? '第 '+(state.served+1)+' 单' : '上齐了');
  for (const kind of current) {
    const slot = element(ticket,'span','ticket-item');
    foodImage(slot,kind);
    slot.classList.toggle('done',state.picked.includes(kind));
  }
  element(ticket,'b','chances','♥'.repeat(3-state.mistakes)+'♡'.repeat(state.mistakes));
  detail.textContent = '还要夹 · '+ (current.filter(k=>!state.picked.includes(k)).map(k=>foods[k]).join('、') || '已上齐');
  ui.score(state.served+'/'+state.orders.length,seconds);
  bar.style.width = 100 * (1 - state.elapsed / state.duration) + '%';
}
function moveFood() {
  const outer = items.length - (items.length === 8 ? 2 : 3);
  const time = reduced.matches ? 0 : state.elapsed;
  items.forEach((button,i) => {
    const inside = i >= outer;
    const count = inside ? items.length - outer : outer;
    const angle = i * 2 * Math.PI / count + (inside ? -1 : 1) * time * state.speed + .25;
    const radius = inside ? 11.5 : 30;
    button.style.left = 50 + Math.cos(angle) * radius + '%';
    button.style.top = 46 + Math.sin(angle) * radius + '%';
  });
}
function finish() {
  if (outcome(state)==='win') game.complete('这一桌上齐了');
  else ui.show('over',state.mistakes===3?'夹错三次了':'客人等急了','已完成 '+state.served+' 单，先看看小票再夹。','重新开锅',game.restart);
}
function take(i) {
  if (ui.blocked) return;
  const kind = state.slots[i];
  const result = pick(state,i);
  const button = items[i];
  if (result === 'wrong') {
    ui.sound('blocked');
    ui.status(foods[kind]+' 暂时不用，看看小票');
    button.animate([{rotate:'-12deg'},{rotate:'15deg'},{rotate:'0deg'}],{duration:180});
  } else {
    ui.sound(result === 'served' ? 'dish' : 'scoop');
    const target = [...ticket.querySelectorAll('.ticket-item')].find(node => node.ariaLabel===foods[kind]);
    const a = button.getBoundingClientRect(), b = target.getBoundingClientRect();
    const lift = element(pot,'span','portion lifted');
    lift.style.left = button.style.left;
    lift.style.top = button.style.top;
    foodImage(lift,kind);
    const dx = b.left + b.width/2 - a.left - a.width/2;
    const dy = b.top + b.height/2 - a.top - a.height/2;
    lift.animate([{transform:'scale(1)'},{transform:'translate('+dx+'px,'+dy+'px) scale(.5)',opacity:.15}],
      {duration:260,easing:'ease-out'}).onfinish=()=>lift.remove();
    foodImage(button.firstChild,state.slots[i]);
    button.ariaLabel = foods[state.slots[i]];
    button.firstChild.animate([{scale:0},{scale:1}],{duration:300});
    ui.status(result==='served'?'上菜！下一单来了':'夹到了'+foods[kind]);
  }
  updateOrder();
  if (outcome(state)!=='playing') finish();
}
function frame(time) {
  const dt = Math.min(.1,(time - (lastTime ?? time))/1000);
  lastTime = time;
  if (!ui.blocked && state.started) {
    state.elapsed = Math.min(state.duration,state.elapsed+dt);
    moveFood();
    const remaining = Math.ceil(state.duration-state.elapsed);
    if (remaining !== seconds) {
      seconds = remaining;
      ui.score(state.served+'/'+state.orders.length,seconds);
    }
    bar.style.width = (100 - 100 * state.elapsed/state.duration)+'%';
    if (seconds===0) finish();
  }
  requestAnimationFrame(frame);
}
game.restart();
requestAnimationFrame(frame);
