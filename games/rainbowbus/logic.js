import {randomFor,shuffled} from '../shared/market-random.js';
import {clearExit,exitLayout} from '../shared/exit-grid.js';

export function timetable(level) {
  const random=randomFor(43991*level);
  const lot=exitLayout(level<16?6:8,level<26?4:5,7+Math.floor(level/5),random,2);
  const {witness}=lot;
  const buses=[],capacity=[],queue=[];
  for(let i=0;i<witness.length;i+=3){
    const ids=witness.slice(i,i+3);
    const palette=shuffled([0,1,2,3],random);
    const waiting=[];
    ids.forEach((id,j)=>{
      buses[id]=palette[j];
      capacity[id]=level<8?3:3+Math.floor(random()*(level<25?2:3));
      waiting.push(...Array(capacity[id]).fill(buses[id]));
    });
    queue.push(...shuffled(waiting,random));
  }
  return {lot,buses,capacity,queue,witness};
}

export function startRoute(){return {sent:[],bays:[null,null,null],head:0};}

export function arrive(route,state,id){
  const free=state.bays.indexOf(null);
  if(free<0 || !Number.isInteger(id) || route.buses[id]===undefined ||
     state.sent.includes(id) || !clearExit(route.lot,id,state.sent))return null;
  const bays=state.bays.slice();
  bays[free]={id,color:route.buses[id],load:0};
  return {...state,sent:[...state.sent,id],bays};
}

// One passenger per step so the game and its boarding animation share the same decisions.
export function boardPassenger(route,state){
  if(state.head===route.queue.length)return null;
  const bay=state.bays.findIndex(bus=>bus?.color===route.queue[state.head]);
  if(bay<0)return null;
  const bus=state.bays[bay],bays=state.bays.slice();
  const full=bus.load+1===route.capacity[bus.id];
  bays[bay]=full?null:{...bus,load:bus.load+1};
  return {bay,full,state:{...state,head:state.head+1,bays}};
}
