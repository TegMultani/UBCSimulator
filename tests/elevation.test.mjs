import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWalkingTerrain, gardenWorld, isOverlookApron, overlookPaving, overlookSpawn } from '../dist/library-garden.js';
import { createNavigator } from '../dist/navigation.js';
import { makeSegmentAllowed } from '../dist/navigation-geometry.js';

const read = file => readFileSync(new URL('../dist/' + file, import.meta.url));
const grid = JSON.parse(read('elevation.json'));
const raster = read('elevation.bin');
grid.heights = Float32Array.from({ length: raster.length / 2 }, (_, i) => raster.readInt16LE(i * 2) / 100);
const terrain = createWalkingTerrain(grid);

test('the overlook spawns above two lower garden levels and its rail blocks crossing', () => {
  assert.equal(grid.heights.length, grid.cols * grid.rows);
  const upper = terrain.heightAt(...overlookSpawn);
  const middle = terrain.heightAt(...gardenWorld(924, 907));
  const lower = terrain.heightAt(...gardenWorld(925, 762));
  assert.ok(Math.abs(upper - middle - 4.82) < .12);
  assert.ok(lower < middle - 3.5);
  const before = gardenWorld(924, 955), rail = gardenWorld(924, 952.5);
  assert.equal(terrain.canStep(...before, ...rail), false);
  assert.equal(terrain.crossesOverlook(before, gardenWorld(924, 945)), true);
});

test('each side stair connects to the terrain at both ends', () => {
  for (const stair of terrain.stairs) {
    const point = offset => gardenWorld(stair.start + offset * stair.direction, stair.v);
    const end = Math.abs(stair.end - stair.start);
    for (let i = -20; i < end + 20; i += .5) {
      assert.ok(terrain.canStep(...point(i), ...point(i + .5)), `stair near plan coordinate ${stair.start}, offset ${i}`);
    }
  }
});

test('selecting a destination at the rail yields a route around the overlook', () => {
  const campus = JSON.parse(read('campus.json'));
  const data = JSON.parse(read('navigation.json'));
  campus.hard.push({ polygons: [overlookPaving] });
  const segmentAllowed = makeSegmentAllowed(campus, data);
  const crosses = terrain.crossesOverlook;
  const navigator = createNavigator(data, (a,b) => !crosses(a,b) && segmentAllowed(a,b), {
    edgeAllowed: (a,b) => !crosses(a,b),
    attachmentRadius: p => isOverlookApron(p) ? 17 : 12
  });
  const nearRail = gardenWorld(924, 957);
  for(const destination of data.destinations){
    const route = navigator.select(destination.id, nearRail);
    assert.equal(route.status, 'routing');
    assert.ok(route.points.slice(1).every((p,i) => !crosses(route.points[i],p)));
  }
});
