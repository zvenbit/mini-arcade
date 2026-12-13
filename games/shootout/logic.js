export function match(){return {turn:0,goals:[0,0],log:[]};}
export function resolve(state,kick,save){
  const side=state.turn%2;
  const goal=kick!==save;
  if(goal)state.goals[side]++;
  state.log.push(goal);state.turn++;
  return state.turn>=10&&state.turn%2===0&&state.goals[0]!==state.goals[1];
}
export function opponent(attack,rng=Math.random){
  const zone=Math.floor(rng()*6);
  const choices=[zone,(zone+1+Math.floor(rng()*5))%6].sort();
  return {zone,choices:attack?[]:choices};
}
