// Page orchestration: builds viewer UIs into their shells, lazy-loads models,
// wires the legend/measure/explode systems, the progress rail, the scale
// interlude, compare-mode camera sync, and scroll-reveal animations.

import { MODELS, PALETTE, formatNm } from './data.js';
import { Viewer, registry, reducedMotion } from './viewer.js';
import { MeasureTool } from './measure.js';
import { buildLegend } from './legend.js';
import { initScaleStrip } from './scale.js';

const $ = (sel, el = document) => el.querySelector(sel);
const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) n.innerHTML = html;
  return n;
};

// ---------------------------------------------------------------------------
// Viewer shells
// ---------------------------------------------------------------------------

function buildViewerUI(shell) {
  const id = shell.dataset.viewer;
  const manifest = MODELS[id];
  const compact = shell.hasAttribute('data-compact');

  const main = el('div', 'viewer-main');
  const stage = el('div', 'viewer-stage');
  stage.setAttribute('aria-label', '3D model viewer — drag to rotate, pinch or scroll to zoom');
  const overlay = el('div', 'viewer-overlay');
  const scaleBarEl = el('div', 'scale-bar', '<i class="sb-line"></i><span class="sb-label"></span>');
  const partChip = el('div', 'part-chip');
  partChip.hidden = true;
  const spinner = el('div', 'viewer-spinner', '<span></span>loading model');
  const hint = el('div', 'viewer-hint', 'drag to rotate · pinch / scroll to zoom');
  stage.append(overlay, scaleBarEl, partChip, spinner, hint);

  // Toolbar
  const bar = el('div', 'viewer-toolbar');
  const btnExplode = el('button', 'tb-btn', 'Explode');
  const btnMeasure = el('button', 'tb-btn', '<svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><path d="M1 11 11 1M1 11l2 0M1 11l0 -2M11 1l-2 0M11 1l0 2M4.5 7.5l1 1M7 5l1 1" stroke="currentColor" fill="none" stroke-linecap="round"/></svg> Measure');
  const btnClear = el('button', 'tb-btn tb-clear', 'Clear');
  const btnReset = el('button', 'tb-btn', 'Reset view');
  for (const b of [btnExplode, btnMeasure, btnClear, btnReset]) b.type = 'button';
  btnExplode.setAttribute('aria-pressed', 'false');
  btnMeasure.setAttribute('aria-pressed', 'false');
  btnClear.hidden = true;
  const slider = el('label', 'gate-slider', `<span>Gate</span><input type="range" min="5" max="100" value="100" aria-label="gate transparency">`);
  bar.append(btnExplode, btnMeasure, btnClear, btnReset, slider);

  main.append(stage, bar);

  // Suggested measurements
  let chipsRow = null, blurbBox = null;
  if (!compact && manifest.chips.length) {
    chipsRow = el('div', 'measure-chips');
    blurbBox = el('div', 'chip-blurb');
    blurbBox.hidden = true;
    main.append(chipsRow, blurbBox);
  }
  if (!compact) {
    const note = el('div', 'anchor-note', `<span tabindex="0">ⓘ scale calibration</span><small>${manifest.anchorNote}</small>`);
    main.append(note);
  }

  // Legend
  const legendBox = el('details', 'legend');
  legendBox.append(el('summary', null, 'What am I looking at?'));
  const legendList = el('div', 'legend-list');
  legendBox.append(legendList);
  if (window.matchMedia('(min-width: 901px)').matches) legendBox.open = true;

  shell.append(main, legendBox);

  // Viewer + tools
  let legendCtl = null;
  const viewer = new Viewer(stage, manifest, {
    id,
    onPickPart(role, hit, e) {
      if (!legendCtl) return;
      const locked = legendCtl.onPick(role);
      if (locked && hit && role) {
        partChip.textContent = role === 'source' || role === 'drain'
          ? 'Source & drain' : PALETTE[role].name;
        const r = stage.getBoundingClientRect();
        partChip.style.left = `${e.clientX - r.left}px`;
        partChip.style.top = `${e.clientY - r.top - 14}px`;
        partChip.hidden = false;
      } else {
        partChip.hidden = true;
      }
    },
    onLoaded(v) {
      spinner.remove();
      legendCtl = buildLegend(legendList, manifest, v);

      if (chipsRow) {
        manifest.chips.forEach((chip) => {
          const c = el('button', 'chip', chip.label);
          c.type = 'button';
          c.addEventListener('click', () => {
            measure.clearAll();
            measure.add(v.model.toDisplay(chip.p1), v.model.toDisplay(chip.p2));
            for (const other of chipsRow.children) other.classList.remove('active');
            c.classList.add('active');
            blurbBox.innerHTML = chip.blurb;
            blurbBox.hidden = false;
          });
          chipsRow.append(c);
        });
      }
    },
  });

  const measure = new MeasureTool(viewer, {
    overlay,
    scaleBar: { el: scaleBarEl, line: $('.sb-line', scaleBarEl), label: $('.sb-label', scaleBarEl) },
    onStateChange() {
      btnClear.hidden = measure.measurements.length === 0 && !measure.pending;
      btnMeasure.classList.toggle('active', measure.active);
      btnMeasure.setAttribute('aria-pressed', String(measure.active));
      if (measure.measurements.length === 0 && chipsRow) {
        for (const c of chipsRow.children) c.classList.remove('active');
        if (blurbBox) blurbBox.hidden = true;
      }
    },
  });

  btnExplode.addEventListener('click', () => {
    const on = btnExplode.getAttribute('aria-pressed') !== 'true';
    btnExplode.setAttribute('aria-pressed', String(on));
    btnExplode.classList.toggle('active', on);
    viewer.setExploded(on);
  });
  btnMeasure.addEventListener('click', () => measure.setActive(!measure.active));
  btnClear.addEventListener('click', () => measure.clearAll());
  btnReset.addEventListener('click', () => {
    viewer.resetView();
    viewer.setIsolated(null);
    legendCtl?.clear();
    partChip.hidden = true;
  });
  $('input', slider).addEventListener('input', (e) => viewer.setGateOpacity(e.target.value / 100));
  stage.addEventListener('pointerdown', () => hint.classList.add('seen'), { once: true });

  return viewer;
}

