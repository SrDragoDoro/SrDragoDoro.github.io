/* =============================================================================
 * oceano-ui.js — UI del océano con estética NieR: Automata
 * · Sin burbujas: solo recuadros de vista previa junto al proyecto cercano.
 * · Clic izquierdo (también con pointer lock), F o Enter para abrir la ficha.
 * · Idioma persistente ES / EN / JA, incluido el menú del motor.
 * ========================================================================== */
(function () {
  'use strict';

  var ORDER = ['bookworm', 'rescatadoros', 'doros', 'oopsmeinfecto', 'cursorrotator', 'portfolio'];
  var ICONS = { bookworm: '▣', rescatadoros: '◈', doros: '▲', oopsmeinfecto: '◇', cursorrotator: '◉', portfolio: '◎' };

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

  var NEAR_R = 18;
  var SIDE = [4.6, -5.0, 3.8, -4.4, 5.2, -3.6];
  var UP = [1.6, 2.4, 1.2, 2.0, 1.4, 2.2];
  var DEPTH = [1.5, 3.0, 0.5, 2.5, 1.0, -1.0];

  var canvas = document.getElementById('c');
  var panelsEl = document.getElementById('ocean-panels');
  var cross = document.getElementById('ocean-crosshair');
  var hint = document.getElementById('ocean-hint');
  var intro = document.getElementById('ocean-intro');
  var btnEnter = document.getElementById('ocean-enter');
  var projBtn = document.getElementById('ocean-projects-btn');

  var miniWrap = document.getElementById('ocean-minimap-wrap');
  var miniCanvas = document.getElementById('ocean-minimap');
  var miniCtx = miniCanvas ? miniCanvas.getContext('2d') : null;
  var MINI = 156, MINI_RANGE = 110;
  var miniReady = false;

  var cardBack = document.getElementById('ocean-card-backdrop');
  var cardMedia = document.getElementById('ocean-card-media');
  var cardKicker = document.getElementById('ocean-card-kicker');
  var cardTitle = document.getElementById('ocean-card-title');
  var cardCode = document.getElementById('ocean-card-code');
  var cardRows = document.getElementById('ocean-card-rows');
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

  var panels = [];
  var anchors = null;
  var panelAnchors = null;
  var targetIndex = -1;
  var nearTarget = -1;
  var cardOpen = false;
  var listOpen = false;
  var flashMsg = '';
  var flashUntil = 0;
  var lastProject = null;
  var lastProjectIndex = -1;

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

  /* ── Idioma ──────────────────────────────────────────────────────── */
  function applyOceanLang() {
    document.documentElement.lang = lang;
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

  /* ── Paneles de vista previa ─────────────────────────────────────── */
  function mediaForPanel(p) {
    var m = p && p.media;
    if (m && m.type === 'video' && m.src) {
      return '<video muted loop playsinline autoplay preload="metadata" poster="' + esc(m.poster || '') + '"><source src="' + esc(m.src) + '" type="video/mp4"></video>';
    }
    if (m && m.type === 'image' && m.src) {
      return '<img src="' + esc(m.src) + '" alt="" loading="lazy">';
    }
    return '<div class="ocean-panel__ph"><b>' + esc(initials(p ? p.name : '')) + '</b><span>preview</span></div>';
  }

  ORDER.forEach(function (id, i) {
    var p = byId(id);
    var panel = document.createElement('div');
    panel.className = 'ocean-panel';
    panel.setAttribute('data-index', String(i));
    panel.innerHTML = '<div class="ocean-panel__media">' + mediaForPanel(p) + '</div>' +
      '<div class="ocean-panel__cap"><span>' + esc(p ? p.name : id) + '</span><i>' + pad(i + 1) + '</i></div>';
    panel.addEventListener('click', function (ev) {
      ev.stopPropagation();
      openProject(i, false);
    });
    panelsEl.appendChild(panel);
    panels.push({ el: panel, index: i, anchor: null });
  });

  function ensureAnchors() {
    var O = window.__ocean;
    if (!O || !O.POSES || !O.F) return false;
    if (anchors) return true;
    var P = O.POSES;
    anchors = [];
    panelAnchors = [];
    for (var i = 0; i < ORDER.length; i++) {
      var p = P[i];
      if (!p) { anchors.push(null); panelAnchors.push(null); continue; }
      var dx = p[3] - p[0], dy = p[4] - p[1], dz = p[5] - p[2];
      var L = hypot(dx, dy, dz) || 1;
      var fx = dx / L, fy = dy / L, fz = dz / L;
      var rl = hypot(fz, 0, fx) || 1;
      var rx = fz / rl, rz = -fx / rl;
      var dist = 11 + (i % 3) * 1.5;
      var ax = p[0] + fx * dist, ay = p[1] + fy * dist + 1.0, az = p[2] + fz * dist;
      anchors.push({ x: ax, y: ay, z: az });
      panelAnchors.push({
        x: ax + rx * SIDE[i] + fx * DEPTH[i],
        y: ay + UP[i],
        z: az + rz * SIDE[i] + fz * DEPTH[i]
      });
    }
    for (var k = 0; k < panels.length; k++) panels[k].anchor = panelAnchors[k];
    return true;
  }

  function projectPoint(a, O) {
    var F = O.F;
    var cx = F[O.CX], cy = F[O.CY], cz = F[O.CZ];
    var rx = F[O.RX], rz = F[O.RZ];
    var ux = F[O.UX], uy = F[O.UY], uz = F[O.UZ];
    var fx = F[O.FX], fy = F[O.FY], fz = F[O.FZ];
    var X = a.x - cx, Y = a.y - cy, Z = a.z - cz;
    var w = fx * X + fy * Y + fz * Z;
    if (w <= 0.6) return null;
    var cw = canvas.clientWidth || window.innerWidth;
    var ch = canvas.clientHeight || window.innerHeight;
    var asp = cw / ch;
    var TANH = O.TANH || 0.6;
    var sx = 1 / (TANH * asp), sy = 1 / TANH;
    var ndcx = sx * (rx * X + rz * Z) / w;
    var ndcy = sy * (ux * X + uy * Y + uz * Z) / w;
    if (ndcx < -1.25 || ndcx > 1.25 || ndcy < -1.25 || ndcy > 1.25) return null;
    return {
      x: (ndcx * 0.5 + 0.5) * cw,
      y: (0.5 - ndcy * 0.5) * ch,
      w: w,
      cw: cw,
      ch: ch,
      dist: hypot(X, Y, Z)
    };
  }

  function distTo(i) {
    var O = window.__ocean;
    if (!O || !anchors || !anchors[i]) return Infinity;
    var a = anchors[i], F = O.F;
    return hypot(a.x - F[O.CX], a.y - F[O.CY], a.z - F[O.CZ]);
  }

  function hideAll() {
    panelsEl.style.display = 'none';
    cross.style.display = 'none';
    if (miniWrap) miniWrap.style.display = 'none';
    hint.classList.remove('is-on');
    targetIndex = -1;
    nearTarget = -1;
    for (var k = 0; k < panels.length; k++) panels[k].el.classList.add('is-oculto');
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
    panelsEl.style.display = 'block';
    cross.style.display = 'block';
    if (miniWrap) miniWrap.style.display = 'block';

    var best = -1, bestD = Infinity, bestNear = false, bestDist = 0;
    var nearIdx = -1, nearD = Infinity;
    for (var i = 0; i < anchors.length; i++) {
      var r = anchors[i] ? projectPoint(anchors[i], O) : null;
      if (!r) continue;
      var near = r.dist <= NEAR_R;
      var dmx = r.x - fw / 2, dmy = r.y - fh / 2;
      var d = Math.sqrt(dmx * dmx + dmy * dmy);
      if (d < Math.min(fw, fh) * 0.23 && d < bestD) {
        bestD = d; best = i; bestNear = near; bestDist = r.dist;
      }
      if (near && d < nearD) { nearD = d; nearIdx = i; }
    }
    targetIndex = (best >= 0 && bestNear) ? best : -1;
    nearTarget = nearIdx;

    /* Solo recuadros de vista previa: sin burbujas circulares. */
    var TANH = O.TANH || 0.6;
    for (var q = 0; q < panels.length; q++) {
      var pn = panels[q];
      var cerca = distTo(pn.index) <= NEAR_R;
      var pr = (cerca && pn.anchor) ? projectPoint(pn.anchor, O) : null;
      if (!cerca || !pr) {
        pn.el.classList.add('is-oculto');
        continue;
      }
      pn.el.classList.remove('is-oculto');
      var wpx = Math.max(150, Math.min(300, 3.6 * (fh * 0.5) / (TANH * pr.w)));
      pn.el.style.left = pr.x + 'px';
      pn.el.style.top = pr.y + 'px';
      pn.el.style.width = wpx + 'px';
    }

    if (performance.now() < flashUntil) {
      hint.textContent = flashMsg;
      hint.classList.add('is-on');
    } else if (best >= 0) {
      var tpl = bestNear ? tO('hintOpen', '{name} · {dist} m · left click / F / Enter') : tO('hintApproach', 'Get closer to {name} · {dist} m');
      hint.textContent = fmt(tpl, { name: nameOf(best), dist: Math.round(bestDist), r: NEAR_R });
      hint.classList.add('is-on');
    } else if (nearIdx >= 0) {
      hint.textContent = fmt(tO('hintNear', 'Project nearby: {name}'), { name: nameOf(nearIdx) });
      hint.classList.add('is-on');
    } else {
      hint.classList.remove('is-on');
    }

    drawMinimap(O);
  }

  /* ── Minimapa ────────────────────────────────────────────────────── */
  function initMini() {
    if (!miniCanvas || !miniCtx) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    miniCanvas.width = Math.round(MINI * dpr);
    miniCanvas.height = Math.round(MINI * dpr);
    miniCanvas.style.width = MINI + 'px';
    miniCanvas.style.height = MINI + 'px';
    miniCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    miniReady = true;
  }
  function drawMinimap(O) {
    if (!miniReady || !miniCtx || !anchors) return;
    var ctx = miniCtx, s = MINI, c = s / 2, pad = 12, scale = (c - pad) / MINI_RANGE;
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

    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i]; if (!a) continue;
      var dx = a.x - px, dz = a.z - pz;
      if (hypot(dx, dz) > MINI_RANGE) continue;
      var mx = c + dx * scale, my = c + dz * scale;
      var near = hypot(a.x - px, a.y - F[O.CY], a.z - pz) <= NEAR_R;
      ctx.beginPath(); ctx.arc(mx, my, near ? 4.4 : 3, 0, Math.PI * 2);
      ctx.fillStyle = near ? PAL.light : PAL.line;
      ctx.fill();
      if (i === targetIndex) {
        ctx.beginPath(); ctx.arc(mx, my, 8, 0, Math.PI * 2);
        ctx.strokeStyle = PAL.light; ctx.lineWidth = 1.4; ctx.stroke();
      }
      ctx.fillStyle = PAL.light;
      ctx.font = '600 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), mx, my - 9);
    }
    ctx.restore();

    ctx.save();
    ctx.translate(c, c); ctx.rotate(yaw);
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 7); ctx.lineTo(0, 3.5); ctx.lineTo(-6, 7); ctx.closePath();
    ctx.fillStyle = PAL.light; ctx.fill();
    ctx.strokeStyle = PAL.accent; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();

    ctx.fillStyle = PAL.bgDark;
    ctx.font = '600 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('N', c, 12);
  }

  /* ── Ficha de proyecto estilo NieR ───────────────────────────────── */
  function mediaHtml(p) {
    var m = p.media;
    if (m && m.type === 'video' && m.src) {
      return '<video autoplay muted loop playsinline preload="metadata" poster="' + esc(m.poster || '') + '"><source src="' + esc(m.src) + '" type="video/mp4"></video>';
    }
    if (m && m.type === 'image' && m.src) {
      return '<img src="' + esc(m.src) + '" alt="Captura de ' + esc(p.name) + '" loading="lazy">';
    }
    return '<div class="ocean-card__ph"><b>' + esc(initials(p.name)) + '</b><span>Gameplay · captura pendiente</span></div>';
  }

  function buildCard(p, index) {
    lastProject = p; lastProjectIndex = index;
    cardMedia.innerHTML = mediaHtml(p) + '<span class="ocean-card__media-index">' + pad(index + 1) + '</span>';

    cardKicker.textContent = (p.year || '') + ' · ' + pField(p, 'status', p.status || '');
    cardTitle.textContent = p.name;
    cardCode.textContent = 'No. ' + pad(index + 1);

    var group = p.group === 'juegos' ? tUI('navGames', 'VIDEOJUEGOS') : tUI('navCreations', 'CREACIONES');
    cardRows.innerHTML =
      '<div class="ocean-card__row"><dt>GROUP</dt><dd>' + esc(group) + '</dd></div>' +
      '<div class="ocean-card__row"><dt>YEAR</dt><dd>' + esc(p.year || '') + '</dd></div>' +
      '<div class="ocean-card__row"><dt>ENGINE</dt><dd>' + esc(p.engine || '') + '</dd></div>';

    cardSummary.textContent = pField(p, 'summary', p.summary || '');
    if (cardDesc) cardDesc.style.display = 'none';
    if (cardTechLabel) cardTechLabel.textContent = tUI('techLabel', 'TECNOLOGÍAS');
    cardTags.innerHTML = (p.tags || []).slice(0, 6).map(function (tag) {
      return '<span>' + esc(tag) + '</span>';
    }).join('');

    var links = p.links || {};
    var repo = links.repo ? '<a class="ocean-card__btn" href="' + esc(links.repo) + '" target="_blank" rel="noopener noreferrer">↗ ' + esc(tUI('sceneRepo', 'Repositorio')) + '</a>' : '';
    cardActions.innerHTML = repo + '<button class="ocean-card__btn ocean-card__btn--ghost" type="button" id="ocean-resume">↺ ' + esc(tO('resume', 'Seguir explorando')) + '</button>';
    var resume = document.getElementById('ocean-resume');
    if (resume) resume.addEventListener('click', resumeDive);

    if (cardSelect && I18N) cardSelect.textContent = tUI('modalSelect', 'Select item.');
    if (cardBackLabel && I18N) cardBackLabel.textContent = tUI('modalBack', 'Back');
    if (cardConfirm && I18N) cardConfirm.textContent = tUI('modalConfirm', 'Confirm');

    cardBack.classList.add('is-open');
  }

  function openProject(index, force) {
    var p = byId(ORDER[index]);
    if (!p) return;
    if (!force) {
      var d = distTo(index);
      if (d > NEAR_R) {
        flash(fmt(tO('hintFar', 'Get closer to {name} to open ({dist} m)'), { name: p.name, dist: Math.round(d) }));
        return;
      }
    }
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
    buildCard(p, index);
    cardOpen = true;
    hideAll();
    projBtn.style.display = 'none';
  }
  function closeCard() {
    cardBack.classList.remove('is-open');
    cardOpen = false;
    var vids = cardMedia.querySelectorAll('video');
    for (var i = 0; i < vids.length; i++) { try { vids[i].pause(); } catch (e) {} }
  }
  function resumeDive() {
    closeCard();
    var dive = document.getElementById('d');
    if (dive) dive.click();
  }

  /* ── Lista secundaria ───────────────────────────────────────────── */
  function openList() {
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
    listGrid.innerHTML = ORDER.map(function (id, i) {
      var p = byId(id);
      if (!p) return '';
      return '<button class="ocean-list__item" type="button" data-idx="' + i + '">' +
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
    openProject(Number(btn.getAttribute('data-idx')), true);
  });

  /* ── Eventos ─────────────────────────────────────────────────────── */
  btnEnter.addEventListener('click', function () {
    intro.classList.add('is-hidden');
    var dive = document.getElementById('d');
    if (dive) { try { dive.click(); } catch (e) {} }
  });

  projBtn.addEventListener('click', openList);
  cardClose.addEventListener('click', closeCard);
  listClose.addEventListener('click', closeList);
  cardBack.addEventListener('click', function (e) { if (e.target === cardBack) closeCard(); });
  listBack.addEventListener('click', function (e) { if (e.target === listBack) closeList(); });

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

  document.addEventListener('keydown', function (e) {
    if (cardOpen) {
      if (e.key === 'Escape') { e.preventDefault(); closeCard(); }
      if (e.key === 'Enter') {
        var repo = cardActions.querySelector('a');
        if (repo) { e.preventDefault(); repo.click(); }
      }
      return;
    }
    if (listOpen) { if (e.key === 'Escape') { e.preventDefault(); closeList(); } return; }
    if (introOpen()) {
      if (e.key === 'Enter' || e.code === 'Space') { e.preventDefault(); btnEnter.click(); }
      return;
    }
    var idx = targetIndex >= 0 ? targetIndex : nearTarget;
    if ((e.code === 'KeyF' || e.key === 'Enter') && idx >= 0) {
      e.preventDefault();
      openProject(idx, false);
    }
  });

  applyOceanLang();
  initOceanLang();
  initMini();
  requestAnimationFrame(tick);
})();
