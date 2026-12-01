export function region(board, size) {
  const found = new Set([0]), queue = [0];
  for (const i of queue) {
    const column = i % size;
    const neighbors = [i - size, i + size];
    if (column) neighbors.push(i - 1);
    if (column < size - 1) neighbors.push(i + 1);
    for (const j of neighbors) {
      if (board[j] === board[0] && !found.has(j)) {
        found.add(j);
        queue.push(j);
      }
    }
  }
  return found;
}

export function paint(board, size, color) {
  const next = board.slice();
  for (const i of region(board, size)) next[i] = color;
  return next;
}

export function bestColor(board, size) {
  let best = board[0], largest = region(board, size).size;
  for (const color of new Set(board)) {
    if (color === board[0]) continue;
    const count = region(paint(board, size, color), size).size;
    if (count > largest) { best = color; largest = count; }
  }
  return best;
}

export function valley(level) {
  const size = 4 + Math.floor(level / 10), colors = level < 8 ? 3 : level < 24 ? 4 : 5;
  let seed = (level + 1) * 9173;
  const board = Array.from({length:size*size}, () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return Math.floor(seed * colors / 4294967296);
  });
  // A constructive route bounds the budget even on the largest maps.
  let probe = board, budget = level < 20 ? 2 : 1;
  while (region(probe, size).size !== board.length) {
    probe = paint(probe, size, bestColor(probe, size));
    budget++;
  }
  return {size, colors, board, budget};
}
