# GEMINI.md — Complete Project & Engineering Handoff Guide

This document is a comprehensive technical brief for any LLM or engineer taking over **Carlos Torre — Golden Globe Race 2030** (`ferone/carlos-torre-ggr-2030`). Read this before making edits so you understand both website versions, the modular 3D engine, invariants, and deployment rules.

---

## 1. Project Overview & Dual-Website Topology

This is a **static Vite 6 + React 19 + TypeScript 5 + Tailwind CSS v4** application (no backend, no router, no test suite, no linter). Automated validation is strictly `pnpm build` (`tsc -b && vite build`), where `tsconfig.app.json` enforces `strict`, `noUnusedLocals`, and `noUnusedParameters`.

### CRITICAL: Two Live Website Versions Exist in This Repo
Do **NOT** collapse or forget either branch:

1. **`main` — Standard International Sponsorship Site**
   - Language: English only (`src/lib/i18n.ts` does not exist on `main`).
   - Default branding: `brandName = 'YOUR BRAND'`, `sponsorLogoDataUrl = null`, `genoaLogoDataUrl = SAMPLE_SPONSOR_EMBLEMS[0].dataUrl`.
   - Production URL: `https://carlos-torre-ggr-2030.vercel.app`
2. **`euskadi-ggr-2030` — Basque Government Institutional Pitch Site**
   - Language: Trilingual (`es` / `eu` / `en`) powered by `src/lib/i18n.ts` (`t(text, lang)`).
   - Extra section: `src/components/BasqueLineageSection.tsx` (*Elcano → José Luis Ugarte → Minnehaha Euskadi*) + provenance callout inside `Yacht3DAssembly.tsx`.
   - Default branding: `MINNEHAHA EUSKADI` emblem on hull & mainsail, **Basque Ikurriña** (`DEFAULT_GENOA_EMBLEM`) on the genoa, and `EUSKADI_COPY_OVERRIDES` passed to `buildComplexYacht(...)` and texture builders.
   - Vercel branch URL: `https://carlos-torre-ggr-2030-git-euskadi-ggr-2030-ferones-projects.vercel.app` (protected by Vercel Deployment Protection; visible when signed into Vercel).

### Branch Synchronization Rule
The entire 3D engine directory (`src/lib/yacht/*`) and facade (`src/lib/yachtGeometry.ts`) MUST remain **byte-for-byte identical** across `main` and `euskadi-ggr-2030`:
```bash
# Always verify parity after editing 3D code:
git diff --stat main..euskadi-ggr-2030 -- src/lib/yacht src/lib/yachtGeometry.ts
```
When updating `src/components/Yacht3DAssembly.tsx`, apply equivalent changes to both branches while preserving each branch's copy (`i18n` + `EUSKADI_COPY_OVERRIDES` + `provenanceBox` on `euskadi-ggr-2030`; English copy on `main`).

---

## 2. State & Component Architecture

- **`src/App.tsx`** owns all runtime state (in memory, nothing persisted):
  - `brandName`, `sponsorLogoDataUrl`, `sponsorLogoName`
  - `genoaLogoDataUrl`, `genoaLogoName`
  - `logoOptions` (`LogoRenderOptions`: `scale`, `hullTone`, `sailTone`, `showNameWithLogo`)
  - `modalOpen`, `selectedTier` (an `InquiryTierId`), `tierDetail` (and `lang` on `euskadi-ggr-2030`)
- **`src/data/campaignData.ts`** holds all static campaign copy, `YACHT_SPECS`, `HULL_SWATCHES`, `MORPH_STAGES`, `ROUTE_LEGS`, `ODYSSEY_BENEFITS`, and `SUPPORTING_TIERS`.
  - Coupling alerts:
    - `MORPH_STAGES[].image` maps to `public/images/sequence/stage-N.webp`; ocean-phase ramp in `ScrollMorphStage.tsx` uses `(scaled - 2.6) / 1.2`.
    - `ROUTE_LEGS[].videoTimestampSec` seeks into `public/video/ggr-route.mp4`.
    - `SVG_ROUTE_COORDS` in `RaceCourseSection.tsx` mirrors `RAW_WAYPOINTS` in `scripts/render_route_video.py`.
    - Inquiry tiers are passed to `SponsorInquiryModal` as ids (`InquiryTierId`); its options come from `INQUIRY_TIERS` in `src/data/inquiryTiers.ts`, and every tier price and count derives from `FUNDING_PLAN` in `campaignData.ts`.
