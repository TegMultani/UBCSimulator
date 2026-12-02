import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWalkingTerrain, gardenWorld, isOverlookApron, overlookPaving, overlookSpawn } from '../dist/library-garden.js';
import { createNavigator } from '../dist/navigation.js';
import { makeSegmentAllowed } from '../dist/navigation-geometry.js';
import { nestPlazaWorld } from '../dist/nest-plaza.js';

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

test('the IKB to Nest route crosses the old map edge on walkable terrain and reaches the plaza', () => {
  const campus = JSON.parse(read('campus.json'));
  const data = JSON.parse(read('navigation.json'));
  const segmentAllowed = makeSegmentAllowed(campus, data);
  const nav = createNavigator(data, segmentAllowed);
  const ikb = data.destinations.find(destination => destination.id === 'IBLC');
  const nest = data.destinations.find(destination => destination.id === 'NEST');
  const route = nav.select(nest.id, ikb.approachPoint);
  assert.equal(route.status, 'routing');
  assert.ok(route.points[0][0] < 215 && route.points.at(-1)[0] > 215);
  assert.ok(route.points.at(-1)[0] < grid.x + grid.cols - 1);
  for (let i = 1; i < route.points.length; i++) {
    const a = route.points[i - 1];
    const b = route.points[i];
    assert.ok(segmentAllowed(a, b), `Blocked route segment ${a} to ${b}`);
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .15);
    let previous = a;
    for (let step = 1; step <= steps; step++) {
      const current = a.map((value, axis) => value + (b[axis] - value) * step / steps);
      assert.ok(terrain.canStep(...previous, ...current), `Impassable grade near ${current}`);
      previous = current;
    }
  }
  assert.equal(nav.update(nest.approachPoint).status, 'arrived');
});

test('the Nest stairs connect the plaza to the entrance beside the handrails', () => {
  const samples = Array.from({ length: 81 }, (_, i) => nestPlazaWorld(16, 9 - i * .1));
  for (let i = 1; i < samples.length; i++) {
    assert.ok(terrain.canStep(...samples[i - 1], ...samples[i]), `Blocked stair tread ${i}`);
  }
  assert.ok(terrain.heightAt(...samples.at(-1)) - terrain.heightAt(...samples[0]) > .45);
  const rail = nestPlazaWorld(20.85, 5.5);
  assert.equal(terrain.isBarrier(...rail), true);
  assert.equal(terrain.isBarrier(...nestPlazaWorld(16, 5.5)), false);
});
