// The rod tip, line and float share one coordinate system through every phase.
export function fishingScene(canvas){
  canvas.width=canvas.height=640;
  const ctx=canvas.getContext('2d');
  const fishArt=['crucian','trout','koi'].map(name=>{
    const img=new Image();img.src='../../assets/creek-'+name+'.webp';return img;
  });
  const lerp=(a,b,t)=>a+(b-a)*t;
  const ease=t=>t*t*(3-2*t);
  function ripple(x,y,t){
    if(t<=0||t>=1)return;
    ctx.strokeStyle='rgba(230,255,246,'+(.8*(1-t))+')';
    ctx.lineWidth=2-t;ctx.beginPath();ctx.ellipse(x,y,5+t*38,2+t*10,0,0,Math.PI*2);ctx.stroke();
  }
  function splash(x,y,t){
    if(t<0||t>1)return;
    ripple(x,y,t);
    ctx.fillStyle='rgba(220,255,248,'+(1-t)+')';
    for(let i=0;i<8;i++){
      const dx=(i-3.5)*7*t,dy=-Math.sin(t*Math.PI)*(12+i%3*5);
      ctx.beginPath();ctx.ellipse(x+dx,y+dy,1.8,3,.1*i,0,Math.PI*2);ctx.fill();
    }
  }
  function stroke(ax,ay,cx,cy,bx,by,color,width){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(ax,ay);ctx.quadraticCurveTo(cx,cy,bx,by);ctx.stroke();
  }
  return function draw(phase,t,state,holding,species){
    ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,320,320);ctx.lineCap='round';
    const haul=Math.min(1,Math.max(0,state?.distance||0)),tension=state?.tension||0;
    const cast=Math.min(t/.65,1),land=Math.min(t/.86,1);
    let bend=0,angle=-.9,fx=208,fy=192+1.5*Math.sin(t*4),tilt=0,fishSize=0;
    if(phase==='cast'){
      const swing=Math.min(cast/.32,1);
      angle=cast<.32?-.9-.92*Math.sin(swing*Math.PI/2):lerp(-1.82,-.66,ease((cast-.32)/.68));
      bend=12*Math.sin(Math.PI*cast*2);
    }else if(phase==='wait'){angle=lerp(-.66,-.9,ease(Math.min(1,t/.28)));}
    else if(phase==='bite'){fy+=5+3*Math.sin(t*18);tilt=.27*Math.sin(t*16);}
    else if(phase==='fight'){
      angle=-.89-.28*tension-.25*Math.sin(Math.PI*Math.min(1,t/.34));
      const hook=ease(Math.min(1,t/.26));
      bend=(12+tension*29)*hook;
      fx=lerp(208,114,haul*hook)+Math.sin(t*6)*4*(1-haul);
      fy=lerp(192,224,haul*hook)+5*(1-hook);
      fishSize=23+17*haul;tilt=-.35+.22*Math.sin(7*t);
    }else if(phase==='land'){
      angle=lerp(-1.1,-1.55,ease(land));bend=lerp(31,4,land);
      fx=lerp(114,53,ease(land));fy=lerp(224,244,land)-92*Math.sin(Math.PI*land);
      fishSize=lerp(40,55,land);tilt=-.5+land*.8;
    }else if(phase==='retreat'){
      const u=Math.min(1,t/.52);fx=lerp(state?lerp(208,114,haul):208,102,u);fy=lerp(state?lerp(192,224,haul):192,156,u)-60*Math.sin(u*Math.PI);
    }
    const ox=17,oy=269,reach=139;
    const tx=ox+Math.cos(angle)*reach+bend,ty=oy+Math.sin(angle)*reach+bend*.62;
    const cx=ox+Math.cos(angle-.14)*reach*.65,cy=oy+Math.sin(angle-.14)*reach*.65;
    if(phase==='ready'||phase==='end'){fx=tx+3;fy=ty+25;}
    if(phase==='cast'){
      const flight=ease(Math.max(0,(cast-.2)/.8));
      fx=lerp(tx,208,flight);fy=lerp(ty+25,192,flight)-84*Math.sin(Math.PI*flight);
    }
    const slack=(phase==='fight'?3+12*(1-tension):phase==='cast'?14:11);
    stroke(tx,ty,(tx+fx)/2,(ty+fy)/2+slack,fx,fy,'rgba(248,251,213,.94)',.85);
    stroke(ox,oy,cx,cy,tx,ty,'#513a25',3.8);
    stroke(ox,oy-1,cx,cy-1,tx,ty,'#edbb70',1.8);
    stroke(ox-8,oy+9,ox,oy,lerp(ox,cx,.21),lerp(oy,cy,.21),'#754428',6);
    ctx.fillStyle='#cca263';ctx.beginPath();ctx.arc(ox+8,oy-3,5,0,Math.PI*2);ctx.fill();
    if(phase==='wait'||phase==='bite'||phase==='fight')ripple(fx,fy+2,(t*1.12)%1);
    if(phase==='wait'||phase==='bite'||phase==='land')splash(phase==='land'?114:208,phase==='land'?224:192,t/.5);
    const img=fishArt[species];if(fishSize&&img?.naturalWidth){
      ctx.save();ctx.translate(fx,fy);ctx.rotate(tilt);ctx.globalAlpha=phase==='land'?1:.82;
      ctx.drawImage(img,-fishSize*.79,-fishSize*.12,fishSize,fishSize);ctx.restore();
    }
    ctx.save();ctx.translate(fx,fy);ctx.rotate(phase==='fight'&&holding?-.36:tilt*.6);
    ctx.fillStyle='#f4ddab';ctx.fillRect(-.8,-10,1.6,8);
    ctx.beginPath();ctx.ellipse(0,0,3.8,5.4,0,0,Math.PI*2);ctx.fillStyle='#fff4d9';ctx.fill();
    ctx.save();ctx.clip();ctx.fillStyle='#d24c2c';ctx.fillRect(-5,-6,10,6);ctx.restore();ctx.restore();
  };
}
