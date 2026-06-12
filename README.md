# The Shrinking Transistor

**An interactive history of FET architectures** — a static, scroll-driven
single-page site that tells the story of how the transistor evolved when planar
scaling hit its limits: planar MOSFET → FinFET → stacked-nanosheet
gate-all-around → nanowire GAA, with a research-stage CFET/stacking teaser.

Each era pairs museum-style narrative with an interactive 3D model
(rotate / zoom / explode / gate-transparency / part isolation), a live anatomy
legend, and a **measurement ruler** that reports distances in both model units
and calibrated real-world nanometres.

No build step, no server-side code — plain HTML/CSS/JS with ES modules and a
vendored copy of Three.js. Everything that ships is in [`/docs`](docs/).

## Run locally

Any static file server works (ES modules don't run from `file://`):

```bash
cd docs
python3 -m http.server 8123
# open http://localhost:8123
```

## Deploy to GitHub Pages

Two options — pick one:

**Option A — Pages from `/docs` (no workflow needed)**
1. Push this repo to GitHub.
2. Repo **Settings → Pages → Build and deployment**:
   Source = *Deploy from a branch*, Branch = `main`, Folder = `/docs`. Save.
3. The site appears at `https://<user>.github.io/<repo>/`.

**Option B — GitHub Actions workflow (included)**
1. Repo **Settings → Pages → Build and deployment**: Source = *GitHub Actions*.
2. Push to `main`. The included workflow
   ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)) uploads
   `docs/` and deploys it.

Everything is relative-path based, so the site works at any base URL.

## Repository layout

```
docs/                    the deployable site
  index.html             structure + all era copy
  css/style.css          dark lab aesthetic, responsive to 375 px
  js/data.js             palette, model manifests, nm calibration, legend copy, chips
  js/stl.js              STL load → connected-component split → re-orient → clip into parts
  js/viewer.js           shared-renderer viewer system (one WebGL context for all viewers)
  js/measure.js          two-click ruler + scale bar
  js/legend.js           live anatomy legend (shared isolation system)
  js/scale.js            logarithmic "how small is that?" interlude
  js/main.js             page orchestration, rail, lazy loading, compare sync
  models/obj_[1-5].stl   the five teaching models (copies of /FET_stls)
  vendor/three/          Three.js r171 + OrbitControls + STLLoader (vendored, no CDN)
  RESEARCH.md            fact sheet (copy served with the site)
FET_stls/                original model files (untouched)
RESEARCH.md              fact sheet with sources; all copy & calibration derive from it
```

## How the models become colored anatomy

STL carries no color or part names. At load time each file is split into
connected components (the original CAD bodies), re-oriented so the substrate is
down and the channel runs along +X, and classified by size signature
(largest body = substrate/body, thin slab pierced by channel = gate, repeated
slender bodies = fins/sheets/wires). Bodies that merge several roles (e.g. the
silicon body of the planar device) are plane-clipped at the gate faces into
**substrate / source / drain / channel** so the same four-color palette tracks
across every era. Details and the era↔model mapping rationale: [RESEARCH.md §8](RESEARCH.md).

## Measurement calibration

The models are stylized, so each viewer is calibrated on **one anchor
dimension** documented in [RESEARCH.md §7](RESEARCH.md) (e.g. FinFET fin width
≈ 8 nm per Intel's 22 nm node; nanosheet thickness ≈ 5 nm). The calibration
note is also shown in each viewer ("ⓘ scale calibration").

## Testing checklist

- All five STLs load (each era section + compare mode).
- Suggested-measurement chips return the calibrated values
  (fin width ≈ 8 nm, sheet thickness ≈ 5 nm, planar gate ≈ 50 nm…).
- Ruler, orbit, explode, gate slider and legend all work with touch at 375 px.
- `prefers-reduced-motion` disables scroll/explode/ruler animations.
