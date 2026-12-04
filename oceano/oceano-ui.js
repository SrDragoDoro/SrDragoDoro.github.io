/* =============================================================================
 * oceano-ui.js — UI del océano con estética NieR: Automata
 * · Un único marcador por proyecto: compacto de lejos, panel 16:9 de cerca.
 * · Brújula, radar y marcador comparten getProjectTargetInfo().
 * · Clic izquierdo (también con pointer lock), F o Enter para abrir la ficha.
 * · Rueda del ratón y 1-6 / Numpad para viajar entre proyectos.
 * · Idioma persistente ES / EN / JA, incluido el menú del motor.
 * ========================================================================== */
(function () {
  'use strict';

  var ORDER = ['bookworm', 'rescatadoros', 'doros', 'oopsmeinfecto', 'cursorrotator'];
  var ICONS = { bookworm: '▣', rescatadoros: '◈', doros: '▲', oopsmeinfecto: '◇', cursorrotator: '◉' };

  var I18N = window.I18N;
  var lang = normalizeLang(I18N ? I18N.getLang() : 'es');
  function normalizeLang(value) { return value === 'en' || value === 'ja' ? value : 'es'; }
  function tO(key, fallback) { return I18N ? I18N.ocean(lang, key, fallback) : fallback; }
  function tUI(key, fallback) { return I18N ? I18N.ui(lang, key, fallback) : fallback; }
  function pField(p, key, fallback) { return I18N ? I18N.field(lang, 'projects', p.id, key, fallback) : fallback; }
  function fmt(tpl, vars) {
    return String(tpl || '').replace(/\{(\w+)\}/g, function (_, k) { return vars[k] != null ? vars[k] : ''; });
  }
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function initials(name) { return String(name || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase(); }
  function hasClass(c) { return document.body.classList.contains(c); }
  function hypot(a, b, c) { return Math.sqrt(a * a + (b || 0) * (b || 0) + (c || 0) * (c || 0)); }
  function clamp(n, a, b) { return n < a ? a : n > b ? b : n; }

  /* Paleta leída de css/nier.css. */
  var PAL = (function () {
    var cs = window.getComputedStyle(document.documentElement);
    var read = function (name) { return cs.getPropertyValue(name).trim(); };
    return {
      bg: read('--nier-bg'), bgDark: read('--nier-bg-dark'),
      ink: read('--nier-ink'), inkDeep: read('--nier-ink-deep'),
      line: read('--nier-line'), light: read('--nier-light'), accent: read('--nier-accent')
    };
  })();
  function rgbOf(hex) {
    var v = String(hex || '').replace('#', '');
    if (v.length === 3) v = v.charAt(0) + v.charAt(0) + v.charAt(1) + v.charAt(1) + v.charAt(2) + v.charAt(2);
    return [parseInt(v.slice(0, 2), 16) || 0, parseInt(v.slice(2, 4), 16) || 0, parseInt(v.slice(4, 6), 16) || 0];
  }
  function rgba(hex, alpha) {
    var c = rgbOf(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.max(0, Math.min(1, alpha)) + ')';
  }

  var NEAR_ENTER_R = 25;   // dentro de este radio el marcador puede entrar en estado CERCA
  var NEAR_EXIT_R = 30;    // histéresis: sale de CERCA solo por encima de este radio
  var WHEEL_STEP = 48;     // deltaY acumulado necesario para un salto de proyecto
  var WHEEL_IDLE = 260;    // ms sin rueda antes de reiniciar la acumulación
  var TRAVEL_MS = 1000;    // duración del viaje de cámara
  var TAU = Math.PI * 2;
  var UP = [1.9, 2.5, 1.5, 2.2, 1.7, 2.3];

  var canvas = document.getElementById('c');
  var panelsEl = document.getElementById('ocean-panels');
  var compassEl = document.getElementById('ocean-compass');
  var compassTicksEl = document.getElementById('ocean-compass-ticks');
  var compassProjectsEl = document.getElementById('ocean-compass-projects');
  var cross = document.getElementById('ocean-crosshair');
  var hint = document.getElementById('ocean-hint');
  var intro = document.getElementById('ocean-intro');
  var btnEnter = document.getElementById('ocean-enter');
  var projBtn = document.getElementById('ocean-projects-btn');

  var miniWrap = document.getElementById('ocean-minimap-wrap');
  var miniCanvas = document.getElementById('ocean-minimap');
  var miniCtx = miniCanvas ? miniCanvas.getContext('2d') : null;
  var MINI = 156, MINI_RANGE = 220, miniSize = MINI;
  var miniReady = false;

  var cardBack = document.getElementById('ocean-card-backdrop');
  var cardMedia = document.getElementById('ocean-card-media');
  var cardKicker = document.getElementById('ocean-card-kicker');
  var cardTitle = document.getElementById('ocean-card-title');
  var cardCode = document.getElementById('ocean-card-code');
  var cardRows = document.getElementById('ocean-card-rows');
  var cardStatus = document.getElementById('ocean-card-status');
  var cardSummary = document.getElementById('ocean-card-summary');
  var cardDesc = document.getElementById('ocean-card-desc');
  var cardTechLabel = document.getElementById('ocean-card-tech-label');
  var cardTags = document.getElementById('ocean-card-tags');
  var cardActions = document.getElementById('ocean-card-actions');
  var cardClose = document.getElementById('ocean-card-close');
  var cardSelect = document.getElementById('ocean-card-select');
  var cardBackLabel = document.getElementById('ocean-card-back');
  var cardConfirm = document.getElementById('ocean-card-confirm');

  var listBack = document.getElementById('ocean-list-backdrop');
  var listGrid = document.getElementById('ocean-list-grid');
  var listClose = document.getElementById('ocean-list-close');
  var listTitle = document.getElementById('ocean-list-title');
  var listFooter = listBack ? listBack.querySelector('.ocean-list__footer') : null;

  var introDesc = document.getElementById('ocean-intro-desc');
  var introTips = document.getElementById('ocean-intro-tips');
  var backLink = document.getElementById('ocean-back');
  var mapLabel = document.getElementById('ocean-map-label');

  var markers = [];
  var compassTicks = [];
  var compassProjects = [];
  var targetAnchors = null;
  var targetIndex = -1;
  var nearTarget = -1;
  var cardOpen = false;
  var listOpen = false;
  var flashMsg = '';
  var flashUntil = 0;
  var lastProject = null;
  var lastProjectIndex = -1;
  var selectedIndex = -1;
  var markerNear = [];
  var markerVideoIndex = -1;
  var travelUntil = 0;
  var wheelAccum = 0;
  var lastWheelAt = 0;

  function projects() { return (window.GD_DATA && window.GD_DATA.projects) || []; }
  function byId(id) {
    var arr = projects();
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }
  function nameOf(i) { var p = byId(ORDER[i]); return p ? p.name : ORDER[i]; }
  function introOpen() { return intro && !intro.classList.contains('is-hidden'); }
  function pointerLocked() { return document.pointerLockElement === canvas; }
  function flash(msg) { flashMsg = msg; flashUntil = performance.now() + 1800; }
  function projectIndex(project) {
    if (typeof project === 'number') return project;
    if (typeof project === 'string') return ORDER.indexOf(project);
    if (project && project.id) return ORDER.indexOf(project.id);
    return -1;
  }

  /* ── Idioma ──────────────────────────────────────────────────────── */
  function applyOceanLang() {
    document.documentElement.lang = lang;
    document.title = tO('pauseTitle', 'ABYSSAL GARDEN');
    if (window.GDAudio) window.GDAudio.setLanguage(lang);
    if (introDesc) introDesc.textContent = tO('introDesc', introDesc.textContent);
    if (btnEnter) btnEnter.textContent = tO('enter', btnEnter.textContent);
    if (introTips) introTips.innerHTML = tO('tips', introTips.innerHTML);
    if (backLink) backLink.textContent = tO('back', backLink.textContent);
    if (projBtn) projBtn.textContent = tO('projectsBtn', projBtn.textContent);
    if (listTitle) listTitle.textContent = tO('listTitle', listTitle.textContent);
    if (mapLabel) mapLabel.textContent = tO('map', mapLabel.textContent);

    Array.prototype.forEach.call(document.querySelectorAll('.ocean-lang button'), function (b) {
      var on = b.getAttribute('data-lang') === lang;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });

    applyPauseMenuLang();
    buildCompass();
    if (cardOpen && lastProject) buildCard(lastProject, lastProjectIndex);
    if (listOpen) openList();
  }
  function applyPauseMenuLang() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-pause-i18n]'), function (el) {
      el.textContent = tO(el.getAttribute('data-pause-i18n'), el.textContent);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-pause-aria]'), function (el) {
      el.setAttribute('aria-label', tO(el.getAttribute('data-pause-aria'), el.getAttribute('aria-label') || ''));
    });
  }
  function initOceanLang() {
    Array.prototype.forEach.call(document.querySelectorAll('.ocean-lang button'), function (b) {
      b.addEventListener('click', function () {
        var next = normalizeLang(b.getAttribute('data-lang'));
        if (next === lang) return;
        lang = next;
        if (I18N) I18N.setLang(lang);
        try {
          var url = new URL(window.location.href);
          url.searchParams.set('lang', lang);
          window.history.replaceState(null, '', url);
        } catch (e) {}
        applyOceanLang();
      });
    });
  }

  /* ── Marcador único de proyecto ──────────────────────────────────── */
  function mediaForPanel(p) {
    var m = p && p.media;
    var poster = m && (m.poster || (m.type === 'image' ? m.src : ''));
    var image = poster
      ? '<img class="ocean-panel__poster" src="' + esc(poster) + '" alt="" loading="lazy" decoding="async">'
      : '<div class="ocean-panel__ph"><b>' + esc(initials(p ? p.name : '')) + '</b><span>preview</span></div>';
    if (m && m.type === 'video' && m.src) {
      return image + '<video class="ocean-panel__video" muted loop playsinline preload="none" poster="' +
        esc(m.poster || '') + '" data-src="' + esc(m.src) + '"></video>';
    }
    return image;
  }

  ORDER.forEach(function (id, i) {
    var p = byId(id);
    var marker = document.createElement('div');
    marker.className = 'ocean-marker';
    marker.setAttribute('data-index', String(i));
    marker.innerHTML =
      '<div class="ocean-marker__compact" aria-hidden="true">' +
        '<span class="ocean-marker__arrow">›</span>' +
        '<span class="ocean-marker__num">' + pad(i + 1) + '</span>' +
        '<span class="ocean-marker__dist">-- m</span>' +
      '</div>' +
      '<div class="ocean-marker__panel">' +
        '<div class="ocean-panel__media">' + mediaForPanel(p) + '</div>' +
        '<div class="ocean-panel__cap"><span>' + esc(p ? p.name : id) + '</span><i>' + pad(i + 1) + '</i></div>' +
      '</div>';
    marker.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (markerNear[i]) openProject(i, false);
    });
    panelsEl.appendChild(marker);
    markers.push({ el: marker, index: i, anchor: null });
    markerNear.push(false);
  });

  function ensureAnchors() {
    var O = window.__ocean;
    if (!O || !O.POSES || !O.F) return false;
    if (targetAnchors) return true;
    var P = O.POSES;
    targetAnchors = [];
    for (var i = 0; i < ORDER.length; i++) {
      var p = P[i];
      if (!p) { targetAnchors.push(null); continue; }
      var dx = p[3] - p[0], dy = p[4] - p[1], dz = p[5] - p[2];
      var L = hypot(dx, dy, dz) || 1;
      var dist = 11 + (i % 3) * 1.5;
      // ancla real del proyecto: el mismo punto que usa el haz del mundo, elevado para el preview
      targetAnchors.push({
        x: p[0] + dx / L * dist,
        y: p[1] + dy / L * dist + 1.0 + UP[i],
        z: p[2] + dz / L * dist
      });
    }
    for (var k = 0; k < markers.length; k++) markers[k].anchor = targetAnchors[k];
    return true;
  }

  function projectRaw(a, O) {
    var F = O.F;
    var cx = F[O.CX], cy = F[O.CY], cz = F[O.CZ];
    var rx = F[O.RX], rz = F[O.RZ];
    var ux = F[O.UX], uy = F[O.UY], uz = F[O.UZ];
    var fx = F[O.FX], fy = F[O.FY], fz = F[O.FZ];
    var X = a.x - cx, Y = a.y - cy, Z = a.z - cz;
    var w = fx * X + fy * Y + fz * Z;
    var cw = canvas.clientWidth || window.innerWidth;
    var ch = canvas.clientHeight || window.innerHeight;
    var asp = cw / ch;
    var TANH = O.TANH || 0.6;
    var sx = 1 / (TANH * asp), sy = 1 / TANH;
    var safeW = Math.abs(w) < 1e-4 ? 1e-4 : w;
    var ndcx = sx * (rx * X + rz * Z) / safeW;
    var ndcy = sy * (ux * X + uy * Y + uz * Z) / safeW;
    return {
      x: (ndcx * 0.5 + 0.5) * cw,
      y: (0.5 - ndcy * 0.5) * ch,
      w: w,
      ndcx: ndcx,
      ndcy: ndcy,
      cw: cw,
      ch: ch,
      dist: hypot(X, Y, Z)
    };
  }

  function bearingOf(a, O) {
    if (!a) return null;
    var F = O.F;
    var X = a.x - F[O.CX], Y = a.y - F[O.CY], Z = a.z - F[O.CZ];
    // Rumbo horizontal: la brújula y el radar no deben inclinarse con el pitch.
    // right = (cos yaw, sin yaw), forward = (sin yaw, -cos yaw).
    var yaw = F[O.YAW];
    var right = Math.cos(yaw) * X + Math.sin(yaw) * Z;
    var forward = Math.sin(yaw) * X - Math.cos(yaw) * Z;
    return { angle: Math.atan2(right, forward), right: right, forward: forward, dist: hypot(X, Y, Z) };
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= TAU;
    while (a < -Math.PI) a += TAU;
    return a;
  }

  /**
   * Única fuente de verdad para un proyecto.
   * Devuelve el ancla mundial, distancia, bearing relativo al frente de la cámara,
   * proyección a pantalla y si está delante / dentro de la vista.
   */
  function getProjectTargetInfo(project, camera) {
    var i = projectIndex(project);
    var O = camera || window.__ocean;
    if (i < 0 || !O || !O.F || !targetAnchors || !targetAnchors[i]) return null;
    var a = targetAnchors[i];
    var r = projectRaw(a, O);
    var b = bearingOf(a, O);
    var cw = r.cw, ch = r.ch;
    return {
      index: i,
      project: byId(ORDER[i]),
      world: { x: a.x, y: a.y, z: a.z },
      distance: r.dist,
      horizontalDistance: hypot(a.x - O.F[O.CX], a.z - O.F[O.CZ]),
      bearing: normalizeAngle(b.angle),
      right: b.right,
      forward: b.forward,
      depth: r.w,
      screen: { x: r.x, y: r.y },
      ndcx: r.ndcx,
      ndcy: r.ndcy,
      inFront: r.w > 0.6,
      onScreen: r.w > 0.6 && Math.abs(r.ndcx) <= 0.92 && Math.abs(r.ndcy) <= 0.9,
      cw: cw,
      ch: ch
    };
  }

  function buildCompass() {
    if (!compassTicksEl || !compassProjectsEl) return;
    compassTicksEl.innerHTML = '';
    compassProjectsEl.innerHTML = '';
    compassTicks = [];
    compassProjects = [];
    // 0 = norte (-Z), 90 = este (+X). Los puntos cardinales salen del idioma activo.
    var cardinal = { 0: tO('north', 'N'), 90: tO('east', 'E'), 180: tO('south', 'S'), 270: tO('west', 'W') };
    for (var deg = 0; deg < 360; deg += 15) {
      var tick = document.createElement('span');
      tick.className = 'ocean-compass__tick' + (cardinal[deg] ? ' is-cardinal' : '') + (deg % 45 === 0 ? ' is-mid' : '');
      tick.textContent = cardinal[deg] || '';
      compassTicksEl.appendChild(tick);
      compassTicks.push({ el: tick, angle: deg * Math.PI / 180 });
    }
    ORDER.forEach(function (id, i) {
      var mark = document.createElement('span');
      mark.className = 'ocean-compass__project';
      mark.innerHTML = '<i></i>';
      compassProjectsEl.appendChild(mark);
      compassProjects.push({ el: mark, index: i });
    });
  }

  function updateCompass(O) {
    if (!compassEl || !compassTicks.length) return;
    compassEl.style.display = 'block';
    var w = compassEl.clientWidth;
    if (!w) return;
    var center = w / 2, half = w / 2 - 18;
    var yaw = O.F[O.YAW];
    compassTicks.forEach(function (tick) {
      var rel = normalizeAngle(tick.angle - yaw);
      if (Math.abs(rel) > Math.PI / 2 + 0.02) { tick.el.style.display = 'none'; return; }
      tick.el.style.display = 'block';
      tick.el.style.left = (center + rel / (Math.PI / 2) * half).toFixed(1) + 'px';
      tick.el.classList.toggle('is-center', Math.abs(rel) < 0.02);
    });

    var entries = [];
    ORDER.forEach(function (id, i) {
      var info = getProjectTargetInfo(i, O);
      if (info) entries.push(info);
    });
    entries.sort(function (a, b) { return a.distance - b.distance; });
    entries.forEach(function (info, rank) {
      var mark = compassProjects[info.index];
      if (!mark) return;
      var rel = info.bearing;
      var clamped = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, rel));
      mark.el.style.display = 'block';
      mark.el.style.left = (center + clamped / (Math.PI / 2) * half).toFixed(1) + 'px';
      mark.el.classList.add('is-on');
      mark.el.classList.toggle('is-primary', rank < 3);
      mark.el.classList.toggle('is-edge', Math.abs(rel) > Math.PI / 2);
      mark.el.classList.toggle('is-selected', info.index === selectedIndex);
    });
  }

  function nearestIndex(O) {
    var best = -1, bestD = Infinity;
    for (var i = 0; i < ORDER.length; i++) {
      var info = getProjectTargetInfo(i, O);
      if (info && info.distance < bestD) { bestD = info.distance; best = i; }
    }
    return best;
  }

  function releaseMarkerVideo(index) {
    var marker = markers[index];
    if (!marker) return;
    var video = marker.el.querySelector('.ocean-panel__video');
    if (!video) return;
    try { video.pause(); } catch (e) {}
    try { video.removeAttribute('src'); video.load(); } catch (e) {}
    marker.el.classList.remove('is-video-active');
  }
  function setMarkerVideo(index) {
    if (index !== markerVideoIndex && markerVideoIndex >= 0) releaseMarkerVideo(markerVideoIndex);
    var marker = index >= 0 ? markers[index] : null;
    var video = marker ? marker.el.querySelector('.ocean-panel__video') : null;
    if (!video) {
      if (markerVideoIndex >= 0) releaseMarkerVideo(markerVideoIndex);
      markerVideoIndex = -1;
      return;
    }
    markerVideoIndex = index;
    marker.el.classList.add('is-video-active');
    if (!video.getAttribute('src')) {
      var src = video.getAttribute('data-src');
      if (src) {
        video.src = src;
        try { video.load(); } catch (e) {}
      }
    }
    if (video.paused) {
      var promise = video.play();
      if (promise && promise.catch) promise.catch(function () {});
    }
  }

  function hideAll() {
    setMarkerVideo(-1);
    panelsEl.style.display = 'none';
    if (compassEl) compassEl.style.display = 'none';
    cross.style.display = 'none';
    if (miniWrap) miniWrap.style.display = 'none';
    hint.classList.remove('is-on');
    hint.textContent = '';
    targetIndex = -1;
    nearTarget = -1;
    for (var k = 0; k < markers.length; k++) {
      markers[k].el.classList.remove('is-near', 'is-far', 'is-primary', 'is-dim', 'is-selected');
    }
  }

  function edgePlacement(info, fw, fh, rank, total) {
    var margin = 52;
    if (!info.inFront) {
      var side = info.right >= 0 ? 1 : -1;
      var span = Math.max(1, total - 1);
      var y = fh * 0.5 + (rank - span / 2) * 44;
      return {
        x: side > 0 ? fw - margin : margin,
        y: clamp(y, margin + 24, fh - margin - 24),
        angle: side > 0 ? 0 : Math.PI
      };
    }
    var dx = info.ndcx, dy = -info.ndcy;
    if (Math.abs(dx) + Math.abs(dy) < 0.001) { dx = 0; dy = -1; }
    var angle = Math.atan2(dy, dx);
    var maxX = fw * 0.5 - margin;
    var maxY = fh * 0.5 - margin;
    var scale = Math.min(maxX / Math.max(Math.abs(dx), 1e-4), maxY / Math.max(Math.abs(dy), 1e-4));
    return { x: fw * 0.5 + dx * scale, y: fh * 0.5 + dy * scale, angle: angle };
  }

  function updateMarkers(O, fw, fh) {
    if (!panelsEl) return;
    panelsEl.style.display = 'block';

    var infos = [];
    for (var i = 0; i < ORDER.length; i++) {
      var info = getProjectTargetInfo(i, O);
      if (!info) continue;
      var wasNear = markerNear[i];
      var inView = info.inFront &&
        Math.abs(info.ndcx) <= (wasNear ? 1.02 : 0.92) &&
        Math.abs(info.ndcy) <= (wasNear ? 1.00 : 0.88);
      var within = info.distance <= (wasNear ? NEAR_EXIT_R : NEAR_ENTER_R);
      markerNear[i] = !!(inView && within);
      info.near = markerNear[i];
      infos.push(info);
    }

    infos.sort(function (a, b) { return a.distance - b.distance; });
    var total = infos.length;
    var activeVideo = -1;
    for (var vi = 0; vi < infos.length; vi++) {
      var vm = markers[infos[vi].index];
      if (infos[vi].near && vm && vm.el.querySelector('.ocean-panel__video')) {
        activeVideo = infos[vi].index;
        break;
      }
    }
    setMarkerVideo(activeVideo);

    infos.forEach(function (info, rank) {
      var marker = markers[info.index];
      if (!marker) return;
      var el = marker.el;
      var near = info.near;
      var primary = rank < 3;
      el.classList.toggle('is-near', near);
      el.classList.toggle('is-far', !near);
      el.classList.toggle('is-primary', primary);
      el.classList.toggle('is-dim', !primary);
      el.classList.toggle('is-selected', info.index === selectedIndex);

      var distEl = el.querySelector('.ocean-marker__dist');
      if (distEl) distEl.textContent = Math.round(info.distance) + ' m';
      var arrow = el.querySelector('.ocean-marker__arrow');

      if (near) {
        var TANH = O.TANH || 0.6;
        var wpx = Math.max(150, Math.min(300, 3.6 * (fh * 0.5) / (TANH * Math.max(0.5, info.depth))));
        el.style.setProperty('--marker-w', wpx.toFixed(1) + 'px');
        el.style.left = info.screen.x.toFixed(1) + 'px';
        el.style.top = info.screen.y.toFixed(1) + 'px';
        if (arrow) arrow.style.display = 'none';
        return;
      }

      if (info.onScreen) {
        el.style.left = info.screen.x.toFixed(1) + 'px';
        el.style.top = (info.screen.y - 20).toFixed(1) + 'px';
        if (arrow) arrow.style.display = 'none';
      } else {
        var edge = edgePlacement(info, fw, fh, rank, total);
        el.style.left = edge.x.toFixed(1) + 'px';
        el.style.top = edge.y.toFixed(1) + 'px';
        if (arrow) {
          arrow.style.display = 'inline-block';
          arrow.style.transform = 'rotate(' + edge.angle.toFixed(3) + 'rad)';
        }
      }
    });
  }

  /* ── Bucle de UI ─────────────────────────────────────────────────── */
  function tick() {
    requestAnimationFrame(tick);

    var canBrowse = !introOpen() && !cardOpen && !listOpen && !hasClass('p') && (hasClass('g') || hasClass('m'));
    projBtn.style.display = canBrowse ? 'inline-flex' : 'none';

    var inScene = !introOpen() && !cardOpen && !listOpen && hasClass('g');
    if (!inScene || !ensureAnchors()) { hideAll(); return; }

    var O = window.__ocean;
    var fw = canvas.clientWidth || window.innerWidth;
    var fh = canvas.clientHeight || window.innerHeight;
    cross.style.display = 'block';
    if (miniWrap) miniWrap.style.display = 'block';

    updateMarkers(O, fw, fh);
    if (compassEl) compassEl.style.display = 'block';

    var best = -1, bestD = Infinity, bestInfo = null;
    var nearIdx = -1, nearD = Infinity;
    for (var i = 0; i < ORDER.length; i++) {
      var info = getProjectTargetInfo(i, O);
      if (!info || !info.inFront) continue;
      var dmx = info.screen.x - fw / 2, dmy = info.screen.y - fh / 2;
      var d = Math.sqrt(dmx * dmx + dmy * dmy);
      if (markerNear[i] && d < Math.min(fw, fh) * 0.23 && d < bestD) {
        bestD = d; best = i; bestInfo = info;
      }
      if (markerNear[i] && d < nearD) { nearD = d; nearIdx = i; }
    }
    targetIndex = best;
    nearTarget = nearIdx;

    if (performance.now() < flashUntil) {
      hint.textContent = flashMsg;
      hint.classList.add('is-on');
    } else if (best >= 0 && bestInfo) {
      var tpl = tO('hintOpen', '{name} · {dist} m · left click / F / Enter');
      hint.textContent = fmt(tpl, { name: nameOf(best), dist: Math.round(bestInfo.distance), r: NEAR_ENTER_R });
      hint.classList.add('is-on');
    } else if (nearIdx >= 0) {
      hint.textContent = fmt(tO('hintNear', 'Project nearby: {name}'), { name: nameOf(nearIdx) });
      hint.classList.add('is-on');
    } else {
      hint.classList.remove('is-on');
    }

    updateCompass(O);
    drawMinimap(O);
  }

  /* ── Minimapa ────────────────────────────────────────────────────── */
  function ensureMiniSize() {
    if (!miniCanvas || !miniCtx) return false;
    var css = Math.round(miniCanvas.clientWidth);
    if (!css) return false;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var bw = Math.round(css * dpr);
    if (miniCanvas.width !== bw || miniCanvas.height !== bw || miniSize !== css) {
      miniCanvas.width = bw;
      miniCanvas.height = bw;
      miniSize = css;
    }
    miniCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    miniReady = true;
    return true;
  }
  function initMini() {
    if (!miniCanvas || !miniCtx) return;
    ensureMiniSize();
  }
  function drawMinimap(O) {
    if (!miniReady && !ensureMiniSize()) return;
    if (!miniReady || !miniCtx) return;
    ensureMiniSize();
    var ctx = miniCtx, s = miniSize, c = s / 2, pad = 12, scale = (c - pad) / MINI_RANGE;
    var F = O.F, px = F[O.CX], pz = F[O.CZ], yaw = F[O.YAW];
    ctx.clearRect(0, 0, s, s);

    ctx.beginPath(); ctx.arc(c, c, c - 2, 0, Math.PI * 2);
    ctx.fillStyle = rgba(PAL.inkDeep, 0.92); ctx.fill();
    ctx.strokeStyle = rgba(PAL.line, 0.6); ctx.lineWidth = 1; ctx.stroke();

    ctx.save();
    ctx.beginPath(); ctx.arc(c, c, c - 2, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = rgba(PAL.line, 0.28);
    [MINI_RANGE / 3, MINI_RANGE * 2 / 3, MINI_RANGE].forEach(function (rr) {
      ctx.beginPath(); ctx.arc(c, c, rr * scale, 0, Math.PI * 2); ctx.stroke();
    });

    for (var i = 0; i < ORDER.length; i++) {
      var info = getProjectTargetInfo(i, O);
      if (!info) continue;
      var d = Math.min(info.horizontalDistance, MINI_RANGE);
      var mx = c + Math.sin(info.bearing) * d * scale;
      var my = c - Math.cos(info.bearing) * d * scale;
      var near = info.distance <= NEAR_ENTER_R;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = near ? PAL.light : PAL.line;
      ctx.fillRect(-3.5, -3.5, 7, 7);
      ctx.strokeStyle = PAL.inkDeep;
      ctx.lineWidth = 1;
      ctx.strokeRect(-3.5, -3.5, 7, 7);
      ctx.restore();
      if (i === selectedIndex) {
        ctx.beginPath(); ctx.arc(mx, my, 10, 0, Math.PI * 2);
        ctx.strokeStyle = PAL.accent; ctx.lineWidth = 2; ctx.stroke();
      } else if (i === targetIndex) {
        ctx.beginPath(); ctx.arc(mx, my, 9, 0, Math.PI * 2);
        ctx.strokeStyle = PAL.light; ctx.lineWidth = 1.4; ctx.stroke();
      }
    }
    ctx.restore();

    ctx.save();
    ctx.translate(c, c);
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 7); ctx.lineTo(0, 3.5); ctx.lineTo(-6, 7); ctx.closePath();
    ctx.fillStyle = PAL.light; ctx.fill();
    ctx.strokeStyle = PAL.accent; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();

    var nr = c - 12;
    var north = normalizeAngle(-yaw);
    ctx.fillStyle = PAL.light;
    ctx.font = '600 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(tO('north', 'N'), c + Math.sin(north) * nr, c - Math.cos(north) * nr);
  }

  /* ── Ficha de proyecto estilo NieR ───────────────────────────────── */
  function buildCard(p, index) {
    lastProject = p;
    lastProjectIndex = index;
    cardBack.innerHTML = '';
    if (window.NierPanel) {
      window.NierPanel.mount(cardBack, p, { onClose: closeCard });
    }
    cardBack.classList.add('is-open');
  }

  function releasePointerForPanel() {
    if (!document.pointerLockElement) return;
    var token = (releasePointerForPanel.token || 0) + 1;
    releasePointerForPanel.token = token;
    window.__oceanSkipMenuOnUnlock = true;
    try {
      document.exitPointerLock();
    } catch (e) {
      window.__oceanSkipMenuOnUnlock = false;
    }
    window.setTimeout(function () {
      if (releasePointerForPanel.token === token) window.__oceanSkipMenuOnUnlock = false;
    }, 900);
  }

  function openProject(index, force) {
    var p = byId(ORDER[index]);
    if (!p) return;
    if (!force && window.GDAudio) window.GDAudio.playSfx('ocean');
    selectedIndex = index;
    if (!force) {
      var info = getProjectTargetInfo(index);
      var d = info ? info.distance : Infinity;
      if (d > NEAR_ENTER_R) {
        flash(fmt(tO('hintFar', 'Get closer to {name} to open ({dist} m)'), { name: p.name, dist: Math.round(d) }));
        return;
      }
    }
    releasePointerForPanel();
    buildCard(p, index);
    cardOpen = true;
    hideAll();
    projBtn.style.display = 'none';
  }
  function closeCard() {
    cardBack.classList.remove('is-open');
    cardOpen = false;
    if (window.NierPanel) window.NierPanel.destroy(cardBack);
    else cardBack.innerHTML = '';
  }

  /* ── Lista secundaria ───────────────────────────────────────────── */
  function openList() {
    releasePointerForPanel();
    listGrid.innerHTML = ORDER.map(function (id, i) {
      var p = byId(id);
      if (!p) return '';
      return '<button class="ocean-list__item" type="button" data-idx="' + i + '" data-sfx="secondary">' +
        '<span class="ico">' + (ICONS[id] || '◇') + '</span>' +
        '<span><span>' + esc(p.name) + '</span><small>' + esc(p.engine) + '</small></span></button>';
    }).join('');
    if (listTitle) listTitle.textContent = tO('listTitle', listTitle.textContent);
    if (listFooter) listFooter.innerHTML = '<span>' + esc(tUI('modalSelect', 'Select item.')) + '</span><span><kbd>Esc</kbd> ' + esc(tUI('modalBack', 'Back')) + '</span>';
    listBack.classList.add('is-open');
    listOpen = true;
    projBtn.style.display = 'none';
  }
  function closeList() { listBack.classList.remove('is-open'); listOpen = false; }

  listGrid.addEventListener('click', function (ev) {
    var btn = ev.target.closest ? ev.target.closest('[data-idx]') : null;
    if (!btn) return;
    closeList();
    var resume = document.getElementById('d');
    if (document.body.classList.contains('m') && resume) {
      try { resume.click(); } catch (e) {}
    }
    goToProject(Number(btn.getAttribute('data-idx')));
  });

  /* ── Viaje entre proyectos ───────────────────────────────────────── */
  function navigationAllowed() {
    return !introOpen() && !cardOpen && !listOpen && hasClass('g') && !hasClass('m');
  }
  function goToProject(index) {
    if (!ensureAnchors()) return;
    var O = window.__ocean;
    if (!O || !O.POSES) return;
    index = ((index % ORDER.length) + ORDER.length) % ORDER.length;
    var info = getProjectTargetInfo(index, O);
    var pose = O.POSES[index];
    if (!info || !pose) return;

    if (window.GDAudio) window.GDAudio.playSfx('ocean');
    var dx = info.world.x - pose[0], dy = info.world.y - pose[1], dz = info.world.z - pose[2];
    var yaw = Math.atan2(dx, -dz);
    var pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));
    selectedIndex = index;
    travelUntil = performance.now() + TRAVEL_MS + 80;
    wheelAccum = 0;
    if (O.travelTo) {
      O.travelTo({ x: pose[0], y: pose[1], z: pose[2], yaw: yaw, pitch: pitch }, TRAVEL_MS);
    }
    flash(fmt(tO('hintTravel', 'Heading to {name}…'), { name: nameOf(index) }));
  }
  function stepProject(dir) {
    if (performance.now() < travelUntil) return;
    var O = window.__ocean;
    var base = selectedIndex >= 0 ? selectedIndex : nearestIndex(O);
    if (base < 0) base = 0;
    goToProject(base + dir);
  }
  function keyToProject(code) {
    var m = /^(?:Digit|Numpad)([1-6])$/.exec(code);
    return m ? Number(m[1]) - 1 : -1;
  }

  /* ── Eventos ─────────────────────────────────────────────────────── */
  btnEnter.addEventListener('click', function () {
    intro.classList.add('is-hidden');
    var dive = document.getElementById('d');
    if (dive) { try { dive.click(); } catch (e) {} }
  });

  if (backLink) {
    backLink.addEventListener('click', function () {
      try { window.sessionStorage.setItem('sdg-return', '1'); } catch (e) {}
      if (window.GDAudio) {
        try {
          window.GDAudio.saveState();
          var url = new URL(backLink.href, window.location.href);
          url.searchParams.set('audio', JSON.stringify(window.GDAudio.getState()));
          backLink.href = url.toString();
        } catch (e) {}
      }
    });
  }

  projBtn.addEventListener('click', openList);
  listClose.addEventListener('click', closeList);
  cardBack.addEventListener('click', function (e) {
    if (e.target === cardBack && cardOpen) {
      if (window.GDAudio) window.GDAudio.playSfx('secondary');
      closeCard();
    }
  });
  listBack.addEventListener('click', function (e) {
    if (e.target === listBack && listOpen) {
      if (window.GDAudio) window.GDAudio.playSfx('secondary');
      closeList();
    }
  });

  document.addEventListener('mousedown', function (e) {
    if (e.button !== 0 || cardOpen || listOpen || introOpen()) return;
    var idx = targetIndex >= 0 ? targetIndex : nearTarget;
    if (pointerLocked() && idx >= 0) {
      e.preventDefault();
      openProject(idx, false);
    }
  });

  /* Evita que el clic de confirmación vuelva a capturar el puntero tras abrir la ficha. */
  document.addEventListener('click', function (e) {
    if ((cardOpen || listOpen) && e.target === canvas) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  window.addEventListener('wheel', function (e) {
    if (!navigationAllowed()) return;
    // En escena la rueda navega; nunca debe desplazar la página.
    e.preventDefault();
    if (performance.now() < travelUntil) { wheelAccum = 0; return; }
    var now = performance.now();
    if (now - lastWheelAt > WHEEL_IDLE) wheelAccum = 0;
    lastWheelAt = now;
    var delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 16;
    else if (e.deltaMode === 2) delta *= window.innerHeight;
    wheelAccum += delta;
    if (Math.abs(wheelAccum) < WHEEL_STEP) return;
    var dir = wheelAccum < 0 ? -1 : 1;
    wheelAccum = 0;
    stepProject(dir);
  }, { passive: false });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || (!cardOpen && !listOpen)) return;
    e.preventDefault();
    e.stopPropagation();
    if (window.GDAudio) window.GDAudio.playSfx('secondary');
    if (cardOpen) closeCard();
    else closeList();
  }, true);

  document.addEventListener('keydown', function (e) {
    if (e.code === 'KeyH' || e.key === 'h' || e.key === 'H') {
      if (introOpen() || cardOpen || hasClass('l')) return;
      e.preventDefault();
      if (window.GDAudio) window.GDAudio.playSfx('secondary');
      if (listOpen) closeList();
      else openList();
      return;
    }
    if (cardOpen || listOpen) return;
    if (introOpen()) {
      if (e.key === 'Enter' || e.code === 'Space') { e.preventDefault(); btnEnter.click(); }
      return;
    }
    if (navigationAllowed()) {
      var jump = keyToProject(e.code);
      if (jump >= 0 && jump < ORDER.length) {
        e.preventDefault();
        goToProject(jump);
        return;
      }
    }
    var idx = targetIndex >= 0 ? targetIndex : nearTarget;
    if ((e.code === 'KeyF' || e.key === 'Enter' || e.code === 'NumpadEnter') && idx >= 0) {
      e.preventDefault();
      openProject(idx, false);
    }
  });

  applyOceanLang();
  initOceanLang();
  initMini();
  if (window.GDAudio) {
    window.GDAudio.mountPlayer('ocean');
    window.GDAudio.showPlayer();
    window.GDAudio.setLanguage(lang);
    window.GDAudio.setOceanAmbience(true);
    window.GDAudio.startPlaylist();
  }
  requestAnimationFrame(tick);

  // API de sólo lectura para pruebas y depuración.
  window.__oceanUI = {
    getProjectTargetInfo: function (project) { return getProjectTargetInfo(project); },
    goToProject: goToProject,
    selected: function () { return selectedIndex; },
    markers: markers,
    refreshLanguage: applyOceanLang
  };
})();
