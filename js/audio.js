/* =============================================================================
 * audio.js — motor de audio compartido por el portafolio y el océano.
 *
 * · SFX con pool de instancias para que se solapen.
 * · Intro con Web Audio (bucle sin corte) y fallback a <audio loop>.
 * · Playlist con shuffle bag, ended, anterior y crossfade de 1,5 s.
 * · Estado persistente (volumen, mute, pista y posición) entre páginas.
 * · Los colores del reproductor viven en css/audio-player.css.
 * ========================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'sdg-audio-state';
  var MUTE_KEY = 'sdg-audio-muted';
  var HANDOFF_KEY = 'sdg-audio:';
  var INTRO_SRC = 'assets/audio/music/intro/significance.mp3';
  var PLAYLIST_SRC = 'assets/audio/music/playlist.json';
  var FADE = 1.5;
  var DEFAULT_VOLUME = 0.5;
  var MAX_HISTORY = 40;

  var SFX = {
    main:       { src: 'assets/audio/sfx/main-click.mp3',   volume: 0.55, pool: 4 },
    ocean:      { src: 'assets/audio/sfx/ocean-action.mp3', volume: 0.62, pool: 4 },
    secondary:  { src: 'assets/audio/sfx/secondary.mp3',    volume: 0.48, pool: 4 },
    orbit:      { src: 'assets/audio/sfx/orbit-project.mp3', volume: 0.72, pool: 3 },
    start:      { src: 'assets/audio/sfx/start-strong.mp3', volume: 0.95, pool: 2 }
  };
  var SFX_ALIASES = {
    click: 'main', select: 'main', open: 'main', toggle: 'main',
    close: 'secondary', achievement: 'secondary',
    jump: 'main', land: 'secondary', dash: 'ocean', curtain: 'start'
  };
  // Si playlist.json no está disponible (por ejemplo, abriendo index.html con file://
  // o con un servidor que no sirve .json), la música sigue teniendo una lista válida.
  var FALLBACK_TRACKS = [
    { file: 'assets/audio/music/playlist/city-ruins-rays-of-light.mp3', title: 'City Ruins Rays Of Light' },
    { file: 'assets/audio/music/playlist/faltering-prayer-starry-sky.mp3', title: 'Faltering Prayer Starry Sky' },
    { file: 'assets/audio/music/playlist/voice-of-no-return-guitar.mp3', title: 'Voice Of No Return Guitar' },
    { file: 'assets/audio/music/playlist/voice-of-no-return-normal.mp3', title: 'Voice Of No Return Normal' },
    { file: 'assets/audio/music/playlist/weight-of-the-world-english.mp3', title: 'Weight Of The World English' },
    { file: 'assets/audio/music/playlist/weight-of-the-world-kowaretasekainouta.mp3', title: 'Weight Of The World Kowaretasekainouta' },
    { file: 'assets/audio/music/playlist/weight-of-the-world-nouveau-fr.mp3', title: 'Weight Of The World Nouveau FR' }
  ];

  var I18N = window.I18N;
  var lang = 'es';
  var urlState = readUrlState();
  var state = loadState();
  clearAudioParam();
  var userActivated = false;
  var lastHoverSoundAt = 0;
  var ctx = null;
  var musicGain = null;
  var introBuffer = null;
  var introLoading = false;
  var introSource = null;
  var introGain = null;
  var introEl = null;
  var introPending = false;
  var introPlaying = false;
  var introToken = 0;

  var oceanEnabled = false;
  var oceanLevel = 0;
  var oceanGain = null;
  var oceanFilter = null;
  var oceanSource = null;

  var playlist = null;
  var playlistPromise = null;
  var playlistLoading = true;
  var players = [];
  var active = -1;
  var currentFile = null;
  var currentTitle = '';
  var pendingSeek = 0;
  var fadeTimer = 0;
  var fadeToken = 0;
  var nearEnd = [false, false];
  var pendingPlaylist = false;
  var startingPlaylist = false;
  var failedFiles = {};
  var playerRoot = null;
  var playerVariant = '';
  var playerBound = false;
  var playerMountedAt = 0;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function normalizeLang(value) { return value === 'en' || value === 'ja' ? value : 'es'; }
  function ui(key, fallback) {
    if (I18N) {
      var v = I18N.ui(lang, key, fallback);
      if (v != null) return v;
    }
    return fallback;
  }
  function readStorage() {
    try { return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) { return null; }
  }
  function writeStorage(value) {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value)); } catch (e) {}
  }
  function readHandoff() {
    try {
      var name = window.name || '';
      if (name.indexOf(HANDOFF_KEY) !== 0) return null;
      return JSON.parse(name.slice(HANDOFF_KEY.length));
    } catch (e) { return null; }
  }
  function writeHandoff(value) {
    try { window.name = HANDOFF_KEY + JSON.stringify(value); } catch (e) {}
  }
  function readUrlState() {
    try {
      var raw = new URLSearchParams(window.location.search).get('audio');
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (e) { return null; }
  }
  function clearAudioParam() {
    try {
      var url = new URL(window.location.href);
      if (!url.searchParams.has('audio')) return;
      url.searchParams.delete('audio');
      window.history.replaceState(null, '', url.toString());
    } catch (e) {}
  }
  function readMuted() {
    try { return window.sessionStorage.getItem(MUTE_KEY) === '1'; } catch (e) { return false; }
  }
  function writeMuted(value) {
    try { window.sessionStorage.setItem(MUTE_KEY, value ? '1' : '0'); } catch (e) {}
  }
  function loadState() {
    // Prioridad: URL (funciona incluso con file:// o pestañas nuevas), window.name
    // (misma pestaña) y finalmente localStorage.
    var saved = urlState || readHandoff() || readStorage() || {};
    var vol = typeof saved.volume === 'number' ? saved.volume : DEFAULT_VOLUME;
    return {
      volume: clamp(vol, 0, 1),
      // El mute vive en sessionStorage: se mantiene al navegar entre index y océano,
      // pero no deja el sitio silenciado para siempre en visitas futuras.
      muted: readMuted(),
      mode: saved.mode === 'intro' ? 'intro' : 'playlist',
      file: typeof saved.file === 'string' ? saved.file : null,
      position: typeof saved.position === 'number' ? Math.max(0, saved.position) : 0,
      queue: Array.isArray(saved.queue) ? saved.queue.slice() : [],
      queueIndex: typeof saved.queueIndex === 'number' ? saved.queueIndex : 0,
      history: Array.isArray(saved.history) ? saved.history.slice(-MAX_HISTORY) : []
    };
  }
  function saveState() {
    if (state.mode === 'playlist' && active >= 0 && players[active] && players[active].el) {
      var el = players[active].el;
      if (pendingSeek > 0 && (!isFinite(el.currentTime) || el.currentTime < 0.05)) {
        state.position = pendingSeek;
      } else if (isFinite(el.currentTime)) {
        state.position = Math.max(0, el.currentTime);
      }
    }
    writeStorage(state);
    writeHandoff(state);
  }

  /* ── SFX ────────────────────────────────────────────────────────── */
  function attachMedia(el) {
    if (!el) return el;
    try {
      el.setAttribute('aria-hidden', 'true');
      el.tabIndex = -1;
      el.style.position = 'absolute';
      el.style.width = '0';
      el.style.height = '0';
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
      if (document.body && el.parentNode !== document.body) document.body.appendChild(el);
    } catch (e) {}
    return el;
  }

  var sfxPools = {};
  var sfxCursor = {};
  var sfxFailed = {};
  Object.keys(SFX).forEach(function (name) {
    var def = SFX[name];
    var pool = [];
    for (var i = 0; i < def.pool; i++) {
      var el = attachMedia(new Audio());
      el.preload = 'auto';
      el.src = def.src;
      el.volume = 0;
      el.addEventListener('error', function () { sfxFailed[name] = true; });
      try { el.load(); } catch (e) {}
      pool.push(el);
    }
    sfxPools[name] = pool;
    sfxCursor[name] = 0;
  });
  function applySfxMute() {
    Object.keys(sfxPools).forEach(function (name) {
      var vol = state.muted ? 0 : SFX[name].volume;
      sfxPools[name].forEach(function (el) { el.volume = vol; });
    });
  }
  function synthSfx(name) {
    var ac = ensureContext();
    if (!ac) return;
    var specs = {
      main: [[640, 760, 'square', 0.055, 0.055, 0]],
      secondary: [[460, 330, 'triangle', 0.075, 0.065, 0]],
      orbit: [[300, 620, 'triangle', 0.11, 0.085, 0], [760, 920, 'sine', 0.09, 0.03, 0.055]],
      ocean: [[270, 190, 'sine', 0.13, 0.07, 0]],
      start: [[196, 196, 'triangle', 0.3, 0.1, 0], [293.66, 293.66, 'sine', 0.3, 0.06, 0]]
    };
    var list = specs[name] || specs.main;
    var base = ac.currentTime;
    list.forEach(function (spec) {
      var t = base + spec[5];
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = spec[2];
      osc.frequency.setValueAtTime(spec[0], t);
      if (spec[1] !== spec[0]) osc.frequency.exponentialRampToValueAtTime(spec[1], t + spec[3]);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(spec[4], t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + spec[3]);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + spec[3] + 0.03);
    });
  }
  function playSfx(name, skipUnlock) {
    if (!name) return;
    name = SFX_ALIASES[name] || name;
    var def = SFX[name];
    var pool = sfxPools[name];
    if (!def || !pool) return;
    if (state.muted) return;
    if (skipUnlock) {
      if (!userActivated) return;
    } else {
      unlock();
    }
    if (sfxFailed[name]) { synthSfx(name); return; }
    var slot = null;
    for (var i = 0; i < pool.length; i++) {
      if (pool[i].paused || pool[i].ended || pool[i].currentTime === 0) { slot = pool[i]; break; }
    }
    if (!slot) {
      slot = pool[sfxCursor[name] % pool.length];
      sfxCursor[name] = (sfxCursor[name] + 1) % pool.length;
    }
    try {
      slot.pause();
      slot.currentTime = 0;
      slot.volume = def.volume;
      var promise = slot.play();
      if (promise && promise.catch) {
        promise.catch(function (err) {
          if (err && err.name === 'NotAllowedError') return;
          sfxFailed[name] = true;
          synthSfx(name);
        });
      }
    } catch (e) {
      sfxFailed[name] = true;
      synthSfx(name);
    }
  }

  /* ── Contexto y desbloqueo ──────────────────────────────────────── */
  function ensureContext() {
    if (!ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        ctx = new AudioCtx();
        musicGain = ctx.createGain();
        musicGain.gain.value = state.muted ? 0 : state.volume;
        musicGain.connect(ctx.destination);
      } catch (e) { ctx = null; return null; }
    }
    if (ctx.state === 'suspended') {
      try {
        var p = ctx.resume();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    }
    return ctx;
  }
  function unlock() {
    ensureContext();
    if (introPending) {
      introPending = false;
      if (state.mode === 'intro') startIntroNow();
    }
    if (pendingPlaylist) {
      pendingPlaylist = false;
      retryPlaylistPlay();
    } else if (state.mode === 'playlist') {
      if (active >= 0) {
        var player = players[active];
        if (player && player.el && player.el.src && player.el.paused) retryPlaylistPlay();
      } else if (playlist && playlist.length) {
        startPlaylist();
      }
    }
  }
  ['pointerdown', 'keydown', 'touchstart', 'click'].forEach(function (eventName) {
    document.addEventListener(eventName, function () {
      userActivated = true;
      unlock();
    }, { capture: true, passive: true });
  });

  /* ── Ambiente de nado del océano ────────────────────────────────── */
  function applyOceanGain() {
    if (!oceanGain || !ctx) return;
    var target = state.muted ? 0 : (0.018 + oceanLevel * 0.095);
    try {
      oceanGain.gain.setTargetAtTime(target, ctx.currentTime, 0.15);
      if (oceanFilter) {
        oceanFilter.frequency.setTargetAtTime(300 + oceanLevel * 900, ctx.currentTime, 0.15);
      }
    } catch (e) {}
  }
  function startOceanAmbience() {
    if (!oceanEnabled) return;
    var ac = ensureContext();
    if (!ac) return;
    if (!oceanGain) {
      try {
        oceanGain = ac.createGain();
        oceanGain.gain.value = 0;
        oceanGain.connect(ac.destination);
        var len = Math.floor(ac.sampleRate * 2);
        var buffer = ac.createBuffer(1, len, ac.sampleRate);
        var data = buffer.getChannelData(0);
        var last = 0;
        for (var i = 0; i < len; i++) {
          last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
          data[i] = last * 3.2;
        }
        oceanSource = ac.createBufferSource();
        oceanSource.buffer = buffer;
        oceanSource.loop = true;
        oceanFilter = ac.createBiquadFilter();
        oceanFilter.type = 'bandpass';
        oceanFilter.frequency.value = 360;
        oceanFilter.Q.value = 0.7;
        oceanSource.connect(oceanFilter);
        oceanFilter.connect(oceanGain);
        oceanSource.start(0);
      } catch (e) {
        oceanGain = null;
        oceanFilter = null;
      }
    }
    applyOceanGain();
  }
  function setOceanAmbience(enabled) {
    oceanEnabled = !!enabled;
    if (oceanEnabled) startOceanAmbience();
    else if (oceanGain && ctx) {
      try { oceanGain.gain.setTargetAtTime(0, ctx.currentTime, 0.15); } catch (e) {}
    }
  }
  function setOceanSwim(level) {
    oceanLevel = clamp(Number(level) || 0, 0, 1);
    if (oceanEnabled) startOceanAmbience();
  }

  /* ── Intro ──────────────────────────────────────────────────────── */
  function setupIntroFallback() {
    if (introEl) return;
    introEl = attachMedia(new Audio(INTRO_SRC));
    introEl.loop = true;
    introEl.preload = 'auto';
    introEl.volume = 0;
    introEl.addEventListener('error', function () {});
    try { introEl.load(); } catch (e) {}
  }
  function loadIntro() {
    if (introBuffer || introLoading) return Promise.resolve(introBuffer);
    introLoading = true;
    return fetch(INTRO_SRC)
      .then(function (res) {
        if (!res.ok) throw new Error('intro');
        return res.arrayBuffer();
      })
      .then(function (buffer) {
        var ac = ensureContext();
        if (!ac) throw new Error('no-audio-context');
        return new Promise(function (resolve, reject) {
          ac.decodeAudioData(buffer, resolve, reject);
        });
      })
      .then(function (decoded) {
        introBuffer = decoded;
        introLoading = false;
        return decoded;
      })
      .catch(function () {
        introLoading = false;
        setupIntroFallback();
        return null;
      });
  }
  function startIntroNow() {
    if (state.mode !== 'intro') return;
    if (introPlaying) return;
    if (introBuffer) {
      var ac = ensureContext();
      if (!ac) { setupIntroFallback(); }
      else {
        introToken++;
        introSource = ac.createBufferSource();
        introSource.buffer = introBuffer;
        introSource.loop = true;
        introGain = ac.createGain();
        introGain.gain.value = 0;
        introSource.connect(introGain);
        introGain.connect(musicGain);
        try {
          introSource.start(0);
          introGain.gain.setTargetAtTime(1, ac.currentTime, 0.25);
          introPlaying = true;
          return;
        } catch (e) {
          introSource = null;
          introGain = null;
        }
      }
    }
    if (!introEl) setupIntroFallback();
    if (introEl) {
      introEl.volume = state.muted ? 0 : state.volume;
      var token = ++introToken;
      var promise = introEl.play();
      if (promise && promise.catch) {
        promise.catch(function () {
          if (token === introToken) { introPlaying = false; introPending = true; }
        });
      }
      introPlaying = true;
    }
  }
  function playIntro() {
    state.mode = 'intro';
    saveState();
    if (introBuffer || introEl) {
      startIntroNow();
    } else {
      loadIntro().then(function () {
        if (state.mode === 'intro') startIntroNow();
      });
    }
  }
  function stopIntro(fade) {
    var dur = typeof fade === 'number' ? fade : FADE;
    introPending = false;
    introPlaying = false;
    introToken++;
    if (introGain && ctx) {
      var gain = introGain;
      var source = introSource;
      var t = ctx.currentTime;
      try {
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(gain.gain.value || 0, t);
        gain.gain.linearRampToValueAtTime(0, t + Math.max(0.02, dur));
      } catch (e) {}
      introGain = null;
      introSource = null;
      window.setTimeout(function () {
        try { source.stop(); } catch (e) {}
        try { source.disconnect(); } catch (e) {}
        try { gain.disconnect(); } catch (e) {}
      }, Math.max(60, dur * 1000 + 60));
    }
    if (introEl) {
      fadeElement(introEl, 0, dur, function () {
        try { introEl.pause(); introEl.currentTime = 0; } catch (e) {}
      });
    }
  }

  /* ── Playlist ───────────────────────────────────────────────────── */
  function validTrack(track) {
    return track && typeof track.file === 'string' && /\.mp3$/i.test(track.file);
  }
  function titleFromFile(file) {
    return String(file || '').split('/').pop().replace(/\.mp3$/i, '')
      .replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
      .split(' ').filter(Boolean).map(function (word) {
        return word.charAt(0).toUpperCase() + word.slice(1);
      }).join(' ') || 'Track';
  }
  function fallbackPlaylist() {
    var tracks = FALLBACK_TRACKS.slice();
    (Array.isArray(state.queue) ? state.queue : []).forEach(function (file) {
      if (!validTrack({ file: file })) return;
      for (var i = 0; i < tracks.length; i++) if (tracks[i].file === file) return;
      tracks.push({ file: file, title: titleFromFile(file) });
    });
    return tracks;
  }
  function loadPlaylist() {
    if (playlist) return Promise.resolve(playlist);
    if (playlistPromise) return playlistPromise;
    playlistLoading = true;
    renderPlayer();
    playlistPromise = fetch(PLAYLIST_SRC)
      .then(function (res) {
        if (!res.ok) throw new Error('playlist');
        return res.json();
      })
      .then(function (list) {
        var parsed = (Array.isArray(list) ? list : []).filter(validTrack).map(function (track) {
          return { file: track.file, title: String(track.title || track.file) };
        });
        playlist = parsed.length ? parsed : fallbackPlaylist();
        playlistLoading = false;
        playlistPromise = null;
        renderPlayer();
        return playlist;
      })
      .catch(function () {
        playlist = fallbackPlaylist();
        playlistLoading = false;
        playlistPromise = null;
        renderPlayer();
        return playlist;
      });
    return playlistPromise;
  }
  function findTrack(file) {
    if (!playlist || !file) return null;
    for (var i = 0; i < playlist.length; i++) if (playlist[i].file === file) return playlist[i];
    return null;
  }
  function shuffle(files, lastFile) {
    var arr = files.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    if (arr.length > 1 && lastFile && arr[0] === lastFile) {
      var k = 1 + Math.floor(Math.random() * (arr.length - 1));
      var swap = arr[0]; arr[0] = arr[k]; arr[k] = swap;
    }
    return arr;
  }
  function ensureQueue(anchorFile) {
    if (!playlist || !playlist.length) { state.queue = []; state.queueIndex = 0; return; }
    var files = playlist.map(function (track) { return track.file; });
    var saved = Array.isArray(state.queue) ? state.queue.filter(function (file) { return files.indexOf(file) !== -1; }) : [];
    var valid = saved.length === files.length;
    if (valid) {
      for (var i = 0; i < files.length; i++) if (saved.indexOf(files[i]) === -1) { valid = false; break; }
    }
    if (!valid) {
      var last = anchorFile || state.file;
      state.queue = anchorFile ? [anchorFile].concat(shuffle(files.filter(function (file) { return file !== anchorFile; }), last)) : shuffle(files, last);
      state.queueIndex = 0;
    }
    var current = anchorFile || state.file;
    if (current) {
      var idx = state.queue.indexOf(current);
      if (idx !== -1) state.queueIndex = idx;
      else { state.queue.unshift(current); state.queueIndex = 0; }
    }
    if (state.queueIndex < 0 || state.queueIndex >= state.queue.length) state.queueIndex = 0;
  }
  function pushHistory(file) {
    if (!file) return;
    if (state.history[state.history.length - 1] !== file) state.history.push(file);
    if (state.history.length > MAX_HISTORY) state.history.shift();
  }
  function makePlayer(index) {
    var el = attachMedia(new Audio());
    el.preload = 'metadata';
    var player = { el: el, fade: 0, token: 0, index: index };
    el.addEventListener('ended', function () { onEnded(index); });
    el.addEventListener('error', function () { onError(index); });
    el.addEventListener('timeupdate', function () { onTimeUpdate(index); });
    players.push(player);
    return player;
  }
  makePlayer(0);
  makePlayer(1);

  function applyElementVolume(player) {
    if (!player || !player.el) return;
    var vol = state.muted ? 0 : state.volume * clamp(player.fade, 0, 1);
    try { player.el.volume = clamp(vol, 0, 1); } catch (e) {}
  }
  function applyVolumes() {
    if (musicGain && ctx) {
      try {
        musicGain.gain.cancelScheduledValues(ctx.currentTime);
        musicGain.gain.setTargetAtTime(state.muted ? 0 : state.volume, ctx.currentTime, 0.05);
      } catch (e) {}
    }
    players.forEach(applyElementVolume);
    if (introEl && introPlaying) introEl.volume = state.muted ? 0 : state.volume;
    applySfxMute();
    applyOceanGain();
  }
  function fadeElement(el, to, duration, done) {
    var from = typeof el.volume === 'number' ? el.volume : 0;
    var start = performance.now();
    var token = ++fadeElement.token;
    function step(now) {
      if (token !== fadeElement.token) return;
      var t = clamp((now - start) / Math.max(1, duration * 1000), 0, 1);
      el.volume = clamp(from + (to - from) * t, 0, 1);
      if (t < 1) window.requestAnimationFrame(step);
      else if (done) done();
    }
    window.requestAnimationFrame(step);
  }
  fadeElement.token = 0;
  function settleFade() {
    if (fadeTimer) { window.clearTimeout(fadeTimer); fadeTimer = 0; }
    fadeToken++;
    players.forEach(function (p, i) {
      if (i === active) { p.fade = 1; applyElementVolume(p); }
      else { p.fade = 0; applyElementVolume(p); try { p.el.pause(); } catch (e) {} }
    });
  }
  function startCrossfade(file, position) {
    var track = findTrack(file);
    if (!track) return false;
    pendingSeek = Math.max(0, position || 0);
    settleFade();
    var oldIndex = active;
    var newIndex = oldIndex === 0 ? 1 : 0;
    if (oldIndex < 0) newIndex = 0;
    var player = players[newIndex];
    var oldPlayer = oldIndex >= 0 ? players[oldIndex] : null;
    var token = ++player.token;
    try {
      player.el.pause();
      player.el.src = track.file;
      player.el.loop = playlist.length === 1;
      player.el.preload = 'auto';
      player.fade = 0;
      applyElementVolume(player);
      player.el.load();
    } catch (e) { return false; }

    var began = false;
    function beginPlayback() {
      if (began || token !== player.token) return;
      began = true;
      var pos = Math.max(0, position || 0);
      pendingSeek = pos;
      if (pos > 0 && isFinite(player.el.duration)) {
        try { player.el.currentTime = Math.min(pos, Math.max(0, player.el.duration - 0.25)); } catch (e) {}
      }
      var promise = player.el.play();
      if (promise && promise.then) {
        promise.then(function () {
          if (token === player.token) { pendingSeek = 0; pendingPlaylist = false; }
        }).catch(function (err) {
          if (token !== player.token) return;
          if (err && err.name === 'NotAllowedError') pendingPlaylist = true;
          else onError(newIndex);
        });
      }
      applyElementVolume(player);
    }

    player.el.addEventListener('loadedmetadata', function onMeta() {
      player.el.removeEventListener('loadedmetadata', onMeta);
      beginPlayback();
    });

    active = newIndex;
    currentFile = track.file;
    currentTitle = track.title;
    state.file = track.file;
    state.mode = 'playlist';
    state.position = position || 0;
    nearEnd[newIndex] = false;
    nearEnd[oldIndex] = false;

    if (player.el.readyState >= 1) beginPlayback();
    else window.setTimeout(function () { if (token === player.token && player.el.readyState >= 1) beginPlayback(); }, 120);

    var start = performance.now();
    var startOld = oldPlayer ? 1 : 0;
    if (oldPlayer) oldPlayer.fade = 1;
    player.fade = 0;
    applyElementVolume(oldPlayer);
    applyElementVolume(player);
    var myToken = ++fadeToken;
    function step(now) {
      if (myToken !== fadeToken) return;
      var t = clamp((now - start) / (FADE * 1000), 0, 1);
      if (oldPlayer) { oldPlayer.fade = startOld * (1 - t); applyElementVolume(oldPlayer); }
      player.fade = t;
      applyElementVolume(player);
      if (t < 1) window.requestAnimationFrame(step);
      else {
        if (oldPlayer) {
          oldPlayer.fade = 0;
          applyElementVolume(oldPlayer);
          try { oldPlayer.el.pause(); } catch (e) {}
        }
        player.fade = 1;
        applyElementVolume(player);
        preloadNextMetadata();
      }
    }
    window.requestAnimationFrame(step);
    renderPlayer();
    saveState();
    return true;
  }
  function retryPlaylistPlay() {
    if (active < 0) return;
    var el = players[active].el;
    var promise = el.play();
    if (promise && promise.then) {
      promise.then(function () { pendingSeek = 0; pendingPlaylist = false; }).catch(function (err) {
        if (err && err.name === 'NotAllowedError') pendingPlaylist = true;
        else onError(active);
      });
    }
  }
  function restartCurrent() {
    if (!currentFile) return;
    var el = players[active] ? players[active].el : null;
    if (el) {
      try { el.currentTime = 0; } catch (e) {}
      var promise = el.play();
      if (promise && promise.catch) promise.catch(function () {});
      state.position = 0;
      saveState();
    } else {
      startCrossfade(currentFile, 0);
    }
  }
  function nextTrack(manual) {
    if (!playlist || !playlist.length) return;
    if (playlist.length === 1) { restartCurrent(); return; }
    if (manual && currentFile) pushHistory(currentFile);
    else if (!manual && currentFile) pushHistory(currentFile);
    ensureQueue(currentFile);
    var guard = 0;
    while (guard++ < playlist.length) {
      if (state.queueIndex + 1 < state.queue.length) state.queueIndex++;
      else {
        state.queue = shuffle(playlist.map(function (t) { return t.file; }), currentFile);
        state.queueIndex = 0;
      }
      var next = state.queue[state.queueIndex];
      if (next && !failedFiles[next] && next !== currentFile) {
        if (startCrossfade(next, 0)) return;
      }
    }
    // Todas las pistas fallaron: no seguir intentando en bucle.
    currentFile = null;
    currentTitle = '';
    state.file = null;
    state.position = 0;
    saveState();
    renderPlayer();
  }
  function prevTrack() {
    if (!playlist || !playlist.length) return;
    if (!state.history.length) { restartCurrent(); return; }
    var previous = state.history.pop();
    var track = findTrack(previous);
    if (!track) { prevTrack(); return; }
    ensureQueue(currentFile);
    var idx = state.queue.indexOf(previous);
    if (idx !== -1) state.queueIndex = idx;
    startCrossfade(previous, 0);
    saveState();
  }
  function onEnded(index) {
    if (index !== active) return;
    if (!playlist || playlist.length <= 1) { restartCurrent(); return; }
    nextTrack(false);
  }
  function onError(index) {
    if (index !== active) return;
    if (currentFile) failedFiles[currentFile] = true;
    var total = playlist ? playlist.length : 0;
    var failedCount = Object.keys(failedFiles).length;
    if (total && failedCount >= total) {
      currentFile = null;
      currentTitle = '';
      state.file = null;
      state.position = 0;
      saveState();
      renderPlayer();
      return;
    }
    nextTrack(false);
  }
  function onTimeUpdate(index) {
    if (index !== active || !players[index]) return;
    var el = players[index].el;
    if (!isFinite(el.duration) || el.duration <= 0) return;
    if (playlist && playlist.length > 1 && !nearEnd[index] && el.duration - el.currentTime <= FADE && el.currentTime > 0.5) {
      nearEnd[index] = true;
      nextTrack(false);
    }
  }
  function peekNextFile() {
    if (!playlist || playlist.length < 2) return null;
    ensureQueue(currentFile);
    if (state.queueIndex + 1 < state.queue.length) return state.queue[state.queueIndex + 1];
    return null;
  }
  function preloadNextMetadata() {
    if (!playlist || playlist.length < 2 || active < 0) return;
    var next = peekNextFile();
    if (!next) return;
    var standby = players[active === 0 ? 1 : 0];
    if (!standby || standby.el.getAttribute('src') === next) return;
    try {
      standby.el.preload = 'metadata';
      standby.el.src = next;
      standby.el.load();
    } catch (e) {}
  }
  function startPlaylist() {
    if (startingPlaylist) return;
    if (state.mode === 'playlist' && active >= 0) { showPlayer(); return; }
    var resume = state.mode === 'playlist';
    var savedFile = resume ? state.file : null;
    var savedPos = resume ? state.position : 0;
    state.mode = 'playlist';
    saveState();
    startingPlaylist = true;
    loadPlaylist().then(function (list) {
      startingPlaylist = false;
      if (!list || !list.length) {
        stopIntro(FADE);
        currentFile = null;
        currentTitle = '';
        state.file = null;
        state.position = 0;
        saveState();
        renderPlayer();
        return;
      }
      if (!resume) {
        state.queue = [];
        state.queueIndex = 0;
        state.history = [];
      }
      var track = savedFile ? findTrack(savedFile) : null;
      if (track) {
        ensureQueue(track.file);
      } else {
        ensureQueue(null);
        track = findTrack(state.queue[state.queueIndex]) || list[0];
      }
      stopIntro(FADE);
      startCrossfade(track.file, savedPos);
      showPlayer();
    });
  }
  function stopPlaylist(fade) {
    var dur = typeof fade === 'number' ? fade : FADE;
    if (active < 0) return;
    var player = players[active];
    var token = ++fadeToken;
    var from = player.fade;
    var start = performance.now();
    function step(now) {
      if (token !== fadeToken) return;
      var t = clamp((now - start) / (dur * 1000), 0, 1);
      player.fade = from * (1 - t);
      applyElementVolume(player);
      if (t < 1) window.requestAnimationFrame(step);
      else {
        try { player.el.pause(); } catch (e) {}
        active = -1;
        saveState();
        renderPlayer();
      }
    }
    window.requestAnimationFrame(step);
  }

  /* ── Estado / volumen / mute ────────────────────────────────────── */
  function setVolume(value) {
    state.volume = clamp(Number(value) || 0, 0, 1);
    applyVolumes();
    saveState();
    renderPlayer();
  }
  function setMuted(value) {
    state.muted = !!value;
    writeMuted(state.muted);
    applyVolumes();
    saveState();
    renderPlayer();
    if (!state.muted) unlock();
  }
  function toggleMute() {
    setMuted(!state.muted);
  }
  function isMuted() { return state.muted; }
  function getState() {
    return {
      volume: state.volume, muted: state.muted, file: currentFile,
      title: currentTitle, position: state.position, mode: state.mode,
      history: state.history.slice(), queue: state.queue.slice()
    };
  }
  function canPrev() { return state.history.length > 0; }
  function canNext() { return !!(playlist && playlist.length > 1); }

  /* ── Reproductor compacto ───────────────────────────────────────── */
  function ensurePlayer() {
    if (playerRoot) return playerRoot;
    var root = document.createElement('div');
    root.className = 'audio-player';
    root.setAttribute('role', 'group');
    root.innerHTML =
      '<button class="audio-player__btn audio-player__mute" type="button" data-sfx="secondary" aria-pressed="false">' +
        '<span class="audio-player__mark" aria-hidden="true"></span>' +
      '</button>' +
      '<span class="audio-player__title"></span>' +
      '<button class="audio-player__btn audio-player__prev" type="button" data-sfx="secondary">‹</button>' +
      '<button class="audio-player__btn audio-player__next" type="button" data-sfx="secondary">›</button>' +
      '<label class="audio-player__vol"><span class="audio-player__volmark" aria-hidden="true">VOL</span>' +
        '<input class="audio-player__range" type="range" min="0" max="100" step="1" value="50" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">' +
      '</label>';
    document.body.appendChild(root);
    playerRoot = root;
    var mute = root.querySelector('.audio-player__mute');
    var prev = root.querySelector('.audio-player__prev');
    var next = root.querySelector('.audio-player__next');
    var range = root.querySelector('.audio-player__range');
    if (mute) mute.addEventListener('click', function () {
      // Evita que un clic de navegación recién llegado al océano active el mute.
      if (performance.now() - playerMountedAt < 700) return;
      toggleMute();
    });
    if (prev) prev.addEventListener('click', function () { prevTrack(); });
    if (next) next.addEventListener('click', function () { nextTrack(true); });
    if (range) {
      range.addEventListener('pointerdown', function () { playSfx('secondary'); });
      range.addEventListener('input', function () { setVolume(Number(range.value) / 100); });
    }
    playerBound = true;
    renderPlayer();
    return root;
  }
  function renderPlayer() {
    if (!playerRoot) return;
    var titleEl = playerRoot.querySelector('.audio-player__title');
    var mute = playerRoot.querySelector('.audio-player__mute');
    var prev = playerRoot.querySelector('.audio-player__prev');
    var next = playerRoot.querySelector('.audio-player__next');
    var range = playerRoot.querySelector('.audio-player__range');
    var label = currentTitle || (state.file ? titleFromFile(state.file) : (playlistLoading ? ui('audioLoading', 'Cargando…') : ui('audioNoTrack', 'Sin canción')));
    if (titleEl) {
      titleEl.textContent = label;
      titleEl.setAttribute('title', label);
    }
    if (mute) {
      mute.classList.toggle('is-muted', state.muted);
      mute.setAttribute('aria-pressed', state.muted ? 'true' : 'false');
      mute.setAttribute('aria-label', state.muted ? ui('audioUnmute', 'Activar el audio') : ui('audioMute', 'Silenciar todo el audio'));
      mute.setAttribute('title', state.muted ? ui('audioUnmute', 'Activar el audio') : ui('audioMute', 'Silenciar todo el audio'));
    }
    if (prev) {
      prev.disabled = !canPrev();
      prev.setAttribute('aria-label', ui('audioPrev', 'Canción anterior'));
      prev.setAttribute('title', ui('audioPrev', 'Canción anterior'));
    }
    if (next) {
      next.disabled = !canNext();
      next.setAttribute('aria-label', ui('audioNext', 'Canción siguiente'));
      next.setAttribute('title', ui('audioNext', 'Canción siguiente'));
    }
    if (range) {
      var pct = Math.round(state.volume * 100);
      range.value = String(pct);
      range.setAttribute('aria-valuenow', String(pct));
      range.setAttribute('aria-label', ui('audioVolume', 'Volumen de la música'));
      range.setAttribute('title', ui('audioVolume', 'Volumen de la música'));
    }
    playerRoot.setAttribute('aria-label', ui('audioPlayer', 'Reproductor de música'));
  }
  function mountPlayer(variant) {
    playerMountedAt = performance.now();
    playerVariant = variant || playerVariant || 'index';
    ensurePlayer();
    playerRoot.className = 'audio-player audio-player--' + playerVariant;
    playerRoot.hidden = false;
    setLanguage(lang);
    renderPlayer();
    return playerRoot;
  }
  function showPlayer() { if (playerRoot) playerRoot.hidden = false; }
  function hidePlayer() { if (playerRoot) playerRoot.hidden = true; }
  function setLanguage(value) {
    lang = normalizeLang(value);
    renderPlayer();
  }

  /* ── Delegación global de SFX ───────────────────────────────────── */
  function closestMatch(target, selector) {
    if (!target || !target.closest) return null;
    return target.closest(selector);
  }
  document.addEventListener('click', function (event) {
    var el = closestMatch(event.target, '[data-sfx]');
    if (el) { playSfx(el.getAttribute('data-sfx')); return; }
    var secondary = closestMatch(event.target,
      '.nier-panel__tab, .nier-panel__close, [data-panel-close], [data-panel-tab], ' +
      '[data-panel-prev], [data-panel-next], [data-panel-dot], [data-panel-gallery], ' +
      '.nier-panel__btn, .modal__close, .about__close, .reel-list button, ' +
      '.ocean-list__close, .lang-confirm__btn'
    );
    if (secondary) playSfx('secondary');
  }, true);

  // Preselección: al entrar con el ratón en cualquier control suena BotónComún.
  document.addEventListener('pointerover', function (event) {
    if (event.pointerType === 'touch' || !userActivated) return;
    var el = closestMatch(event.target, 'button, a[href], [role="option"]');
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    if (el.contains(event.relatedTarget)) return;
    var now = performance.now();
    if (now - lastHoverSoundAt < 80) return;
    lastHoverSoundAt = now;
    playSfx('main', true);
  }, true);

  /* ── Persistencia / visibilidad ─────────────────────────────────── */
  window.setInterval(saveState, 1000);
  window.addEventListener('pagehide', saveState);
  window.addEventListener('beforeunload', saveState);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) saveState();
    else if (state.mode === 'playlist' && active >= 0) retryPlaylistPlay();
  });

  /* ── API pública ────────────────────────────────────────────────── */
  window.GDAudio = {
    unlock: unlock,
    playSfx: playSfx,
    play: playSfx,
    playIntro: playIntro,
    stopIntro: stopIntro,
    startPlaylist: startPlaylist,
    stopPlaylist: stopPlaylist,
    next: function () { nextTrack(true); },
    prev: prevTrack,
    canPrev: canPrev,
    canNext: canNext,
    setVolume: setVolume,
    getVolume: function () { return state.volume; },
    setMuted: setMuted,
    toggleMute: toggleMute,
    isMuted: isMuted,
    getState: getState,
    saveState: saveState,
    mountPlayer: mountPlayer,
    showPlayer: showPlayer,
    hidePlayer: hidePlayer,
    setLanguage: setLanguage,
    setOceanAmbience: setOceanAmbience,
    setOceanSwim: setOceanSwim
  };

  applyVolumes();
  setLanguage(I18N ? I18N.getLang() : 'es');
})();
