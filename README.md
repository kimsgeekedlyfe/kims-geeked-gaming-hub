# KIMS GEEKED GAMING HUB

Premium indie gaming platform by **Simon Kimutai Ronoh Yegon 🇰🇪** — OLED glass design,
cinematic smoke intro, browser-playable games, cinematic trailer previews and the
**Geeked Media Hub** (long-form videos + TikTok-style shorts).

**Live site:** https://kims-geeked-gaming-hub.vercel.app/

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Front end | React 19 + TypeScript + Vite 6 |
| Styling | Tailwind CSS 4 + custom OLED/gloss design system (`src/index.css`) |
| Server | Express (`server.ts`) serving the Vite SPA in dev and `dist/` in production |
| Serverless | `api/index.ts` mirrors the API for Vercel functions |
| Deploy | GitHub → Vercel (automatic on every push to `main`) |
| Data | Local JSON store (`data_store.json`, git-ignored) seeded from defaults |

---

## Run locally

```bash
npm install
# optional: create .env.local with GEMINI_API_KEY=... for AI idea polishing
npm run dev
```

The dev server runs on `http://localhost:3000` (set `HOST=127.0.0.1` to bind loopback only).

Other scripts:

```bash
npm run lint      # TypeScript type-check
npm run build     # production build (prebuild → vite build → postbuild → server bundle)
npm start         # serve the production build
```

---

## Automatic deployment (GitHub → Vercel)

This repository is **already connected**:

- GitHub remote: `https://github.com/kimsgeekedlyfe/kims-geeked-gaming-hub.git`
- Default branch: `main`
- Vercel project link: `.vercel/project.json` (`kims-geeked-gaming-hub`)

### How a live update happens

1. Make and verify a change locally (`npm run lint`, `npm run dev`).
2. Commit and push to `main`:

   ```bash
   git add .
   git commit -m "Describe the change"
   git push origin main
   ```

3. GitHub notifies Vercel. Vercel builds with the settings in `vercel.json`
   (`vite build` + esbuild server bundle, output `dist/`).
4. When the build succeeds, the production URL updates automatically within a
   minute or two. The change is then visible from any device.

Preview deployments are created automatically for every other branch / pull request.

### Check deployment status

**Locally**

```bash
git remote -v                 # should show the origin repository above
git log --oneline -5          # confirm your commit is on main
git status                    # working tree should be clean after pushing
cat .vercel/project.json      # confirm the Vercel project link exists
```

**On GitHub** — the commit appears on `main`:
https://github.com/kimsgeekedlyfe/kims-geeked-gaming-hub/commits/main

**On Vercel** — open *Project → Deployments*. Each push shows `Building → Ready`
(or `Error`). The newest `Ready` production deployment is what visitors see.

**Live site** — reload https://kims-geeked-gaming-hub.vercel.app/ (hard-refresh or
use a private window if you still see the old assets).

### If a deployment fails

1. Open the Vercel deployment → *Build Logs* and read the first error.
2. Reproduce locally with `npm run build`.
3. Fix, commit, push again — the same pipeline reruns.
4. Roll back instantly from Vercel by promoting a previous successful deployment.

### Connection settings to keep

Do not delete or rename:

- `.vercel/project.json` (project/org link)
- `vercel.json` (build command, output directory, API rewrite, headers)
- `api/index.ts` (Vercel serverless API entry)
- the git remote / `main` branch

**Environment variables** (Vercel → Project → Settings → Environment Variables):
`GEMINI_API_KEY` for the AI idea polisher. If it is missing the API falls back to a
local generated note, so the site still works.

### Important data note

`data_store.json` and `public/uploads/` live on the local filesystem. Vercel's
serverless filesystem is read-only/ephemeral, so **content added through the Creator
Studio on the live site will not survive a redeploy**. For production media use
YouTube links (they persist because they are stored in the media record). Games,
settings and media definitions that live directly in `server.ts` / `api/index.ts`
ship with every deployment.

---

## Geeked Media Hub

Open **Media Hub**, **Videos** or **Shorts** in the navigation.

- **Videos** — featured film, category chips, search and a responsive video grid.
- **Shorts** — vertical 9:16 scroll-snap feed (TikTok-style); tap any card to play.
- **Studio** (creator login required) — publish long-form videos or shorts from
  either a YouTube link/ID or a local file upload (with automatic poster frame),
  set categories, duration and featured status, and delete existing items.
- **Creator profile** — avatar, socials, follower counts and featured content.

Creator login uses the existing creator passcode flow (lock icon in the navbar).

---

## Project structure

