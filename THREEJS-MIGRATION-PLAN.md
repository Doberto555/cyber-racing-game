# Three.js migration plan — Cyber Run Pro

## Current state
The existing game is a working lightweight Canvas pseudo-3D racer. Keep `index.html` and its current scripts as the stable/legacy game until the new engine has feature parity.

## Prototype added
- `three-prototype.html`: separate Three.js 3D lab entry point; does not replace the current homepage.
- `three-racing-prototype.js`: small 3D scene, chase camera, neon road, skyline, simple traffic, keyboard and touch controls, speed HUD, nitro and pause.
- Uses Three.js as an ES module from jsDelivr; internet access is required to load the module.

## Phased production migration
1. **Baseline and regression:** inventory current vehicles, environments, camera modes, game modes, controls, garage, upgrades, coins, power-ups, audio, language strings, and local-save keys.
2. **Engine adapter:** define stable interfaces for input, vehicle state, environment, audio, persistence and HUD before replacing individual systems.
3. **Core 3D:** replace placeholder geometry with optimized GLB models, proper road mesh/curves, collision shapes, camera rigs, and environment lighting.
4. **Feature parity:** port all six vehicles, four environments, six camera modes, both game modes, traffic, collectibles, garage/upgrades, audio, localization and local progress.
5. **Performance:** use device-tier presets, capped pixel ratio, pooled/recycled objects, instancing for repeated scenery, compressed textures/models, and avoid allocations in the frame loop.
6. **Quality gates:** test current Chrome/Edge desktop and Android browsers, portrait/landscape, keyboard/touch, resize/context loss, pause/resume, storage failures, and WebGL-unavailable messaging.
7. **Release:** keep the Canvas game as a fallback until parity and device testing pass; only then change the default route.

## Acceptance criteria
- Existing `index.html` is not overwritten by the prototype.
- Desktop and touch inputs work.
- Scene resizes without stretching.
- The animation loop is stopped from gameplay updates when paused.
- No claim of full feature parity or deployment until verified on actual browsers and deployment status is checked.

## Important limitations
This is a prototype, not yet a production-grade replacement. It currently uses primitive placeholder car/building meshes and simplified arcade movement; it does not yet port the legacy game's full feature set or real physics.
