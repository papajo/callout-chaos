# Callout Chaos

A Cloud9 event-booth mini game built for the **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026 — Category 3 (Event Mini Game)**.

**Play it live:** https://papajo.github.io/callout-chaos/ — or open `index.html` in any browser (or serve this folder with any static server). Fully offline — no network, no accounts, no installs.

## The game

A teammate's callout flashes on screen — **"ENEMY SPOTTED AT … NORTH TOWER"** — and the fan has a shrinking window (3.0s, down to 1.4s) to tap that zone on the map of **Skyport**, an original fictional map with 12 named zones.

- **90-second rounds** — well under the 3-minute booth limit, with a 3-2-1 countdown and one clock that pauses while the tab is hidden
- **Mouse / touch only** — no tutorial, one big START button. Taps score on press-down, not release, so fast play feels fast
- **Three phases in one round:** single calls → **Double Calls** (two zones, tap in order, 1.7× time, 1.5× points) → **Lights Out** (names hidden — play by the landmark icons)
- **Every zone has its own landmark icon** and full name; dashed paths link neighbours on the map
- **Sound, offline:** generated tones plus the device's own voice reading each call aloud — with a Sound on/off toggle. The start screen **plays itself** as an attract demo
- **Scoring:** 100 base + up to 100 speed bonus + streak bonus (capped), floating score popups. Wrong zone: −25 and the right zone lights up, so every miss teaches the map. The end screen names your most-missed zone and how many points you are short of the player above you
- **Ranks:** First Visit → Booth Regular (3,000) → Team Caller (6,000) → Pro Caller (10,000) → Cloud Caller (14,000)
- **Local live leaderboard:** top 10 **per day**, stored in `localStorage` on the booth machine — works with no Wi-Fi, no server. Your own entry is highlighted after you save
- **Booth-ready:** Play Again / Next Player buttons, Esc ends a round, and the end screen **auto-resets to the attract screen after 60 seconds idle** (any touch restarts that clock), so the next fan always finds a clean screen

## Why this skill?

Callouts — short, shared place names — are how real competitive teams communicate in seconds. Aim trainers test the hand; Callout Chaos tests the *team language*: hearing a call, picturing the map, and acting before the window closes. Every wrong tap reveals the correct zone, so a fan leaves knowing the map better than when they walked up.

## Built with JetBrains tools

- **WebStorm** — project creation, editing, Git integration, and built-in test running. The `.idea/` project folder is committed as supporting evidence.
- Development workflow and AI assistance are documented in [AI_SHOWCASE.md](AI_SHOWCASE.md) (Bonus Prize: Best AI-Powered Workflow Story).

## Methodology

See [METHODOLOGY.md](METHODOLOGY.md).

## Tech

Vanilla HTML/CSS/JavaScript. `logic.js` holds all game rules (zones, scoring, timing, leaderboard) and is shared between the browser game and the Node test suite, so the tested logic is the shipped logic.

## Tests

```
node test.js
```

Covers zone layout (no overlaps, all on-map), the shrinking time window, scoring and streak caps, no-repeat target generation over 5,000 draws, full simulated rounds, rank thresholds, the three round phases and double-call generation, local-day board keys, and leaderboard sort/truncate/qualification.

## Originality

Skyport, all 12 zone names, layout, and art direction are original to this project. The game is inspired by esports callout culture in general; it recreates no Riot Games (or other) map, names, artwork, or assets.

## License

MIT — see [LICENSE](LICENSE).
