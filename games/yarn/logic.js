import {patterns} from '../pixelcrew/patterns.js';
import {randomFor,shuffled} from '../shared/market-random.js';
export function weave(level){
  const [title,rows]=patterns[level-1];
  const rng=randomFor(2939*level);
  const plan=[];
  Array.from(rows.replaceAll('/','')).forEach((v,i)=>{
    if(v==='.')return;
    const color=Number(v)-1,prev=plan.at(-1);
    if(!prev||prev.color!==color||prev.cells.length>=4)plan.push({color,cells:[]});
    plan.at(-1).cells.push(i);
  });
  const stacks=Array.from({length:level<9?3:4},()=>[]);
  for(const item of plan){
    const s=shuffled(stacks,rng).sort((a,b)=>a.length-b.length)[0];
    s.unshift(item.color);
  }
  return {title,plan,stacks,index:0,held:[]};
}
export function pull(state,i){
  const {plan,stacks,held}=state;
  const v=stacks[i]?.at(-1);
  if(v===undefined)return false;
  if(v===plan[state.index].color)state.index++;
  else if(held.length<2)held.push(v);
  else return false;
  stacks[i].pop();
  while(state.index<plan.length){
    const j=held.indexOf(plan[state.index].color);
    if(j<0)break;
    held.splice(j,1);state.index++;
  }
  return true;
}
// Memoized search finds a continuation even when identical balls were taken out of order.
export function nextColumn(state,memo=new Set()){
  const key=JSON.stringify([state.stacks.map(s=>s.length),state.index]);
  if(memo.has(key))return -1;
  memo.add(key);
  const order=state.stacks.map((_,i)=>i).sort((a,b)=>Number(state.stacks[b].at(-1)===state.plan[state.index].color)-Number(state.stacks[a].at(-1)===state.plan[state.index].color));
  for(const i of order){
    const copy={...state,stacks:state.stacks.map(s=>s.slice()),held:state.held.slice()};
    if(pull(copy,i)&&(copy.index===copy.plan.length||nextColumn(copy,memo)>=0))return i;
  }
  return -1;
}
