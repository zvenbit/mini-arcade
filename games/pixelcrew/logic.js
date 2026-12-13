import {patterns} from './patterns.js';

export const width = 7;
export const track = [];
for (const [x,y,dx,dy] of [[0,-1,1,0],[width,0,0,1],[width-1,width,-1,0],[-1,width-1,0,-1]]) {
  for (let i = 0; i < width; i++) {
    track.push({x:x+dx*i, y:y+dy*i, inwardX:-dy, inwardY:dx});
  }
}

// Each sensor sees only the first occupied tile. Tiles already cleared this lap expose the next row.
export function sweep(board, color, capacity) {
  const next = board.slice();
  const hits = [];
  for (const [step, sensor] of track.entries()) {
    for (let d=1; d<=width; d++) {
      const index = (sensor.y + sensor.inwardY*d)*width + sensor.x + sensor.inwardX*d;
      if (!next[index]) continue;
      if (next[index] === color) {
        hits.push({index,step});
        next[index] = 0;
      }
      break;
    }
    if (hits.length === capacity) break;
  }
  return {next,hits};
}

export function plan(board, capacity) {
  const sequence = [];
  while (board.some(Boolean)) {
    const choices = [...new Set(board)].filter(Boolean).map(color=>({color,...sweep(board,color,capacity)}));
    const best = choices.sort((a,b)=>b.hits.length-a.hits.length)[0];
    sequence.push(best.color);
    board = best.next;
  }
  return sequence;
}

export function artwork(level) {
  const [title,rows] = patterns[level-1];
  const board = [...rows.replaceAll('/','')].map(c=>Number(c)||0);
  const capacity = level<=15 ? 10 : level<=35 ? 8 : 6;
  const colors = [...new Set(board)].filter(Boolean).sort();
  const limit = plan(board,capacity).length + (level<=10 ? 2 : level<=30 ? 1 : 0);
  return {title,board,capacity,colors,limit};
}
