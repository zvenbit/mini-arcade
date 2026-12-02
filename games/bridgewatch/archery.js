// The canvas uses the same 0–100 board coordinates as the tower sites and enemies.
import {laneY,railHeight,railLength} from './logic.js';

function arrow(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#52331f';
  ctx.lineWidth = .74;
  ctx.beginPath();
  ctx.moveTo(-5.8,0); ctx.lineTo(-.8,0); ctx.stroke();
  ctx.strokeStyle = '#efb86d'; ctx.lineWidth = .31; ctx.stroke();
  // Split feather and the two differently lit facets of the iron point.
  ctx.beginPath();
  ctx.moveTo(-5.7,0); ctx.lineTo(-6.4,-.72); ctx.lineTo(-5.3,-.81);
  ctx.lineTo(-4.3,0); ctx.lineTo(-5.35,.74); ctx.lineTo(-6.4,.7);
  ctx.closePath(); ctx.fillStyle='#ad4834'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-6.4,-.72); ctx.lineTo(-5.3,-.81); ctx.lineTo(-4.3,0);
  ctx.fillStyle='#ffe1aa'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(.13,0); ctx.lineTo(-1.55,-.78); ctx.lineTo(-1.18,0);
  ctx.lineTo(-1.55,.78); ctx.closePath(); ctx.fillStyle='#5a6c70'; ctx.fill();
  ctx.strokeStyle='#3d4442'; ctx.lineWidth=.15; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(.13,0); ctx.lineTo(-1.55,-.78); ctx.lineTo(-1.18,0);
  ctx.fillStyle='#f4f0d8'; ctx.fill();
  ctx.restore();
}

function airborne(ctx, bolt) {
  const t = bolt.elapsed / bolt.duration;
  const dx = bolt.endX - bolt.fromX, dy = bolt.endY - bolt.fromY;
  const x = bolt.fromX + dx*t, groundY = bolt.fromY + dy*t;
  const height = 1.65 * 4*t*(1-t);
  const angle = Math.atan2(dy - 6.6*(1-2*t),dx);
  // A moving shadow separates the shaft from the wood and river beneath it.
  ctx.save(); ctx.translate(x,groundY + .55); ctx.rotate(Math.atan2(dy,dx));
  ctx.beginPath(); ctx.ellipse(-2.7,0,2.7,.33,0,0,2*Math.PI);
  ctx.fillStyle='#29291755'; ctx.fill(); ctx.restore();
  arrow(ctx,x,groundY-height,angle);
}

function impact(ctx,event,state) {
  const t = event.age/.19, victim = state.enemies.find(e=>e.id===event.id);
  const x = victim?.x ?? event.x, y = laneY(event.id);
  ctx.save();
  ctx.translate(x,y); ctx.rotate(event.angle);
  ctx.globalAlpha = 1-t;
  ctx.lineWidth = .28; ctx.lineCap = 'round';
  for (let i=0; i<5; i++) {
    const angle = 1.1 + i*.99, radius=.55+t*3.1;
    ctx.strokeStyle = i%2 ? '#ffdf9e' : '#f9f5d2';
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle)*radius,Math.sin(angle)*radius);
    ctx.lineTo(Math.cos(angle)*(radius+.75),Math.sin(angle)*(radius+.75));
    ctx.stroke();
  }
  ctx.restore();
  if (victim && t<.65) arrow(ctx,x+.35*Math.cos(event.angle),y,event.angle);
}

export function drawVolley(ctx,state,effects) {
  ctx.setTransform(ctx.canvas.width/100,0,0,ctx.canvas.height/100,0,0);
  ctx.clearRect(0,0,100,100);
  state.towers.forEach((tower,site)=>{
    if (tower?.kind!=='bolt' || tower.cooldown>.22) return;
    const point=state.map.sites[site], load=1-tower.cooldown/.22;
    const offset=railLength - (1-load)*2;
    ctx.globalAlpha=load;
    arrow(ctx,point.x+offset*Math.cos(tower.angle),point.y-railHeight+offset*Math.sin(tower.angle),tower.angle);
    ctx.globalAlpha=1;
  });
  for (const bolt of state.bolts) airborne(ctx,bolt);
  for (const effect of effects) {
    if (effect.type==='hit') {impact(ctx,effect,state);continue;}
    const point=state.map.sites[effect.site];
    ctx.save(); ctx.globalAlpha=1-effect.age/.14;
    ctx.strokeStyle='#8ff9ff'; ctx.lineWidth=.8;
    ctx.shadowColor='#07ddff'; ctx.shadowBlur=8;
    ctx.beginPath(); ctx.moveTo(point.x,point.y); ctx.lineTo(effect.x,laneY(effect.id));
    ctx.stroke(); ctx.restore();
  }
}
