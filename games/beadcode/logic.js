// Coordinates are percentages of a square playfield. Odd rows nest between even rows.
const columns=10, rowHeight=Math.sqrt(75);
export const muzzle={x:50,y:92},danger=78;
export function position(id,phase=0){
  const row=Math.floor(id/columns),odd=(row+phase)%2;
  return {x:5+10*(id%columns)+5*odd,y:5+row*rowHeight};
}
function rowCells(row,phase){
  return Array.from({length:columns-(row+phase)%2},(_,i)=>row*columns+i);
}
function neighbors(id,phase){
  const row=Math.floor(id/columns),p=position(id,phase),result=[];
  for(let r=Math.max(0,row-1);r<=row+1;r++){
    for(const other of rowCells(r,phase)){
      const q=position(other,phase);
      if(other!==id&&Math.hypot(q.x-p.x,q.y-p.y)<10.01)result.push(other);
    }
  }
  return result;
}
const randomColor=(random)=>Math.floor(random()*4);
export function opening(random=Math.random){
  const board=new Map();
  for(let r=0;r<4;r++){
    let last=-1;
    for(const id of rowCells(r,0)){
      if(last<0||random()>.32)last=randomColor(random);
      board.set(id,last);
    }
  }
  return board;
}
export function ammo(board,random=Math.random){
  const available=[...new Set(board.values())];
  return available[Math.floor(random()*available.length)];
}
export function aim(x,y){
  return Math.max(-70,Math.min(70,Math.atan2(x-muzzle.x,Math.max(1,muzzle.y-y))*180/Math.PI));
}
export function trajectory(board,phase,degrees){
  let {x,y}=muzzle;
  const rad=degrees*Math.PI/180,dy=-Math.cos(rad)*.65;
  let dx=Math.sin(rad)*.65;
  const points=[{x,y}];
  const balls=[...board.keys()].map(id=>({id,...position(id,phase)}));
  while(y>4){
    x+=dx;y+=dy;
    if(x<5||x>95){
      const wall=x<5?5:95;
      points.push({x:wall,y});x=wall+(wall-x);dx=-dx;
    }
    const touched=balls.find(p=>Math.hypot(p.x-x,p.y-y)<=9.92);
    if(touched||y<=5){
      const openings=(touched?neighbors(touched.id,phase):rowCells(0,phase)).filter(id=>!board.has(id));
      const dist=id=>{const p=position(id,phase);return Math.hypot(p.x-x,p.y-y);};
      const cell=openings.sort((a,b)=>dist(a)-dist(b))[0];
      points.push({x,y});return {points,cell};
    }
  }
}
function flood(board,seeds,phase,allowed){
  const visited=new Set(seeds),stack=[...seeds];
  while(stack.length){
    for(const n of neighbors(stack.pop(),phase)){
      if(!visited.has(n)&&board.has(n)&&allowed(n)){visited.add(n);stack.push(n);}
    }
  }
  return visited;
}
export function attach(board,phase,id,color){
  const next=new Map(board);next.set(id,color);
  const connected=flood(next,[id],phase,n=>next.get(n)===color);
  if(connected.size<3)return {board:next,popped:[],fallen:[]};
  for(const n of connected)next.delete(n);
  const anchors=rowCells(0,phase).filter(n=>next.has(n));
  const supported=flood(next,anchors,phase,()=>true);
  const fallen=[...next.keys()].filter(n=>!supported.has(n));
  for(const n of fallen)next.delete(n);
  return {board:next,popped:[...connected],fallen};
}
export function addRow(board,phase,random=Math.random){
  const next=new Map([...board].map(([id,color])=>[id+columns,color]));
  phase=1-phase;
  for(const id of rowCells(0,phase))next.set(id,randomColor(random));
  return {board:next,phase};
}
export function crossed(board,phase){
  return [...board.keys()].some(id=>position(id,phase).y+4.7>=danger);
}
