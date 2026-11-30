import {camp,picker,control,readSave,writeSave} from '../shared/camp.js';
import {scenes,drawList} from './scenes.js';
const {ui,settings,detail}=camp({id:'camphunt',title:'营地寻物',eyebrow:'CAMP FIELD NOTES',emblem:'⌖',help:'照着清单寻找物品。按提示可圈出一件，使用提示的局不计时排名。',restart},['找到','清单']);
let scene=0,targets=[],found,spots,elapsed=0,last=0,lastSecond=-1,hints=0,done=false;
const best=readSave('camphunt:best',{});
const menu=picker(settings,'场景',scenes.map((s,i)=>[i,s.name]),0,v=>{scene=Number(v);targets=[];restart();});
detail.classList.add('hunt-list');
function clock(ms){const seconds=Math.floor(ms/1000);return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');}
function status(){
  ui.score(found.size,targets.length);
  const record=best[scene];
  ui.status(clock(elapsed)+' · '+(hints?'已用提示 '+hints+' 次':record!==undefined?'最佳 '+clock(record):'寻找清单里的四件物品'));
}
function list(){
  detail.replaceChildren(...targets.map(i=>{
    const tag=document.createElement('span');tag.textContent=(found.has(i)?'✓ ':'')+scenes[scene].items[i][0];tag.classList.toggle('done',found.has(i));return tag;
  }));
}
function choose(i){
  if(ui.blocked||done||found.has(i))return;
  if(!targets.includes(i)){ui.sound('blocked');return;}
  found.add(i);spots[i].classList.remove('hint');spots[i].classList.add('found');spots[i].textContent='✓';
  ui.sound('match');list();status();
  if(found.size===targets.length){
    done=true;
    if(!hints){best[scene]=Math.min(best[scene]??Infinity,elapsed);writeSave('camphunt:best',best);}
    ui.show('win','清单找齐了',scenes[scene].name+' · 用时 '+clock(elapsed)+(hints?' · 提示 '+hints+' 次':' · 无提示'),'去下一处',()=>{scene=(scene+1)%scenes.length;targets=[];restart();});
  }
}
function restart(){
  const current=scenes[scene];targets=drawList(current.items,targets);menu.value=scene;found=new Set();
  done=false;elapsed=0;last=performance.now();lastSecond=-1;hints=0;
  ui.surface.style.backgroundImage='url("../../assets/'+current.art+'.webp")';
  ui.surface.replaceChildren();spots=current.items.map(([name,x,y,w,h],i)=>{
    const b=document.createElement('button');b.className='hotspot';b.setAttribute('aria-label',name);
    Object.assign(b.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});b.onclick=()=>choose(i);ui.surface.append(b);return b;
  });
  ui.hide();list();status();
}
control(ui,'给个提示',()=>{
  if(ui.blocked||done)return;
  const i=targets.find(i=>!found.has(i));if(spots[i].classList.contains('hint'))return;
  hints++;spots[i].classList.add('hint');ui.sound('hint');status();
});
function tick(now){
  if(!ui.blocked&&!done){elapsed+=Math.max(0,now-last);const second=Math.floor(elapsed/1000);if(second!==lastSecond){lastSecond=second;status();}}
  last=now;requestAnimationFrame(tick);
}
restart();ui.show('ready','打开寻物手记','记住清单上的四件物品，然后在营地里找出它们。','开始寻找',restart);requestAnimationFrame(tick);
