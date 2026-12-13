import {campaign, element} from '../shared/market-ui.js';
import {control} from '../shared/camp.js';
import {artwork, sweep, plan, track, width} from './logic.js';

const game = campaign({
  id:'pixelcrew', title:'像素消消队', eyebrow:'PIXEL EXPRESS',
  help:'点下方机器人或按对应数字键。机器人绕行一圈，从四面收走最外层的同色方块。用完圈数前清空图案。'
}, ['可用圈数','剩余方块'], load);
const {ui,detail} = game;
const ring = element(ui.surface,'div','orbit');
const canvas = element(ring,'div','mosaic');
const cells = Array.from({length:width*width},()=>element(canvas,'i','pixel'));
const runner = element(ring,'i','runner');
const dock = element(ui.surface,'div','crew-dock');
const names = ['','红','蓝','黄','绿'];
const signs = ['','♥','◆','★','✿'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let puzzle, board, history, trip, buttons, last;
const back = control(ui,'撤回一圈',undo);
control(ui,'提示',()=>{
  if (ui.blocked || trip) return;
  const choices = plan(board,puzzle.capacity);
  if (choices.length > puzzle.limit-history.length) {
    ui.status('按推荐路线圈数偏紧，可以撤回再试');
  } else {
    const index = puzzle.colors.indexOf(choices[0]);
    buttons[index].classList.add('suggested');
    ui.status('试试'+names[choices[0]]+'色机器人');
  }
  ui.sound('hint');
});

function load(level) {
  trip = null;
  history = [];
  puzzle = artwork(level);
  board = puzzle.board;
  dock.replaceChildren();
  buttons = puzzle.colors.map((color,i)=>{
    const button = element(dock,'button','crew color'+color);
    button.ariaLabel = '派出'+names[color]+'色机器人';
    element(button,'i','bot');
    element(button,'b','',signs[color]+' '+names[color]+' · '+(i+1));
    button.onclick = ()=>launch(color);
    return button;
  });
  detail.textContent = '第 '+level+' 关 · '+puzzle.title+' · 每圈最多收 '+puzzle.capacity+' 块';
  ui.status('先选画面外圈露出的颜色');
  paint();
}

function paint() {
  runner.hidden = !trip;
  back.disabled = !history.length;
  dock.ariaBusy = String(Boolean(trip));
  cells.forEach((node,i)=>{
    node.className = 'pixel color'+board[i];
    node.textContent = signs[board[i]];
  });
  buttons.forEach((btn,i)=>{
    btn.disabled = !board.includes(puzzle.colors[i]);
    btn.classList.remove('suggested');
  });
  ui.score(puzzle.limit-history.length,board.filter(Boolean).length);
}

function undo() {
  if (!history.length || ui.mode==='paused') return;
  trip = null;
  board = history.pop();
  ui.hide();
  ui.sound('undo');
  paint();
  ui.status('已回到上一圈');
}

function launch(color) {
  if (ui.blocked || trip || !board.includes(color)) return;
  const result = sweep(board,color,puzzle.capacity);
  if (!result.hits.length) {
    ui.sound('blocked');
    ui.status('这个颜色被挡住了，换一个试试');
    return;
  }
  history.push(board);
  trip = {...result, elapsed:0, step:-1};
  runner.className = 'runner color'+color;
  paint();
  ui.sound('launchBot');
  ui.status(names[color]+'色机器人出发');
}

function arrive() {
  const {next,hits} = trip;
  trip = null;
  board = next;
  paint();
  if (!board.some(Boolean)) game.complete('像素画清空了');
  else if (history.length===puzzle.limit) {
    ui.show('over','圈数用完了','试着让每一圈收走更多方块。','撤回一圈',undo);
  } else {
    ui.status('这一圈收走了 '+hits.length+' 块');
    ui.sound('score');
  }
}

function frame(time) {
  const dt = Math.min(80,time-(last??time));
  last = time;
  if (trip && !ui.blocked) {
    trip.elapsed += dt;
    const progress = Math.min(track.length,trip.elapsed/(reduced.matches ? 4 : 37));
    while (trip.step < Math.floor(progress) && trip.step < track.length - 1) {
      trip.step++;
      const hit = trip.hits.find(h=>h.step===trip.step);
      if (!hit) continue;
      cells[hit.index].classList.add('collected');
      if (!reduced.matches) ui.sound('pixelPop');
    }
    const a = track[trip.step], b = track[(trip.step+1)%track.length];
    const fraction = progress - trip.step;
    runner.style.left = (a.x+1+(b.x-a.x)*fraction)*100/(width+1)+'%';
    runner.style.top = (a.y+1+(b.y-a.y)*fraction)*100/(width+1)+'%';
    if (progress === track.length) arrive();
  }
  requestAnimationFrame(frame);
}
document.addEventListener('keydown', event=>{
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.target.tagName==='SELECT') return;
  const color = puzzle.colors[Number(event.key)-1];
  if (color) launch(color);
});
game.restart();
requestAnimationFrame(frame);
