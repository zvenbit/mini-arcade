export function edgeId(edges,a,b){return edges.findIndex(([x,y])=>(x===a&&y===b)||(x===b&&y===a));}
export function usedEdges(chart,path){
  return path.slice(1).map((v,i)=>edgeId(chart.edges,path[i],v));
}
// Remaining lines must form a single component with an Euler trail from start.
export function canFinish(edges,start){
  if(!edges.length)return true;
  const neighbors=new Map();
  for(const [a,b] of edges){
    if(!neighbors.has(a))neighbors.set(a,[]);
    if(!neighbors.has(b))neighbors.set(b,[]);
    neighbors.get(a).push(b);neighbors.get(b).push(a);
  }
  if(!neighbors.has(start))return false;
  const seen=new Set([start]),pending=[start];
  while(pending.length){
    for(const v of neighbors.get(pending.pop()))if(!seen.has(v)){seen.add(v);pending.push(v);}
  }
  const odd=[...neighbors.keys()].filter(v=>neighbors.get(v).length%2);
  return seen.size===neighbors.size&&(!odd.length||(odd.length===2&&odd.includes(start)));
}
export function hint(chart,path){
  if(!path.length)return chart.points.findIndex((_,i)=>canFinish(chart.edges,i));
  const last=path.at(-1),used=new Set(usedEdges(chart,path));
  const remaining=chart.edges.filter((_,i)=>!used.has(i));
  for(const edge of remaining){
    if(!edge.includes(last))continue;
    const next=edge[0]===last?edge[1]:edge[0];
    if(canFinish(remaining.filter(e=>e!==edge),next))return next;
  }
  return -1;
}
