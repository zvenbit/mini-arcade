import {camp,control,keyboardGrid,readSave,writeSave} from '../shared/camp.js';
import {basket,cluster,harvest,largest} from './logic.js';
const {ui,detail}=camp({id:'orchardpop',title:'果园消消乐',eyebrow:'ORCHARD HARVEST',emblem:'✿',help:'采摘两个以上相邻的同种水果。清空整筐奖励 400 分。',restart},['采摘分','最高']);
const n=8,fruitNames=['苹果','梨','葡萄','橙子'],sprites=[4,5,3,2];
let board,score,history,highlight=[],best=readSave('orchardpop:best',0);
const cells=Array.from({length:n*n},(_,i)=>{
  const b=document.createElement('button'),art=document.createElement('i');
  b.append(art);b.onclick=()=>pick(i);b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!ui.blocked)mark(cluster(board,n,i));};
  ui.surface.append(b);return b;
});
const focusAt=keyboardGrid(ui.surface,cells,n,i=>board[i]!=null);
ui.surface.onpointerleave=()=>mark([]);
const undo=control(ui,'撤销采摘',()=>{
  if(!history.length||(ui.blocked&&!['win','over'].includes(ui.mode)))return;
  ({board,score}=history.pop());ui.hide();ui.sound('undo');render('已撤销上一次采摘');
});
control(ui,'提示一组',()=>{if(!ui.blocked){mark(largest(board,n));ui.sound('hint');}});
function mark(group){
  highlight.forEach(i=>cells[i].classList.remove('ripe'));highlight=group.length>=2?group:[];
  highlight.forEach(i=>cells[i].classList.add('ripe'));
}
function render(message,origin){
  mark([]);
  cells.forEach((b,i)=>{
    const type=board[i],sprite=sprites[type];b.firstChild.hidden=type==null;b.classList.toggle('empty',type==null);
    b.setAttribute('aria-label','第'+(Math.floor(i/n)+1)+'行第'+(i%n+1)+'列，'+(fruitNames[type]||'空格'));
    if(type==null)return;
    b.firstChild.style.backgroundPosition=(sprite%4*100/3)+'% '+(Math.floor(sprite/4)*50)+'%';
    if(origin&&origin[i]!==i){
      const dx=(origin[i]%n-i%n)*100,dy=(Math.floor(origin[i]/n)-Math.floor(i/n))*100;
      b.firstChild.animate([{transform:'translate('+dx+'%,'+dy+'%)'},{transform:'none'}],{duration:150,easing:'ease-out'});
    }
  });
  const focused=cells.indexOf(document.activeElement);
  if(focused>=0&&board[focused]==null){
    const distance=i=>Math.abs(i%n-focused%n)+Math.abs(Math.floor(i/n)-Math.floor(focused/n));
    const next=board.map((fruit,i)=>fruit==null?-1:i).filter(i=>i>=0).sort((a,b)=>distance(a)-distance(b))[0];
    if(next!==undefined)focusAt(next);
  }
  const count=board.filter(v=>v!=null).length;
  ui.score(score,best);undo.disabled=!history.length;detail.textContent='筐中剩余 '+count+' / 64 颗水果';
  ui.status(message);
}
function restart(){board=basket(n);score=0;history=[];ui.hide();render('同种连得越多，单次采摘分越高');}
function pick(i){
  if(ui.blocked)return;
  const group=cluster(board,n,i);
  if(group.length<2){ui.status('找找横竖相邻的同种水果');return;}
  history.push({board,score});
  const result=harvest(board,n,group);board=result.board;
  const clear=board.every(v=>v==null),points=5*group.length*(group.length-1)+(clear?400:0);
  score+=points;if(score>best){best=score;writeSave('orchardpop:best',best);}
  ui.sound(group.length>=5?'clear':'match');render('采摘 '+group.length+' 颗 · ＋'+points+' 分',result.origin);
  if(clear||largest(board,n).length<2)ui.show(clear?'win':'over',clear?'整筐大丰收！':'这筐采完了','本局 '+score+' 分 · '+(clear?'清筐奖励已计入':'已无相邻同种水果'),'换一筐',restart);
}
restart();
