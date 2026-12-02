import {randomFor} from '../shared/market-random.js';
import {exitLayout} from '../shared/exit-grid.js';

export function stoneBoard(level) {
  const size=6+Math.floor((level-1)/10);
  return exitLayout(size,size,8+Math.floor(level*.44),randomFor(level*8903),4+Math.floor(level/12));
}
