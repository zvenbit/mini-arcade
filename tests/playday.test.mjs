import test from 'node:test';
import assert from 'node:assert/strict';
import {menu, pick, outcome, tick} from '../games/hotpot/logic.js';
import {drive, race, roadAt, score} from '../games/skydrift/logic.js';
import {artwork, plan, sweep} from '../games/pixelcrew/logic.js';
import {quilt, solve, conflicts} from '../games/quiltcats/logic.js';

test('all 50 menus allow unordered regular tickets and timed rush tickets', () => {
  const seen = new Set();
  for (let level=1; level<=50; level++) {
    const state = menu(level);
    seen.add(JSON.stringify(state.orders));
    assert(state.limits.some(Boolean)&&state.limits.includes(0));
    for (const order of state.orders) {
      assert.equal(new Set(order).size,order.length);
      for (const kind of state.limits[state.served]?order:[...order].reverse()) {
        tick(state,1.1);
        assert.ok(['picked','served'].includes(pick(state, state.slots.indexOf(kind))));
        assert.equal(new Set(state.slots).size, state.variety);
      }
    }
    assert.equal(state.mistakes,0);
    assert.equal(outcome(state),'win');
    assert.equal(pick(state,0),undefined);
  }
  assert.equal(seen.size,50);
});

test('rush orders penalize a wrong sequence and expiration, retaining completed picks',()=>{
  const s=menu(12);
  const [a,b]=s.orders[0];
  tick(s,30);assert.equal(s.orderTime,0);
  assert.equal(pick(s,s.slots.indexOf(b)),'wrong');
  pick(s,s.slots.indexOf(a));
  assert.equal(tick(s,s.limits[0]),'late');
  assert.equal(s.mistakes,2);
  assert.deepEqual(s.picked,[a]);
  assert.equal(s.orderTime,0);
  assert.equal(pick(s,s.slots.indexOf(b)),'picked');
});

test('the hotpot clock starts on a pick and both loss conditions end service', () => {
  const state = menu(1);
  assert.equal(state.started,false);
  const kind = state.orders[0][0];
  pick(state,state.slots.indexOf(kind));
  assert.equal(state.started,true);
  for (let i=0;i<3;i++) assert.equal(pick(state,state.slots.indexOf(kind)),'wrong');
  assert.equal(outcome(state),'over');
  const late = menu(50);
  late.elapsed = late.duration;
  assert.equal(outcome(late),'over');
  assert.equal(pick(late,1),undefined);
});

test('drift rewards steering in curves, releases on straights and bounds the track buffer', () => {
  for (const seed of [42,1337,1754]) {
    const car = race(seed);
    for (let i=0;i<9000;i++) {
      const turn = roadAt(car.road,car.distance).bend;
      drive(car,turn,1/90);
    }
    assert.ok(!car.lost && car.bends>30 && car.streak>0);
    assert.ok(car.road.length<10);
    assert.ok(score(car)>car.distance/5);
  }
  for (const hold of [false,true]) {
    const car = race(9);
    for (let i=0;i<500;i++) drive(car,hold,1/100);
    assert.ok(car.lost);
    const final = score(car);
    drive(car,!hold,1);
    assert.equal(score(car),final);
  }
});

test('50 distinct mosaics can be cleared within budget without mutating past turns', () => {
  const seen = new Set();
  for (let level=1;level<=50;level++) {
    const puzzle=artwork(level);
    let board=puzzle.board;
    assert.equal(board.length,49);
    assert.ok(puzzle.colors.length>=2 && puzzle.colors.length<=4);
    seen.add(board.join(''));
    const order=plan(board,puzzle.capacity);
    assert.ok(order.length<=puzzle.limit);
    for (const color of order) {
      const {next,hits}=sweep(board,color,puzzle.capacity);
      assert.ok(hits.length && hits.length<=puzzle.capacity);
      assert.equal(next.filter(Boolean).length,board.filter(Boolean).length-hits.length);
      for (const {index} of hits) assert.equal(board[index],color);
      board=next;
    }
    assert.ok(board.every(x=>!x));
  }
  assert.equal(seen.size,50);
});

test('another colour shields all four sides of a buried pixel', () => {
  const board=Array(49).fill(2);
  board[24]=1;
  assert.equal(sweep(board,1,10).hits.length,0);
});

test('all 50 quilts have connected regions and exactly one valid placement', () => {
  const seen=new Set();
  for (let level=1;level<=50;level++) {
    const board=quilt(level);
    const {size, patches}=board;
    seen.add(patches.join(''));
    assert.equal(new Set(patches).size,size);
    for (let patch=0;patch<size;patch++) {
      const region=new Set([patches.indexOf(patch)]);
      for (const i of region) {
        for (const j of [i-size,i+size,i+1,i-1]) {
          if (patches[j]===patch && Math.abs(i%size-j%size)<=1) region.add(j);
        }
      }
      assert.equal(region.size,patches.filter(x=>x===patch).length);
    }
    const solutions=solve(board);
    assert.equal(solutions.length,1);
    const cats=solutions[0];
    assert.equal(new Set(cats.map(i=>i%size)).size,size);
    assert.equal(new Set(cats.map(i=>patches[i])).size,size);
    assert.ok(cats.slice(1).every((c,i)=>Math.abs(c%size-cats[i]%size)>1));
    assert.deepEqual(conflicts(board,cats),[]);
    assert.deepEqual(conflicts(board,[0,size+1]),[0,size+1]);
  }
  assert.equal(seen.size,50);
});
