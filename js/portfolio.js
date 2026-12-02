/* =============================================================================
 * portfolio.js — Portafolio Sr. DragoDoro
 * Renderiza todo desde js/data.js. Sin dependencias externas.
 * · Hero con reel y CTA
 * · Capítulos (Videojuegos / Creaciones) y tarjetas
 * · Ficha de proyecto rica (modal)
 * · Sobre mí: perfil, stats, skills y contacto
 * · Nav fija con scroll-spy, reveals, player y utilidades
 * ========================================================================== */
(function () {
  'use strict';

  var DATA = window.GD_DATA || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var DIFF = {
    normal: { label: 'NORMAL', color: '#7DF05C' },
    harder: { label: 'HARDER', color: '#FFB020' },
    insane: { label: 'INSANE', color: '#FF4D6D' },
    demon: { label: 'DEMON', color: '#B026FF' }
  };

  var SKILL_ICONS = {
    csharp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l8 4.6v9.6l-8 4.6-8-4.6V7.2z"/><path d="M9.4 8.6l-1.1 6.8M14.7 8.6l-1.1 6.8M7.8 11.2h7.6M7.4 13.9h7.6"/></svg>',
    cpp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l8 4.6v9.6l-8 4.6-8-4.6V7.2z"/><path d="M9 9.2v5.6M6.2 12h5.6M17 9.2v5.6M14.2 12h5.6"/></svg>',
    unity: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l8 4.4v9.6l-8 4.4-8-4.4V7.2z"/><path d="M4.2 7.3L12 11.6l7.8-4.3M12 11.6v9.6"/></svg>',
    unreal: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 6.8v5.4a4 4 0 008 0V6.8"/><path d="M8 17.2h8"/></svg>',
    godot: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="7" width="15" height="11" rx="5"/><circle cx="9.4" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="14.6" cy="12" r="1.2" fill="currentColor" stroke="none"/><path d="M8 18v2M16 18v2M12 7V4"/></svg>',
    shader: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8.2 16H3.8z"/><path d="M12 3v16M7.2 12h9.6"/></svg>',
    git: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="5" r="2.2"/><circle cx="7" cy="19" r="2.2"/><circle cx="17" cy="9" r="2.2"/><path d="M7 7.2v9.6M17 11.2v1.8c0 3-3 4.2-6 4.2"/></svg>',
    physics: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="2.3"/><ellipse cx="12" cy="12" rx="9" ry="3.8"/><ellipse cx="12" cy="12" rx="3.8" ry="9" transform="rotate(45 12 12)"/></svg>'
  };

  var ACTION_ICONS = {
    cv: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2.8h8l4 4V21H6z"/><path d="M14 2.8V7h4M9 12h6M9 15.5h6"/></svg>',
    github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 19.2c-4 1.2-4-2-5.6-2.5M15 21v-3.4c0-1 .1-1.4-.5-2 2.8-.3 5.6-1.4 5.6-6a4.8 4.8 0 00-1.3-3.3 4.5 4.5 0 00-.1-3.3s-1-.3-3.3 1.3a11.2 11.2 0 00-6 0C6.8 2.7 5.8 3 5.8 3a4.5 4.5 0 00-.1 3.3A4.8 4.8 0 004.4 9.6c0 4.6 2.8 5.7 5.6 6-.6.6-.6 1.2-.5 2V21"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 9.5V20M5.5 5.5v.1M10 20v-6.2a3.2 3.2 0 016.4 0V20"/></svg>',
    itch: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5h16v9a2 2 0 01-2 2H6a2 2 0 01-2-2z"/><path d="M8 8.5V6a4 4 0 018 0v2.5M8 13h.1M16 13h.1M9 16.5h6"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 6.5l8 6 8-6"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 13.5l3-3M8.2 16.8l-1.4 1.4a3.5 3.5 0 01-5-5l2.8-2.8a3.5 3.5 0 015 0M15.8 7.2l1.4-1.4a3.5 3.5 0 015 5l-2.8 2.8a3.5 3.5 0 01-5 0"/></svg>',
    release: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12V5a2 2 0 012-2h7l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.4" fill="currentColor" stroke="none"/></svg>',
    play: '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0l10 6-10 6z" fill="currentColor" stroke="none"/></svg>'
  };

  /* ── Utilidades ──────────────────────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function initials(name) { return String(name || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase(); }

  /* Si una imagen falta, se oculta y queda el fondo/emblema de la escena. */
  function cegarImagenes(root) {
    $$('img[data-fallback]', root || document).forEach(function (img) {
      if (img.dataset.cegado) return;
      img.dataset.cegado = '1';
      img.addEventListener('error', function () { img.style.display = 'none'; });
      if (img.complete && img.naturalWidth === 0) img.style.display = 'none';
    });
  }
  function difficultyFace(key) {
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
  function mediaFor(project, kind) {
    var m = project.media;
    var name = esc(project.name);
    if (m && m.type === 'video' && m.src) {
      if (kind === 'card' && m.poster) return '<img src="' + esc(m.poster) + '" alt="Captura de ' + name + '" loading="lazy">';
      return '<video muted loop playsinline preload="metadata" poster="' + esc(m.poster || '') + '" aria-label="Gameplay de ' + name + '"><source src="' + esc(m.src) + '" type="video/mp4"></video>';
    }
    if (m && m.type === 'image' && m.src) return '<img src="' + esc(m.src) + '" alt="Captura de ' + name + '" loading="lazy">';
    return '<div class="' + (kind === 'card' ? 'pcard__ph' : 'mdetail__ph') + '"><b>' + esc(initials(project.name)) +
      '</b><span>Gameplay · captura pendiente</span></div>';
  }
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('is-on'); }, 3200);
  }

  /* ── Hero ────────────────────────────────────────────────────────── */
  function renderHero() {
    var p = DATA.profile || {};
    var kicker = $('.hero__kicker');
    if (kicker) kicker.textContent = 'PORTFOLIO · 2026 · ' + String(p.location || '').toUpperCase();
    var lead = $('#hero-lead');
    if (lead) lead.textContent = p.tagline || '';

    var reel = $('.hero__reel');
    var videos = DATA.videos || [];
    var file = null;
    for (var i = 0; i < videos.length; i++) if (videos[i].type === 'file' && videos[i].src) { file = videos[i]; break; }
    if (reel && file) {
      reel.poster = file.poster || '';
      var src = document.createElement('source');
      src.src = file.src; src.type = 'video/mp4';
      reel.appendChild(src);
      reel.play().catch(function () {});
    }
    var reelBtn = $('#reel-btn');
    if (reelBtn) {
      if (file) reelBtn.addEventListener('click', function () { openPlayer(file); });
      else reelBtn.style.display = 'none';
    }
    var reelObs = $('.hero__reel');
    if (reelObs && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) reelObs.play().catch(function () {}); else reelObs.pause(); });
      }, { threshold: 0.15 }).observe(reelObs);
    }
  }

  /* ── Proyectos: escenas a pantalla completa ──────────────────────── */
  var CHAPTER_LABEL = { juegos: 'VIDEOJUEGOS', creaciones: 'CREACIONES' };
  var SCENE_ICON = { bookworm: '📚', cloud2026: '☁️', doros: '🚀', oopsmeinfecto: '🦠', cursorrotator: '🖱️', portfolio: '🌐' };
  var SCENE_COLOR = { bookworm: '#ff6b9d', cloud2026: '#8aa8ff', doros: '#ffc46b', oopsmeinfecto: '#7cf5c8', cursorrotator: '#c9a7ff', portfolio: '#ff8a5b' };

  function sceneMedia(project) {
    var m = project.media;
    if (m && m.type === 'video' && m.src) {
      return '<video class="escena__media" muted loop playsinline autoplay preload="metadata" poster="' + esc(m.poster || '') + '">' +
        '<source src="' + esc(m.src) + '" type="video/mp4"></video>';
    }
    if (m && m.type === 'image' && m.src) {
      return '<img class="escena__media" data-fallback src="' + esc(m.src) + '" alt="Captura de ' + esc(project.name) + '" loading="lazy">';
    }
    return '';
  }

  function sceneHtml(project, numero, total, siguiente) {
    var accent = SCENE_COLOR[project.id] || project.accent || '#e10600';
    var links = project.links || {};
    var primary = links.live || links.itch || links.repo || '';
    var extra = [];
    if (links.repo && links.repo !== primary) extra.push({ label: 'Código', url: links.repo });
    if (links.release) extra.push({ label: 'Release', url: links.release });
    if (links.live && links.live !== primary) extra.push({ label: 'Ver en vivo', url: links.live });

    var play = primary
      ? '<a class="escena__principal" href="' + esc(primary) + '" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">▶</span> PLAY / VER CÓDIGO</a>'
      : '<span class="escena__principal" aria-disabled="true" style="opacity:.55;cursor:default">▶ PLAY / VER CÓDIGO</span>';

    return '<article class="escena" id="escena-' + esc(project.id) + '" style="--scene-accent:' + esc(accent) + '" aria-labelledby="titulo-' + esc(project.id) + '">' +
      '<div class="escena__arte" aria-hidden="true"></div>' +
      sceneMedia(project) +
      '<div class="escena__velo" aria-hidden="true"></div>' +
      '<span class="escena__numero" aria-hidden="true">' + pad(numero) + '</span>' +
      '<span class="escena__emblema" aria-hidden="true">' + esc(SCENE_ICON[project.id] || initials(project.name)) + '</span>' +
      '<div class="escena__contenido reveal">' +
        '<p class="escena__kicker">' + (CHAPTER_LABEL[project.group] || '') + ' · ' + esc(project.year) + ' · ' + esc(project.status) + '</p>' +
        '<h2 class="escena__titulo" id="titulo-' + esc(project.id) + '">' + esc(project.name) + '</h2>' +
        '<p class="escena__resumen">' + esc(project.summary) + '</p>' +
        (project.difficultyNote ? '<p class="escena__nota">' + esc(project.difficultyNote) + '</p>' : '') +
        '<ul class="escena__tags">' + (project.tags || []).slice(0, 5).map(function (t) {
          return '<li class="tag">' + esc(t) + '</li>';
        }).join('') + '</ul>' +
        '<div class="escena__acciones">' +
          '<button class="escena__ficha" type="button" data-project="' + esc(project.id) + '">Ver ficha <span aria-hidden="true">→</span></button>' +
          play +
          (extra.length ? '<div class="escena__enlaces">' + extra.map(function (l) {
            return '<a class="escena__enlace" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + ' ↗</a>';
          }).join('') + '</div>' : '') +
        '</div>' +
        '<p class="escena__cuenta">' + pad(numero) + ' / ' + pad(total) + '</p>' +
      '</div>' +
      '<a class="escena__siguiente" href="#' + esc(siguiente) + '">Siguiente <span aria-hidden="true">↓</span></a>' +
    '</article>';
  }

  function renderProjects() {
    var hosts = { juegos: $('#juegos'), creaciones: $('#creaciones') };
    var projects = DATA.projects || [];
    if (!hosts.juegos || !hosts.creaciones) return;

    // orden visual: videojuegos primero y luego creaciones
    var ordered = projects.filter(function (p) { return p.group === 'juegos'; })
      .concat(projects.filter(function (p) { return p.group === 'creaciones'; }));
    var total = ordered.length;

    Object.keys(hosts).forEach(function (group) { hosts[group].innerHTML = ''; });

    ordered.forEach(function (p, i) {
      var host = hosts[p.group] || hosts.juegos;
      var siguiente = (i + 1 < total) ? 'escena-' + ordered[i + 1].id : 'sobre-mi';
      host.insertAdjacentHTML('beforeend', sceneHtml(p, i + 1, total, siguiente));
    });

    Object.keys(hosts).forEach(function (group) { cegarImagenes(hosts[group]); });

    // movimiento reducido: no reproducir vídeos de escena
    if (reduceMotion) {
      $$('.escena__media').forEach(function (m) {
        if (m.tagName === 'VIDEO') { m.removeAttribute('autoplay'); try { m.pause(); } catch (e) {} }
      });
    } else if ('IntersectionObserver' in window) {
      // pausar el vídeo de escena cuando no está en pantalla (ahorro de recursos)
      var vio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) en.target.play().catch(function () {});
          else en.target.pause();
        });
      }, { threshold: 0.2 });
      $$('.escena__media').forEach(function (m) { if (m.tagName === 'VIDEO') vio.observe(m); });
    }
  }

  /* ── Ficha de proyecto (modal) ───────────────────────────────────── */
  function groupIndexOf(project) {
    var same = (DATA.projects || []).filter(function (p) { return p.group === project.group; });
    return same.indexOf(project);
  }

  function openProject(project) {
    if (!project) return;
    var modal = $('#modal');
    var idx = groupIndexOf(project) + 1;
    var diff = DIFF[project.difficulty] || DIFF.normal;
    var accent = project.accent || '#e10600';
    var links = project.links || {};

    var primary = links.live || links.itch || links.repo || '';
    var extra = [];
    if (links.repo && links.repo !== primary) extra.push({ label: 'Código', url: links.repo });
    if (links.release) extra.push({ label: 'Release', url: links.release });
    if (links.itch && links.itch !== primary) extra.push({ label: 'Itch.io', url: links.itch });
    if (links.live && links.live !== primary) extra.push({ label: 'Ver en vivo', url: links.live });

    var play = primary
      ? '<a class="mdetail__play" href="' + esc(primary) + '" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">▶</span> PLAY / VER CÓDIGO</a>'
      : '<span class="mdetail__play" aria-disabled="true" style="opacity:.55;cursor:default">▶ PLAY / VER CÓDIGO</span>';

    modal.innerHTML =
      '<div class="modal__shell" style="--accent:' + esc(accent) + '">' +
        '<button class="modal__close" type="button" data-close aria-label="Cerrar ficha">✕</button>' +
        '<div class="mdetail__media"><span class="mdetail__badge">' + pad(idx) + '</span>' +
          mediaFor(project, 'modal') + '<span class="mdetail__engine">' + esc(project.engine) + '</span></div>' +
        '<div class="mdetail__body">' +
          '<div class="mdetail__head"><div><p class="mdetail__kicker">NIVEL ' + pad(idx) + ' · ' + esc(project.year) + ' · ' + esc(project.status) + '</p>' +
            '<h2 class="mdetail__title">' + esc(project.name) + '</h2></div>' +
            '<div class="difficulty" style="--diff:' + diff.color + ';color:' + diff.color + '">' + difficultyFace(project.difficulty) + '<b>' + diff.label + '</b></div></div>' +
          '<p class="mdetail__summary">' + esc(project.summary) + '</p>' +
          '<p class="mdetail__desc">' + esc(project.description) + '</p>' +
          (project.difficultyNote ? '<p class="mdetail__sub">' + esc(project.difficultyNote) + '</p>' : '') +
          ((project.patterns && project.patterns.length) ? '<ul class="mdetail__patterns">' + project.patterns.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
          '<div class="mdetail__bars">' + (project.bars || []).map(function (b) {
            return '<div class="bar" style="--bar-color:' + esc(accent) + ';--value:' + b.value + '%">' +
              '<div class="bar__top"><span>' + esc(b.label) + '</span><b>' + b.value + '%</b></div>' +
              '<div class="bar__track"><div class="bar__fill"></div></div></div>';
          }).join('') + '</div>' +
          '<ul class="mdetail__tags">' + (project.tags || []).map(function (t) { return '<li class="tag">' + esc(t) + '</li>'; }).join('') + '</ul>' +
          '<div class="mdetail__actions">' + play +
            (extra.length ? '<div class="mdetail__links">' + extra.map(function (l) {
              return '<a class="mdetail__link" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + ' ↗</a>';
            }).join('') + '</div>' : '') +
          '</div>' +
        '</div>' +
      '</div>';

    if (typeof modal.showModal === 'function') modal.showModal();
    else modal.setAttribute('open', '');
    var close = $('[data-close]', modal);
    if (close) close.focus();
    // animate bars
    requestAnimationFrame(function () {
      $$('.bar__fill', modal).forEach(function (f) {
        f.style.width = f.closest('.bar').style.getPropertyValue('--value');
      });
    });
  }

  function closeModal() {
    var modal = $('#modal');
    if (!modal || !modal.open) return;
    modal.close();
  }

  function bindModal() {
    var modal = $('#modal');
    if (!modal) return;
    modal.addEventListener('click', function (e) {
      if (e.target === modal || (e.target.closest && e.target.closest('[data-close]'))) closeModal();
    });
    modal.addEventListener('cancel', function (e) { e.preventDefault(); closeModal(); });
  }

  /* ── Player ──────────────────────────────────────────────────────── */
  function openPlayer(video) {
    var player = $('#player');
    var v = $('.player__video', player);
    if (!player || !v) return;
    v.innerHTML = '';
    var s = document.createElement('source'); s.src = video.src; s.type = 'video/mp4'; v.appendChild(s);
    if (video.poster) v.poster = video.poster; else v.removeAttribute('poster');
    player.hidden = false;
    v.currentTime = 0; v.play().catch(function () {});
    $('.player__close', player).focus();
  }
  function closePlayer() {
    var player = $('#player');
    var v = $('.player__video', player);
    if (!player || player.hidden) return;
    if (v) { v.pause(); v.innerHTML = ''; }
    player.hidden = true;
  }

  /* ── Sobre mí: perfil, stats, skills ─────────────────────────────── */
  function renderProfile() {
    var p = DATA.profile || {};
    var s = DATA.stats || {};
    var avatar = $('#avatar-img');
    if (avatar && p.avatar) { avatar.src = p.avatar; avatar.alt = 'Retrato de ' + (p.fullName || p.name); }
    var name = $('#profile-name'); if (name) name.textContent = p.fullName || p.name || '';
    var role = $('#profile-role'); if (role) role.textContent = p.role || '';
    var avail = $('#profile-availability'); if (avail) avail.textContent = p.availability || '';
    var bio = $('#profile-bio'); if (bio) bio.textContent = s.bio || '';
    var note = $('#profile-note'); if (note) note.textContent = s.note || '';
    var stats = $('#stats-grid');
    if (stats) stats.innerHTML = (s.items || []).map(function (it) {
      return '<div class="stat"><b>' + esc(it.value) + '</b><span>' + esc(it.label) + '</span></div>';
    }).join('');
  }

  function renderSkills() {
    var grid = $('#skills-grid');
    if (!grid) return;
    var skills = DATA.skills || [];
    grid.innerHTML = skills.map(function (sk, i) {
      return '<button class="skill-tile" type="button" data-skill="' + i + '" style="--skill-color:' + esc(sk.color) + '" aria-pressed="false">' +
        (SKILL_ICONS[sk.icon] || SKILL_ICONS.unity) + '<span>' + esc(sk.name) + '</span></button>';
    }).join('');
    grid.addEventListener('click', function (e) {
      var tile = e.target.closest && e.target.closest('[data-skill]');
      if (tile) selectSkill(Number(tile.getAttribute('data-skill')));
    });
    var def = 0;
    skills.forEach(function (sk, i) { if (sk.id === 'unity') def = i; });
    selectSkill(def);
  }

  function selectSkill(index) {
    var skills = DATA.skills || [];
    var sk = skills[index];
    if (!sk) return;
    $$('#skills-grid .skill-tile').forEach(function (t, i) {
      t.classList.toggle('is-active', i === index);
      t.setAttribute('aria-pressed', String(i === index));
    });
    var host = $('#skill-detail');
    if (!host) return;
    host.innerHTML =
      '<div class="skill-detail__head"><h4>' + esc(sk.name) + '</h4><span class="skill-detail__level">' + esc(sk.levelLabel) + ' · ' + sk.level + '%</span></div>' +
      '<p class="skill-detail__text">' + esc(sk.text) + '</p>' +
      '<div class="bar" style="--bar-color:' + esc(sk.color) + ';--value:' + sk.level + '%">' +
        '<div class="bar__track"><div class="bar__fill" style="width:' + sk.level + '%"></div></div></div>' +
      '<ul class="skill-detail__systems">' + (sk.systems || []).map(function (x) { return '<li class="tag">' + esc(x) + '</li>'; }).join('') + '</ul>';
  }

  /* ── Contacto ────────────────────────────────────────────────────── */
  function renderContact() {
    var links = DATA.links || {};
    var actions = [];
    if (links.cv) actions.push({ icon: 'cv', title: 'Descargar CV', sub: 'PDF · 1 página', href: links.cv, download: true });
    if (links.github) actions.push({ icon: 'github', title: 'GitHub', sub: '@SrDragoDoro', href: links.github });
    if (links.releases) actions.push({ icon: 'release', title: 'Releases', sub: 'Versiones públicas', href: links.releases });
    if (links.linkedin) actions.push({ icon: 'linkedin', title: 'LinkedIn', sub: 'Perfil profesional', href: links.linkedin });
    if (links.itch) actions.push({ icon: 'itch', title: 'Itch.io', sub: 'Juegos publicados', href: links.itch });
    if (links.email) actions.push({ icon: 'mail', title: 'Copiar email', sub: links.email, copy: links.email });
    if (links.site) actions.push({ icon: 'link', title: 'Copiar enlace', sub: links.site.replace(/^https?:\/\//, ''), copy: links.site.replace(/^https?:\/\//, '') });

    var host = $('#contact-actions');
    if (!host) return;
    host.innerHTML = actions.map(function (a, i) {
      var inner = '<span class="action__icon" aria-hidden="true">' + (ACTION_ICONS[a.icon] || ACTION_ICONS.link) + '</span>' +
        '<span><b>' + esc(a.title) + '</b><small>' + esc(a.sub) + '</small></span>';
      if (a.copy) return '<button class="action" type="button" data-copy="' + i + '">' + inner + '</button>';
      return '<a class="action" href="' + esc(a.href) + '"' + (a.download ? ' download' : ' target="_blank" rel="noopener noreferrer"') + '>' + inner + '</a>';
    }).join('');
    host.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('[data-copy]');
      if (!btn) return;
      var a = actions[Number(btn.getAttribute('data-copy'))];
      if (a && a.copy) copyText(a.copy);
    });
  }

  function copyText(text) {
    var done = function () { toast('Copiado: ' + text); };
    var fail = function () { toast('No se pudo copiar. Cópialo manualmente.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text) ? done() : fail(); });
    } else { legacyCopy(text) ? done() : fail(); }
  }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '-1000px';
    document.body.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove(); return ok;
  }

  /* ── Nav / scroll-spy / reveals ──────────────────────────────────── */
  function initNav() {
    var nav = $('#nav');
    var toggle = $('.nav__toggle');
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(open));
      });
      $$('.nav__links a', nav).forEach(function (a) {
        a.addEventListener('click', function () { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); });
      });
    }
    var onScroll = function () { if (nav) nav.classList.toggle('is-solid', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    var links = $$('.nav__links a[href^="#"]');
    var sections = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
    if ('IntersectionObserver' in window && sections.length) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          links.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id); });
        });
      }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
      sections.forEach(function (s) { io.observe(s); });
    }
  }

  function initReveal() {
    var els = $$('.reveal, .mask');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    // solo ocultamos/animamos cuando el JS puede gestionarlo (evita contenido invisible si algo falla)
    document.documentElement.classList.add('motion-ok');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
    // hero: reveal immediately on load
    requestAnimationFrame(function () {
      $$('.hero__content .mask, .hero__content .reveal').forEach(function (el) { el.classList.add('in'); });
    });
  }

  function initCursor() {
    if (reduceMotion) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var dot = $('#fx-cursor');
    if (!dot) return;
    var tx = -100, ty = -100, x = -100, y = -100, visible = false;
    window.addEventListener('mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!visible) { visible = true; dot.classList.add('is-on'); }
      var hot = e.target.closest && e.target.closest('a, button, [data-project], [data-cursor]');
      dot.classList.toggle('is-hot', !!hot);
    });
    window.addEventListener('mouseout', function (e) { if (!e.relatedTarget) { visible = false; dot.classList.remove('is-on'); } });
    (function loop() {
      x += (tx - x) * 0.22; y += (ty - y) * 0.22;
      dot.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      requestAnimationFrame(loop);
    })();
  }

  /* ── Arranque ────────────────────────────────────────────────────── */
  function init() {
    document.documentElement.classList.add('js');
    if (!DATA || !DATA.projects) { console.warn('GD_DATA no disponible'); return; }

    renderHero();
    renderProjects();
    renderProfile();
    renderSkills();
    renderContact();
    initNav();
    initReveal();
    initCursor();
    bindModal();

    document.addEventListener('click', function (e) {
      var card = e.target.closest && e.target.closest('[data-project]');
      if (!card) return;
      var id = card.getAttribute('data-project');
      var project = (DATA.projects || []).filter(function (p) { return p.id === id; })[0];
      if (!project) return;
      e.preventDefault();
      openProject(project);
    });

    var player = $('#player');
    if (player) {
      $('.player__close', player).addEventListener('click', closePlayer);
      player.addEventListener('click', function (e) { if (e.target === player) closePlayer(); });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (player && !player.hidden) closePlayer();
    });

    // Deep link: #proyecto-id or ?proyecto=id
    var wanted = (new URLSearchParams(location.search).get('proyecto') || '').toLowerCase();
    if (!wanted && location.hash && location.hash.indexOf('#proyecto-') === 0) wanted = location.hash.slice('#proyecto-'.length);
    if (wanted) {
      var proj = (DATA.projects || []).filter(function (p) { return p.id === wanted; })[0];
      if (proj) setTimeout(function () { openProject(proj); }, 60);
    }

    var year = $('#footer-year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
