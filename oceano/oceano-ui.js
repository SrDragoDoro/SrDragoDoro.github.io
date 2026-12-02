/* =============================================================================
 * oceano-ui.js — UI del océano
 * · Marcadores y paneles de vista previa ANCLADOS al mundo 3D, proyectados con
 *   la cámara real expuesta por el motor (window.__ocean).
 * · Acceso por PROXIMIDAD: solo se puede abrir un proyecto si estás cerca.
 * · Minimapa HUD con posición/orientación del jugador y proyectos.
 * · Ficha rica reutilizando window.GD_DATA.projects (js/data.js).
 * ========================================================================== */
(function () {
  'use strict';

  var ORDER = ['bookworm', 'cloud2026', 'doros', 'oopsmeinfecto', 'cursorrotator', 'portfolio'];
  var ICONS = { bookworm: '📚', cloud2026: '☁️', doros: '🚀', oopsmeinfecto: '🦠', cursorrotator: '🖱️', portfolio: '🌐' };
  var DIFF = {
    normal: { label: 'NORMAL', color: '#7DF05C' },
    harder: { label: 'HARDER', color: '#FFB020' },
    insane: { label: 'INSANE', color: '#FF4D6D' },
    demon: { label: 'DEMON', color: '#B026FF' }
  };

  var NEAR_R = 18;                       // radio de proximidad (unidades del mundo)
  var SIDE = [4.6, -5.0, 3.8, -4.4, 5.2, -3.6];   // desplazamiento lateral del panel
  var UP = [1.6, 2.4, 1.2, 2.0, 1.4, 2.2];        // altura del panel
  var DEPTH = [1.5, 3.0, 0.5, 2.5, 1.0, -1.0];    // profundidad extra del panel

  var canvas = document.getElementById('c');
  var markersEl = document.getElementById('ocean-markers');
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
  var cardSummary = document.getElementById('ocean-card-summary');
  var cardDesc = document.getElementById('ocean-card-desc');
  var cardNote = document.getElementById('ocean-card-note');
  var cardPatterns = document.getElementById('ocean-card-patterns');
  var cardDiff = document.getElementById('ocean-card-diff');
  var cardBars = document.getElementById('ocean-card-bars');
  var cardTags = document.getElementById('ocean-card-tags');
  var cardActions = document.getElementById('ocean-card-actions');
  var cardClose = document.getElementById('ocean-card-close');

  var listBack = document.getElementById('ocean-list-backdrop');
  var listGrid = document.getElementById('ocean-list-grid');
  var listClose = document.getElementById('ocean-list-close');

  var markers = [];
  var panels = [];
  var anchors = null;
  var panelAnchors = null;
  var targetIndex = -1;
  var cardOpen = false;
  var listOpen = false;
  var flashMsg = '';
  var flashUntil = 0;

  /* ── Utilidades ──────────────────────────────────────────────────── */
  function projects() { return (window.GD_DATA && window.GD_DATA.projects) || []; }
  function byId(id) {
    var arr = projects();
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }
  function nameOf(i) { var p = byId(ORDER[i]); return p ? p.name : ORDER[i]; }
  function accentOf(i) { var p = byId(ORDER[i]); return (p && p.accent) || '#14a9c4'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function initials(name) { return String(name || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase(); }
  function hasClass(c) { return document.body.classList.contains(c); }
  function introOpen() { return intro && !intro.classList.contains('is-hidden'); }
  function hypot(a, b, c) { return Math.sqrt(a * a + (b || 0) * (b || 0) + (c || 0) * (c || 0)); }
  function flash(msg) { flashMsg = msg; flashUntil = performance.now() + 1900; }

  /* ── Construcción de orbes y paneles ─────────────────────────────── */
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

    // orbe interactivo
    var el = document.createElement('button');
    el.type = 'button';
    el.className = 'ocean-orb';
    el.setAttribute('aria-label', 'Proyecto: ' + (p ? p.name : id));
    el.innerHTML = '<span class="ocean-orb__ico">' + (ICONS[id] || '◆') + '</span>' +
                   '<span class="ocean-orb__name">' + esc(p ? p.name : id) + '</span>';
    el.addEventListener('click', function (ev) { ev.stopPropagation(); tryOpenWorld(i); });
    markersEl.appendChild(el);
    markers.push({ el: el, index: i, anchor: null });

    // panel flotante de vista previa
    var panel = document.createElement('div');
    panel.className = 'ocean-panel';
    panel.style.setProperty('--panel-accent', accentOf(i));
    panel.innerHTML = '<div class="ocean-panel__media">' + mediaForPanel(p) + '</div>' +
      '<div class="ocean-panel__cap"><span>' + esc(p ? p.name : id) + '</span><i>' + pad(i + 1) + '</i></div>';
    panelsEl.appendChild(panel);
    panels.push({ el: panel, index: i, anchor: null });
  });

  /* ── Anclas en el mundo 3D ───────────────────────────────────────── */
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
      // derecha horizontal = rotar forward 90° sobre Y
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
    for (var j = 0; j < markers.length; j++) markers[j].anchor = anchors[j];
    for (var k = 0; k < panels.length; k++) panels[k].anchor = panelAnchors[k];
    return true;
  }

  /* ── Proyección mundo → pantalla ─────────────────────────────────── */
  function project(a, O) {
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
    if (ndcx < -1.2 || ndcx > 1.2 || ndcy < -1.2 || ndcy > 1.2) return null;
    var px = (ndcx * 0.5 + 0.5) * cw;
    var py = (0.5 - ndcy * 0.5) * ch;
    var size = Math.max(26, Math.min(150, 1.7 * (ch * 0.5) / (TANH * w)));
    return { x: px, y: py, w: w, size: size, cw: cw, ch: ch, dist: hypot(X, Y, Z) };
  }

  function distTo(i) {
    var O = window.__ocean;
    if (!O || !anchors || !anchors[i]) return Infinity;
    var a = anchors[i], F = O.F;
    return hypot(a.x - F[O.CX], a.y - F[O.CY], a.z - F[O.CZ]);
  }

  function hideAll() {
    markersEl.style.display = 'none';
    panelsEl.style.display = 'none';
    cross.style.display = 'none';
    if (miniWrap) miniWrap.style.display = 'none';
    hint.classList.remove('is-on');
    targetIndex = -1;
    for (var i = 0; i < markers.length; i++) markers[i].el.classList.remove('is-target', 'is-near', 'is-far');
    for (var k = 0; k < panels.length; k++) panels[k].el.style.display = 'none';
  }

  /* ── Bucle principal de la UI ────────────────────────────────────── */
  function tick() {
    requestAnimationFrame(tick);

    var canBrowse = !introOpen() && !cardOpen && !listOpen && !hasClass('p') && (hasClass('g') || hasClass('m'));
    projBtn.style.display = canBrowse ? 'inline-flex' : 'none';

    var inScene = !introOpen() && !cardOpen && !listOpen && hasClass('g');
    if (!inScene || !ensureAnchors()) { hideAll(); return; }

    var O = window.__ocean;
    var fw = canvas.clientWidth || window.innerWidth;
    var fh = canvas.clientHeight || window.innerHeight;
    markersEl.style.display = 'block';
    panelsEl.style.display = 'block';
    cross.style.display = 'block';
    if (miniWrap) miniWrap.style.display = 'block';

    // ── Orbes
    var best = -1, bestD = Infinity, bestNear = false, bestDist = 0;
    var nearIdx = -1, nearD = Infinity;
    for (var i = 0; i < markers.length; i++) {
      var m = markers[i];
      var r = m.anchor ? project(m.anchor, O) : null;
      if (!r) { m.el.style.display = 'none'; m.el.classList.remove('is-target', 'is-near', 'is-far'); continue; }
      var near = r.dist <= NEAR_R;
      m.el.style.display = 'flex';
      m.el.style.left = r.x + 'px';
      m.el.style.top = r.y + 'px';
      m.el.style.width = r.size + 'px';
      m.el.style.height = r.size + 'px';
      m.el.style.setProperty('--orb-font', Math.max(9, Math.min(17, r.size * 0.13)) + 'px');
      m.el.classList.toggle('is-near', near);
      m.el.classList.toggle('is-far', !near);
      var dmx = r.x - fw / 2, dmy = r.y - fh / 2, d = Math.sqrt(dmx * dmx + dmy * dmy);
      if (d < Math.min(fw, fh) * 0.13 && d < bestD) { bestD = d; best = i; bestNear = near; bestDist = r.dist; }
      if (near && d < nearD) { nearD = d; nearIdx = i; }
    }

    targetIndex = (best >= 0 && bestNear) ? best : -1;
    for (var k = 0; k < markers.length; k++) markers[k].el.classList.toggle('is-target', k === best);

    // ── Hint contextual (con prioridad al mensaje efímero)
    if (performance.now() < flashUntil) {
      hint.textContent = flashMsg; hint.classList.add('is-on');
    } else if (best >= 0) {
      if (bestNear) {
        hint.textContent = nameOf(best) + ' · a ' + Math.round(bestDist) + ' m · pulsa F o Enter para abrir';
      } else {
        hint.textContent = 'Acércate a ' + nameOf(best) + ' · a ' + Math.round(bestDist) + ' m (radio ' + NEAR_R + ' m)';
      }
      hint.classList.add('is-on');
    } else if (nearIdx >= 0) {
      hint.textContent = 'Proyecto cerca: ' + nameOf(nearIdx) + ' · míralo para abrir';
      hint.classList.add('is-on');
    } else {
      hint.classList.remove('is-on');
    }

    // ── Paneles flotantes de vista previa
    var TANH = O.TANH || 0.6;
    var safe = Math.min(fw, fh) * 0.16;
    for (var q = 0; q < panels.length; q++) {
      var pn = panels[q];
      var pr = pn.anchor ? project(pn.anchor, O) : null;
      if (!pr) { pn.el.style.display = 'none'; continue; }
      var wpx = Math.max(110, Math.min(260, 3.2 * (fh * 0.5) / (TANH * pr.w)));
      pn.el.style.display = 'block';
      pn.el.style.left = pr.x + 'px';
      pn.el.style.top = pr.y + 'px';
      pn.el.style.width = wpx + 'px';
      var pcx = pr.x - fw / 2, pcy = pr.y - fh / 2;
      var centerDist = Math.sqrt(pcx * pcx + pcy * pcy);
      pn.el.classList.toggle('is-dim', centerDist < safe || pr.w > 55);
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
    ctx.fillStyle = 'rgba(3,19,28,0.92)'; ctx.fill();
    ctx.strokeStyle = 'rgba(20,169,196,0.55)'; ctx.lineWidth = 1; ctx.stroke();

    ctx.save();
    ctx.beginPath(); ctx.arc(c, c, c - 2, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = 'rgba(127,243,255,0.12)';
    [MINI_RANGE / 3, MINI_RANGE * 2 / 3, MINI_RANGE].forEach(function (rr) {
      ctx.beginPath(); ctx.arc(c, c, rr * scale, 0, Math.PI * 2); ctx.stroke();
    });

    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i]; if (!a) continue;
      var dx = a.x - px, dz = a.z - pz;
      if (hypot(dx, dz) > MINI_RANGE) continue;
      var mx = c + dx * scale, my = c + dz * scale;
      var near = hypot(a.x - px, a.y - F[O.CY], a.z - pz) <= NEAR_R;
      ctx.beginPath(); ctx.arc(mx, my, near ? 4.6 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = accentOf(i); ctx.globalAlpha = near ? 1 : 0.78; ctx.fill(); ctx.globalAlpha = 1;
      if (i === targetIndex) {
        ctx.beginPath(); ctx.arc(mx, my, 8, 0, Math.PI * 2);
        ctx.strokeStyle = '#7ff3ff'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.fillStyle = '#eafcff'; ctx.font = '700 7px "JetBrains Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), mx, my - 8);
    }
    ctx.restore();

    // flecha del jugador
    ctx.save();
    ctx.translate(c, c); ctx.rotate(yaw);
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 7); ctx.lineTo(0, 3.5); ctx.lineTo(-6, 7); ctx.closePath();
    ctx.fillStyle = '#f7ede8'; ctx.fill();
    ctx.strokeStyle = '#e10600'; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#8fbccb'; ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('N', c, 12);
  }

  /* ── Ficha de proyecto ───────────────────────────────────────────── */
  function faceSvg(key) {
    var open = '<svg viewBox="0 0 64 64" aria-hidden="true">';
    var face = '<circle cx="32" cy="32" r="27" fill="currentColor" fill-opacity=".13" stroke="currentColor" stroke-width="3"/>';
    var close = '</svg>';
    if (key === 'harder') {
      return open + face + '<path d="M18 26l8 4M46 26l-8 4" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>' +
        '<circle cx="25" cy="32" r="3.2" fill="currentColor"/><circle cx="39" cy="32" r="3.2" fill="currentColor"/>' +
        '<rect x="21" y="39" width="22" height="9" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.6"/>' + close;
    }
    if (key === 'insane') {
      return open + face + '<circle cx="24" cy="29" r="5.5" fill="none" stroke="currentColor" stroke-width="2.6"/>' +
        '<circle cx="40" cy="29" r="5.5" fill="none" stroke="currentColor" stroke-width="2.6"/>' +
        '<circle cx="24" cy="30" r="1.8" fill="currentColor"/><circle cx="40" cy="30" r="1.8" fill="currentColor"/>' +
        '<path d="M20 40l6 3 6-4 6 4 6-3v5l-6 4-6-3-6 3-6-4z" fill="currentColor"/>' + close;
    }
    if (key === 'demon') {
      return open + face + '<path d="M14 13l9 12M50 13l-9 12" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>' +
        '<path d="M18 29l9 4-9 3zM46 29l-9 4 9 3z" fill="currentColor"/>' +
        '<path d="M19 43l5-4 5 4 5-4 5 4 5-4 5 4-4 6H24z" fill="currentColor"/>' + close;
    }
    return open + face + '<circle cx="24" cy="29" r="3.6" fill="currentColor"/><circle cx="40" cy="29" r="3.6" fill="currentColor"/>' +
      '<path d="M22 38c3 5 7 7 10 7s7-2 10-7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>' + close;
  }

  function mediaHtml(p) {
    var m = p.media;
    if (m && m.type === 'video') {
      return '<video autoplay muted loop playsinline preload="metadata" poster="' + esc(m.poster || '') + '"><source src="' + esc(m.src) + '" type="video/mp4"></video>';
    }
    if (m && m.type === 'image') {
      return '<img src="' + esc(m.src) + '" alt="Captura de ' + esc(p.name) + '" loading="lazy">';
    }
    return '<div class="ocean-card__ph"><b>' + esc(initials(p.name)) + '</b><span>Gameplay · captura pendiente</span></div>';
  }

  function buildCard(p, index) {
    var accent = p.accent || '#ff3b30';
    document.getElementById('ocean-card').style.setProperty('--accent', accent);

    cardMedia.innerHTML = '<span class="ocean-card__badge">' + pad(index + 1) + '</span>' +
      mediaHtml(p) + '<span class="ocean-card__engine">' + esc(p.engine) + '</span>';

    cardKicker.textContent = 'NIVEL ' + pad(index + 1) + ' · ' + (p.year || '') + ' · ' + (p.status || '');
    cardTitle.textContent = p.name;
    cardSummary.textContent = p.summary || '';
    cardDesc.textContent = p.description || '';
    cardDesc.style.display = p.description ? '' : 'none';
    cardNote.textContent = p.difficultyNote || '';
    cardNote.style.display = p.difficultyNote ? '' : 'none';

    cardPatterns.innerHTML = (p.patterns || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');

    var d = DIFF[p.difficulty] || DIFF.normal;
    cardDiff.innerHTML = '<div class="ocean-diff" style="--diff:' + d.color + ';color:' + d.color + '">' +
      faceSvg(p.difficulty) + '<b>' + d.label + '</b></div>';

    cardBars.innerHTML = (p.bars || []).map(function (b) {
      return '<div class="ocean-bar" style="--bar-color:' + accent + ';--value:' + b.value + '%">' +
        '<div class="ocean-bar__top"><span>' + esc(b.label) + '</span><b>' + b.value + '%</b></div>' +
        '<div class="ocean-bar__track"><div class="ocean-bar__fill"></div></div></div>';
    }).join('');

    cardTags.innerHTML = (p.tags || []).map(function (t) { return '<li class="ocean-tag">' + esc(t) + '</li>'; }).join('');

    var links = p.links || {};
    var primary = links.live || links.itch || links.repo || '#';
    var extra = [];
    if (links.repo && links.repo !== primary) extra.push({ label: 'CÓDIGO', url: links.repo });
    if (links.release) extra.push({ label: 'RELEASE', url: links.release });
    if (links.itch && links.itch !== primary) extra.push({ label: 'ITCH.IO', url: links.itch });
    if (links.live && links.live !== primary) extra.push({ label: 'VER EN VIVO', url: links.live });

    var html = '<a class="ocean-play" href="' + esc(primary) + '" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">▶</span> PLAY / VER CÓDIGO</a>';
    html += '<div class="ocean-card__links">' + extra.map(function (l) {
      return '<a class="ocean-link" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + ' ↗</a>';
    }).join('') + '<button class="ocean-resume" type="button" id="ocean-resume">↺ Seguir explorando</button></div>';
    cardActions.innerHTML = html;
    var resume = document.getElementById('ocean-resume');
    if (resume) resume.addEventListener('click', resumeDive);

    cardBack.classList.add('is-open');
  }

  function openProject(index, force) {
    var p = byId(ORDER[index]);
    if (!p) return;
    if (!force) {
      var d = distTo(index);
      if (d > NEAR_R) { flash('Acércate a ' + (p.name) + ' para abrir (a ' + Math.round(d) + ' m)'); return; }
    }
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (_) {} }
    buildCard(p, index);
    cardOpen = true;
    hideAll();
    projBtn.style.display = 'none';
  }

  function tryOpenWorld(index) { openProject(index, false); }

  function closeCard() {
    cardBack.classList.remove('is-open');
    cardOpen = false;
    var vids = cardMedia.querySelectorAll('video');
    for (var i = 0; i < vids.length; i++) { try { vids[i].pause(); } catch (_) {} }
  }

  function resumeDive() {
    closeCard();
    var dive = document.getElementById('d');
    if (dive) dive.click();
  }

  /* ── Lista de proyectos (índice secundario) ──────────────────────── */
  function openList() {
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (_) {} }
    listGrid.innerHTML = ORDER.map(function (id, i) {
      var p = byId(id);
      if (!p) return '';
      return '<button class="ocean-list__item" type="button" data-idx="' + i + '" style="--accent:' + (p.accent || '#ff3b30') + '">' +
        '<span class="ico">' + (ICONS[id] || '◆') + '</span>' +
        '<span><span>' + esc(p.name) + '</span><small>' + esc(p.engine) + '</small></span></button>';
    }).join('');
    listBack.classList.add('is-open');
    listOpen = true;
    projBtn.style.display = 'none';
  }
  function closeList() { listBack.classList.remove('is-open'); listOpen = false; }

  listGrid.addEventListener('click', function (ev) {
    var btn = ev.target.closest ? ev.target.closest('[data-idx]') : null;
    if (!btn) return;
    var idx = Number(btn.getAttribute('data-idx'));
    closeList();
    openProject(idx, true); // el índice es un acceso secundario explícito
  });

  /* ── Eventos ─────────────────────────────────────────────────────── */
  btnEnter.addEventListener('click', function () {
    intro.classList.add('is-hidden');
    var dive = document.getElementById('d');
    if (dive) { try { dive.click(); } catch (_) {} }
  });

  projBtn.addEventListener('click', openList);
  cardClose.addEventListener('click', closeCard);
  listClose.addEventListener('click', closeList);
  cardBack.addEventListener('click', function (e) { if (e.target === cardBack) closeCard(); });
  listBack.addEventListener('click', function (e) { if (e.target === listBack) closeList(); });

  document.addEventListener('keydown', function (e) {
    if (cardOpen) { if (e.key === 'Escape') { e.preventDefault(); closeCard(); } return; }
    if (listOpen) { if (e.key === 'Escape') { e.preventDefault(); closeList(); } return; }
    if (introOpen()) {
      if (e.key === 'Enter' || e.code === 'Space') { e.preventDefault(); btnEnter.click(); }
      return;
    }
    if ((e.code === 'KeyF' || e.key === 'Enter') && targetIndex >= 0) {
      e.preventDefault();
      openProject(targetIndex, false);
    }
  });

  initMini();
  requestAnimationFrame(tick);
})();