- **Print-to-PDF Dossier:** `App.tsx` renders `<aside className="hidden print-only-brief">`. `@media print` in `src/index.css` hides `nav`, `video`, `canvas`, and `.no-print`, turning `window.print()` into an Executive Sponsorship Brief.

---

## 3. Modular 3D Yacht & Ocean Engine (`src/lib/yacht/`)

### Coordinate System Convention (NEVER Violate)
- **`+X`**: Forward (bow at `+L/2`, stern at `-L/2`)
- **`+Y`**: Up (`DWL_Y = -0.17`, `PAINT_WL_Y = -0.10`; at full sea trial `yachtGroup.position.y` lifts by `floatOffset = -DWL_Y = +0.17` plus dynamic wave heave)
- **`+Z`**: Starboard (viewer from `+Z` sees `+X` to screen-right and `-X` to screen-left)
- **`-Z`**: Port (viewer from `-Z` sees `-X` to screen-right and `+X` to screen-left)

### Single Source of Truth for Hull Geometry (`src/lib/yacht/hull.ts`)
Every structural and deck component MUST derive coordinates from `hull.ts` rather than hard-coding offsets:
- `hullDims(model)`:
  - `cape-george-36`: `length = 10.97`, `maxBeam = 3.45`, `sternTaper = 0.62`, `keelDepth = 1.30`
  - `endurance-35`: `length = 10.67`, `maxBeam = 3.35`, `sternTaper = 0.54`, `keelDepth = 1.15`
- `keelAftX(model)` (`-3.55` CG36 / `-3.72` E35) and `rudderStockX(model)` (`-3.96` CG36 / `-4.16` E35)
- `cockpitBounds(model)`:
  - `cape-george-36`: `u0 = 0.16, u1 = 0.315, halfWidth = 0.66`
  - `endurance-35`: `u0 = 0.19, u1 = 0.335, halfWidth = 0.64` (shifted forward so the mizzen mast sits aft of the cockpit and forward of the rudder post)
- `hullSectionAt(model, u)` returns `point(tHalf)` (outer skin) and `insetPoint(tHalf, inset)` (inward normal offset so the interior liner & frames never poke through the skin).
- `buildHullSideGeometry(model, side)` includes **watertight end-caps** (`addEndCap`) closing both the sternpost (`u = 0`) and stempost (`u = 1`) to `z = 0` with outward normals and continuous livery UVs.
- `buildDeckGeometry(model)` runs full length `u = 0.0..1.0` out to `edge = sec.point(1)[1] * 1.002` with a real cockpit cutout so zero water is visible through hull-deck seams.

