# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A single-page sponsorship showcase for sailor Carlos Torre's Golden Globe Race 2030 campaign. It is a static Vite + React 19 + TypeScript app. There is no backend, router, test suite, or linter.

## Commands

```bash
pnpm install
pnpm dev            # Vite dev server
pnpm build          # tsc -b && vite build  (type-check is part of the build)
pnpm preview        # serve dist/
pnpm exec tsc -b    # type-check only
```

`tsc -b` is the only automated check. `tsconfig.app.json` sets `strict`, `noUnusedLocals`, and `noUnusedParameters`, so an unused import or variable fails the build.

## Architecture

**State lives in `src/App.tsx` and flows down as props.** App owns the sponsor "personalization" state: `brandName`, `sponsorLogoDataUrl` (held in memory as a data URL), `logoOptions`, and the inquiry modal's open state and selected tier. Several components render this state: Navbar, Hero, the morph stage's sponsor pill, the 3D hull and sail textures, the Sponsorship section, the Footer, the modal, and the print brief. `RaceCourseSection`, `SkipperSection` and `MediaImpactSection` take no props. In `Yacht3DAssembly`, the logo is set either by a file upload or by picking a `SAMPLE_SPONSOR_EMBLEMS` entry (inline SVG data URLs in `src/lib/sponsorEmblems.ts`), and that is also where the logo options are edited. Nothing is persisted. The inquiry form only sets `submitted = true` locally, then offers copy-to-clipboard, `mailto:`, and `window.print()`.

**Content is centralized in `src/data/campaignData.ts`.** It holds the stage copy, yacht specs, hull swatches, route legs, sponsorship tiers, and so on. Data in this file is coupled to other parts of the app:
- `MORPH_STAGES[].image` points to `public/images/sequence/stage-N.webp`. `ScrollMorphStage` takes its segment count from `MORPH_STAGES.length`, but the ocean-phase ramp is hard-coded by stage index (`(scaled - 2.6) / 1.2`).
- `ROUTE_LEGS[].videoTimestampSec` seeks into `public/video/ggr-route.mp4`. These timestamps are hand-set and must stay in sync with the rendered video.
- Inquiry tiers are passed by id, not by label. `src/data/inquiryTiers.ts` builds `INQUIRY_TIERS` (`{ id, label }`) from the title tier, `SUPPORTING_TIERS` and the Nautical Mile pledge, and `SponsorInquiryModal` renders its `<select>` from that list in the current language. The callers in `App.tsx` and `SponsorshipSection.tsx` pass an `InquiryTierId` (`TITLE_INQUIRY_TIER.id` is the default; the Nautical Mile button also passes its pledge as a separate `tierDetail` string). Every tier price and count is derived from `FUNDING_PLAN` through `formatEur` in `campaignData.ts`, so do not type an amount anywhere else. `campaignData.ts` must import only types from `src/lib/i18n.ts`, because `i18n.ts` imports its values.

**`ScrollMorphStage.tsx` uses raw WebGL 1, not three.js.** It is a `500vh` section with a sticky full-screen canvas. Scroll progress is damped in a `requestAnimationFrame` loop and drives a GLSL ES 1.00 fragment shader that crossfades between adjacent stage textures. React state is updated only when the stage index or the integer percent changes. Hardware-safety rules (see commit 56d37f7, which fixed black screens on real GPUs):
- Never call `pow()` with a possibly negative base in the shader. Square values by multiplying them instead.
- The canvas stays at `opacity-0` until a draw finishes with `gl.getError() === NO_ERROR`. A native `<img>` crossfade underlay is always rendered as the fallback. Keep both paths working.

