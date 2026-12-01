export const radius=2.25;
export const posts=[{x:30,y:34,r:6.6},{x:55,y:21,r:7},{x:69,y:45,r:6.6}];
export const rails=[[4,60,26,78],[96,60,74,78],[4,18,16,5],[84,5,96,18]];
export function bat(left,lift){
  const x=left?27:73,y=79,angle=(24-54*lift)*Math.PI/180;
  return [x,y,x+(left?1:-1)*20*Math.cos(angle),y+20*Math.sin(angle)];
}
export function machine(){
  return {x:92,y:84,vx:0,vy:0,balls:3,mode:'ready',launch:0,power:1,lifts:[0,0],lit:0,bonus:0,points:0,flash:[0,0,0]};
}
export function release(s){
  if(s.mode!=='ready')return false;
  s.mode='launch';s.launch=0;s.x=92;s.y=84;return true;
}
function reflect(s,nx,ny,depth,bounce,extra=0){
  s.x+=nx*depth;s.y+=ny*depth;
  const v=s.vx*nx+s.vy*ny;
  if(v>=0&&!extra)return false;
  const impulse=-(1+bounce)*Math.min(0,v)+extra;
  s.vx+=nx*impulse;s.vy+=ny*impulse;return true;
}
function barHit(s,line,thick,extra=0){
  const [x,y,ex,ey]=line,dx=ex-x,dy=ey-y;
  const k=Math.min(1,Math.max(0,((s.x-x)*dx+(s.y-y)*dy)/(dx*dx+dy*dy)));
  const px=s.x-x-k*dx,py=s.y-y-k*dy,d=Math.hypot(px,py);
  if(d>=radius+thick||d<.001)return false;
  return reflect(s,px/d,py/d,radius+thick-d,.73,extra&&py<0?extra:0);
}
export function advance(s,held,dt){
  let event='';
  const before=s.lifts.slice();s.lifts=s.lifts.map((v,i)=>held[i]?Math.min(1,v+dt*12):Math.max(0,v-dt*8));
  s.bonus=Math.max(0,s.bonus-dt);s.flash=s.flash.map(n=>Math.max(0,n-dt));
  if(s.mode==='launch'){
    s.launch+=dt*(1.45+s.power*.25);const k=Math.min(1,s.launch);
    s.y=84-74*Math.sin(k*Math.PI/2);s.x=92-16*k**4;
    if(k===1){s.mode='play';s.vx=-(53+s.power*16);s.vy=17-s.power*4;}
    return event;
  }
  if(s.mode!=='play')return event;
  s.vy+=42*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
  if(s.x<4+radius){reflect(s,1,0,4+radius-s.x,.86);}
  if(s.x>96-radius){reflect(s,-1,0,s.x-96+radius,.86);}
  if(s.y<4+radius){reflect(s,0,1,4+radius-s.y,.85);}
  for(const rail of rails)barHit(s,rail,1.1);
  posts.forEach((p,i)=>{
    const dx=s.x-p.x,dy=s.y-p.y,d=Math.hypot(dx,dy);
    if(d>=p.r+radius||d<.001)return;
    if(reflect(s,dx/d,dy/d,p.r+radius-d,.94,11)&&!s.flash[i]){
      s.lit|=1<<i;s.points+=s.bonus?200:100;s.flash[i]=.16;event='brick';
      if(s.lit===7){s.lit=0;s.bonus=8;event='clear';}
    }
  });
  s.lifts.forEach((v,i)=>{if(barHit(s,bat(i===0,v),1.95,v>before[i]?58:0))event=event||'bounce';});
  const speed=Math.hypot(s.vx,s.vy);if(speed>115){s.vx*=115/speed;s.vy*=115/speed;}
  if(s.y>101){s.balls--;s.mode=s.balls?'ready':'over';s.x=92;s.y=84;s.vx=0;s.vy=0;event='drain';}
  return event;
}
