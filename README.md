# Tinyholm (working title)

A cozy, procedurally generated isometric voxel world that runs in the browser.

## Run

```bash
npm install
npm run dev      # http://localhost:5173  (?seed=1234 for a specific island)
npm run build    # production bundle in dist/
```

## Controls

- WASD / arrows: move · Space: jump
- Click: dig · Right-click: build · 1–0 / Shift+wheel: pick block
- Q / E: rotate view · Wheel: zoom
- Touch: joystick, tap to build/dig (toggle with the cube button), pinch to zoom

## Layout

- `src/world/` seeded generation (`generator.ts`), voxel storage, chunk mesher
- `src/render/` chunk meshes, instanced props, waterfalls, sky/day-night, effects
- `src/game/` player physics, iso camera, input, raycast, villagers
- `src/audio/` fully synthesised sfx, ambience and generative music (no assets)
- `src/ui/` HUD and styles
- `.claude/skills/` vendored, reviewed agent skills (see `SOURCES.md`)
