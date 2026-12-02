import {levels} from './levels.js';
export function runs(line){
  const result=[];let count=0;
  for(const v of line){if(v===1)count++;else if(count){result.push(count);count=0;}}
  if(count)result.push(count);
  return result;
}
function possibilities(n,clue){
  const key=clue.join(','),options=[];
  for(let m=0;m<2**n;m++){
    const bits=Array.from({length:n},(_,i)=>(m>>i)&1);
    if(runs(bits).join(',')===key)options.push(bits);
  }
  return options;
}
// Repeatedly mark squares common to all remaining choices for each row/column.
export function deduce(lines,cells){
  let changed;
  do{
    changed=false;
    for(const {indices,options} of lines){
      const fits=options.filter(bits=>indices.every((i,j)=>cells[i]===-1||cells[i]===bits[j]));
      if(!fits.length)return false;
      indices.forEach((i,j)=>{
        if(cells[i]===-1&&fits.every(bits=>bits[j]===fits[0][j])){cells[i]=fits[0][j];changed=true;}
      });
    }
  }while(changed);
  return true;
}
export function puzzle(index){
  const {rows,name}=levels[index],n=rows.length,solution=rows.join('').split('').map(Number);
  const lines=Array.from({length:n*2},(_,k)=>{
    const indices=Array.from({length:n},(_,j)=>k<n?k*n+j:j*n+k-n);
    const clue=runs(indices.map(i=>solution[i]));
    return {indices,clue,options:possibilities(n,clue)};
  });
  const initial=Array(n*n).fill(-1);
  // Supply a printed stitch only when the line clues alone would need guessing.
  for(;;){
    const inferred=initial.slice();deduce(lines,inferred);
    const i=inferred.indexOf(-1);
    if(i<0)break;
    initial[i]=solution[i];
  }
  return {n,name,solution,initial,lines};
}
export function complete(marks,solution){return marks.every((v,i)=>(v===1)===Boolean(solution[i]));}
