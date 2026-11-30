export const species=[
  {name:'溪鲫',points:10,pull:.24,recovery:.56,slip:.044,color:'#bfa66e'},
  {name:'银鳟',points:16,pull:.34,recovery:.53,slip:.060,color:'#7baeb1'},
  {name:'金鲤',points:22,pull:.44,recovery:.50,slip:.071,color:'#e8a349'}
];
export function fight(state,fish,holding,dt){
  state.time+=dt;
  const surge=1+.28*Math.sin(state.time*2.6);
  if(holding){
    state.tension+=fish.pull*surge*dt;
    state.distance+=.25*dt;
  }else{
    state.tension=Math.max(.06,state.tension-fish.recovery*dt);
    state.distance-=fish.slip*surge*dt;
  }
  if(state.tension>=1)return 'snap';
  if(state.distance<=0)return 'escape';
  return state.distance>=1?'catch':'fight';
}
