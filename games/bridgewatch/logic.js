import {randomFor} from '../shared/market-random.js';

export function guardPost(level) {
  const random = randomFor(level * 21031);
  const sites = [20, 49, 79].map((x, i) => ({
    x: x + Math.round(random() * 8 - 4), y: i === 1 ? 68 : 34
  }));
  const waves = Array.from({length:5}, (_, w) => {
    const count = 5 + w + Math.floor((level - 1) / 15);
    return Array.from({length:count}, (_, i) => {
      const heavy = (w >= 2 && i === count - 1) || (level > 7 && i > 0 && random() < .18);
      const runner = !heavy && w >= 1 && random() < .3;
      return {
        kind:heavy ? 'heavy' : runner ? 'runner' : 'slime',
        hp:((heavy ? 10 : 5) + w * 1.8 + (level - 1) * .12) * (1 + .25 * (level - 1) / 49 * (.4 + .15 * w)),
        speed:(heavy ? 7.4 : runner ? 13 : 9) + w * .38 + (level - 1) * .025,
        gap:.92 + random() * .6 - w * .045
      };
    });
  });
  return {sites,waves};
}

export function patrol(level) {
  return {map:guardPost(level), towers:[null,null,null], wood:8, hearts:5, wave:0,
    phase:'build', sent:0, timer:0, enemies:[], bolts:[], defeated:0};
}

export function cost(tower) { return tower ? 3 + tower.rank * 2 : 4; }

export function refund(tower) { return Math.floor(tower.invested * .75); }

export function build(state, site, action) {
  if (state.phase !== 'build' || !Number.isInteger(site) || site < 0 || site > 2) return false;
  const tower = state.towers[site], price = cost(tower);
  if (action === 'sell' && tower) {
    state.wood += refund(tower);
    state.towers[site] = null;
    return true;
  }
  if (state.wood < price) return false;
  if (action === 'upgrade' && tower && tower.rank < 3) {
    tower.rank++;
    tower.invested += price;
  } else if (!tower && ['bolt','frost'].includes(action)) {
    state.towers[site] = {kind:action, rank:1, invested:price, cooldown:0, angle:state.map.sites[site].y < 50 ? 2.3 : -2.3};
  } else return false;
  state.wood -= price;
  return true;
}

export function startWave(state) {
  if (state.phase !== 'build') return false;
  state.phase = 'wave';
  state.wave++;
  state.sent = 0;
  state.timer = 0;
  return true;
}

export const laneY = id => 50 + ((id % 3) - 1) * 2;
export const railHeight = 2.5;
export const railLength = 5.8;
const boltSpeed = 98; // percentage points of board width per second
const reload = .52;

function aimBolt(point, tower, target, dt) {
  const pivotY = point.y - railHeight;
  const dy = laneY(target.id) - pivotY;
  const speed = target.speed * (target.slow > 0 ? .48 : 1);
  // Lead the target over the short flight from the muzzle to the bridge.
  const estimate = (Math.hypot(target.x - point.x, dy) - railLength) / boltSpeed;
  const endX = target.x + speed * estimate;
  const dx = endX - point.x;
  const angle = Math.atan2(dy, dx);
  const delta = Math.atan2(Math.sin(angle - tower.angle), Math.cos(angle - tower.angle));
  const turn = 12 * dt;
  tower.angle += Math.max(-turn, Math.min(turn, delta));
  if (tower.cooldown > 0 || Math.abs(delta) > turn) return null;
  return {
    fromX:point.x + railLength * Math.cos(angle),
    fromY:pivotY + railLength * Math.sin(angle),
    endX, endY:laneY(target.id), elapsed:0,
    duration:(Math.hypot(dx,dy) - railLength) / boltSpeed,
    target, damage:2.55 * (1 + (tower.rank - 1) * .65)
  };
}

function advanceBolts(state, dt, events) {
  state.bolts = state.bolts.filter(bolt => {
    bolt.elapsed += dt;
    if (bolt.elapsed < bolt.duration) return true;
    const target = bolt.target;
    target.incoming -= bolt.damage;
    if (target.hp > 0 && target.x < 100) {
      target.hp -= bolt.damage;
      events.push({type:'hit', x:target.x, id:target.id, angle:Math.atan2(bolt.endY-bolt.fromY,bolt.endX-bolt.fromX)});
    }
    return false;
  });
}

export function step(state, dt) {
  const events = [];
  if (state.phase !== 'wave') return events;
  const wave = state.map.waves[state.wave - 1];
  state.timer -= dt;
  if (state.sent < wave.length && state.timer <= 0) {
    const spec = wave[state.sent++];
    state.enemies.push({...spec, maxHp:spec.hp, incoming:0, x:0, slow:0, id:state.sent});
    state.timer += spec.gap;
  }
  advanceBolts(state, dt, events);
  state.towers.forEach((tower, site) => {
    if (!tower) return;
    tower.cooldown = Math.max(0, tower.cooldown - dt);
    const frost = tower.kind === 'frost';
    const range = (frost ? 18 : 22) + tower.rank;
    const point = state.map.sites[site];
    let target;
    for (const enemy of state.enemies) {
      if (enemy.hp - enemy.incoming > .00001 && Math.abs(point.x - enemy.x) <= range &&
          (!target || enemy.x > target.x)) target = enemy;
    }
    if (!target) return;
    if (frost) {
      if (tower.cooldown > 0) return;
      target.hp -= 1.15 * (1 + (tower.rank - 1) * .65);
      target.slow = 1.6 + tower.rank * .25;
      tower.cooldown = .67;
      events.push({type:'frost', site, x:target.x, id:target.id});
    } else {
      const bolt = aimBolt(point,tower,target,dt);
      if (!bolt) return;
      state.bolts.push(bolt);
      target.incoming += bolt.damage;
      tower.cooldown = reload;
      events.push({type:'release', site});
    }
  });
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0) {
      state.wood++;
      state.defeated++;
      continue;
    }
    enemy.x += dt * enemy.speed * (enemy.slow > 0 ? .48 : 1);
    enemy.slow = Math.max(0, enemy.slow - dt);
    if (enemy.x >= 100) state.hearts = Math.max(0, state.hearts - 1);
  }
  state.enemies = state.enemies.filter(e => e.hp > 0 && e.x < 100);
  if (!state.hearts) state.phase = 'lost';
  else if (state.sent === wave.length && !state.enemies.length) {
    state.phase = state.wave === 5 ? 'won' : 'build';
    state.wood += 3;
  }
  if (state.phase !== 'wave') state.bolts.length = 0;
  return events;
}
