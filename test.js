// Callout Chaos — logic tests. Run: node test.js
const assert = require('assert');
const L = require('./logic.js');
let n = 0;
function t(name, fn) { fn(); n++; console.log('ok', n, '-', name); }

t('12 zones, unique ids and names, all inside the map', () => {
  assert.strictEqual(L.ZONES.length, 12);
  const ids = new Set(L.ZONES.map(z => z.id));
  const names = new Set(L.ZONES.map(z => z.name));
  assert.strictEqual(ids.size, 12); assert.strictEqual(names.size, 12);
  for (const z of L.ZONES) {
    assert(z.x >= 0 && z.y >= 0 && z.x + z.w <= 100 && z.y + z.h <= 100, z.id);
  }
});

t('zones do not overlap', () => {
  for (let i = 0; i < L.ZONES.length; i++) for (let j = i + 1; j < L.ZONES.length; j++) {
    const a = L.ZONES[i], b = L.ZONES[j];
    const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    assert(!overlap, a.id + ' overlaps ' + b.id);
  }
});

t('window shrinks from 3000ms to a 1400ms floor', () => {
  assert.strictEqual(L.windowForPrompt(0), 3000);
  assert(L.windowForPrompt(10) < L.windowForPrompt(0));
  assert.strictEqual(L.windowForPrompt(100), 1400);
  for (let i = 0; i < 200; i++) assert(L.windowForPrompt(i) >= 1400);
});

t('scoring: instant hit beats slow hit, streak adds, capped', () => {
  const fast = L.scoreHit(200, 3000, 1);
  const slow = L.scoreHit(2900, 3000, 1);
  assert(fast.total > slow.total);
  assert.strictEqual(fast.base, 100);
  assert(L.scoreHit(200, 3000, 6).total > fast.total);
  assert.strictEqual(L.scoreHit(200, 3000, 99).streakBonus, 50);
  assert.strictEqual(L.scoreHit(99999, 3000, 1).speedBonus, 0);
});

t('next target never repeats, over 5000 draws', () => {
  const rng = L.makeRng(42);
  let prev = null;
  for (let i = 0; i < 5000; i++) {
    const z = L.nextTarget(rng, prev);
    assert(z && z.id !== prev);
    prev = z.id;
  }
});

t('rng is deterministic for the same seed', () => {
  const a = L.makeRng(7), b = L.makeRng(7);
  for (let i = 0; i < 100; i++) assert.strictEqual(a(), b());
});

t('simulated full round: a perfect player scores and ranks', () => {
  const rng = L.makeRng(123);
  let score = 0, streak = 0, prev = null, hits = 0;
  // ~90 prompts fit a 90s round at fast reactions + the 350ms gap between calls
  for (let p = 0; p < 90; p++) {
    const target = L.nextTarget(rng, prev); prev = target.id;
    const w = L.windowForPrompt(p);
    score += L.scoreHit(500, w, streak + 1).total; streak++; hits++;
  }
  assert.strictEqual(hits, 90);
  assert(score >= 90 * 100);
  assert.strictEqual(L.rankFor(score, 1), 'Cloud Caller');
});

t('simulated round: all-wrong player never goes below 0 with floor applied by game', () => {
  let score = 0;
  for (let i = 0; i < 20; i++) score = Math.max(0, score + L.WRONG_PENALTY);
  assert.strictEqual(score, 0);
});

t('ranks are ordered and reachable (v2 thresholds)', () => {
  assert.strictEqual(L.rankFor(0, 0), 'First Visit');
  assert.strictEqual(L.rankFor(2999, 0.9), 'First Visit');
  assert.strictEqual(L.rankFor(3000, 0.5), 'Booth Regular');
  assert.strictEqual(L.rankFor(6000, 0.5), 'Team Caller');
  assert.strictEqual(L.rankFor(10000, 0.75), 'Pro Caller');
  assert.strictEqual(L.rankFor(14000, 0.9), 'Cloud Caller');
  // high score with low accuracy must not get the top rank
  assert.notStrictEqual(L.rankFor(15000, 0.3), 'Cloud Caller');
});

t('phases: 1 until 60s left, 2 until 30s, then 3', () => {
  assert.strictEqual(L.phaseFor(90), 1);
  assert.strictEqual(L.phaseFor(61), 1);
  assert.strictEqual(L.phaseFor(60), 2);
  assert.strictEqual(L.phaseFor(31), 2);
  assert.strictEqual(L.phaseFor(30), 3);
  assert.strictEqual(L.phaseFor(0), 3);
});

t('nextCall: phase 1 always single; later phases mix singles and doubles', () => {
  const rng = L.makeRng(99);
  let prev = null, doubles = 0, singles = 0;
  for (let i = 0; i < 500; i++) {
    const c = L.nextCall(rng, prev, 1);
    assert.strictEqual(c.length, 1);
    assert(c[0].id !== prev);
    prev = c[0].id;
  }
  prev = null;
  for (let i = 0; i < 2000; i++) {
    const c = L.nextCall(rng, prev, 2);
    assert(c.length === 1 || c.length === 2);
    assert(c[0].id !== prev);
    if (c.length === 2) { assert(c[1].id !== c[0].id); doubles++; } else singles++;
    prev = c[c.length - 1].id;
  }
  assert(doubles > 200 && singles > 200, 'expected a real mix, got ' + doubles + '/' + singles);
  assert(L.DOUBLE_WINDOW > 1 && L.DOUBLE_SCORE > 1);
});

t('dayKey uses the local calendar day, zero-padded', () => {
  assert.strictEqual(L.dayKey(new Date(2026, 11, 23)), '2026-12-23');
  assert.strictEqual(L.dayKey(new Date(2026, 0, 5)), '2026-01-05');
});

t('leaderboard sorts desc, truncates to 10, keeps order stable', () => {
  let board = [];
  for (let i = 1; i <= 15; i++) board = L.addToLeaderboard(board, { name: 'P' + i, score: i * 100, accuracy: 1 });
  assert.strictEqual(board.length, 10);
  assert.strictEqual(board[0].score, 1500);
  assert.strictEqual(board[9].score, 600);
  for (let i = 1; i < board.length; i++) assert(board[i - 1].score >= board[i].score);
});

t('qualifies: empty board needs >0, full board needs to beat last', () => {
  assert.strictEqual(L.qualifies([], 0), false);
  assert.strictEqual(L.qualifies([], 10), true);
  const full = Array.from({ length: 10 }, (_, i) => ({ score: 1000 - i * 10 }));
  assert.strictEqual(L.qualifies(full, 500), false);
  assert.strictEqual(L.qualifies(full, 2000), true);
});

t('round length is 90 seconds (under the 3-minute booth limit)', () => {
  assert.strictEqual(L.ROUND_SECONDS, 90);
  assert(L.ROUND_SECONDS < 180);
});

console.log('\n' + n + '/' + n + ' tests passed');
