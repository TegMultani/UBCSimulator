export async function loadElevation() {
  const [metadata, raster] = await Promise.all([fetch('./elevation.json'), fetch('./elevation.bin')]);
  if (!metadata.ok || !raster.ok) throw new Error('Campus elevation could not be loaded');
  const grid = await metadata.json();
  const bytes = new DataView(await raster.arrayBuffer());
  if (bytes.byteLength !== grid.cols * grid.rows * 2) throw new Error('Invalid campus elevation grid');
  const heights = new Float32Array(grid.cols * grid.rows);
  for (let i = 0; i < heights.length; i++) heights[i] = bytes.getInt16(i * 2, true) / 100;
  return { ...grid, heights };
}

export function sampleElevation({ x, z, cols, rows, heights }, east, south) {
  const u = Math.max(0, Math.min(cols - 1, east - x));
  const v = Math.max(0, Math.min(rows - 1, south - z));
  const j = Math.min(cols - 2, Math.floor(u));
  const i = Math.min(rows - 2, Math.floor(v));
  const s = u - j, t = v - i, corner = i * cols + j;
  const a = heights[corner], b = heights[corner + 1];
  const c = heights[corner + cols], d = heights[corner + cols + 1];
  // Use the same diagonal as the visible ground mesh.
  return s + t <= 1 ? a + s * (b - a) + t * (c - a) : d + (1 - s) * (c - d) + (1 - t) * (b - d);
}

export function groundGeometry(T, { x, z, cols, rows, heights }) {
  const vertices = new Float32Array(heights.length * 3);
  const uv = new Float32Array(heights.length * 2);
  const indices = new Uint32Array((cols - 1) * (rows - 1) * 6);
  let k = 0;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * cols + j;
      vertices.set([x + j, heights[a], z + i], a * 3);
      uv.set([j / (cols - 1), 1 - i / (rows - 1)], a * 2);
      if (i + 1 < rows && j + 1 < cols) {
        const b = a + 1, c = a + cols, d = c + 1;
        indices.set([a, c, b, b, c, d], k);
        k += 6;
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geometry.setIndex(new T.BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  return geometry;
}
