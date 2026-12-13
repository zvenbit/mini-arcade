import {randomFor} from '../shared/market-random.js';
const unit=4,N=180;
export const radius=10;
export function levelData(level){
  const rng=randomFor(level*8671),lanes=level<=10?1:level<=32?2:3;
  const w=720/lanes,rocks=[],bins=[],routes=[],balls=[];
  const sand=new Uint8Array(N*N);
  sand.fill(1,N*26,N*155);
  for(let i=0;i<lanes;i++){
    const center=(i+.5)*w,side=rng()<.5?1:-1;
    const bend=Math.min(92,w*.22);
    const top=center+(rng()-.5)*Math.min(w*.38,125);
    const bottom=center+(rng()-.5)*w*.36;
    const route=[{x:top,y:75},{x:top,y:126}];
    if(level>=3){
      const y=251+Math.floor(rng()*48);
      route.push({x:center+bend*side,y});
      rocks.push({x:center-side*26,y,r:Math.min(68,w*.15),spin:false});
    }
    if(level>=8){
      const y=432+Math.floor(rng()*41);
      route.push({x:center-bend*side,y});
      rocks.push({x:center+side*33,y,r:Math.min(51,w*.14),spin:level>=18&&i===level%lanes});
    }
    route.push({x:bottom,y:648});
    routes.push(route);
    bins.push({x:bottom,color:i,width:Math.min(178,w*.59)});
    for(let j=0;j<5;j++){
      balls.push({x:top+(j%3-1)*21+(j>2?10:0),y:j<3?91:69,vx:0,vy:0,color:i,delay:j*.16});
    }
  }
  return {sand,rocks,bins,balls,routes,time:0,running:false,missed:false,received:0};
}
export function dig(s,a,b,r=36){
  const count=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/6));
  let removed=0;
  for(let t=0;t<=count;t++){
    const x=a.x+(b.x-a.x)*t/count,y=a.y+(b.y-a.y)*t/count;
    for(let j=Math.max(26,Math.floor((y-r)/unit));j<155&&j<=(y+r)/unit;j++){
      const dx=Math.sqrt(Math.max(0,r*r-(j*unit+2-y)**2));
      const low=Math.max(0,Math.ceil((x-dx-2)/unit));
      const high=Math.min(N-1,Math.floor((x+dx-2)/unit));
      for(let k=low;k<=high;k++){
        removed+=s.sand[j*N+k];s.sand[j*N+k]=0;
      }
    }
  }
  return removed;
}
const edge=Array.from({length:18},(_,i)=>[Math.cos(i*Math.PI/9)*radius,Math.sin(i*Math.PI/9)*radius]);
function blocked(s,x,y){
  if(x<radius||x>720-radius)return true;
  for(const [a,b] of edge){
    if(s.sand[Math.floor((x+a)/unit)+Math.floor((y+b)/unit)*N])return true;
  }
  for(const rock of s.rocks){
    const u=x-rock.x,v=y-rock.y;
    if(Math.abs(u)>rock.r+radius||Math.abs(v)>rock.r+radius)continue;
    if(!rock.spin){
      if(u*u+v*v<(rock.r+radius)**2)return true;
    }else{
      const angle=s.time*2;
      if(Math.abs(u*Math.cos(angle)+v*Math.sin(angle))<rock.r+radius&&
        Math.abs(v*Math.cos(angle)-u*Math.sin(angle))<19)return true;
    }
  }
  return false;
}
export function advance(s,dt){
  if(!s.running||s.missed)return;
  s.time+=dt;
  for(const p of s.balls){
    if(s.time<p.delay)continue;
    if(!p.released){
      p.released=true;
      p.x=s.routes[p.color][0].x;
      p.y=91;
    }
    p.vy=Math.min(365,p.vy+dt*950);
    p.vx*=.96;
    // A blocked fall can roll down either side of a sloped tunnel.
    const stride=p.vy*dt;
    let moved=false;
    const dir=p.vx>0?1:-1;
    for(const slope of [p.vx*dt,0,dir*1.5,-dir*1.5,dir*3,-dir*3,dir*4,-dir*4]){
      const dy=Math.min(stride,Math.max(.85,3.4-Math.abs(slope)*.66));
      if(blocked(s,p.x+slope,p.y+dy))continue;
      p.x+=slope;p.y+=dy;
      if(slope)p.vx=Math.max(-235,Math.min(235,slope/dt));
      moved=true;break;
    }
    if(!moved){p.vx=0;p.vy=72;}
    if(p.y>=645){
      const bin=s.bins[p.color];
      if(Math.abs(p.x-bin.x)<=bin.width/2){p.done=true;s.received++;}
      else s.missed=true;
    }
  }
  s.balls=s.balls.filter(p=>!p.done);
}
