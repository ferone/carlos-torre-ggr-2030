<img src="assets/icon.svg" width="64" height="64" alt="Carlos Torre GGR 2030">

# Carlos Torre — Golden Globe Race 2030 Sponsorship Platform

Interactive sponsorship and fundraising platform built for Spanish solo ocean sailor **Carlos Torre** ([official GGR skipper profile](https://goldengloberace.com/skippers/carlos-torre/)), targeting the **2030 Golden Globe Race** (30,000 nautical miles, solo, non-stop, pre-1988 yacht & analog navigation technology).

---

## Two Website Versions (Dual-Branch Architecture)

This repository intentionally maintains **two distinct campaign websites** that share the exact same modular 3D yacht & ocean engine (`src/lib/yacht/*` and `src/lib/yachtGeometry.ts`) while differing in audience, language, and branding defaults:

| Version | Git Branch | Audience & Copy | Live Vercel Deployment |
| :--- | :--- | :--- | :--- |
| **Standard International Site** | `main` | English corporate & private sponsorship showcase (*Odyssey Partner* title rights) | `https://carlos-torre-ggr-2030.vercel.app` |
| **Basque Institutional Site** | `euskadi-ggr-2030` | Trilingual (**ES / EU / EN**) pitch for Basque institutions (*Elcano → José Luis Ugarte → Minnehaha Euskadi*, Ikurriña Genoa default, `BasqueLineageSection`) | `https://carlos-torre-ggr-2030-git-euskadi-ggr-2030-ferones-projects.vercel.app` |

> **Important:** Whenever you improve the 3D engine in `src/lib/yacht/` or `src/lib/yachtGeometry.ts`, keep **both `main` and `euskadi-ggr-2030` in sync** so both websites remain at feature parity.

---

## Key Features

### 1. Real-Time 3D Naval Architecture Studio (`Three.js` / WebGL2)
- **Two Geometrically Accurate Pre-1988 GGR Yachts:**
  - **Cape George 36 Cutter** (`10.97m LOA × 3.45m beam × 1.68m draft`): double-ended Norwegian canoe stern, full keel with cutaway forefoot, raised solid bulwarks with teak cap rail, stout `1.45m` bowsprit with bronze gammon iron, curved laminated teak tiller, cutter rig (mainsail, inner staysail, outer yankee/genoa), and stern-hung Hydrovane self-steering.
  - **Endurance 35 Ketch** (`10.67m LOA × 3.35m beam × 1.52m draft`): double-ended canoe stern, full keel with propeller aperture and full-depth keel-hung rudder, flush teak toerail, true **ketch rig** (mizzen mast stepped aft of the cockpit and forward of the rudder post, mizzen boom clearing the Hydrovane), shortened cockpit side benches around a spoked teak & bronze helm wheel on a binnacle pedestal with grounded stainless guard, plus triatic stay and Hydrovane.
- **Distortion-Free Dual-Sail & Exterior Hull Branding:**
  - Upload any custom PNG/SVG logo (or pick instant sample emblems) for **Hull + Mainsail** and independently for the **Genoa (Headsail)**.
  - Both the mainsail and genoa use **isotropic 1:1 planar UV projection** (`computeSailPlanarFrame` + `SailTriangleUV`) with dedicated starboard and port `2048×2048` Dacron textures and ripstop bump maps so logos and wide-spaced typography read upright, left-to-right, and distortion-free from both sides.
- **Live Sea Dynamics & Navigation Simulation:**
  - Shared **Gerstner wave field** (`OceanWaveField`) drives both the WebGL2 ocean shader (with hull waterline foam & stern wake) and real-time buoyancy physics (`BoatMotion`: heave, pitch, roll, heel, yaw, wind gusts, and bow slam detection).
  - **Animated sailcloth** (`AnimatedSail`) with chordwise camber, progressive twist, leech flutter, luffing, hoist/unfurl choreography, and dynamic sheets/boom trim.
  - **Freewheeling bronze propeller** in the keel-rudder aperture autorotating proportionally to boat speed through the water (stops cleanly in drydock).
  - **Bow spray particle system** (`SprayParticles`), animated windex, Hydrovane wind paddle, stern ensign, and live speed (knots) & heel (°) HUD telemetry.
  - **3 Lighting & Sea Moods:** *Dawn*, *Drydock*, and *Storm* (live transitions without scene teardown).
  - **6-Stage Assembly & Exploded Blueprint:** Scrub smoothly from bare watertight hull & internal framing/bulkheads to full ocean sea trial, or toggle Exploded Blueprint.
- **Macro Camera & Studio Controls:**
  - Drag to orbit, right-drag / `Shift+drag` to pan, **mouse-wheel macro zoom** (with HUD toggle between *3D Zoom* and *Page Scroll*), two-finger pinch zoom, **double-click anywhere on the yacht** to raycast-focus and zoom in, fullscreen studio mode (`Esc` to exit), and 9 camera presets (*Hero*, *Main Sail*, *Genoa*, *Hull Logo*, *Port*, *Cockpit*, *Interior Hull*, *Windvane Stern*, *Bow*).

### 2. WebGL 1 Scroll Metamorphosis (`ScrollMorphStage.tsx`)
- `500vh` sticky full-screen canvas driven by damped scroll progress and a raw **GLSL ES 1.00** optical displacement crossfade shader across 6 camera-locked build stages (`public/images/sequence/stage-1..6.webp`).
- Includes a native `<img>` crossfade underlay fallback and hardware GPU safety guards (no negative-base `pow()` calls, canvas revealed only after error-free draw).

### 3. Interactive 30,000 NM Race Course (`RaceCourseSection.tsx`)
- Synchronized 1080p animated route video (`public/video/ggr-route.mp4`) paired with an interactive Natural Earth TopoJSON SVG world map (`world-atlas/land-110m.json`), leg selector, and pre-1988 analog navigation deck.

### 4. Sponsorship Tiers, Pledge Calculator & Printable Dossier
- A `€2,500,000` campaign budget (three years of preparation and the race), shown with its funding plan and what it covers: the title tier (*Odyssey Partner* on `main`, the *Minnehaha Euskadi* alliance on `euskadi-ggr-2030`) from `€1,500,000`, one principal / co-anchor partner at `€500,000`, and five sail partners at `€100,000` each. Official suppliers (in kind), supporting partners (`€10,000–€50,000`) and Nautical Mile pledges come on top.
- On `euskadi-ggr-2030`, every one of those figures comes from the `FUNDING_PLAN` object in `src/data/campaignData.ts`; change it there and the tier cards, budget block, inquiry modal and print brief follow.
- Nautical Mile pledge slider, inquiry modal (copy-to-clipboard + `mailto:`), and `@media print` Executive Sponsorship Dossier PDF layout.

---

## Tech Stack

- **Framework:** React 19 + TypeScript 5 + Vite 6
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`, `@theme` tokens in `src/index.css`)
- **3D Engine:** Three.js (`three` split into its own chunk via `vite.config.ts`)
- **Geography:** `world-atlas` TopoJSON (`land-110m.json` / `land-50m.json`)
- **Icons & Fonts:** `lucide-react`, Cormorant Garamond, Plus Jakarta Sans, JetBrains Mono
- **Package Manager:** `pnpm`

---

## Local Development

```bash
pnpm install
pnpm dev              # Start Vite dev server
pnpm exec tsc -b      # Strict TypeScript check (noUnusedLocals + noUnusedParameters)
pnpm build            # Type-check + production bundle (dist/)
pnpm preview          # Preview production build locally
```

### Switching Between the Two Websites Locally

```bash
git switch main              # Standard international website
git switch euskadi-ggr-2030  # Basque Government trilingual website
```

### Regenerating the Route Video (Optional, Linux/macOS)

`scripts/render_route_video.py` (Python + Pillow + `ffmpeg`) regenerates `public/video/ggr-route.mp4` and `public/video/ggr-route-poster.webp` from `node_modules/world-atlas/`. Note that `RAW_WAYPOINTS` in that script and `SVG_ROUTE_COORDS` in `src/components/RaceCourseSection.tsx` must stay synchronized.

---

## Repository Layout

```text
├── assets/                     # App icon SVG
├── public/
│   ├── images/art/             # Hero, chartroom & Basque lineage artwork (on euskadi branch)
│   ├── images/carlos/          # Skipper photography
│   ├── images/sequence/        # 6 camera-locked build morph frames (stage-1..6.webp)
│   └── video/                  # 30,000 NM animated route MP4 + WebP poster
├── scripts/
│   └── render_route_video.py   # Route video generator
├── src/
│   ├── App.tsx                 # Top-level state (brand, logos, modal, print brief)
│   ├── index.css               # Tailwind v4 theme tokens & @media print rules
│   ├── data/campaignData.ts    # Copy, yacht specs, swatches, route legs, tiers, FUNDING_PLAN
│   ├── data/inquiryTiers.ts    # Inquiry-form tier options built from the data (euskadi-ggr-2030)
│   ├── components/             # UI sections + ScrollMorphStage + Yacht3DAssembly
│   └── lib/
│       ├── sponsorEmblems.ts   # Inline SVG sample emblems
│       ├── yachtGeometry.ts    # Public facade for buildComplexYacht & texture factories
│       └── yacht/              # Modular 3D naval architecture & ocean engine
│           ├── types.ts        # Shared types (YachtModelId, SailTriangleUV, etc.)
│           ├── kit.ts          # YachtKit disposable tracker & shared PBR materials
│           ├── hull.ts         # Parametric hull, watertight end-caps, deck, waterline
│           ├── hullParts.ts    # Outer skin (cutaway-ready), liner, frames, 4 bulkheads, sole
│           ├── interiorParts.ts# Furnished V-berth, head, saloon, water tanks, galley, chart/SSB, diesel
│           ├── deckParts.ts    # Cockpit, benches, bulwarks/toerail, cabin, ports, dodger
│           ├── hardwareParts.ts# Winches with drum wraps, tracks, organizers, clutches, lifebuoy, liferaft
│           ├── rigParts.ts     # Masts, rigging, rudder, prop, tiller/wheel, backstay ensign, multi-leg sheets
│           ├── sails.ts        # AnimatedSail + isotropic 1:1 planar UV projection
│           ├── textures.ts     # Procedural teak, laminate, hull, 2048px main & genoa textures
│           ├── ocean.ts        # Gerstner OceanWaveField, WebGL2 ocean/sky shaders, SEA_MOODS
│           ├── boatMotion.ts   # Wave-sampled buoyancy, heel, pitch, roll, yaw & bow impact
│           └── spray.ts        # Bow spray particle emitter
├── CLAUDE.md                   # Compact Claude Code repo guide
├── GEMINI.md                   # Comprehensive LLM/AI engineering handoff guide
└── README.md                   # This file
```
