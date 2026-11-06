# Cyber Run Pro — 3D feature parity audit

Date: 2026-11-06  
Target: `three-prototype.html` and `three-racing-prototype.js`  
Baseline: existing Canvas game in `index.html` / `index.old.html`

## Purpose and safety rule

This document records the gap between the established Canvas game and the separate Three.js lab. The Canvas game remains the stable playable version. The Three.js lab must not replace the default game until the required features are implemented and tested on desktop and Android.

Status labels:
- **Present in Canvas**: documented in the project README and/or visible in the existing game source.
- **Prototype only**: a simplified 3D approximation exists, not equivalent to the Canvas feature.
- **Missing / not verified**: no equivalent implementation has been established in the prototype yet.

## Feature comparison

| Area | Canvas baseline | Three.js lab status | Work required before migration |
|---|---|---|---|
| Vehicles | Six vehicle types: Moto Pro, Hypercar, Cyber Truck, Phantom GT, Cyber Buggy, Bolt X | One primitive placeholder player car | Import/optimize six distinct vehicle models; preserve vehicle stats and handling differences |
| Environments | Four: cyberpunk, desert, snow, rain | One neon city/road scene | Build four environment themes with matching sky, lighting, road and scenery |
| Game modes | Classic endless and time attack | One basic drive loop | Implement mode selection, timer/checkpoints and mode-specific scoring |
| Cameras | Six: chase, high chase, top, side, hood, cockpit | One chase camera | Add six camera rigs and verify cockpit/hood views |
| Controls | Arrow buttons, steering wheel and phone tilt; keyboard and touch supported | Keyboard and on-screen left/right, gas, brake and nitro buttons | Add steering wheel and tilt input; verify pointer cancellation and device permissions |
| Traffic | Moving traffic with lane changes | Small recycled set of simple box vehicles | Add traffic behavior, lane changes, safe spawn/recycle rules and collision parity |
| Road and rendering | Curved pseudo-3D road, scenery and environment-specific visuals | Straight segmented 3D road and recycled skyline | Add curved road geometry, road boundaries, environment scenery and stable recycling |
| Collectibles | Coins, nitro refills and shields | Not established as equivalent | Add collectible spawning, pickup feedback, shield and nitro refill logic |
| Garage and upgrades | Garage progression and top-speed/nitro upgrades | Not present in the lab UI | Add garage, unlock rules, upgrade economy and persistence |
| Audio | Synthwave music and generated engine/audio effects | Not established as equivalent | Add audio manager, user-gesture start, mute/volume settings and lifecycle handling |
| Localization | Haitian Creole/French/English language strings in the Canvas experience | Lab UI is primarily Haitian Creole with hard-coded strings | Extract strings and add language switching |
| Save data | Browser-local progress, coins, upgrades, color and volume | Best distance only, under a separate key | Define versioned save schema and migrate/retain existing progress safely |
| HUD and feedback | Full gameplay HUD, countdown, pause and game-over flow | Speed, distance, best distance, nitro, pause and impact/toast feedback | Match all game states, scoring, countdown, rewards and accessibility labels |
| Performance | Canvas quality tiers and adaptive pixel budget | WebGL renderer capped at 1.5 device pixel ratio; recycled road/scenery | Add device-tier presets, object pooling/instancing, context-loss handling and Android profiling |

## Priority order

1. **Protect the baseline:** keep `index.html` and the Canvas scripts working; do not route the homepage to the lab.
2. **Define shared contracts:** input, vehicle state, environment, audio, persistence and HUD interfaces.
3. **Build core driving:** curved road, vehicle physics/handling, collision shapes, traffic AI and camera rigs.
4. **Reach feature parity:** vehicles, environments, modes, controls, collectibles, garage, upgrades, audio and localization.
5. **Harden mobile behavior:** low/mid/high device presets, resize/orientation, background pause, WebGL context loss and storage failures.
6. **Validate before cutover:** run regression checks on the Canvas game and hands-on tests of the 3D lab in current desktop and Android browsers.

## Release acceptance checklist

- [ ] Canvas game still opens and plays from the default `index.html`.
- [ ] All six vehicles have distinct models and preserved gameplay characteristics.
- [ ] All four environments and both game modes work.
- [ ] All six camera modes work.
- [ ] Keyboard, touch buttons, steering wheel and tilt controls work where supported.
- [ ] Traffic, collisions, coins, nitro refills and shields work.
- [ ] Garage, upgrades and existing local progress remain usable.
- [ ] Audio and language settings work and persist safely.
- [ ] Pause/resume, tab visibility, resize/orientation and WebGL context loss are handled.
- [ ] Performance is tested on a low-end Android device and a desktop browser.
- [ ] No production cutover occurs until the checklist is complete.

## Evidence and limitations

The baseline feature list is taken from the repository README and existing Canvas source files (`index.old.html`, `pro.js`, `drive.js`, `menu.js`, and `gfx.js`). The lab comparison is based on `three-prototype.html` and `three-racing-prototype.js`.

This is an engineering inventory, not a claim that every baseline feature has already passed fresh device testing. Items marked missing/not verified must be checked again as implementation progresses.
