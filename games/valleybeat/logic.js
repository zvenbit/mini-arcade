export const suites=[
  ['晨光', [0,1,2,4,2,1,0,3]],
  ['溪声', [3,2,1,0,1,3,4,2]],
  ['萤火', [0,2,4,3,2,4,1,0]],
  ['晚风', [4,3,1,2,0,1,3,2]],
  ['篝火', [0,3,4,2,4,3,1,0]]
];
const patterns=[
  [0,2],[0,3],[1,2],[0,1,3],[0,2,3],[1,3],[0,1,2],[0,1,2,3]
];
export function chart(index){
  const beat=60/(78+index),notes=[];
  let seed=(index+9)*811;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let bar=0;bar<8;bar++){
    const hits=patterns[(index+bar+Math.floor(random()*(index<10?3:8)))%(index<10?4:8)];
    for(const pulse of hits){
      const time=(4+bar*4+pulse)*beat,lane=random()<.5?0:1;
      notes.push({time,lane});
      if(index>=14&&pulse===0&&bar%3===0)notes.push({time,lane:1-lane});
      if(index>=7&&bar%2===1&&pulse===2)notes.push({time:time+beat*.5,lane:1-lane});
    }
  }
  notes.sort((a,b)=>a.time-b.time||a.lane-b.lane);
  return {beat,notes,end:36*beat};
}
export const windowGood=.175;
export function closest(notes,time,lane){
  let best=-1,delta=windowGood+.000001;
  for(let i=0;i<notes.length;i++){
    const n=notes[i],d=Math.abs(time-n.time);
    if(n.state||n.lane!==lane||d>windowGood||d>=delta)continue;
    delta=d;best=i;
  }
  return best;
}
