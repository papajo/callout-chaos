# AI-Powered Workflow Story — Callout Chaos

*Bonus Prize entry: Best AI-Powered Workflow Story, Cloud9 x JetBrains: Sky's The Limit Hackathon 2026.*

## How this was built

Callout Chaos was built in a tight AI-assisted loop inside a JetBrains workflow:

1. **Rules first, in the open.** Before any code, the official hackathon rules and Category 3 submission specifics were read end-to-end and turned into a checklist (JetBrains tool use, public repo + licence, working demo, <3-minute video, methodology, tooling explanation). Every later decision was checked against that list.
2. **Competitive scan.** Public Category 3 entries were reviewed before choosing a concept. Aim trainers and reaction games were already taken — so the concept pivoted to an unclaimed skill: map callouts.
3. **Logic before looks.** An AI coding assistant drafted `logic.js` (zones, scoring, timing, leaderboard) as a pure, testable module first, with a Node test suite covering map overlaps, scoring caps, no-repeat target generation, simulated full rounds, and leaderboard behaviour. The browser game was then wired to that exact module — the tested code is the shipped code.
4. **Booth-proofing pass.** A second pass added the features a demo video alone would never reveal: the 60-second idle auto-reset, separate Play Again / Next Player paths, and an offline-only leaderboard.
5. **Human gates.** A person picked the category, picked the concept from a shortlist, and play-tests the real build before anything is submitted. AI proposed; the human disposed.

## What AI actually changed

- **Speed:** a playable, tested v0 in one sitting instead of a weekend.
- **Honesty:** the test suite caught design questions early (e.g. top rank must require accuracy, not just raw score) while they were still cheap to fix.
- **Scope discipline:** working from the rules checklist kept the build to one mechanic done completely — start → play → score → leaderboard → clean reset — instead of three half-finished features.
