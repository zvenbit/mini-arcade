import test from 'node:test';
import assert from 'node:assert/strict';
import {machine,advance,release,posts,bat} from '../games/aurorapin/logic.js';
import {cabinet,lower,advance as moveClaw,setTarget} from '../games/ramenstand/logic.js';
import {ports} from '../games/harborslide/levels.js';
import {moves,moved,route,cleared} from '../games/harborslide/logic.js';
import {chart,closest} from '../games/valleybeat/logic.js';
test('pinball launch, bumper set, kick and drain',()=>{
 const s=machine();assert(release(s));assert(!release(s));
 for(let i=0;i<120;i++)advance(s,[false,false],1/180);assert.equal(s.mode,'play');
 for(const p of posts){Object.assign(s,{x:p.x,y:p.y-p.r-2,vx:0,vy:25});advance(s,[false,false],1/180);}
 assert.equal(s.points,300);assert(s.bonus>7.9);assert.equal(s.lit,0);
 const [x,y,ex,ey]=bat(true,0);Object.assign(s,{x:(x+ex)/2,y:(y+ey)/2-3,vx:0,vy:24});advance(s,[true,false],1/180);assert(s.vy<-20);
 for(let i=0;i<3;i++){s.mode='play';s.y=103;advance(s,[false,false],1/180);}
 assert.equal(s.mode,'over');assert(!release(s));
});
test('moving belt, suspended claw, bonus payout and last coin',()=>{
  const s=cabinet(()=>0);setTarget(s,200);assert.equal(s.targetX,90);
  const x=s.toys[0].x;moveClaw(s,.1);assert(s.toys[0].x>x);
  s.coins=1;s.featured=s.toys[0].kind;
  // Lead the moving toy by the travel time of the descending claw.
  s.x=s.toys[0].x+6.4*(69-23)/58-s.swing;
  assert(lower(s));assert(!lower(s));assert.equal(s.coins,0);
  const events=[];
  for(let i=0;i<600&&s.phase!=='over';i++){const e=moveClaw(s,1/120);if(e)events.push(e);}
  assert.deepEqual(events,['grab','bonus']);assert.equal(s.caught,1);assert.equal(s.points,200);
  assert.equal(s.phase,'over');assert(!lower(s));
});
test('an empty grab costs one coin and returns the controls',()=>{
  const s=cabinet(()=>0);s.toys.forEach(t=>t.x=82);lower(s);
  for(let i=0;i<300;i++)moveClaw(s,1/120);
  assert.equal(s.phase,'aim');assert.equal(s.coins,4);assert.equal(s.points,0);
});
test('all 50 distinct harbor maps have replayable shortest routes and graduated difficulty',()=>{
 assert.equal(ports.length,50);assert.equal(new Set(ports.map(JSON.stringify)).size,50);
 for(const [i,[boats,start,par]] of ports.entries()){
   let p=start;const solution=route(boats,p);assert.equal(solution.length,par);assert(!cleared(p));
   for(const m of solution){assert(moves(boats,p).some(x=>String(x)===String(m)));p=moved(p,m);}
   assert(cleared(p));if(i)assert(par>=ports[i-1][2]);
 }
});
test('all 50 scores can be performed, including late offbeats and chords',()=>{
 const patterns=new Set();
 for(let i=0;i<50;i++){const {notes,beat,end}=chart(i);
  patterns.add(notes.map(n=>Math.round(n.time/beat*2)+':'+n.lane).join(','));
  for(const [j,n] of notes.entries()){assert(n.time<end);assert.equal(closest(notes,n.time,n.lane),j);n.state='hit';assert.equal(closest(notes,n.time,n.lane),-1);}
 }
 assert.equal(patterns.size,50);const last=chart(49);
 assert(last.notes.some((n,i)=>i&&last.notes[i-1].time===n.time));assert(last.notes.some(n=>Math.abs(n.time/last.beat-Math.round(n.time/last.beat))>.45));
});
