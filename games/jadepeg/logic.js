export const center=24;
export const valid=Array.from({length:49},(_,i)=>{
  const x=i%7,y=Math.floor(i/7);
  return (x>=2&&x<=4)||(y>=2&&y<=4);
});
export const jumps=[];
for(let from=0;from<49;from++){
  if(!valid[from])continue;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const x=from%7+2*dx,y=Math.floor(from/7)+2*dy,to=y*7+x,over=from+dx+dy*7;
    if(x>=0&&x<7&&y>=0&&y<7&&valid[to]&&valid[over])jumps.push({from,over,to});
  }
}
export const legal=(board,{from,over,to})=>board.has(from)&&board.has(over)&&!board.has(to);
export function jump(board,move){
  if(!legal(board,move))return null;
  const next=new Set(board);next.delete(move.from);next.delete(move.over);next.add(move.to);return next;
}
// Reverse a recorded sequence from a single central peg to reconstruct its puzzle.
export function opening(route){
  const board=new Set([center]);
  for(const index of route){
    const {from,over,to}=jumps[index];board.delete(to);board.add(over);board.add(from);
  }
  return board;
}
