// Viewer system. One shared WebGLRenderer draws every visible viewer into a
// single fixed canvas using scissored viewports (the three.js "multiple
// elements" pattern) — one GL context no matter how many viewers, which keeps
// mobile happy. Each Viewer owns a scene, camera, OrbitControls bound to its
// stage element, and the part meshes built by stl.js.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PALETTE } from './data.js';
import { buildModel } from './stl.js';

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const canvas = document.getElementById('gl');
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setScissorTest(true);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
} catch (err) {
  document.body.classList.add('no-webgl');
  console.warn('WebGL unavailable:', err);
}

const viewers = [];
export const registry = new Map(); // id -> Viewer

function resizeRenderer() {
  if (!renderer) return;
  renderer.setSize(window.innerWidth, window.innerHeight, false);
}
window.addEventListener('resize', resizeRenderer);
resizeRenderer();

export class Viewer {
  constructor(stage, manifest, opts = {}) {
    this.stage = stage;                       // the placeholder div the 3D appears in
    this.manifest = manifest;
    this.opts = opts;
    this.loaded = false;
    this.loading = false;
    this.meshes = {};                         // role -> THREE.Mesh
    this.materials = {};                      // role -> material
    this.explodeT = 0;                        // 0 = assembled, 1 = exploded
    this.explodeTarget = 0;
    this.isolated = null;                     // role currently isolated, or null
    this.gateOpacity = 1;
    this.onPickPart = opts.onPickPart || (() => {});
    this.uploaded = false;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 1, 2000);

    const hemi = new THREE.HemisphereLight(0xcfd8e3, 0x20262e, 1.1);
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(60, 90, 70);
    const rim = new THREE.DirectionalLight(0x88aaff, 0.5);
    rim.position.set(-70, 40, -60);
    this.scene.add(hemi, key, rim);

    this.controls = new OrbitControls(this.camera, stage);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 25;
    this.controls.maxDistance = 400;
    this.controls.addEventListener('change', () => { this.onCameraChange?.(); });

    this.raycaster = new THREE.Raycaster();

    stage.addEventListener('pointerdown', (e) => { this._down = [e.clientX, e.clientY]; });
    stage.addEventListener('pointerup', (e) => {
      if (!this._down) return;
      const moved = Math.hypot(e.clientX - this._down[0], e.clientY - this._down[1]);
      this._down = null;
      if (moved < 6) this._handleTap(e);
    });