**The three.js yacht is `Yacht3DAssembly.tsx` plus `src/lib/yachtGeometry.ts` (a facade) and the modules in `src/lib/yacht/`.**
- `yacht/hull.ts` is the single source of hull shape: `hullSectionAt(model, u)` (canoe body plus full keel), `deckHeightAt()`, the float line `DWL_Y` and the waterline profile for the ocean shader. Every other part (liner, frames, deck, cabin, stanchions, chainplates, rudder) derives its position from these functions, so do not hard-code coordinates that must touch the hull. The liner is offset inward along the section normal (`insetPoint`), which is why the interior can never pierce the skin.
- The part builders are `hullParts.ts` (skin, liner, frames, stringers, bulkheads, sole), `deckParts.ts` (deck with cockpit opening, lofted cabin trunk, dodger; exports `DeckLayout`), `hardwareParts.ts`, and `rigParts.ts` (rig, sails, steering, and the per-frame `animate()` that trims the boom, sheets and rudder). `buildComplexYacht()` assembles them into one group per build stage and returns a `BuiltYachtMeshes`.
- Create every geometry, material and texture through the `YachtKit` in `yacht/kit.ts` (`kit.geom()`, `kit.mat()`, `kit.tex()`, or the `kit.mesh/rod/tube/box` helpers). Its arrays become `disposables`. Anything created outside the kit leaks when the model is switched.
- `yacht/sails.ts` (`AnimatedSail`) rebuilds sail cloth every frame with camber, twist, flutter and hoist. Both the mainsail and the yankee/genoa are two single-sided faces sharing one position buffer with isotropic 1:1 planar UVs (`computeSailPlanarFrame` / `SailTriangleUV`) and separate starboard/port materials (`mainSailStbdMat`, `mainSailPortMat`, `genoaStbdMat`, `genoaPortMat`), so logos and typography stay upright, left-to-right, and distortion-free from both sides.
- `yacht/ocean.ts` holds the Gerstner `OceanWaveField`. The same uniforms drive the shader and `heightAt()`, which `boatMotion.ts` samples for heave, pitch and roll. It also holds the ocean and sky shaders and the `SEA_MOODS` presets that follow the Dawn/Drydock/Storm switcher. The yacht stays at the origin and the water scrolls past it (`travel`). Shaders are GLSL ES 3.0 (WebGL2). The `pow()` rule from the morph stage applies here too. Hot reload does not rebuild the scene, so reload the page after editing a shader.
- In the component, the main `useEffect` creates the renderer and scene. It is keyed only on `[selectedModel]`, so it is fully torn down and rebuilt when the model changes. Interactive values (assembly progress, explode factor, orbit camera, wheel zoom toggle, sea mood) are mirrored into refs for the rAF loop instead of re-running that effect. Each build stage animates inside its own window in `STAGE_WINDOWS`. The step buttons jump to the `stop` values in `ASSEMBLY_STEPS`, which always land on a plateau. The interior group copies the hull transform every frame; keep it that way. Branding changes are hot-swapped by a separate effect that replaces `hullExteriorMat.map`, `mainSailStbdMat.map`, `mainSailPortMat.map`, `genoaStbdMat.map`, and `genoaPortMat.map` and disposes the old textures.

**`RaceCourseSection.tsx`** draws the land as an SVG using an equirectangular projection (`CENTER_LON = 0`, latitude clamped to ±72°) of `world-atlas/land-110m.json`, which is imported directly as JSON. The route line is drawn from `SVG_ROUTE_COORDS`, a hand-copied duplicate of `RAW_WAYPOINTS` in `scripts/render_route_video.py`. It uses unwrapped longitudes past 180°, which are normalized and split at the antimeridian. `vite.config.ts` splits `three` and the atlas data into their own chunks (`manualChunks`).

**Print brief.** `App.tsx` contains a hidden `<aside className="print-only-brief">`. The `@media print` rules in `src/index.css` show it and hide `nav`, `video`, `canvas`, and `.no-print`. This is the "Executive Sponsorship Dossier" produced by `window.print()`.

## Styling

Tailwind v4 is loaded via `@tailwindcss/vite`, and there is no `tailwind.config`. Theme tokens (`--color-brass`, `--color-abyss`, and others) and fonts are declared in the `@theme` block of `src/index.css`. In practice, components use hex arbitrary values such as `bg-[#040B14]`, `text-[#D4A253]`, and `text-[#F0C97E]`; follow that convention when editing existing components. Fonts load from Google Fonts in `index.html`: Cormorant Garamond for display, Plus Jakarta Sans for body, and JetBrains Mono through the custom `.font-mono-tech` class. Icons come from `lucide-react`.

## Route video asset pipeline

`scripts/render_route_video.py` (Python, Pillow, ffmpeg) regenerates `public/video/ggr-route.mp4` and `ggr-route-poster.webp`. It must run from the repo root after `pnpm install`, because it reads `node_modules/world-atlas/land-50m.json` and `countries-110m.json`. It hard-codes Linux paths (`/usr/bin/ffmpeg`, `/usr/share/fonts/...`, `/tmp/route_check`), so it will not run on Windows without edits. It uses the same equirectangular projection as the SVG map, but clamps latitude to ±74° instead of ±72°. If you change the route, update `RAW_WAYPOINTS` (here) and `SVG_ROUTE_COORDS` (in `RaceCourseSection.tsx`) together. After re-rendering, re-check `ROUTE_LEGS[].videoTimestampSec`.
