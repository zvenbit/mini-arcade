import {camp,picker,control,keyboardGrid,readSave,writeSave} from '../shared/camp.js';
import {puzzles} from './puzzles.js';
let size=4,level=0,values=[],notes=[],history=[],cells=[],selected=0,pencil=false;
const {ui,settings,detail,panel}=camp({id:'sudoku',title:'营地数独',eyebrow:'CAMP JOURNAL',emblem:'▦',help:'点空格后选数字。键盘 1–9 填数，N 切换笔记，退格擦除。',restart},['已填','待填']);
const sizes=picker(settings,'棋盘大小',[[4,'4 × 4 · 入门'],[9,'9 × 9 · 挑战']],4,v=>{size=Number(v);level=0;restart();});
const levels=picker(settings,'选择题目',puzzles[4].map((_,i)=>[i,`营地手记 · ${i+1}`]),0,v=>{level=Number(v);restart();});
const pen=control(ui,'笔记',()=>{if(!ui.blocked){pencil=!pencil;render();}});
control(ui,'擦除',()=>put(0));
const undo=control(ui,'撤销',()=>{
  if(ui.blocked||!history.length)return;
  ({values,notes,selected}=history.pop());ui.sound('undo');render();save();
});
const pad=document.createElement('div');
pad.className='digit-pad';
pad.setAttribute('role','group');
pad.setAttribute('aria-label','填入数字');
panel.insertBefore(pad,ui.controls);
const progress=document.createElement('progress');
progress.setAttribute('aria-label','填数进度');
panel.querySelector('.game-header').append(progress);
function clues(){return puzzles[size][level][0];}
function peer(a,b){
  const k=Math.sqrt(size),r=Math.floor(a/size),s=Math.floor(b/size),x=a%size,y=b%size;
  return r===s||x===y||Math.floor(r/k)===Math.floor(s/k)&&Math.floor(x/k)===Math.floor(y/k);
}
function render(){
  const given=clues(),k=Math.sqrt(size);
  for(const [i,cell] of cells.entries()){
    const fixed=given[i]!=='0',v=values[i];
    const clash=v && values.some((other,j)=>i!==j&&other===v&&peer(i,j));
    cell.className=[fixed?'given':'',i===selected?'selected':peer(i,selected)?'peer':'',clash?'conflict':'',!v?'pencilled':''].join(' ');
    cell.classList.toggle('box-right', i%k===k-1 && i%size!==size-1);
    cell.classList.toggle('box-bottom', Math.floor(i/size)%k===k-1 && i<size*(size-1));
    cell.replaceChildren();
    if(v)cell.textContent=v;
    else if(notes[i])for(let d=1;d<=size;d++){const slot=document.createElement('span');slot.textContent=(notes[i]&(1<<d))?d:'';cell.append(slot);}
    cell.setAttribute('aria-label',`第${Math.floor(i/size)+1}行第${i%size+1}列，${v||'空格'}${fixed?'，题面':''}`);
  }
  const empty=[...given].filter(c=>c==='0').length;
  const remaining=values.filter(v=>v===0).length;
  progress.max=empty;progress.value=empty-remaining;
  ui.score(progress.value,remaining);pen.setAttribute('aria-pressed',String(pencil));undo.disabled=!history.length;
  ui.status(pencil?'笔记模式 · 点数字标记候选':'填数模式 · 重复的数字会标红');
  detail.textContent=`第 ${level+1} 题 · 每行、每列、每个 ${k}×${k} 宫各填 1 至 ${size}。`;
}
function put(v){
  if(ui.blocked||clues()[selected]!=='0'||v>size)return;
  history.push({values:[...values],notes:[...notes],selected});
  if(pencil && v && !values[selected])notes[selected]^=1<<v;
  else if(!pencil||v===0){values[selected]=v;notes[selected]=0;}
  else{history.pop();return;}
  ui.sound('place');render();save();checkWin();
}
function checkWin(){
  if(values.join('')!==puzzles[size][level][1])return;
  ui.show('win','这一页填好啦',`完成了 ${size}×${size} 营地手记第 ${level+1} 题。`,'下一题',()=>{level=(level+1)%puzzles[size].length;restart();});
}
function save(){writeSave('camp-sudoku',{size,level,values,notes});}
function build(){
  sizes.value=size;levels.value=level;history=[];pencil=false;selected=Math.max(0,values.indexOf(0));
  ui.surface.replaceChildren();ui.surface.className='sudoku-grid';ui.surface.style.setProperty('--n',size);ui.surface.style.setProperty('--k',Math.sqrt(size));
  cells=values.map((_,i)=>{
    const cell=document.createElement('button');
    cell.onfocus=()=>{selected=i;render();};cell.onclick=()=>{if(!ui.blocked){selected=i;render();}};
    ui.surface.append(cell);return cell;
  });
  keyboardGrid(ui.surface,cells,size);
  pad.replaceChildren();
  pad.style.setProperty('--digits',size);
  pad.style.setProperty('--key-columns',size===9?3:4);
  for(let i=1;i<=size;i++){const b=document.createElement('button');b.textContent=i;b.onclick=()=>put(i);pad.append(b);}
  ui.hide();render();save();checkWin();
}
function restart(){values=Array.from(clues(),Number);notes=values.map(()=>0);build();}
document.addEventListener('keydown',e=>{
  if(ui.blocked||e.target.tagName==='SELECT'||e.ctrlKey||e.metaKey)return;
  if(/^[1-9]$/.test(e.key)){e.preventDefault();put(+e.key);}
  else if(e.key==='Backspace'||e.key==='Delete'){e.preventDefault();put(0);}
  else if(e.code==='KeyN'&&!e.repeat){pencil=!pencil;render();}
});
const saved=readSave('camp-sudoku',null);
if(saved && [4,9].includes(saved.size) && Number.isInteger(saved.level) && puzzles[saved.size][saved.level]
   && [saved.values,saved.notes].every(a=>Array.isArray(a)&&a.length===saved.size**2)
   && saved.values.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=saved.size&&[0,v].includes(Number(puzzles[saved.size][saved.level][0][i])))
   && saved.notes.every(v=>Number.isInteger(v)&&v>=0&&v<1024)){
  ({size,level,values,notes}=saved);build();
}else restart();
