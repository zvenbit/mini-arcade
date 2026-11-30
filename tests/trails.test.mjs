import test from 'node:test';
import assert from 'node:assert/strict';
import {lanesFor,supported,advance,jump,riverCount} from '../games/raftcross/logic.js';
import {cluster,harvest,largest} from '../games/orchardpop/logic.js';
import {charts} from '../games/startrail/charts.js';
import {hint,usedEdges} from '../games/startrail/logic.js';
import {species,fight} from '../games/creekfishing/logic.js';

test('a rider stays on the same moving raft through its repeating offset',()=>{
  for(let stage=0;stage<riverCount;stage++){
    const lanes=lanesFor(stage);
    for(const [i,lane] of lanes.entries()){
      const rider={time:0,row:i+1,x:lane.offset};
      for(let j=0;j<120;j++){
        advance(rider,lanes,1/120);
        assert.ok(supported(rider.x,lane,rider.time));
      }
      const miss={x:lane.offset-lane.spacing/2,time:0,row:i};
      assert.equal(jump(miss,lanes,0,1),'water');
    }
    assert.equal(jump({x:50,row:5,time:1},lanes,0,1),'shore');
  }
});

test('harvest uses four neighbors, drops vertically then compacts empty columns',()=>{
  const before=[0,1,3,0,2,2,0,1,2];
  const group=cluster(before,3,3);
  assert.deepEqual(group.sort(),[0,3,6]);
  const shifted=harvest(before,3,group);
  assert.deepEqual(shifted.board,[1,3,null,2,2,null,1,2,null]);
  assert.deepEqual(shifted.origin,[1,2,null,4,5,null,7,8,null]);
  const next=harvest(shifted.board,3,largest(shifted.board,3));
  assert.deepEqual(next.board,[null,null,null,1,null,null,1,3,null]);
  assert.equal(cluster([0,1,1,0],2,0).length,1);
});

test('all fifty star charts use distinct lines and can be solved with on-screen hints',()=>{
  assert.equal(charts.length,50);
  for(const chart of charts){
    const pairs=chart.edges.map(([a,b])=>[Math.min(a,b),Math.max(a,b)].join('-'));
    assert.equal(new Set(pairs).size,pairs.length,chart.name);
    assert.equal(new Set(chart.edges.flat()).size,chart.points.length);
    const path=[];
    while(path.length<=chart.edges.length){
      const next=hint(chart,path);assert.ok(next>=0,chart.name);path.push(next);
    }
    assert.equal(new Set(usedEdges(chart,path)).size,chart.edges.length);
  }
});

test('each fish can be landed by releasing tension, and slack and overload can lose it',()=>{
  for(const fish of species){
    let holding=true,outcome='fight';
    const state={distance:.2,tension:.2,time:0};
    for(let i=0;i<1200&&outcome==='fight';i++){
      if(state.tension>.74)holding=false;
      if(state.tension<.37)holding=true;
      outcome=fight(state,fish,holding,1/60);
    }
    assert.equal(outcome,'catch');
    assert.equal(fight({distance:.3,tension:.999,time:0},fish,true,.05),'snap');
    assert.equal(fight({distance:.001,tension:.2,time:0},fish,false,.05),'escape');
  }
});

test('all fifty rivers allow a timed crossing with a complete landing between jumps',()=>{
  assert.equal(riverCount,50);
  function reachBank(state,lanes){
    for(let tick=0;tick<90;tick++){
      const trial={...state},result=jump(trial,lanes,0,1);
      if(result==='shore')return true;
      if(result==='safe'&&advance(trial,lanes,.24)&&reachBank(trial,lanes))return true;
      if(!advance(state,lanes,.08))break;
    }
    return false;
  }
  for(let n=0;n<riverCount;n++)assert.ok(reachBank({x:50,row:0,time:0},lanesFor(n)),'river '+(n+1));
});
