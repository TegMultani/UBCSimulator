import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createTerrain} from '../dist/terrain.js';

test('bilinear terrain uses metres and a common datum, clamps outer scenery',()=>{
  const t=createTerrain({bounds:[0,0,2,2],step:2,width:2,height:2,datum:100,elevations:[100,102,104,106]});
  assert.equal(t.heightAt(1,1),3);
  assert.equal(t.heightAt(2,2),6);
  assert.equal(t.heightAt(-1,0),0);
});
test('invalid or missing terrain fails instead of silently flattening campus',()=>{
  assert.throws(()=>createTerrain({}));
  assert.throws(()=>createTerrain({bounds:[0,0,2,2],step:2,width:2,height:2,datum:0,elevations:[0,1,NaN,2]}));
});
test('real DTM covers playable campus, is finite, nonflat and attributed',()=>{
  const d=JSON.parse(fs.readFileSync(new URL('../dist/terrain.json',import.meta.url)));
  const c=JSON.parse(fs.readFileSync(new URL('../dist/campus.json',import.meta.url)));
  const t=createTerrain(d);
  assert.match(d.source.url,/-dtm.tif$/);
  assert.equal(d.source.crs,'EPSG:3979');
  assert.equal(d.source.sha256.length,64);
  assert.ok(d.bounds[0]<=c.bounds[0]&&d.bounds[1]<=c.bounds[1]&&d.bounds[2]>=c.bounds[2]&&d.bounds[3]>=c.bounds[3]);
  assert.ok(Math.abs(t.heightAt(0,0))<.02);
  const h=[];for(let z=-220;z<=220;z+=10)for(let x=-210;x<=210;x+=10)h.push(t.heightAt(x,z));
  assert.ok(h.every(Number.isFinite));
  assert.ok(Math.max(...h)-Math.min(...h)>2);
});
