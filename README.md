# Tinyholm (working title)

A cozy, procedurally generated isometric voxel world that runs in the browser.

Tinyholm is a free, non-commercial, open-source game. Anyone can play it for free in the browser, with no ads and no purchases. Source code is under the MIT License.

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

## License

[MIT](LICENSE)
