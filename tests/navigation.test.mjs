import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createNavigator} from '../dist/navigation.js';
import {makeSegmentAllowed} from '../dist/navigation-geometry.js';

const data = {
  nodes: [[0,0],[20,0],[20,20],[100,100],[110,100]].map((point,id)=>({id,point})),
  edges: [{from:0,to:1,length:20},{from:1,to:2,length:20},{from:3,to:4,length:10}],
  destinations:[{id:'A',status:'available',approachPoint:[20,20],approachEdge:1},
                {id:'B',status:'available',approachPoint:[110,100],approachEdge:2}]
};
test('follows mapped corners and measures route distance',()=>{
  const nav=createNavigator(data,()=>true);
  nav.select('A',[0,0]);
  assert.equal(nav.getState().status,'routing');
  assert.equal(nav.getState().remainingMetres,40);
  assert.deepEqual(nav.getState().points,[[0,0],[20,0],[20,20]]);
});
test('disconnected and unknown destinations fail without a fabricated route',()=>{
  const nav=createNavigator(data,()=>true);
  nav.select('B',[0,0]); assert.equal(nav.getState().status,'unavailable');
  nav.select('missing',[0,0]); assert.equal(nav.getState().status,'unavailable');
});
test('crossing disconnected paths cannot transfer to the target component',()=>{
  const graph={nodes:[[-10,0],[10,0],[0,-10],[0,10]].map((point,id)=>({id,point})),
    edges:[{from:0,to:1,length:20},{from:2,to:3,length:20}],
    destinations:[{id:'A',status:'available',approachPoint:[0,10],approachEdge:1}]};
  const nav=createNavigator(graph,()=>true);
  nav.select('A',[-5,0]); assert.equal(nav.getState().status,'unavailable');
  nav.update([0,0]); assert.equal(nav.getState().status,'unavailable');
  nav.select('A',[0,0]); assert.equal(nav.getState().status,'unavailable');
});
test('arrival cannot jump from a nearby disconnected parallel path',()=>{
  const graph={nodes:[[0,0],[20,0],[0,2],[20,2]].map((point,id)=>({id,point})),
    edges:[{from:0,to:1,length:20},{from:2,to:3,length:20}],
    destinations:[{id:'A',status:'available',approachPoint:[20,2],approachEdge:1}]};
  const nav=createNavigator(graph,()=>true);nav.select('A',[20,0]);
  assert.equal(nav.getState().status,'unavailable');
});
test('blocked attachment and wall-separated arrival are rejected',()=>{
  const nav=createNavigator(data,()=>false);
  nav.select('A',[20,19]); assert.equal(nav.getState().status,'unavailable');
});
test('deviation recovers and clear resets all navigation',()=>{
  const nav=createNavigator(data,()=>true);
  nav.select('A',[0,0]); nav.update([90,0]);
  assert.equal(nav.getState().status,'unavailable');
  nav.update([20,10]); assert.equal(nav.getState().remainingMetres,10);
  nav.update([20,19]); assert.equal(nav.getState().status,'arrived');
  nav.update([20,19]); assert.equal(nav.getState().status,'arrived');
  nav.clear(); assert.equal(nav.getState().status,'idle');
  assert.equal(nav.getState().destinationId,null);
});
test('a narrow obstacle blocks the entire connector; lawn is not pavement',()=>{
  const poly=(x1,y1,x2,y2)=>[[[[x1,y1],[x2,y1],[x2,y2],[x1,y2],[x1,y1]]]];
  const campus={bounds:[-20,-20,20,20],buildings:[{polygons:poly(4,-1,4.05,1)}],water:[],trees:[],hard:[{polygons:poly(-10,-2,10,2)}]};
  const allowed=makeSegmentAllowed(campus);
  assert.equal(allowed([0,0],[8,0]),false);
  assert.equal(allowed([0,0],[2,0]),true);
  assert.equal(allowed([0,5],[2,5]),false);
});
const campus=JSON.parse(fs.readFileSync(new URL('../dist/campus.json',import.meta.url)));
const real=JSON.parse(fs.readFileSync(new URL('../dist/navigation.json',import.meta.url)));
for(const dest of real.destinations){
  test(`real mapped route from spawn to ${dest.id} and exterior arrival`,()=>{
    const nav=createNavigator(real,makeSegmentAllowed(campus,real));
    nav.select(dest.id,[-68,42]);
    assert.equal(nav.getState().status,'routing',JSON.stringify(nav.getState()));
    const points=nav.getState().points;
    assert.ok(nav.getState().remainingMetres >= Math.hypot(dest.approachPoint[0]+68,dest.approachPoint[1]-42)-.1);
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],steps=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2));
      for(let j=0;j<=steps;j++){
        const p=[a[0]+(b[0]-a[0])*j/steps,a[1]+(b[1]-a[1])*j/steps];
        nav.update(p);
        assert.notEqual(nav.getState().status,'unavailable',`Route lost at ${p}`);
      }
    }
    nav.update(dest.approachPoint);
    assert.equal(nav.getState().status,'arrived');
    assert.ok(points.length>1);
  });
  for(const origin of real.destinations.filter(d=>d.id!==dest.id)){
    test(`real connected route ${origin.id} to ${dest.id}`,()=>{
      const nav=createNavigator(real,makeSegmentAllowed(campus,real));
      nav.select(dest.id,origin.approachPoint);
      assert.equal(nav.getState().status,'routing');
    });
  }
}
