import {camp,control,picker,readSave,writeSave} from '../shared/camp.js';
import {site,launch,step} from './logic.js';
const {ui,detail,settings}=camp({id:'moonlander',title:'月面着陆',eyebrow:'LUNAR DESCENT',emblem:'☾',help:'对准金色平台，接地前点按主引擎刹车。左右键横移，上键或空格推进；触屏可双指操作。',restart},['下降速度','剩余燃料']);
const saved=readSave('moonlander:flight',{})||{};
let level=Number.isInteger(saved.level)&&saved.level>=0&&saved.level<50?saved.level:0;
const records=saved.records&&typeof saved.records==='object'?saved.records:{};
let target,craft,last=0,displayTime=0;
const input=new Map();
const menu=picker(settings,'降落区',Array.from({length:50},(_,i)=>[i,'第 '+(i+1)+' 站']),level,v=>{level=Number(v);restart();});
ui.surface.innerHTML='<div class="flight-pad"><i></i><i></i></div><div class="flight-craft"><span></span><img src="../../assets/workshop-lander.webp" alt="登月舱"></div><div class="flight-telemetry"></div>';
const pad=ui.surface.querySelector('.flight-pad'),ship=ui.surface.querySelector('.flight-craft'),meter=ui.surface.querySelector('.flight-telemetry');
function press(id,key){if(ui.blocked)return;if(!input.has(id)&&key==='up')ui.sound('tap');input.set(id,key);}
for(const [key,label] of [['left','◀ 左推'],['up','▲ 主引擎'],['right','右推 ▶']]){
  const b=control(ui,label,()=>{});b.classList.add('thruster');b.dataset.direction=key;
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(e.pointerId,key);};
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>input.delete(e.pointerId);
}
const bindings={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',Space:'up'};
document.addEventListener('keydown',e=>{
  if(ui.blocked||e.target.tagName==='SELECT')return;
  const onButton=e.target.tagName==='BUTTON'&&e.target.getClientRects().length;
  if(onButton&&(e.code==='Space'||e.code==='Enter')){
    if(e.target.dataset.direction){e.preventDefault();press(e.code,e.target.dataset.direction);}
    return;
  }
  if(bindings[e.code]){e.preventDefault();press(e.code,bindings[e.code]);}
});
document.addEventListener('keyup',e=>input.delete(e.code));ui.onPause(()=>input.clear());
function persist(){writeSave('moonlander:flight',{level,records});}
function restart(){
  target=site(level);craft=launch(target);input.clear();menu.value=level;persist();
  pad.style.left=(target.pad-target.width/2)+'%';pad.style.width=target.width+'%';pad.style.top=target.ground+'%';
  detail.textContent='接地上限 · 下降 '+target.safeY.toFixed(1)+' / 横移 '+target.safeX.toFixed(1)+(records[level]!=null?' · 最佳余油 '+records[level]:'');
  ui.hide();draw(true);
  ui.show('ready','第 '+(level+1)+' 号降落区','金灯之间是着陆平台。观察下降速度，在接地前点按主引擎。','开始降落',()=>{input.clear();ui.hide();ui.status('对准平台，留意接地速度');});
}
function draw(hud){
  ship.style.left=craft.x+'%';ship.style.top=craft.y+'%';ship.style.setProperty('--tilt',Math.max(-12,Math.min(12,craft.vx*.8))+'deg');
  ship.classList.toggle('burn',craft.engine&&!craft.result);
  if(hud){
    ui.score(Math.max(0,craft.vy).toFixed(1),Math.ceil(craft.fuel));meter.textContent='高度 '+Math.max(0,target.ground-craft.y).toFixed(0)+'　横速 '+Math.abs(craft.vx).toFixed(1);
    meter.classList.toggle('fast',craft.vy>target.safeY&&target.ground-craft.y<15);
  }
}
function finish(){
  draw(true);
  if(craft.result==='landed'){
    records[level]=Math.max(records[level]||0,Math.floor(craft.fuel));persist();
    ui.show('win','平稳接地','第 '+(level+1)+' 站 · 剩余燃料 '+Math.floor(craft.fuel),level===49?'返回首站':'飞往下一站',()=>{level=(level+1)%50;restart();});
  }else{
    const reason={outside:'飞船离开了降落区。',miss:'起落架落在了平台外。',fast:'接地时速度过快，再早一点减速。'}[craft.result];
    ui.show('over','重新进场',reason,'重试本站',restart);
  }
}
function tick(t){
  const dt=Math.min(.04,(t-last)/1000);last=t;
  if(!ui.blocked&&!craft.result){
    const held=new Set(input.values());step(craft,target,{left:held.has('left'),right:held.has('right'),up:held.has('up')},dt);
    displayTime+=dt;draw(displayTime>=.09);if(displayTime>=.09)displayTime=0;
    if(craft.result)finish();
  }
  requestAnimationFrame(tick);
}
restart();requestAnimationFrame(tick);
