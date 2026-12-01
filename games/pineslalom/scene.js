import {skierY} from './logic.js';

// The camera looks downhill. At the skier's feet the projected and playable coordinates coincide.
function depth(y){return Math.max(0,(y+32)/(skierY+32));}
function project(x,y){
  const d=depth(y),scale=.16+.84*d;
  return {x:50+(x-50)*scale,y:33+(skierY-33)*d**1.62,scale};
}
export function alpineSlope(canvas){
  const ctx=canvas.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const skiers=['straight','left','right'].map(pose=>{
    const img=new Image();img.src='../../assets/ridge-skier-'+pose+'.webp';return img;
  });
  function flag(wx,wy,side,passed,clock){
    const {x,y,scale}=project(wx,wy);
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    ctx.fillStyle='#4855864d';ctx.beginPath();ctx.moveTo(-.4,0);ctx.lineTo(-7,2);ctx.lineTo(-3,2.2);ctx.lineTo(.4,0);ctx.fill();
    ctx.lineCap='round';ctx.strokeStyle='#594234';ctx.lineWidth=.83;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-13);ctx.stroke();
    ctx.strokeStyle='#f3c889';ctx.lineWidth=.19;ctx.stroke();
    const wave=reduced.matches?0:Math.sin(clock*5+wx)*.7;
    const fabric=ctx.createLinearGradient(0,0,side*6.5,0);
    const colors=passed===false?['#7e8499','#a8b0c3','#727789']:side<0?['#96352a','#f0563e','#c82f29']:['#175297','#398ce5','#1850a8'];
    fabric.addColorStop(0,colors[0]);fabric.addColorStop(.43,colors[1]);fabric.addColorStop(1,colors[2]);
    ctx.fillStyle=fabric;ctx.beginPath();ctx.moveTo(0,-12.7);
    ctx.bezierCurveTo(side*2,-13.6,side*4,-11.9+wave,side*6.8,-12.3+wave);
    ctx.lineTo(side*6.2,-7.8+wave);ctx.bezierCurveTo(side*4,-7.5+wave,side*2,-9.4,0,-8.2);ctx.closePath();ctx.fill();ctx.restore();
  }
  function gate(g,clock){
    const a=project(g.x-g.half,g.y),b=project(g.x+g.half,g.y);
    ctx.save();ctx.lineWidth=.38*a.scale;ctx.strokeStyle='#4770a16b';ctx.setLineDash([1.1*a.scale,1.4*a.scale]);
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.restore();
    flag(g.x-g.half,g.y,-1,g.passed,clock);flag(g.x+g.half,g.y,1,g.passed,clock);
  }
  return function draw(state,trail,lean,result){
    ctx.setTransform(7,0,0,7,0,0);ctx.clearRect(0,0,100,100);
    const clock=state.distance/35;
    if(!reduced.matches){
      // Small snow glints move with the track to make forward speed visible.
      for(let i=0;i<18;i++){
        const y=((i*11.2+state.distance)%133)-29;
        const p=project(5+(i*37)%91,y);
        ctx.fillStyle='#fff9edac';ctx.beginPath();ctx.ellipse(p.x,p.y,.72*p.scale,.19*p.scale,-.25,0,Math.PI*2);ctx.fill();
      }
    }
    for(const offset of [-1.65,1.65]){
      ctx.beginPath();ctx.moveTo(state.x+offset,skierY);
      for(let i=trail.length-1;i>=0;i--){
        const point=project(trail[i].x+offset,skierY+state.distance-trail[i].distance);
        ctx.lineTo(point.x,point.y);
      }
      ctx.lineWidth=.9;ctx.strokeStyle='#8398bc91';ctx.stroke();ctx.lineWidth=.25;ctx.strokeStyle='#f8f5ff';ctx.stroke();
    }
    for(let i=state.gates.length-1;i>=0;i--){const g=state.gates[i];if(g.y<=skierY)gate(g,clock);}
    ctx.fillStyle='#4a54894c';ctx.beginPath();ctx.ellipse(state.x-2.1,skierY+.7,6.4,1.9,-.19,0,Math.PI*2);ctx.fill();
    const sprite=skiers[lean<-.17?1:lean>.17?2:0];
    if(sprite.naturalWidth){
      ctx.save();ctx.translate(state.x,skierY+1.1);ctx.rotate(lean*.07);
      const h=29,w=h*sprite.naturalWidth/sprite.naturalHeight;
      ctx.drawImage(sprite,-w/2,-h,w,h);ctx.restore();
    }
    if(!reduced.matches&&Math.abs(lean)>.08){
      for(let i=0;i<16;i++){
        const life=(clock*2+i*.217)%1;
        const spread=Math.abs(lean)*(4+i%4)*life;
        ctx.fillStyle='rgba(255,251,246,'+(.87*(1-life))+')';
        ctx.beginPath();ctx.arc(state.x-Math.sign(lean)*(2.1+spread),skierY+life*4-3*Math.sin(life*Math.PI),.28+(i%3)*.16,0,Math.PI*2);ctx.fill();
      }
    }
    for(const g of state.gates)if(g.y>skierY)gate(g,clock);
    if(state.feedback>0){
      ctx.textAlign='center';ctx.font='bold 3.4px sans-serif';ctx.fillStyle=result==='gate'?'#17614a':'#933b31';
      ctx.fillText(result==='gate'?'+1':'漏门',state.x,skierY-29.5);
    }
  };
}
