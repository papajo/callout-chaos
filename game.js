// Callout Chaos — browser game. Vanilla JS, fully offline, no dependencies.
(function () {
  'use strict';
  var L = window.CalloutLogic;
  var $ = function (id) { return document.getElementById(id); };

  var BOARD_KEY = 'callout-chaos-board-v2-'; // + local date: one board per day
  var SOUND_KEY = 'callout-chaos-sound';
  var state = null;
  var rafId = null, nextId = null, idleId = null, demoId = null;
  var lastEntry = null;

  // ---- Map art: one landmark icon per zone (24x24) ----
  var ICONS = {
    'sky-dock': 'M12 6v14M8 10h8M5 14c0 4 3 6 7 6s7-2 7-6M12 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
    'north-tower': 'M8 21l1-12h6l1 12M7 9V4h2v2h2V4h2v2h2V4h2v5zM11 21v-4h2v4',
    'cloud-gate': 'M4 21V11a8 8 0 0 1 16 0v10M8 21V12a4 4 0 0 1 8 0v9M2 21h20',
    'lookout': 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
    'market-row': 'M3 9l2-5h14l2 5M3 9c0 3 4.500 3 4.500 0 0 3 4.500 3 4.500 0 0 3 4.500 3 4.500 0 0 3 4.500 3 4.500 0M5 12v9h14v-9',
    'crate-yard': 'M3 12h9v9H3zM12 12h9v9h-9zM7.500 3h9v9h-9zM3 12l9 9M12 12l9 9M7.500 3l9 9',
    'fountain': 'M12 20V8M12 8c0-4-5-4-5 0M12 8c0-4 5-4 5 0M12 6c0-5-9-4-9 3M12 6c0-5 9-4 9 3M4 15h16l-2 5H6z',
    'hangar': 'M2 21V12C2 7 7 4 12 4s10 3 10 8v9M6 21v-8h12v8M6 17h12M2 21h20',
    'west-steps': 'M3 21v-4h5v-4h5V9h5V5h3v16z',
    'sky-bridge': 'M2 16h20M6 20V6M18 20V6M2 13c2 0 4-7 4-7s2 6 6 6 6-6 6-6 2 7 4 7',
    'sun-deck': 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
    'east-tunnel': 'M2 21V12a10 9 0 0 1 20 0v9M7 21v-8a5 5 0 0 1 10 0v8M10 21l1-5M14 21l-1-5'
  };

  // ---- Sound: generated tones + the device's own voice, both offline ----
  var soundOn = true, audio = null, voice = null;
  try { soundOn = localStorage.getItem(SOUND_KEY) !== 'off'; } catch (e) {}
  function initAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    try { if (!audio && AC) audio = new AC(); if (audio && audio.state === 'suspended') audio.resume(); } catch (e) {}
  }
  function tone(freq, ms, type, delay) {
    if (!soundOn || !audio) return;
    var t = audio.currentTime + (delay || 0) / 1000, o = audio.createOscillator(), g = audio.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
    o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + ms / 1000);
  }
  function pickVoice() {
    if (!window.speechSynthesis) return;
    voice = speechSynthesis.getVoices().filter(function (v) { return v.localService && /^en/i.test(v.lang); })[0] || null;
  }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function hush() { if (window.speechSynthesis) speechSynthesis.cancel(); }
  function say(text) {
    if (!soundOn || !voice) return;
    hush();
    var u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice.lang; u.rate = 1.3;
    speechSynthesis.speak(u);
  }
  function renderSound() {
    document.querySelectorAll('.btn-sound').forEach(function (b) {
      b.textContent = soundOn ? '🔊 Sound on' : '🔇 Sound off';
      b.setAttribute('aria-pressed', soundOn);
    });
  }

  // ---- Leaderboard ----
  function boardKey() { return BOARD_KEY + L.dayKey(new Date()); }
  function loadBoard() {
    try { return JSON.parse(localStorage.getItem(boardKey())) || []; } catch (e) { return []; }
  }
  function saveBoard(b) {
    try { localStorage.setItem(boardKey(), JSON.stringify(b)); return true; } catch (e) { return false; }
  }
  function isLast(e) { return !!lastEntry && e.id === lastEntry; }
  function renderBoard(el, board) {
    el.innerHTML = '';
    if (!board.length) { el.innerHTML = '<li>No scores yet. Be the first.</li>'; return; }
    board.forEach(function (e) {
      var li = document.createElement('li');
      li.textContent = e.name + ' — ' + e.score + ' (' + Math.round(e.accuracy * 100) + '%)';
      if (isLast(e)) li.className = 'me';
      el.appendChild(li);
    });
  }
  function renderBoards() {
    var b = loadBoard();
    renderBoard($('board-start'), b);
    renderBoard($('board-end'), b);
  }

  function show(screen) {
    ['start', 'game', 'end'].forEach(function (s) {
      $('screen-' + s).classList.toggle('hidden', s !== screen);
    });
    document.body.classList.toggle('playing', screen === 'game');
    window.scrollTo(0, 0);
    clearInterval(demoId);
    if (screen === 'start') runDemo();
  }

  // ---- Map ----
  function buildMap(map, onTap) {
    var c = function (z) { return [z.x + z.w / 2, z.y + z.h / 2]; };
    var lines = '';
    L.ZONES.forEach(function (z, i) {
      [i % 4 < 3 ? i + 1 : -1, i + 4].forEach(function (j) {
        if (j < 0 || !L.ZONES[j]) return;
        var a = c(z), b = c(L.ZONES[j]);
        lines += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>';
      });
    });
    map.innerHTML = '<svg class="paths" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + lines + '</svg>';
    map.classList.remove('dark');
    L.ZONES.forEach(function (z) {
      var b = document.createElement(onTap ? 'button' : 'div');
      b.className = 'zone';
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONS[z.id] + '"/></svg><span>' + z.name + '</span>';
      b.dataset.zone = z.id;
      b.style.left = z.x + '%'; b.style.top = z.y + '%';
      b.style.width = z.w + '%'; b.style.height = z.h + '%';
      if (onTap) {
        b.setAttribute('aria-label', z.name);
        // pointerdown scores the press itself; click with detail 0 is the keyboard.
        b.addEventListener('pointerdown', function (e) { if (e.button === 0) onTap(z.id); });
        b.addEventListener('click', function (e) { if (e.detail === 0) onTap(z.id); });
      }
      map.appendChild(b);
    });
  }
  function zoneEl(id, map) { return (map || $('map')).querySelector('[data-zone="' + id + '"]'); }
  function clearMarks(map) {
    map.querySelectorAll('.zone').forEach(function (el) { el.classList.remove('hit', 'miss', 'reveal'); });
  }
  function popAt(id, text) {
    var z = L.zoneById(id), p = document.createElement('div');
    p.className = 'pop'; p.textContent = text;
    p.style.left = (z.x + z.w / 2) + '%'; p.style.top = (z.y + z.h / 2) + '%';
    $('map').appendChild(p);
    setTimeout(function () { p.remove(); }, 700);
  }
  function overlay(big, small) {
    var o = $('overlay');
    if (!big) { if (o) o.remove(); return; }
    if (!o) { o = document.createElement('div'); o.id = 'overlay'; $('map').appendChild(o); }
    o.innerHTML = '<b></b><span></span>';
    o.firstChild.textContent = big; o.lastChild.textContent = small || '';
  }

  // Attract screen plays itself: shows a call, then where it is.
  function runDemo() {
    var map = $('demo'), prev = null;
    buildMap(map, null);
    var step = function () {
      clearMarks(map);
      prev = L.nextTarget(Math.random, prev && prev.id);
      var z = prev;
      $('demo-name').textContent = z.name.toUpperCase();
      setTimeout(function () { if (prev === z) zoneEl(z.id, map).classList.add('hit'); }, 700);
    };
    step();
    demoId = setInterval(step, 1900);
  }

  // ---- Round ----
  function after(ms, fn) { clearTimeout(nextId); nextId = setTimeout(fn, ms); }

  function startGame() {
    clearIdle(); clearTimeout(nextId); cancelAnimationFrame(rafId);
    initAudio();
    lastEntry = null;
    state = {
      screen: 'game', score: 0, hits: 0, attempts: 0, streak: 0, bestStreak: 0,
      reactionTotal: 0, promptIndex: -1, call: null, step: 0, windowMs: L.START_WINDOW_MS,
      promptStart: 0, locked: true, running: false, msLeft: L.ROUND_SECONDS * 1000, lastTick: 0,
      phase: 1, misses: {}, rng: L.makeRng(Date.now() >>> 0), saved: false
    };
    buildMap($('map'), onZoneTap);
    show('game');
    $('callout-label').textContent = 'GET READY';
    $('callout-name').textContent = 'Learn the map';
    $('feedback').textContent = '';
    $('window-bar').style.transform = 'scaleX(1)';
    renderHud();
    countdown(3);
  }
  function countdown(n) {
    if (n === 0) {
      overlay(null);
      state.running = true; state.lastTick = performance.now();
      newPrompt();
      rafId = requestAnimationFrame(loop);
      return;
    }
    // Small badge so the map stays readable while counting.
    $('callout-label').textContent = 'STARTS IN ' + n;
    tone(440, 120);
    after(800, function () { countdown(n - 1); });
  }

  // One clock for the round and the call timer. Time stops while the tab is hidden.
  function loop(now) {
    if (!state || state.screen !== 'game') return;
    var dt = Math.max(0, now - state.lastTick);
    state.lastTick = now;
    if (dt > 1000) { state.promptStart += dt; dt = 0; }
    if (state.running) {
      var before = Math.ceil(state.msLeft / 1000);
      state.msLeft -= dt;
      var secs = Math.ceil(state.msLeft / 1000);
      if (secs !== before) { renderHud(); if (secs <= 5 && secs > 0) tone(880, 80); }
      if (state.msLeft <= 0) { endGame(); return; }
      if (!state.locked) {
        var left = Math.max(0, 1 - (performance.now() - state.promptStart) / state.windowMs);
        $('window-bar').style.transform = 'scaleX(' + left + ')';
        if (left <= 0) onTimeout();
      }
    }
    rafId = requestAnimationFrame(loop);
  }

  function renderHud() {
    var secs = Math.max(0, Math.ceil(state.msLeft / 1000));
    $('hud-time').textContent = secs;
    $('hud-time').className = secs <= 10 ? 'urgent' : '';
    $('hud-score').textContent = state.score;
    $('hud-streak').textContent = state.streak;
  }

  function nextUp() {
    if (!state || state.screen !== 'game') return;
    var phase = L.phaseFor(state.msLeft / 1000);
    if (phase === state.phase) { newPrompt(); return; }
    // New phase: explain it while the clock is stopped.
    state.phase = phase; state.running = false;
    clearMarks($('map'));
    $('feedback').textContent = '';
    if (phase === 3) $('map').classList.add('dark');
    overlay(phase === 2 ? 'DOUBLE CALLS' : 'LIGHTS OUT', phase === 2 ? 'Two places? Tap both, in order.' : 'Names are gone. Use the pictures.');
    tone(523, 150); tone(784, 250, 'sine', 150);
    after(2000, function () { overlay(null); state.running = true; newPrompt(); });
  }

  function newPrompt() {
    var last = state.call && state.call[state.call.length - 1].id;
    state.promptIndex++;
    state.call = L.nextCall(state.rng, last, state.phase);
    state.step = 0;
    state.windowMs = L.windowForPrompt(state.promptIndex) * (state.call.length > 1 ? L.DOUBLE_WINDOW : 1);
    state.promptStart = performance.now();
    state.locked = false;
    $('callout-label').textContent = state.call.length > 1 ? 'TWO ENEMIES: TAP IN ORDER' : 'ENEMY SPOTTED AT';
    renderCall();
    $('feedback').textContent = '';
    clearMarks($('map'));
    say(state.call.map(function (z) { return z.name; }).join(', '));
  }
  function renderCall() {
    var el = $('callout-name');
    el.innerHTML = '';
    state.call.forEach(function (z, i) {
      var s = document.createElement('span');
      s.textContent = (i ? '→ ' : '') + z.name.toUpperCase();
      if (i < state.step) s.className = 'done';
      el.appendChild(s);
    });
  }

  function onZoneTap(id) {
    if (!state || state.screen !== 'game' || state.locked) return;
    var target = state.call[state.step];
    var reaction = performance.now() - state.promptStart;
    if (id !== target.id) { fail(target, id); return; }
    zoneEl(id).classList.add('hit');
    if (navigator.vibrate) navigator.vibrate(20);
    state.step++;
    if (state.step < state.call.length) { tone(660, 90); renderCall(); return; }

    state.locked = true;
    state.attempts++; state.hits++; state.streak++;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.reactionTotal += reaction / state.call.length;
    var pts = L.scoreHit(reaction, state.windowMs, state.streak).total;
    if (state.call.length > 1) pts = Math.round(pts * L.DOUBLE_SCORE);
    state.score += pts;
    renderCall(); renderHud();
    popAt(id, '+' + pts);
    $('feedback').textContent = '✅ +' + pts + ' (' + Math.round(reaction) + ' ms)';
    tone(660 + Math.min(state.streak, 10) * 40, 140);
    after(350, nextUp);
  }

  function onTimeout() { fail(state.call[state.step], null); }

  function fail(target, tappedId) {
    state.locked = true;
    state.attempts++; state.streak = 0;
    state.misses[target.id] = (state.misses[target.id] || 0) + 1;
    zoneEl(target.id).classList.add('reveal');
    if (tappedId) {
      state.score = Math.max(0, state.score + L.WRONG_PENALTY);
      zoneEl(tappedId).classList.remove('hit');
      zoneEl(tappedId).classList.add('miss');
      $('feedback').textContent = '❌ ' + L.WRONG_PENALTY + '. That was ' + L.zoneById(tappedId).name + ', not ' + target.name;
    } else {
      $('feedback').textContent = '⏰ Too slow. ' + target.name + ' is here';
    }
    if (navigator.vibrate) navigator.vibrate([40, 40, 40]);
    tone(160, 220, 'square');
    renderHud();
    after(900, nextUp);
  }

  function endGame() {
    if (!state || state.screen !== 'game') return;
    clearTimeout(nextId); cancelAnimationFrame(rafId); hush();
    state.screen = 'end';
    var accuracy = state.attempts ? state.hits / state.attempts : 0;
    var avg = state.hits ? Math.round(state.reactionTotal / state.hits) : 0;
    var worst = Object.keys(state.misses).sort(function (a, b) { return state.misses[b] - state.misses[a]; })[0];
    var board = loadBoard();
    $('end-title').textContent = 'Rank: ' + L.rankFor(state.score, accuracy);
    $('end-score').textContent = state.score;
    $('end-nudge').textContent = nudge(board, state.score);
    $('end-stats').innerHTML =
      state.hits + ' of ' + state.attempts + ' calls (' + Math.round(accuracy * 100) + '%)<br>' +
      'Best streak 🔥 ' + state.bestStreak + (avg ? '<br>Average ' + avg + ' ms per tap' : '') +
      (worst ? '<br>Most missed: ' + L.zoneById(worst).name : '');
    $('name-input').value = '';
    $('save-row').style.display = L.qualifies(board, state.score) ? 'flex' : 'none';
    renderBoards();
    show('end');
    tone(784, 150); tone(1047, 300, 'sine', 150);
    startIdleReset();
  }
  function nudge(board, score) {
    if (!score) return '';
    var above = board.filter(function (e) { return e.score >= score; });
    if (!above.length) return '👑 Top score today!';
    var next = above[above.length - 1];
    return (next.score - score + 1) + ' points short of ' + next.name + ' at #' + above.length;
  }

  // Booth mode: end screen returns to the attract screen after 60s without a touch or key.
  function startIdleReset() {
    clearIdle();
    var left = 60;
    $('idle-count').textContent = left;
    idleId = setInterval(function () {
      left--;
      $('idle-count').textContent = Math.max(0, left);
      if (left <= 0) nextPlayer();
    }, 1000);
  }
  function clearIdle() { clearInterval(idleId); idleId = null; }
  function nextPlayer() { clearIdle(); lastEntry = null; renderBoards(); show('start'); }
  ['pointerdown', 'keydown', 'input'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (idleId) startIdleReset(); });
  });

  function saveScore() {
    if (!state || state.saved || state.screen !== 'end') return;
    var name = ($('name-input').value.trim() || 'AAA').toUpperCase().slice(0, 12);
    var id = Date.now();
    var entry = { id: id, name: name, score: state.score, accuracy: state.attempts ? state.hits / state.attempts : 0, date: L.dayKey(new Date()) };
    if (!saveBoard(L.addToLeaderboard(loadBoard(), entry))) {
      $('end-nudge').textContent = 'Could not save. This browser is blocking storage.';
      return;
    }
    state.saved = true; lastEntry = id;
    $('save-row').style.display = 'none';
    renderBoards();
  }

  $('btn-start').addEventListener('click', startGame);
  $('btn-again').addEventListener('click', startGame);
  $('btn-next').addEventListener('click', nextPlayer);
  $('btn-quit').addEventListener('click', endGame);
  $('btn-save').addEventListener('click', saveScore);
  $('name-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') { $('name-input').blur(); saveScore(); } });
  document.querySelectorAll('.btn-sound').forEach(function (b) {
    b.addEventListener('click', function () {
      soundOn = !soundOn;
      try { localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off'); } catch (e) {}
      if (soundOn) { initAudio(); tone(660, 120); } else hush();
      renderSound();
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state && state.screen === 'game') endGame();
  });

  renderSound();
  renderBoards();
  show('start');
})();

