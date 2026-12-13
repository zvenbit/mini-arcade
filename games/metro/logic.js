export function runner(){
  return {lane:1,x:1,meters:0,speed:305,jump:0,slide:0,coins:0,waves:[],next:0,rows:0};
}
export function dodge(s,action){
  if(action==='left')s.lane=Math.max(0,s.lane-1);
  if(action==='right')s.lane=Math.min(2,s.lane+1);
  if(action==='up'&&!s.jump){s.jump=.75;s.slide=0;}
  if(action==='down'){s.jump=0;s.slide=.68;}
}
export function row(n,rng){
  const gap=Math.floor(rng()*3);
  const items=['coin','coin','coin'];
  items[(gap+1)%3]=['train','low','high'][n%3];
  if(n>=3)items[(gap+2)%3]=rng()<.4?'train':n%2?'low':'high';
  return {items,z:1120,passed:false};
}
export function run(s,dt,rng=Math.random){
  s.speed=Math.min(585,305+s.meters*.32);
  s.meters+=s.speed*dt/12;s.next-=dt;
  s.jump=Math.max(0,s.jump-dt);s.slide=Math.max(0,s.slide-dt);
  s.x+=(s.lane-s.x)*dt*18;
  if(s.next<=0){
    s.waves.push(row(s.rows++,rng));s.next=475/s.speed;
  }
  for(const w of s.waves){
    w.z-=dt*s.speed;
    if(w.passed||w.z>0)continue;
    w.passed=true;
    const item=w.items[s.lane];
    if(item==='coin')s.coins++;
    if(item==='train'||(item==='low'&&!(s.jump>.08&&s.jump<.69))||(item==='high'&&!s.slide))return true;
  }
  s.waves=s.waves.filter(w=>w.z>-240);
  return false;
}
