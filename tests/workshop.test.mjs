import test from 'node:test';
import assert from 'node:assert/strict';
import {levels} from '../games/forestogram/levels.js';
import {puzzle,deduce,complete} from '../games/forestogram/logic.js';
import {position,aim,opening,attach,trajectory,addRow,crossed} from '../games/beadcode/logic.js';
import {adjacent,matches,exchange,findMove,fresh,refill,reshuffle} from '../games/gemwork/logic.js';
import {site,launch,step} from '../games/moonlander/logic.js';

test('50 distinct stitchbook pages can all be solved by row and column deductions',()=>{
  assert.equal(levels.length,50);
  assert.equal(new Set(levels.map(x=>x.rows.join('|'))).size,50);
  levels.forEach(({rows},i)=>{
    assert(rows.every(row=>row.length===rows.length&&/^[01]+$/.test(row)));
    const p=puzzle(i),cells=p.initial.slice();
    assert(!complete(cells,p.solution));
    assert(deduce(p.lines,cells));assert.deepEqual(cells,p.solution);assert(complete(cells,p.solution));
  });
});
test('bubble groups use six neighbors and detached clusters fall',()=>{
  const board=new Map([[1,1],[11,1],[21,2],[40,3]]);
  const result=attach(board,0,10,1);
  assert.deepEqual(result.popped.sort((a,b)=>a-b),[1,10,11]);
  assert.deepEqual(result.fallen.sort((a,b)=>a-b),[21,40]);assert.equal(result.board.size,0);
  assert.equal(board.size,4);
  const separate=attach(new Map([[2,1],[3,0]]),0,13,1);
  assert.equal(separate.popped.length,0);
});
test('bubble shots can bank and always attach to an empty slot in the opening',()=>{
  for(const phase of [0,1]){
    const seed=opening(),board=phase?addRow(seed,0).board:seed;
    for(let a=-70;a<=70;a++){
      const route=trajectory(board,phase,a);assert(Number.isInteger(route.cell));assert(!board.has(route.cell));
    }
  }
  assert(trajectory(new Map(),0,65).points.length>2);assert.equal(aim(50,10),0);
});
test('pressure preserves hex alignment, alternating top widths, and checks the line',()=>{
  const board=new Map([[32,2]]),original=position(32,0);
  const a=addRow(board,0),b=addRow(a.board,a.phase);
  assert.equal(position(42,a.phase).x,original.x);assert.equal(position(52,b.phase).x,original.x);
  assert.equal(a.board.size,10);assert.equal(b.board.size,20);
  assert(!crossed(new Map([[70,2]]),0));assert(crossed(new Map([[80,2]]),0));
});
test('fruit trays open stable and playable, exchanges do not wrap or mutate',()=>{
  for(let i=0;i<100;i++){
    const board=fresh(i%2?Math.random:()=>i/100),original=board.slice();
    assert.equal(matches(board).size,0);
    const move=findMove(board);assert(move);assert(matches(exchange(board,...move)).size>=3);
    assert.deepEqual(board,original);assert.equal(exchange(board,6,7),null);
  }
  assert(!adjacent(-1,0));
});
test('refill preserves surviving order, and stale layouts are made playable',()=>{
  const board=Array.from({length:49},(_,i)=>i),{board:next,falls}=refill(board,new Set([7,28]),()=>0);
  assert.deepEqual(next.filter((_,i)=>i%7===0),[0,0,0,14,21,35,42]);
  assert.equal(falls[14],2);
  const stable=reshuffle(Array(49).fill(0),()=>.25);
  assert(!matches(stable).size&&findMove(stable));
});
test('all 50 landing sites reachable under ordinary controls with fuel to spare',()=>{
  for(let i=0;i<50;i++){
    const target=site(i),c=launch(target);
    for(let t=0;t<3600&&!c.result;t++){
      const vx=Math.max(-8,Math.min(8,(target.pad-c.x)*.85));
      const vy=Math.min(13,2.5+(target.ground-c.y)*.22);
      step(c,target,{left:c.vx>vx+.15,right:c.vx<vx-.15,up:c.vy>vy},1/60);
    }
    assert.equal(c.result,'landed','site '+(i+1));assert(c.fuel>0);
  }
});
test('lander enforces speed, platform and fuel constraints',()=>{
  const t=site(0),released={up:false,left:false,right:false};
  for(const [props,result] of [[{vy:12},'fast'],[{vx:8,vy:1},'fast'],[{x:4,vy:1},'miss']]){
    const c={...launch(t),y:t.ground,...props};step(c,t,released,.016);assert.equal(c.result,result);
  }
  const c={...launch(t),fuel:0};step(c,t,{...released,up:true},.1);assert(c.vy>0&&!c.engine);
});
