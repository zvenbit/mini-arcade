import {camp,control,picker,readSave,writeSave} from '../shared/camp.js';
import {valley,region,paint} from './logic.js';
const {ui,settings,detail}=camp({id:'valleydye',title:'染色山谷',eyebrow:'VALLEY DYEWORKS',emblem:'⚑',help:'从左上营旗开始。选一种相邻的颜色，把同色地块连进营地。也可按数字选色。',restart},['已用步数','步数上限']);
const names=['珊瑚','蜂蜜','翡翠','湖蓝','葡萄'];
let level=0, map, board, history, tiles, palette;
const records=readSave('valleydye:records',{});
const menu=picker(settings,'山谷地图',Array.from({length:50},(_,i)=>[i,'第 '+(i+1)+' 关']),0,v=>{level=Number(v);restart();});
const undo=control(ui,'撤销',()=>{
  if(ui.mode==='paused'||!history.length)return;
  board=history.pop();ui.hide();ui.sound('undo');render();
});
function render(wave=false){
  const area=region(board,map.size);
  board.forEach((c,i)=>{
    const changed=tiles[i].dataset.color!==String(c)||tiles[i].classList.contains('claimed')!==area.has(i);
    tiles[i].dataset.color=c;
    if(wave&&changed&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const delay=(i%map.size+Math.floor(i/map.size))*11;
      tiles[i].animate([{transform:'translateY(0)'},{transform:'translateY(-7%)',filter:'brightness(1.33)'},{transform:'translateY(0)'}],{duration:230,delay});
    }
    tiles[i].classList.toggle('claimed',area.has(i));
    const border=tiles[i].lastChild.style;
    const neighbors=[i-map.size,i%map.size===map.size-1?-1:i+1,i+map.size,i%map.size===0?-1:i-1];
    border.borderWidth=neighbors.map(n=>area.has(i)&&!area.has(n)?'2px':'0').join(' ');
    tiles[i].firstChild.textContent=String(c+1);
  });
  palette.forEach((b,i)=>b.disabled=i===board[0]);
  ui.score(history.length,map.budget);undo.disabled=!history.length;
  detail.textContent='已染 '+area.size+' / '+board.length+' 格'+(records[level]?' · 最佳 '+records[level]+' 步':'');
  ui.status('第 '+(level+1)+' / 50 关 · 还可染 '+(map.budget-history.length)+' 次');
  return area.size;
}
function pick(color){
  if(ui.blocked||color===board[0]||color<0||color>=map.colors)return;
  history.push(board);board=paint(board,map.size,color);ui.sound('pour');
  if(render(true)===board.length){
    records[level]=Math.min(records[level]??Infinity,history.length);writeSave('valleydye:records',records);
    ui.show('win','山谷染好了',history.length+' 步统一整张地图。',level===49?'回到第一关':'下一张地图',()=>{level=(level+1)%50;restart();});
  }else if(history.length>=map.budget)ui.show('over','颜料用完了','可以撤销一步，试试另一种颜色。','再染一次',restart);
}
function restart(){
  menu.value=level;map=valley(level);board=map.board;history=[];ui.hide();
  ui.surface.replaceChildren();ui.surface.style.setProperty('--size',map.size);
  const tray=document.createElement('div');tray.className='dye-tray';ui.surface.append(tray);
  tiles=board.map(()=>{
    const tile=document.createElement('span');tile.className='dye-stone';tile.append(document.createElement('b'),document.createElement('i'));tray.append(tile);return tile;
  });
  ui.controls.replaceChildren();
  palette=names.slice(0,map.colors).map((n,i)=>{const b=control(ui,(i+1)+' '+n,()=>pick(i));b.dataset.color=i;return b;});
  ui.controls.append(undo);render();
}
document.addEventListener('keydown',e=>{if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&e.target.tagName!=='SELECT'&&/^[1-5]$/.test(e.key))pick(Number(e.key)-1);});
restart();
