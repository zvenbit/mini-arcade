import {camp,picker,control,readSave,writeSave} from '../shared/camp.js';
import {charts} from './charts.js';
import {edgeId,hint,usedEdges} from './logic.js';
const {ui,settings,detail}=camp({id:'startrail',title:'星座一笔画',eyebrow:'NIGHT ATLAS',emblem:'✦',help:'点星或拖动描线，每条虚线经过一次。走错可以撤销。',restart},['点亮','总线段']);
const saved=readSave('startrail:path',null);
let level=Number.isInteger(saved?.level)&&charts[saved.level]?saved.level:0;
let path=[],nodes=[],drag=null;
const menu=picker(settings,'星图',charts.map((c,i)=>[i,(i+1)+' · '+c.name]),level,v=>{level=Number(v);restart();});
const canvas=document.createElement('canvas');canvas.width=canvas.height=600;canvas.setAttribute('aria-hidden','true');canvas.className='star-lines';
const ctx=canvas.getContext('2d');
const undo=control(ui,'退回一星',()=>{if(!ui.blocked&&path.length){path.pop();ui.sound('undo');render();save();}});
control(ui,'指引星光',()=>{
  if(ui.blocked)return;
  const next=hint(charts[level],path);render(next<0?'这条路径已经走不通，试试退回一星':'跟随金色光圈');
  if(next>=0){nodes[next].classList.add('hint');ui.sound('hint');}
});
function save(){writeSave('startrail:path',{level,path});}
function render(message){
  const chart=charts[level],used=new Set(usedEdges(chart,path));ctx.clearRect(0,0,600,600);
  chart.edges.forEach(([a,b],i)=>{
    const on=used.has(i);ctx.strokeStyle=on?'#ffdc83':'#a0bad9';ctx.lineWidth=on?4:2;
    ctx.shadowColor='#ffc86c';ctx.shadowBlur=on?9:0;ctx.setLineDash(on?[]:[5,7]);ctx.beginPath();
    ctx.moveTo(chart.points[a][0]*6,chart.points[a][1]*6);ctx.lineTo(chart.points[b][0]*6,chart.points[b][1]*6);ctx.stroke();
  });
  nodes.forEach((node,i)=>{node.className='sky-star';node.classList.toggle('visited',path.includes(i));node.classList.toggle('current',path.at(-1)===i);});
  undo.disabled=!path.length;ui.score(used.size,chart.edges.length);detail.textContent='星图 '+(level+1)+' / '+charts.length+' · '+chart.name;
  ui.status(message||(path.length?'沿虚线走向下一颗星':'选择一颗星作为起点'));
  if(used.size===chart.edges.length){drag=null;ui.show('win','星座亮起来了',chart.name+' · '+used.size+' 条星线全部点亮',level===charts.length-1?'回到第一张':'下一张星图',()=>{level=(level+1)%charts.length;restart();});}
}
function visit(i){
  if(ui.blocked||path.at(-1)===i)return;
  if(path.length){
    const id=edgeId(charts[level].edges,path.at(-1),i);
    if(id<0||usedEdges(charts[level],path).includes(id)){ui.status(id<0?'这两颗星之间没有线':'这段星线已经点亮了');return;}
  }
  path.push(i);ui.sound('glow'+((path.length-1)%4));render();save();
}
function build(){
  const chart=charts[level];drag=null;menu.value=level;ui.surface.replaceChildren(canvas);
  nodes=chart.points.map(([x,y],i)=>{
    const node=document.createElement('button');node.className='sky-star';node.dataset.index=i;node.style.left=x+'%';node.style.top=y+'%';node.setAttribute('aria-label','星 '+(i+1));
    node.onclick=e=>{if(e.detail===0)visit(i);};ui.surface.append(node);return node;
  });
  ui.hide();render();save();
}
function restart(){path=[];build();}
ui.surface.onpointerdown=e=>{
  const star=e.target.closest('.sky-star');
  if(ui.blocked||!star||!e.isPrimary)return;
  drag=e.pointerId;ui.surface.setPointerCapture(drag);visit(Number(star.dataset.index));
};
function track(e){
  if(drag!==e.pointerId)return;
  const star=document.elementFromPoint(e.clientX,e.clientY)?.closest('.sky-star');
  if(star)visit(Number(star.dataset.index));
}
ui.surface.onpointermove=track;ui.surface.onpointerup=e=>{track(e);drag=null;};ui.surface.onpointercancel=()=>drag=null;ui.onPause(()=>drag=null);
if(Array.isArray(saved?.path)&&saved.path.length<=charts[level].edges.length+1&&saved.path.every(i=>Number.isInteger(i)&&charts[level].points[i])){
  const used=usedEdges(charts[level],saved.path);
  if(!used.includes(-1)&&new Set(used).size===used.length)path=saved.path;
}
build();
