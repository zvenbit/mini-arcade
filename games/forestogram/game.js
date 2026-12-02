import {camp,picker,control,keyboardGrid,readSave,writeSave} from '../shared/camp.js';
import {levels} from './levels.js';
import {puzzle,complete,runs} from './logic.js';
const {ui,detail,settings}=camp({id:'forestogram',title:'林间数织',eyebrow:'FOREST STITCHBOOK',emblem:'▦',help:'数字是连续填色的长度。每两段间至少空一格。点格填色，再点擦除，右键或叉号标空。',restart},['已填','目标']);
const saved=readSave('forestogram:page',null);
let level=Number.isInteger(saved?.level)&&levels[saved.level]?saved.level:0;
let page,marks,cells,labels,history=[],cross=false;
const menu=picker(settings,'手记',levels.map((_,i)=>[i,'第 '+(i+1)+' 页']),level,v=>turnPage(Number(v)));
const pen=control(ui,'标空 ×',()=>{if(!ui.blocked){cross=!cross;render();}});
const undo=control(ui,'撤销',()=>{if(history.length&&!ui.blocked){marks=history.pop();ui.sound('undo');render();save();}});
control(ui,'提示一格',()=>{
  if(ui.blocked)return;
  const i=marks.findIndex((v,i)=>v!==-1&&v!==page.solution[i]);
  const next=i>=0?i:marks.findIndex((v,i)=>v===-1&&page.solution[i]);
  if(next>=0)mark(next,page.solution[next],false);
});
function save(){
  writeSave('forestogram:page',{level,marks});
  writeSave('forestogram:marks:'+level,marks);
}
function turnPage(next){
  if(!levels[next])return;
  level=next;restart(true);ui.sound('flip');
}
function mark(i,value,toggle=true){
  if(ui.blocked||page.initial[i]!==-1)return;
  history.push(marks.slice());marks[i]=toggle&&marks[i]===value?-1:value;ui.sound(value?'place':'tap');
  render();save();
  if(complete(marks,page.solution))finish();
}
function finish(){ui.show('win','图案显出来了',page.name+' · 第 '+(level+1)+' 页',level===49?'翻回第一页':'翻到下一页',()=>{turnPage((level+1)%levels.length);});}
function render(){
  cells.forEach((b,i)=>{
    const v=marks[i];b.className='stitch '+(v===1?'ink':v===0?'cross':'');b.textContent=v===0?'×':'';
    b.setAttribute('aria-label',(Math.floor(i/page.n)+1)+'行'+(i%page.n+1)+'列，'+(['空白','标空','填色'][v+1]));
  });
  labels.forEach((b,i)=>{const line=page.lines[i];b.classList.toggle('met',runs(line.indices.map(j=>marks[j])).join(',')===line.clue.join(','));});
  ui.score(marks.filter(v=>v===1).length,page.solution.reduce((a,b)=>a+b,0));undo.disabled=!history.length;
  pen.setAttribute('aria-pressed',String(cross));ui.status(cross?'当前工具：标空 ×':'当前工具：填色');detail.textContent='第 '+(level+1)+' / 50 页 · '+page.n+' × '+page.n;
}
function restart(restore=false){
  page=puzzle(level);marks=page.initial.slice();
  const stored=restore===true?readSave('forestogram:marks:'+level,saved?.level===level?saved.marks:null):null;
  if(Array.isArray(stored)&&stored.length===marks.length&&stored.every((v,i)=>[-1,0,1].includes(v)&&(marks[i]===-1||marks[i]===v)))marks=stored.slice();
  menu.value=level;cross=false;history=[];ui.surface.replaceChildren();cells=[];labels=[];
  const sheet=document.createElement('div');sheet.className='stitch-sheet';sheet.style.setProperty('--n',page.n);ui.surface.append(sheet);
  const nav=document.createElement('nav');nav.className='page-turns';nav.setAttribute('aria-label','手记翻页');
  const previous=document.createElement('button'),next=document.createElement('button'),folio=document.createElement('span');
  previous.textContent='‹ 上一页';next.textContent='下一页 ›';folio.textContent=(level+1)+' / '+levels.length;
  previous.disabled=level===0;next.disabled=level===levels.length-1;
  previous.onclick=()=>turnPage(level-1);next.onclick=()=>turnPage(level+1);
  nav.append(previous,folio,next);ui.surface.append(nav);
  const corner=document.createElement('span');corner.textContent='✦';sheet.append(corner);
  function label(i){
    const el=document.createElement('b'),clue=page.lines[i].clue;el.className=i<page.n?'row-clue':'col-clue';el.textContent=clue.length?clue.join(i<page.n?' ':'\n'):'0';sheet.append(el);labels[i]=el;
  }
  for(let x=0;x<page.n;x++)label(page.n+x);
  for(let i=0;i<marks.length;i++){
    if(i%page.n===0)label(i/page.n);
    const b=document.createElement('button');b.onclick=()=>mark(i,cross?0:1);b.oncontextmenu=e=>{e.preventDefault();mark(i,0);};b.dataset.printed=page.initial[i]!==-1;sheet.append(b);cells.push(b);
  }
  keyboardGrid(sheet,cells,page.n);ui.hide();render();save();if(complete(marks,page.solution))finish();
}
restart(true);
