# Normal Things Co.

A purely visual studio site. One raymarched sea creature per project, all swimming up.
Scroll (wheel, swipe or arrow keys) steps to the next creature with a morph; positions are closed and the list loops. Click (or press Enter) cycles the render style:
`ray.trace()` → `ascii.cast()` → `thermal.scan()`.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:43123](http://localhost:43123).

## Where things live

- `lib/projects.ts` — the projects, their creature and their HUD words.
- `lib/shaders.ts` — the creatures (signed distance fields), bloom, and the render styles.
- `lib/engine.ts` — WebGL2 pipeline, scroll morph, mode transitions, adaptive quality.
- `lib/hud.ts` — the tracking overlay.
- `components/studio.tsx` — mounts the stage and wires scroll, pointer and click.

No 3D models and no rendering library: each creature is a function in the scene shader.
