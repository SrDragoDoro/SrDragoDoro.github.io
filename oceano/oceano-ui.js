/* =============================================================================
 * oceano-ui.js — UI del océano
 * · Marcadores anclados a coordenadas 3D del mundo, proyectados con la cámara
 *   real que expone el motor (window.__ocean).
 * · Ficha de proyecto con el estilo del portafolio, construida a partir de
 *   window.GD_DATA.projects (js/data.js) para no duplicar datos.
 * ========================================================================== */
(function () {
  'use strict';

  // Orden de proyectos por viewpoint (teclas 1–6 del océano).
  var ORDER = ['bookworm', 'cloud2026', 'doros', 'oopsmeinfecto', 'cursorrotator', 'portfolio'];
  // Decoración (no es dato del proyecto, solo el icono del orbe).
  var ICONS = { bookworm: '📚', cloud2026: '☁️', doros: '🚀', oopsmeinfecto: '🦠', cursorrotator: '🖱️', portfolio: '🌐' };
  var DIFF = {
    normal: { label: 'NORMAL', color: '#7DF05C' },
    harder: { label: 'HARDER', color: '#FFB020' },
    insane: { label: 'INSANE', color: '#FF4D6D' },
    demon: { label: 'DEMON', color: '#B026FF' }
  };

  var canvas = document.getElementById('c');
  var markersEl = document.getElementById('ocean-markers');
  var cross = document.getElementById('ocean-crosshair');
  var hint = document.getElementById('ocean-hint');
  var intro = document.getElementById('ocean-intro');
  var btnEnter = document.getElementById('ocean-enter');
  var projBtn = document.getElementById('ocean-projects-btn');

  var cardBack = document.getElementById('ocean-card-backdrop');
  var cardMedia = document.getElementById('ocean-card-media');
  var cardKicker = document.getElementById('ocean-card-kicker');
  var cardTitle = document.getElementById('ocean-card-title');
  var cardSummary = document.getElementById('ocean-card-summary');
  var cardNote = document.getElementById('ocean-card-note');
  var cardDiff = document.getElementById('ocean-card-diff');
  var cardBars = document.getElementById('ocean-card-bars');
  var cardTags = document.getElementById('ocean-card-tags');
  var cardActions = document.getElementById('ocean-card-actions');
  var cardClose = document.getElementById('ocean-card-close');

  var listBack = document.getElementById('ocean-list-backdrop');
  var listGrid = document.getElementById('ocean-list-grid');
  var listClose = document.getElementById('ocean-list-close');

  var markers = [];        // { el, index, anchor }
  var anchors = null;
  var targetIndex = -1;
  var cardOpen = false;
  var listOpen = false;

  /* ── Utilidades ──────────────────────────────────────────────────── */
  function projects() { return (window.GD_DATA && window.GD_DATA.projects) || []; }
  function byId(id) {
    var arr = projects();
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function initials(name) { return String(name || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase(); }
  function hasClass(c) { return document.body.classList.contains(c); }
  function introOpen() { return intro && !intro.classList.contains('is-hidden'); }

  /* ── Construcción de los marcadores ──────────────────────────────── */
  ORDER.forEach(function (id, i) {
    var p = byId(id);
    var el = document.createElement('button');
    el.type = 'button';
    el.className = 'ocean-orb';
    el.setAttribute('aria-label', 'Proyecto: ' + (p ? p.name : id));
    el.innerHTML = '<span class="ocean-orb__ico">' + (ICONS[id] || '◆') + '</span>' +
                   '<span class="ocean-orb__name">' + esc(p ? p.name : id) + '</span>';
    el.addEventListener('click', function (ev) { ev.stopPropagation(); openProject(i); });
    markersEl.appendChild(el);
    markers.push({ el: el, index: i, anchor: null });
  });

  /* ── Anclas en el mundo 3D (una por viewpoint) ───────────────────── */
  function ensureAnchors() {
    var O = window.__ocean;
    if (!O || !O.POSES || !O.F) return false;
    if (anchors) return true;
    var P = O.POSES;
    anchors = [];
    for (var i = 0; i < ORDER.length; i++) {
      var p = P[i];
      if (!p) { anchors.push(null); continue; }
      var dx = p[3] - p[0], dy = p[4] - p[1], dz = p[5] - p[2];
      var L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      var dist = 11 + (i % 3) * 1.5;
      anchors.push({ x: p[0] + dx / L * dist, y: p[1] + dy / L * dist + 1.0, z: p[2] + dz / L * dist });
    }
    for (var j = 0; j < markers.length; j++) markers[j].anchor = anchors[j];
    return true;
  }

  /* ── Proyección mundo → pantalla usando la cámara del motor ──────── */
  function project(a, O) {
    var F = O.F;
    var cx = F[O.CX], cy = F[O.CY], cz = F[O.CZ];
    var rx = F[O.RX], rz = F[O.RZ];
    var ux = F[O.UX], uy = F[O.UY], uz = F[O.UZ];
    var fx = F[O.FX], fy = F[O.FY], fz = F[O.FZ];
    var X = a.x - cx, Y = a.y - cy, Z = a.z - cz;
    var w = fx * X + fy * Y + fz * Z;         // profundidad sobre el forward
    if (w <= 0.6) return null;
    var cw = canvas.clientWidth || window.innerWidth;
    var ch = canvas.clientHeight || window.innerHeight;
    var asp = cw / ch;
    var TANH = O.TANH || 0.6;
    var sx = 1 / (TANH * asp), sy = 1 / TANH;
    var ndcx = sx * (rx * X + rz * Z) / w;
    var ndcy = sy * (ux * X + uy * Y + uz * Z) / w;
    if (ndcx < -1.15 || ndcx > 1.15 || ndcy < -1.15 || ndcy > 1.15) return null;
    var px = (ndcx * 0.5 + 0.5) * cw;
    var py = (0.5 - ndcy * 0.5) * ch;
    var size = Math.max(26, Math.min(150, 1.7 * (ch * 0.5) / (TANH * w)));
    return { x: px, y: py, w: w, size: size, cw: cw, ch: ch };
  }

  function hideMarkers() {
    markersEl.style.display = 'none';
    cross.style.display = 'none';
    hint.classList.remove('is-on');
    targetIndex = -1;
    for (var i = 0; i < markers.length; i++) markers[i].el.classList.remove('is-target');
  }

  function tick() {
    requestAnimationFrame(tick);

    var canBrowse = !introOpen() && !cardOpen && !listOpen && !hasClass('p') && (hasClass('g') || hasClass('m'));
    projBtn.style.display = canBrowse ? 'inline-flex' : 'none';

    var inScene = !introOpen() && !cardOpen && !listOpen && hasClass('g');
    if (!inScene || !ensureAnchors()) { hideMarkers(); return; }

    var O = window.__ocean;
    markersEl.style.display = 'block';
    cross.style.display = 'block';

    var best = -1, bestD = Infinity, view = null;
    for (var i = 0; i < markers.length; i++) {
      var m = markers[i];
      var r = m.anchor ? project(m.anchor, O) : null;
      if (!r) { m.el.style.display = 'none'; m.el.classList.remove('is-target'); continue; }
      m.el.style.display = 'flex';
      m.el.style.left = r.x + 'px';
      m.el.style.top = r.y + 'px';
      m.el.style.width = r.size + 'px';
      m.el.style.height = r.size + 'px';
      m.el.style.setProperty('--orb-font', Math.max(9, Math.min(17, r.size * 0.13)) + 'px');
      var dx = r.x - r.cw / 2, dy = r.y - r.ch / 2;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < Math.min(r.cw, r.ch) * 0.13 && d < bestD) { bestD = d; best = i; view = r; }
    }

    targetIndex = best;
    for (var k = 0; k < markers.length; k++) markers[k].el.classList.toggle('is-target', k === best);

    if (best >= 0) {
      var p = byId(ORDER[best]);
      hint.textContent = 'Mira a ' + (p ? p.name : ORDER[best]) + ' · pulsa F o Enter para abrir';
      hint.classList.add('is-on');
    } else {
      hint.classList.remove('is-on');
    }
  }

  /* ── Ficha de proyecto ───────────────────────────────────────────── */
  function faceSvg(key) {
    var open = '<svg viewBox="0 0 64 64" aria-hidden="true">';
    var face = '<circle cx="32" cy="32" r="27" fill="currentColor" fill-opacity=".13" stroke="currentColor" stroke-width="3"/>';
    var close = '</svg>';
    if (key === 'harder') {
      return open + face +
        '<path d="M18 26l8 4M46 26l-8 4" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>' +
        '<circle cx="25" cy="32" r="3.2" fill="currentColor"/><circle cx="39" cy="32" r="3.2" fill="currentColor"/>' +
        '<rect x="21" y="39" width="22" height="9" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.6"/>' +
        '<path d="M28 39v9M37 39v9" stroke="currentColor" stroke-width="1.8"/>' + close;
    }
    if (key === 'insane') {
      return open + face +
        '<circle cx="24" cy="29" r="5.5" fill="none" stroke="currentColor" stroke-width="2.6"/>' +
        '<circle cx="40" cy="29" r="5.5" fill="none" stroke="currentColor" stroke-width="2.6"/>' +
        '<circle cx="24" cy="30" r="1.8" fill="currentColor"/><circle cx="40" cy="30" r="1.8" fill="currentColor"/>' +
        '<path d="M20 40l6 3 6-4 6 4 6-3v5l-6 4-6-3-6 3-6-4z" fill="currentColor"/>' + close;
    }
    if (key === 'demon') {
      return open + face +
        '<path d="M14 13l9 12M50 13l-9 12" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>' +
        '<path d="M18 29l9 4-9 3zM46 29l-9 4 9 3z" fill="currentColor"/>' +
        '<path d="M19 43l5-4 5 4 5-4 5 4 5-4 5 4-4 6H24z" fill="currentColor"/>' + close;
    }
    return open + face +
      '<circle cx="24" cy="29" r="3.6" fill="currentColor"/><circle cx="40" cy="29" r="3.6" fill="currentColor"/>' +
      '<path d="M22 38c3 5 7 7 10 7s7-2 10-7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>' + close;
  }

  function mediaHtml(p) {
    var m = p.media;
    if (m && m.type === 'video') {
      return '<video autoplay muted loop playsinline preload="metadata" poster="' + esc(m.poster || '') + '">' +
             '<source src="' + esc(m.src) + '" type="video/mp4"></video>';
    }
    if (m && m.type === 'image') {
      return '<img src="' + esc(m.src) + '" alt="Captura de ' + esc(p.name) + '" loading="lazy">';
    }
    return '<div class="ocean-card__ph"><b>' + esc(initials(p.name)) + '</b><span>Gameplay · captura pendiente</span></div>';
  }

  function buildCard(p, index) {
    var accent = p.accent || '#ff3b30';
    var card = document.getElementById('ocean-card');
    card.style.setProperty('--accent', accent);

    cardMedia.innerHTML =
      '<span class="ocean-card__badge">' + pad(index + 1) + '</span>' +
      mediaHtml(p) +
      '<span class="ocean-card__engine">' + esc(p.engine) + '</span>';

    cardKicker.textContent = 'NIVEL ' + pad(index + 1) + ' · ' + (p.year || '') + ' · ' + (p.status || '');
    cardTitle.textContent = p.name;
    cardSummary.textContent = p.summary || '';
    cardNote.textContent = p.difficultyNote || '';
    cardNote.style.display = p.difficultyNote ? '' : 'none';

    var d = DIFF[p.difficulty] || DIFF.normal;
    cardDiff.innerHTML = '<div class="ocean-diff" style="--diff:' + d.color + ';color:' + d.color + '">' +
      faceSvg(p.difficulty) + '<b>' + d.label + '</b></div>';

    cardBars.innerHTML = (p.bars || []).map(function (b) {
      return '<div class="ocean-bar" style="--bar-color:' + accent + ';--value:' + b.value + '%">' +
        '<div class="ocean-bar__top"><span>' + esc(b.label) + '</span><b>' + b.value + '%</b></div>' +
        '<div class="ocean-bar__track"><div class="ocean-bar__fill"></div></div></div>';
    }).join('');

    cardTags.innerHTML = (p.tags || []).map(function (t) {
      return '<li class="ocean-tag">' + esc(t) + '</li>';
    }).join('');

    var links = p.links || {};
    var primary = links.live || links.repo || '#';
    var extra = [];
    if (links.repo && links.repo !== primary) extra.push({ label: 'CÓDIGO', url: links.repo });
    if (links.release) extra.push({ label: 'RELEASE', url: links.release });
    if (links.itch) extra.push({ label: 'ITCH.IO', url: links.itch });
    if (links.live && links.live !== primary) extra.push({ label: 'VER EN VIVO', url: links.live });

    var html = '<a class="ocean-play" href="' + esc(primary) + '" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">▶</span> PLAY / VER CÓDIGO</a>';
    if (extra.length) {
      html += '<div class="ocean-card__links">' + extra.map(function (l) {
        return '<a class="ocean-link" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + ' ↗</a>';
      }).join('') + '<button class="ocean-resume" type="button" id="ocean-resume">↺ Seguir explorando</button></div>';
    } else {
      html += '<div class="ocean-card__links"><button class="ocean-resume" type="button" id="ocean-resume">↺ Seguir explorando</button></div>';
    }
    cardActions.innerHTML = html;
    var resume = document.getElementById('ocean-resume');
    if (resume) resume.addEventListener('click', resumeDive);

    cardBack.classList.add('is-open');
  }

  function openProject(index) {
    var p = byId(ORDER[index]);
    if (!p) return;
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (_) {} }
    buildCard(p, index);
    cardOpen = true;
    hideMarkers();
    projBtn.style.display = 'none';
  }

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

  /* ── Lista de proyectos ──────────────────────────────────────────── */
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
    openProject(idx);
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
      openProject(targetIndex);
    }
  });

  requestAnimationFrame(tick);
})();
