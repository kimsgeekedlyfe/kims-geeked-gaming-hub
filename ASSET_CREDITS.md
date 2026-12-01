# Asset credits & licences — KIMS GEEKED GAMING HUB / KimsGeeked Engine

The five KimsGeeked Engine games contain **no downloaded models, textures, audio files or
third-party game assets**. Everything in the 3D scenes is generated at runtime from engine
primitives (boxes, cylinders, spheres, tori, planes), procedural canvas textures and
synthesised Web Audio. This keeps the repository and Vercel deployment small and avoids
licensing conflicts with commercial games.

## Runtime libraries

| Asset / library | Version | Licence | Use |
| --- | --- | --- | --- |
| [Three.js](https://threejs.org) | 0.171.0 | MIT | WebGL renderer, scene graph, materials, math (`three` npm package) |
| [React](https://react.dev) | 19 | MIT | UI and game shell |
| [lucide-react](https://lucide.dev) | 0.546 | ISC | Interface icons |
| [Vite](https://vite.dev) | 6 | MIT | Build tooling |
| [Tailwind CSS](https://tailwindcss.com) | 4 | MIT | Styling utilities |

Three.js is used as a normal dependency; its MIT licence text ships inside the
`three` npm package (`node_modules/three/LICENSE`). KimsGeeked Engine is a game
framework built **on top of** Three.js, not a replacement renderer.

## Fonts

Loaded from Google Fonts in `index.html`, all under open licences:

| Font | Licence |
| --- | --- |
| Sora | SIL Open Font License 1.1 |
| Inter | SIL Open Font License 1.1 |
| Orbitron | SIL Open Font License 1.1 |
| JetBrains Mono | SIL Open Font License 1.1 |

## Procedural content in the games

| Content | Origin |
| --- | --- |
| Supercar, traffic cars, goalkeeper, kicker | Built from Three.js primitives in `src/engine/prefabs.ts` and the game files |
| Asphalt, pitch, carbon, building facades, football, arena floor, checkered start line | Generated with the Canvas 2D API at runtime |
| Sky gradients, stars, dust motes, crowd, streetlights, trees | Generated procedurally |
| Engine hum, brake/tyre noise, collisions, whistle, goal, UI blips | Synthesised with Web Audio oscillators and a generated noise buffer |
| Stadium/arena branding | Original "KimsGeeked" text rendered by the studio |

No manufacturer logos, real car models, Rocket League assets, EA Sports assets, Gran
Turismo assets or PlayStation/Xbox trade dress are used. The showroom vehicle is an
original concept car named **GT-X Concept**.

## Existing site imagery

The previously shipped studio artwork remains in `src/assets/images` and
`public/images/studio` and belongs to Simon Kimutai Ronoh Yegon
(KIMS GEEKED GAMING HUB).

## Adding new assets

Before adding an asset:

1. Confirm the licence permits commercial web use and redistribution.
2. Record it in this file with source URL, author, licence and the file path.
3. Prefer original/generated content, CC0 or public domain.
4. Do not hotlink external files or copy assets from commercial games.
5. Keep individual models/textures small (target < 2 MB each) and check the repository
   and Vercel limits.
