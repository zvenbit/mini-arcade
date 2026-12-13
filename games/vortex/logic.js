import {randomFor,shuffled} from '../shared/market-random.js';
const sizes=[24,32,27,13,43,58,17,21];
export function city(seed){
  const rng=randomFor(seed);
  const objects=[];
  // Reserve the central intersection as a starting area.
  const cells=[];
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    if((i===3||i===4)&&(j===3||j===4))continue;
    cells.push([i,j]);
  }
  for(const [i,j] of shuffled(cells,rng)){
    const road=i===3||i===4||j===3||j===4;
    const types=road?[0,3,1,0,3,6]:[2,3,4,6,7,5,2,4,3,6];
    const k=types[Math.floor(rng()*types.length)];
    objects.push({x:48+89*i,y:48+89*j,k,r:sizes[k],angle:(rng()-.5)*.32});
  }
  return {objects,x:360,y:360,r:21,score:0,count:0,remaining:60};
}
export function consume(s,dt,swallow){
  s.remaining-=dt;
  for(const p of s.objects){
    const dx=s.x-p.x,dy=s.y-p.y,d=Math.hypot(dx,dy);
    if(!p.falling){
      if(s.r<p.r||d>s.r+p.r*.32)continue;
      p.falling=.001;
    }
    p.falling+=dt*3.7;
    p.angle+=dt*8;p.x+=dx*dt*12;p.y+=dy*dt*12;
    if(p.falling>=1){
      s.score+=Math.round(p.r/4)*5;s.count++;
      s.r=Math.min(108,s.r+1.35+p.r*.037);
      swallow(p);
    }
  }
  s.objects=s.objects.filter(p=>!(p.falling>=1));
}