const shells = [...document.querySelectorAll('.viewer-shell')];
const built = shells.map(buildViewerUI);

// Lazy-load models when their section approaches the viewport.
const lazy = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      const viewer = built[shells.indexOf(entry.target)];
      viewer.load();
      lazy.unobserve(entry.target);
    }
  }
}, { rootMargin: '150% 0px 150% 0px' });
shells.forEach((s) => lazy.observe(s));

// ---------------------------------------------------------------------------
// Light / dark theme toggle (initial theme is set pre-paint by an inline script)
// ---------------------------------------------------------------------------
const themeToggle = $('#theme-toggle');
if (themeToggle) {
  const root = document.documentElement;
  const themeColor = $('meta[name="theme-color"]');
  const syncToggle = () => {
    const light = root.dataset.theme === 'light';
    $('.tt-label', themeToggle).textContent = light ? 'Dark' : 'Light';
    themeToggle.setAttribute('aria-pressed', String(light));
    themeToggle.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
    if (themeColor) themeColor.setAttribute('content', light ? '#eef1f5' : '#0a0e12');
  };
  syncToggle();
  themeToggle.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try { localStorage.setItem('ts-theme', next); } catch (e) { /* private mode */ }
    syncToggle();
  });
  // Follow OS changes only until the user makes an explicit choice.
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
    let saved = null;
    try { saved = localStorage.getItem('ts-theme'); } catch (err) { /* ignore */ }
    if (!saved) { root.dataset.theme = e.matches ? 'light' : 'dark'; syncToggle(); }
  });
}

// ---------------------------------------------------------------------------
// ESC clears measurements / leaves measure mode
// ---------------------------------------------------------------------------
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') for (const v of registry.values()) v.measure?.escape();
});

// ---------------------------------------------------------------------------
// Progress rail + scrollspy + reveals
// ---------------------------------------------------------------------------
const RAIL = [
  { id: 'era-planar', year: '1960s', name: 'Planar' },
  { id: 'era-finfet', year: '2011', name: 'FinFET' },
  { id: 'interlude', year: '—', name: 'Scale' },
  { id: 'era-nanosheet', year: '2022', name: 'Nanosheet' },
  { id: 'era-nanowire', year: 'lab', name: 'Nanowire' },
  { id: 'era-future', year: '2030s', name: 'Stacking' },
  { id: 'compare', year: '⇆', name: 'Compare' },
];

const rail = $('#rail');
const railNodes = new Map();
for (const item of RAIL) {
  const a = el('a', 'rail-node', `<span class="rail-year">${item.year}</span><span class="rail-dot"></span><span class="rail-name">${item.name}</span>`);
  a.href = `#${item.id}`;
  a.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById(item.id)?.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  });
  rail.append(a);
  railNodes.set(item.id, a);
}

const spy = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      for (const [id, node] of railNodes) node.classList.toggle('active', id === entry.target.id);
      const accent = entry.target.dataset.accent;
      if (accent) document.documentElement.style.setProperty('--accent', accent);
    }
  }
}, { rootMargin: '-45% 0px -45% 0px' });
RAIL.forEach(({ id }) => { const s = document.getElementById(id); if (s) spy.observe(s); });

const reveal = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting) { entry.target.classList.add('in'); reveal.unobserve(entry.target); }
  }
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((n) => reveal.observe(n));

// ---------------------------------------------------------------------------
// Scale interlude
// ---------------------------------------------------------------------------
initScaleStrip($('#interlude'));

// ---------------------------------------------------------------------------
// Compare mode: synchronized cameras
// ---------------------------------------------------------------------------
function syncCameras(idA, idB, checkbox) {
  const a = registry.get(idA), b = registry.get(idB);
  if (!a || !b) return;
  let lock = false;
  const link = (from, to) => () => {
    if (lock || !checkbox.checked || !from.loaded || !to.loaded) return;
    lock = true;
    to.camera.position.copy(from.camera.position);
    to.controls.target.copy(from.controls.target);
    to.controls.update();
    lock = false;
  };
  a.controls.addEventListener('change', link(a, b));
  b.controls.addEventListener('change', link(b, a));
}
syncCameras('compareFin', 'compareSheet', $('#sync-cams'));

// ---------------------------------------------------------------------------
// Debug hooks for automated testing (no UI impact)
// ---------------------------------------------------------------------------
window.__tsdebug = {
  registry,
  formatNm,
  loaded: () => [...registry.entries()].map(([id, v]) => [id, v.loaded]),
  parts: (id) => {
    const v = registry.get(id);
    return v?.model ? Object.fromEntries(Object.entries(v.model.parts)
      .map(([k, g]) => [k, g.getAttribute('position').count / 3])) : null;
  },
  chip: (id, i) => {
    const v = registry.get(id);
    const chip = v?.manifest.chips[i];
    if (!v?.loaded || !chip) return null;
    const units = v.model.toDisplay(chip.p1).distanceTo(v.model.toDisplay(chip.p2));
    return { label: chip.label, units, nm: units * v.manifest.nmPerUnit };
  },
};
