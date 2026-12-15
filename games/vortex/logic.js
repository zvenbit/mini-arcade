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
    const vertical=i===3||i===4;
    const road=vertical||j===3||j===4;
    const types=road?[0,3,1,0,3,6]:[2,3,4,6,7,5,2,4,3,6];
    const k=types[Math.floor(rng()*types.length)];
    const object={x:48+89*i,y:48+89*j,k,r:sizes[k],angle:(rng()-.5)*.32};
    if(k===0||k===1){
      object.axis=vertical?'y':'x';
      object.speed=(vertical?i===3:j===4)?76:-76;
    }
    objects.push(object);
  }
  // Always supply a few small pieces near the start, even with an unlucky seed.
  for(const [i,j] of [[3,2],[4,5],[2,4],[5,3]]){
    const p=objects.find(o=>o.x===48+89*i&&o.y===48+89*j);
    p.k=3;p.r=sizes[3];delete p.axis;
  }
  return {objects,x:360,y:360,r:21,score:0,count:0,remaining:60,elapsed:0,
    rival:{x:80,y:80,mode:'hunt',time:4.8,dx:0,dy:0},shield:0};
}

function traffic(p,dt){
  if(!p.axis||p.falling)return;
  p[p.axis]+=p.speed*dt;
  if(p[p.axis]<36||p[p.axis]>684){
    p[p.axis]=Math.max(36,Math.min(684,p[p.axis]));
    p.speed*=-1;
  }
}

export function consume(s,dt,swallow){
  s.remaining=Math.max(0,s.remaining-dt);
  s.elapsed+=dt;
  for(const p of s.objects){
    traffic(p,dt);
    const dx=s.x-p.x,dy=s.y-p.y,d=Math.hypot(dx,dy);
    if(!p.falling){
      if(s.r<p.r||d>s.r+p.r*.22)continue;
      p.falling=.001;
    }
    p.falling+=dt*3.7;
    p.angle+=dt*8;p.x+=dx*dt*12;p.y+=dy*dt*12;
    if(p.falling>=1){
      s.score+=Math.round(p.r/4)*5;s.count++;
      s.r=Math.min(78,s.r+.67+p.r*.015);
      swallow(p);
    }
  }
  s.objects=s.objects.filter(p=>!(p.falling>=1));
  // A rare concentration of buildings must never lock the last size tier.
  if(s.objects.length&&!s.objects.some(p=>p.r<=s.r)){
    s.r=Math.min(...s.objects.map(p=>p.r));
  }
}

function phase(r,mode,time){
  r.mode=mode;r.time=time;
}
export function rivalStep(s,dt){
  const r=s.rival;
  s.shield=Math.max(0,s.shield-dt);
  r.time-=dt;
  const dx=s.x-r.x,dy=s.y-r.y;
  const dist=Math.hypot(dx,dy)||1;
  if(r.mode==='away'){
    if(r.time<=0){
      r.x=s.x>360?58:662;r.y=s.y>360?58:662;
      phase(r,'hunt',2.8);
    }
    return;
  }
  if(r.mode==='gold'){
    if(dist<s.r+18){
      s.score+=120;
      phase(r,'away',3.5);
      return 'catch';
    }
    if(r.time<=0){
      phase(r,'hunt',2.9);
      s.shield=Math.max(s.shield,.55);
    }
    return;
  }
  if(!s.shield&&dist<24+Math.min(38,s.r*.68)){
    s.remaining=Math.max(0,s.remaining-3);
    s.shield=1.6;
    phase(r,'away',1.6);
    return 'hit';
  }
  if(r.mode==='hunt'){
    const stride=dt*(83+Math.min(68,s.elapsed*1.45));
    r.x+=dx/dist*stride;r.y+=dy/dist*stride;
    if(r.time<=0){
      // Commit before the dash. Moving sideways during the warning will dodge it.
      r.dx=dx/dist;r.dy=dy/dist;
      phase(r,'aim',.85);
      return 'aim';
    }
  }else if(r.mode==='aim'){
    if(r.time<=0)phase(r,'dash',.56);
  }else{
    r.x+=r.dx*dt*610;r.y+=r.dy*dt*610;
    if(r.time<=0||r.x<35||r.x>685||r.y<35||r.y>685){
      r.x=Math.min(685,Math.max(35,r.x));r.y=Math.min(685,Math.max(35,r.y));
      phase(r,'gold',1.8);
      return 'gold';
    }
  }
}
