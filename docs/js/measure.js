// Measurement ruler. Two taps on the model surface create a line with endpoint
// markers and a floating label showing model units AND the real-world nm
// equivalent (per-era calibration factor from data.js). Also owns the
// microscope-style scale bar in the corner of each viewer.

import * as THREE from 'three';
import { formatNm } from './data.js';
import { reducedMotion } from './viewer.js';

export class MeasureTool {
  constructor(viewer, { overlay, scaleBar, onStateChange } = {}) {
    this.viewer = viewer;
    this.overlay = overlay;          // absolutely-positioned div over the stage
    this.scaleBar = scaleBar;        // { el, line, label } DOM refs
    this.onStateChange = onStateChange || (() => {});
    this.active = false;
    this.pending = null;             // first point of an in-progress measurement
    this.measurements = [];
    viewer.measure = this;
  }

  get nmPerUnit() { return this.viewer.manifest.nmPerUnit; }
  get markerRadius() { return (this.viewer.model?.radius || 40) * 0.016; }

  setActive(on) {
    this.active = on;
    if (!on) this._cancelPending();
    this.viewer.stage.classList.toggle('measuring', on);
    this.onStateChange();
  }

  handleTap(e) {
    const hit = this.viewer.pick(e, { ignoreGhostGate: true });
    if (!hit) return;
    if (!this.pending) {
      this.pending = { point: hit.point.clone(), marker: this._marker(hit.point) };
    } else {
      const p1 = this.pending.point, p2 = hit.point.clone();
      this.viewer.scene.remove(this.pending.marker);
      this.pending = null;
      if (p1.distanceTo(p2) > this.markerRadius) this.add(p1, p2);
    }
    this.onStateChange();
  }

  /** Programmatic measurement (used by suggested-measurement chips). */
  add(p1, p2, { animate = true } = {}) {
    const m = { p1: p1.clone(), p2: p2.clone() };
    m.markerA = this._marker(p1);
    m.markerB = this._marker(p2);
    m.line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([p1, p2]),
      new THREE.LineBasicMaterial({ color: 0xf3f6fa, depthTest: false, transparent: true, opacity: 0.95 }),
    );
    m.line.renderOrder = 30;
    m.line.frustumCulled = false;
    this.viewer.scene.add(m.line);

    m.label = document.createElement('div');
    m.label.className = 'm-label';
    const units = p1.distanceTo(p2);
    const nm = units * this.nmPerUnit;
    m.units = units; m.nm = nm;
    m.label.innerHTML = `<b>${formatNm(nm)}</b><span>${units.toFixed(1)} model units</span>`;
    this.overlay.appendChild(m.label);

    m.animT = (animate && !reducedMotion.matches) ? 0 : 1;
    this.measurements.push(m);
    this.onStateChange();
    return { units, nm };
  }

  _marker(p) {
    const s = new THREE.Mesh(
      new THREE.SphereGeometry(this.markerRadius, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0xf3f6fa, depthTest: false }),
    );
    s.renderOrder = 31;
    s.position.copy(p);
    this.viewer.scene.add(s);
    return s;
  }

  _cancelPending() {
    if (this.pending) { this.viewer.scene.remove(this.pending.marker); this.pending = null; }
  }

  clearAll() {
    this._cancelPending();
    for (const m of this.measurements) {
      this.viewer.scene.remove(m.markerA, m.markerB, m.line);
      m.line.geometry.dispose();
      m.label.remove();
    }
    this.measurements = [];
    this.onStateChange();
  }

  /** ESC: cancel pending point first, then clear everything / leave the tool. */
  escape() {
    if (this.pending) { this._cancelPending(); return; }
    if (this.measurements.length) { this.clearAll(); return; }
    if (this.active) this.setActive(false);
  }

  _project(world, rect) {
    const v = world.clone().project(this.viewer.camera);
    return [(v.x * 0.5 + 0.5) * rect.width, (-v.y * 0.5 + 0.5) * rect.height, v.z < 1];
  }

  /** Called every rendered frame by the viewer. */
  updateLabels() {
    const rect = this.viewer.stage.getBoundingClientRect();
    for (const m of this.measurements) {
      if (m.animT < 1) {
        m.animT = Math.min(1, m.animT + 0.06);
        const e = 1 - Math.pow(1 - m.animT, 3);
        const tip = m.p1.clone().lerp(m.p2, e);
        m.markerB.position.copy(tip);
        m.line.geometry.setFromPoints([m.p1, tip]);
      }
      const mid = m.p1.clone().lerp(m.p2, 0.5 * (m.animT < 1 ? m.animT : 1));
      const [x, y, inFront] = this._project(mid, rect);
      m.label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      m.label.style.opacity = inFront ? 1 : 0;
    }
    this._updateScaleBar(rect);
  }

  _updateScaleBar(rect) {
    if (!this.scaleBar || !this.viewer.model) return;
    const cam = this.viewer.camera;
    const dist = cam.position.distanceTo(this.viewer.controls.target);
    const worldPerPx = (2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) / rect.height;
    const nmPerPx = worldPerPx * this.nmPerUnit;
    // Pick a nice 1/2/5×10^k value that renders 50–140 px wide.
    const targetNm = nmPerPx * 90;
    const pow = Math.pow(10, Math.floor(Math.log10(targetNm)));
    let nice = pow;
    for (const mult of [1, 2, 5, 10]) {
      if (mult * pow <= targetNm * 1.4) nice = mult * pow;
    }
    const px = nice / nmPerPx;
    this.scaleBar.line.style.width = `${px.toFixed(0)}px`;
    this.scaleBar.label.textContent = formatNm(nice);
  }
}
