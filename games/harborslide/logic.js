// A cell index is row * 6 + column. Each boat keeps its heading throughout the puzzle.
function water(boats,positions){
  const grid=Array(36).fill(-1);
  boats.forEach(([step,size],i)=>{
    for(let j=0;j<size;j++)grid[positions[i]+j*step]=i;
  });
  return grid;
}
export function moves(boats,positions){
  const grid=water(boats,positions),result=[];
  boats.forEach(([step,size],i)=>{
    const start=positions[i];
    for(const dir of [-1,1]){
      let edge=start+(dir>0?(size-1)*step:0);
      for(let n=1;;n++){
        const cell=edge+dir*step;
        if(cell<0||cell>=36||step===1&&Math.floor(cell/6)!==Math.floor(edge/6)||grid[cell]!==-1)break;
        result.push([i,start+n*dir*step]);edge=cell;
      }
    }
  });
  return result;
}
export function moved(positions,[i,to]){
  const next=positions.slice();next[i]=to;return next;
}
export const cleared=positions=>positions[0]===16;
export function route(boats,start){
  const queue=[{p:start,parent:-1,move:null}],seen=new Set([start.join(',')]);
  for(let head=0;head<queue.length;head++){
    if(cleared(queue[head].p)){
      const path=[];let node=queue[head];
      while(node.parent>=0){path.push(node.move);node=queue[node.parent];}
      return path.reverse();
    }
    for(const move of moves(boats,queue[head].p)){
      const p=moved(queue[head].p,move),key=p.join(',');
      if(seen.has(key))continue;
      seen.add(key);queue.push({p,parent:head,move});
    }
  }
  return null;
}
