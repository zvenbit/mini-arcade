import {camp,picker,control,readSave,writeSave} from '../shared/camp.js';
import {scenes,drawList,missions} from './scenes.js';
const {ui,settings,detail}=camp({id:'camphunt',title:'营地寻物',eyebrow:'CAMP FIELD NOTES',emblem:'⌖',help:'在图中点出清单上的物品。谜语关先猜物，再找图；使用提示的局不计入最佳用时。',restart},['找到','清单']);
let scene=0,targets=[],found,spots,elapsed=0,last=0,lastSecond=-1,hints=0,done=false;
const best=readSave('camphunt:best',{});
let choice=0;
const firstRiddle=missions.findIndex(([index])=>scenes[index].clues);
const revealed=new Set();
function isRiddle(){return choice<missions.length&&Boolean(scenes[scene].clues);}
const choices=[
  ...missions.map(([index],i)=>[i,'第 '+(i+1)+' 关 · '+(scenes[index].clues?'谜语 · ':'')+scenes[index].name]),
  ...scenes.map((s,i)=>[missions.length+i,'自由寻物 · '+s.name])
];
const menu=picker(settings,'寻物手记',choices,choice,value=>{choice=Number(value);targets=[];restart();});
const recordKey=()=>choice<missions.length?'mission-'+choice:scene;
detail.classList.add('hunt-list');
function clock(ms){const seconds=Math.floor(ms/1000);return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');}
function status(){
  ui.score(found.size,targets.length);
  const record=best[recordKey()];
  ui.status(clock(elapsed)+' · '+(hints?'已用提示 '+hints+' 次':record!==undefined?'最佳 '+clock(record):'寻找 '+targets.length+' 件物品'));
}
function list(){
  detail.replaceChildren(...targets.map(i=>{
    const tag=document.createElement('span');
    const name=scenes[scene].items[i][0];
    const clue=isRiddle()?scenes[scene].clues[i]:name;
    tag.textContent=found.has(i)?'✓ '+name:clue+(revealed.has(i)?'（'+name+'）':'');
    tag.classList.toggle('done',found.has(i));
    return tag;
  }));
}
function choose(i){
  if(ui.blocked||done||found.has(i))return;
  if(!targets.includes(i)){ui.sound('blocked');return;}
  found.add(i);spots[i].classList.remove('hint');spots[i].classList.add('found');spots[i].textContent='✓';
  ui.sound('match');list();status();
  if(isRiddle())hintButton.textContent=revealed.has(targets.find(target=>!found.has(target)))?'圈出位置':'提示谜底';
  if(found.size===targets.length){
    done=true;
    if(!hints){best[recordKey()]=Math.min(best[recordKey()]??Infinity,elapsed);writeSave('camphunt:best',best);}
    ui.show('win','清单找齐了',scenes[scene].name+' · 用时 '+clock(elapsed)+(hints?' · 提示 '+hints+' 次':' · 无提示'),choice===missions.length-1?'回到第一关':'去下一处',()=>{choice=choice<missions.length?(choice+1)%missions.length:missions.length+(scene+1)%scenes.length;targets=[];restart();});
  }
}
function restart(){
  const mission=missions[choice];
  scene=mission?mission[0]:choice-missions.length;
  const current=scenes[scene];
  targets=mission?mission[1]:drawList(current.items,targets);
  menu.value=choice;found=new Set();revealed.clear();
  detail.classList.toggle('riddles',isRiddle());
  ui.surface.classList.toggle('riddle-board',isRiddle());
  challenge.hidden=isRiddle();
  hintButton.textContent=isRiddle()?'提示谜底':'给个提示';
  done=false;elapsed=0;last=performance.now();lastSecond=-1;hints=0;
  ui.surface.style.backgroundImage='url("../../assets/'+current.art+'.webp")';
  ui.surface.replaceChildren();spots=current.items.map(([name,x,y,w,h],i)=>{
    const b=document.createElement('button');b.className='hotspot';b.setAttribute('aria-label',name);
    Object.assign(b.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});b.onclick=()=>choose(i);ui.surface.append(b);return b;
  });
  ui.hide();list();status();
}
const challenge=control(ui,'挑战谜语关',()=>{choice=firstRiddle;restart();});
const hintButton=control(ui,'给个提示',()=>{
  if(ui.blocked||done)return;
  const i=targets.find(i=>!found.has(i));if(spots[i].classList.contains('hint'))return;
  hints++;
  if(isRiddle()&&!revealed.has(i)){
    revealed.add(i);hintButton.textContent='圈出位置';list();
  }else spots[i].classList.add('hint');
  ui.sound('hint');status();
});
ui.onPause(()=>{last=0;});
function tick(now){
  if(!ui.blocked&&!done){if(last)elapsed+=Math.max(0,now-last);const second=Math.floor(elapsed/1000);if(second!==lastSecond){lastSecond=second;status();}}
  last=ui.blocked?0:now;requestAnimationFrame(tick);
}
restart();ui.show('ready','打开寻物手记','按清单在图中找物品。想试试难题，可以直接选「挑战谜语关」。','开始寻找',restart);requestAnimationFrame(tick);
