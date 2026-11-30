const pinRadius=3.1,ballRadius=5.1;
export function rack(){
  const pins=[];
  for(let row=0;row<4;row++)for(let col=0;col<=row;col++){
    pins.push({x:50+(col-row/2)*8,y:44-row*7.1,vx:0,vy:0,down:false,removed:false});
  }
  return pins;
}
export function roll(x,angle,speed){
  const a=angle*Math.PI/180;
  return {x,y:125,vx:Math.sin(a)*speed,vy:-Math.cos(a)*speed,gutter:false};
}
// Strike impulses propagate from the ball through nearby pins on every substep.
function collide(a,b,reach,massA){
  const dx=b.x-a.x,dy=b.y-a.y,distance=Math.hypot(dx,dy);
  if(!distance||distance>=reach)return false;
  const nx=dx/distance,ny=dy/distance;
  const approach=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
  if(approach<=0)return false;
  const impulse=1.65*approach/(1+1/massA);
  a.vx-=impulse*nx/massA;a.vy-=impulse*ny/massA;
  b.vx+=impulse*nx;b.vy+=impulse*ny;
  const overlap=(reach-distance)/2;
  b.x+=nx*overlap;b.y+=ny*overlap;a.x-=nx*overlap;a.y-=ny*overlap;
  return true;
}
export function step(ball,pins,dt){
  ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
  if(ball.x<9||ball.x>91){ball.gutter=true;ball.x=ball.x<50?6:94;ball.vx=0;}
  const before=pins.filter(p=>p.down).length;
  for(const pin of pins){
    if(pin.removed)continue;
    if(!ball.gutter&&collide(ball,pin,ballRadius+pinRadius,5))pin.down=true;
    pin.x+=pin.vx*dt;pin.y+=pin.vy*dt;
    const drag=Math.exp(-2.1*dt);
    pin.vx*=drag;pin.vy*=drag;
  }
  for(let i=0;i<pins.length;i++)for(let j=i+1;j<pins.length;j++){
    const a=pins[i],b=pins[j];
    if(a.removed||b.removed||(!a.down&&!b.down))continue;
    if(collide(a,b,2*pinRadius,1)){a.down=true;b.down=true;}
  }
  return pins.filter(p=>p.down).length-before;
}
