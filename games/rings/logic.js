import {randomFor,shuffled} from '../shared/market-random.js';
const steps=[[1,0],[0,1],[-1,0],[0,-1]];
// Only attach leaves. Every connected component can always be peeled from its ends.
export function chain(level){
  const rng=randomFor(87917*level);
  const size=level<=12?3:level<=35?4:5;
  const rings=[{x:1,y:1}];
  while(rings.length<3+Math.floor(level/4)){
    const available=[];
    for(let x=0;x<size;x++)for(let y=0;y<size;y++){
      if(rings.some(r=>r.x===x&&r.y===y))continue;
      if(rings.filter(r=>Math.abs(x-r.x)+Math.abs(y-r.y)===1).length===1)available.push({x,y});
    }
    if(!available.length)break;
    rings.push(shuffled(available,rng)[0]);
  }
  for(const r of rings){
    r.turn=Math.floor(rng()*4);
    if(links(rings,r).includes(r.turn))r.turn=(r.turn+1)%4;
  }
  return rings;
}
export function links(rings,r){
  return steps.flatMap(([dx,dy],i)=>rings.some(t=>!t.gone&&t.x===r.x+dx&&t.y===r.y+dy)?[i]:[]);
}
export function rotate(rings,i){
  const r=rings[i];
  if(!r||r.gone)return;
  r.turn++;
  let next;
  do {
    next=rings.find(t=>{
      if(t.gone)return false;
      const edges=links(rings,t);
      return !edges.length||(edges.length===1&&edges[0]===t.turn%4);
    });
    if(next)next.gone=true;
  }while(next);
}
