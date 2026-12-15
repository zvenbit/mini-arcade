import {randomFor, shuffled} from '../shared/market-random.js';

export const foods = ['鲜虾','藕片','香菇','肥牛','青菜','豆腐'];
export const images = ['shrimp','lotus','mushroom','beef','greens','tofu'];

export function menu(level) {
  const random = randomFor(11731 * level);
  const variety = level < 4 ? 4 : level < 9 ? 5 : 6;
  const kinds = [0,1,2,3,4,5].slice(0, variety);
  const orders = Array.from({length: 4 + Math.floor((level - 1) / 12)}, (_,i) => {
    const count = 3 + Number(level >= 5 && i % 2 === 1) + Number(level >= 20);
    return shuffled(kinds, random).slice(0, count);
  });
  const slots = shuffled([...kinds, ...shuffled(kinds,random)].slice(0,10),random);
  // The first few tables introduce rush orders after one regular ticket.
  const limits=orders.map((order,i)=>{
    const rush=level<5?i%2===1:level<25?i%2===0:i%3!==1;
    return rush?Math.ceil(1+order.length*(2.15-.019*level)):0;
  });
  return {
    orders, slots, variety, served:0, picked:[], mistakes:0, started:false, elapsed:0,
    limits,orderTime:0,angle:0,
    duration:Math.ceil(4 + orders.flat().length * (1.95 - level * .014)),
    speed:.23 + level * .007
  };
}

export function tick(state,dt) {
  if(!state.started||outcome(state)!=='playing')return;
  const limit=state.limits[state.served];
  state.elapsed=Math.min(state.duration,state.elapsed+dt);
  state.angle+=dt*state.speed*(limit?1.22:1)*(state.served%2?-1:1);
  if(limit){
    state.orderTime+=dt;
    if(state.orderTime>=limit){
      state.orderTime=0;
      state.mistakes++;
      return 'late';
    }
  }
}

export function outcome(state) {
  if (state.served === state.orders.length) return 'win';
  if (state.mistakes >= 3 || state.elapsed >= state.duration) return 'over';
  return 'playing';
}

export function pick(state,index) {
  if (outcome(state) !== 'playing' || !Number.isInteger(index) || state.slots[index] === undefined) return;
  state.started = true;
  const food = state.slots[index];
  const order = state.orders[state.served];
  const outOfOrder=state.limits[state.served]&&order[state.picked.length]!==food;
  if (outOfOrder || !order.includes(food) || state.picked.includes(food)) {
    state.mistakes++;
    return 'wrong';
  }
  state.picked.push(food);
  // Keep the last portion of every ingredient available, even at an order boundary.
  const spare = state.slots.filter(k => k === food).length > 1;
  if (spare) state.slots[index] = (food + 1 + state.served % (state.variety - 1)) % state.variety;
  if (order.length === state.picked.length) {
    state.served++;
    state.orderTime=0;
    state.picked = [];
    return 'served';
  }
  return 'picked';
}
