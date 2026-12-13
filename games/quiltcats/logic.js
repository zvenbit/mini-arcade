import {quilts} from './levels.js';

export function quilt(level) {
  const patches = [...quilts[level - 1]].map(Number);
  return {patches, size: Math.sqrt(patches.length)};
}

export function clashing({size, patches}, a, b) {
  const dx = Math.abs(a % size - b % size);
  const dy = Math.abs(Math.floor(a / size) - Math.floor(b / size));
  return dx === 0 || dy === 0 || (dx === 1 && dy === 1) || patches[a] === patches[b];
}

export function solve(board, limit = 2) {
  const results = [];
  const placed = [];
  function search(row) {
    if (row === board.size) {
      results.push([...placed]);
      return;
    }
    for (let col = 0; col < board.size && results.length < limit; col++) {
      const i = row * board.size + col;
      if (placed.some(cat => clashing(board, cat, i))) continue;
      placed.push(i);
      search(row + 1);
      placed.pop();
    }
  }
  search(0);
  return results;
}

export function conflicts(board, cats) {
  return cats.filter(i => cats.some(j => j !== i && clashing(board, i, j)));
}
