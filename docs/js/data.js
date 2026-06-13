// Central data: part palette, per-era model manifests, calibration, legend copy,
// suggested measurements. All numeric constants come from the geometry analysis
// and calibration table documented in RESEARCH.md (§7–8).

export const PALETTE = {
  substrate: { color: 0x6a7178, name: 'Substrate' },
  source:    { color: 0xc87850, name: 'Source' },
  drain:     { color: 0xb96a42, name: 'Drain' },
  channel:   { color: 0x5b8fd9, name: 'Channel' },
  gate:      { color: 0xd4a843, name: 'Gate' },
};

// Legend copy. The channel entry adapts per era (it IS the story).
const LEGEND_BASE = {
  substrate: 'The silicon foundation everything is built on — the bedrock of the chip.',
  source: 'The entrance. Electrons wait here, ready to make the trip across.',
  drain: 'The exit. Electrons only arrive here if the gate lets them through.',
  gate: 'The doorman. Voltage here opens the channel; remove it and the channel closes. The more sides of the channel the gate can touch, the more decisively it slams that door.',
};

function legend(channelText, gateText) {
  return {
    substrate: LEGEND_BASE.substrate,
    source: LEGEND_BASE.source,
    drain: LEGEND_BASE.drain,
    channel: channelText,
    gate: gateText || LEGEND_BASE.gate,
  };
}

// Orientation transforms map file coordinates to display coordinates (three.js, Y up).
// Each is a proper rotation (det = +1); the channel ends up along display X in
// every model, and the substrate ends up at the bottom.
export const ORIENT = {
  zup:   ([x, y, z]) => [x, z, -y],   // obj_1: file +Z is up
  xdown: ([x, y, z]) => [y, -x, z],   // obj_2/4/5: file −X is up
  ydown: ([x, y, z]) => [x, -y, -z],  // obj_3: file −Y is up
};