    viewers.push(this);
    if (opts.id) registry.set(opts.id, this);
  }

  async load() {
    if (this.loaded || this.loading) return;
    this.loading = true;
    try {
      const model = await buildModel(this.manifest);
      this.model = model;
      for (const [role, geom] of Object.entries(model.parts)) {
        const def = PALETTE[role];
        const mat = new THREE.MeshStandardMaterial({
          color: def.color, roughness: role === 'gate' ? 0.35 : 0.6,
          metalness: role === 'gate' ? 0.7 : 0.25, flatShading: true,
          polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
        });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.userData.role = role;
        mesh.userData.basePos = new THREE.Vector3();
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(geom, 24),
          new THREE.LineBasicMaterial({ color: 0x0c1014, transparent: true, opacity: 0.35 }),
        );
        mesh.add(edges);
        mesh.userData.edges = edges;
        this.materials[role] = mat;
        this.meshes[role] = mesh;
        this.scene.add(mesh);
      }
      // Gate renders last so transparency reveals the channel inside it.
      if (this.meshes.gate) this.meshes.gate.renderOrder = 2;

      const r = model.radius;
      this.controls.target.copy(model.center);
      this.camera.position.set(model.center.x + r * 1.7, model.center.y + r * 1.05, model.center.z + r * 1.95);
      this.camera.near = r / 50; this.camera.far = r * 40;
      this.controls.minDistance = r * 0.6;
      this.controls.maxDistance = r * 6;
      this.camera.updateProjectionMatrix();
      this.loaded = true;
      this.stage.classList.add('is-loaded');
      this.opts.onLoaded?.(this);
    } catch (err) {
      console.error(`Failed to load ${this.manifest.file}`, err);
      this.stage.classList.add('load-failed');
    } finally {
      this.loading = false;
    }
  }

  // --- interactions -------------------------------------------------------

  pointerRay(e) {
    const rect = this.stage.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.camera.aspect = rect.width / rect.height;
    this.camera.updateProjectionMatrix();
    this.raycaster.setFromCamera(ndc, this.camera);
    return this.raycaster;
  }

  pick(e, { ignoreGhostGate = false } = {}) {
    if (!this.loaded) return null;
    const ray = this.pointerRay(e);
    let targets = Object.values(this.meshes);
    if (ignoreGhostGate && this.gateOpacity < 0.5) {
      targets = targets.filter((m) => m.userData.role !== 'gate');
    }
    const hits = ray.intersectObjects(targets, false);
    return hits[0] || null;
  }

  _handleTap(e) {
    if (this.measure?.active) { this.measure.handleTap(e); return; }
    const hit = this.pick(e, { ignoreGhostGate: true });
    this.onPickPart(hit ? hit.object.userData.role : null, hit, e);
  }

  /** Accepts a role string, an array of roles, or null to clear. */
  setIsolated(roles) {
    this.isolated = roles ? new Set(Array.isArray(roles) ? roles : [roles]) : null;
    this._applyMaterials();
  }

  setGateOpacity(v) {
    this.gateOpacity = v;
    this._applyMaterials();
  }

  _applyMaterials() {
    for (const [role, mat] of Object.entries(this.materials)) {
      const highlighted = this.isolated?.has(role) ?? false;
      const dimmed = this.isolated && !highlighted;
      let opacity = dimmed ? 0.1 : 1;
      if (role === 'gate' && !dimmed && !highlighted) opacity = Math.min(opacity, this.gateOpacity);
      mat.transparent = opacity < 1;
      mat.opacity = opacity;
      mat.depthWrite = opacity >= 0.5;
      const mesh = this.meshes[role];
      mesh.userData.edges.material.opacity = opacity < 1 ? 0.06 : 0.35;
      mat.emissive.setHex(highlighted ? 0x1c2c44 : 0x000000);
    }
  }

  setExploded(on) {
    this.explodeTarget = on ? 1 : 0;
    if (reducedMotion.matches) this.explodeT = this.explodeTarget;
    this.measure?.clearAll();
  }

  _updateExplode(dt) {
    const target = this.explodeTarget;
    if (Math.abs(this.explodeT - target) > 0.001) {
      const speed = 3.2;
      this.explodeT += Math.sign(target - this.explodeT) * Math.min(Math.abs(target - this.explodeT), speed * dt);
    } else {
      this.explodeT = target;
    }
    const ease = this.explodeT * this.explodeT * (3 - 2 * this.explodeT);
    for (const [role, mesh] of Object.entries(this.meshes)) {
      const off = this.manifest.explode?.[role];
      if (off) mesh.position.set(off[0] * ease, off[1] * ease, off[2] * ease);
    }
  }

  resetView() {
    if (!this.loaded) return;
    const r = this.model.radius, c = this.model.center;
    this.controls.target.copy(c);
    this.camera.position.set(c.x + r * 1.7, c.y + r * 1.05, c.z + r * 1.95);
    this.controls.update();
  }

  // --- per-frame ----------------------------------------------------------

  rect() { return this.stage.getBoundingClientRect(); }

  visible() {
    const r = this.rect();
    return r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
  }

  /** Distance (in viewport heights) from the viewport; 0 when visible. */
  viewportDistance() {
    const r = this.rect();
    const vh = window.innerHeight;
    if (r.bottom > 0 && r.top < vh) return 0;
    return r.top >= vh ? (r.top - vh) / vh : -r.bottom / vh;
  }

  render(dt) {
    if (!this.loaded || !renderer) return;
    const r = this.rect();
    this._updateExplode(dt);
    this.controls.update();

    // setViewport/setScissor take CSS pixels; three.js applies the pixel ratio.
    const left = Math.round(r.left);
    const bottom = Math.round(window.innerHeight - r.bottom);
    const width = Math.round(r.width), height = Math.round(r.height);
    renderer.setViewport(left, bottom, width, height);
    renderer.setScissor(left, bottom, width, height);
    this.camera.aspect = r.width / r.height;
    this.camera.updateProjectionMatrix();
    renderer.render(this.scene, this.camera);

    this.measure?.updateLabels();
    this.opts.onFrame?.(this);
  }

  /** Free GPU buffers while far offscreen; three re-uploads on next render. */
  releaseGPU() {
    if (!this.loaded || !this.uploaded) return;
    for (const mesh of Object.values(this.meshes)) {
      mesh.geometry.dispose();
      mesh.userData.edges.geometry.dispose();
    }
    this.uploaded = false;
  }
}

// Global render loop: render only viewers intersecting the viewport, release
// GPU memory for viewers far away, clear once per frame.
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  if (!renderer) return;
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  let any = false;
  for (const v of viewers) {
    if (!v.loaded) continue;
    if (v.visible()) {
      if (!any) { renderer.setScissor(0, 0, window.innerWidth, window.innerHeight); renderer.clear(); any = true; }
      v.render(dt);
      v.uploaded = true;
    } else if (Math.abs(v.viewportDistance()) > 2.5) {
      v.releaseGPU();
    }
  }
  if (!any) { renderer.setScissor(0, 0, window.innerWidth, window.innerHeight); renderer.clear(); }
}
requestAnimationFrame(loop);
