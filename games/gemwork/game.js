import {camp,control,keyboardGrid,readSave,writeSave} from '../shared/camp.js';
import {width,fresh,adjacent,exchange,findMove,matches,refill,reshuffle} from './logic.js';
const {ui,detail}=camp({id:'gemwork',title:'水果消消乐',eyebrow:'ORCHARD SWAP',emblem:'◆',help:'点两颗相邻水果或朝相邻格滑动。三个同色成线就能消除；一次交换后的连锁逐次加分。',restart},['得分','最佳']);
const names=['红钻','琥珀','祖母绿','蓝水果','紫水晶'];
const grid=document.createElement('div');grid.className='fruit-grid';ui.surface.append(grid);
const cells=Array.from({length:width*width},(_,i)=>{
  const b=document.createElement('button');grid.append(b);b.onclick=()=>select(i);return b;
});
keyboardGrid(grid,cells,width);
let board,remaining,score,chain,chosen,hints,phase,delay,hit,best=Number(readSave('gemwork:best',0))||0;
let gesture=null,lastTime=0;
grid.addEventListener('pointerdown',e=>{
  const i=cells.indexOf(e.target);if(i<0||!e.isPrimary||ui.blocked||phase!=='idle')return;
  gesture={i,x:e.clientX,y:e.clientY,id:e.pointerId};e.target.setPointerCapture(e.pointerId);
});
grid.addEventListener('pointercancel',()=>{gesture=null;});
grid.addEventListener('pointerup',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  const {i,x,y}=gesture;gesture=null;
  const dx=e.clientX-x,dy=e.clientY-y;if(Math.max(Math.abs(dx),Math.abs(dy))<cells[i].clientWidth*.38)return;
  // The synthesized click from this gesture must not re-select its starting gem.
  grid.addEventListener('click',ev=>{ev.stopImmediatePropagation();},{capture:true,once:true,signal:AbortSignal.timeout(350)});
  play(i,i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*width));
});
control(ui,'提示交换',()=>{if(!ui.blocked&&phase==='idle'){hints=findMove(board)||[];paint();}});
function paint(falls=[]){
  cells.forEach((b,i)=>{
    b.dataset.kind=board[i];b.setAttribute('aria-label',(Math.floor(i/width)+1)+'行'+(i%width+1)+'列 '+names[board[i]]);
    b.classList.toggle('chosen',chosen===i);b.classList.toggle('hinted',hints.includes(i));
    b.classList.toggle('burst',phase==='burst'&&hit.has(i));
    if(falls[i]&&!matchMedia('(prefers-reduced-motion: reduce)').matches)b.animate([{transform:'translateY(-'+(falls[i]*100)+'%)',opacity:.65},{transform:'none',opacity:1}],{duration:155,easing:'ease-out'});
  });
  ui.score(score,Math.max(best,score));detail.textContent='余下 '+remaining+' / 15 步'+(chain>1?' · '+chain+' 连锁':'');
}
function select(i){
  if(phase!=='idle'||ui.blocked)return;
  if(chosen!==null&&adjacent(chosen,i)){play(chosen,i);return;}
  hints=[];chosen=chosen===i?null:i;ui.sound('tap');paint();
}
function play(a,b){
  if(ui.blocked||phase!=='idle')return;
  const next=exchange(board,a,b);chosen=null;hints=[];
  if(!next){ui.status('没有连成三颗，剩余步数不变');paint();return;}
  board=next;remaining--;chain=0;burst();
}
function burst(){
  hit=matches(board);
  if(hit.size){
    chain++;score+=hit.size*10*chain;
    if(score>best){best=score;writeSave('gemwork:best',best);}
    phase='burst';delay=.115;ui.sound(chain>1?'win':'clear');ui.status(chain>1?'连锁 × '+chain:'消除 '+hit.size+' 颗');paint();return;
  }
  phase='idle';paint();
  if(!remaining){ui.show('over','这筐摘完了','十五步共获得 '+score+' 分。','再玩一局',restart);return;}
  if(!findMove(board)){board=reshuffle(board);paint();ui.status('水果已自动重排，继续交换');}
}
function tick(t){
  const dt=Math.min(.05,(t-lastTime)/1000);lastTime=t;
  if(!ui.blocked&&phase!=='idle'){
    delay-=dt;
    if(delay<=0){
      if(phase==='burst'){
        const result=refill(board,hit);board=result.board;phase='fall';delay=.16;paint(result.falls);
      }else burst();
    }
  }
  requestAnimationFrame(tick);
}
function restart(){board=fresh();remaining=15;score=0;chain=0;chosen=null;hints=[];hit=new Set();phase='idle';gesture=null;ui.hide();ui.status('选两颗相邻水果交换位置');paint();}
restart();requestAnimationFrame(tick);
