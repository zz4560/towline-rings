# towline-rings

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/zz4560/towline-rings/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/zz4560/towline-rings/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Towline Rings: swing a cable-towed pod through 72 rings over 12 island zones — 6 aircraft, 9 weather fronts, 5 storm bosses, 24 upgrades.**

You fly chase-view behind your aircraft, but the aircraft scores nothing. A glowing cargo pod hangs behind you on a tow cable, swinging like a pendulum with real lag and inertia, and **only the pod passing through a ring counts**. Bank early, lead the swing, and reel the cable in or out (longer = wider, slower swing; shorter = snappier control) to thread 72 rings across 12 island zones, survive 5 storm bosses guarded by orbiting drones and rotating spokes, spend ring points on 24 upgrades, and finish with a graded landing on runway 27.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No install, no network, no external assets — everything is generated in code (canvas 2D + WebAudio). Node 22 runs `serve.ts` directly. `node main.ts` builds the make.fun entry (copies `game/` + `screenshots/` to `MAKEFUN_OUTPUT_DIR` or `/output` and writes `dossier.json`).

## Controls

- **← → / A D / mouse** — bank (steer); **↑ ↓ / mouse** — climb / descend
- **W / S** (or Shift / Ctrl) — throttle up / down; watch the stall warning below 62 kt
- **Q / E or mouse wheel** — reel the tow cable in / out
- **← → then Enter** on the title screen — choose 1 of 6 aircraft and launch
- **1–4** in the upgrade hangar — buy upgrades; **Enter** — next zone
- **P / Esc** — pause · **M** — mute · **R** — restart

## How to play

Rings approach head-on; the yellow one is next, with guide dots from your pod. Centre the **pod**, not the plane: clean centre passes score 100 × combo, off-centre passes 60 × combo, clipping the rim damages your hull, and a miss breaks your combo. Consecutive rings build a combo multiplier. Each zone has 6 rings (12 × 6 = 72) and its own weather front; after most zones you visit the upgrade hangar. At zones 3, 6, 9, 11 and 12 a storm boss — a giant guardian ring — demands several clean pod passes while blocker drones orbit its rim and spokes rotate across the opening. Hull at zero ends the flight. Clear zone 12 and you fly a final approach: line up on runway 27, slow to 70–110 kt, descend, keep the pod aligned, and earn a touchdown grade from S to D.

## Content counts

- **72 rings** — 12 island zones × 6 rings: Coral Coast, Ember Volcano, Glacier Sound, Saffron Dunes, Jade Jungle, Neon Night City, Rust Canyon, Pearl Reef, Snow Peaks, Storm Sea, Autumn Hills, Dawn Harbour, each with its own palette, terrain features and weather.
- **6 aircraft** — Kestrel K-1, Albatross A-9, Moth M-3, Condor C-7, Swift S-2, Pelican P-5, with distinct speed, handling, cable behaviour and hull.
- **9 weather fronts** — clear skies, crosswind, rain squall, sea fog, thermal updrafts, downdraft, lightning storm, tailwind, headwind; each pushes the plane/pod physics and changes the visuals.
- **5 storm bosses** — Glacier Warden (zone 3), Neon Leviathan (zone 6), Peak Sentinel (zone 9), Autumn Tempest (zone 11), Dawn Storm King (zone 12), needing 3–5 pod passes each, with 3–6 orbiting blocker drones and 2–4 rotating spokes.
- **24 upgrades** — 4 tracks (Engine, Cable Winch, Pod Stabiliser, Hull Plating) × 6 tiers, bought with ring points between zones.
- Lit HUD instruments: heading compass tape, speed tape (kt), altitude tape (ft), artificial horizon, throttle and cable gauges, hull bar, score/combo, zone/ring progress, weather label, boss HP bar and an upcoming-rings minimap strip. Generated WebAudio engine, wind, chimes and thunder; deterministic seeded terrain/rings (`?seed=` supported, `?shot=cover|boss|night|runway` stages the screenshot scenes).

## Screenshots

1. `screenshots/1-cover.jpg` — Coral Coast: pod mid-swing toward the next ring, full HUD.
2. `screenshots/2-boss.jpg` — Dawn Storm King boss ring with blocker drones in a lightning storm.
3. `screenshots/3-night.jpg` — Neon Night City zone, lit instruments, ring ahead.
4. `screenshots/4-runway.jpg` — final approach to runway 27.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