### Module-by-Module Map
| File | Responsibility |
| :--- | :--- |
| `src/lib/yacht/types.ts` | `YachtModelId`, `LogoRenderOptions`, `SailTriangleUV`, `SailBrandingMeta`, `DEFAULT_LOGO_OPTIONS` |
| `src/lib/yacht/kit.ts` | `YachtKit`: creates and tracks every `BufferGeometry`, `Material`, and `Texture` in `.geometries`/`.materials`/`.textures` for leak-free disposal when switching yacht models. **Always allocate via `kit.geom()`, `kit.mat()`, `kit.tex()`, `kit.mesh()`, `kit.rod()`, `kit.tube()`, `kit.box()`.** |
| `src/lib/yacht/hull.ts` | Parametric hull equations, watertight stern/bow caps, liner, sheer rim, deck with cockpit opening, waterline profile sampler for the ocean shader. |
| `src/lib/yacht/hullParts.ts` | Outer skin (split starboard/port for cross-section cutaway), bronze stem band, inner laminate liner, split ring frames, longitudinal stringers, 4 plywood bulkheads (companionway, saloon, V-berth, watertight bow crash bulkhead), teak-and-holly sole with bilge-tank inspection opening, mast compression post (`x = 0.55` CG36 / `0.90` E35), and `setCutaway(enabled)` toggle. |
| `src/lib/yacht/interiorParts.ts` | Complete authentic Cape George 36 / Endurance 35 furnished offshore interior: forepeak chain locker, hull-fitted V-berth double bed + forward reserve water tank, port manual marine head & vanity, starboard oilskin wet locker, saloon drop-leaf teak table & sea-berth settees, 300L keel-sump freshwater tank + supply piping, bulkhead cabin heater, port L-galley (gimballed 2-burner stove/oven, sink with brass hand-pump, dish rack), starboard pre-1988 chart table (procedural paper ocean chart, sextant box, red night lamp, HF/SSB + VHF radios, brass clock & barometer), teak companionway stairs, 3-cylinder marine diesel engine + prop shaft, 220L fuel tank, AGM batteries & quarter berth. |
| `src/lib/yacht/deckParts.ts` | Teak deck, **raised solid bulwarks + teak cap rail (CG36)** vs **flush teak toerail (E35)**, cockpit well & benches (**shortened aft on E35** so the helm wheel never collides), lofted cabin trunk, companionway + sliding hatch, 4 oval bronze portlights/side, grab rails, dorades, forehatch, canvas dodger. Exports `DeckLayout`. |
| `src/lib/yacht/hardwareParts.ts` | Primary/secondary coaming winches & coachroof halyard winches (all with coiled drum wraps), bronze deck organizers & rope clutches, Genoa & staysail T-tracks with sliding sheave cars, coaming cheek fairleads, bridge compass pod, cleats, sampson post, windlass, plough anchor + chain, pulpit/pushpit/stanchions + double lifelines, **full 360° closed SOLAS orange lifebuoy ring** with white reflective bands & stainless hanger bracket on pushpit, liferaft in teak cradle chocks with over-top straps, mainsheet traveller (ahead of mizzen on E35), nav lights. Exports exact `RoutingAnchors`. |
| `src/lib/yacht/rigParts.ts` | Full-depth keel-hung rudder (`yBot` sampled at `kAftX + 0.38`) with bronze heel shoe & 3 pintles, **freewheeling 3-blade bronze propeller** (`prop.rotation.x = f.travel * 5.2`), **curved teak tiller (CG36)** vs **spoked teak/bronze helm wheel + grounded stainless U-arch binnacle guard bolted to sole (E35)**, stern Hydrovane, main mast & rigging, bowsprit + gammon iron, **true ketch mizzen mast & boom (E35)** stepped aft of cockpit & forward of rudder stock while clearing the Hydrovane, **Spanish ensign seized directly onto the backstay wire (no stern stick)**, dual-face branded mainsail + dual-face branded genoa, staysail (`jibTrim * 0.82` for clean slot), mizzen sail, **multi-leg realistic running rigging** (working & lazy Yankee sheets → primary winches, working & lazy staysail sheets → secondary winches, 4:1 mainsheet tackle + boom/mast-base/organizer/clutch lead → starboard coachroof winch, main halyard → port coachroof winch, 2:1 mizzen sheet), and per-frame `animate(YachtAnimateInput)`. |
| `src/lib/yacht/sails.ts` | `computeSailPlanarFrame(tack, head, clew, face)` (isotropic 1:1 planar UV projection) and `AnimatedSail` (dynamic vertex camber, twist, leech flutter, luffing, hoist). |
| `src/lib/yacht/textures.ts` | Procedural CanvasTextures: teak deck, interior CSM laminate, ensign, hull exterior livery (`2048×512`), ripstop Dacron bump map, plain Dacron, **distortion-free `2048×2048` mainsail** (`createSailBrandingTexture`), **distortion-free `2048×2048` genoa** (`createGenoaBrandingTexture`), and PMREM twilight environment map. |
| `src/lib/yacht/ocean.ts` | `OceanWaveField` (shared 6-component Gerstner wave model), `createOceanSurface` (GLSL ES 3.00 water with hull waterline foam & wake), `createSkyDome`, and `SEA_MOODS` (`dawn`, `drydock`, `storm`). |
| `src/lib/yacht/boatMotion.ts` | Samples `OceanWaveField.heightAt()` at bow/stern/port/starboard to compute realistic heave, pitch, roll, steady heel, yaw, yaw-rate (drives rudder & helm wheel/tiller), wind gusts, and bow slam impact. |
| `src/lib/yacht/spray.ts` | Dynamic `Points` particle pool emitting bow spray bursts on wave impacts. |
| `src/lib/yachtGeometry.ts` | Public facade exporting `buildComplexYacht`, `BuiltYachtMeshes`, `YachtCopyOverrides`, and texture factories. |

