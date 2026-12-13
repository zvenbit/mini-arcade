export const radii=[22,28,35,44,55,69,85,104,128];
export function fruit(kind,x,y){
  return {kind,x,y,r:radii[kind],vx:0,vy:0,age:0,angle:0};
}
export function step(world,dt,merge){
  const a=world.items;
  for(const p of a){
    p.age+=dt;p.vy+=1250*dt;p.y+=p.vy*dt;p.x+=p.vx*dt;
    p.angle+=p.vx*dt/p.r;p.vx*=.999;
  }
  for(let k=0;k<4;k++){
    for(let i=0;i<a.length;i++){
      const p=a[i];
      for(let j=i+1;j<a.length;j++){
        const q=a[j],dx=q.x-p.x,dy=q.y-p.y;
        const d=Math.hypot(dx,dy);
        if(d>=p.r+q.r)continue;
        if(p.kind===q.kind&&p.kind<radii.length-1){
          const m=fruit(p.kind+1,(p.x+q.x)/2,(p.y+q.y)/2);
          a.splice(j,1);a[i]=m;m.vy=-80;
          world.score+=2**m.kind;merge(m);break;
        }
        const nx=d?dx/d:1,ny=d?dy/d:0;
        const ratio=q.r**2/(p.r**2+q.r**2),push=p.r+q.r-d;
        p.x-=nx*push*ratio;p.y-=ny*push*ratio;
        q.x+=nx*push*(1-ratio);q.y+=ny*push*(1-ratio);
        const impulse=Math.max(0,(p.vx-q.vx)*nx+(p.vy-q.vy)*ny)*1.13;
        p.vx-=nx*impulse*ratio;p.vy-=ny*impulse*ratio;
        q.vx+=nx*impulse*(1-ratio);q.vy+=ny*impulse*(1-ratio);
      }
    }
    for(const p of a){
      if(p.y+p.r>684){p.y=684-p.r;p.vy=-Math.max(0,p.vy)*.14;p.vx*=.94;}
      if(p.x-p.r<42){p.x=42+p.r;p.vx=Math.abs(p.vx)*.32;}
      if(p.x+p.r>678){p.x=678-p.r;p.vx=-Math.abs(p.vx)*.32;}
    }
  }
  world.danger=a.some(p=>p.age>.85&&p.y-p.r<139)?world.danger+dt:0;
}
