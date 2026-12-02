import {campaign,element} from '../shared/market-ui.js';
import {control} from '../shared/camp.js';
import {directions,directionNames,clearExit} from '../shared/exit-grid.js';
import {stoneBoard} from './logic.js';

const game=campaign({id:'arrowtrail',title:'箭头出逃',eyebrow:'THE EMERALD TRAIL',emblem:'➜',
  help:'点箭身或箭尖都可以。沿箭尖向前看，前方没有其他箭身时，整条箭就能顺着弯道抽出。'},['已出逃','剩余'],load);
const {ui,detail}=game;
const grid=element(ui.surface,'div','stone-grid');
const ns='http://www.w3.org/2000/svg';
function shape(parent,name,attributes){
  const node=document.createElementNS(ns,name);
  for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
  parent.append(node);return node;
}
const map=shape(grid,'svg',{'aria-label':'箭头石盘',role:'group'});
let layout,removed;
function load(level){
  layout=stoneBoard(level);removed=[];
  const n=layout.width;
  grid.style.setProperty('--n',n);
  map.setAttribute('viewBox','0 0 '+(n*40)+' '+(n*40));map.replaceChildren();
  layout.pieces.forEach((piece,id)=>{
    const points=piece.cells.map(c=>[(c%n+.5)*40,(Math.floor(c/n)+.5)*40]);
    const end=points.at(-1), [dx,dy]=directions[piece.dir];
    const group=shape(map,'g',{class:'trail-piece',tabindex:0,role:'button','data-index':id,'aria-label':'向'+directionNames[piece.dir]+'，'+points.length+' 格箭头'});
    group.style.setProperty('--gem',['#48f1dc','#ffcb60','#ee98ff','#8fc8ff'][id%4]);
    const path=points.map((p,i)=>(i?'L':'M')+p.join(' ')).join(' ');
    const rails=['trail-rim','trail-gem','trail-glint'].map(cls=>shape(group,'path',{d:path,class:cls}));
    const tip=shape(group,'g',{transform:'translate('+end.join(' ')+') rotate('+piece.dir*90+')'});
    shape(tip,'image',{href:'../../assets/stone-arrow.webp',x:-16,y:-14,width:34,height:28,style:'filter:hue-rotate('+[0,230,130,45][id%4]+'deg)'});
    shape(group,'path',{d:path,class:'trail-touch'});
    function release(){
      if(ui.blocked||removed.includes(id))return;
      map.querySelector('.hint')?.classList.remove('hint');
      if(!clearExit(layout,id,removed)){
        ui.sound('blocked');ui.status('箭尖前面还有一条箭身');
        group.animate([{opacity:1},{opacity:.35},{opacity:1}],{duration:160});return;
      }
      removed.push(id);group.setAttribute('tabindex','-1');group.style.pointerEvents='none';
      const length=rails[0].getTotalLength(), extra=(piece.ray.length+1)*40;
      // Slide a fixed-length segment along its original spine and out through the head.
      for(const rail of rails){
        rail.setAttribute('d',path+' l '+dx*extra+' '+dy*extra);
        rail.style.strokeDasharray=length+' '+(length+extra+10);
        rail.animate([{strokeDashoffset:0},{strokeDashoffset:-(length+extra)}],{duration:310,easing:'ease-in',fill:'forwards'});
      }
      tip.animate([{translate:'0 0'},{translate:dx*(length+extra)+'px '+dy*(length+extra)+'px'}],{duration:310,easing:'ease-in',fill:'forwards'}).onfinish=()=>group.remove();
      ui.sound('slide');ui.score(removed.length,layout.pieces.length-removed.length);ui.status('箭头已出逃');
      if(removed.length===layout.pieces.length)game.complete('石盘清空了');
    }
    group.onclick=release;
    group.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();release();}};
  });
  detail.textContent='第 '+level+' 关 · '+n+' × '+n+' 石盘';
  ui.score(0,layout.pieces.length);ui.status('跟着箭尖找出口');
}
control(ui,'点亮提示',()=>{
  if(ui.blocked)return;
  const id=layout.witness.find(i=>!removed.includes(i)&&clearExit(layout,i,removed));
  map.querySelector('[data-index="'+id+'"]')?.classList.add('hint');
  ui.sound('hint');ui.status('发光的箭头可以出逃');
});
game.restart();
