// Positions in a square 100-unit playfield. Obstacles are round brass bumpers.
export const courses = [
 [[22,76],[76,23],[]], [[18,72],[83,28],[[50,50,8]]],
 [[16,76],[82,76],[[48,76,9]]], [[15,83],[84,18],[[39,59,8],[67,42,6]]],
 [[18,50],[82,50],[[50,34,7],[50,65,9]]], [[22,83],[75,18],[[30,42,8],[68,62,10]]],
 [[16,80],[83,76],[[35,70,7],[63,75,7],[50,42,9]]],
 [[15,15],[82,82],[[33,33,7],[50,50,7],[67,67,7]]],
 [[15,55],[84,45],[[36,42,9],[60,61,9],[71,30,5]]],
 [[18,83],[82,18],[[33,66,6],[44,43,8],[66,30,6],[72,62,7]]],
 [[18,50],[50,50],[[34,50,7],[50,32,7],[66,50,7],[50,70,6]]],
 [[14,85],[85,15],[[27,64,7],[42,76,5],[49,48,9],[69,29,7],[78,53,6]]]
];
export const radius=2.45;
export function step(ball,course,dt){
  const [,hole,bumpers]=course;
  ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
  if(Math.hypot(ball.x-hole[0],ball.y-hole[1])<4.7)return 'pocket';
  let hit=false;
  for(const [axis,v] of [['x','vx'],['y','vy']]){
    if(ball[axis]<radius||ball[axis]>100-radius){
      ball[axis]=Math.max(radius,Math.min(100-radius,ball[axis]));ball[v]*=-.82;hit=true;
    }
  }
  for(const [x,y,r] of bumpers){
    const dx=ball.x-x,dy=ball.y-y,d=Math.hypot(dx,dy);
    if(d>=r+radius)continue;
    const nx=d?dx/d:1,ny=d?dy/d:0,normal=ball.vx*nx+ball.vy*ny;
    ball.x=x+nx*(r+radius);ball.y=y+ny*(r+radius);
    if(normal<0){ball.vx-=1.82*normal*nx;ball.vy-=1.82*normal*ny;hit=true;}
  }
  const speed=Math.hypot(ball.vx,ball.vy);
  const ratio=speed?Math.max(0,1-33*dt/speed):0;
  ball.vx*=ratio;ball.vy*=ratio;
  return hit?'bounce':'';
}
