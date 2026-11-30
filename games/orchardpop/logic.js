export function cluster(board,n,start){
  const type=board[start];
  if(type==null)return [];
  const group=new Set([start]),queue=[start];
  while(queue.length){
    const i=queue.pop(),x=i%n;
    const neighbors=[i-n,i+n];
    if(x>0)neighbors.push(i-1);
    if(x<n-1)neighbors.push(i+1);
    for(const j of neighbors){
      if(board[j]===type&&!group.has(j)){group.add(j);queue.push(j);}
    }
  }
  return [...group];
}
export function largest(board,n){
  const seen=new Set();let best=[];
  for(let i=0;i<board.length;i++){
    if(board[i]==null||seen.has(i))continue;
    const group=cluster(board,n,i);
    group.forEach(j=>seen.add(j));if(group.length>best.length)best=group;
  }
  return best;
}
export function harvest(board,n,group){
  const removed=new Set(group),next=board.map(()=>null),origin=board.map(()=>null);
  let column=0;
  for(let x=0;x<n;x++){
    let row=n-1;
    for(let y=n-1;y>=0;y--){
      const i=y*n+x;
      if(board[i]==null||removed.has(i))continue;
      const dest=row*n+column;
      next[dest]=board[i];origin[dest]=i;row--;
    }
    if(row<n-1)column++;
  }
  return {board:next,origin};
}
export function basket(n=8){
  const board=Array.from({length:n*n},()=>Math.floor(Math.random()*4));
  if(largest(board,n).length<2)board[1]=board[0];
  return board;
}
