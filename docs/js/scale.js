// "How small is that?" interlude: a logarithmic zoom strip from a human hair
// down to a silicon atom. A slider scrubs through six orders of magnitude;
// ladder items light up as you pass them.

import { SCALE_LADDER, formatNm } from './data.js';

const MAX_NM = SCALE_LADDER[0].nm;        // 80,000 (hair)
const MIN_NM = SCALE_LADDER[SCALE_LADDER.length - 1].nm; // 0.2 (atom)
const SPAN = Math.log10(MAX_NM / MIN_NM);

const posOf = (nm) => Math.log10(MAX_NM / nm) / SPAN; // 0 = hair, 1 = atom

export function initScaleStrip(root) {
  const track = root.querySelector('.scale-track');
  const slider = root.querySelector('.scale-slider');
  const readout = root.querySelector('.scale-readout');

  const items = SCALE_LADDER.map((item) => {
    const el = document.createElement('div');
    el.className = 'scale-item';
    el.style.left = `${(posOf(item.nm) * 100).toFixed(2)}%`;
    el.innerHTML = `<span class="scale-dot"></span><span class="scale-name">${item.label}</span><span class="scale-size">${item.note}</span>`;
    track.appendChild(el);
    return { ...item, el };
  });

  const update = () => {
    const t = slider.value / 1000;
    const nm = MAX_NM / Math.pow(10, t * SPAN);
    // Highlight the nearest ladder item (in log space).
    let best = items[0], bestD = Infinity;
    for (const it of items) {
      const d = Math.abs(Math.log10(it.nm) - Math.log10(nm));
      if (d < bestD) { bestD = d; best = it; }
      it.el.classList.remove('near');
    }
    best.el.classList.add('near');

    const vsHair = MAX_NM / nm;
    const fin = 8;
    let context;
    if (nm > 200) {
      context = `${formatNm(nm)} — ${vsHair < 2 ? 'about the width of a human hair' : `${Math.round(vsHair).toLocaleString()}× smaller than a hair`}`;
    } else if (nm >= 1) {
      context = `${formatNm(nm)} — ${(nm / fin).toFixed(1)}× the width of a transistor fin`;
    } else {
      context = `${formatNm(nm)} — counting individual atoms now (${Math.max(1, Math.round(nm / 0.2))} silicon atom${nm > 0.3 ? 's' : ''} across)`;
    }
    readout.textContent = context;
  };

  slider.addEventListener('input', update);
  // Start at the fin (the number visitors just measured).
  slider.value = Math.round(posOf(8) * 1000);
  update();
}
