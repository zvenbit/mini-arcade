import {camp} from '../shared/camp.js';
import {stage,keys,sprites} from '../shared/series.js';
import {match,resolve,opponent} from './logic.js';
const {ui,detail}=camp({id:'shootout',title:'点球大战',eyebrow:'Penalty cup',help:'点球门六区或按 1–6。射门也可从球向上滑，防守时对方会踢向两个亮区之一。',restart},['我方','对手']);
const {canvas,ctx,point,label,stamp,loop}=stage(ui,'点球六区');
const [,,ball,keeper,gloves]=sprites('sprint-sport',5);
const target=i=>[154+206*(i%3),246+119*Math.floor(i/3)];
let game,cpu,shot,down,msg;
function restart(){
  ui.hide();game=match();shot=down=null;msg='';prepare();
}
function prepare(){
  cpu=opponent(game.turn%2===0);ui.score(...game.goals);
  detail.textContent=(game.turn<10?'第 '+(1+Math.floor(game.turn/2))+' / 5 轮':'加赛')+' · '+(game.turn%2?'防守':'进攻');
  ui.status(game.turn%2?'预判亮区，扑出点球':'选择角度射门');
}
function select(i){
  if(ui.blocked||shot||i<0||i>5)return;
  const attack=game.turn%2===0;
  shot={kick:attack?i:cpu.zone,save:attack?cpu.zone:i,t:0};
  msg='';ui.sound('whack');
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary)return;
  canvas.setPointerCapture(e.pointerId);down=point(e);
};
canvas.onpointerup=e=>{
  if(!down||!e.isPrimary)return;
  const {x,y}=point(e),fromBall=down.y>475;
  down=null;
  if(y<150||y>440||x<45||x>675){
    if(!fromBall||y>=475)return;
  }
  select((x<257?0:x<463?1:2)+(y<306?0:3));
};
ui.onPause=canvas.onpointercancel=()=>down=null;
keys(ui,Object.fromEntries(Array.from({length:6},(_,i)=>['Digit'+(i+1),()=>select(i)])));
restart();
loop(dt=>{
  if(!shot)return;
  shot.t+=dt;
  if(!msg&&shot.t>.47){
    const goal=shot.kick!==shot.save;
    msg=goal?'进球！':'扑救成功！';
    ui.sound(goal===(game.turn%2===0)?'score':'miss');
  }
  if(shot.t>=1.22){
    const end=resolve(game,shot.kick,shot.save);
    shot=null;msg='';prepare();
    if(end)ui.show(game.goals[0]>game.goals[1]?'win':'over',game.goals[0]>game.goals[1]?'捧起奖杯':'下次再战',game.goals.join(' 比 '),'再踢一场');
  }
},()=>{
  const attack=game.turn%2===0;
  ctx.fillStyle='#1036594d';ctx.fillRect(51,186,618,240);
  ctx.beginPath();
  for(let x=51;x<=669;x+=21){ctx.moveTo(x,186);ctx.lineTo(x,426);}
  for(let y=186;y<=426;y+=20){ctx.moveTo(51,y);ctx.lineTo(669,y);}
  ctx.strokeStyle='#ffffff65';ctx.lineWidth=2;ctx.stroke();
  ctx.strokeStyle='white';ctx.lineWidth=14;ctx.strokeRect(45,180,630,251);
  for(let i=0;i<6;i++){
    const [x,y]=target(i);
    const lit=cpu.choices.includes(i);
    ctx.fillStyle=lit?'#ffce378f':'#0c31504f';ctx.fillRect(x-100,y-57,200,114);
    ctx.strokeStyle=lit?'#ffe282':'#ffffff90';ctx.lineWidth=3;ctx.strokeRect(x-100,y-57,200,114);
    if(!shot)label(i+1,x+(i===4?69:0),y,36);
  }
  const u=shot?Math.min(1,shot.t/.48):0;
  const [gx,gy]=target(shot?.save??4),[bx,by]=target(shot?.kick??4);
  const k=u*u;
  stamp(attack?keeper:gloves,360+(gx-360)*k,354+(gy-354)*k,114,attack?126:92,(gx-360)*.005*k);
  stamp(ball,360+(bx-360)*u,603+(by-603)*u-62*Math.sin(Math.PI*u),94-47*u,94-47*u,u*5);
  label(msg||(attack?'进攻 · 选择射门方向':'防守 · 预判两个亮区'),360,87,33);
  const last=game.log.slice(-10);
  last.forEach((goal,i)=>label((i%2?'客':'我')+(goal?' ●':' ×'),85+i*61,680,20,goal?'#fff587':'#ffbbad'));
});
