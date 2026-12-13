import {randomFor,shuffled} from '../shared/market-random.js';
export function puzzle(level){
  const rng=randomFor(level*40007);
  const points=shuffled(Array.from({length:15},(_,i)=>i),rng).slice(0,11);
  const props=[0,1,2,3,4,5,6,7,8,9,10,12];
  if(level%9===5)props.push(11,13,14,15);
  const order=shuffled(props,rng);
  const items=points.map((pos,i)=>{
    const x=11+pos%5*19.5+(rng()-.5)*3;
    const y=18+Math.floor(pos/5)*32+(rng()-.5)*4;
    const size=13.5-level*.068+rng();
    const angle=rng()*70-35;
    const different=i<5;
    const variant=different?(i+Math.floor(level/10))%4:-1;
    return {x,y,size,angle,variant,icon:order[i],other:order[11+i]??order[(i+3)%11],different,found:false};
  });
  return {scene:(level-1)%9,crop:12+rng()*76,items:shuffled(items,rng)};
}
export function find(items,x,y){
  return items.find(p=>p.different&&!p.found&&Math.hypot(x-p.x,(y-p.y)*.46)<p.size*.65);
}
