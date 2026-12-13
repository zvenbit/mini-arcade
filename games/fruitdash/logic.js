export function crosses(a,b,f){
  const dx=b.x-a.x,dy=b.y-a.y;
  const t=Math.min(1,Math.max(0,((f.x-a.x)*dx+(f.y-a.y)*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(a.x+t*dx-f.x,a.y+t*dy-f.y)<=f.r;
}
export function toss(rng=Math.random){
  const x=80+560*rng();
  return {x,y:786,vx:(360-x)*.65+(rng()-.5)*235,vy:-992-rng()*230,
    r:46+rng()*20,angle:0,spin:rng()*4-2,k:rng()<.055?7:Math.floor(rng()*7)};
}
export function cut(s,a,b){
  for(const f of s.fruit){
    if(f.cut||!crosses(a,b,f))continue;
    f.cut=true;f.bonus=++s.combo*10;s.score+=f.bonus;
    if(f.k===7)s.remaining+=2;
  }
}
