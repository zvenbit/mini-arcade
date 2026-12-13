import {readBest,writeSave} from './ui.js?v=twenty-1';
import {makeCanvas} from './club-canvas.js';

export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function record(ui,key) {
  let best=readBest(key);
  return value=>{
    if(value>best){best=value;writeSave(key+':best',best);}
    ui.score(value,best);
  };
}
export function sprites(prefix,count) {
  return Array.from({length:count},(_,i)=>{
    const img=new Image();
    img.src='../../assets/'+prefix+i+'.webp';
    return img;
  });
}
export function stage(ui,name) {
  const [canvas,ctx]=makeCanvas(ui,720,720,name);
  const point=e=>{
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*720/r.width,y:(e.clientY-r.top)*720/r.height};
  };
  function stamp(img,x,y,w,h=w,angle=0){
    if(!img.complete||!img.naturalWidth)return;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore();
  }
  function label(text,x,y,size=26,color='#fffbd3'){
    ctx.save();ctx.font='bold '+size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineJoin='round';ctx.strokeStyle='#182136bd';ctx.lineWidth=size*.19;ctx.strokeText(text,x,y);
    ctx.fillStyle=color;ctx.fillText(text,x,y);ctx.restore();
  }
  function loop(update,draw){
    let last=performance.now(),pending=0;
    function frame(now){
      if(!ui.blocked){
        pending+=clamp((now-last)/1000,0,.06);
        while(pending>=1/120&&!ui.blocked){update(1/120);pending-=1/120;}
        ctx.clearRect(0,0,720,720);
        draw(now/1000);
      }
      last=now;requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  return {canvas,ctx,stamp,point,label,loop};
}

export function keys(ui,handlers,release={}) {
  for(const [event,actions] of [['keydown',handlers],['keyup',release]]){
    document.addEventListener(event,e=>{
      if(ui.blocked||e.ctrlKey||e.altKey||e.metaKey||!actions[e.code]||e.target.matches('select,input'))return;
      if(e.code==='Space'&&e.target.matches('button:focus-visible'))return;
      e.preventDefault();actions[e.code](e);
    });
  }
}
