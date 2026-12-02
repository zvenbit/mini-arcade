export function site(index){
  const difficulty=index/49;
  return {pad:index===0?50:26+(index*17)%49,ground:83+index%4,width:27-12*difficulty,
    gravity:6.3+2.1*difficulty,safeY:6.5-1.3*difficulty,safeX:4.8-1.1*difficulty,fuel:94-14*difficulty,
    offset:index===0?0:(index%2?1:-1)*(9+(index*7)%16)};
}
export function launch(site){
  return {x:site.pad+site.offset,y:16,vx:0,vy:0,fuel:site.fuel,result:null,engine:false};
}
// Position tracks the center of the landing feet. Velocities use field heights per second.
export function step(craft,site,keys,dt){
  if(craft.result)return;
  const steer=Number(keys.right)-Number(keys.left),powered=craft.fuel>0;
  craft.engine=powered&&keys.up;
  craft.fuel=Math.max(0,craft.fuel-dt*(Number(craft.engine)*6+(powered?Math.abs(steer)*1.7:0)));
  craft.vx+=(powered?steer*17*dt:0);craft.vx*=Math.exp(-.58*dt);
  craft.vy+=(site.gravity-(craft.engine?20:0))*dt;
  craft.x+=craft.vx*dt;craft.y+=craft.vy*dt;
  if(craft.x<2||craft.x>98||craft.y<1){craft.result='outside';return;}
  if(craft.y>=site.ground){
    craft.y=site.ground;
    const aligned=Math.abs(craft.x-site.pad)+3.5<=site.width/2;
    craft.result=!aligned?'miss':craft.vy>site.safeY||Math.abs(craft.vx)>site.safeX?'fast':'landed';
  }
}
