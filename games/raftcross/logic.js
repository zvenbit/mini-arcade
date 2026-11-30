export const riverCount=50;
export const bank=6;
export function lanesFor(stage){
  const difficulty=stage/(riverCount-1);
  return Array.from({length:5},(_,i)=>{
    const direction=((i+Math.floor(stage/7))%2 ? -1 : 1);
    return {
      speed:direction*(5.4+i*.8+difficulty*10+((stage+i)%4)*.55),
      spacing:36+(i%3)*5+(stage*3+i)%7,
      width:26-8*difficulty+(i%2)*2,
      offset:50+(i===0?0:((i*7+stage*5)%23)-11)
    };
  });
}
export function offsetAt(lane,time){
  return ((lane.offset+time*lane.speed)%lane.spacing+lane.spacing)%lane.spacing;
}
export function supported(x,lane,time){
  const phase=(x-offsetAt(lane,time))/lane.spacing;
  return Math.abs(phase-Math.round(phase))*lane.spacing<=lane.width/2;
}
export function advance(state,lanes,dt){
  state.time+=dt;
  if(state.row>0&&state.row<bank)state.x+=lanes[state.row-1].speed*dt;
  return state.x>=0&&state.x<=100;
}
export function jump(state,lanes,dx,dy){
  state.x=Math.max(2,Math.min(98,state.x+dx*9));
  state.row=Math.max(0,Math.min(bank,state.row+dy));
  if(state.row===bank)return 'shore';
  return state.row===0||supported(state.x,lanes[state.row-1],state.time)?'safe':'water';
}
