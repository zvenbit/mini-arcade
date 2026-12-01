import {camp,control,readSave,writeSave} from '../shared/camp.js';
import {makeCanvas} from '../shared/club-canvas.js';
import {machine,release,advance,posts,rails,bat,radius} from './logic.js';
const {ui,detail}=camp({id:'aurorapin',title:'极光弹球台',eyebrow:'AURORA PINBALL',emblem:'✷',help:'向下键调弹簧，空格发球，左右方向键拨挡板；触屏按台面左右两边。碰亮三个不同撞柱可触发八秒双倍分。',restart},['得分','最高']);
const [canvas,ctx]=makeCanvas(ui,700,700,'极光弹球台，左右半边分别控制挡板');canvas.tabIndex=0;
const bumper=new Image();bumper.src='../../assets/festival-bumper.webp';bumper.onload=draw;
let state=machine(),best=Number(readSave('aurorapin:best',0))||0,last=0,acc=0,previousHud='';
const inputs=new Map();
function press(id,side){if(!ui.blocked){inputs.set(id,side);ui.sound('flip');}}
function fire(){if(!ui.blocked&&release(state)){hud();ui.sound('start');ui.status('接住银球，点亮三色撞柱');}}
const stageLaunch=document.createElement('button');
stageLaunch.type='button';stageLaunch.className='stage-launch';stageLaunch.textContent='发球';
stageLaunch.onclick=()=>{fire();canvas.focus({preventScroll:true});};ui.surface.append(stageLaunch);
const powerNames=['轻','中','强'];
const power=control(ui,'弹簧：中',changePower);
function changePower(){
  if(ui.blocked||state.mode!=='ready')return;
  state.power=(state.power+1)%3;ui.sound('tap');hud();
}
function inputButton(text,side){
  const b=control(ui,text,()=>{});b.className='pin-key';b.onpointerdown=e=>{if(e.button===0){e.preventDefault();b.setPointerCapture(e.pointerId);press(e.pointerId,side);}};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>inputs.delete(e.pointerId);
  b.onkeydown=e=>{if(['Enter','Space'].includes(e.code)){e.preventDefault();if(!e.repeat)press(e.code,side);}};b.onkeyup=e=>inputs.delete(e.code);
}
inputButton('◀ 左挡板',0);const launcher=control(ui,'发球',fire);inputButton('右挡板 ▶',1);
canvas.onpointerdown=e=>{if(e.button!==0)return;const rect=canvas.getBoundingClientRect();canvas.setPointerCapture(e.pointerId);press(e.pointerId,e.clientX<rect.left+rect.width/2?0:1);};
canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>inputs.delete(e.pointerId);
document.addEventListener('keydown',e=>{
  if(ui.blocked||e.defaultPrevented||e.metaKey||e.ctrlKey)return;
  if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){e.preventDefault();if(!e.repeat)press(e.code,['ArrowRight','KeyD'].includes(e.code)?1:0);}
  if(e.code==='ArrowDown'){e.preventDefault();if(!e.repeat)changePower();}
  if(e.code==='Space'&&!(e.target.tagName==='BUTTON'&&e.target.getClientRects().length)){e.preventDefault();if(!e.repeat)fire();}
});document.addEventListener('keyup',e=>inputs.delete(e.code));ui.onPause(()=>inputs.clear());
function line(coords,color,thickness){
  ctx.beginPath();ctx.moveTo(coords[0],coords[1]);ctx.lineTo(coords[2],coords[3]);ctx.strokeStyle=color;ctx.lineWidth=thickness;ctx.lineCap='round';ctx.stroke();
}
function orb(x,y,r,colors){
  const g=ctx.createRadialGradient(x-r*.37,y-r*.46,r*.04,x,y,r);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function draw(){
  ctx.setTransform(7,0,0,7,0,0);ctx.clearRect(0,0,100,100);
  const outline=[[4,18,4,95],[96,18,96,95],[16,5,84,5],...rails];
  outline.forEach(l=>{line(l,'#314465',2.6);line(l,'#a3e3df',.65);});
  posts.forEach((p,i)=>{
    const ring=['#4decd1','#bd74ff','#ffba51'][i];
    ctx.save();ctx.shadowColor=ring;ctx.shadowBlur=(state.flash[i]?20:7);orb(p.x,p.y,p.r+1,['#fffbc7',ring,'#293648']);ctx.shadowBlur=0;
    if(bumper.complete&&bumper.naturalWidth){ctx.filter='hue-rotate('+[115,0,165][i]+'deg)';ctx.drawImage(bumper,p.x-p.r,p.y-p.r,p.r*2,p.r*2);}
    ctx.restore();
    orb(p.x,p.y+p.r+2.8,1.15,(state.lit&(1<<i))||state.bonus?['white',ring,ring]:['#799295','#334156','#191e31']);
  });
  state.lifts.forEach((v,i)=>{const l=bat(i===0,v);line(l,'#6d4728',4.7);line(l,'#e6a64e',3.8);line([l[0],l[1]-.65,l[2],l[3]-.65],'#fff0a3',1);orb(l[0],l[1],1.55,['#fff9cc','#ba844c','#795836']);});
  orb(state.x,state.y,radius,['#fff','#eefaff','#889eaf','#343f51']);
}
function hud(){
  const lamps=[0,1,2].map(i=>state.lit&(1<<i)?'●':'○').join(' '),txt='余球 '+state.balls+' / 3 · '+(state.bonus?'双倍 '+Math.ceil(state.bonus)+' 秒':'撞柱 '+lamps);
  if(txt!==previousHud){detail.textContent=txt;previousHud=txt;}
  stageLaunch.hidden=state.mode!=='ready';
  launcher.disabled=power.disabled=state.mode!=='ready';power.textContent='弹簧：'+powerNames[state.power];
}
function restart(){state=machine();acc=0;inputs.clear();previousHud='';ui.hide();ui.score(0,best);ui.status('准备就绪，发射第一颗球');hud();draw();}
function tick(t){
  const dt=Math.min(.06,(t-last)/1000);last=t;
  if(!ui.blocked){
    acc+=dt;const sides=[...inputs.values()],held=[sides.includes(0),sides.includes(1)];
    while(acc>=1/180){acc-=1/180;const e=advance(state,held,1/180);
      if(e==='drain'){
        if(state.mode==='over'){ui.show('over','银球归槽','三颗球共得 '+state.points+' 分','再来一局',restart);break;}
        ui.sound('miss');ui.status('银球掉落，按发球继续');
      }else if(e){ui.sound(e);if(state.points>best){best=state.points;writeSave('aurorapin:best',best);}ui.score(state.points,best);}
    }
    draw();hud();
  }
  requestAnimationFrame(tick);
}
restart();requestAnimationFrame(tick);
