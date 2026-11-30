export function initial() {
  const board = Array(64).fill(0);
  board[27] = board[36] = 2;
  board[28] = board[35] = 1;
  return board;
}

export function flips(board, square, side) {
  if (board[square] !== 0) return [];
  const result = [];
  for (const dx of [-1,0,1]) for (const dy of [-1,0,1]) {
    if (!dx && !dy) continue;
    let x = square % 8 + dx, y = Math.floor(square / 8) + dy;
    const line = [];
    while (x >= 0 && x < 8 && y >= 0 && y < 8) {
      const i = 8*y+x;
      if (board[i] !== 3-side) {
        if (board[i] === side) result.push(...line);
        break;
      }
      line.push(i);
      x += dx; y += dy;
    }
  }
  return result;
}
export function moves(board, side) {
  return board.flatMap((_, i) => {
    const captured = flips(board,i,side);
    return captured.length ? [{i,captured}] : [];
  });
}
export function apply(board, move, side) {
  const next = board.slice();
  for (const i of [move.i,...move.captured]) next[i] = side;
  return next;
}
export function choose(board, options, side) {
  function value(move) {
    const replies = moves(apply(board, move, side),3-side);
    const corners = [0,7,56,63];
    return 85*corners.includes(move.i) - 45*replies.some(m=>corners.includes(m.i))
      - 3*replies.length + move.captured.length;
  }
  return options.map(m=>[value(m),m]).sort((a,b)=>b[0]-a[0])[0][1];
}
