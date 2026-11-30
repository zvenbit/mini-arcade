import test from 'node:test';
import assert from 'node:assert/strict';
import {land} from '../games/cloudtower/logic.js';
import {rack,roll,step} from '../games/bowling/logic.js';
import {drawList,scenes} from '../games/camphunt/scenes.js';
import {levels} from '../games/islandbridges/levels.js';
import {lanes,connected,crosses,nextBridge} from '../games/islandbridges/logic.js';

test('tower snaps only near aligned edges and crops either side',()=>{
  const base={x:30,width:20};
  assert.deepEqual(land(base,{x:31,width:20}),{...base,perfect:true});
  assert.equal(land(base,{x:24,width:20}).width,14);
  assert.deepEqual(land(base,{x:38,width:20}),{x:38,width:12,perfect:false});
  assert.equal(land(base,{x:51,width:20}).width,0);
});

test('all scenes draw four distinct targets and vary the next checklist',()=>{
  for(const {items} of scenes){
    let previous=[];
    for(let i=0;i<50;i++){
      const list=drawList(items,previous);
      assert.equal(new Set(list).size,4);
      assert.ok(list.some(item=>!previous.includes(item)));
      assert.ok(list.every(item=>items[item]));
      previous=list;
    }
  }
});

test('a pocket shot can topple all ten via collisions while a gutter ball misses',()=>{
  function knocked(x,angle){
    const pins=rack(),ball=roll(x,angle,140);
    for(let i=0;i<650;i++)step(ball,pins,1/360);
    return pins.filter(pin=>pin.down).length;
  }
  assert.equal(knocked(30,9),10);
  assert.equal(knocked(12,-20),0);
});

test('a new bridge cannot cross an existing one',()=>{
  const islands=[[1,0,2],[0,1,2],[2,1,2],[1,2,2]];
  const edges=lanes(islands);
  assert.equal(edges.length,2);
  assert.equal(nextBridge(islands,edges,[1,0],1),0);
  assert.equal(nextBridge(islands,edges,[1,0],0),2);
  assert.equal(nextBridge(islands,edges,[2,0],0),0);
});

function countSolutions(islands){
  const edges=lanes(islands),remaining=islands.map(p=>p[2]),values=edges.map(()=>0);
  const room=remaining.map((_,i)=>2*edges.filter(e=>e.a===i||e.b===i).length);
  function visit(index){
    if(index===edges.length)return Number(remaining.every(n=>n===0)&&connected(islands.length,edges,values));
    const edge=edges[index],{a,b}=edge;
    const blocked=edges.slice(0,index).some((other,j)=>values[j]&&crosses(islands,edge,other));
    const max=blocked?0:Math.min(2,remaining[a],remaining[b]);
    room[a]-=2;room[b]-=2;
    let count=0;
    for(let n=0;n<=max&&count<2;n++){
      values[index]=n;remaining[a]-=n;remaining[b]-=n;
      if(remaining[a]<=room[a]&&remaining[b]<=room[b])count+=visit(index+1);
      remaining[a]+=n;remaining[b]+=n;
    }
    room[a]+=2;room[b]+=2;values[index]=0;
    return count;
  }
  return visit(0);
}
test('every island chart has exactly one connected noncrossing solution',()=>{
  assert.equal(levels.length,50);
  levels.forEach((islands,i)=>assert.equal(countSolutions(islands),1,'chart '+(i+1)));
});

test('all 55 checklists have distinct, available targets inside their scene',async()=>{
  const {missions}=await import('../games/camphunt/scenes.js');
  assert.equal(missions.length,55);
  assert.equal(new Set(missions.map(([scene,items])=>scene+':'+[...items].sort().join(','))).size,missions.length);
  for(const [scene,targets] of missions){
    assert.equal(new Set(targets).size,targets.length);
    for(const item of targets){
      const [,x,y,w,h]=scenes[scene].items[item];
      assert.ok(x-w/2>=0&&x+w/2<=100&&y-h/2>=0&&y+h/2<=100);
    }
  }
});

test('each of fifty marble tables admits a playable shot into the pocket',async()=>{
  const {courses,step}=await import('../games/marbles/logic.js');
  const {readFileSync}=await import('node:fs');
  const shots=JSON.parse(readFileSync(new URL('./marbles-shots.json',import.meta.url),'utf8'));
  assert.equal(courses.length,50);assert.equal(shots.length,courses.length);
  for(const [i,course] of courses.entries()){
    const [degrees,power]=shots[i],[x,y]=course[0],angle=degrees*Math.PI/180;
    const ball={x,y,vx:Math.cos(angle)*power*1.25,vy:Math.sin(angle)*power*1.25};
    let pocket=false;
    for(let t=0;t<1450&&!pocket;t++)pocket=step(ball,course,1/360)==='pocket';
    assert.ok(pocket,'table '+(i+1));
  }
});
