# Pixel Prestige Website

Premium showcase website for Pixel Prestige (FR/EN), built with Next.js App Router and Tailwind CSS. All visuals and motion are plain CSS/SVG: no WebGL and no animation library.

## Stack

- Next.js 16 (App Router, static export)
- TypeScript
- Tailwind CSS v4 (`app/globals.css` for tokens, `app/landing.css` for the home visual layer)
- CSS 3D voxel "P" in the hero (`lib/voxel-p.ts`, `components/effects/VoxelP.tsx`)
- Scroll reveals and offscreen animation pausing via shared IntersectionObservers (`lib/reveal-observer.ts`, `lib/offscreen-observer.ts`)
- React Hook Form with a small hand-written validation (`lib/contact-validation.ts`)

## Performance rules

- Animate only `transform` / `opacity`; no `filter: blur()` and a single `backdrop-filter` (the header).
- Never hide the hero `<h1>` at first paint; server HTML is fully visible without JS.
- Every looping animation pauses offscreen and every effect respects `prefers-reduced-motion`.
- Raster sources live in `assets/img-src/` and are converted to WebP into `public/` by `scripts/optimize-images.mjs` at build time.
- `public/.htaccess` sets compression, cache headers and MIME types on Hostinger.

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
