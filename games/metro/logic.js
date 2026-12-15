export function runner(){
  return {lane:1,x:1,meters:0,speed:305,jump:0,slide:0,coins:0,waves:[],next:0,rows:0,
    stride:0,landing:0,lean:0};
}
// Four drawings per half-stride. Exchange the weight-bearing leg on the next half.
export function pose(s){
  if(s.slide>0)return {frame:s.slide>.59||s.slide<.08?6:7,lift:0};
  if(s.jump>0){
    const u=1-s.jump/.75;
    return {frame:u<.32?4:u<.78?5:6,lift:4*187*u*(1-u)};
  }
  if(s.landing>0)return {frame:6,lift:0};
  const phase=Math.floor(s.stride);
  return {frame:phase%4,mirror:phase>=4,lift:Math.sin(Math.PI*(s.stride%4)/4)**2*9};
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
  s.landing=Math.max(0,s.landing-dt);
  if(s.jump>0&&s.jump<=dt)s.landing=.095;
  if(!s.jump&&!s.slide&&!s.landing)s.stride=(s.stride+dt*(11+s.speed*.014))%8;
  s.lean+=((s.lane-s.x)*.58-s.lean)*dt*12;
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
