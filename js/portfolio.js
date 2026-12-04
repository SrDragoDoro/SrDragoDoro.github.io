/* =============================================================================
 * portfolio.js — experiencia en dos fases:
 *   1) Intro de constelaciones "BIENVENIDO"
 *   2) Playa nocturna fija con proyectos en órbita y estados por scroll
 * ========================================================================== */
(function () {
  'use strict';

  var DATA = window.GD_DATA || {};
  var I18N = window.I18N || null;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var app = $('#app');
  var sky = $('#sky');
  var skyCtx = sky ? sky.getContext('2d') : null;
  var intro = $('#intro');
  var introCanvas = $('#intro-canvas');
  var introCtx = introCanvas ? introCanvas.getContext('2d') : null;
  var ocean = $('#ocean');
  var oceanCanvas = $('#ocean-canvas');
  var oceanCtx = oceanCanvas ? oceanCanvas.getContext('2d') : null;
  var oceanTide = 0;
  var oceanTideTarget = 0;
  var oceanRipples = [];
  var oceanLastMove = { x: 0, y: 0 };
  var nav = $('#nav');
  var about = $('#about');
  var aboutScroll = $('#about-scroll');
  var projectModal = $('#project-modal');
  var reelModal = $('#reel-modal');
  var projectZoom = $('#project-zoom');
  var zoomBusy = false;
  var zoomTimer = 0;
  var moonSystem = $('#moon-system');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var initialLang = I18N ? I18N.getLang() : 'es';
  var lang = normalizeLang(initialLang);
  var phase = 'intro';
  var stateIndex = 0;
  var orbitTime = 0;
  var orbitSpeed = 1;
  var orbitPaused = false;
  var orbs = [];
  var orbCanvases = [];
  var reflectionImages = {};
  var mainStars = [];
  var mainLinks = [];
  var introStars = [];
  var introLinks = [];
  var mouse = { x: 0.5, y: 0.5, active: false };
  var wheelAccum = 0;
  var wheelDir = 0;
  var lastStep = 0;
  var touchStartY = null;
  var loopRaf = 0;
  var loopLast = 0;
  var toastTimer = 0;
  var reelIndex = 0;
  var selectedSkill = (DATA.skills && DATA.skills[1] && DATA.skills[1].id) || (DATA.skills && DATA.skills[0] && DATA.skills[0].id) || '';
  var STEP_COOLDOWN = 650;
  var STEP_THRESHOLD = 70;

  /* Paleta leída de css/nier.css: el canvas no contiene colores literales. */
  var PAL = (function () {
    var cs = window.getComputedStyle(document.documentElement);
    var read = function (name) { return cs.getPropertyValue(name).trim(); };
    return {
      bg: read('--nier-bg'),
      bgDark: read('--nier-bg-dark'),
      ink: read('--nier-ink'),
      inkDeep: read('--nier-ink-deep'),
      line: read('--nier-line'),
      light: read('--nier-light'),
      accent: read('--nier-accent')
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

  function normalizeLang(value) { return value === 'en' ? 'en' : 'es'; }
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmt(template, vars) {
    return String(template || '').replace(/\{(\w+)\}/g, function (_, key) {
      return vars[key] != null ? vars[key] : '';
    });
  }
  function t(key, fallback) { return I18N ? I18N.ui(lang, key, fallback) : fallback; }
  function tp(project, key, fallback) { return I18N ? I18N.field(lang, 'projects', project.id, key, fallback) : fallback; }
  function ts(skill, key, fallback) { return I18N ? I18N.field(lang, 'skills', skill.id, key, fallback) : fallback; }
  function profileText(key, fallback) { return I18N ? I18N.profile(lang, key, fallback) : fallback; }
  function contactText(key, fallback) { return I18N ? I18N.contact(lang, key, fallback) : fallback; }
  function statText(index, fallback) { return I18N ? I18N.stat(lang, index, fallback) : fallback; }
  function groupLabel(project) {
    return t(project.group === 'juegos' ? 'navGames' : 'navCreations', project.group === 'juegos' ? 'VIDEOJUEGOS' : 'CREACIONES');
  }
  function isOverPanelScroll(target) {
    return stateIndex === 3 && target && target.closest && target.closest('.about__scroll');
  }
  function closeMobileNav() {
    if (!nav) return;
    nav.classList.remove('is-open');
    var toggle = $('#nav-menu');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  }

  /* ── i18n estática ──────────────────────────────────────────────── */
  function applyStaticI18n() {
    $$('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'), el.textContent);
    });
    var close = $('#about-close');
    if (close) close.setAttribute('aria-label', t('playerClose', 'Cerrar'));
  }
  function updateLangButtons() {
    $$('.lang-switch button').forEach(function (button) {
      var active = button.getAttribute('data-lang') === lang;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  /* ── Identidad ──────────────────────────────────────────────────── */
  function renderIdentity() {
    var ocean = $('#ocean');
    if (ocean) ocean.setAttribute('aria-label', t('heroOcean', 'Entrar al océano'));
    var navOcean = $('.nav__ocean');
    if (navOcean) navOcean.setAttribute('aria-label', t('navOcean', 'EL OCÉANO'));
  }

  /* ── Estados ────────────────────────────────────────────────────── */
  function stateName(index) {
    return [t('navInicio', 'INICIO'), t('navGames', 'VIDEOJUEGOS'), t('navCreations', 'CREACIONES'), t('navAbout', 'SOBRE MÍ')][index] || '';
  }
  function updateNav() {
    $$('.nav__links [data-state]').forEach(function (button) {
      var active = Number(button.getAttribute('data-state')) === stateIndex;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  }
  function updateOrbitMode() {
    var mode = $('#orbit-mode');
    if (mode) mode.textContent = t('orbitLabel', 'ÓRBITA') + ' · ' + stateName(stateIndex);
  }
  function setState(index, options) {
    var next = clamp(Number(index) || 0, 0, 3);
    var previous = stateIndex;
    stateIndex = next;
    app.setAttribute('data-state', String(next));
    updateNav();
    updateOrbitMode();
    var open = next === 3;
    about.inert = !open;
    about.setAttribute('aria-hidden', open ? 'false' : 'true');
    var orbitsHost = $('#orbits');
    if (orbitsHost) orbitsHost.inert = open;
    if (open) {
      if (previous !== 3 && aboutScroll) aboutScroll.scrollTop = 0;
      if (!options || options.focus !== false) {
        window.setTimeout(function () {
          if (stateIndex !== 3) return;
          var close = $('#about-close');
          if (close && document.activeElement !== close) close.focus();
        }, 220);
      }
    } else if (document.activeElement && about.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  }

  /* ── Intro ↔ escena principal ───────────────────────────────────── */
  function setOrbVideos(play) {
    $$('.project-orb video').forEach(function (video) {
      if (play) video.play().catch(function () {});
      else { try { video.pause(); } catch (e) {} }
    });
  }
  function enterMain() {
    if (phase === 'main') return;
    phase = 'main';
    app.classList.remove('intro-phase');
    intro.classList.add('is-hidden');
    intro.setAttribute('aria-hidden', 'true');
    wheelAccum = 0;
    touchStartY = null;
    lastStep = performance.now();
    setState(0, { focus: false });
    closeMobileNav();
    setOrbVideos(true);
  }
  function showIntro() {
    if (phase === 'intro') return;
    phase = 'intro';
    setState(0, { focus: false });
    closeProject();
    closeReel();
    app.classList.add('intro-phase');
    intro.classList.remove('is-hidden');
    intro.setAttribute('aria-hidden', 'false');
    orbitPaused = false;
    wheelAccum = 0;
    touchStartY = null;
    lastStep = performance.now();
    setOrbVideos(false);
  }
  function stepState(dir) {
    if (phase === 'intro') {
      if (dir > 0) enterMain();
      return;
    }
    if (dir > 0) {
      if (stateIndex < 3) setState(stateIndex + 1);
    } else if (stateIndex > 0) {
      setState(stateIndex - 1);
    } else {
      showIntro();
    }
  }

  /* ── Proyectos en órbita ────────────────────────────────────────── */
  function orbMediaHtml(project) {
    var media = project.media;
    if (media && media.type === 'video' && media.src) {
      return '<span class="project-orb__media"><video muted loop playsinline preload="none" poster="' +
        esc(media.poster || '') + '"' +
        (media.previewStart ? ' data-preview-start="' + Number(media.previewStart) + '"' : '') +
        '><source src="' + esc(media.previewSrc || media.src) + '" type="video/mp4"></video></span>';
    }
    if (media && media.type === 'image' && media.src) {
      return '<span class="project-orb__media"><img src="' + esc(media.src) + '" alt="" loading="lazy"></span>';
    }
    return '<span class="project-orb__media"><canvas width="240" height="240"></canvas></span>';
  }

  function renderOrbs() {
    var host = $('#orbits');
    if (!host) return;
    host.innerHTML = '';
    orbs = [];
    orbCanvases = [];
    var projects = DATA.projects || [];
    var games = projects.filter(function (p) { return p.group === 'juegos'; });
    var tools = projects.filter(function (p) { return p.group === 'creaciones'; });
    var ordered = games.concat(tools);

    ordered.forEach(function (project, index) {
      var base = (index / Math.max(1, ordered.length)) * Math.PI * 2 - Math.PI / 2;
      var node = document.createElement('button');
      node.type = 'button';
      node.className = 'project-orb' + (project.award ? ' project-orb--award' : '');
      node.setAttribute('data-project', project.id);
      node.setAttribute('data-group', project.group);
      node.setAttribute('aria-label', project.name + ' · ' + groupLabel(project) + (project.award ? ' · ' + project.award : ''));
      node.innerHTML =
        '<span class="project-orb__disc">' + orbMediaHtml(project) + '</span>' +
        '<span class="project-orb__id">' + pad(index + 1) + '</span>' +
        (project.award ? '<span class="project-orb__award">2°</span>' : '') +
        '<span class="project-orb__strip">' +
          '<span class="project-orb__strip-name">' + esc(project.name) + '</span>' +
          (project.award ? '<span class="project-orb__strip-award">' + esc(project.award) + '</span>' : '') +
        '</span>';

      node.addEventListener('pointerenter', function () { orbitPaused = true; });
      node.addEventListener('pointerleave', function () { orbitPaused = false; });
      node.addEventListener('focus', function () { orbitPaused = true; });
      node.addEventListener('blur', function () { orbitPaused = false; });
      node.addEventListener('click', function () { zoomProject(project, node); });

      host.appendChild(node);

      var preview = node.querySelector('video[data-preview-start]');
      if (preview) {
        var previewStart = parseFloat(preview.getAttribute('data-preview-start')) || 0;
        var seekPreview = function () {
          if (!previewStart || preview.readyState < 1) return;
          if (preview.currentTime < 1 && isFinite(preview.duration) && preview.duration > previewStart + 1) {
            try { preview.currentTime = previewStart; } catch (e) {}
          }
        };
        preview.addEventListener('loadedmetadata', seekPreview);
        preview.addEventListener('play', seekPreview);
        preview.addEventListener('timeupdate', seekPreview);
      }

      var canvas = node.querySelector('canvas');
      if (canvas) {
        orbCanvases.push({ canvas: canvas, ctx: canvas.getContext('2d'), project: project, seed: Math.random() * 10 });
      }

      orbs.push({
        el: node,
        project: project,
        angle: base,
        speed: 0.032,
        rx: 0.39,
        ry: 0.39
      });
    });
    updateOrbs(0);
  }

  function updateOrbs(dt) {
    if (!moonSystem) return;
    var targetSpeed = (orbitPaused || stateIndex === 3 || projectModal.open || reelModal.open || reduceMotion) ? 0 : 1;
    orbitSpeed += (targetSpeed - orbitSpeed) * Math.min(1, dt * 5);
    orbitTime += dt * orbitSpeed;
    var size = moonSystem.clientWidth;
    if (!size) return;
    orbs.forEach(function (orb) {
      var angle = orb.angle + orbitTime * orb.speed;
      var x = Math.cos(angle) * orb.rx * size;
      var y = Math.sin(angle) * orb.ry * size;
      orb.el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) translate(-50%,-50%)';
      orb.el.style.setProperty('--orb-rot', (angle * 180 / Math.PI + 60).toFixed(2) + 'deg');
      orb.el.classList.toggle('is-left', x < 0);
      var rect = orb.el.getBoundingClientRect();
      var mx = mouse.active ? mouse.x * window.innerWidth : -9999;
      var my = mouse.active ? mouse.y * window.innerHeight : -9999;
      var near = Math.hypot(rect.left + rect.width / 2 - mx, rect.top + rect.height / 2 - my) <
        Math.max(rect.width, rect.height) * 0.5 + 55;
      orb.el.classList.toggle('is-near', near);
    });
  }

  function drawOrbCanvases(now) {
    orbCanvases.forEach(function (item) {
      var ctx = item.ctx;
      if (!ctx) return;
      var w = item.canvas.width, h = item.canvas.height;
      var time = now / 1000;
      var accent = PAL.line;
      ctx.clearRect(0, 0, w, h);
      var grad = ctx.createRadialGradient(w * 0.35, h * 0.3, 0, w * 0.5, h * 0.5, w * 0.8);
      grad.addColorStop(0, rgba(PAL.ink, 1));
      grad.addColorStop(1, rgba(PAL.inkDeep, 1));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(time * 0.18 + item.seed);
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.28, h * 0.17, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.38, h * 0.23, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = accent;
      for (var i = 0; i < 5; i++) {
        var a = time * 0.5 + i * 1.256 + item.seed;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * w * 0.28, Math.sin(a) * h * 0.17, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.strokeStyle = rgba(PAL.light, 0.18);
      ctx.lineWidth = 1;
      var scan = ((time * 24 + item.seed * 20) % h);
      ctx.beginPath();
      ctx.moveTo(0, scan);
      ctx.lineTo(w, scan);
      ctx.stroke();

      ctx.fillStyle = rgba(PAL.light, 0.78);
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('</>', w / 2, h / 2 + 5);
    });
  }

  /* ── Cielo: estrellas y constelaciones ──────────────────────────── */
  function makeStars(count, yMax) {
    var list = [];
    for (var i = 0; i < count; i++) {
      list.push({
        x: Math.random(),
        y: Math.random() * yMax,
        r: 0.5 + Math.random() * 1.4,
        depth: 0.25 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
        speed: 0.12 + Math.random() * 0.3,
        cyan: Math.random() < 0.24
      });
    }
    return list;
  }
  function makeLinks(list, maxDist, maxLinks) {
    var links = [];
    for (var a = 0; a < list.length && links.length < maxLinks; a++) {
      for (var b = a + 1; b < list.length; b++) {
        var dx = list[a].x - list[b].x;
        var dy = (list[a].y - list[b].y) * 0.75;
        if (dx * dx + dy * dy < maxDist) links.push([a, b]);
        if (links.length >= maxLinks) break;
      }
    }
    return links;
  }
  function initStars() {
    var area = Math.max(1, window.innerWidth * window.innerHeight);
    mainStars = makeStars(clamp(Math.round(area / 15000), 60, 170), 0.76);
    mainLinks = makeLinks(mainStars, 0.011, 46);
    introStars = makeStars(clamp(Math.round(area / 12500), 72, 190), 0.94);
    introLinks = makeLinks(introStars, 0.014, 62);
  }
  function drawStarfield(ctx, w, h, list, links, time, isIntro) {
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    var mx = mouse.x * w;
    var my = mouse.y * h;
    var points = [];
    var i;

    for (i = 0; i < list.length; i++) {
      var s = list[i];
      var px = (s.x + (mouse.x - 0.5) * s.depth * (isIntro ? 0.02 : 0.014)) * w;
      var py = (s.y + (mouse.y - 0.5) * s.depth * (isIntro ? 0.015 : 0.01)) * h;
      px = ((px % w) + w) % w;
      var near = mouse.active && Math.hypot(px - mx, py - my) < (isIntro ? 280 : 240);
      points.push({ x: px, y: py, s: s, near: near });
    }

    ctx.lineWidth = isIntro ? 0.7 : 0.5;
    for (i = 0; i < links.length; i++) {
      var la = points[links[i][0]];
      var lb = points[links[i][1]];
      if (!la || !lb) continue;
      var activeLink = (la.near || lb.near) && mouse.active;
      ctx.strokeStyle = activeLink
        ? rgba(isIntro ? PAL.ink : PAL.light, isIntro ? 0.4 : 0.28)
        : rgba(isIntro ? PAL.ink : PAL.light, isIntro ? 0.14 : 0.08);
      ctx.beginPath();
      ctx.moveTo(la.x, la.y);
      ctx.lineTo(lb.x, lb.y);
      ctx.stroke();
    }

    if (mouse.active) {
      ctx.lineWidth = isIntro ? 0.8 : 0.6;
      var radius = isIntro ? 280 : 240;
      for (i = 0; i < points.length; i++) {
        if (!points[i].near) continue;
        var d = Math.hypot(points[i].x - mx, points[i].y - my);
        var a = (1 - d / radius) * (isIntro ? 0.4 : 0.32);
        ctx.strokeStyle = rgba(isIntro ? PAL.ink : PAL.light, a);
        ctx.beginPath();
        ctx.moveTo(points[i].x, points[i].y);
        ctx.lineTo(mx, my);
        ctx.stroke();
      }
      for (i = 0; i < points.length; i++) {
        if (!points[i].near) continue;
        for (var j = i + 1; j < points.length; j++) {
          if (!points[j].near) continue;
          var dx = points[i].x - points[j].x;
          var dy = points[i].y - points[j].y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 118) continue;
          var alpha = (1 - dist / 118) * (isIntro ? 0.28 : 0.2);
          ctx.strokeStyle = rgba(isIntro ? PAL.ink : PAL.light, alpha);
          ctx.beginPath();
          ctx.moveTo(points[i].x, points[i].y);
          ctx.lineTo(points[j].x, points[j].y);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = rgba(isIntro ? PAL.ink : PAL.light, 0.72);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(mx, my, 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx - 8, my); ctx.lineTo(mx - 3, my);
      ctx.moveTo(mx + 3, my); ctx.lineTo(mx + 8, my);
      ctx.moveTo(mx, my - 8); ctx.lineTo(mx, my - 3);
      ctx.moveTo(mx, my + 3); ctx.lineTo(mx, my + 8);
      ctx.stroke();
    }

    for (i = 0; i < points.length; i++) {
      var p = points[i];
      var tw = 0.55 + 0.45 * Math.sin(time * p.s.speed + p.s.phase);
      var opacity = tw * (p.s.cyan ? 0.8 : 0.62) * (isIntro ? 1 : 1);
      ctx.beginPath();
      ctx.fillStyle = isIntro
        ? rgba(PAL.ink, opacity)
        : (p.s.cyan ? rgba(PAL.bg, opacity) : rgba(PAL.light, opacity));
      ctx.arc(p.x, p.y, p.s.r * (isIntro ? 1.05 : 1), 0, Math.PI * 2);
      ctx.fill();
      if (p.s.r > 1.45 && p.s.cyan) {
        ctx.fillStyle = rgba(isIntro ? PAL.ink : PAL.line, opacity * 0.16);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.s.r * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function resizeCanvases() {
    var w = Math.max(1, window.innerWidth);
    var h = Math.max(1, window.innerHeight);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    [ [sky, skyCtx], [introCanvas, introCtx] ].forEach(function (pair) {
      var canvas = pair[0], ctx = pair[1];
      if (!canvas || !ctx) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
    initStars();
  }

  function reflectionSource(project) {
    var media = project.media || {};
    var src = media.poster || (media.type === 'image' ? media.src : '');
    if (!src) return null;
    var img = reflectionImages[project.id];
    if (!img) {
      img = new Image();
      img.decoding = 'async';
      img.src = src;
      reflectionImages[project.id] = img;
    }
    return img.complete && img.naturalWidth ? img : null;
  }

  function drawOcean(now) {
    if (!ocean || !oceanCanvas || !oceanCtx) return;
    var w = ocean.clientWidth;
    var h = ocean.clientHeight;
    if (!w || !h) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var bw = Math.round(w * dpr);
    var bh = Math.round(h * dpr);
    if (oceanCanvas.width !== bw || oceanCanvas.height !== bh) {
      oceanCanvas.width = bw;
      oceanCanvas.height = bh;
      oceanCanvas.style.width = w + 'px';
      oceanCanvas.style.height = h + 'px';
    }
    var ctx = oceanCtx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    oceanTide += (oceanTideTarget - oceanTide) * 0.055;
    var tide = oceanTide;
    var time = reduceMotion ? 0 : now / 1000;
    var cycle = Math.sin(time * 0.42) * 0.6 + Math.sin(time * 0.17 + 1.7) * 0.4;
    var swell = cycle * h * 0.026;

    var water = ctx.createLinearGradient(0, 0, 0, h);
    water.addColorStop(0, PAL.bgDark);
    water.addColorStop(0.26, PAL.ink);
    water.addColorStop(0.62, PAL.inkDeep);
    water.addColorStop(1, PAL.inkDeep);
    ctx.fillStyle = water;
    ctx.fillRect(0, 0, w, h);

    var haze = ctx.createLinearGradient(0, 0, 0, h * 0.3);
    haze.addColorStop(0, rgba(PAL.light, 0.22 + 0.15 * tide));
    haze.addColorStop(1, rgba(PAL.line, 0));
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, w, h * 0.3);

    ctx.globalCompositeOperation = 'lighter';
    var cone = ctx.createRadialGradient(w / 2, 0, 0, w / 2, 0, w * 0.25);
    cone.addColorStop(0, rgba(PAL.light, 0.16 + 0.11 * tide));
    cone.addColorStop(0.45, rgba(PAL.line, 0.08 + 0.05 * tide));
    cone.addColorStop(1, rgba(PAL.line, 0));
    ctx.fillStyle = cone;
    ctx.fillRect(w / 2 - w * 0.28, 0, w * 0.56, h * 0.94);
    ctx.globalCompositeOperation = 'source-over';

    var layers = 9;
    for (var l = 0; l < layers; l++) {
      var depth = l / (layers - 1);
      var baseY = h * (0.06 + depth * 0.84) + swell * (0.45 + depth * 0.55);
      var amp = h * (0.013 + depth * 0.052) * (0.72 + tide * 0.42) *
        (1 + 0.12 * Math.sin(time * 0.85 + l));
      var wavelength = w * (0.5 - depth * 0.24);
      var freq = (Math.PI * 2) / wavelength;
      var phase = time * (0.34 + depth * 0.7) + l * 1.47;
      var pts = [];
      var x;
      for (x = 0; x <= w + 12; x += 12) {
        var yy = baseY + Math.sin(x * freq + phase) * amp +
          Math.sin(x * freq * 2.25 - phase * 1.35 + l) * amp * 0.38 +
          Math.sin(x * 0.0024 - time * 0.36 + l * 0.6) * h * 0.026 * (0.35 + depth);
        pts.push({ x: x, y: yy });
      }

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (x = 1; x < pts.length; x++) ctx.lineTo(pts[x].x, pts[x].y);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      var fill = ctx.createLinearGradient(0, baseY - amp, 0, h);
      var top = 0.16 + depth * 0.11;
      fill.addColorStop(0, rgba(PAL.bgDark, top));
      fill.addColorStop(0.34, rgba(PAL.ink, top * 0.68));
      fill.addColorStop(1, rgba(PAL.inkDeep, 0.66));
      ctx.fillStyle = fill;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (x = 1; x < pts.length; x++) ctx.lineTo(pts[x].x, pts[x].y);
      ctx.strokeStyle = rgba(PAL.light, 0.06 + depth * 0.14);
      ctx.lineWidth = 0.6 + depth * 0.8;
      ctx.stroke();

      // Crestas de espuma clara que viajan con la ola.
      ctx.fillStyle = rgba(PAL.light, 0.11 + depth * 0.26);
      for (x = 9 + (l % 3) * 8; x < w; x += 25 + (l % 2) * 7) {
        var crest = Math.sin(x * freq * 1.7 + phase * 1.25 + l * 2.3) * 0.5 + 0.5;
        if (crest < 0.54) continue;
        var ptn = pts[Math.min(pts.length - 1, Math.round(x / 12))];
        if (!ptn) continue;
        var fw = (2 + depth * 13) * (0.35 + crest * 0.9);
        var fh = 0.6 + depth * 1.1 + crest * 0.65;
        var fy = ptn.y + Math.sin(x * 0.7 + l) * 0.8;
        ctx.fillRect(x - fw / 2, fy - fh * 0.45, fw, fh);
        if (crest > 0.84 && depth > 0.3) {
          ctx.fillRect(x - fw * 0.3, fy + fh * 0.6, fw * 0.6, 0.65);
        }
      }
    }

    // Manchas de espuma que derivan hacia la orilla.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var b = 0; b < 3; b++) {
      var by = h * (0.7 + b * 0.09) + Math.sin(time * 0.7 + b * 2.1) * h * 0.02;
      var bx = ((time * (16 + b * 8) + b * w * 0.37) % (w + 220)) - 110;
      var bg = ctx.createRadialGradient(bx, by, 0, bx, by, 72 + b * 22);
      bg.addColorStop(0, rgba(PAL.light, 0.12 + 0.06 * tide));
      bg.addColorStop(1, rgba(PAL.line, 0));
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(bx, by, 72 + b * 22, 5 + b * 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Reflejos de las esferas de proyecto en el agua.
    if (stateIndex !== 3 && !projectModal.open && !reelModal.open) {
      var oceanRect = ocean.getBoundingClientRect();
      orbs.forEach(function (orb) {
        var visible = stateIndex === 0 ||
          (stateIndex === 1 && orb.project.group === 'juegos') ||
          (stateIndex === 2 && orb.project.group === 'creaciones');
        if (!visible) return;
        var orbRect = orb.el.getBoundingClientRect();
        var cx = orbRect.left + orbRect.width / 2 - oceanRect.left;
        if (cx < -80 || cx > w + 80) return;
        var accent = PAL.line;
        var near = orb.el.matches(':hover') || orb.el.classList.contains('is-near');
        var boost = near ? 1.55 : 1;
        var baseSize = clamp(orbRect.width * 0.95, 48, 88);
        var reflH = clamp(h * 0.62, 52, 100);
        var top = h * 0.035 + Math.sin(time * 0.7 + cx * 0.012) * 2.2;
        var video = orb.el.querySelector('.project-orb__media video');
        var cover = (near && video && video.readyState >= 2 && video.videoWidth) ? video : reflectionSource(orb.project);
        var sourceW = cover ? (cover.videoWidth || cover.naturalWidth || cover.width) : 0;
        var sourceH = cover ? (cover.videoHeight || cover.naturalHeight || cover.height) : 0;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (0.12 + tide * 0.07) * boost;
        var glow = ctx.createRadialGradient(cx, top + 3, 0, cx, top + 3, baseSize * 0.95);
        glow.addColorStop(0, accent);
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.fillRect(cx - baseSize, top - 2, baseSize * 2, reflH * 0.9);
        ctx.restore();

        if (cover && sourceW && sourceH) {
          var slices = 32;
          ctx.save();
          for (var s = 0; s < slices; s++) {
            var t = s / slices;
            var srcY = Math.max(0, sourceH * (1 - t) - sourceH / slices);
            var dy = top + t * reflH;
            var spread = 0.72 + t * 0.52;
            var dw = baseSize * spread;
            var dx = cx - dw / 2 + Math.sin(time * 1.6 + t * 6.5 + cx * 0.02) * (1.2 + t * 6);
            ctx.globalAlpha = Math.pow(1 - t, 1.15) * (0.48 + tide * 0.14) * boost;
            try {
              ctx.drawImage(cover, 0, srcY, sourceW, Math.max(1, sourceH / slices),
                dx, dy, dw, reflH / slices + 0.7);
            } catch (e) {}
          }
          ctx.restore();

          // Cortes de agua sobre el reflejo para que parezca líquido.
          ctx.save();
          ctx.fillStyle = rgba(PAL.inkDeep, 0.6);
          for (var ry = top + 3; ry < top + reflH; ry += 5) {
            var rt = (ry - top) / reflH;
            var rw = baseSize * (0.6 + rt * 0.36);
            var off = Math.sin(ry * 0.21 + time * 2.2) * (2 + rt * 5);
            ctx.globalAlpha = 0.16 + 0.13 * Math.sin(ry * 0.33 + time * 1.7);
            ctx.fillRect(cx - rw + off, ry, rw * 2, 0.9);
          }
          ctx.restore();
        } else {
          var fallback = ctx.createLinearGradient(0, top, 0, top + reflH);
          fallback.addColorStop(0, accent);
          fallback.addColorStop(1, rgba(PAL.inkDeep, 0));
          ctx.save();
          ctx.globalAlpha = 0.24 * boost;
          ctx.fillStyle = fallback;
          ctx.fillRect(cx - baseSize * 0.42, top, baseSize * 0.84, reflH);
          ctx.restore();
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (0.3 + tide * 0.16) * (near ? 1.45 : 1);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(cx, top + 1.5, baseSize * 0.46 * (1 + Math.sin(time * 1.3 + cx) * 0.05), 2.2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
    }

    // Línea de marea / espuma que respira con el ciclo lento.
    var tideY = h * 0.012 + (Math.sin(time * 0.55) + 1) * h * 0.008 + tide * h * 0.012;
    ctx.beginPath();
    for (var fx = 0; fx <= w; fx += 10) {
      var fy = tideY + Math.sin(fx * 0.012 + time * 0.8) * h * 0.006;
      if (fx === 0) ctx.moveTo(fx, fy);
      else ctx.lineTo(fx, fy);
    }
    ctx.strokeStyle = rgba(PAL.light, 0.22 + tide * 0.18);
    ctx.lineWidth = 1.35;
    ctx.stroke();

    // Reflejo lunar: columna rota de destellos.
    ctx.globalCompositeOperation = 'lighter';
    for (var y = 0; y < h * 0.94; y += 3) {
      var fade = Math.pow(1 - y / (h * 0.98), 1.32);
      var jitter = Math.sin(y * 0.12 + time * 2.05) * (1.8 + y * 0.018) + cycle * 3;
      var seg = 1 + (6 + tide * 8) * fade * (0.55 + 0.45 * Math.sin(y * 0.21 + time * 1.4));
      var alpha = (0.06 + tide * 0.18) * fade;
      ctx.fillStyle = rgba(PAL.light, alpha);
      ctx.fillRect(w / 2 + jitter - seg / 2, y, seg, 1.05);
      if (y % 9 < 1.5) {
        ctx.fillStyle = rgba(PAL.line, alpha * 0.55);
        ctx.fillRect(w / 2 + jitter * 1.55 - seg * 0.75, y + 1, seg * 1.5, 0.8);
      }
    }
    ctx.globalCompositeOperation = 'source-over';

    // Ondas concéntricas al mover el cursor sobre el agua.
    for (var r = oceanRipples.length - 1; r >= 0; r--) {
      var rip = oceanRipples[r];
      var age = (now - rip.t) / 1000;
      if (age > 1.15) { oceanRipples.splice(r, 1); continue; }
      var radius = 4 + age * 34;
      var op = Math.max(0, 0.32 - age * 0.3);
      ctx.strokeStyle = rgba(PAL.light, op);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(rip.x, rip.y, radius, radius * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Línea de espuma del horizonte.
    var foam = ctx.createLinearGradient(0, 0, w, 0);
    foam.addColorStop(0, rgba(PAL.line, 0));
    foam.addColorStop(0.22, rgba(PAL.light, 0.12 + 0.08 * tide));
    foam.addColorStop(0.5, rgba(PAL.light, 0.2 + 0.12 * tide));
    foam.addColorStop(0.78, rgba(PAL.light, 0.12 + 0.08 * tide));
    foam.addColorStop(1, rgba(PAL.line, 0));
    ctx.fillStyle = foam;
    ctx.fillRect(0, 0, w, 1.4);
  }

  function loop(now) {
    if (!loopLast) loopLast = now;
    var dt = Math.min(0.05, Math.max(0.001, (now - loopLast) / 1000));
    loopLast = now;
    var w = window.innerWidth, h = window.innerHeight;
    updateOrbs(dt);
    drawStarfield(skyCtx, w, h, mainStars, mainLinks, reduceMotion ? 0 : now / 1000, false);
    drawStarfield(introCtx, w, h, introStars, introLinks, reduceMotion ? 0 : now / 1000, true);
    drawOrbCanvases(now);
    drawOcean(now);
    loopRaf = requestAnimationFrame(loop);
  }
  function startLoop() {
    if (loopRaf) cancelAnimationFrame(loopRaf);
    loopLast = 0;
    loopRaf = requestAnimationFrame(loop);
  }

  /* ── Panel SOBRE MÍ ─────────────────────────────────────────────── */
  function renderAbout() {
    var profile = DATA.profile || {};
    var stats = DATA.stats || {};
    var avatar = $('#profile-avatar');
    if (avatar) {
      avatar.src = profile.avatar || 'img/avatar.webp';
      avatar.alt = profile.fullName || 'Sr. DragoDoro';
    }
    var name = $('#profile-name'); if (name) name.textContent = profile.fullName || 'Sr. DragoDoro';
    var role = $('#profile-role'); if (role) role.textContent = profile.role || '';
    var status = $('#profile-status'); if (status) status.textContent = profileText('availability', profile.availability);
    var bio = $('#profile-bio'); if (bio) bio.textContent = profileText('bio', stats.bio);
    var note = $('#profile-note'); if (note) note.textContent = profileText('note', stats.note);
    var statsHost = $('#stats');
    if (statsHost) {
      statsHost.innerHTML = (stats.items || []).map(function (item, index) {
        return '<div class="stat"><b>' + esc(item.value) + '</b><span>' + esc(statText(index, item.label)) + '</span></div>';
      }).join('');
    }
    renderSkills();
    selectSkill(selectedSkill);
    renderContact();
    var kicker = $('#about-kicker');
    if (kicker) kicker.textContent = t('aboutKicker', 'FICHA DE JUGADOR');
  }

  function shortSkill(name) {
    return String(name || '').replace(/[^A-Za-z0-9+#]/g, '').slice(0, 2).toUpperCase();
  }
  function renderSkills() {
    var host = $('#skills');
    if (!host) return;
    host.innerHTML = (DATA.skills || []).map(function (skill) {
      return '<button class="skill-btn' + (skill.id === selectedSkill ? ' is-active' : '') + '"' +
        ' type="button" data-skill="' + esc(skill.id) + '">' +
        '<i aria-hidden="true"></i><span>' + esc(skill.name) + '</span></button>';
    }).join('');
  }
  function selectSkill(id) {
    var skill = (DATA.skills || []).filter(function (s) { return s.id === id; })[0] || (DATA.skills || [])[0];
    if (!skill) return;
    selectedSkill = skill.id;
    $$('.skill-btn').forEach(function (button) {
      button.classList.toggle('is-active', button.getAttribute('data-skill') === skill.id);
    });
    var badge = $('#skill-level-badge');
    if (badge) badge.textContent = skill.level + '%';
    var detail = $('#skill-detail');
    if (!detail) return;
    var level = ts(skill, 'levelLabel', skill.levelLabel);
    var text = ts(skill, 'text', skill.text);
    detail.innerHTML =
      '<div class="skill-detail__top"><h4>' + esc(skill.name) + '</h4><span class="skill-level">' +
        esc(level) + ' · ' + skill.level + '%</span></div>' +
      '<div class="skill-bar"><i style="width:' + skill.level + '%"></i></div>' +
      '<p class="skill-detail__text">' + esc(text) + '</p>' +
      '<div class="skill-tags">' + (skill.systems || []).map(function (item) {
        return '<span>' + esc(item) + '</span>';
      }).join('') + '</div>';
  }
  function renderContact() {
    var links = DATA.links || {};
    var host = $('#contact-actions');
    if (!host) return;
    var lead = $('#contact-lead'); if (lead) lead.textContent = contactText('lead', DATA.contact && DATA.contact.lead);
    var note = $('#contact-note'); if (note) note.textContent = contactText('note', DATA.contact && DATA.contact.note);
    var actions = [
      { href: links.cv, download: true, label: t('actionCv', 'Descargar CV'), sub: t('actionCvSub', 'PDF · 1 página') },
      { href: links.github, target: '_blank', label: t('actionGithub', 'GitHub'), sub: t('actionGithubSub', '@SrDragoDoro') },
      { href: links.releases, target: '_blank', label: t('actionReleases', 'Releases'), sub: t('actionReleasesSub', 'Versiones públicas') },
      { action: 'copy', label: t('actionCopy', 'Copiar enlace'), sub: 'srdragodoro.github.io' }
    ];
    host.innerHTML = actions.map(function (action) {
      if (action.action === 'copy') {
        return '<button class="contact-btn" type="button" data-copy><b>' + esc(action.label) + '</b><span>' + esc(action.sub) + '</span></button>';
      }
      if (!action.href) return '';
      return '<a class="contact-btn" href="' + esc(action.href) + '"' +
        (action.download ? ' download' : '') +
        (action.target ? ' target="' + action.target + '" rel="noopener noreferrer"' : '') + '>' +
        '<b>' + esc(action.label) + '</b><span>' + esc(action.sub) + '</span></a>';
    }).join('');
  }

  /* ── Copiar enlace ──────────────────────────────────────────────── */
  function showToast(message) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-on');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.classList.remove('is-on'); }, 3000);
  }
  function copyLink() {
    var url = (DATA.links && DATA.links.site) || 'https://srdragodoro.github.io';
    var done = function () { showToast(fmt(t('copied', 'Copiado: {text}'), { text: url })); };
    var fail = function () { showToast(t('copyFail', 'No se pudo copiar. Cópialo manualmente.')); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(done).catch(function () { legacyCopy(url, done, fail); });
    } else {
      legacyCopy(url, done, fail);
    }
  }
  function legacyCopy(text, done, fail) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    if (ok) done(); else fail();
  }

  /* ── Modal de proyecto ──────────────────────────────────────────── */
  function projectMedia(project) {
    var media = project.media;
    if (media && media.type === 'video' && media.src) {
      return '<video controls autoplay playsinline preload="metadata" poster="' + esc(media.poster || '') + '">' +
        '<source src="' + esc(media.src) + '" type="video/mp4"></video>';
    }
    if (media && media.type === 'image' && media.src) {
      return '<img src="' + esc(media.src) + '" alt="' + esc(project.name) + '">';
    }
    return '<div class="media-ph"><b>' + esc(shortSkill(project.name)) + '</b><span>' +
      esc(t('pendingCapture', 'Gameplay · captura pendiente')) + '</span></div>';
  }
  function projectLinks(project) {
    var links = project.links || {};
    var out = [];
    if (links.repo) out.push({ label: t('sceneRepo', 'Repositorio'), url: links.repo });
    if (links.release) out.push({ label: t('linkRelease', 'Release'), url: links.release });
    if (links.live) out.push({ label: t('linkLive', 'Ver en vivo'), url: links.live });
    if (links.itch) out.push({ label: t('linkItch', 'Itch.io'), url: links.itch });
    return out;
  }
  function cleanupZoom() {
    if (!projectZoom) return;
    projectZoom.classList.remove('is-on');
    $$('.project-zoom__disc', projectZoom).forEach(function (el) { el.remove(); });
    if (app) app.classList.remove('is-zooming');
    orbitPaused = false;
    zoomBusy = false;
  }

  function zoomProject(project, orbEl) {
    if (!project) return;
    if (!projectZoom || reduceMotion || !orbEl) { openProject(project); return; }
    if (zoomBusy) return;
    var source = orbEl.querySelector('.project-orb__disc');
    if (!source) { openProject(project); return; }
    zoomBusy = true;
    orbitPaused = true;
    if (app) app.classList.add('is-zooming');
    var rect = source.getBoundingClientRect();
    var clone = source.cloneNode(true);
    clone.className = 'project-zoom__disc';
    clone.style.left = rect.left + 'px';
    clone.style.top = rect.top + 'px';
    clone.style.width = rect.width + 'px';
    clone.style.height = rect.height + 'px';
    clone.style.borderRadius = '50%';
    projectZoom.appendChild(clone);
    projectZoom.classList.add('is-on');
    clone.getBoundingClientRect();
    var size = Math.min(window.innerWidth * 0.58, window.innerHeight * 0.58, 520);
    clone.style.left = ((window.innerWidth - size) / 2) + 'px';
    clone.style.top = ((window.innerHeight - size) / 2) + 'px';
    clone.style.width = size + 'px';
    clone.style.height = size + 'px';
    var video = clone.querySelector('video');
    if (video) {
      var sourceVideo = source.querySelector('video');
      var syncFrame = function () {
        if (!sourceVideo) return;
        try { video.currentTime = sourceVideo.currentTime; } catch (e) {}
      };
      if (sourceVideo && sourceVideo.currentTime > 0.1) {
        if (video.readyState >= 1) syncFrame();
        else video.addEventListener('loadedmetadata', syncFrame, { once: true });
      }
      video.muted = true;
      video.play().catch(function () {});
    }
    window.clearTimeout(zoomTimer);
    zoomTimer = window.setTimeout(function () {
      openProject(project);
      zoomTimer = window.setTimeout(cleanupZoom, 430);
    }, 560);
  }

  function openProject(project) {
    if (!project || !projectModal) return;
    closeMobileNav();
    closeReel();
    var index = (DATA.projects || []).map(function (p) { return p.id; }).indexOf(project.id);
    var status = tp(project, 'status', project.status);
    var summary = tp(project, 'summary', project.summary);
    var patterns = (project.patterns || []).slice(0, 3).map(function (item) {
      return '<li>' + esc(item) + '</li>';
    }).join('');
    var bars = (project.bars || []).slice(0, 2).map(function (bar) {
      return '<div class="nier-hp">' +
        '<div class="nier-hp__label"><span>' + esc(bar.label) + '</span><span>' + bar.value + '%</span></div>' +
        '<div class="nier-hp__track"><i class="nier-hp__fill" style="width:' + bar.value + '%"></i></div>' +
      '</div>';
    }).join('');
    var tags = (project.tags || []).map(function (item) { return '<span>' + esc(item) + '</span>'; }).join('');
    var repo = project.links && project.links.repo
      ? '<a class="nier-btn" href="' + esc(project.links.repo) + '" target="_blank" rel="noopener noreferrer">↗ ' +
        esc(t('sceneRepo', 'Repositorio')) + '</a>'
      : '';
    var awardRow = project.award
      ? '<div class="nier-row"><dt>AWARD</dt><dd>' + esc(project.award) + '</dd></div>'
      : '';

    projectModal.innerHTML =
      '<div class="modal__card nier-modal">' +
        '<div class="nier-modal__tabs">' +
          '<span class="nier-modal__tab">MAP</span>' +
          '<span class="nier-modal__tab">ITEMS</span>' +
          '<span class="nier-modal__tab is-active">DATA</span>' +
          '<span class="nier-modal__tab">SKILLS</span>' +
          '<span class="nier-modal__tab nier-modal__tab--spacer">SYSTEM</span>' +
        '</div>' +
        '<div class="nier-modal__titlebar">' +
          '<div class="nier-modal__titleblock">' +
            '<p class="nier-modal__eyebrow">DATA · ' + esc(groupLabel(project)) + ' · ' + esc(status) + '</p>' +
            '<h2 class="nier-modal__title">' + esc(project.name) + '</h2>' +
          '</div>' +
          '<span class="nier-modal__code">No. ' + pad((index > -1 ? index : 0) + 1) + '</span>' +
          '<button class="nier-modal__close" type="button" data-close aria-label="' + esc(t('playerClose', 'Cerrar')) + '">×</button>' +
        '</div>' +
        '<div class="nier-modal__content">' +
          '<div class="nier-modal__preview">' +
            '<div class="nier-modal__media">' + projectMedia(project) + '</div>' +
          '</div>' +
          '<div class="nier-modal__status">' +
            '<div class="nier-modal__panelhead">STATUS</div>' +
            '<dl class="nier-rows">' +
              '<div class="nier-row"><dt>YEAR</dt><dd>' + esc(project.year) + '</dd></div>' +
              '<div class="nier-row"><dt>ENGINE</dt><dd>' + esc(project.engine) + '</dd></div>' +
              awardRow +
            '</dl>' +
            (bars ? '<div class="nier-hp-list">' + bars + '</div>' : '') +
            (summary ? '<p class="nier-modal__desc">' + esc(summary) + '</p>' : '') +
            (tags ? '<div class="nier-modal__sectionhead">' + esc(t('techLabel', 'TECNOLOGÍAS')) + '</div><div class="nier-modal__tags">' + tags + '</div>' : '') +
            (patterns ? '<div class="nier-modal__sectionhead">' + esc(t('patternsLabel', 'DECISIONES TÉCNICAS')) + '</div><ul class="nier-modal__patterns">' + patterns + '</ul>' : '') +
            (repo ? '<div class="nier-modal__links">' + repo + '</div>' : '') +
          '</div>' +
        '</div>' +
        '<div class="nier-modal__footer">' +
          '<span>' + esc(t('modalSelect', 'Select item.')) + '</span>' +
          '<span class="nier-keys"><kbd>Esc</kbd> ' + esc(t('modalBack', 'Volver')) +
            ' · <kbd>Enter</kbd> ' + esc(t('modalConfirm', 'Confirmar')) + '</span>' +
        '</div>' +
      '</div>';
    if (!projectModal.open) showModal(projectModal);
    setOrbVideos(false);
    var close = $('[data-close]', projectModal);
    if (close) close.focus();
  }
  function closeProject() { if (projectModal && projectModal.open) projectModal.close(); }

  /* ── Modal de reel ──────────────────────────────────────────────── */
  function openReel() {
    if (!reelModal) return;
    closeMobileNav();
    closeProject();
    reelIndex = 0;
    var videos = DATA.videos || [];
    var list = videos.map(function (video, index) {
      return '<button type="button" data-reel-index="' + index + '">' + esc(video.title) + '</button>';
    }).join('');
    reelModal.innerHTML =
      '<div class="modal__card">' +
        '<button class="modal__close" type="button" data-close aria-label="' + esc(t('playerClose', 'Cerrar')) + '">×</button>' +
        '<div class="reel-modal__head"><h2 class="reel-modal__title">' + esc(t('reelTitle', 'REEL · GAMEPLAY')) + '</h2></div>' +
        '<div class="reel-player" id="reel-player"></div>' +
        (list ? '<div class="reel-list">' + list + '</div>' : '') +
      '</div>';
    if (!reelModal.open) showModal(reelModal);
    setOrbVideos(false);
    renderReel();
    var close = $('[data-close]', reelModal);
    if (close) close.focus();
  }
  function renderReel() {
    var player = $('#reel-player');
    if (!player) return;
    var videos = DATA.videos || [];
    var video = videos[reelIndex];
    if (!video) { player.innerHTML = '<div class="reel-empty">NO REEL</div>'; return; }
    if (video.type === 'youtube' && video.youtubeId) {
      player.innerHTML = '<iframe src="https://www.youtube.com/embed/' + encodeURIComponent(video.youtubeId) +
        '?autoplay=1&rel=0" title="' + esc(video.title) + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>';
    } else if (video.type === 'file' && video.src) {
      player.innerHTML = '<video controls autoplay playsinline poster="' + esc(video.poster || '') + '">' +
        '<source src="' + esc(video.src) + '" type="video/mp4"></video>';
    } else {
      player.innerHTML = '<div class="reel-empty">NO REEL</div>';
    }
    $$('[data-reel-index]', reelModal).forEach(function (button) {
      button.classList.toggle('is-active', Number(button.getAttribute('data-reel-index')) === reelIndex);
    });
  }
  function closeReel() { if (reelModal && reelModal.open) reelModal.close(); }
  function showModal(dialog) {
    if (!dialog || dialog.open) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }

  /* ── Eventos ────────────────────────────────────────────────────── */
  function bindEvents() {
    intro.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('#intro-enter')) {
        e.preventDefault();
      }
      if (phase === 'intro') enterMain();
    });

    $$('[data-state]').forEach(function (button) {
      button.addEventListener('click', function () {
        if (phase === 'intro') enterMain();
        setState(button.getAttribute('data-state'));
        closeMobileNav();
      });
    });
    $$('[data-state-link]').forEach(function (link) {
      link.addEventListener('click', function (event) {
        event.preventDefault();
        if (phase === 'intro') enterMain();
        setState(link.getAttribute('data-state-link'));
        closeMobileNav();
      });
    });

    var menu = $('#nav-menu');
    if (menu) {
      menu.addEventListener('click', function () {
        var open = nav.classList.toggle('is-open');
        menu.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    $$('.lang-switch button').forEach(function (button) {
      button.addEventListener('click', function () {
        var next = button.getAttribute('data-lang');
        if (!next || next === lang) return;
        lang = normalizeLang(next);
        if (I18N) I18N.setLang(lang);
        try {
          var url = new URL(window.location.href);
          url.searchParams.set('lang', lang);
          window.history.replaceState(null, '', url);
        } catch (e) {}
        document.documentElement.lang = lang;
        closeProject();
        closeReel();
        applyStaticI18n();
        renderIdentity();
        renderAbout();
        updateLangButtons();
        updateNav();
        updateOrbitMode();
        $$('.project-orb').forEach(function (orb) {
          var project = (DATA.projects || []).filter(function (p) { return p.id === orb.getAttribute('data-project'); })[0];
          if (project) orb.setAttribute('aria-label', project.name + ' · ' + groupLabel(project));
        });
      });
    });

    var reelButton = $('#btn-reel');
    if (reelButton) reelButton.addEventListener('click', openReel);
    var aboutClose = $('#about-close');
    if (aboutClose) aboutClose.addEventListener('click', function () { setState(0); });
    var aboutScrollEl = $('#about-scroll');
    if (aboutScrollEl) aboutScrollEl.addEventListener('click', function (e) { e.stopPropagation(); });

    var skillsHost = $('#skills');
    if (skillsHost) skillsHost.addEventListener('click', function (event) {
      var button = event.target.closest('[data-skill]');
      if (button) selectSkill(button.getAttribute('data-skill'));
    });
    var contactHost = $('#contact-actions');
    if (contactHost) contactHost.addEventListener('click', function (event) {
      if (event.target.closest('[data-copy]')) copyLink();
    });

    projectModal.addEventListener('click', function (event) {
      if (event.target === projectModal || (event.target.closest && event.target.closest('[data-close]'))) closeProject();
    });
    projectModal.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' || !projectModal.open) return;
      if (event.target && event.target.closest && event.target.closest('button')) return;
      var repo = $('.nier-btn', projectModal);
      if (repo) { event.preventDefault(); repo.click(); }
    });
    projectModal.addEventListener('close', function () {
      projectModal.innerHTML = '';
      orbitPaused = false;
      if (phase === 'main' && !reelModal.open) setOrbVideos(true);
    });
    reelModal.addEventListener('click', function (event) {
      if (event.target === reelModal || (event.target.closest && event.target.closest('[data-close]'))) {
        closeReel();
        return;
      }
      var button = event.target.closest('[data-reel-index]');
      if (button) {
        reelIndex = Number(button.getAttribute('data-reel-index')) || 0;
        renderReel();
      }
    });
    reelModal.addEventListener('close', function () {
      reelModal.innerHTML = '';
      orbitPaused = false;
      if (phase === 'main' && !projectModal.open) setOrbVideos(true);
    });

    if (ocean) {
      ocean.addEventListener('pointerenter', function () { oceanTideTarget = 1; });
      ocean.addEventListener('pointerleave', function () { oceanTideTarget = 0; });
      ocean.addEventListener('pointermove', function (event) {
        var rect = ocean.getBoundingClientRect();
        var x = event.clientX - rect.left;
        var y = event.clientY - rect.top;
        if (Math.hypot(x - oceanLastMove.x, y - oceanLastMove.y) < 18) return;
        oceanLastMove.x = x;
        oceanLastMove.y = y;
        oceanRipples.push({ x: x, y: y, t: performance.now() });
        if (oceanRipples.length > 18) oceanRipples.shift();
      }, { passive: true });
    }

    window.addEventListener('pointermove', function (event) {
      mouse.x = event.clientX / Math.max(1, window.innerWidth);
      mouse.y = event.clientY / Math.max(1, window.innerHeight);
      mouse.active = true;
    }, { passive: true });
    window.addEventListener('pointerleave', function () { mouse.active = false; }, { passive: true });
    window.addEventListener('resize', resizeCanvases, { passive: true });
    window.addEventListener('orientationchange', resizeCanvases);

    window.addEventListener('wheel', function (event) {
      if (projectModal.open || reelModal.open) return;
      if (event.ctrlKey) return;
      if (isOverPanelScroll(event.target)) return;
      if (event.cancelable) event.preventDefault();
      var now = performance.now();
      if (now - lastStep < STEP_COOLDOWN) { wheelAccum = 0; return; }
      var dir = event.deltaY > 0 ? 1 : event.deltaY < 0 ? -1 : 0;
      if (!dir) return;
      if (wheelDir !== dir) { wheelAccum = 0; wheelDir = dir; }
      wheelAccum += event.deltaY;
      if (Math.abs(wheelAccum) < STEP_THRESHOLD) return;
      wheelAccum = 0;
      lastStep = now;
      stepState(dir);
    }, { passive: false });

    window.addEventListener('touchstart', function (event) {
      if (projectModal.open || reelModal.open) { touchStartY = null; return; }
      if (isOverPanelScroll(event.target)) { touchStartY = null; return; }
      if (event.touches.length !== 1) { touchStartY = null; return; }
      touchStartY = event.touches[0].clientY;
    }, { passive: true });

    window.addEventListener('touchmove', function (event) {
      if (projectModal.open || reelModal.open || touchStartY == null) return;
      if (isOverPanelScroll(event.target)) return;
      if (event.touches.length !== 1) return;
      if (event.cancelable) event.preventDefault();
      var dy = touchStartY - event.touches[0].clientY;
      if (Math.abs(dy) < 60) return;
      var now = performance.now();
      if (now - lastStep < STEP_COOLDOWN) { touchStartY = event.touches[0].clientY; return; }
      touchStartY = event.touches[0].clientY;
      lastStep = now;
      stepState(dy > 0 ? 1 : -1);
    }, { passive: false });

    document.addEventListener('keydown', function (event) {
      if (projectModal.open || reelModal.open) return;
      if (event.key === 'Escape') {
        if (stateIndex === 3) setState(0);
        closeMobileNav();
        return;
      }
      if (/^(input|textarea|select)$/i.test((event.target && event.target.tagName) || '')) return;
      if (event.key === 'ArrowDown' && phase === 'main') { event.preventDefault(); if (stateIndex < 3) setState(stateIndex + 1); }
      else if (event.key === 'ArrowUp' && phase === 'main') {
        event.preventDefault();
        if (stateIndex > 0) setState(stateIndex - 1); else showIntro();
      }
    });

    document.addEventListener('click', function (event) {
      if (!nav || !nav.classList.contains('is-open')) return;
      if (event.target.closest && event.target.closest('.nav')) return;
      closeMobileNav();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { cancelAnimationFrame(loopRaf); loopRaf = 0; }
      else startLoop();
    });
  }

  /* ── Arranque ───────────────────────────────────────────────────── */
  function init() {
    /* El portafolio solo muestra ES/EN; si el océano guardó JA, no lo pisamos. */
    if (I18N && (initialLang === 'es' || initialLang === 'en')) I18N.setLang(lang);
    document.documentElement.lang = lang;
    about.inert = true;
    about.setAttribute('aria-hidden', 'true');
    app.setAttribute('data-state', '0');
    applyStaticI18n();
    renderIdentity();
    renderOrbs();
    renderAbout();
    updateLangButtons();
    updateNav();
    updateOrbitMode();
    resizeCanvases();
    bindEvents();
    requestAnimationFrame(function () { app.classList.add('is-ready'); });
    startLoop();
  }

  init();
})();
