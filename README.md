# Carlos Torre · Golden Globe Race 2030

Two comparison editions share one React 19, TypeScript and Three.js codebase. Each new Git branch builds a different default edition. The existing public sites and their production branches stay independent.

| Audience | Comparison branch | Local preview | Comparison host | Original host |
| --- | --- | --- | --- | --- |
| International sponsors | `redesign/international-v2` | [English](http://localhost:5173/) | [cte2.ikutu.app](https://cte2.ikutu.app/) | [cte.ikutu.app](https://cte.ikutu.app/) |
| Euskadi | `redesign/euskadi-v2` | [ES](http://localhost:5174/) · [EU](http://localhost:5174/?lang=eu) · [EN](http://localhost:5174/?lang=en) | [ct2.ikutu.app](https://ct2.ikutu.app/) | [ct.ikutu.app](https://ct.ikutu.app/) |

## Running the project

Use Node.js 22.12 or newer and pnpm. Run these commands from either comparison branch. Use two terminals to view both sites. Run `pnpm compare` in a third terminal to open the original and the local version [side by side](http://localhost:5175/).

```sh
pnpm install --frozen-lockfile
pnpm dev:international
pnpm dev:euskadi
```

`pnpm dev`, `pnpm build` and `pnpm preview` default to the edition in `edition.json`. Keep that file and the social metadata in `index.html` specific to each branch. The explicit local modes override the edition.

| Command | Purpose |
| --- | --- |
| `pnpm build` | Strict TypeScript check and Vite production build |
| `pnpm test` | Offline tests for contact, checkout, Stripe webhook handling and hull geometry |
| `pnpm smoke` | Exercise both running servers with Chrome, including the PDF, forms, 3D and axe accessibility checks |
| `pnpm test:studio` | Check buffer sizes, controls, both boats, context fallback, persistence and high-resolution exports |
| `node scripts/recovery.test.mjs http://localhost:4173` | On a production preview, check isolated 3D startup, incomplete configuration, missed preloads, interrupted imports and recovery after a stalled renderer |
| `node scripts/stream.test.mjs` | Check bounded downloads, complete playback, replay, reverse seeks and the native fallback |
| `pnpm test:film` | Verify desktop and phone defaults, 4K decoding, playback and paused seeks across quality changes |
| `pnpm benchmark original ultra eco --cpu4` | Compare orbit rates under Chrome main-thread throttling |
| `pnpm benchmark original auto --software` | Compare the original with Auto under forced SwiftShader |
| `pnpm dossiers` | Render all four print editions, briefs and cover thumbnails |
| `uv run scripts/check-dossiers.py` | Optional print preflight on the exported files, including page sizes, text margins, fonts, links and QR decoding in greyscale |
| `pnpm film` or `pnpm film --ketch` | Render all three versions of each assembly film and the chapter stills |
| `node scripts/index-film.mjs` | Regenerate six keyframe indexes from the published H.264 films and verify each indexed sample against the source MP4 |
| `pnpm film --stills` or `pnpm film --stills --ketch` | Render stills for the dossier |

Chrome or Chromium is needed for browser checks and exports. Set `CHROME_PATH` when the browser is outside the built-in search paths. Install FFmpeg for the film and dossier tools. Generated proofs, captured downloads and uncompressed working files stay in the ignored `.local-work/` directory.

## Offline presentation

Run `pnpm meeting`, then `pnpm test:meeting`. Open `.local-work/meeting/Carlos-Torre-2030/index.html` in a browser. Copy the complete generated folder to the meeting laptop. Select Euskadi in Spanish, Basque or English, or International in English. Use the arrow keys to advance and the fullscreen button to present. Nine slides include the route, both 1080p assembly films, milestones, a proposed three-year funding mix and a closing QR code. The dossiers and summaries open locally. The QR destination and links inside the PDFs require an internet connection.

The generator copies public assets and bundled font licences from a fixed list. Rebuild the folder after changing copy, assets or QR destinations. Keep private documents outside that directory.

## Working with the studio

Open the [live viewer](http://localhost:5173/#yacht-studio), [Lite](http://localhost:5173/?studio=lite#yacht-studio), the [fullscreen Cape George](http://localhost:5173/?studio=4k#yacht-studio) or the [fullscreen Endurance](http://localhost:5173/?studio=4k&boat=endurance#yacht-studio). Drag to orbit, double-click to focus, and press Escape to return. Arrow keys adjust the camera when it has focus.

For a demonstration link, use [Auto](http://localhost:5173/?studio=auto#yacht-studio). Fullscreen links prioritise the player and one small loading still. The surrounding images, film and partner sections mount when the viewer closes, preserving the selected yacht and camera. Keep the module URL in `index.html` in sync with the player entry in `vite.config.ts`.

The upper-left selector shows the current drawing buffer. Auto watches frame intervals over several seconds. It scales down after sustained delays and limits repeated upgrades that the device cannot sustain. When two adjacent settings produce the same stable frame rate, Auto restores the sharper image. Software rendering starts in Lite and can reach HD if sustained performance allows. The instrument line displays the rate of renderer replies and adds CPU when software rendering is detected. Manual choices are stored locally. Lite (640) and Eco (960) suit slower computers. HD (1280), Full HD (1920), QHD (2560) and 4K (3840) are targets for the longest side in pixels. Screen aspect ratio, an 11-megapixel memory limit and device texture limits affect the exact dimensions. A PNG export targets 3840 × 2160 even when the preview runs in Lite. The custom proposal uses a separate 3072 × 1728 image with the entire boat, main and hull detail views.

The player sends camera and assembly state to a module worker when the browser supports a transferable WebGL 2 canvas. Other browsers use the same scene on the main thread. The site pauses off-screen rendering. Use the Motion button to freeze both the vessel and sea while placing artwork. The pre-rendered 35-second films run at 30 fps. 576p is the starting stream on phones and with data saving enabled. Desktop starts at 1080p. Choose 4K explicitly in the film player.

The inline player requests small groups of frames from the existing files using HTTP byte ranges and the Media Source Extensions API. Changing chapters or leaving the viewer cancels outstanding requests. Browsers without codec support, failed reads and incompatible servers use the native MP4 player. The full film dialog and offline deck use the original MP4s directly. The `.index.json` files store only MP4 headers, times and offsets. Keep each index alongside the exact movie used to generate it. `pnpm film` builds the index when encoding. If you replace an MP4 separately, run `node scripts/index-film.mjs` and update the video cache key.

For reproducible performance checks set `STUDIO_URL` to a running build and `ORIGINAL_URL` to the comparison baseline. The defaults are the International development server and the original international site. Run benchmarks separately on an otherwise idle machine. They measure 3D render submissions during a 6.5-second orbit, independent of other CSS animations. Main-thread throttling and software rasterisation simulate different constraints. These numbers do not predict a monitor's actual presentation rate.

## Editing the campaign

- Edit `FUNDING_PLAN`, package options, expenditure headings, sources and milestones in `src/data/campaignData.ts`. Check the funding arithmetic and regenerate the PDFs after any change. Amounts represent proposed funding, with confirmed cash shown only when supplied by the campaign.
- Keep translations together in the order English, Spanish, Basque. English is the international edition's language. Spanish opens by default for Euskadi.
- The [reference register](docs/sources.md) distinguishes published records, reconstructed geometry, proposed public activities and illustration credits.
- `src/components/Dossier.tsx` is the source for 16-page A4 proposals and two-page briefs. Use `/?print=full&lang=eu` on the Euskadi host to inspect a layout. Printing the website directly opens the brief. The PDF button downloads the full, preprinted document. Chrome exports include selectable text, embedded fonts, document outlines, working links and a QR code. Check page 12 after any layout change because `src/lib/personalize.ts` places a private custom render in its 178 mm-wide window.
- Local uploaded logos and personalised PDF files remain in memory. Users explicitly download the result. The public image gallery reuses photographs supplied in this repository.
- `src/lib/yacht/lines.ts` holds dimensions and reconstructed offsets. `hull.ts` derives sections and waterline contacts. Part builders register resources in `kit.ts`. `scene.ts` coordinates assembly, sea, motion, lighting, paint changes and disposal. `timeline.ts` provides the film and live studio camera path. A shared module is loaded near the viewer. Keep the still fallback and never pass negative bases to GLSL power functions.
- The six chapters and two films are generated from geometry. Use `--preview` for selected rehearsal frames and `--encode-only` to re-encode an existing local master. Regenerate films, stills and dossiers when geometry or lighting changes. Bump the video cache key in `filmUrl` in `ScrollMorphStage.tsx` before publishing a new cut.
- The route is illustrative. The map in `Chart.tsx` and the existing Python route renderer use matched waypoints. The historical route film has a different asset pipeline from the assembly films.

## Enquiries and contributions

The default configuration prepares a message locally and lets the visitor copy it or save it and contact the skipper via his published Instagram profile. The website identifies this step before collecting details. No submitted or paid confirmation appears without a provider response.

The Vite development and preview servers run the same request handler as the Vercel function at `/api/campaign`. Set server variables in the process environment locally, or in the correct Vercel environment for deployment. Keep credentials outside Git and client-visible Vite variables.

| Server variable | Purpose |
| --- | --- |
| `CAMPAIGN_EMAIL` | Approved public contact and recipient of enquiries |
| `CAMPAIGN_FROM` | Verified sender for the Resend account |
| `RESEND_API_KEY` | Server-side Resend key |
| `CAMPAIGN_RECIPIENT` | Confirmed recipient entity or individual displayed to contributors |
| `CAMPAIGN_PRIVACY_URL` | Published HTTPS privacy information for these forms |
| `STRIPE_SECRET_KEY` | Use a test key first. Hosted checkout handles card details. |
| `STRIPE_WEBHOOK_SECRET` | Signing secret specific to this host and mode |
| `ENABLE_LIVE_DONATIONS` | Set to `true` only for an authorised live checkout after testing |
| `CAMPAIGN_VERIFIED_EUR` | Optional reconciled cash total in whole euros. Omit to hide the total. |

Configure Stripe to send `checkout.session.completed` and `checkout.session.async_payment_succeeded` to the chosen host's `/api/campaign` and enable payment confirmations for customers in the Stripe dashboard. Give each host its own webhook endpoint and signing secret. Before launch verify that test mode, cancellation, delayed confirmation, webhook retry, payment notifications and incoming enquiries work with the real provider accounts. Reconcile receipts in Stripe. The website keeps no independent payments ledger. Review the recipient, account ownership, privacy text, refunds, and project terms before taking contributions. No tax treatment is promised.

See [Stripe checkout fulfilment](https://docs.stripe.com/checkout/fulfillment), [webhook verification](https://docs.stripe.com/webhooks/signature) and [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys).

## Release checklist

The two sponsor preview branches use `VERCEL_PREVIEW_FEEDBACK_ENABLED=0` for preview builds only. This keeps the Vercel feedback control clear of the full-screen studio.

The lazy 3D and document modules have stable `ct-v1-*.js` entry points. Keep them independent of the React entry chunk. The Vercel rewrites let tabs from earlier builds finish loading. When changing the rendering protocol or PDF call signature, keep a compatible v1 entry point for tabs that are already open. For an end-to-end rollout check, leave a tab at the home page during a branch deployment, then open the studio and export a custom PDF without refreshing.

Verify the full proposal and brief for all languages, review the sponsor supplement and artwork against the current race rules, and confirm the candidate vessel, commercial terms, cost schedule and any public-sector commitments with the skipper. Keep the preview domains DNS-only and mapped to their own comparison deployments. Update the public website URLs, QR codes, social previews and indexing policy together before any future change to the original domains.
