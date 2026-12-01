import {origin,basket,position} from './logic.js';

export function forestCourt(canvas){
  const ctx=canvas.getContext('2d');
  function art(name){const image=new Image();image.src='../../assets/ridge-'+name+'.webp';return image;}
  const nut=art('acorn'),hoop=art('basket');
  const poses={hold:art('squirrel-hold'),coil:art('squirrel-coil'),release:art('squirrel-throw')};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function rope(ax,ay,bx,by){
    ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);
    ctx.strokeStyle='#69411d';ctx.lineWidth=1.1;ctx.stroke();
    ctx.setLineDash([.48,.6]);ctx.strokeStyle='#e7b773';ctx.lineWidth=.67;ctx.stroke();ctx.setLineDash([]);
  }
  function drawNut(p,rotation){
    if(!nut.naturalWidth)return;
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(rotation);ctx.drawImage(nut,-2.7,-3.1,5.4,6.2);ctx.restore();
  }
  return function draw({phase,shot,angle,power,attempt,age,drag,clock}){
    ctx.setTransform(7,0,0,7,0,0);ctx.clearRect(0,0,100,100);
    ctx.translate(13,-12);ctx.scale(.84,.9);
    const target=basket(attempt);
    const shake=phase==='basket'&&!reduced.matches?Math.sin(age*17)*Math.exp(-age*4):0;
    const x=target.x+shake*1.3,top=target.y-2+shake*.7;
    const anchorY=17+(x-62)*.24;
    rope(x+2,anchorY,x-7.9,top+2.8);rope(x+2,anchorY,x+7.9,top+2.8);
    if(hoop.naturalWidth)ctx.drawImage(hoop,x-9.5,top,19,12);

    const releasing=phase==='flight'&&shot.time<.53;
    const pose=releasing?poses.release:drag?poses.coil:poses.hold;
    const bob=reduced.matches?0:Math.sin(clock*2.7)*.23;
    if(pose.naturalWidth){
      const width=releasing?36:34,height=width*pose.naturalHeight/pose.naturalWidth;
      ctx.drawImage(pose,-14,101-height+bob,width,height);
    }
    if(phase==='aim'){
      for(let i=1;i<=9;i++){
        const p=position(angle,power,i*.073);ctx.beginPath();ctx.arc(p.x,p.y,.6-i*.026,0,Math.PI*2);
        ctx.fillStyle='#fff2b1';ctx.fill();ctx.strokeStyle='#67441e';ctx.lineWidth=.19;ctx.stroke();
      }
      drawNut(drag?{x:13.4,y:86.5}:origin,-.17);return;
    }
    if(phase==='flight'){
      if(!reduced.matches){
        for(let i=7;i>=1;i--){
          const p=position(shot.angle,shot.power,Math.max(0,shot.time-i*.021));
          ctx.beginPath();ctx.arc(p.x,p.y,1.62-i*.16,0,Math.PI*2);
          ctx.fillStyle='rgba(255,217,118,'+(.62-i*.075)+')';ctx.fill();
        }
      }
      drawNut(position(shot.angle,shot.power,shot.time),shot.time*3.6);
    }else if(phase==='basket'){
      if(age<.21){
        ctx.save();ctx.beginPath();ctx.rect(x-8,top-9,16,12);ctx.clip();
        drawNut({x,y:top+1+age*24},age*3);ctx.restore();
      }
      if(!reduced.matches){
        ctx.fillStyle='rgba(255,240,153,'+Math.max(0,1-age*1.9)+')';
        for(let i=0;i<9;i++){
          const a=Math.PI*(1.08+i*.107),reach=3+age*21;
          ctx.beginPath();ctx.arc(x+Math.cos(a)*reach,top+Math.sin(a)*reach,Math.max(.12,.6-age),0,Math.PI*2);ctx.fill();
        }
      }
    }
  };
}
