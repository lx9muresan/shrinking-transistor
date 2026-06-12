// Geometry pipeline: load an STL, split it into connected components (= the
// original CAD bodies), re-orient so the substrate is down and the channel runs
// along +X, then classify and plane-clip the bodies into anatomy parts:
// substrate / source / drain / channel / gate. See RESEARCH.md §8.

import * as THREE from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { ORIENT } from './data.js';

const loader = new STLLoader();
const stlCache = new Map(); // file -> Promise<Float32Array of triangle soup>

function loadSoup(file) {
  if (!stlCache.has(file)) {
    stlCache.set(file, loader.loadAsync(file).then((geom) => {
      const pos = geom.getAttribute('position').array;
      geom.dispose();
      return pos;
    }));
  }
  return stlCache.get(file);
}

// Union-find over quantized vertex positions: triangles sharing a vertex belong
// to the same CAD body (abutting bodies from the STEP export do not share
// tessellation vertices, so they stay separate).
function splitComponents(tris) {
  const parent = [];
  const find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb; };
  const vid = new Map();
  const triVerts = new Array(tris.length);
  for (let t = 0; t < tris.length; t++) {
    const ids = [];
    for (const v of tris[t]) {
      const key = `${Math.round(v[0] * 1000)},${Math.round(v[1] * 1000)},${Math.round(v[2] * 1000)}`;
      let id = vid.get(key);
      if (id === undefined) { id = parent.length; parent.push(id); vid.set(key, id); }
      ids.push(id);
    }
    triVerts[t] = ids;
    union(ids[0], ids[1]); union(ids[1], ids[2]);
  }
  const groups = new Map();
  for (let t = 0; t < tris.length; t++) {
    const root = find(triVerts[t][0]);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(tris[t]);
  }
  return [...groups.values()].map((list) => ({ tris: list, bbox: bboxOf(list) }));
}

function bboxOf(tris) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const tri of tris) for (const v of tri) for (let k = 0; k < 3; k++) {
    if (v[k] < min[k]) min[k] = v[k];
    if (v[k] > max[k]) max[k] = v[k];
  }
  return { min, max };
}
const bboxVolume = (b) => (b.max[0] - b.min[0]) * (b.max[1] - b.min[1]) * (b.max[2] - b.min[2]);

// Sutherland–Hodgman clip of a convex-ish polygon against an axis-aligned halfspace.
function clipPoly(poly, axis, value, keepGreater) {
  if (poly.length === 0) return poly;
  const out = [];
  const inside = (p) => (keepGreater ? p[axis] >= value - 1e-6 : p[axis] <= value + 1e-6);
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const ia = inside(a), ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) {
      const t = (value - a[axis]) / (b[axis] - a[axis]);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]);
    }
  }
  return out;
}

function pushPoly(bucket, poly) {
  for (let i = 1; i + 1 < poly.length; i++) bucket.push([poly[0], poly[i], poly[i + 1]]);
}

// Split triangles along X into source (< x0), channel ([x0, x1]) and drain (> x1).
function splitByGateX(tris, x0, x1, buckets) {
  for (const tri of tris) {
    pushPoly(buckets.source, clipPoly(tri, 0, x0, false));
    pushPoly(buckets.channel, clipPoly(clipPoly(tri, 0, x0, true), 0, x1, false));
    pushPoly(buckets.drain, clipPoly(tri, 0, x1, true));
  }
}

function toGeometry(tris) {
  const arr = new Float32Array(tris.length * 9);
  let o = 0;
  for (const tri of tris) for (const v of tri) { arr[o++] = v[0]; arr[o++] = v[1]; arr[o++] = v[2]; }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  geom.computeVertexNormals(); // non-indexed -> flat per-face normals
  return geom;
}

/**
 * Load and process a model per its manifest.
 * Returns { parts: {role: BufferGeometry}, bbox, radius, toDisplay(fileSpacePoint) }.
 */
export async function buildModel(manifest) {
  const soup = await loadSoup(manifest.file);
  const orient = ORIENT[manifest.orient];

  // Triangle soup -> oriented, optionally filtered triangle list.
  let tris = [];
  const f = manifest.filter;
  for (let i = 0; i < soup.length; i += 9) {
    const a = [soup[i], soup[i + 1], soup[i + 2]];
    const b = [soup[i + 3], soup[i + 4], soup[i + 5]];
    const c = [soup[i + 6], soup[i + 7], soup[i + 8]];
    if (f) {
      const m = (a[f.axis] + b[f.axis] + c[f.axis]) / 3;
      if (f.min !== undefined && m < f.min) continue;
      if (f.max !== undefined && m > f.max) continue;
    }
    tris.push([orient(a), orient(b), orient(c)]);
  }

  // Recenter: x/z centered on the model, y = 0 at the lowest point.
  const total = bboxOf(tris);
  const off = [
    -(total.min[0] + total.max[0]) / 2,
    -total.min[1],
    -(total.min[2] + total.max[2]) / 2,
  ];
  for (const tri of tris) for (const v of tri) { v[0] += off[0]; v[1] += off[1]; v[2] += off[2]; }

  const comps = splitComponents(tris).sort((p, q) => bboxVolume(q.bbox) - bboxVolume(p.bbox));
  const buckets = { substrate: [], source: [], drain: [], channel: [], gate: [] };
  const cls = manifest.classify;

  if (cls.kind === 'body+gate') {
    // comps[0] = monolithic silicon body (substrate + channel structures merged),
    // comps[1] = gate. Split the body at bodyTopY, then split the top region at
    // the gate faces into source / channel / drain.
    const [body, gate] = comps;
    buckets.gate.push(...gate.tris);
    const gx0 = gate.bbox.min[0], gx1 = gate.bbox.max[0];
    // bodyTopY is specified in oriented file units (after orientation, before
    // recentering), so it gets the same Y offset as the geometry.
    const splitY = cls.bodyTopY + off[1];
    const top = [];
    for (const tri of body.tris) {
      pushPoly(buckets.substrate, clipPoly(tri, 1, splitY, false));
      pushPoly(top, clipPoly(tri, 1, splitY, true));
    }
    splitByGateX(top, gx0, gx1, buckets);
  } else {
    // 'gaa': comps[0] = substrate slab, comps[1] = gate, the rest are channel
    // slabs/sheets/wires, clipped at the gate faces into source / channel / drain.
    const [substrate, gate, ...channelComps] = comps;
    buckets.substrate.push(...substrate.tris);
    buckets.gate.push(...gate.tris);
    const gx0 = gate.bbox.min[0], gx1 = gate.bbox.max[0];
    for (const comp of channelComps) splitByGateX(comp.tris, gx0, gx1, buckets);
  }

  const parts = {};
  for (const [role, list] of Object.entries(buckets)) {
    if (list.length) parts[role] = toGeometry(list);
  }

  const finalBox = bboxOf(tris);
  const size = [0, 1, 2].map((k) => finalBox.max[k] - finalBox.min[k]);
  const radius = Math.hypot(size[0], size[1], size[2]) / 2;
  const center = new THREE.Vector3(
    (finalBox.min[0] + finalBox.max[0]) / 2,
    (finalBox.min[1] + finalBox.max[1]) / 2,
    (finalBox.min[2] + finalBox.max[2]) / 2,
  );

  const toDisplay = (p) => {
    const q = orient(p);
    return new THREE.Vector3(q[0] + off[0], q[1] + off[1], q[2] + off[2]);
  };

  return { parts, radius, center, toDisplay };
}
