import {camp,control,readSave,writeSave} from '../shared/camp.js';
const names=['蓝露','金铃','青芽','桃星'];
const {ui,detail}=camp({id:'fireflies',title:'萤火回声',eyebrow:'MOONLIT MELODY',emblem:'✧',help:'观察四只萤火虫的闪光顺序，然后按原顺序点亮。可用 1–4 键。',restart},['已完成','最佳']);
let seq=[],cursor=0,phase='ready',remaining=0,completed=0,best=readSave('fireflies:best',0),last=0;
const pads=names.map((name,i)=>{
  const b=document.createElement('button');b.className='fire-pad';b.textContent=String(i+1);b.setAttribute('aria-label',`${i+1}号 · ${name}`);
  b.onclick=()=>input(i);ui.surface.append(b);return b;
});
function light(i){pads.forEach((b,j)=>b.classList.toggle('lit',i===j));if(i>=0)ui.sound('glow'+i);}
function stage(name,ms){phase=name;remaining=ms;}
function showSequence(){
  cursor=0;light(-1);stage('lead',600);ui.status('仔细看 · 听它们唱一遍');detail.textContent=`第 ${seq.length} 轮 · 共 ${seq.length} 次闪光`;
}
function advance(){
  if(phase==='round'){seq.push(Math.floor(Math.random()*4));showSequence();return;}
  if(phase==='lead'||phase==='gap'){light(seq[cursor++]);stage('flash',Math.max(330,620-seq.length*17));return;}
  if(phase==='flash'){
    light(-1);
    if(cursor<seq.length)stage('gap',190);
    else{cursor=0;phase='input';ui.status('轮到你了 · 按顺序点亮');}
  } else if(phase==='feedback'){light(-1);phase='input';}
}
function input(i){
  if(ui.blocked||!['input','feedback'].includes(phase))return;
  light(i);
  if(i!==seq[cursor]){phase='ended';ui.show('over','回声走散了',`完成了 ${completed} 轮，这一步应该是 ${seq[cursor]+1} 号。`,'再听一局',restart);return;}
  cursor++;
  if(cursor===seq.length){
    completed++;best=Math.max(best,completed);writeSave('fireflies:best',best);ui.score(completed,best);ui.status('记对了！下一轮多一声');stage('round',750);
  } else {stage('feedback',180);detail.textContent=`已点对 ${cursor} / ${seq.length}`;}
}
function restart(){seq=[Math.floor(Math.random()*4)];completed=0;ui.hide();ui.score(0,best);showSequence();}
function tick(now){
  if(!ui.blocked && !['input','ended','ready'].includes(phase)){remaining-=Math.min(60,now-last);if(remaining<=0)advance();}
  last=now;requestAnimationFrame(tick);
}
control(ui,'重听本轮',()=>{if(!ui.blocked&&['input','feedback'].includes(phase))showSequence();});
document.addEventListener('keydown',e=>{if(!e.repeat&&/^[1-4]$/.test(e.key)){e.preventDefault();input(Number(e.key)-1);}});
ui.score(0,best);ui.status('看位置、记号码，也可以听音高');ui.show('ready','听听林间的回声','每轮先看示范，再照顺序点亮。','开始聆听',restart);requestAnimationFrame(tick);
