import {campaign,element} from '../shared/market-ui.js';
import {control,keyboardGrid} from '../shared/camp.js';
import {chain,links,rotate} from './logic.js';
const game=campaign({id:'rings',title:'解环大师',eyebrow:'Orbit links',help:'点环转动四分之一圈。先找只有一颗金珠的环，让缺口对准金珠。'},['剩余','旋转'],load);
const {ui,detail}=game;
const board=element(ui.surface,'div','orbit');
let rings,history,buttons,pins;
function load(level){
  rings=chain(level);history=[];pins=[];board.replaceChildren();
  const xs=rings.map(r=>r.x),ys=rings.map(r=>r.y);
  const span=v=>Math.max(...v)-Math.min(...v);
  const d=90/(Math.max(span(xs),span(ys))+1.2);
  const pos=(v,all)=>50+d*(v-Math.min(...all)-span(all)/2);
  const sorted=rings.sort((a,b)=>a.y-b.y||a.x-b.x);
  buttons=sorted.map((r,i)=>{
    const b=element(board,'button','ring');
    const x=pos(r.x,xs),y=pos(r.y,ys);
    b.style.cssText='width:'+d*1.18+'%;left:'+x+'%;top:'+y+'%;--tone:'+([194,32,328,154,268][i%5]);
    const hoop=element(b,'span','hoop');
    element(hoop,'i','');element(hoop,'i','');
    for(const dir of links(rings,r).filter(v=>v<2)){
      const pin=element(board,'span','pin');
      pin.style.cssText='width:'+d*.19+'%;left:'+(x+(dir?0:d/2))+'%;top:'+(y+(dir?d/2:0))+'%';
      pins.push({r,dir,pin});
    }
    b.onclick=()=>{
      if(ui.blocked||r.gone)return;
      history.push(structuredClone(rings));
      rotate(rings,i);ui.sound(r.gone?'comboBell':'rotate');paint();
      if(r.gone&&b.matches(':focus'))buttons.find(btn=>!btn.disabled)?.focus();
    };
    return b;
  });
  keyboardGrid(board,buttons,1,i=>!rings[i].gone);paint();
}
function paint(){
  let first=true;
  buttons.forEach((b,i)=>{
    const r=rings[i];
    b.classList.remove('lit');b.disabled=!!r.gone;
    b.tabIndex=first&&!r.gone?0:-1;
    if(!r.gone)first=false;
    b.firstChild.style.transform='rotate('+90*r.turn+'deg)';
    b.setAttribute('aria-label','彩环 '+(i+1)+'，缺口向'+'右下左上'[r.turn%4]+'，连接数 '+links(rings,r).length);
  });
  for(const {pin,r,dir} of pins){
    const current=rings.find(t=>t.x===r.x&&t.y===r.y);
    pin.hidden=current.gone||!links(rings,current).includes(dir);
  }
  const n=rings.filter(r=>!r.gone).length;
  ui.score(n,history.length);ui.status('把缺口转向金珠');
  detail.textContent='已解开 '+(rings.length-n)+' / '+rings.length+' 个环';
  if(!n)game.complete('星环全部解开');
}
control(ui,'提示',()=>{
  if(ui.blocked)return;
  const i=rings.findIndex(r=>!r.gone&&links(rings,r).length===1);
  buttons[i].classList.add('lit');ui.sound('hint');
  ui.status('点亮圈，让缺口朝'+'右下左上'[links(rings,rings[i])[0]]);
});
control(ui,'撤回',()=>{
  if(ui.blocked||!history.length)return;
  rings=history.pop();ui.sound('undo');paint();
});
game.restart();
