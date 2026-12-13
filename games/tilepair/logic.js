import {randomFor,shuffled} from '../shared/market-random.js';

export function free(board,t){
  if(t.gone)return false;
  let left=false,right=false;
  for(const o of board){
    if(o.gone||t.y!==o.y)continue;
    if(t.x===o.x&&o.z>t.z)return false;
    if(t.z===o.z){
      if(t.x===o.x-1)right=true;
      if(t.x===o.x+1)left=true;
    }
  }
  return !left||!right;
}
export function pair(board){
  const open=board.filter(t=>free(board,t));
  for(const t of open){
    const other=open.find(o=>o!==t&&o.face===t.face);
    if(other)return [t,other];
  }
  return [];
}
// Assign distinct faces in removal order. Different available pairs commute:
// removing one can never close a side of another or cover a tile.
export function deal(level){
  const rng=randomFor(level*93137);
  const w=level<6?4:level<26?6:8,h=level<14?4:level<39?5:6;
  const board=[];
  for(let z=0;z<(level<4?1:level<19?2:3);z++){
    for(let y=z;y<h-z;y++){
      const inset=z+((level%3===0&&(y===z||y===h-1-z))||(h===6&&z>0)?1:0);
      for(let x=inset;x<w-inset;x++)board.push({x,y,z});
    }
  }
  const faces=shuffled(Array.from({length:34},(_,i)=>i),rng);
  for(let i=0;i<board.length;i+=2){
    const open=shuffled(board.filter(t=>free(board,t)),rng);
    // Keep the two highest remaining stacks balanced to avoid a lone stack at the end.
    open.sort((a,b)=>b.z-a.z);
    for(const t of open.slice(0,2)){
      t.gone=true;t.face=faces[i/2];
    }
  }
  for(const t of board)t.gone=false;
  return {board,w,h};
}
