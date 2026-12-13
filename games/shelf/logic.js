import {randomFor,shuffled} from '../shared/market-random.js';
export function shelves(level){
  const rng=randomFor(7621*level);
  const n=3+Math.floor((level-1)/6);
  const goods=shuffled(Array.from({length:12},(_,i)=>i),rng).slice(0,n);
  let slots;
  do {
    slots=shuffled([...goods,...goods,...goods],rng);
  } while(slots.some((v,i)=>i%3===0&&v===slots[i+1]&&v===slots[i+2]));
  return slots.concat([-1,-1,-1]);
}
export function swap(a,i,j){
  [a[i],a[j]]=[a[j],a[i]];
  const cleared=[];
  for(let k=0;k<a.length;k+=3){
    if(a[k]!==-1&&a[k]===a[k+1]&&a[k]===a[k+2]){
      a.fill(-1,k,k+3);cleared.push(k);
    }
  }
  return cleared;
}
export function hint(a){
  const start=a.findIndex(v=>v!==-1);
  if(start<0)return [];
  const k=start-start%3;
  const group=a.slice(k,k+3);
  const v=group.find(x=>x>=0&&group.indexOf(x)!==group.lastIndexOf(x))??a[start];
  return [a.indexOf(v,k+3),k+group.findIndex(x=>x!==v)];
}
