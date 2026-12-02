// Local frame of the Nest's mapped west façade. Positive z points into the plaza.
const origin = [256.6376, 105.8962];
const yaw = Math.atan2(-.882, .471);
const cos = Math.cos(yaw), sin = Math.sin(yaw);

export function nestPlazaWorld(x, z) {
  return [origin[0] + cos * x + sin * z, origin[1] - sin * x + cos * z];
}

function local(x, z) {
  const dx = x - origin[0], dz = z - origin[1];
  return [cos * dx - sin * dz, sin * dx + cos * dz];
}

// Approximate the four risers and their diagonal return from the plaza photos.
// Heights are metres relative to the terrain datum of 85 m.
const left = 9.8, bend = 21.9, right = 27.3;
const landing = 1.64, riser = .145, tread = .70;
const lip = 4.4, count = 4;
const handrails = [10.15, 20.85, 26.75];
const lightStandard = [30, 28];
const turn = x => Math.max(0, x - bend) * .75;

function stairHeight(x, z) {
  if (x <= left || x >= right || z < -.6) return null;
  const offset = z - lip - turn(x);
  if (offset >= count * tread) return null;
  return landing - Math.max(0, Math.ceil(offset / tread)) * riser;
}

export function nestPlazaSurface(x, z, ground) {
  return stairHeight(...local(x, z)) ?? ground;
}

export function lowerUnderNestStairs(x, z, ground) {
  if (x < 245 || x > 280 || z < 105 || z > 145) return ground;
  const [u, v] = local(x, z);
  const height = stairHeight(u, v);
  if (height === null) return ground;
  const inset = Math.min(u - left, right - u, v + .6, lip + turn(u) + count * tread - v);
  return Math.min(ground, height - Math.min(inset * .4, .23));
}

export function onNestSteps(x, z) {
  const [u, v] = local(x, z);
  return u > left - .4 && u < right + .4 && v > 0 && v < lip + turn(u) + count * tread + .6;
}

export function hitsNestPlazaFeature(x, z) {
  const [u, v] = local(x, z);
  const offset = v - lip - turn(u);
  return Math.hypot(u - lightStandard[0], v - lightStandard[1]) < .28 ||
    (offset > -.75 && offset < count * tread + .15 && handrails.some(rail => Math.abs(u - rail) < .18));
}

export function isPlazaCherry(x, z, name) {
  const [u, v] = local(x, z);
  return u > -23 && u < 65 && v > 5 && v < 43 && /cherry/i.test(name);
}

export function addNestPlaza(T, scene, ground) {
  const group = new T.Group();
  group.name = 'Nest plaza entrance steps';
  group.position.set(origin[0], 0, origin[1]);
  group.rotation.y = yaw;
  scene.add(group);
  const concrete = new T.MeshStandardMaterial({ color: '#949892', roughness: .91 });
  const stone = new T.MeshStandardMaterial({ color: '#a2a6a0', roughness: .9 });
  const steel = new T.MeshStandardMaterial({ color: '#aeb8b7', metalness: .42, roughness: .46 });
  const shaft = new T.CylinderGeometry(.024, .024, 1, 8);
  const up = new T.Vector3(0, 1, 0);
  function add(geometry, material) {
    const mesh = new T.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  function tube(a, b) {
    const from = new T.Vector3(...a), to = new T.Vector3(...b);
    const vector = to.clone().sub(from);
    const mesh = add(shaft, steel);
    mesh.position.copy(from).lerp(to, .5);
    mesh.scale.y = vector.length();
    mesh.quaternion.setFromUnitVectors(up, vector.normalize());
  }
  const bottom = .73;
  for (let step = count; step >= 0; step--) {
    const height = landing - step * riser;
    const front = lip + step * tread;
    const boundary = [[left, -.65], [right, -.65], [right, front + turn(right)], [bend, front], [left, front]];
    const outline = new T.Shape(boundary.map(([x, z]) => new T.Vector2(x, -z)));
    const mesh = add(new T.ExtrudeGeometry(outline, { depth: height - bottom, bevelEnabled: false }), [stone, concrete]);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = bottom;
  }
  for (const x of handrails) {
    const top = lip + turn(x);
    const points = [[x, landing + .89, top - .65], [x, landing + .89, top],
      [x, landing + .89 - count * riser, top + count * tread],
      [x, landing + .89 - count * riser, top + count * tread + .2]];
    for (let i = 1; i < points.length; i++) tube(points[i - 1], points[i]);
    for (const [px, y, pz] of [points[0], points[2]]) tube([px, y - .91, pz], [px, y, pz]);
  }

  // The high light standard breaks up the open square without blocking the walk.
  const [localX, localZ] = lightStandard;
  const [x, z] = nestPlazaWorld(localX, localZ);
  const pole = add(new T.CylinderGeometry(.105, .16, 9.2, 10), new T.MeshStandardMaterial({ color: '#515958' }));
  pole.position.set(localX, ground(x, z) + 4.6, localZ);
  const head = add(new T.BoxGeometry(.49, .22, .31), pole.material);
  head.position.set(localX + .25, ground(x, z) + 8.85, localZ + .07);
  head.rotation.z = -.27;

  // Low curved seat edges follow the Knoll's grade beside the atrium.
  const segments = 17, terraces = 3;
  const edging = new T.InstancedMesh(new T.BoxGeometry(), stone, segments * terraces);
  const marker = new T.Object3D();
  const along = new T.Vector3(1, 0, 0);
  for (let row = 0; row < terraces; row++) {
    const point = index => {
      const t = index / segments;
      const u = .2 - row * 2.25 - 9.5 * t * t;
      const v = 2.1 + row * .42 + 18.3 * t;
      return new T.Vector3(u, ground(...nestPlazaWorld(u, v)) - .04, v);
    };
    let previous = point(0);
    for (let i = 0; i < segments; i++) {
      const next = point(i + 1), direction = next.clone().sub(previous);
      marker.position.copy(previous).lerp(next, .5);
      marker.scale.set(direction.length() + .055, .19, .58);
      marker.quaternion.setFromUnitVectors(along, direction.normalize());
      marker.updateMatrix();
      edging.setMatrixAt(row * segments + i, marker.matrix);
      previous = next;
    }
  }
  edging.receiveShadow = true;
  group.add(edging);
}
