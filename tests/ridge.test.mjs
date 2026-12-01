import test from 'node:test';
import assert from 'node:assert/strict';
import {valley,region,bestColor,paint} from '../games/valleydye/logic.js';
import {routes} from '../games/jadepeg/levels.js';
import {opening,jump,jumps,center} from '../games/jadepeg/logic.js';
import {basket,advanceShot} from '../games/acornhoops/logic.js';
import {newRun,advance,steer,skierY} from '../games/pineslalom/logic.js';

test('all 50 distinct valleys can be flooded within their displayed budget',()=>{
  const maps=new Set();
  for(let i=0;i<50;i++){
    const {size,board,budget}=valley(i);maps.add(board.join(''));
    let state=board;
    for(let step=0;step<budget&&region(state,size).size<board.length;step++){
      state=paint(state,size,bestColor(state,size));
    }
    assert.equal(region(state,size).size,board.length);
  }
  assert.equal(maps.size,50);
  assert.deepEqual([...region([2,1,2,2],2)].sort(),[0,2,3]);
  assert.equal(region([2,1,1,2],2).size,1);
});

test('all fifty distinct peg positions have legal jumps to the gold center',()=>{
  const positions=new Set();
  for(const route of routes){
    let board=opening(route);
    positions.add([...board].sort((a,b)=>a-b).join(','));
    for(const index of route.toReversed()){
      board=jump(board,jumps[index]);assert.ok(board);
    }
    assert.deepEqual([...board],[center]);
  }
  assert.equal(routes.length,50);assert.equal(positions.size,50);
});

test('all ten baskets can be scored on keyboard settings and require descending entry',()=>{
  for(let i=0;i<10;i++){
    let made=false;
    for(let angle=32;angle<=82&&!made;angle+=2){
      for(let power=52;power<=112&&!made;power+=3){
        const shot={angle,power,time:0};
        let result='flight';
        while(result==='flight')result=advanceShot(shot,1/120,basket(i));
        made=result==='basket';
      }
    }
    assert.ok(made,'basket '+i);
  }
  assert.equal(advanceShot({angle:60,power:85,time:0},.05,{x:17,y:80,half:8}),'flight');
});

test('slalom gates score once, steering reaches successive gates and three misses end a run',()=>{
  const run=newRun();
  for(let i=0;i<9000&&run.passed<50;i++){
    steer(run,run.gates.find(g=>g.y<skierY)?.x??run.x);
    advance(run,1/60,()=>i%2?.05:.96);
  }
  assert.equal(run.passed,50);assert.equal(run.missed,0);
  const missed=newRun();steer(missed,0);
  for(let i=0;i<900;i++)advance(missed,1/60,()=>.5);
  assert.equal(missed.missed,3);assert.equal(missed.passed,0);assert.equal(missed.x,7);
});
