export function lanes(islands){
  const result=[];
  for(const [i,[x,y]] of islands.entries()){
    for(const horizontal of [true,false]){
      let next=-1,distance=Infinity;
      islands.forEach(([xx,yy],j)=>{
        const aligned=horizontal?yy===y:xx===x;
        const gap=horizontal?xx-x:yy-y;
        if(aligned&&gap>0&&gap<distance){next=j;distance=gap;}
      });
      if(next>=0)result.push({a:i,b:next,horizontal});
    }
  }
  return result;
}
export function crosses(islands,e,f){
  if(e.horizontal===f.horizontal)return false;
  const h=e.horizontal?e:f,v=e.horizontal?f:e;
  const [x,y]=islands[h.a],[right]=islands[h.b];
  const [column,top]=islands[v.a],[,bottom]=islands[v.b];
  return x<column&&column<right&&top<y&&y<bottom;
}
export function totals(islands,edges,values){
  const counts=islands.map(()=>0);
  edges.forEach(({a,b},i)=>{counts[a]+=values[i];counts[b]+=values[i];});
  return counts;
}
export function connected(count,edges,values){
  const seen=new Set([0]),queue=[0];
  while(queue.length){
    const current=queue.pop();
    edges.forEach(({a,b},i)=>{
      if(!values[i]||(a!==current&&b!==current))return;
      const next=a===current?b:a;
      if(!seen.has(next)){seen.add(next);queue.push(next);}
    });
  }
  return seen.size===count;
}
export function nextBridge(islands,edges,values,index){
  const old=values[index],edge=edges[index];
  if(old===2)return 0;
  const counts=totals(islands,edges,values);
  if(counts[edge.a]>=islands[edge.a][2]||counts[edge.b]>=islands[edge.b][2])return 0;
  if(edges.some((other,i)=>values[i]&&crosses(islands,edge,other)))return 0;
  return old+1;
}
