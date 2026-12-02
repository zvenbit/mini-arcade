export const width=7,kinds=5;
export function adjacent(a,b){
  return [a,b].every(i=>Number.isInteger(i)&&i>=0&&i<width*width)&&Math.abs(a%width-b%width)+Math.abs(Math.floor(a/width)-Math.floor(b/width))===1;
}
export function matches(board){
  const hit=new Set();
  function scan(first,stride){
    let run=[];
    for(let i=0;i<=width;i++){
      const at=first+i*stride;
      if(i===width||board[at]!==board[run[0]]){
        if(run.length>=3)run.forEach(cell=>hit.add(cell));
        run=[];
      }
      if(i<width)run.push(at);
    }
  }
  for(let i=0;i<width;i++){scan(i*width,1);scan(i,width);}
  return hit;
}
export function exchange(board,a,b){
  if(!adjacent(a,b)||board[a]===board[b])return null;
  const next=board.slice();[next[a],next[b]]=[next[b],next[a]];
  return matches(next).size?next:null;
}
export function findMove(board){
  for(let a=0;a<board.length;a++)for(const b of [a+1,a+width])if(exchange(board,a,b))return [a,b];
  return null;
}
function fillTray(random,opening){
  const board=[];
  for(let i=0;i<width*width;i++){
    if(i in opening){board.push(opening[i]);continue;}
    const options=Array.from({length:kinds},(_,k)=>k).filter(k=>
      !(i%width>=2&&board[i-1]===k&&board[i-2]===k)&&
      !(i>=2*width&&board[i-width]===k&&board[i-2*width]===k));
    board.push(options[Math.floor(random()*options.length)]);
  }
  // Rotate and recolor the seed so the free opening does not always look the same.
  const turns=Math.floor(random()*4),offset=Math.floor(random()*kinds);
  let rotated=board.map(k=>(k+offset)%kinds);
  for(let r=0;r<turns;r++)rotated=rotated.map((_,i)=>rotated[(width-1-i%width)*width+Math.floor(i/width)]);
  return rotated;
}
export function fresh(random=Math.random){
  const board=fillTray(random,{});
  // Only seed a playable corner if the random tray has no legal swap.
  return findMove(board)?board:fillTray(random,{0:0,1:1,2:0,8:0});
}
export function refill(board,hit,random=Math.random){
  const next=board.slice(),falls=Array(board.length).fill(0);
  for(let x=0;x<width;x++){
    let y=width-1;
    for(let from=width-1;from>=0;from--){
      const i=from*width+x;if(hit.has(i))continue;
      next[y*width+x]=board[i];falls[y*width+x]=y-from;y--;
    }
    const distance=y+1;
    for(;y>=0;y--){next[y*width+x]=Math.floor(random()*kinds);falls[y*width+x]=distance;}
  }
  return {board:next,falls};
}
export function reshuffle(board,random=Math.random){
  const next=board.slice();
  for(let attempt=0;attempt<48;attempt++){
    for(let i=next.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[next[i],next[j]]=[next[j],next[i]];}
    if(!matches(next).size&&findMove(next))return next;
  }
  return fresh(random);
}