// Chip points are given in FILE coordinates and run through the same
// orient + recenter pipeline as the geometry, so they always land on the surface.
export const MODELS = {
  planar: {
    file: 'models/obj_1.stl',
    orient: 'zup',
    filter: { axis: 1, max: 98.77 },        // keep the flat device (file y < 98.77)
    nmPerUnit: 2.5,                          // anchor: 20 u gate length ≈ 50 nm
    anchorNote: 'Calibrated so the gate length ≈ 50 nm (Intel 90 nm node, 2003 — planar near its limit). The model is stylized; other dimensions are approximate.',
    classify: {
      kind: 'body+gate',                     // comps sorted by bbox volume: [body, gate]
      bodyTopY: 19,                          // display-space: top 2 u of the body = doped layer
    },
    explode: { gate: [0, 16, 0], source: [-12, 0, 0], drain: [12, 0, 0], substrate: [0, -8, 0] },
    chips: [
      { label: 'Measure the gate length', p1: [194.34, 53.77, 29], p2: [214.34, 53.77, 29],
        blurb: 'About 50 nm by 2003. This is how much road the doorman controls. Shrink it further and electrons start sneaking underneath — the planar design’s fatal flaw.' },
      { label: 'Measure the channel width', p1: [185, 53.77, 21], p2: [185, 93.77, 21],
        blurb: 'The width of the silicon road. Wider means more current — but on a flat layout, width costs precious chip area.' },
    ],
    legend: legend(
      'The hallway electrons travel along, from source to drain — here it is a flat road just under the surface. The gate can only press on it from above, through one side. Remember this shape: the rest of this page is the story of what happened to it.',
      'The doorman — a bar lying on top of the flat channel, touching it on one side only. One-sided persuasion was enough for fifty years.'
    ),
  },

  finfet: {
    file: 'models/obj_1.stl',
    orient: 'zup',
    filter: { axis: 1, min: 98.77 },         // keep the fin device (file y > 98.77)
    nmPerUnit: 8 / 7.38,                     // anchor: 7.38 u fin width ≈ 8 nm (Intel 22 nm)
    anchorNote: 'Calibrated so the fin width ≈ 8 nm (Intel 22 nm, 2011). The model is stylized: real fins were ~34 nm tall with a ~26 nm gate length; here only the fin width is to scale.',
    classify: {
      kind: 'body+gate',
      bodyTopY: 21,                          // display-space: everything above 21 = the fins
    },
    explode: { gate: [0, 18, 0], source: [-12, 0, 0], drain: [12, 0, 0], substrate: [0, -8, 0] },
    chips: [
      { label: 'Measure the fin width', p1: [185, 110.08, 31], p2: [185, 117.46, 31],
        blurb: '≈ 8 nm — about 30 silicon atoms across. Intel’s first production fins (22 nm, 2011) were this thin so the gate’s grip could reach all the way through the fin.' },
      { label: 'Measure the fin height', p1: [185, 110.08, 21], p2: [185, 110.08, 31],
        blurb: 'The road raised into a wall. Real 22 nm fins stood ~34 nm tall — height is free current: a taller fin is a wider road that costs no extra floor space.' },
      { label: 'Measure the gate length', p1: [201.34, 120, 35], p2: [207.34, 120, 35],
        blurb: 'The stretch of fin the doorman grips (real 22 nm gates: ~26 nm). With three-sided grip, even a short gate keeps control.' },
    ],
    legend: legend(
      'The same hallway — but the flat road has been raised into thin vertical fins. Electrons travel along each fin, and the gate now grips them from three sides instead of one.',
      'The doorman, now draped over each fin like a saddle: left wall, top, right wall. Three-sided grip means the door slams shut far more decisively — leakage drops dramatically.'
    ),
  },

  nanosheet: {
    file: 'models/obj_4.stl',
    orient: 'xdown',
    nmPerUnit: 2.5,                          // anchor: 2 u sheet thickness ≈ 5 nm
    anchorNote: 'Calibrated so the sheet thickness ≈ 5 nm (IBM/Samsung-class nanosheets). The model is stylized; other dimensions are approximate.',
    classify: { kind: 'gaa' },               // comps by volume: [substrate, gate, ...channel slabs]
    explode: { gate: [0, 20, 0], source: [-12, 0, 0], drain: [12, 0, 0], substrate: [0, -8, 0] },
    chips: [
      { label: 'Measure the sheet thickness', p1: [130, 35, 15], p2: [132, 35, 15],
        blurb: '≈ 5 nm. Each suspended sheet is a sliver of silicon about 25 atoms thick — thin enough that the gate, wrapped all the way around, controls every electron inside.' },
      { label: 'Measure the sheet width', p1: [130, 35, 5], p2: [130, 35, 15],
        blurb: 'Unlike a fin, a sheet’s width is a design knob: chip designers can order wider sheets for more current or narrower ones for lower power.' },
      { label: 'Measure the gate length', p1: [130, 46, 40], p2: [130, 52, 40],
        blurb: '≈ 15 nm of doorman. IBM’s 2 nm research devices squeezed this to 12 nm — workable only because the gate surrounds the channel completely.' },
    ],
    legend: legend(
      'The hallway again — the fin has been sliced into thin horizontal sheets, stacked like a tiny lasagna and suspended in mid-air. Electrons flow along every sheet at once, and the gate touches each one on all four sides.',
      'The doorman, now flowing around every face of every sheet — above, below, both sides. Gate-all-around: the strongest grip geometry allows.'
    ),
  },

  nanowire: {
    file: 'models/obj_5.stl',
    orient: 'xdown',
    nmPerUnit: 2.5,                          // anchor: 2 u wire side ≈ 5 nm
    anchorNote: 'Calibrated so the wire cross-section ≈ 5 nm (research-stage devices). The model is stylized; other dimensions are approximate.',
    classify: { kind: 'gaa' },
    explode: { gate: [0, 20, 0], source: [-12, 0, 0], drain: [12, 0, 0], substrate: [0, -8, 0] },
    chips: [
      { label: 'Measure a wire', p1: [67, 45, 11], p2: [69, 45, 11],
        blurb: '≈ 5 nm on a side. Shrink a sheet sideways until it is barely wider than it is thick and you get a nanowire — the gate holds its entire perimeter.' },
      { label: 'Measure the gate length', p1: [70, 56.4, 40], p2: [70, 62.4, 40],
        blurb: 'With the channel this small and fully surrounded, gates can shrink further than any earlier geometry allowed — the electrostatic endgame.' },
    ],
    legend: legend(
      'The hallway, taken to its logical extreme: threads of silicon a few nanometres across. Perfect gate control — but each thread is a narrow road, so it carries little current. That trade-off is why industry chose wider sheets for now.',
      'The doorman, wrapped around the entire circumference of every wire. Nothing sneaks past — the strongest "off" the geometry can offer.'
    ),
  },

  future: {
    file: 'models/obj_2.stl',
    orient: 'xdown',
    nmPerUnit: 2.5,                          // research-stage: approximate by design
    anchorNote: 'Research-stage concept model: calibration is approximate (thin layers ≈ 5 nm).',
    classify: { kind: 'gaa' },
    explode: { gate: [0, 22, 0], source: [-12, 0, 0], drain: [12, 0, 0], substrate: [0, -8, 0] },
    chips: [
      { label: 'Measure the thinnest layer', p1: [139.34, 120, 25], p2: [141.34, 120, 25],
        blurb: 'Still ≈ 5 nm — the channel can’t get much thinner. So the next moves are vertical: stack more layers, then stack whole transistors.' },
      { label: 'Measure the full stack', p1: [119.34, 120, 20], p2: [145.34, 120, 20],
        blurb: 'Roughly 65 nm of stacked channel. In CFET research, two complete transistors share a footprint like this — the skyscraper era of the atom-scale city.' },
    ],
    legend: legend(
      'A research-stage stack: channel layers of different shapes and sizes sharing one footprint. When the floor plan can’t shrink, you build upward.',
      'One doorman managing a whole stack of hallways at once. In CFET concepts, even the doormen get stacked.'
    ),
  },

  compareFin: {
    file: 'models/obj_1.stl',
    orient: 'zup',
    filter: { axis: 1, min: 98.77 },
    nmPerUnit: 8 / 7.38,
    anchorNote: 'Calibrated to fin width ≈ 8 nm.',
    classify: { kind: 'body+gate', bodyTopY: 21 },
    explode: { gate: [0, 18, 0], source: [-12, 0, 0], drain: [12, 0, 0], substrate: [0, -8, 0] },
    chips: [],
    legend: legend(
      'Fins: the gate grips each channel on three sides.',
    ),
  },

  compareSheet: {
    file: 'models/obj_4.stl',
    orient: 'xdown',
    nmPerUnit: 2.5,
    anchorNote: 'Calibrated to sheet thickness ≈ 5 nm.',
    classify: { kind: 'gaa' },
    explode: { gate: [0, 20, 0], source: [-12, 0, 0], drain: [12, 0, 0], substrate: [0, -8, 0] },
    chips: [],
    legend: legend(
      'Sheets: the gate wraps each channel on all four sides.',
    ),
  },

  forksheet: {
    file: 'models/obj_3.stl',
    orient: 'ydown',
    nmPerUnit: 2.5,
    anchorNote: 'Calibrated to sheet thickness ≈ 5 nm (research-stage, approximate).',
    classify: { kind: 'gaa' },
    explode: { gate: [0, 20, 0], source: [-12, 0, 0], drain: [12, 0, 0], substrate: [0, -8, 0] },
    chips: [],
    legend: legend(
      'Nanosheets again — but here each pair of stacks shares a central dividing wall (the grey ridge between them). The wall lets an n-type and a p-type transistor stand closer together than separate stacks ever could.',
      'The doorman wraps each sheet — except where the shared wall gets in the way. A deliberate trade: a little grip for a lot of density.'
    ),
  },
};

// Scale interlude ladder (RESEARCH.md §6), sizes in nm.
export const SCALE_LADDER = [
  { nm: 80000, label: 'Human hair', note: 'about 80,000 nm across' },
  { nm: 7000,  label: 'Red blood cell', note: 'about 7,000 nm' },
  { nm: 100,   label: 'Coronavirus', note: 'about 100 nm' },
  { nm: 8,     label: 'Transistor fin', note: 'about 8 nm wide' },
  { nm: 2.5,   label: 'DNA helix', note: 'about 2.5 nm across' },
  { nm: 0.2,   label: 'Silicon atom', note: 'about 0.2 nm' },
];

export function formatNm(nm) {
  if (nm >= 1000) {
    const um = nm / 1000;
    return `${um >= 10 ? Math.round(um) : um.toFixed(1)} µm`;
  }
  if (nm >= 10) return `${Math.round(nm)} nm`;
  if (nm >= 1) return `${nm.toFixed(1)} nm`;
  return `${nm.toFixed(2)} nm`;
}
