import {campaign,element} from '../shared/market-ui.js';
import {control} from '../shared/camp.js';
import {keys,clamp} from '../shared/series.js';
import {puzzle,find} from './logic.js';
const scenes=['侦探书桌','园丁小屋','星象室','海盗藏宝湾','玩具小镇','甜品铺','手工坊','草地野餐','冬日礼物'];
const game=campaign({id:'spotter',title:'找茬大侦探',eyebrow:'Detective journal',help:'对比上下两张图。留意消失、变色、缩小或被换掉的物品，点任一张图都可以。'},['找到了','提示'],load);
const {ui,detail}=game;
let items,views,found,hints,cursor,marks;
function load(level){
  const puzzleData=puzzle(level);
  items=puzzleData.items;found=hints=0;cursor={x:50,y:50};
  detail.textContent='案发现场 · '+scenes[puzzleData.scene];ui.surface.replaceChildren();
  views=[0,1].map(side=>{
    const scene=element(ui.surface,'div','case');
    scene.style.backgroundImage='url(../../assets/treasure-scenes'+puzzleData.scene+'.webp)';
    scene.style.backgroundPosition='center '+puzzleData.crop+'%';
    for(const p of items){
      const v=side?p.variant:-1;
      if(v===0)continue;
      const item=element(scene,'img','prop');
      item.alt='';item.draggable=false;
      item.src='../../assets/treasure-toys'+(v===1?p.other:p.icon)+'.webp';
      item.style.cssText='left:'+p.x+'%;top:'+p.y+'%;width:'+p.size*(v===2?.54:1)+'%;transform:translate(-50%,-50%) rotate('+p.angle+'deg);';
      if(v===3)item.style.filter='hue-rotate(150deg) saturate(1.8) drop-shadow(1px 2px 2px #4118)';
    }
    scene.onclick=e=>{
      const r=scene.getBoundingClientRect();
      guess(100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height);
    };
    return scene;
  });
  marks=views.map(v=>element(v,'i','lens'));
  paint();
}
function paint(){
  ui.score(found+' / 5',hints);ui.status('两幅画还有 '+(5-found)+' 处不同');
  if(found===5)game.complete('五处线索都找到了');
}
function circles(p,style){
  for(const scene of views){
    const ring=element(scene,'i',style);
    ring.style.cssText='left:'+p.x+'%;top:'+p.y+'%;width:'+(p.size+2)+'%';
    if(style!=='circle')ring.animate([{opacity:1},{opacity:0}],style==='wrong'?300:1600).onfinish=()=>ring.remove();
  }
}
function guess(x,y){
  if(ui.blocked)return;
  const p=find(items,x,y);
  if(!p){ui.sound('miss');circles({x,y,size:6},'wrong');return;}
  p.found=true;found++;circles(p,'circle');ui.sound('reveal');paint();
}
function nudge(dx,dy){
  cursor.x=clamp(cursor.x+dx*3,1,99);cursor.y=clamp(cursor.y+dy*6,1,99);
  for(const m of marks)m.style.cssText='display:block;width:10%;left:'+cursor.x+'%;top:'+cursor.y+'%';
}
keys(ui,{ArrowUp:()=>nudge(0,-1),ArrowDown:()=>nudge(0,1),ArrowLeft:()=>nudge(-1,0),ArrowRight:()=>nudge(1,0),Enter:e=>{
  if(!e.target.matches('button'))guess(cursor.x,cursor.y);
}});
control(ui,'提示',()=>{
  if(ui.blocked)return;
  hints++;circles(items.find(p=>p.different&&!p.found),'clue');ui.sound('hint');paint();
});
game.restart();
