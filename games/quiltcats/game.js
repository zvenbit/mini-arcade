import {campaign, element} from '../shared/market-ui.js';
import {control, keyboardGrid} from '../shared/camp.js';
import {randomFor, shuffled} from '../shared/market-random.js';
import {quilt, conflicts, solve} from './logic.js';

const game = campaign({
  id: 'quiltcats', title: '猫咪躲猫猫', eyebrow: 'QUILT & WHISKERS',
  help: '每行、每列、每个色区各放一只猫。两只猫连斜角也不能挨着。轻点放猫或收回，右键或 X 可打叉。'
}, ['已放猫咪', '冲突'], load);
const {ui, detail} = game;
const grid = element(ui.surface, 'div', 'quilt-grid');
const palette = ['#8ee2c4','#ff9da9','#ffd677','#b6a0ed','#76cafa','#ffac73','#d8ee83','#eea7df'];
let board, tiles, cells, history, mode, solution, hint;

const place = control(ui, '放猫', () => setMode(1));
const exclude = control(ui, '排除 ×', () => setMode(2));
const undo = control(ui, '撤销', () => {
  if (ui.blocked || !history.length) return;
  cells = history.pop();
  hint = -1;
  ui.sound('undo');
  paint();
});
control(ui, '提示', () => {
  if (ui.blocked) return;
  const wrong = cells.findIndex((value,i) => value === 1 && !solution.includes(i));
  hint = wrong >= 0 ? wrong : solution.find(i => cells[i] !== 1);
  paint();
  ui.status(wrong >= 0 ? '发光位置的猫需要换个窝' : '发光的位置可以放一只猫');
  ui.sound('hint');
});

function setMode(value) {
  mode = value;
  place.ariaPressed = String(mode === 1);
  exclude.ariaPressed = String(mode === 2);
}

function load(level) {
  board = quilt(level);
  solution = solve(board, 1)[0];
  const {size, patches} = board;
  cells = patches.map(() => 0);
  history = [];
  hint = -1;
  setMode(1);
  detail.textContent = '第 ' + level + ' 关 · 每行、每列、每个色区各一只';
  grid.replaceChildren();
  grid.style.setProperty('--n', size);
  const colors = shuffled(palette, randomFor(level * 5033));
  tiles = patches.map((patch,i) => {
    const tile = element(grid, 'button', 'quilt-tile');
    tile.style.setProperty('--fabric', colors[patch]);
    const sides = [i - size, i + 1, i + size, i - 1];
    const borders = sides.map((j, side) => {
      const wraps = (side === 1 && j % size === 0) || (side === 3 && i % size === 0);
      return wraps || patches[j] !== patch ? '2px' : '0.5px';
    });
    tile.style.borderWidth = borders.join(' ');
    tile.onclick = () => mark(i, mode);
    tile.oncontextmenu = event => { event.preventDefault(); mark(i, 2); };
    tile.onkeydown = event => {
      if (event.code === 'KeyX' && !event.repeat) mark(i, 2);
    };
    return tile;
  });
  keyboardGrid(grid, tiles, size);
  paint();
}

function mark(i, value) {
  if (ui.blocked) return;
  history.push(cells.slice());
  if (history.length > 200) history.shift();
  hint = -1;
  cells[i] = cells[i] === value ? 0 : value;
  const clash = paint();
  ui.sound(clash ? 'blocked' : cells[i] === 1 ? 'kitten' : 'tap');
}

function paint() {
  const cats = cells.flatMap((v,i) => v === 1 ? [i] : []);
  const errors = conflicts(board, cats);
  const {size, patches} = board;
  tiles.forEach((tile,i) => {
    tile.dataset.state = cells[i];
    tile.classList.toggle('clash', errors.includes(i));
    tile.classList.toggle('glow', hint === i);
    tile.ariaLabel = (1 + Math.floor(i / size)) + '行' + (1 + i % size) + '列，色区' +
      (patches[i] + 1) + '，' + ['空格','猫咪','已排除'][cells[i]];
  });
  undo.disabled = history.length === 0;
  ui.score(cats.length + '/' + size, errors.length);
  ui.status(errors.length ? '红圈里的猫在同一行、列、色区或挨得太近' : '猫咪之间要留出空格，斜角也算');
  if (cats.length === size && !errors.length) game.complete('小猫都找到窝了');
  return errors.length > 0;
}
game.restart();
