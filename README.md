# Pixel Prestige Website

Premium showcase website for Pixel Prestige (FR/EN), built with Next.js App Router and Tailwind CSS.

The site has an **immersive layer** — a pixel ribbon (the logo) that follows the page and folds into a different shape in every chapter, on top of a dithered "pixel aurora" backdrop. Both are hand-written WebGL2 with **no dependency** (no three.js, no animation library). Without WebGL2, or under `prefers-reduced-motion`, the site falls back to its plain CSS version.

## Stack

- Next.js 16 (App Router, static export)
- TypeScript
- Tailwind CSS v4 — `app/globals.css` (tokens), `app/landing.css` (home sections, `pp-`), `app/immersive.css` (immersive mode, `im-`), `app/pages.css` (inner pages, `pg-`)
- React Hook Form with a small hand-written validation (`lib/contact-validation.ts`)
- Scroll reveals and offscreen animation pausing via shared IntersectionObservers (`lib/reveal-observer.ts`, `lib/offscreen-observer.ts`)

## Immersive layer

| Part | Where | What it does |
|---|---|---|
| Detection | `lib/ribbon/detect.ts` | Inline script run before first paint: sets `<html data-immersive>` when **hardware-accelerated** WebGL2 is available (`failIfMajorPerformanceCaveat`), motion is not reduced and data-saver is off. Without a usable GPU (VMs, remote desktops, lab tools such as PageSpeed) WebGL would run on the CPU and block the page for seconds, so those get the CSS version. The result is cached for the session and the probe canvas is reused by the backdrop. `?immersive=0` forces the fallback. |
| Ribbon | `lib/ribbon/` | One instanced draw call. The ribbon is a strip of tiles; shapes are lists of **folds** applied in the vertex shader (`shapes.ts`, `shaders.ts`). `journey.ts` lists the stops (shape + pose per chapter); `engine.ts` runs the journey. |
| Backdrop | `lib/backdrop/engine.ts` | Very low-resolution canvas (1 canvas pixel = 3–4 screen pixels), ordered dithering, on every page. |
| Fallback backdrop | `.ambient-backdrop` in `app/globals.css` | Static CSS version of the same look (4 px dithered violet nebulas, scattered pixels), shown without a GPU, under reduced motion, and under the canvas while it fades in. |
| Shared | `lib/immersive/gl.ts`, `lib/immersive/scene.ts` | Non-blocking shader compilation; state shared between ribbon and backdrop. |
| Mounting | `components/immersive/` | `useRibbon` (lazy-loads the engine after idle), `RibbonMount` (home), `RibbonAmbient` (inner pages), `BackdropMount`, `Chapter`, `MethodChapter`, `JourneyHud`. |
| Page transitions | `components/layout/PixelCurtain.tsx` | Tiny 2D canvas of big pixels that covers the screen on internal navigation, then dissolves. |
| 404 | `app/not-found.tsx` | Same universe: the ribbon folds into the “0” of a pixel “404” and spins (stop `lost`). Both languages are in the HTML; an inline script picks one from the URL. |
| Easter egg | `components/immersive/SnakeTrigger.tsx`, `SnakeEgg.tsx` | ↑ ↑ ↓ ↓ ← → ← → on the keyboard, or five quick clicks on the "P": a Snake game played with the ribbon. Loaded only when triggered. |

How the journey works: **scroll only chooses the current stop** (with hysteresis); the morph to that stop is **played over time and always completes**, so the ribbon never rests half-folded. It can reverse at any moment and chains straight to the latest target on fast scrolls. To add a chapter, add a shape in `shapes.ts`, a stop in `journey.ts`, and put `data-ribbon-zone="<id>"` / `data-ribbon-anchor="<id>"` in the page.

Layering: backdrop (`z-index: -1`) < ribbon (`1`) < content (`main`, `10`) < header. The ribbon is always *behind* the text.

## Performance & accessibility rules

- The hero `<h1>` and all text are in the server HTML and visible at first paint; nothing is hidden until the engine has actually started (`html[data-ribbon]`).
- Both engines load after idle, compile shaders without blocking the main thread, and stop when the tab is hidden.
- Canvases are `aria-hidden` and never capture pointer events; chapters are ordinary HTML; the HUD is a list of links.
- Keep a working fallback: no WebGL2, reduced motion, data-saver or `?immersive=0` must still give a complete page.
- CSS animations: only `transform` / `opacity`, no `filter: blur()`, a single `backdrop-filter` (the header); looping animations pause offscreen.
- Raster sources live in `assets/img-src/` and are converted to WebP into `public/` by `scripts/optimize-images.mjs` at build time.
- `public/.htaccess` sets compression, cache headers and MIME types on Hostinger.
- `public/.htaccess` also redirects legacy unprefixed page URLs to their French equivalents.
- [SEO_BASELINE.md](SEO_BASELINE.md) records the Search Console baseline and the next checks.

## Local setup

1. Install dependencies:
   `npm install`
2. Copy environment variables:
   `Copy-Item .env.example .env.local`
3. Start dev server:
   `npm run dev`

## Required environment variables

- `NEXT_PUBLIC_CONTACT_ENDPOINT`: Formspree endpoint for form submissions, e.g. `https://formspree.io/f/your_form_id`
- `NEXT_PUBLIC_GA_MEASUREMENT_ID`: GA4 measurement id (optional, leave empty to keep analytics disabled)

## Launch checklist

- Fill legal identity details in `lib/site.ts` before public launch.
- Keep `NEXT_PUBLIC_GA_MEASUREMENT_ID` empty until you actually want analytics enabled on the deployed build.

## Build & export

- Production build:
  `npm run build`
- Static output is generated in `out/`

This project is configured with `output: "export"` for static hosting on Hostinger shared hosting.
