// Callout Chaos — core logic (shared by browser game and Node tests)
// Original fictional map "Skyport" — all zone names, art and layout are original.
(function (global) {
  'use strict';

  var ROUND_SECONDS = 90;
  var START_WINDOW_MS = 3000;
  var MIN_WINDOW_MS = 1400;

  // 12 zones. x/y/w/h are percentages of the map area.
  var ZONES = [
    { id: 'sky-dock', name: 'Sky Dock', short: 'Dock', x: 2, y: 4, w: 21, h: 27 },
    { id: 'north-tower', name: 'North Tower', short: 'Tower', x: 27, y: 2, w: 19, h: 30 },
    { id: 'cloud-gate', name: 'Cloud Gate', short: 'Gate', x: 50, y: 5, w: 21, h: 26 },
    { id: 'lookout', name: 'Lookout', short: 'Lookout', x: 76, y: 2, w: 21, h: 26 },
    { id: 'market-row', name: 'Market Row', short: 'Market', x: 3, y: 37, w: 22, h: 26 },
    { id: 'crate-yard', name: 'Crate Yard', short: 'Crates', x: 29, y: 38, w: 19, h: 26 },
    { id: 'fountain', name: 'Old Fountain', short: 'Fountain', x: 52, y: 36, w: 20, h: 28 },
    { id: 'hangar', name: 'Hangar', short: 'Hangar', x: 76, y: 34, w: 22, h: 30 },
    { id: 'west-steps', name: 'West Steps', short: 'W Steps', x: 2, y: 70, w: 20, h: 27 },
    { id: 'sky-bridge', name: 'Sky Bridge', short: 'Bridge', x: 26, y: 71, w: 24, h: 24 },
    { id: 'sun-deck', name: 'Sun Deck', short: 'Deck', x: 54, y: 69, w: 19, h: 28 },
    { id: 'east-tunnel', name: 'East Tunnel', short: 'Tunnel', x: 77, y: 70, w: 21, h: 26 }
  ];

  function zoneById(id) {
    for (var i = 0; i < ZONES.length; i++) if (ZONES[i].id === id) return ZONES[i];
    return null;
  }

  // Window shrinks as prompts progress: 3000ms -> 1400ms floor.
  function windowForPrompt(promptIndex) {
    var ms = START_WINDOW_MS - promptIndex * 80;
    return Math.max(MIN_WINDOW_MS, ms);
  }

  // Score for a correct call: 100 base + up to 100 speed bonus + streak bonus (capped).
  function scoreHit(reactionMs, windowMs, streak) {
    if (reactionMs < 0) reactionMs = 0;
    if (reactionMs > windowMs) reactionMs = windowMs;
    var speedBonus = Math.round(100 * (1 - reactionMs / windowMs));
    var streakBonus = Math.min(50, Math.max(0, (streak - 1)) * 10);
    return { base: 100, speedBonus: speedBonus, streakBonus: streakBonus, total: 100 + speedBonus + streakBonus };
  }

  var WRONG_PENALTY = -25;
  var TIMEOUT_PENALTY = 0;

  // Deterministic RNG (mulberry32) so tests and practice seeds are reproducible.
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Pick the next target zone, never repeating the previous one.
  function nextTarget(rng, prevId) {
    var pool = ZONES.filter(function (z) { return z.id !== prevId; });
    return pool[Math.floor(rng() * pool.length)];
  }

  // Round phases: 1 = single calls, 2 = adds double calls, 3 = labels go dark.
  function phaseFor(secondsLeft) { return secondsLeft > 60 ? 1 : secondsLeft > 30 ? 2 : 3; }
  var DOUBLE_CHANCE = { 1: 0, 2: 0.4, 3: 0.3 };
  var DOUBLE_WINDOW = 1.7, DOUBLE_SCORE = 1.5;

  // A call is a list of 1 or 2 zones, tapped in order.
  function nextCall(rng, prevId, phase) {
    var first = nextTarget(rng, prevId);
    return rng() < DOUBLE_CHANCE[phase] ? [first, nextTarget(rng, first.id)] : [first];
  }

  // Local calendar day (not UTC), so an evening event keeps one board.
  function dayKey(d) {
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function rankFor(score, accuracy) {
    if (score >= 14000 && accuracy >= 0.8) return 'Cloud Caller';
    if (score >= 10000 && accuracy >= 0.7) return 'Pro Caller';
    if (score >= 6000) return 'Team Caller';
    if (score >= 3000) return 'Booth Regular';
    return 'First Visit';
  }

  // Leaderboard: array of {name, score, accuracy, date}. Sorted desc, top N.
  function addToLeaderboard(board, entry, limit) {
    limit = limit || 10;
    var next = (board || []).slice();
    next.push(entry);
    next.sort(function (a, b) { return b.score - a.score; });
    return next.slice(0, limit);
  }

  function qualifies(board, score, limit) {
    limit = limit || 10;
    if (!board || board.length < limit) return score > 0;
    return score > board[board.length - 1].score;
  }

  var api = {
    ROUND_SECONDS: ROUND_SECONDS,
    START_WINDOW_MS: START_WINDOW_MS,
    MIN_WINDOW_MS: MIN_WINDOW_MS,
    ZONES: ZONES,
    WRONG_PENALTY: WRONG_PENALTY,
    TIMEOUT_PENALTY: TIMEOUT_PENALTY,
    zoneById: zoneById,
    windowForPrompt: windowForPrompt,
    scoreHit: scoreHit,
    makeRng: makeRng,
    nextTarget: nextTarget,
    rankFor: rankFor,
    addToLeaderboard: addToLeaderboard,
    qualifies: qualifies,
    phaseFor: phaseFor,
    nextCall: nextCall,
    dayKey: dayKey,
    DOUBLE_WINDOW: DOUBLE_WINDOW,
    DOUBLE_SCORE: DOUBLE_SCORE
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.CalloutLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);

