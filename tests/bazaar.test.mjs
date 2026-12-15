import test from 'node:test';
import assert from 'node:assert/strict';
import {shelves,swap,hint} from '../games/shelf/logic.js';
import {chain,links,rotate} from '../games/rings/logic.js';
import {weave,nextColumn,pull,solution} from '../games/yarn/logic.js';
import {step,fruit} from '../games/melon/logic.js';

for(const [name,make,solve] of [
  ['shelves',shelves,a=>{
    for(let t=0;hint(a).length&&t<30;t++)swap(a,...hint(a));
    assert(a.every(v=>v===-1));
  }],
  ['rings',chain,a=>{
    for(let t=0;a.some(r=>!r.gone)&&t<80;t++){
      const i=a.findIndex(r=>!r.gone&&links(a,r).length===1);
      assert(i>=0);rotate(a,i);
    }
    assert(a.every(r=>r.gone));
  }],
  ['yarn',weave,s=>{
    assert(solution(s).stores>=1);
    const cells=s.plan.flatMap(p=>p.cells);
    assert.equal(cells.length,new Set(cells).size);
    assert(cells.every(c=>c>=0&&c<81));
    while(s.index<s.plan.length)assert(pull(s,nextColumn(s)));
    assert.deepEqual(s.held,[]);assert(s.stacks.every(a=>!a.length));
  }]
])test(name+' has 50 distinct solvable boards',()=>{
  const seen=new Set();
  for(let level=1;level<=50;level++){
    const board=make(level);seen.add(JSON.stringify(board));solve(board);
  }
  assert.equal(seen.size,50);
});

test('fruit merges once, settles and only a persistent overflow ends the game',()=>{
  const s={items:[fruit(0,350,200),fruit(0,370,200)],score:0,danger:0};
  for(let t=0;t<240;t++)step(s,1/120,()=>{});
  assert.equal(s.score,2);assert.equal(s.items.length,1);
  assert.equal(s.items[0].y,656);assert.equal(s.danger,0);
  s.items=[fruit(8,250,556),fruit(8,250,300),fruit(8,250,44)];
  for(let t=0;t<360;t++)step(s,1/120,()=>{});
  assert(s.danger>2);
});
