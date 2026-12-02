const widths = [7,13,19,27];
export const fishWidth = kind=>widths[kind];
export const playerWidth = eaten=>eaten>=10?22:eaten>=4?16:10;
export function newDive() {
  return {x:45,y:50,face:1,elapsed:0,hearts:3,eaten:0,points:0,shield:0,spawn:0,fish:[],serial:0};
}
export function spawnFish(state,random=Math.random,initial=false) {
  const roll=random();
  const kind=roll<.51?0:roll<.74?1:roll<.88?2:3;
  const face=random()<.5?1:-1;
  const width=fishWidth(kind);
  const x=initial?(face>0?8+random()*18:76+random()*18):(face>0?-width/2:100+width/2);
  state.fish.push({id:++state.serial,kind,face,x,y:12+random()*76,speed:8+random()*9+kind*.9,phase:random()*6});
}
export function advance(state,dt,input,random=Math.random) {
  const events=[];
  if(state.hearts<=0||state.elapsed>=60)return events;
  state.elapsed=Math.min(60,state.elapsed+dt);
  state.shield=Math.max(0,state.shield-dt);
  const dx=input.x,dy=input.y,distance=Math.hypot(dx,dy);
  if(distance>.05){
    const step=Math.min(40*dt,distance);
    state.x=Math.max(4,Math.min(96,state.x+dx/distance*step));
    state.y=Math.max(6,Math.min(94,state.y+dy/distance*step));
    if(Math.abs(dx)>.1)state.face=Math.sign(dx);
  }
  state.spawn-=dt;
  if(state.spawn<=0){spawnFish(state,random);state.spawn=.85-state.elapsed*.003;}
  state.fish=state.fish.filter(fish=>{
    fish.x+=fish.face*fish.speed*dt;
    fish.y+=Math.sin(state.elapsed*2+fish.phase)*dt*1.7;
    const size=fishWidth(fish.kind),width=playerWidth(state.eaten);
    const overlap=Math.hypot((fish.x-state.x)/((size+width)*.33),(fish.y-state.y)/((size+width)*.19))<1;
    if(overlap && size<width && state.hearts>0){
      state.eaten++;state.points+=(fish.kind+1)*10;
      events.push(playerWidth(state.eaten)>width?'grow':'eat');
      return false;
    }
    if(overlap && size>=width && !state.shield && state.hearts>0){
      state.hearts--;state.shield=1.7;events.push('hit');return false;
    }
    return fish.x>-size && fish.x<100+size;
  });
  return events;
}
