# Cyber Run Pro

A retro pseudo-3D motorcycle and hypercar racing game built with **HTML5 Canvas, CSS, vanilla JavaScript, and the Web Audio API**.

Choose a vehicle, pick an environment, dodge traffic, collect coins and power-ups, and upgrade your ride in the garage.

## Features

- **Six vehicles:** motorcycle, hypercar, cyber truck, plus unlockable Phantom GT, Cyber Buggy, and Bolt X
- **Four environments:** cyberpunk neon, desert sunset, snowy mountains, and rainy night
- **Pseudo-3D road rendering** with curves, neon road edges, and a retro skyline
- **Traffic simulation** with moving vehicles and lane changes
- **Two game modes:** classic (endless) and time attack (countdown timer, checkpoints add seconds)
- **Six camera views:** chase, high chase, top, side, hood, and cockpit with live gauges and a steering wheel that turns with you
- **Three control schemes:** arrow buttons, on-screen steering wheel, or tilt/rotate your phone like a wheel
- **3-2-1 countdown start** and gentler difficulty ramp with smooth road curves
- **Collectibles and power-ups:** coins, nitro refills, and shields
- **Garage progression:** upgrade top speed and nitro power
- **Synthwave-style audio** and engine sound generated with the Web Audio API
- **Keyboard and touch controls**
- **Local progress:** best distance, coins, upgrades, vehicle color, and volume are saved in the browser

## Play locally

No build tools or package installation are required.

1. Download or clone this repository.
2. Open `index.html` in a modern browser.
3. Press **KÒMANSE KOUS LA** to start racing.

For the most reliable browser behavior, serve the folder with a local static server rather than opening the file directly.

## Controls

| Action | Keyboard | On-screen control |
| --- | --- | --- |
| Steer left / right | `←` / `→` or `A` / `D` | Left / right buttons |
| Accelerate | `↑` or `W` | Gas button |
| Brake | `↓` or `S` | Brake button |
| Nitro | `Space` | Nitro button |
| Pause / resume | `P` or `Esc` | Pause button |

## Technology

- HTML5 Canvas for rendering
- CSS for the responsive game interface
- Vanilla JavaScript for gameplay and state
- Web Audio API for generated engine and background sounds
- `localStorage` for browser-local progression

## Project structure

```text
cyber-racing-game/
├── .github/
│   └── workflows/
│       └── static.yml
├── index.html
└── README.md
```

The GitHub Actions workflow in `.github/workflows/static.yml` publishes the static site to GitHub Pages when changes are pushed to `main`. Check the repository's **Settings → Pages** and **Actions** tabs to confirm deployment status.

## Known scope

This is a lightweight arcade-style browser game using pseudo-3D rendering, not a full 3D engine. Progress is stored in the current browser and is not synchronized between devices.

## Credits

Created by **Doberto Mrlit Dev**.

---

If you enjoy the project, consider starring the repository or opening an issue with a reproducible bug report or feature idea.