```
index.html              SEO metadata, boot loader, fonts, structured data
server.ts               Express app + full REST API + seed data
api/index.ts            Vercel serverless mirror of the API
src/App.tsx             App shell, tabs, auth, data fetching, page transitions
src/index.css           OLED/glass/gloss design system + cinematic keyframes
src/components/
  IntroCinematic.tsx    Smoke → metallic logo → shatter → homepage
  Navbar.tsx            Floating frosted dock + More menu
  HeroSection.tsx       Cinematic hero + featured launcher
  GamesSection.tsx      Game library, 3D glass cards, trailer hover previews
  GameDetailModal.tsx   Overview, playable demo, specs and trailer tabs
  MediaHub.tsx          Videos, shorts, creator profile, player, Studio
  TiltCard.tsx          Pointer-driven 3D tilt + specular glare
  ...                   Vehicles, updates, ideas, support, dashboard, footer
public/                 robots, sitemap, OG art, uploads, game artwork
```

## Performance & SEO

- Canvas effects are DPR-capped, particle counts scale with viewport, and all
  animation respects `prefers-reduced-motion`.
- Images use lazy loading + async decoding; the hero image is prioritised.
- Metadata, Open Graph, Twitter cards and JSON-LD structured data live in
  `index.html`. Update the canonical URL there if the production domain changes.

© 2026 KIMS GEEKED GAMING HUB · Simon Kimutai Ronoh Yegon

---

## KimsGeeked Engine — 3D browser games

**KimsGeeked Engine** is the studio's reusable game framework for the 3D browser titles.
It is a framework layered on top of **Three.js** (MIT), not a new low-level renderer.
Game-specific rules live in `src/games/*`; every shared service lives in `src/engine/*`.

### Playable titles

| Game | Route | Scope |
| --- | --- | --- |
| Supercar Showroom | `/games/supercar-showroom` | Orbit/zoom studio, 7 paints, doors, lights, photo mode |
| Racing | `/games/racing` | 3-lap neon circuit, drift physics, AI rival, 3 cameras |
| Football | `/games/football` | 5-shot penalty challenge, diving keeper, 90s clock |
| Open-World Drive | `/games/openworld-drive` | Compact city, 6-checkpoint time trial, 6 orbs, day/evening |
| Car Football | `/games/car-football` | 2-minute car-and-ball match vs AI, boost meter |

The games hub is at `/games`. Direct visits and refreshes are supported by Vercel
rewrites (`/games` and `/games/(.*)` → `index.html`).

### Architecture

```
src/engine/
  Engine.ts        renderer, scene, frame loop, pause/auto-pause, quality, disposal
  input.ts         keyboard, pointer, touch virtual pads, standard gamepad
  audio.ts         procedural Web Audio engine/sfx, mute + volume persistence
  quality.ts       Low/Medium/High presets + hardware detection (Low on weak devices)
  storage.ts       namespaced localStorage best scores, times, settings
  prefabs.ts       cars, sky, stars, procedural textures, lights, disposal helpers
  types.ts         GameModule contract, HUD/result/action types
src/games/
  catalog.ts       lazy loaders + metadata (one chunk per game)
  showroom/ racing/ football/ openworld/ carfootball/
src/components/games/
  GamesHub.tsx     engine hero, five cards, roadmap, compatibility, legacy library
  GamePage.tsx     brief instructions, quality/audio, lazy launch
  GameShell.tsx    loading/HUD/pause/results/fullscreen/touch shell (lazy chunk)
  TouchControls.tsx virtual stick, pedals, boost/action
```

Games implement `GameModule` (`init`, `start`, `update`, `onPause`, `onResume`,
`onAction`, `onRestart`, `getHud`, `getActions`, `dispose`). The engine owns the loop,
sounds, input and cleanup; `engine.dispose()` disposes geometries, materials, textures,
audio and listeners when leaving a game.

### Performance notes

- Three.js and the game shell are **lazy chunks**; the homepage main bundle stays ~130 kB gzip.
- Each game is its own chunk and only loads when launched (one game at a time).
- Low preset: pixel ratio 1, no antialiasing, no shadows, fewer props — default on
  mobile / ≤4 core / ≤4 GB devices.
- Instanced meshes for barriers, trees, dashes, crowds, buildings, lights.
- No real-time shadow maps in racing/open world; showroom uses PMREM reflections only.
- Sustained <26 FPS at Medium/High automatically drops to Low once per session.
- Tab blur/visibility loss auto-pauses and mutes the engine.

### Local checks

```bash
npm run lint      # tsc --noEmit
npm run build     # Vite production build + server bundle
```

See `ASSET_CREDITS.md` for licences. All 3D content is procedural; no commercial game
assets are used.
