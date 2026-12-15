import {patterns} from '../pixelcrew/patterns.js';
import {randomFor,shuffled} from '../shared/market-random.js';

// Interleave the four corner stitches and four bands with the central motif.
// Even two-colour pictures now require planning ahead for contrasting yarn.
function stitchPlan(rows,rng){
  const motif=[];
  Array.from(rows.replaceAll('/','')).forEach((v,i)=>{
    if(v==='.')return;
    const color=Number(v)-1,prev=motif.at(-1);
    if(!prev||prev.color!==color||prev.cells.length>=4)motif.push({color,cells:[]});
    motif.at(-1).cells.push((Math.floor(i/7)+1)*9+i%7+1);
  });
  const palette=shuffled([0,1,2,3],rng);
  const frame=[[9,0,1],[3,4,5],[7,8,17],[35,44,53],[71,80,79],[77,76,75],[73,72,63],[45,36,27]];
  const plan=[];
  frame.forEach((cells,i)=>{
    plan.push({color:palette[i%4],cells});
    plan.push(...motif.slice(Math.floor(i*motif.length/8),Math.floor((i+1)*motif.length/8)));
  });
  return plan;
}

function arrange(plan,level,rng){
  const stacks=Array.from({length:level<9?3:4},()=>[]);
  const colors=plan.map(p=>p.color);
  // Move one or two later balls to the front of each short run. Taking
  // that run in the new order is always feasible with two reserve slots.
  while(colors.length){
    const run=colors.splice(0,5+Math.floor(rng()*3));
    const count=level<6?1:2;
    const ahead=run.splice(-count);
    const columns=shuffled(stacks,rng).sort((a,b)=>a.length-b.length);
    columns[0].unshift(...[...ahead,run.shift()].filter(v=>v!=null).reverse());
    for(let i=0;i<run.length;i++)columns[1+i%(columns.length-1)].unshift(run[i]);
  }
  return stacks;
}

export function weave(level){
  const [title,rows]=patterns[level-1];
  const rng=randomFor(2939*level);
  const plan=stitchPlan(rows,rng);
  let best,required=-1;
  const goal=level<6?1:level<18?3:level<35?4:5;
  for(let i=0;i<24&&required<goal;i++){
    const state={title,plan,stacks:arrange(plan,level,rng),index:0,held:[]};
    const cost=solution(state).stores;
    if(Number.isFinite(cost)&&cost>required){best=state;required=cost;}
  }
  return best;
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

// A fixed set of column heights and a stitch index imply the reserve contents.
// Minimize the number of parked balls; dead ends have infinite cost.
export function solution(state,memo=new Map()){
  if(state.index===state.plan.length)return {column:-1,stores:0};
  const heights=state.stacks.map(s=>s.length);
  const key=heights.join(',')+'/'+state.index;
  if(memo.has(key))return memo.get(key);
  let best={column:-1,stores:Infinity};
  for(let i=0;i<heights.length;i++){
    if(!heights[i])continue;
    const copy={...state,stacks:state.stacks.slice(),held:state.held.slice()};
    copy.stacks[i]=copy.stacks[i].slice();
    if(!pull(copy,i))continue;
    const stores=Number(copy.index===state.index)+solution(copy,memo).stores;
    if(stores<best.stores)best={column:i,stores};
    if(!stores)break;
  }
  memo.set(key,best);
  return best;
}
export function nextColumn(state){return solution(state).column;}