---

## 4. Crucial Invariants & Gotchas

1. **WebGL Shader Hardware Safety (`ScrollMorphStage.tsx` & `src/lib/yacht/ocean.ts`):**
   - **NEVER call `pow(x, y)` with a possibly negative `x`** in GLSL — real GPUs produce `NaN` / black screen! Always clamp `max(0.0, x)` or multiply `x * x`.
   - `ScrollMorphStage.tsx` uses raw WebGL 1 (GLSL ES 1.00) and keeps the `<canvas>` at `opacity-0` until a draw succeeds with `gl.getError() === gl.NO_ERROR`, with an `<img>` underlay fallback. Keep both paths intact.
   - `ocean.ts` uses WebGL2 (GLSL ES 3.00). Vite HMR does not rebuild shaders inside the Three.js `useEffect` — reload the browser after editing shaders.
2. **React Effect Keying in `Yacht3DAssembly.tsx`:**
   - The main Three.js scene `useEffect` MUST stay keyed ONLY on `[selectedModel]`.
   - Interactive values (`assembly`, `exploded`, `orbitTarget`, `wheelZoomEnabled`, `lightingMood`, `seaLift`) are mirrored into `useRef`s for the `requestAnimationFrame` loop.
   - Branding updates hot-swap all 5 textures (`hullExteriorMat`, `mainSailStbdMat`, `mainSailPortMat`, `genoaStbdMat`, `genoaPortMat`) in a separate `useEffect` and `.dispose()` the replaced maps.
   - `interiorLinerGroup` MUST copy `hullGroup.position` and `hullGroup.scale` every frame so framing never pierces the hull during assembly or exploded views.
3. **Sail UV & Dual-Face Branding Rule:**
   - Branded sails (`main` and `yankee`/genoa) use `faces: 'branded'` with separate `starboard` and `port` materials (`side: THREE.FrontSide`) sharing one vertex position buffer. Because an asymmetric sail triangle mirrors horizontally between starboard and port views, each side uses its own `SailTriangleUV` (`stbdTri`, `portTri`) so text, logos, batten pockets, and UV strips align accurately on both sides with zero distortion.
4. **Curve Stability (`CatmullRomCurve3`):**
   - Never pass duplicate consecutive points to `kit.tube(...)` — centripetal Catmull-Rom splines divide by zero segment length and produce `NaN` normals/vertices.
5. **Memory Leaks:**
   - Never create geometries, materials, or textures outside `YachtKit` inside `src/lib/yacht/*`.
6. **Build & Verification Workflow:**
   - Always run `pnpm build` on **both** `main` and `euskadi-ggr-2030` before pushing.
   - Pushing to `origin`:
     ```bash
     git push origin main euskadi-ggr-2030
     ```
     Vercel automatically deploys both branches (`main` → production alias, `euskadi-ggr-2030` → branch preview alias).
