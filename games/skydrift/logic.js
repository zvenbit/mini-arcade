import {randomFor} from '../shared/market-random.js';

export function race(seed) {
  const state = {
    random:randomFor(seed), road:[], distance:0, speed:150, x:0, vx:0,
    bends:0, streak:0, bonus:0, worst:0, lost:false, turn:1
  };
  extend(state);
  return state;
}

function extend(state) {
  while (!state.road.length || state.road.at(-1).end < state.distance+1600) {
    const last = state.road.at(-1);
    const from = last?.to ?? 0;
    const start = last ? last.end + 145 + state.random()*120 : 190;
    const to = (from > 0 ? -1 : 1)*(130+state.random()*64);
    const length = last ? 320+state.random()*100 : 285;
    state.road.push({from,to,start,end:start+length});
  }
}

// Sine easing joins the straight sections without a discontinuity in steering.
export function roadAt(road,d) {
  const curve = road.find(c=>c.end>d);
  if (!curve) return {x:road.at(-1).to, slope:0, bend:false};
  if (d<curve.start) return {x:curve.from, slope:0, bend:false};
  const length = curve.end-curve.start;
  const angle = (d-curve.start)*Math.PI/length;
  const span = curve.to-curve.from;
  return {
    x:curve.from + span*(1-Math.cos(angle))/2,
    slope:span*Math.sin(angle)*Math.PI/(2*length),
    bend:true
  };
}

export function score(state) {
  return Math.floor(state.distance/5) + state.bonus;
}

export function drive(state,held,dt) {
  if (state.lost) return;
  state.speed = Math.min(305,150+state.bends*7);
  state.distance += state.speed*dt;
  extend(state);
  while (state.road[0].end < state.distance-450) state.road.shift();
  const point = roadAt(state.road,state.distance);
  const error = state.x-point.x;
  let target = 0;
  if (point.bend) {
    state.turn = Math.sign(point.slope) || state.turn;
    if (held) target = point.slope*state.speed - error*2.6;
  } else {
    // Carry the slide past the turn until the player releases.
    target = held ? state.turn*state.speed*.88 : -error*2.5;
  }
  state.vx += (target-state.vx)*(1-Math.exp(-dt*13));
  state.x += state.vx*dt;
  const offset = Math.abs(state.x-point.x);
  if (offset>89) {
    state.lost=true;
    return 'crash';
  }
  if (point.bend) state.worst = Math.max(state.worst,offset);
  const passed = state.road.find(c=>c.end<=state.distance && !c.scored);
  if (passed) {
    passed.scored = true;
    state.bends++;
    state.streak = state.worst<42 ? state.streak+1 : 0;
    state.worst = 0;
    state.bonus += 10 * Math.min(8,state.streak);
    return 'corner';
  }
}
