export function hook(i){
  return {x:260+i*415+Math.sin(i*3)*32,y:138+Math.sin(i*2.1)*52};
}
export function start(){
  return {i:0,angle:-.74,omega:.25,len:325,mode:'waiting',holding:false,x:41,y:378,vx:0,vy:0};
}
export function canGrab(s){
  const h=hook(s.i+1);
  return s.y>h.y+14&&Math.hypot(s.x-h.x,s.y-h.y)<465&&s.x<h.x+100;
}
export function grab(s){
  s.holding=true;
  if(s.mode==='waiting'){s.mode='swing';return;}
  if(s.mode!=='fly'||!canGrab(s))return;
  const h=hook(++s.i);
  s.len=Math.hypot(s.x-h.x,s.y-h.y);
  s.angle=Math.atan2(s.x-h.x,s.y-h.y);
  s.omega=Math.max(.6,Math.min(2.1,(s.vx*Math.cos(s.angle)-s.vy*Math.sin(s.angle))/s.len));
  s.mode='swing';
}
export function release(s){
  s.holding=false;
  if(s.mode!=='swing')return;
  s.vx=s.len*s.omega*Math.cos(s.angle)*.76+120;
  s.vy=-s.len*s.omega*Math.sin(s.angle)-155;
  s.mode='fly';
}
export function move(s,dt){
  if(s.mode==='fly'){
    s.vy+=1120*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
    if(s.holding)grab(s);
  }
  if(s.mode!=='fly'){
    const anchor=hook(s.i);
    if(s.mode==='swing'){
      s.len+=(316-s.len)*dt*4;
      s.omega-=dt*1120/s.len*Math.sin(s.angle);
      s.angle+=dt*s.omega;
    }
    s.x=anchor.x+s.len*Math.sin(s.angle);
    s.y=anchor.y+s.len*Math.cos(s.angle);
  }
  return s.y>790||s.x<hook(s.i).x-460||s.x>hook(s.i+1).x+450;
}
