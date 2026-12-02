import test from 'node:test';
import assert from 'node:assert/strict';
import {patrol,startWave,step,build} from '../games/bridgewatch/logic.js';
import {unpack,exposed,collect,undo} from '../games/pockettrio/logic.js';

test('all 50 guard posts survive five waves with a funded three-tower defense',()=>{
  const layouts = new Set();
  for (let level=1; level<=50; level++) {
    const s = patrol(level);
    layouts.add(JSON.stringify(s.map));
    assert.ok(build(s,0,'bolt')); assert.ok(build(s,1,'bolt'));
    while (s.phase==='build') {
      if (s.wave) {
        build(s,2,'frost');
        for (const id of [1,0,2,1,0,2]) build(s,id,'upgrade');
      }
      assert.ok(startWave(s));
      assert.equal(startWave(s),false);
      assert.equal(build(s,0,'sell'),false);
      for (let i=0; i<2000 && s.phase==='wave'; i++) step(s,.04);
      assert.notEqual(s.phase,'wave');
    }
    assert.equal(s.phase,'won','哨站 '+level);
    assert.equal(s.wave,5);
    assert.ok(s.wood>=0 && s.hearts>0);
  }
  assert.equal(layouts.size,50);
});

test('damage to camp, frost and construction refunds follow actual wave state',()=>{
  const s=patrol(1);
  assert.ok(build(s,0,'frost'));
  assert.equal(build(s,0,'upgrade'),false);
  assert.ok(build(s,0,'sell'));
  assert.equal(s.wood,7);
  assert.ok(build(s,0,'frost'));
  startWave(s);
  let slowed=false;
  for(let i=0;i<250;i++) {
    step(s,.03);
    if(s.enemies.some(e=>e.slow>0)) slowed=true;
  }
  assert.ok(slowed);
  const empty=patrol(3);
  startWave(empty);
  for(let i=0;i<1000 && empty.phase==='wave';i++)step(empty,.04);
  assert.equal(empty.phase,'lost');
});

test('all 50 layered boards have a complete legal seven-slot solution',()=>{
  const layouts=new Set();
  for(let level=1;level<=50;level++){
    const state=unpack(level);
    layouts.add(JSON.stringify(state.layout.tiles));
    const buried=state.layout.tiles.find(t=>t.above.length);
    assert.equal(collect(state,buried.id),false);
    for(const id of state.layout.witness){
      assert.ok(exposed(state.layout,state.removed,id));
      assert.ok(collect(state,id));
      assert.ok(state.tray.length<7);
    }
    assert.equal(state.phase,'won');
    assert.deepEqual(state.tray,[]);
  }
  assert.equal(layouts.size,50);
});

test('undo restores both matched objects and a full losing tray once',()=>{
  const s=unpack(4);
  for(const id of s.layout.witness){
    const prev=[...s.tray];
    if(collect(s,id)!=='match')continue;
    assert.ok(undo(s));assert.deepEqual(s.tray,prev);assert.ok(!s.removed.has(id));
    assert.equal(undo(s),false);
    break;
  }
  assert.ok(s.undoUsed);
  const level=unpack(50);
  for(let i=0;i<7;i++){
    const next=level.layout.tiles.find(t=>exposed(level.layout,level.removed,t.id) &&
      level.tray.filter(k=>k===t.kind).length<2);
    assert.ok(next);
    collect(level,next.id);
  }
  assert.equal(level.phase,'lost');assert.ok(undo(level));
  assert.equal(level.phase,'play');assert.equal(level.tray.length,6);
});

test('bolts reserve damage in flight and deal it once on contact',()=>{
  const s=patrol(1);
  build(s,0,'bolt');
  startWave(s);
  const dt=1/120;
  while (!s.bolts.length && s.phase==='wave' && s.sent<2) step(s,dt);
  assert.equal(s.bolts.length,1);
  const bolt=s.bolts[0], enemy=bolt.target;
  assert.equal(enemy.hp,enemy.maxHp);
  assert.equal(enemy.incoming,bolt.damage);
  assert.ok(bolt.endX>enemy.x);
  while (bolt.elapsed+dt<bolt.duration) {
    step(s,dt);
    assert.equal(enemy.hp,enemy.maxHp);
  }
  assert.equal(step(s,dt).filter(e=>e.type==='hit').length,1);
  assert.equal(enemy.hp,enemy.maxHp-bolt.damage);
  assert.equal(enemy.incoming,0);
  assert.equal(s.bolts.length,0);
  step(s,dt);
  assert.equal(enemy.hp,enemy.maxHp-bolt.damage);
});
