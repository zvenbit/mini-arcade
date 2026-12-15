import test from 'node:test';
import assert from 'node:assert/strict';
import {start,move,grab,release} from '../games/swing/logic.js';
import {match,resolve,opponent} from '../games/shootout/logic.js';
import {crosses,cut} from '../games/fruitdash/logic.js';
import {run,row,dodge,runner,pose} from '../games/metro/logic.js';
import {randomFor} from '../games/shared/market-random.js';

test('squirrel can follow 40 successive vines and falls without another grab',()=>{
  const s=start();grab(s);
  for(let n=0;n<40;n++){
    for(let i=0;i<480&&!(s.angle>.14&&s.omega>0);i++)assert(!move(s,1/120));
    release(s);
    for(let i=0;i<20;i++)assert(!move(s,1/120));
    grab(s);
    for(let i=0;i<170&&s.mode==='fly';i++)assert(!move(s,1/120));
    assert.equal(s.i,n+1);
  }
  release(s);
  assert(Array.from({length:240},()=>move(s,1/120)).some(Boolean));
});
test('shootout resolves only after both kicks, including sudden death',()=>{
  const s=match();
  for(let i=0;i<10;i++)assert(!resolve(s,1,2));
  assert(!resolve(s,1,1));assert(resolve(s,2,3));assert.deepEqual(s.goals,[5,6]);
  const ai=opponent(false);
  assert.equal(new Set(ai.choices).size,2);assert(ai.choices.includes(ai.zone));
});
test('a fast swipe crosses both fruits once, including bonus melon',()=>{
  const a={x:0,y:0},b={x:300,y:300};
  const state={combo:0,score:0,remaining:12,fruit:[{k:7,x:120,y:120,r:40},{k:1,x:193,y:194,r:40}]};
  assert(!crosses(a,a,state.fruit[0]));
  cut(state,a,b);cut(state,b,a);
  assert.equal(state.score,30);assert.equal(state.remaining,14);
});
test('metro alternates feet and switches to distinct jump, landing and slide drawings',()=>{
  const s=runner(),frames=new Set();
  for(let i=0;i<75;i++){
    const p=pose(s);frames.add(p.frame+':'+p.mirror);
    run(s,1/120);
  }
  assert.equal(frames.size,8);
  dodge(s,'up');assert.equal(pose(s).frame,4);
  for(let i=0;i<45;i++)run(s,1/120);
  assert.equal(pose(s).frame,5);assert(pose(s).lift>180);
  for(let i=0;i<47;i++)run(s,1/120);
  assert.equal(pose(s).frame,6);
  dodge(s,'down');
  for(let i=0;i<20;i++)run(s,1/120);
  assert.equal(pose(s).frame,7);
});
test('all metro rows have a safe route and gates respect jump and slide',()=>{
  const rng=randomFor(27);
  for(let i=0;i<1000;i++)assert(row(i,rng).items.includes('coin'));
  for(const [item,dir,crash] of [['train','up',true],['high','down',false],['low','up',false],['low','down',true]]){
    const s=runner();s.waves=[{z:36,items:['coin',item,'coin']}];s.next=2;
    dodge(s,dir);let lost=false;
    for(let t=0;t<18;t++)lost ||=!!run(s,1/120);
    assert.equal(lost,crash);
  }
});
