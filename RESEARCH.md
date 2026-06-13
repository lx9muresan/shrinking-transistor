# RESEARCH.md — Fact sheet for "The Shrinking Transistor"

All era copy and the ruler's nm calibration table are written strictly from the
facts below. Where sources disagree or a figure is uncertain, the site uses
approximate phrasing ("roughly", "about") or omits the number.

Compiled June 2026.

---

## 1. The planar era (1959/1960 → 2011)

| Fact | Value | Source |
|---|---|---|
| First working MOSFET | 1959–1960, Mohamed Atalla & Dawon Kahng, Bell Labs | [Wikipedia — MOSFET](https://en.wikipedia.org/wiki/MOSFET) |
| Moore's law formulated | 1965 (Gordon Moore) | widely documented; [WikiChip — technology node](https://en.wikichip.org/wiki/technology_node) |
| Dennard scaling formulated | 1974, Robert Dennard (IBM) | [Wikipedia — Dennard scaling](https://en.wikipedia.org/wiki/Dennard_scaling) |
| Intel 4004 | 1971, 10 µm process, 2,300 transistors | [Wikipedia — Intel 4004](https://en.wikipedia.org/wiki/Intel_4004), [WikiChip — 4004](https://en.wikichip.org/wiki/intel/mcs-4/4004) |
| Node names ≈ gate length until | ~1997 (0.25 µm node had Lg ≈ 0.20 µm; names became marketing after) | [EEJournal — No More Nanometers](https://www.eejournal.com/article/no-more-nanometers/), [WikiChip — technology node](https://en.wikichip.org/wiki/technology_node) |
| Intel 90 nm node (2003) physical gate length | ~45–50 nm, strained-silicon channel | [Thompson et al., "A 90 nm Logic Technology Featuring 50nm Strained Silicon Channel" (IEEE 2002)](https://ewh.ieee.org/r5/denver/sscs/References/2002_12_Thompson.pdf) |
| High-k / metal gate introduced | Intel 45 nm, 2007 | [Semiconductor Digest — gate-first or gate-last](https://sst.semiconductor-digest.com/2010/03/integrating-high-k/) |
| Dennard scaling breakdown | ~2005 (leakage current and threshold voltage stop scaling; power density rises) | [Wikipedia — Dennard scaling](https://en.wikipedia.org/wiki/Dennard_scaling), [SemiEngineering — Dennard's Law](https://semiengineering.com/knowledge_centers/standards-laws/laws/dennards-law/) |

Physics: as planar gate lengths fell to tens of nm, **short-channel effects**
(drain field reaching under the channel, weakening gate control) and **leakage**
(current flowing when the transistor is nominally off) grew — the gate touches
the channel on only one side, and that single-sided grip became insufficient.

## 2. FinFET era (1999 research → 2011/2012 production)

| Fact | Value | Source |
|---|---|---|
| FinFET invented | UC Berkeley team (Chenming Hu, Tsu-Jae King Liu, Jeff Bokor), DARPA-funded project started 1997; "FinFET" structure published 1999 | [UC Berkeley news](https://vcresearch.berkeley.edu/news/radical-new-intel-transistor-based-uc-berkeleys-finfet), [IEEE Spectrum — Origins of Intel's New Transistor](https://spectrum.ieee.org/the-origins-of-intels-new-transistor-and-its-future) |
| First high-volume FinFET | Intel 22 nm "Tri-Gate", announced May 2011; Ivy Bridge CPUs shipped April 2012 | [Wikipedia — 22 nm process](https://en.wikipedia.org/wiki/22_nm_process), [WikiChip — Ivy Bridge](https://en.wikichip.org/wiki/intel/microarchitectures/ivy_bridge_(client)) |
| Intel 22 nm fin dimensions | fin width ~8 nm (reported 8–13 nm depending on where the tapered fin is measured), fin height 34 nm, fin pitch 60 nm | [WikiChip — Ivy Bridge](https://en.wikichip.org/wiki/intel/microarchitectures/ivy_bridge_(client)), [RealWorldTech — Intel's 22nm Tri-Gate](https://www.realworldtech.com/intel-22nm-finfet/), [SemiEngineering — Re-Engineering The FinFET](https://semiengineering.com/re-engineering-the-finfet/) |
| Intel 14 nm fins | ~8 nm wide, 42 nm tall, 42 nm pitch (taller + thinner = better electrostatics — Mark Bohr) | [SemiEngineering — Re-Engineering The FinFET](https://semiengineering.com/re-engineering-the-finfet/) |
| "Tri-gate" meaning | gate contacts the channel on 3 sides (two sidewalls + top) | [RealWorldTech](https://www.realworldtech.com/intel-22nm-finfet/) |

## 3. Nanosheet / gate-all-around era (2017 research → 2022+ production)

| Fact | Value | Source |
|---|---|---|
| First GAA in production | Samsung 3 nm "3GAE" (MBCFET, nanosheets), production announced 30 June 2022 | [Samsung newsroom](https://news.samsung.com/global/samsung-begins-chip-production-using-3nm-process-technology-with-gaa-architecture), [The Register](https://www.theregister.com/on-prem/2022/06/30/samsung-claims-to-be-first-to-produce-3nm-chips/1018855) |
| IBM 2 nm demo (2021) nanosheet dims | 3 stacked sheets, each ~5 nm thick × 40 nm wide, 12 nm gate length, 44 nm pitch; sheet width tunable ~8–50 nm | [Tom's Hardware — IBM 2nm](https://www.tomshardware.com/news/ibm-unveils-worlds-first-2nm-chip-with-nanosheet-tech-intel-and-samsung-to-benefit), [IBM Research blog](https://research.ibm.com/blog/nanosheet-technology-ai-5g), [IEEE Spectrum — Nanosheets](https://spectrum.ieee.org/nanosheets-ibms-path-to-5nanometer-transistors) |
| Intel 18A (RibbonFET GAA + PowerVia) | volume production mid/late 2025; Panther Lake shipped end of 2025, broad availability early 2026 | [Tom's Hardware — 18A vs N2](https://www.tomshardware.com/pc-components/cpus/intels-18a-production-starts-before-tsmcs-competing-n2-tech-heres-how-the-two-process-nodes-compare), [TechPowerUp — Fab 52 ramp](https://www.techpowerup.com/341807/intel-18a-gets-head-start-on-tsmc-n2-with-fab-52-ramp) |
| TSMC N2 (first TSMC nanosheet node) | volume production began late 2025, ramping through 2026 | [Tom's Hardware — 18A vs N2](https://www.tomshardware.com/pc-components/cpus/intels-18a-production-starts-before-tsmcs-competing-n2-tech-heres-how-the-two-process-nodes-compare) |
| Why sheets, not wires | nanosheets give a wider channel (more drive current) than nanowires while keeping all-around gate control; width is a design knob | [Samsung Semiconductor tech blog](https://semiconductor.samsung.com/news-events/tech-blog/3nm-gaa-mbcfet-unrivaled-sram-design-flexibility/), [IEEE Spectrum](https://spectrum.ieee.org/nanosheets-ibms-path-to-5nanometer-transistors) |

## 4. Nanowire GAA (research / specialized)

- Stacked lateral nanowires are the electrostatic ideal (gate wraps the entire
  perimeter of a channel only a few nm across) but each wire carries little
  current, so industry chose wider nanosheets for production logic.
  Research devices use wire diameters of roughly ~5 nm.
  Source: [MDPI Nanomaterials — Vertically Stacked GAA Nanosheet and Nanowire Scaling](https://www.mdpi.com/2079-4991/12/10/1739),
  [IEEE Spectrum — Nanosheets](https://spectrum.ieee.org/nanosheets-ibms-path-to-5nanometer-transistors).

## 5. CFET / future (research — clearly labeled as such on the site)

| Fact | Value | Source |
|---|---|---|
| CFET concept | nFET stacked vertically on pFET → roughly half the footprint of a side-by-side pair | [imec — CFET on roadmap](https://www.imec-int.com/en/articles/imec-puts-complementary-fet-cfet-logic-technology-roadmap) |
| imec functional monolithic CFETs | VLSI 2024: 18 nm gate length, 60 nm gate pitch, 50 nm vertical n/p separation | [imec press release](https://www.imec-int.com/en/press/imec-demonstrates-functional-monolithic-cfet-devices-stacked-bottom-and-top-contacts) |
| TSMC monolithic CFET inverter | IEDM 2024, 48 nm gate pitch | [Mark Lapedus / Semiconductor Insights](https://marklapedus.substack.com/p/imec-tsmc-samsung-ibm-make-progress), [eeNews Europe](https://www.eenewseurope.com/en/iedm-cfets-make-progress-at-5nm-and-7angstrom/) |
| imec roadmap target | CFET around the A7/A5 nodes, ~2031–2032 | [imec](https://www.imec-int.com/en/articles/imec-puts-complementary-fet-cfet-logic-technology-roadmap), [Semiconductor Insights](https://marklapedus.substack.com/p/imec-tsmc-samsung-ibm-make-progress) |
| Forksheet | imec intermediate concept: sheet pairs sharing a dielectric wall | [imec](https://www.imec-int.com/en/articles/imec-puts-complementary-fet-cfet-logic-technology-roadmap) |

## 6. Scale ladder ("how small is that?")

| Object | Size | Source |
|---|---|---|
| Human hair | ~50,000–100,000 nm (site uses ~80,000 nm) | [NNCI — What is Nano](https://nnci.net/what-nano), [NIST scale chart](https://www.nist.gov/system/files/documents/2017/05/09/doe-scale-of-things-18-jan-05.pdf) |
| Red blood cell | ~7,000–8,000 nm | [NIST scale chart](https://www.nist.gov/system/files/documents/2017/05/09/doe-scale-of-things-18-jan-05.pdf) |
| Virus (coronavirus) | ~100 nm (viruses range ~30–150 nm) | [Curious / Australian Academy of Science](https://www.science.org.au/curious/technology-future/how-small-nanoscale-small) |
| FinFET fin width | ~8 nm | see §2 |
| DNA double helix diameter | ~2.5 nm | [NIST scale chart](https://www.nist.gov/system/files/documents/2017/05/09/doe-scale-of-things-18-jan-05.pdf) |
| Silicon atom | ~0.2 nm | [NNCI — What is Nano](https://nnci.net/what-nano) |

## 7. Ruler calibration table (model units → nm)

The STL files are stylized, blocky teaching models — they are **not** to a
uniform scale. Each era's viewer is calibrated on **one anchor dimension**
(chosen to match a published figure for that era); every other measurement is
converted with the same factor and is therefore approximate. This is disclosed
in a footnote in each viewer.

| Era / viewer | Model | Anchor dimension (model units) | Real value | nm per unit |
|---|---|---|---|---|
| Planar MOSFET | obj_1 (flat device) | gate length = 20 u | ≈ 50 nm (Intel 90 nm node physical gate, 2003 — planar near its limit) | **2.5** |
| FinFET | obj_1 (fin device) | fin width = 7.38 u | ≈ 8 nm (Intel 22 nm fin) | **1.084** |
| Nanosheet GAA | obj_4 (also compare mode) | sheet thickness = 2 u | ≈ 5 nm (IBM/Samsung-class nanosheet) | **2.5** |
| Nanowire GAA | obj_5 | wire side = 2 u | ≈ 5 nm (research-stage wire) | **2.5** |
| Forksheet (future section) | obj_3 | sheet thickness = 2 u | ≈ 5 nm (research-stage) | **2.5** |
| CFET-style stack (future section) | obj_2 | thin layer = 2 u | ≈ 5 nm (research-stage, approximate) | **2.5** |

## 8. Model geometry analysis (why eras map to models the way they do)

The five STLs were analyzed (connected-component split + solid cross-sections
through each gate), and the findings were later confirmed by the labels the
model author **engraved on each gate** (visible in the viewers). This drives an
era ↔ model mapping that differs from the original brief in two places:

- **obj_1** contains **two** devices side by side: a flat-channel device with a
  gate bar on top (gate engraved "Planar FET" — 1-side contact) and a device
  with two fins, labeled p and n, 7.38 u wide × 10 u tall, under a draped gate
  (engraved "FinFET" — 3-side contact; the gate does *not* pass beneath the
  fins). The site splits this file into the Era-1 and Era-2 viewers — and the
  fin device is also the left half of compare mode.
- **obj_2** (gate engraved **"CFET"**) is a vertical stack of five channel
  slabs of mixed thickness (2/2/9/2/3 u) fully wrapped by one gate — the
  CFET-style model in the future section.
- **obj_3** (gate engraved **"Forksheet"**) is 2 sheet-stacks (3 sheets each,
  labeled p and n) flanking a central silicon wall — the forksheet model in
  the future section.
- **obj_4** is the clean nanosheet GAA model (2 stacks × 3 sheets with gate
  material fully between the stacks) — the Era-3 hero and the right half of
  compare mode.
- **obj_5** is a nanowire GAA model (2 stacks × 3 wires of 2×2 u cross-section)
  — the Era-4 hero.
- Each model has a different "up" axis in file coordinates (obj_1: +Z,
  obj_3: −Y, obj_2/4/5: −X); the site re-orients them at load time.
