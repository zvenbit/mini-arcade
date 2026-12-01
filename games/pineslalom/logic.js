export const skierY=73;
const clamp=(x,low,high)=>Math.max(low,Math.min(high,x));
export function newRun(){
  return {x:50,aim:50,gates:[{x:50,y:22,half:16}],nextX:50,passed:0,missed:0,distance:0,feedback:0};
}
export function steer(state,x){state.aim=clamp(x,7,93);}
export function advance(state,dt,random=Math.random){
  if(state.missed>=3)return '';
  const speed=34+Math.min(32,state.distance/140);
  state.distance+=speed*dt;state.feedback=Math.max(0,state.feedback-dt);
  state.x+=clamp(state.aim-state.x,-88*dt,88*dt);
  let result='';
  for(const gate of state.gates){
    const last=gate.y;
    gate.y+=speed*dt;
    if(last<skierY&&gate.y>=skierY){
      gate.passed=Math.abs(state.x-gate.x)<=gate.half-1.3;
      result=gate.passed?'gate':'miss';
      if(gate.passed)state.passed++;else state.missed++;
      state.feedback=.4;
    }
  }
  const tail=state.gates.at(-1);
  if(tail.y>36){
    state.nextX=clamp(state.nextX+(random()-.5)*65,24,76);
    state.gates.push({x:state.nextX,y:tail.y-62,half:Math.max(9,16-state.distance/420)});
  }
  if(state.gates[0].y>116)state.gates.shift();
  return result;
}
