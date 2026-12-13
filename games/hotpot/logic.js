import {randomFor, shuffled} from '../shared/market-random.js';

export const foods = ['鲜虾','藕片','香菇','肥牛','青菜','豆腐'];
export const images = ['shrimp','lotus','mushroom','beef','greens','tofu'];

export function menu(level) {
  const random = randomFor(11731 * level);
  const variety = level < 5 ? 4 : level < 12 ? 5 : 6;
  const kinds = [0,1,2,3,4,5].slice(0, variety);
  const orders = Array.from({length: 3 + Math.floor((level - 1) / 10)}, (_,i) => {
    const count = 3 + Number(level >= 8 && i % 2 === 1) + Number(level >= 24);
    return shuffled(kinds, random).slice(0, count);
  });
  const slots = shuffled([...kinds, ...shuffled(kinds,random)].slice(0,10),random);
  return {
    orders, slots, variety, served:0, picked:[], mistakes:0, started:false, elapsed:0,
    duration:Math.ceil(6 + orders.flat().length * (2.3 - level * .021)),
    speed:.12 + level * .006
  };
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
  if (!order.includes(food) || state.picked.includes(food)) {
    state.mistakes++;
    return 'wrong';
  }
  state.picked.push(food);
  // Keep the last portion of every ingredient available, even at an order boundary.
  const spare = state.slots.filter(k => k === food).length > 1;
  if (spare) state.slots[index] = (food + 1 + state.served % (state.variety - 1)) % state.variety;
  if (order.length === state.picked.length) {
    state.served++;
    state.picked = [];
    return 'served';
  }
  return 'picked';
}
