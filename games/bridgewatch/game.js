import {campaign,element} from '../shared/market-ui.js';
import {patrol,cost,refund,build,startWave,step,laneY} from './logic.js';

import {drawVolley} from './archery.js';

const view = campaign({id:'bridgewatch',title:'营地守桥',eyebrow:'BRIDGE WATCH',emblem:'♜',
  help:'点空底座，在弹出的菜单里选弩塔或霜塔。弩塔连射，霜塔减速。两波之间点塔可升级或拆除。键盘 1–3 选位，A / F 建塔，U 升级。'},
  ['木材','营地耐久'],reset);
const {ui, detail} = view;
const field = element(ui.surface,'div','watch-field');
const waveLabel = element(field,'div','stage-seal');
element(field,'span','bank entry','来袭 →');
element(field,'span','bank exit','营地 ⚑');
const pier = element(field,'div','timber-pier');
const sites = Array.from({length:3},(_,i)=>{
  const node = element(field,'button','tower-site');
  node.setAttribute('aria-controls','build-options');
  node.onclick = ()=>choose(i);
  return node;
});
const bolts = element(field,'canvas','shot-layer');
bolts.width = bolts.height = 600;
const pen = bolts.getContext('2d');
const menu = element(field,'div','build-options');
menu.id = 'build-options';
menu.hidden = true;
menu.tabIndex = -1;
menu.setAttribute('role','group');
const menuTitle = element(menu,'p','build-caption');
menuTitle.id = 'build-caption';
menu.setAttribute('aria-labelledby',menuTitle.id);
const choices = element(menu,'div','build-choices');
function option(action,name) {
  const button = element(choices,'button','build-option '+action);
  element(button,'span','option-icon').setAttribute('aria-hidden','true');
  const label = element(button,'span','option-name',name);
  const price = element(label,'small','');
  button.onclick = ()=>purchase(action);
  return {button,price};
}
const attack = option('bolt','弩塔');
const freeze = option('frost','霜塔');
const improve = option('upgrade','升级');
const sell = option('sell','拆除');
const launch = element(field,'button','wave-launch');
launch.onclick = sendWave;
const enemies = new Map();
let state, level, selected, lastTime, flashes = [], soundWait = 0;

