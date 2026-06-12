// Live anatomy legend. Hovering/tapping an entry highlights that part in the
// 3D model (everything else dims); clicking a part in the model highlights its
// legend entry — one shared isolation system with the viewer.

import { PALETTE } from './data.js';

const ENTRIES = [
  { key: 'substrate', roles: ['substrate'], name: 'Substrate' },
  { key: 'sd', roles: ['source', 'drain'], name: 'Source & drain' },
  { key: 'channel', roles: ['channel'], name: 'Channel' },
  { key: 'gate', roles: ['gate'], name: 'Gate' },
];

const cssColor = (hex) => `#${hex.toString(16).padStart(6, '0')}`;

export function buildLegend(container, manifest, viewer) {
  const state = { locked: null }; // entry key locked by click/tap, or null
  const buttons = new Map();

  const apply = (key) => {
    const entry = ENTRIES.find((e) => e.key === key);
    viewer.setIsolated(entry ? entry.roles : null);
    for (const [k, btn] of buttons) btn.classList.toggle('active', k === key);
  };

  for (const entry of ENTRIES) {
    const present = entry.roles.some((r) => viewer.model.parts[r]);
    if (!present) continue;
    const text = entry.key === 'sd'
      ? `${manifest.legend.source} ${manifest.legend.drain}`
      : manifest.legend[entry.roles[0]];

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'legend-entry';
    const swatches = entry.roles
      .map((r) => `<i style="background:${cssColor(PALETTE[r].color)}"></i>`).join('');
    btn.innerHTML = `<span class="legend-head">${swatches}<b>${entry.name}</b></span><span class="legend-text">${text}</span>`;

    btn.addEventListener('pointerenter', () => { if (!state.locked) apply(entry.key); });
    btn.addEventListener('pointerleave', () => { if (!state.locked) apply(null); });
    btn.addEventListener('click', () => {
      state.locked = state.locked === entry.key ? null : entry.key;
      apply(state.locked);
    });

    buttons.set(entry.key, btn);
    container.appendChild(btn);
  }

  // Part picked directly in the 3D view (role string or null).
  return {
    onPick(role) {
      if (!role) { state.locked = null; apply(null); return null; }
      const entry = ENTRIES.find((e) => e.roles.includes(role));
      state.locked = state.locked === entry.key ? null : entry.key;
      apply(state.locked);
      return state.locked ? entry : null;
    },
    clear() { state.locked = null; apply(null); },
  };
}
