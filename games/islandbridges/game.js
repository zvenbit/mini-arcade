import {camp,picker,control,readSave,writeSave} from '../shared/camp.js';
import {levels} from './levels.js';
import {lanes,nextBridge,totals,connected,crosses} from './logic.js';
const {ui,detail,settings}=camp({id:'islandbridges',title:'海岛搭桥',eyebrow:'ISLAND CHARTS',emblem:'≈',help:'点两座岛或拖动连线，在单桥、双桥和拆除之间切换。',restart},['达标岛屿','岛屿数']);
const saved=readSave('islandbridges:chart',null);
let level=Number.isInteger(saved?.level)&&levels[saved.level]?saved.level:0;
let islands,edges,values,positions,buttons,undoStack,selected=-1,dragStart=-1;
const menu=picker(settings,'选择海图',levels.map((_,i)=>[i,'海图 '+String(i+1).padStart(2,'0')]),level,v=>{level=Number(v);restart();});
const canvas=document.createElement('canvas');canvas.width=canvas.height=600;canvas.className='bridge-layer';canvas.setAttribute('aria-hidden','true');
const ctx=canvas.getContext('2d');
const undo=control(ui,'撤销',()=>{if(ui.blocked||!undoStack.length)return;values=undoStack.pop();selected=-1;ui.sound('undo');render();save();});
function save(){writeSave('islandbridges:chart',{level,values});}
function path(x,y,u,v,color,width){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function draw(){
  ctx.clearRect(0,0,600,600);
  edges.forEach(({a,b,horizontal},i)=>{
    for(let j=0;j<values[i];j++){
      const offset=values[i]===2?(j?7:-7):0;
      const x=positions[a].x*6+(horizontal?0:offset),y=positions[a].y*6+(horizontal?offset:0);
      const u=positions[b].x*6+(horizontal?0:offset),v=positions[b].y*6+(horizontal?offset:0);
      path(x+1,y+3,u+1,v+3,'#307d79',12);path(x,y,u,v,'#8d6034',11);path(x,y,u,v,'#e8bd7d',7);
      const length=Math.hypot(u-x,v-y);
      for(let d=9;d<length;d+=9){const px=x+(u-x)*d/length,py=y+(v-y)*d/length;
        path(px-(horizontal?0:5),py-(horizontal?5:0),px+(horizontal?0:5),py+(horizontal?5:0),'#a07140',1.8);}
    }
  });
}
function render(message){
  const counts=totals(islands,edges,values);
  const complete=counts.filter((v,i)=>v===islands[i][2]).length;
  buttons.forEach((b,i)=>{
    b.classList.toggle('chosen',selected===i);b.classList.toggle('satisfied',counts[i]===islands[i][2]);
    b.setAttribute('aria-label','岛 '+(i+1)+'，目标 '+islands[i][2]+'，已有 '+counts[i]+' 座桥');
  });
  ui.score(complete,islands.length);undo.disabled=!undoStack.length;
  detail.textContent='海图 '+(level+1)+' / '+levels.length+' · 数字是岛需要的桥数。';
  draw();
  if(complete===islands.length&&connected(islands.length,edges,values)){
    ui.show('win','群岛通航了','海图 '+(level+1)+' 上的岛屿全部连通。',level===levels.length-1?'回到第一张':'下一张海图',()=>{level=(level+1)%levels.length;restart();});
  }else ui.status(message||(complete===islands.length?'桥数都对了，还要把群岛连成一片':selected<0?'选择起点岛屿':'再点同一行或同一列的邻岛'));
}
function join(a,b){
  selected=-1;
  const i=edges.findIndex(e=>(e.a===a&&e.b===b)||(e.a===b&&e.b===a));
  if(i<0){render('请选择同一直线上相邻的两座岛');return;}
  const next=nextBridge(islands,edges,values,i);
  if(next===values[i]){ui.sound('blocked');render('桥不能交叉，也不能超过岛上的数字');return;}
  undoStack.push([...values]);values[i]=next;ui.sound(next?'place':'undo');save();render();
}
function tap(i){if(ui.blocked)return;if(selected<0||selected===i){selected=selected===i?-1:i;render();}else join(selected,i);}
function start(restored){
  islands=levels[level];edges=lanes(islands);values=edges.map(()=>0);undoStack=[];selected=-1;dragStart=-1;menu.value=level;
  if(Array.isArray(restored)&&restored.length===edges.length&&restored.every(v=>Number.isInteger(v)&&v>=0&&v<=2)
    && totals(islands,edges,restored).every((n,i)=>n<=islands[i][2])
    && !edges.some((e,i)=>restored[i]&&edges.some((f,j)=>restored[j]&&crosses(islands,e,f))))values=[...restored];
  const xs=islands.map(p=>p[0]),ys=islands.map(p=>p[1]);
  const minX=Math.min(...xs),minY=Math.min(...ys),w=Math.max(...xs)-minX,h=Math.max(...ys)-minY;
  const spacing=76/Math.max(w,h);
  positions=islands.map(([x,y])=>({x:50+(x-minX-w/2)*spacing,y:50+(y-minY-h/2)*spacing}));
  ui.surface.replaceChildren(canvas);
  buttons=positions.map(({x,y},i)=>{
    const b=document.createElement('button');b.className='isle';b.dataset.island=i;b.textContent=islands[i][2];
    Object.assign(b.style,{left:x+'%',top:y+'%',width:Math.min(15,spacing*.62)+'%'});
    b.onclick=e=>{if(e.detail===0)tap(i);};ui.surface.append(b);return b;
  });
  ui.hide();render();save();
}
function restart(){start(null);}
ui.surface.onpointerdown=e=>{
  if(ui.blocked||!e.isPrimary||e.button!==0||e.target.dataset.island===undefined)return;
  dragStart=Number(e.target.dataset.island);ui.surface.setPointerCapture(e.pointerId);
};
ui.surface.onpointerup=e=>{
  if(dragStart<0||!e.isPrimary)return;
  const from=dragStart;dragStart=-1;
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.isle');
  if(!target||ui.blocked)return;
  const to=Number(target.dataset.island);if(to===from)tap(to);else join(from,to);
};
ui.surface.onpointercancel=()=>dragStart=-1;ui.onPause(()=>dragStart=-1);
start(saved?.values);
