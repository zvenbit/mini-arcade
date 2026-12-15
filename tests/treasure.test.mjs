import test from 'node:test';
import assert from 'node:assert/strict';
import {deal,free,pair} from '../games/tilepair/logic.js';
import {find,puzzle} from '../games/spotter/logic.js';
import {city,consume,rivalStep} from '../games/vortex/logic.js';
import {levelData,dig,advance} from '../games/sandflow/logic.js';

test('50 mahjong deals can be cleared without exposing a covered tile',()=>{
  const seen=new Set();
  for(let level=1;level<=50;level++){
    const {board}=deal(level);
    seen.add(JSON.stringify(board));
    assert(board.every(t=>t.face>=0&&t.face<34));
    assert.equal(new Set(board.map(t=>t.face)).size,board.length/2);
    while(board.some(t=>!t.gone)){
      const [a,b]=pair(board);
      assert(a&&b&&a!==b&&a.face===b.face);
      assert(free(board,a)&&free(board,b));
      a.gone=b.gone=true;
    }
  }
  assert.equal(seen.size,50);
});
test('50 spotter layouts each have five distinct targets with no double scoring',()=>{
  const seen=new Set();
  for(let level=1;level<=50;level++){
    const {scene,items}=puzzle(level);
    seen.add(JSON.stringify([scene,items]));
    assert.equal(items.filter(p=>p.different).length,5);
    for(const p of items){
      if(p.different){
        assert(p.variant>=0&&p.variant<=3);
        if(p.variant===1)assert(p.other!==p.icon&&p.other!=null);
        assert.equal(find(items,p.x,p.y),p);p.found=true;
      }
      assert.equal(find(items,p.x,p.y),undefined);
    }
  }
  assert.equal(seen.size,50);
});
test('hole grows from street props to buildings without an impossible size gap',()=>{
  for(let seed=0;seed<200;seed++){
    const s=city(seed);
    for(let i=0;i<60&&s.objects.length;i++){
      const p=s.objects.find(o=>o.r<=s.r);assert(p);
      s.x=p.x;s.y=p.y;
      for(let j=0;j<36;j++)consume(s,1/120,()=>{});
    }
    assert.equal(s.count,60);assert(s.score>0);
  }
});
test('vortex traffic moves, rival telegraphs before dashing and can be caught after a dodge',()=>{
  const s=city(5);
  const car=s.objects.find(p=>p.axis),before=car[car.axis];
  consume(s,.01,()=>{});assert.notEqual(car[car.axis],before);
  const r=s.rival;r.x=100;r.y=360;r.time=0;
  assert.equal(rivalStep(s,.01),'aim');
  s.y=630;
  for(let i=0;i<180;i++)rivalStep(s,1/120);
  assert.equal(r.mode,'gold');assert.equal(r.y,360);
  s.x=r.x;s.y=r.y;
  assert.equal(rivalStep(s,.01),'catch');
  assert.equal(s.score,120);assert.equal(r.mode,'away');
});
test('a collision costs three seconds once and cannot give a catch bonus',()=>{
  const s=city(17);s.x=s.rival.x;s.y=s.rival.y;
  assert.equal(rivalStep(s,.01),'hit');
  for(let i=0;i<100;i++)rivalStep(s,1/120);
  assert.equal(s.remaining,57);assert.equal(s.score,0);
});
test('all 50 sand routes deliver every ball through the actual sand and moving obstacles',()=>{
  const seen=new Set();
  for(let level=1;level<=50;level++){
    const s=levelData(level),count=s.balls.length;
    seen.add(JSON.stringify(s.routes));
    for(const path of s.routes)for(let j=1;j<path.length;j++)dig(s,path[j-1],path[j]);
    s.running=true;
    for(let i=0;i<1200&&s.balls.length&&!s.missed;i++)advance(s,1/120);
    assert.equal(s.received,count,'level '+level);assert(!s.missed);
  }
  assert.equal(seen.size,50);
});
test('undug sand holds balls and incorrect exits fail',()=>{
  const s=levelData(1);s.running=true;
  for(let i=0;i<200;i++)advance(s,1/120);
  assert(s.balls.every(p=>p.y<104));assert.equal(s.received,0);
  s.balls[0].x=10;s.balls[0].y=645;advance(s,1/120);assert(s.missed);
});
