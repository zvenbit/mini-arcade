import test from 'node:test';
import assert from 'node:assert/strict';
import {stoneBoard} from '../games/arrowtrail/logic.js';
import {clearExit} from '../games/shared/exit-grid.js';
import {mechanism, startingState, unscrew} from '../games/screwworks/logic.js';
import {timetable, startRoute, arrive, boardPassenger} from '../games/rainbowbus/logic.js';
import {advance, newDive, playerWidth} from '../games/reefminute/logic.js';

test('all 50 stone boards contain bends and blocked exits, and can be emptied',()=>{
  const unique=new Set();
  for(let level=1;level<=50;level++){
    const layout=stoneBoard(level),removed=[];
    unique.add(JSON.stringify(layout.pieces));
    assert.ok(layout.pieces.some(p=>p.cells.some((c,j)=>j>1 && c-p.cells[j-1]!==p.cells[j-1]-p.cells[j-2])));
    assert.ok(layout.pieces.some((p,id)=>!clearExit(layout,id,removed)));
    for(const id of layout.witness){
      const {cells,ray}=layout.pieces[id];
      assert.ok(cells.every(c=>layout.owner[c]===id && !ray.includes(c)));
      assert.ok(clearExit(layout,id,removed));removed.push(id);
    }
  }
  assert.equal(unique.size,50);
});
test('all 50 mechanisms can be dismantled through exposed plates with three reserve slots',()=>{
  const unique=new Set();
  for(let level=1;level<=50;level++){
    const puzzle=mechanism(level);unique.add(JSON.stringify(puzzle));
    let state=startingState(puzzle);
    const covered=puzzle.plates[0][1]?.[0];
    if(covered!==undefined)assert.equal(unscrew(puzzle,state,covered),null);
    for(const id of puzzle.witness){
      const next=unscrew(puzzle,state,id);
      assert.ok(next);assert.equal(state.removed[id],false);
      assert.ok(next.rack.length<=3);assert.equal(unscrew(puzzle,next,id),null);state=next;
    }
    assert.equal(state.box,puzzle.boxes.length);assert.deepEqual(state.rack,[]);
  }
  assert.equal(unique.size,50);
});
test('all 50 bus timetables clear in FIFO order via no more than three bays',()=>{
  const unique=new Set();
  for(let level=1;level<=50;level++){
    const route=timetable(level);unique.add(JSON.stringify(route));
    let state=startRoute();
    assert.ok(route.witness.some(id=>!clearExit(route.lot,id,[])));
    for(const id of route.witness){
      let next=arrive(route,state,id);assert.ok(next);assert.ok(!state.sent.includes(id));
      assert.equal(arrive(route,next,id),null);
      let event;while((event=boardPassenger(route,next)))next=event.state;
      state=next;
    }
    assert.equal(state.head,route.queue.length);assert.deepEqual(state.bays,[null,null,null]);
  }
  assert.equal(unique.size,50);
});
test('full reserve and full station reject an unserviceable move without consuming it',()=>{
  const puzzle={plates:[[[0,1,2]],[[3,4,5]]],screws:[1,1,1,1,0,0],boxes:[0,1]};
  let state=startingState(puzzle);
  for(const id of [0,1,2])state=unscrew(puzzle,state,id);
  assert.equal(unscrew(puzzle,state,3),null);assert.ok(unscrew(puzzle,state,4));
  const route=timetable(19);
  let station=startRoute();
  const blocked=route.witness.find(id=>!clearExit(route.lot,id,[]));
  assert.equal(arrive(route,station,blocked),null);
  for(const id of route.witness.slice(0,3))station=arrive(route,station,id);
  assert.equal(station.head,0);assert.equal(arrive(route,station,route.witness[3]),null);

});
test('reef growth unlocks bigger prey; hit protection, timeout and loss stop repeated scoring',()=>{
  const state=newDive();state.spawn=200;
  const meet=kind=>{state.fish.push({kind,x:state.x,y:state.y,face:1,speed:0,phase:0});return advance(state,.01,{x:0,y:0});};
  for(let i=0;i<3;i++)assert.deepEqual(meet(0),['eat']);
  assert.deepEqual(meet(0),['grow']);assert.equal(playerWidth(4),16);
  for(let i=0;i<5;i++)assert.deepEqual(meet(1),['eat']);
  assert.deepEqual(meet(1),['grow']);assert.deepEqual(meet(2),['eat']);
  assert.deepEqual(meet(3),['hit']);assert.deepEqual(meet(3),[]);assert.equal(state.hearts,2);
  state.fish=[];state.shield=0;state.hearts=1;meet(3);assert.equal(state.hearts,0);
  const elapsed=state.elapsed;meet(0);assert.equal(state.elapsed,elapsed);
  const timed=newDive();timed.elapsed=59.99;advance(timed,.03,{x:100,y:0},()=>.1);
  assert.equal(timed.elapsed,60);assert.ok(timed.x>45);assert.deepEqual(advance(timed,.1,{x:1,y:0}),[]);
});
