import {camp,control} from '../shared/camp.js';
import {element} from '../shared/market-ui.js';
import {swipeControls} from '../shared/ui.js?v=twenty-1';
import {keys,record,stage,sprites} from '../shared/series.js';
import {dodge,run,runner,row} from './logic.js';
const {ui,detail}=camp({id:'metro',title:'地铁大冲刺',eyebrow:'Metro dash',help:'左右换道，上跳低栏，下滑高栏。遇到列车必须换道。使用滑动或方向键。',restart},['得分','最高']);
const {canvas,ctx,loop,label,stamp}=stage(ui,'三条地铁轨道');
const [,,,,,coin,boy,train,gate]=sprites('sprint-sport',9),score=record(ui,'metro');
const start=element(ui.surface,'button','start-game','开始冲刺');
let s,value;
function restart(){
  ui.hide();s=runner();value=0;score(0);start.hidden=false;
  ui.status('左右换道 · 上跳下滑');detail.textContent='0 米 · 0 枚金币';
}
start.onclick=()=>{start.hidden=true;ui.sound('start');};
function action(dir){
  if(ui.blocked)return;
  if(!start.hidden)start.click();
  dodge(s,dir);ui.sound(dir==='up'?'jump':'slide');
}
swipeControls(canvas,action);
const handlers={Space:()=>action('up')};
for(const [symbol,key] of [['←','Left'],['↑','Up'],['↓','Down'],['→','Right']]){
  handlers['Arrow'+key]=()=>action(key.toLowerCase());
  control(ui,symbol,handlers['Arrow'+key]);
}
keys(ui,handlers);
function scale(z){return 1/(1+z/490);}
function X(lane,r){return 360+(lane-1)*221*r;}
function track(x,y,u,v,color,width){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
restart();
loop(dt=>{
  if(!start.hidden)return;
  const prev=s.coins;
  const crash=run(s,dt);
  if(prev!==s.coins)ui.sound('eat');
  const next=Math.floor(s.meters)+s.coins*20;
  if(value!==next){
    value=next;score(value);detail.textContent=Math.floor(s.meters)+' 米 · '+s.coins+' 枚金币';
  }
  if(crash)ui.show('over','碰到障碍了',detail.textContent,'重新冲刺');
},t=>{
  for(let lane=0;lane<3;lane++){
    for(let z=-150-(s.meters*12)%60;z<2700;z+=60){
      const r=scale(z),x=X(lane,r),y=300+312*r;
      track(x-r*78,y,x+r*78,y,'#594438',12*r);
    }
    for(const dir of [-1,1]){
      const x=X(lane,1.37)+dir*67;
      track(360,300,x,728,'#25313a',9);
      track(360,300,x,728,'#bdc6cb',4);
    }
  }
  const waves=start.hidden?s.waves:[{...row(0,()=>.5),z:290}];
  for(const w of waves.slice().reverse()){
    const r=scale(w.z),y=300+312*r;
    w.items.forEach((v,i)=>{
      if(w.passed&&v==='coin')return;
      const x=X(i,r);
      if(v==='coin')stamp(coin,x,y-69*r,r*(63+13*Math.cos(t*5)),76*r);
      if(v==='train')stamp(train,x,y-129*r,202*r,264*r);
      if(v==='high'||v==='low'){
        if(v==='high')for(const dir of [-1,1])track(x+dir*78*r,y,x+dir*78*r,y-150*r,'#7d502e',12*r);
        const cy=y-(v==='high'?133:40)*r;
        stamp(gate,x,cy,184*r,90*r);
        label(v==='high'?'↓':'↑',x,cy,52*r);
      }
    });
  }
  const x=X(s.x,1),jump=Math.sin(s.jump/.75*Math.PI)*187;
  ctx.fillStyle='#18223666';ctx.beginPath();ctx.ellipse(x,614,60,15,0,0,7);ctx.fill();
  const h=s.slide?72:159;
  stamp(boy,x,613-h/2-jump+Math.sin(t*18)*4,101,h,s.slide?-.43:Math.sin(t*14)*.045);
});
