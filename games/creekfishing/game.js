import {camp,readSave,writeSave} from '../shared/camp.js';
import {fishingScene} from './scene.js';
import {species,fight} from './logic.js';
const {ui,detail}=camp({id:'creekfishing',title:'溪流钓鱼',eyebrow:'CREEKSIDE ANGLING',emblem:'≈',help:'看到咬钩提示再提竿。按住收线，张力变高时松开。五竿结束后结算。',restart},['渔获分','最高']);
ui.surface.innerHTML='<canvas class="creek-action" aria-hidden="true"></canvas><div class="creek-sign"></div><div class="reel-meters"><label>收线进度<progress max="1"></progress></label><label>鱼线张力<progress max="1"></progress></label></div>';
const sign=ui.surface.querySelector('.creek-sign'),meters=ui.surface.querySelector('.reel-meters');
const [distance,tension]=meters.querySelectorAll('progress');
let phase,casts,score,catches,wait,fish,state,holding,last=0,best=readSave('creekfishing:best',0);
const action=document.createElement('button');action.type='button';action.textContent='抛竿';ui.controls.append(action);
const draw=fishingScene(ui.surface.querySelector('canvas'));
let age=0,outcome=null;
function scene(p,text){
  age=0;
  phase=p;ui.surface.dataset.phase=p;sign.textContent=text;meters.hidden=p!=='fight';
}
function tally(){ui.score(score,best);detail.textContent='已用 '+casts+' / 5 竿 · 上岸 '+catches+' 尾';}
function ready(message){
  state=null;scene('ready','点击抛竿');holding=false;action.textContent='抛竿';ui.status(message||'把浮漂抛向溪心');tally();
}
function restart(){casts=0;score=0;catches=0;ui.hide();ready();}
function settle(outcome){
  holding=false;
  let message={snap:'线断了，下次早点松手',escape:'鱼游走了',early:'提竿早了',miss:'错过了咬钩'}[outcome];
  if(outcome==='catch'){
    catches++;score+=fish.points;best=Math.max(score,best);writeSave('creekfishing:best',best);
    message=fish.name+' 上岸 · ＋'+fish.points+' 分';ui.sound('match');
  }else ui.sound('miss');
  tally();
  if(casts===5){scene('end',message);ui.show(catches?'win':'over','收竿回营',message+'。本局 '+catches+' 尾，共 '+score+' 分。','再钓五竿',restart);}
  else ready(message);
}
function finish(result){
  holding=false;outcome=result;
  scene(result==='catch'?'land':'retreat',result==='catch'?fish.name+' 出水！':result==='snap'?'鱼线断了':'提起鱼线');
  action.textContent='起竿中';ui.sound(result==='catch'?'pour':'slide');
}
function cast(){
  casts++;fish=species[Math.floor(Math.random()*species.length)];
  wait=1.25+Math.random()*1.9;ui.surface.style.setProperty('--fish',fish.color);
  scene('cast','抛竿');action.textContent='抛竿中';ui.status('浮漂飞向溪心');ui.sound('slide');tally();
}
function press(){
  if(ui.blocked)return;
  if(phase==='ready'){cast();return;}
  if(phase==='wait'){finish('early');return;}
  if(phase==='bite'){
    state={distance:.20,tension:.20,time:0};
    scene('fight','按住收线 · 松开减力');action.textContent='按住收线';
    ui.status('咬钩了！注意鱼线张力');ui.sound('connect');paint();
  }
  if(phase==='fight')holding=true;
}
function release(){holding=false;}
for(const zone of [ui.surface,action]){
  zone.onpointerdown=e=>{if(!e.isPrimary||e.button!==0||ui.blocked)return;zone.setPointerCapture(e.pointerId);press();};
  zone.onpointerup=release;zone.onpointercancel=release;zone.onlostpointercapture=release;
}
action.onclick=e=>{if(e.detail===0){press();release();}};
document.addEventListener('keydown',e=>{
  if(ui.blocked||e.code!=='Space'||(e.target.tagName==='BUTTON'&&e.target!==action))return;
  e.preventDefault();if(!e.repeat)press();
});
document.addEventListener('keyup',e=>{if(e.code==='Space'){release();if(e.target===action)e.preventDefault();}});
ui.onPause(release);
function paint(){
  distance.value=state.distance;tension.value=state.tension;
  meters.classList.toggle('danger',state.tension>.74);
  ui.surface.style.setProperty('--haul',state.distance);
  sign.textContent=state.tension>.74?'张力偏高 · 松手！':holding?'正在收线':'张力回落 · 可以收线';
}
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!ui.blocked){
    age+=dt;
    if(phase==='cast'&&age>=.65){
      scene('wait','等浮漂下沉…');action.textContent='提竿';ui.status('鱼还在试探，先等等');ui.sound('pour');
    }else if((phase==='land'&&age>=.86)||(phase==='retreat'&&age>=.52)){
      settle(outcome);
    }else if(phase==='wait'||phase==='bite'){
      wait-=dt;
      if(wait<=0){
        if(phase==='bite')finish('miss');
        else{wait=1.35;scene('bite','咬钩了！提竿');ui.status('现在按下提竿');ui.sound('glow2');}
      }
    }else if(phase==='fight'){
      const outcome=fight(state,fish,holding,dt);paint();
      if(outcome!=='fight')finish(outcome);
    }
  }
  draw(phase,age,state,holding,species.indexOf(fish));
  requestAnimationFrame(frame);
}
restart();requestAnimationFrame(frame);
