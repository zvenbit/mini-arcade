export const origin={x:16,y:82};
export function basket(attempt){
  return {x:[69,78,62,83,72,63,80,70,85,75][attempt],y:[58,49,55,57,44,49,52,60,50,46][attempt],half:7.3};
}
export function position(angle,power,t){
  const rad=angle*Math.PI/180;
  return {x:origin.x+Math.cos(rad)*power*t,y:origin.y-Math.sin(rad)*power*t+48*t*t};
}
export function advanceShot(shot,dt,target){
  const before=position(shot.angle,shot.power,shot.time);
  shot.time+=dt;
  const after=position(shot.angle,shot.power,shot.time);
  if(before.y<=target.y&&after.y>target.y){
    const t=(target.y-before.y)/(after.y-before.y);
    const x=before.x+(after.x-before.x)*t;
    if(Math.abs(x-target.x)<=target.half-1.4)return 'basket';
  }
  return after.y>102||after.x>110?'miss':'flight';
}
