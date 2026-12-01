import {camp,control,readSave,writeSave} from '../shared/camp.js';
import {cabinet,prizes,jawX,setTarget,lower,advance} from './logic.js';
const {ui,detail}=camp({id:'clockclaw',title:'发条抓娃娃',eyebrow:'CLOCKWORK CLAW',emblem:'✧',help:'用左右键或拖动玻璃窗移动抓爪。娃娃架在缓慢转动，提前一点下爪；抓中悬赏款可得双倍分。',restart},['得分','最高']);
const glass=document.createElement('div');glass.className='claw-glass';glass.tabIndex=0;glass.ariaLabel='移动抓爪，按空格下爪';ui.surface.append(glass);
glass.innerHTML='<div class="claw-track"></div><div class="prize-rack"></div><div class="claw-chute">取物口</div><div class="claw-wire"></div><div class="claw-carriage"></div><div class="claw-head"><i class="claw-jaw jaw-left"></i><i class="claw-jaw jaw-right"></i><b class="claw-housing"></b></div>';
const wire=glass.querySelector('.claw-wire'),head=glass.querySelector('.claw-head'),carriage=glass.querySelector('.claw-carriage');
let aspect=1;new ResizeObserver(([entry])=>{const {width,height}=entry.contentRect;if(height)aspect=width/height;}).observe(glass);
const dolls=Array.from({length:5},()=>{const img=document.createElement('img');img.className='plush';img.draggable=false;glass.append(img);return img;});
let state= cabinet(),best=Number(readSave('clockclaw:best',0))||0,last=0,drag=null;
const heldKeys=new Map();
function fire(){
  if(ui.blocked||!lower(state))return;
  ui.sound('drop');ui.status('下爪中…');info();render();
}
function directionButton(label,side){
  const b=control(ui,label,()=>{});
  b.onpointerdown=e=>{if(e.button!==0||ui.blocked)return;e.preventDefault();b.setPointerCapture(e.pointerId);heldKeys.set(e.pointerId,side);setTarget(state,state.targetX+side*3);};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>heldKeys.delete(e.pointerId);
  b.onclick=e=>{if(!ui.blocked&&e.detail===0)setTarget(state,state.targetX+side*6);};
}
directionButton('向左',-1);const shoot=control(ui,'下爪',fire);directionButton('向右',1);
function aim(e){const rect=glass.getBoundingClientRect();setTarget(state,(e.clientX-rect.left)*100/rect.width);}
glass.onpointerdown=e=>{if(!ui.blocked&&e.isPrimary&&e.button===0){drag=e.pointerId;glass.setPointerCapture(drag);aim(e);}};
glass.onpointermove=e=>{if(drag===e.pointerId)aim(e);};
glass.onpointerup=glass.onpointercancel=glass.onlostpointercapture=()=>{drag=null;};
document.addEventListener('keydown',e=>{
  if(ui.blocked||e.altKey||e.ctrlKey||e.metaKey)return;
  if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();heldKeys.set(e.code,e.code==='ArrowLeft'?-1:1);}
  if(e.code==='Space'&&!(e.target.tagName==='BUTTON'&&e.target.getClientRects().length)){e.preventDefault();if(!e.repeat)fire();}
});
document.addEventListener('keyup',e=>heldKeys.delete(e.code));ui.onPause(()=>{heldKeys.clear();drag=null;});
function render(){
  const x=jawX(state),y=state.y;
  const shoulder=y-8,cableX=(x-state.x)*aspect,cableY=shoulder-10;
  carriage.style.left=wire.style.left=state.x+'%';
  wire.style.height=Math.hypot(cableX,cableY)+'%';
  wire.style.transform='translateX(-50%) rotate('+(-Math.atan2(cableX,cableY))+'rad)';
  head.style.left=x+'%';head.style.top=shoulder+'%';
  head.classList.toggle('closed',['grip','lift','carry'].includes(state.phase));
  dolls.forEach((el,i)=>{
    const toy=state.toys[i],p=prizes[toy.kind],carried=state.held===toy;
    if(el.alt!==p.name){el.src='../../assets/claw-'+p.image+'.webp';el.alt=p.name;}
    el.style.left=(carried?x:toy.x)+'%';
    el.style.top=(carried?y+6+(state.phase==='drop'?Math.pow(state.drop/.48,2)*53:0):75+Math.sin(state.t*2+toy.offset)*.6)+'%';
    el.classList.toggle('carried',carried);
  });
  shoot.disabled=state.phase!=='aim';
}
function info(){ui.score(state.points,best);detail.textContent='剩余代币 '+state.coins+' / 5　·　双倍悬赏：'+prizes[state.featured].name;}
function restart(){state=cabinet();heldKeys.clear();drag=null;ui.hide();ui.status('对准娃娃，按「下爪」');render();info();}
function tick(t){
  const dt=Math.min(.05,(t-last)/1000);last=t;
  if(!ui.blocked){
    const direction=Math.sign([...heldKeys.values()].reduce((a,b)=>a+b,0));if(direction)setTarget(state,state.targetX+direction*50*dt);
    const before=state.phase,event=advance(state,dt);
    if(event){
      const message={grab:'抓住了！正送往取物口',miss:'差了一点，提前瞄准下一只',score:'娃娃到手 ＋100',bonus:'抓中悬赏款 ＋200'};
      ui.sound({grab:'match',miss:'miss',score:'score',bonus:'clear'}[event]);ui.status(message[event]);
      if(state.points>best){best=state.points;writeSave('clockclaw:best',best);}
    }
    if(event||before!==state.phase)info();render();
    if(state.phase==='over')ui.show('over','本轮取物结束','抓到 '+state.caught+' 只绒偶，获得 '+state.points+' 分。','再投五枚',restart);
  }
  requestAnimationFrame(tick);
}
restart();requestAnimationFrame(tick);
