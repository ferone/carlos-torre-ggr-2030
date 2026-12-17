# Carlos Torre · Golden Globe Race 2030

Two comparison editions share one React 19, TypeScript and Three.js codebase. Each new Git branch builds a different default edition. The existing public sites and their production branches stay independent.

| Audience | Comparison branch | Local preview | Comparison host | Original host |
| --- | --- | --- | --- | --- |
| International sponsors | `redesign/international-v2` | [English](http://localhost:5173/) | [cte2.ikutu.app](https://cte2.ikutu.app/) | [cte.ikutu.app](https://cte.ikutu.app/) |
| Euskadi | `redesign/euskadi-v2` | [ES](http://localhost:5174/) · [EU](http://localhost:5174/?lang=eu) · [EN](http://localhost:5174/?lang=en) | [ct2.ikutu.app](https://ct2.ikutu.app/) | [ct.ikutu.app](https://ct.ikutu.app/) |

## Running the project

Use Node.js 22.12 or newer and pnpm. Run these commands from either comparison branch. Use two terminals to view both sites.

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
| `pnpm dossiers` | Render all four print editions, briefs and cover thumbnails |
| `pnpm film` or `pnpm film --ketch` | Render the desktop and phone assembly films and chapter stills |
| `pnpm film --stills` or `pnpm film --stills --ketch` | Render stills for the dossier |

Chrome or Chromium is needed for browser checks and exports. Set `CHROME_PATH` when the browser is outside the built-in search paths. Install FFmpeg for the film and dossier tools. Generated proofs, captured downloads and uncompressed working files stay in the ignored `.local-work/` directory.

## Editing the campaign

- Edit `FUNDING_PLAN`, package options, expenditure headings, sources and milestones in `src/data/campaignData.ts`. Check the funding arithmetic and regenerate the PDFs after any change. Amounts represent proposed funding, with confirmed cash shown only when supplied by the campaign.
- Keep translations together in the order English, Spanish, Basque. English is the international edition's language. Spanish opens by default for Euskadi.
- The [reference register](docs/sources.md) distinguishes published records, reconstructed geometry, proposed public activities and illustration credits.
- `src/components/Dossier.tsx` is the source for 16-page A4 proposals and two-page briefs. Use `/?print=full&lang=eu` on the Euskadi host to inspect a layout. Printing the website directly opens the brief. The PDF button downloads the full, preprinted document. Chrome exports include selectable text, embedded fonts, document outlines, working links and a QR code. Check page 12 after any layout change because `src/lib/personalize.ts` places a private custom render in its 178 mm-wide window.
- Local uploaded logos and personalised PDF files remain in memory. Users explicitly download the result. The public image gallery reuses photographs supplied in this repository.
- `src/lib/yacht/lines.ts` holds dimensions and reconstructed offsets. `hull.ts` derives sections and waterline contacts. Part builders register resources in `kit.ts`. `scene.ts` coordinates assembly, sea, motion, lighting, paint changes and disposal. `timeline.ts` provides the film and live studio camera path. A shared module is loaded near the viewer. Keep the still fallback and never pass negative bases to GLSL power functions.
- The six chapters and two films are generated from geometry. Use `--preview` for selected rehearsal frames and `--encode-only` to re-encode an existing local master. Regenerate films, stills and dossiers when geometry or lighting changes.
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

Verify the full proposal and brief for all languages, review the sponsor supplement and artwork against the current race rules, and confirm the candidate vessel, commercial terms, cost schedule and any public-sector commitments with the skipper. Keep the preview domains DNS-only and mapped to their own comparison deployments. Update the public website URLs, QR codes, social previews and indexing policy together before any future change to the original domains.