function reset(n) {
  level = n;
  state = patrol(n);
  closeMenu();
  selected = 0;
  pier.style.left = state.map.sites[1].x+'%';
  flashes = [];
  soundWait = 0;
  for (const node of enemies.values()) node.remove();
  enemies.clear();
  renderField();
  ui.status('有 8 份木材。选两个营位，各建一座塔。');
}
function closeMenu() {
  if (menu.hidden) return;
  menu.hidden = true;
  sites[selected].setAttribute('aria-expanded','false');
  sites[selected].classList.remove('selected');
}
function choose(i) {
  if (ui.blocked || state.phase !== 'build') return;
  if (!menu.hidden && i===selected) {closeMenu(); return;}
  selected = i;
  menu.hidden = false;
  ui.sound('tap');
  renderField();
  (menu.querySelector('button:not([hidden]):enabled') || menu).focus({preventScroll:true});
}
function purchase(action) {
  if (ui.blocked || !build(state,selected,action)) return;
  closeMenu();
  sites[selected].focus({preventScroll:true});
  ui.sound(action === 'sell' ? 'undo' : 'place');
  ui.status(action === 'sell' ? '已回收部分木材' : '已就绪，可以继续布防或迎敌');
  renderField();
}
function sendWave() {
  if (ui.blocked || !state.towers.some(Boolean) || !startWave(state)) return;
  closeMenu();
  ui.sound('start');
  ui.status('来袭中，防御塔自动瞄准');
  renderField();
}
function renderField() {
  waveLabel.textContent = '哨站 '+String(level).padStart(2,'0')+'　·　第 '+Math.min(5,state.wave + (state.phase === 'build' ? 1 : 0))+' / 5 波';
  const preparing = state.phase === 'build', tower = state.towers[selected];
  sites.forEach((node,i)=>{
    const point = state.map.sites[i], t = state.towers[i];
    node.className = 'tower-site '+(t ? 'occupied '+t.kind : 'vacant');
    node.classList.toggle('selected',!menu.hidden && selected===i);
    node.setAttribute('aria-expanded',String(!menu.hidden && selected===i));
    node.style.left = point.x+'%';
    node.style.top = point.y+'%';
    const name = t ? (t.kind==='bolt' ? '弩塔' : '霜塔')+' '+t.rank+'级' : '空营位';
    node.setAttribute('aria-label',(i+1)+'号'+name);
    node.textContent = t ? '★'.repeat(t.rank) : '＋';
    node.disabled = !preparing;
  });
  if (!menu.hidden) {
    const point = state.map.sites[selected];
    menu.style.setProperty('--site-x',point.x+'cqw');
    menu.style.top = (point.y + (point.y < 50 ? 10 : -10))+'%';
    menu.classList.toggle('above',point.y >= 50);
    menuTitle.textContent = (selected+1)+' 号营位 · '+(tower ? (tower.kind==='bolt'?'弩塔':'霜塔')+' '+tower.rank+' 级' : '建造防御塔');
    attack.button.hidden = freeze.button.hidden = !!tower;
    improve.button.hidden = sell.button.hidden = !tower;
    attack.button.disabled = freeze.button.disabled = state.wood < cost(null);
    attack.price.textContent = freeze.price.textContent = cost(null)+' 木材';
    if (tower) {
      improve.button.disabled = tower.rank>=3 || state.wood<cost(tower);
      improve.price.textContent = tower.rank>=3 ? '已满级' : cost(tower)+' 木材';
      sell.price.textContent = '返还 '+refund(tower)+' 木材';
    }
    if (state.wood < cost(tower) && (!tower || tower.rank<3)) menuTitle.textContent += ' · 木材不足';
  }
  launch.hidden = !preparing;
  launch.disabled = !state.towers.some(Boolean);
  launch.textContent = '迎战第 '+(state.wave+1)+' 波　→';
  ui.score(state.wood,state.hearts+' / 5');
  detail.textContent = preparing ? '点空底座建塔，点已建的塔升级或拆除。' : '本关已击退 '+state.defeated+' 只';
  drawDefenses();
}
function drawDefenses() {
  state.towers.forEach((tower,i)=>{
    if (tower?.kind!=='bolt') return;
    sites[i].style.setProperty('--aim',tower.angle+'rad');
    const recoil=Math.max(0,(tower.cooldown-.40)/.12);
    sites[i].style.setProperty('--kick',(-6*recoil*recoil)+'%');
  });
  drawVolley(pen,state,flashes);
}
new ResizeObserver(([entry])=>{
  const width=Math.max(1,Math.round(entry.contentRect.width * Math.min(devicePixelRatio,2)));
  if (bolts.width!==width) {
    bolts.width=bolts.height=width;
    if (state) drawDefenses();
  }
}).observe(field);
function animate(time) {
  const dt = Math.min(.05,(time-(lastTime??time))/1000);
  lastTime = time;
  if (!ui.blocked && state.phase==='wave') {
    const wood = state.wood, hp = state.hearts;
    const events = step(state,dt);
    for (const event of events) {
      if (event.type!=='release') flashes.push({...event,age:0});
      if (event.type==='hit') {
        const node=enemies.get(event.id);
        if (node && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          node.animate([{scale:'1.12 .87'},{scale:'.97 1.04'},{scale:'1'}],{duration:135});
        }
      }
    }
    soundWait -= dt;
    const shot=events.find(e=>e.type!=='hit');
    if (shot && soundWait<=0) {
      ui.sound(shot.type==='release'?'bowstring':'tap');
      soundWait=.12;
    }
    if (events.some(e=>e.type==='hit')) ui.sound('boltHit');
    const live = new Set();
    for (const enemy of state.enemies) {
      live.add(enemy.id);
      let node = enemies.get(enemy.id);
      if (!node) {
        node = element(field,'span','invader '+enemy.kind);
        element(node,'i','health');
        enemies.set(enemy.id,node);
      }
      node.style.left = enemy.x+'%';
      node.style.top = laneY(enemy.id)+'%';
      node.style.setProperty('--hp',enemy.hp/enemy.maxHp);
      node.classList.toggle('frozen',enemy.slow>0);
    }
    for (const [id,node] of enemies) if (!live.has(id)) {node.remove();enemies.delete(id);}
    if (state.hearts < hp) {ui.sound('miss');ui.status('有怪物过桥了，营地耐久 −1');}
    if (wood!==state.wood || hp!==state.hearts || state.phase!=='wave') renderField();
    if (state.phase==='build') {ui.sound('score');ui.status('守住了！补给 +3 木，准备下一波。');}
    if (state.phase==='won') view.complete('五波守住了！');
    if (state.phase==='lost') ui.show('over','营地失守','试试把霜塔放在弩塔旁，让敌人在射程里多留一会儿。','重新布防',view.restart);
  }
  if (!ui.blocked && (state.phase==='wave' || flashes.length)) {
    drawDefenses();
    for (const effect of flashes) effect.age += dt;
    flashes = flashes.filter(e=>e.age < (e.type==='frost' ? .14 : .19));
    if (!flashes.length && state.phase==='build') drawDefenses();
  }
  requestAnimationFrame(animate);
}
document.addEventListener('pointerdown',e=>{
  if (!menu.contains(e.target) && !e.target.closest('.tower-site')) closeMenu();
});
ui.onPause(closeMenu);
document.addEventListener('keydown',e=>{
  if (e.key==='Escape' && !menu.hidden) {
    e.stopImmediatePropagation();
    e.preventDefault();
    closeMenu();
    sites[selected].focus({preventScroll:true});
  }
},true);
document.addEventListener('keydown',e=>{
  if (ui.blocked || e.repeat || e.ctrlKey || e.metaKey || e.target.matches('select,input')) return;
  if (/^Digit[1-3]$/.test(e.code)) choose(Number(e.code.slice(-1))-1);
  if (e.code==='KeyA') purchase('bolt');
  if (e.code==='KeyF') purchase('frost');
  if (e.code==='KeyU') purchase('upgrade');
  if (e.code==='Space' && !e.target.matches('button')) {e.preventDefault();sendWave();}
});
view.restart();
requestAnimationFrame(animate);
