import {camp, readSave, writeSave} from '../shared/camp.js';
import {element} from '../shared/market-ui.js';
import {makeCanvas, gradient} from '../shared/club-canvas.js';
import {drive, race, roadAt, score} from './logic.js';

const {ui,detail} = camp({
  id:'skydrift', title:'指尖漂移', eyebrow:'SKYLINE DRIFT', restart,
  help:'看到弯道提示就按住画面或空格，赛车会朝弯内漂移。出弯松手，直道会自动回正。连续贴近中线过弯有加分。'
},['得分','最高分']);
const [canvas,ctx] = makeCanvas(ui,900,900,'云端赛道，按住漂移，松开回正');
const cue = element(ui.surface,'div','drift-cue');
const start = element(ui.surface,'button','race-start','开始漂移');
const car = new Image();
car.src = '../../assets/playday-car.webp';
const bestKey = 'skydrift:best';
let best = Number(readSave(bestKey,0)) || 0;
let state, running, pointer, keyboard, clock, trail, sparkle, previousCue;
const held = () => pointer!==null || keyboard;

function restart() {
  state = race(Math.floor(Math.random()*4294967296));
  trail = [];
  sparkle = 0;
  pointer = null;
  keyboard = false;
  running = false;
  previousCue = '';
  start.hidden = false;
  ui.hide();
  ui.status('弯道按住，直道松开');
  updateHud();
  draw();
}
function begin() {
  if (ui.blocked || running) return;
  start.hidden = true;
  canvas.tabIndex = 0;
  canvas.focus({preventScroll:true});
  running = true;
  ui.sound('start');
  updateHud();
}
start.onclick = begin;
canvas.onpointerdown = e=>{
  if (!running || ui.blocked || !e.isPrimary || e.button!==0) return;
  canvas.setPointerCapture(e.pointerId);
  pointer = e.pointerId;
  ui.sound('skid');
};
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e=>{
  if (e.pointerId===pointer) pointer=null;
};
document.addEventListener('keydown',e=>{
  if (e.code!=='Space' || ui.blocked || e.target.closest('button:not(.race-start)')) return;
  e.preventDefault();
  if (e.repeat) return;
  if (!running) begin();
  else { keyboard=true; ui.sound('skid'); }
});
document.addEventListener('keyup',e=>{if(e.code==='Space') keyboard=false;});
ui.onPause(()=>{keyboard=false;pointer=null;});

function updateHud() {
  const point = roadAt(state.road,state.distance);
  const value = score(state);
  const label = !running ? '入弯按住 · 出弯松开' : point.bend ? (state.turn>0?'按住  〉〉':'〈〈  按住') : '松开 · 直行';
  if (previousCue!==label) {
    cue.textContent=label;
    cue.classList.toggle('turning',point.bend);
    previousCue=label;
  }
  ui.score(value,Math.max(best,value));
  detail.textContent='已过 '+state.bends+' 弯 · 连续完美 '+state.streak+' 次';
}

