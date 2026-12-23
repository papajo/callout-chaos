# Methodology — Callout Chaos

## The problem (Category 3)

A Cloud9 booth has hard constraints most games ignore:

1. The player is a stranger who has never seen the game — no tutorial is possible.
2. A session must finish in a few minutes while a queue waits behind them.
3. Players walk away mid-flow without resetting anything.
4. Venue Wi-Fi is unreliable; the game must not depend on it.
5. The game should showcase a skill that actually matters in competitive play.

## The approach

**One mechanic, zero instructions.** A place name flashes; tap that place. The START screen is three short lines and one big button. If a fan can read, they can play.

**A real gamer skill, not a generic one.** Public Category 3 entries already cover flick-shot aim trainers and reaction timers. Callout Chaos instead trains *map callouts* — the shared place-name language pro teams use to coordinate. That is the differentiation: same booth constraints, different skill.

**Difficulty that ramps inside one round.** The answer window shrinks from 3.0s to a 1.4s floor as prompts progress, and the round itself changes shape: single calls for the first 30 seconds, Double Calls (two zones in order) for the next 30, then Lights Out — zone names hidden, landmark icons only — for the final 30. No settings, no levels; the game a fan starts is not the game they finish.

**Heard, not just seen.** A booth is loud and a queue is distracting, so each call is also spoken aloud by the device's own speech voice and backed by generated tones — all offline, all toggleable. The attract screen plays itself, showing a call and then its answer, teaching the game to the queue before anyone touches it.

**Learning built into failure.** A wrong tap names both zones ("That was Crate Yard — it was North Tower, −25") and outlines the correct zone. A timeout does the same. Fans improve *within* the 90 seconds, which is what makes them queue again.

**Booth-proofing as a feature, not an afterthought.**

- 90-second rounds (brief: under 3 minutes)
- Local top-10 leaderboard in `localStorage` — no Wi-Fi, no accounts, no server
- End screen auto-resets after 60s idle to the attract screen
- Esc / End round for staff; Play Again and Next Player are separate, labelled buttons
- Zero dependencies and zero network requests — it runs off a USB stick if it has to

**Tested logic, shipped logic.** All rules live in `logic.js`, used unchanged by the browser and by a Node test suite (`node test.js`) that simulates full rounds, checks the map for overlaps, and verifies leaderboard behaviour — so the judged build is the tested build.
