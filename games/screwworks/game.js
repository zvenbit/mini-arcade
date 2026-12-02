import {campaign,element,colors,marks} from '../shared/market-ui.js';
import {control} from '../shared/camp.js';
import {mechanism,startingState,exposed,unscrew} from './logic.js';

const game=campaign({id:'screwworks',title:'发条拆螺丝',eyebrow:'CLOCKWORK ATELIER',emblem:'✣',
  help:'点最外层的螺丝。同色的进收纳盒，其余放到暂存架。每盒装三颗，换盒时会自动收走架上的同色螺丝。'},['已装盒','待拆'],load);
const {ui,detail}=game;
const trays=element(ui.surface,'div','shop-trays');
const machine=element(ui.surface,'div','mechanism');
const back=control(ui,'撤销拆卸',undo);
let puzzle,state,history;
function load(level) {
  puzzle=mechanism(level);state=startingState(puzzle);history=[];
  detail.textContent='第 '+level+' 关 · '+puzzle.boxes.length+' 块盖板';
  ui.status('看盖板下缘的颜色，腾出位置再揭板');draw();
}
function tray(label,colorsInSlots,target) {
  const group=element(trays,'div','parts-tray');
  element(group,'b','tray-title',label);
  const slots=element(group,'div','parts-slots');
  for(let i=0;i<3;i++){
    const slot=element(slots,'span','parts-slot');
    const c=colorsInSlots[i];
    if(c!==undefined) element(slot,'i','screw-face c'+c);
    else if(target!==undefined) element(slot,'span','slot-mark',marks[target]);
  }
}
function draw() {
  trays.replaceChildren();
  const wanted=puzzle.boxes[state.box];
  tray(wanted===undefined?'全部收好':colors[wanted]+'色盒 '+marks[wanted],Array(state.fill).fill(wanted),wanted);
  tray('暂存架',state.rack);
  const following=puzzle.boxes[state.box+1];
  if(following!==undefined)element(trays.firstChild,'small','next-box','下一盒 · '+colors[following]+marks[following]);
  machine.replaceChildren();
  exposed(puzzle,state).forEach((plate,column)=>{
    const mount=element(machine,'div','mount');
    if(!plate)return;
    const layer=puzzle.plates[column].indexOf(plate);
    const below=puzzle.plates[column][layer+1];
    if(below){
      const peek=element(mount,'div','plate-underlay');
      peek.ariaLabel='下一层的螺丝';
      element(peek,'small','under-label','下层');
      for(const id of below){
        const color=puzzle.screws[id];
        element(peek,'b','peek-screw c'+color,marks[color]);
      }
    }
    const strip=element(mount,'div','metal-strip enamel'+((column+layer)%3));
    plate.forEach(id=>{
      const socket=element(strip,'div','socket');
      if(state.removed[id])return;
      const color=puzzle.screws[id];
      const button=element(socket,'button','screw-button c'+color);
      button.dataset.id=id;
      button.ariaLabel='拆下'+colors[color]+'色螺丝';
      element(button,'i','screw-face');
      element(button,'small','screw-mark',marks[color]);
      button.onclick=()=>remove(id,button);
    });
  });
  ui.score(state.box+'/'+puzzle.boxes.length,state.removed.filter(v=>!v).length);
  back.disabled=!history.length;
}
function undo(){
  if(!history.length||ui.mode==='paused')return;
  state=history.pop();ui.hide();ui.sound('undo');draw();ui.status('已还原上一步');
}
function remove(id,button){
  if(ui.blocked)return;
  const next=unscrew(puzzle,state,id);
  if(!next){ui.sound('blocked');ui.status('暂存架已满，请先选同色螺丝');return;}
  const rect=button.getBoundingClientRect(),origin=ui.surface.getBoundingClientRect();
  const ghost=element(ui.surface,'i','loose-screw screw-face c'+puzzle.screws[id]);
  Object.assign(ghost.style,{left:rect.left-origin.left+'px',top:rect.top-origin.top+'px',width:rect.width+'px',height:rect.height+'px'});
  ghost.animate([{rotate:'0deg',scale:1},{rotate:'200deg',scale:.5,translate:'0 -35px',opacity:0}],{duration:230}).onfinish=()=>ghost.remove();
  const boxed=next.box>state.box;
  history.push(state);state=next;draw();ui.sound(boxed?'clear':'rotate');
  if(state.box===puzzle.boxes.length){game.complete('发条机关拆开了');return;}
  const possible=exposed(puzzle,state).flatMap(plate=>plate||[]).some(id=>unscrew(puzzle,state,id));
  if(!possible){ui.show('over','暂存架满了','退回一步，留出空位给下一盒。','撤销上一步',undo);return;}
  ui.status(boxed?'装满一盒，换下一种颜色':'螺丝已收好');
}
game.restart();