// Project the road relative to the car. Distant sections taper into the cloud bank.
function project(worldX,distance) {
  const depth = distance-state.distance;
  const scale = 1/(1+depth/605);
  return {x:450+(worldX-state.x)*scale, y:660-depth*scale*1.28, scale};
}
function strip(a,b,lo,hi,paint,drop=0) {
  ctx.beginPath();
  ctx.moveTo(a.x+a.scale*lo,a.y+drop*a.scale);
  ctx.lineTo(b.x+b.scale*lo,b.y+drop*b.scale);
  ctx.lineTo(b.x+b.scale*hi,b.y+drop*b.scale);
  ctx.lineTo(a.x+a.scale*hi,a.y+drop*a.scale);
  ctx.closePath();
  ctx.fillStyle=paint;
  ctx.fill();
}
function drawRoad() {
  const lines=[];
  const start = Math.floor(state.distance/10)*10;
  for (let d=start-180;d<=start+1510;d+=10) {
    const {x,bend}=roadAt(state.road,d);
    lines.push({...project(x,d),d,bend});
  }
  const asphalt=gradient(ctx,0,80,0,900,['#768299','#445065','#2e374a']);
  for (let i=1;i<lines.length;i++) strip(lines[i-1],lines[i],-130,130,'#354055',24);
  for (let i=1;i<lines.length;i++) {
    const a=lines[i-1],b=lines[i];
    a.y+=1;
    const stripe=Math.floor(a.d/30)%2===0?'#ffefcf':'#eb5040';
    strip(a,b,-130,130,'#1c3144');
    strip(a,b,-125,125,stripe);
    strip(a,b,-108,108,asphalt);
    for (const edge of [-1,1]) strip(a,b,edge*101,edge*104,a.bend?'#ffe277':'#f3eee1');
    if (Math.floor(a.d/50)%2===0) strip(a,b,-3,3,'#fff6d6b3');
    if (a.bend && a.d%90===0) {
      ctx.save();
      ctx.translate(a.x,a.y);ctx.scale(a.scale,a.scale);
      ctx.rotate(Math.atan2(b.x-a.x,a.y-b.y));
      ctx.beginPath();ctx.moveTo(-27,9);ctx.lineTo(0,-8);ctx.lineTo(27,9);
      ctx.strokeStyle='#ffdd66';ctx.lineWidth=7;ctx.stroke();ctx.restore();
    }
  }
}
function draw() {
  ctx.clearRect(0,0,900,900);
  drawRoad();
  for (const dot of trail) {
    const p = project(dot.x,dot.d);
    ctx.fillStyle='rgba(12,20,30,.26)';
    ctx.fillRect(p.x-30,p.y,7,15);
    ctx.fillRect(p.x+23,p.y,7,15);
    const age = state.distance-dot.d;
    if (age<78) {
      ctx.fillStyle='rgba(255,253,233,'+(.45-age/180)+')';
      ctx.beginPath();ctx.arc(p.x+dot.side*32,p.y,6+age*.27,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.save();
  ctx.translate(450,660);
  ctx.rotate(Math.atan2(state.vx,state.speed*1.28)+(held()?state.turn*.15:0));
  ctx.shadowColor='#162036ac';ctx.shadowBlur=14;ctx.shadowOffsetY=10;
  if (car.naturalWidth) ctx.drawImage(car,-46,-77,92,154);
  ctx.restore();
  if (sparkle>0) {
    ctx.textAlign='center';ctx.font='bold 32px system-ui';ctx.fillStyle='#fff4a9';
    ctx.shadowColor='#222';ctx.shadowBlur=6;
    ctx.fillText('完美过弯  +'+10*Math.min(8,state.streak),450,525+sparkle*42);
    ctx.shadowBlur=0;
  }
}
function frame(time) {
  let dt = Math.min(.07,(time-(clock??time))/1000);
  clock=time;
  if (running && !ui.blocked) {
    sparkle=Math.max(0,sparkle-dt);
    while (dt>0 && !state.lost) {
      const step = Math.min(dt,1/120);
      const result=drive(state,held(),step);
      dt-=step;
      if (result==='corner') {
        if (state.streak) sparkle=.65;
        ui.sound(state.streak?'comboBell':'score');
      }
    }
    if (held() && (!trail.length || state.distance-trail.at(-1).d>5)) {
      trail.push({x:state.x,d:state.distance,side:trail.length%2?1:-1});
    }
    trail=trail.filter(dot=>state.distance-dot.d<150);
    draw();
    updateHud();
    if (state.lost) {
      running=false;
      best=Math.max(best,score(state));
      writeSave(bestKey,best);
      ui.show('over','冲出赛道了','通过 '+state.bends+' 个弯，拿到 '+score(state)+' 分。','再跑一圈',()=>{restart();begin();});
    }
  }
  requestAnimationFrame(frame);
}
car.onload=draw;
restart();
requestAnimationFrame(frame);
