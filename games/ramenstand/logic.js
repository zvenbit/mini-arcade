// Coordinates are percentages of the glass window. Toys travel on a looping belt.
export const prizes=[
  {name:'薄荷兔',image:'bunny',value:100},
  {name:'蜜糖熊',image:'bear',value:100},
  {name:'赤尾狐',image:'fox',value:100}
];
export const chute=14;
export function cabinet(random=Math.random){
  const first=Math.floor(random()*3);
  return {phase:'aim',x:50,targetX:50,y:23,t:0,swing:0,coins:5,points:0,caught:0,
    featured:first,held:null,drop:0,
    toys:Array.from({length:5},(_,i)=>({kind:(i+first)%3,x:8+i*19,offset:i*.9}))};
}
export const jawX=s=>s.x+s.swing;
export function setTarget(s,x){if(s.phase==='aim')s.targetX=Math.max(10,Math.min(90,x));}
export function lower(s){
  if(s.phase!=='aim'||!s.coins)return false;
  s.phase='lower';s.coins--;s.targetX=s.x;return true;
}
const toward=(v,to,amount)=>v+Math.sign(to-v)*Math.min(Math.abs(to-v),amount);
export function advance(s,dt){
  s.t+=dt;
  for(const toy of s.toys){if(toy!==s.held)toy.x=((toy.x+6.4*dt+6)%112)-6;}
  if(s.phase==='aim'){
    s.x=toward(s.x,s.targetX,66*dt);s.swing=3.5*Math.sin(s.t*2.7);
  }else if(s.phase==='lower'){
    s.y=toward(s.y,69,58*dt);
    if(s.y===69){
      s.held=s.toys.find(t=>Math.abs(t.x-jawX(s))<6.3)||null;s.phase='grip';s.gripTime=0;return s.held?'grab':'miss';
    }
  }else if(s.phase==='grip'){
    s.gripTime+=dt;if(s.gripTime>=.18)s.phase='lift';
  }else if(s.phase==='lift'){
    s.y=toward(s.y,23,50*dt);
    if(s.y===23)s.phase=s.held?'carry':s.coins?'aim':'over';
  }else if(s.phase==='carry'){
    s.x=toward(s.x,chute,56*dt);s.swing=toward(s.swing,0,12*dt);
    if(s.x===chute){s.phase='drop';s.drop=0;}
  }else if(s.phase==='drop'){
    s.drop+=dt;
    if(s.drop>=.48){
      const toy=s.held,bonus=toy.kind===s.featured;
      s.points+=prizes[toy.kind].value*(bonus?2:1);s.caught++;
      toy.x=-6;toy.kind=(toy.kind+1)%3;s.held=null;
      s.featured=(s.featured+1)%3;s.targetX=s.x;s.phase=s.coins?'aim':'over';return bonus?'bonus':'score';
    }
  }
  return '';
}
