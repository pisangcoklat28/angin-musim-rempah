# Build notes — ANGIN MUSIM

- Pure-logic modules (`config`, `random`, `cards`, `ai`, `world`) carry no DOM,
  so the Node balance sweep drives the identical rules the browser animates.
- One AI policy with a sharpness dial serves Juragan Karta (mistake/sharpness
  per port: 26%/0.55, 17%/0.72, 10%/0.88) and the sweep bots.
- Balance sweep, 1,000 bot matches per level: casual ≈44%, competent ≈48%,
  expert ≈53% match wins, ending modal ≈12.5.
- Renderer is procedural canvas (1280×720): port scene, felt table, hand-drawn
  spice-suit cards (Cengkeh, Pala, Lada, Kopi) with court portraits.
- Audio is synthesised WebAudio; the game loads no assets and makes no network
  requests. Seeded via `?seed=` (default 7); screenshot staging via `?shot=`.
- `main.ts` is authored for this entry: preflight (shots/screenshots agreement,
  staging-query whitelist, caps, module existence), deterministic staging of
  `game/` + `screenshots/`, dossier via the vendored make.fun library.
