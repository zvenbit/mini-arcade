import {campaign,element,colors,marks} from '../shared/market-ui.js';
import {control} from '../shared/camp.js';
import {directionNames,directions} from '../shared/exit-grid.js';
import {timetable,startRoute,arrive,boardPassenger} from './logic.js';

const game=campaign({id:'rainbowbus',title:'彩虹巴士',eyebrow:'RAINBOW TERMINAL',emblem:'★',
  help:'沿车顶箭头看出口。前方畅通的车可以进入三个站台之一，队首乘客会走向同色车。留好空位，满座就发车。'},['已上车','待接'],load);
const {ui,detail}=game;
const line=element(ui.surface,'div','station-line');
const platform=element(ui.surface,'div','platform');
const garage=element(ui.surface,'div','garage');
const back=control(ui,'撤回派车',undo);
let route,state,history,version=0,busy=false;
function load(level){
  version++;busy=false;garage.ariaBusy='false';route=timetable(level);state=startRoute();history=[];
  detail.textContent='第 '+level+' 关 · '+route.buses.length+' 辆巴士';
  draw();ui.status('找一辆车头前方畅通的巴士');
}
function vehicle(parent,color){
  const bus=element(parent,'span','toy-bus c'+color);
  element(bus,'i','bus-body');element(bus,'b','bus-mark',marks[color]);
}
function draw(){
  line.replaceChildren();platform.replaceChildren();garage.replaceChildren();
  element(line,'b','line-label','队首');
  route.queue.slice(state.head,state.head+8).forEach(c=>{
    const person=element(line,'span','traveler c'+c);
    person.ariaLabel=colors[c]+'色乘客';
    element(person,'i','hat');element(person,'b','coat',marks[c]);
  });
  state.bays.forEach(bus=>{
    const stop=element(platform,'div','bus-stop');
    if(bus){vehicle(stop,bus.color);element(stop,'small','bay-label',bus.load+' / '+route.capacity[bus.id]);}
    else element(stop,'small','bay-label','空车位');
  });
  const lot=route.lot;
  const spaces=element(garage,'div','parking-spaces');
  spaces.style.setProperty('--cols',lot.width);spaces.style.setProperty('--rows',lot.height);
  lot.pieces.forEach((piece,id)=>{
    if(state.sent.includes(id))return;
    const c=route.buses[id],head=piece.cells[1],tail=piece.cells[0];
    const [dx,dy]=directions[piece.dir];
    const b=element(spaces,'button','dispatch c'+c);
    b.dataset.id=id;b.ariaLabel=colors[c]+'色巴士，向'+directionNames[piece.dir]+'，'+route.capacity[id]+' 座';
    b.style.left=(head%lot.width+tail%lot.width+1)*50/lot.width+'%';
    b.style.top=(Math.floor(head/lot.width)+Math.floor(tail/lot.width)+1)*50/lot.height+'%';
    b.style.width=(dx?1.88:.86)*100/lot.width+'%';b.style.height=(dy?1.88:.86)*100/lot.height+'%';
    const body=element(b,'span','coach dir'+piece.dir);
    body.style.setProperty('--angle',piece.dir*90+'deg');
    element(body,'i','coach-wheels');
    element(body,'i','coach-roof');
    element(body,'b','coach-seats',marks[c]+' '+route.capacity[id]);
    element(body,'i','windshield','›');
    b.onclick=()=>send(id,b);
  });
  ui.score(state.head,route.queue.length-state.head);back.disabled=!history.length;
}
function undo(){
  if(!history.length||ui.mode==='paused')return;
  version++;busy=false;garage.ariaBusy='false';state=history.pop();ui.hide();ui.sound('undo');draw();ui.status('巴士已回到车库');
}

// Pause the current visual step along with the game; restart/undo invalidates the whole trip.
function motion(node,frames,duration,trip){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)duration=16;
  const animation=node.animate(frames,{duration,fill:'forwards',easing:'ease-in-out'});
  return new Promise(resolve=>{
    function check(){
      if(trip!==version){animation.cancel();resolve(false);return;}
      if(ui.blocked)animation.pause();
      else if(animation.playState==='paused')animation.play();
      if(animation.playState==='finished'){resolve(true);return;}
      requestAnimationFrame(check);
    }
    requestAnimationFrame(check);
  });
}
async function send(id,button){
  if(ui.blocked||busy)return;
  const next=arrive(route,state,id);
  if(!next){
    ui.sound('blocked');ui.status('车头被挡住了，先移走前面的车');
    button.animate([{opacity:1},{opacity:.4},{opacity:1}],{duration:180});return;
  }
  history.push(state);back.disabled=false;busy=true;garage.ariaBusy='true';
  const trip=++version,piece=route.lot.pieces[id],[dx,dy]=directions[piece.dir];
  const box=button.parentElement.getBoundingClientRect();
  const travel=(piece.ray.length+2)*(dx?box.width/route.lot.width:box.height/route.lot.height);
  ui.sound('slide');
  if(!await motion(button,[{translate:'0 0'},{translate:dx*travel+'px '+dy*travel+'px',opacity:.1}],185,trip))return;
  const stopIndex=state.bays.indexOf(null);
  state=next;draw();
  const parked=platform.children[stopIndex].querySelector('.toy-bus');
  if(!await motion(parked,[{translate:'-35% 0',opacity:.3},{translate:'0 0',opacity:1}],110,trip))return;
  let result;
  while((result=boardPassenger(route,state))){
    const person=line.querySelector('.traveler'), stop=platform.children[result.bay];
    const from=person.getBoundingClientRect(),to=stop.getBoundingClientRect();
    const x=to.left+to.width/2-from.left-from.width/2,y=to.top+to.height/2-from.top-from.height/2;
    person.style.zIndex=3;
    if(!await motion(person,[{translate:'0 0'},{translate:x+'px '+y+'px',scale:.55,opacity:.35}],115,trip))return;
    ui.sound('tap');
    if(result.full){
      const bus=state.bays[result.bay],cap=route.capacity[bus.id];
      stop.querySelector('.bay-label').textContent=cap+' / '+cap;
      ui.sound('score');
      if(!await motion(stop.querySelector('.toy-bus'),[{translate:'0 0'},{translate:'85% 0',opacity:0}],135,trip))return;
    }
    state=result.state;draw();
  }
  busy=false;garage.ariaBusy='false';
  if(state.head===route.queue.length){game.complete('最后一班车出发了');return;}
  if(state.bays.every(Boolean)){ui.show('over','站台满了','队首在等'+colors[route.queue[state.head]]+'色巴士。','撤回派车',undo);return;}
  ui.status('队首在等'+colors[route.queue[state.head]]+'色巴士');
}
game.restart();
