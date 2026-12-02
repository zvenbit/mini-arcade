export const directions = [[1,0],[0,1],[-1,0],[0,-1]];
export const directionNames = ['右','下','左','上'];

function step(cell, dir, width, height) {
  const [dx,dy]=directions[dir];
  const x=cell%width+dx, y=Math.floor(cell/width)+dy;
  return x<0 || x>=width || y<0 || y>=height ? -1 : y*width+x;
}

export function exitRay(piece,width,height) {
  const ray=[];
  let cell=step(piece.cells.at(-1),piece.dir,width,height);
  while(cell>=0){ray.push(cell);cell=step(cell,piece.dir,width,height);}
  return ray;
}

export function clearExit(layout,id,removed) {
  return layout.pieces[id].ray.every(cell=>layout.owner[cell]<0 || removed.includes(layout.owner[cell]));
}

// Lay pieces down backwards so the inverse placement order is a solution.
// Prefer crossing an open exit ray to create dependencies in the finished puzzle.
export function exitLayout(width,height,count,random,maxLength) {
  const owner=Array(width*height).fill(-1), pieces=[];
  for(let id=0;id<count;id++){
    const lanes=new Set(pieces.filter(p=>p.ray.every(c=>owner[c]<0)).flatMap(p=>p.ray));
    const target=maxLength===2 ? 2 : 3+Math.floor(random()*(maxLength-2));
    let best, bestScore=-Infinity;
    for(let head=0;head<owner.length;head++){
      if(owner[head]>=0)continue;
      for(let dir=0;dir<4;dir++){
        const ray=exitRay({cells:[head],dir},width,height);
        if(ray.some(c=>owner[c]>=0))continue;
        const cells=[head];
        let towards=(dir+2)%4;
        while(cells.length<target){
          const turn=random()<.52?1:3;
          const options=[towards,(towards+turn)%4,(towards+4-turn)%4];
          if(cells.length>1 && random()<.65)options.push(options.shift());
          const valid=options.find(d=>{
            const c=step(cells[0],d,width,height);
            return c>=0 && owner[c]<0 && !cells.includes(c) && !ray.includes(c);
          });
          if(valid===undefined || (cells.length===1 && valid!==towards))break;
          towards=valid;cells.unshift(step(cells[0],valid,width,height));
        }
        if(cells.length<2)continue;
        const score=Number(cells.some(c=>lanes.has(c)))*4 + cells.length*.85 + Math.min(3,ray.length)*.25 + random()*2.5;
        if(score>bestScore){bestScore=score;best={cells,dir,ray};}
      }
    }
    if(!best)break;
    best.cells.forEach(c=>owner[c]=id);pieces.push(best);
  }
  return {width,height,pieces,owner,witness:pieces.map((_,id)=>id).reverse()};
}
