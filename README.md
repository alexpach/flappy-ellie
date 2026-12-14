# Flappy Ellie 3D

A cartoony 3D Flappy Bird adventure built with [Three.js](https://threejs.org/) and [Vite](https://vite.dev/).

**Play Online:** https://alexpach.github.io/flappy-ellie/

## Features

- **Three Camera Views:**
  - **3rd-Person Chase View (Default):** Follow Ellie from behind as she flaps through the 3D world.
  - **1st-Person POV:** Fly from inside Ellie's eyes with a visible chirping beak and flapping wings.
  - **Classic Side View:** Traditional left-to-right 2.5D Flappy Bird perspective.
- **High-Quality Cel-Shaded Cartoon Graphics:** Custom toon shading with crisp ink outlines, real-time soft shadows, rolling hills, snow-capped mountains, floating hot-air balloons, glossy riveted pipes with glowing golden score rings, and a dynamic sky that transitions through morning, afternoon, sunset, and twilight as you score.
- **Feather Puff Explosion:** Hit a pipe or the ground and Ellie explodes in a dramatic comic puff of fluttering feathers, impact clouds, and spinning stars.
- **Procedural Cartoony Web Audio:** Zero external audio files — synthesized wing whooshes, chirps, rising ring chimes, milestone fanfares, slide-whistle bonks, and an upbeat cartoon background loop.
- **Mobile & iPhone Ready:** Responsive framing and safe-area HUD for iPhone portrait, landscape, and dual-screen / foldable layouts.

## Controls

| Action | Input |
| --- | --- |
| Flap | `Space`, `W`, `↑`, Click, or Tap |
| Switch Camera (`3RD` / `1ST` / `SIDE`) | `C` or tap the view button |
| Mute / Unmute Sound | `M` or tap the speaker button |

## Local Development

```bash
npm install
npm run dev
```

The dev server binds to `0.0.0.0:5173` so you can also open it from other devices on your local network.

```bash
npm run build
npm run preview
```

## Copyright & License

Copyright © 2026 Alex Pachikov. Licensed under the [MIT License](LICENSE).
