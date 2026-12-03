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
  var I18N = window.I18N;
  var lang = I18N ? I18N.getLang() : 'es';
  var activeProject = null;
  var lightboxIndex = 0;

  function t(key, fallback) { return I18N ? I18N.ui(lang, key, fallback) : fallback; }
  function pField(key, fallback) { return I18N ? I18N.profile(lang, key, fallback) : fallback; }
  function cField(key, fallback) { return I18N ? I18N.contact(lang, key, fallback) : fallback; }
  function projField(p, key, fallback) { return I18N ? I18N.field(lang, 'projects', p.id, key, fallback) : fallback; }
  function skillField(s, key, fallback) { return I18N ? I18N.field(lang, 'skills', s.id, key, fallback) : fallback; }
  function statLabel(i, fallback) { return I18N ? I18N.stat(lang, i, fallback) : fallback; }
  function fmt(tpl, vars) {
    return String(tpl || '').replace(/\{(\w+)\}/g, function (_, k) { return vars[k] != null ? vars[k] : ''; });
  }
  function applyStaticI18n() {
    $$('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'), el.textContent);
    });
    waveBienvenida();
  }

  /* ── Ola de letras en el título de bienvenida ────────────────────── */
  function waveBienvenida() {
    var el = $('.bienvenida__titulo');
    if (!el) return;
    var text = el.textContent.trim();
    if (!text) return;
    // solo envolver si aún no tiene letras envueltas
    if (el.querySelector('.bienvenida__letra')) return;
    el.innerHTML = text.split('').map(function (c, i) {
      if (c === ' ') return c;
      return '<span class="bienvenida__letra" style="--i:' + i + '">' + esc(c) + '</span>';
    }).join('');
  }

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
  function mediaFor(project, kind) {
    var m = project.media;
    var name = esc(project.name);
    if (m && m.type === 'video' && m.src) {
      if (kind === 'card' && m.poster) return '<img src="' + esc(m.poster) + '" alt="Captura de ' + name + '" loading="lazy">';
      return '<video muted loop playsinline preload="metadata" poster="' + esc(m.poster || '') + '" aria-label="Gameplay de ' + name + '"><source src="' + esc(m.src) + '" type="video/mp4"></video>';
    }
    if (m && m.type === 'image' && m.src) return '<img src="' + esc(m.src) + '" alt="Captura de ' + name + '" loading="lazy">';
    return '<div class="' + (kind === 'card' ? 'pcard__ph' : 'mdetail__ph') + '"><b>' + esc(initials(project.name)) +
      '</b><span>' + esc(t('pendingCapture', 'Gameplay · captura pendiente')) + '</span></div>';
  }
  function galleryHtml(project) {
    var shots = project.gallery || [];
    if (!shots.length) return '';
    var name = esc(project.name);
    return '<div class="mdetail__gallery">' +
      '<p class="mdetail__gallery-title">' + esc(t('galleryTitle', 'GALERÍA')) + '</p>' +
      '<div class="mdetail__gallery-grid">' +
      shots.map(function (src, i) {
        return '<button class="mdetail__shot" type="button" data-gallery="' + i + '" aria-label="' + esc(t('galleryOpen', 'Ampliar captura')) + '">' +
          '<img src="' + esc(src) + '" alt="' + name + ' · ' + (i + 1) + '" loading="lazy">' +
        '</button>';
      }).join('') +
      '</div></div>';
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
  function refreshHeroText() {
    var p = DATA.profile || {};
    var kicker = $('.hero__kicker');
    if (kicker) kicker.textContent = 'PORTFOLIO · 2026 · ' + String(pField('location', p.location) || '').toUpperCase();
    var lead = $('#hero-lead');
    if (lead) lead.textContent = pField('tagline', p.tagline) || '';
  }

  function renderHero() {
    refreshHeroText();

    var reel = $('.hero__reel');
    var videos = DATA.videos || [];
    var file = null;
    for (var i = 0; i < videos.length; i++) if (videos[i].type === 'file' && videos[i].src) { file = videos[i]; break; }
    if (reel && file) {
      reel.poster = file.poster || '';
      if (!reel.querySelector('source')) {
        var src = document.createElement('source');
        src.src = file.src; src.type = 'video/mp4';
        reel.appendChild(src);
      }
      reel.play().catch(function () {});
    }
    var reelBtn = $('#reel-btn');
    if (reelBtn) {
      if (file) {
        if (!reelBtn.dataset.bound) {
          reelBtn.dataset.bound = '1';
          reelBtn.addEventListener('click', function () { openPlayer(file); });
        }
      } else reelBtn.style.display = 'none';
    }
    var reelObs = $('.hero__reel');
    if (reelObs && 'IntersectionObserver' in window && !reelObs.dataset.observed) {
      reelObs.dataset.observed = '1';
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) reelObs.play().catch(function () {}); else reelObs.pause(); });
      }, { threshold: 0.15 }).observe(reelObs);
    }
  }

  /* ── Proyectos: escenas a pantalla completa ──────────────────────── */
  var SCENE_ICON = { rescatadoros: '🐾', bookworm: '📚', cloud2026: '☁️', doros: '🚀', oopsmeinfecto: '🦠', cursorrotator: '🖱️', portfolio: '🌐' };
  var PROJECT_COLOR = { rescatadoros: '#5ce07a', bookworm: '#ff6b9d', cloud2026: '#8aa8ff', doros: '#ffc46b', oopsmeinfecto: '#7cf5c8', cursorrotator: '#c9a7ff', portfolio: '#ff8a5b' };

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

  function sceneHtml(project, numero, siguiente) {
    var accent = PROJECT_COLOR[project.id] || project.accent || '#e10600';
    var links = project.links || {};
    var repo = links.repo || '';
    var repoLink = repo
      ? '<a class="escena__principal" href="' + esc(repo) + '" target="_blank" rel="noopener noreferrer">' + esc(t('sceneRepo', 'Repositorio')) + '</a>'
      : '';
    var groupLabel = project.group === 'juegos' ? t('navGames', 'VIDEOJUEGOS') : t('navCreations', 'CREACIONES');
    var status = projField(project, 'status', project.status);

    return '<article class="escena" id="escena-' + esc(project.id) + '" style="--scene-accent:' + esc(accent) + '" aria-labelledby="titulo-' + esc(project.id) + '">' +
      '<div class="escena__arte" aria-hidden="true"></div>' +
      sceneMedia(project) +
      '<div class="escena__velo" aria-hidden="true"></div>' +
      '<span class="escena__numero" aria-hidden="true">' + pad(numero) + '</span>' +
      '<span class="escena__emblema" aria-hidden="true">' + esc(SCENE_ICON[project.id] || initials(project.name)) + '</span>' +
      '<div class="escena__contenido reveal">' +
        '<p class="escena__kicker">' + esc(groupLabel) + ' · ' + esc(project.year) + ' · ' + esc(status) + '</p>' +
        '<h2 class="escena__titulo" id="titulo-' + esc(project.id) + '">' + esc(project.name) + '</h2>' +
        '<div class="escena__acciones">' +
          '<button class="escena__ficha" type="button" data-project="' + esc(project.id) + '">' + esc(t('sceneDetails', 'Ver ficha')) + ' <span aria-hidden="true">→</span></button>' +
          repoLink +
        '</div>' +
      '</div>' +
      '<a class="escena__siguiente" href="#' + esc(siguiente) + '">' + esc(t('sceneNext', 'Siguiente')) + ' <span aria-hidden="true">↓</span></a>' +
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
      host.insertAdjacentHTML('beforeend', sceneHtml(p, i + 1, siguiente));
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
  function openProject(project) {
    if (!project) return;
    activeProject = project;
    var modal = $('#modal');
    var accent = PROJECT_COLOR[project.id] || project.accent || '#e10600';
    var links = project.links || {};

    var primary = links.live || links.itch || links.repo || '';
    var extra = [];
    if (links.repo && links.repo !== primary) extra.push({ label: t('linkCode', 'Código'), url: links.repo });
    if (links.release) extra.push({ label: t('linkRelease', 'Release'), url: links.release });
    if (links.itch && links.itch !== primary) extra.push({ label: t('linkItch', 'Itch.io'), url: links.itch });
    if (links.live && links.live !== primary) extra.push({ label: t('linkLive', 'Ver en vivo'), url: links.live });

    var status = projField(project, 'status', project.status);
    var summary = projField(project, 'summary', project.summary);
    var description = projField(project, 'description', project.description);

    modal.innerHTML =
      '<div class="modal__shell" style="--accent:' + esc(accent) + '">' +
        '<button class="modal__close" type="button" data-close aria-label="' + esc(t('closeCard', 'Cerrar ficha')) + '">✕</button>' +
        '<div class="mdetail__media">' +
          mediaFor(project, 'modal') + '<span class="mdetail__engine">' + esc(project.engine) + '</span></div>' +
        '<div class="mdetail__body">' +
          '<div class="mdetail__head"><div><p class="mdetail__kicker">' + esc(project.year) + ' · ' + esc(status) + '</p>' +
            '<h2 class="mdetail__title">' + esc(project.name) + '</h2></div></div>' +
          '<p class="mdetail__summary">' + esc(summary) + '</p>' +
          '<p class="mdetail__desc">' + esc(description) + '</p>' +
          galleryHtml(project) +
          (extra.length ? '<div class="mdetail__actions"><div class="mdetail__links">' + extra.map(function (l) {
            return '<a class="mdetail__link" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + ' ↗</a>';
          }).join('') + '</div></div>' : '') +
        '</div>' +
      '</div>';

    if (typeof modal.showModal === 'function') modal.showModal();
    else modal.setAttribute('open', '');
    cegarImagenes($('.mdetail__gallery', modal));
    var close = $('[data-close]', modal);
    if (close) close.focus();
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
      if (e.target === modal || (e.target.closest && e.target.closest('[data-close]'))) { closeModal(); return; }
      var shot = e.target.closest && e.target.closest('[data-gallery]');
      if (shot) openLightbox(Number(shot.getAttribute('data-gallery')));
    });
    modal.addEventListener('cancel', function (e) { e.preventDefault(); closeModal(); });
  }

  /* ── Galería de capturas (lightbox) ──────────────────────────────── */
  function lightboxShots() {
    return (activeProject && activeProject.gallery) || [];
  }
  function renderLightbox() {
    var lb = $('#lightbox');
    if (!lb) return;
    var shots = lightboxShots();
    if (!shots.length) return;
    lightboxIndex = (lightboxIndex + shots.length) % shots.length;
    var img = $('.lightbox__img', lb);
    if (img) {
      img.src = shots[lightboxIndex];
      img.alt = (activeProject.name || '') + ' · ' + (lightboxIndex + 1);
    }
    var count = $('.lightbox__count', lb);
    if (count) count.textContent = (lightboxIndex + 1) + ' / ' + shots.length;
    var prev = $('[data-lb-prev]', lb);
    var next = $('[data-lb-next]', lb);
    var single = shots.length < 2;
    if (prev) prev.hidden = single;
    if (next) next.hidden = single;
  }
  function openLightbox(index) {
    var lb = $('#lightbox');
    var shots = lightboxShots();
    if (!lb || !shots.length) return;
    lightboxIndex = index;
    renderLightbox();
    if (typeof lb.showModal === 'function') { if (!lb.open) lb.showModal(); }
    else lb.setAttribute('open', '');
    var close = $('[data-lb-close]', lb);
    if (close) close.focus();
  }
  function closeLightbox() {
    var lb = $('#lightbox');
    if (!lb || !lb.open) return;
    lb.close();
  }
  function stepLightbox(dir) {
    if (!lightboxShots().length) return;
    lightboxIndex += dir;
    renderLightbox();
  }
  function bindLightbox() {
    var lb = $('#lightbox');
    if (!lb) return;
    lb.setAttribute('aria-label', t('galleryTitle', 'GALERÍA'));
    var prevBtn = $('[data-lb-prev]', lb);
    var nextBtn = $('[data-lb-next]', lb);
    var closeBtn = $('[data-lb-close]', lb);
    if (prevBtn) prevBtn.setAttribute('aria-label', t('galleryPrev', 'Anterior'));
    if (nextBtn) nextBtn.setAttribute('aria-label', t('galleryNext', 'Siguiente'));
    if (closeBtn) closeBtn.setAttribute('aria-label', t('playerClose', 'Cerrar'));
    lb.addEventListener('click', function (e) {
      if (e.target === lb || (e.target.closest && e.target.closest('[data-lb-close]'))) closeLightbox();
      else if (e.target.closest && e.target.closest('[data-lb-prev]')) stepLightbox(-1);
      else if (e.target.closest && e.target.closest('[data-lb-next]')) stepLightbox(1);
    });
    lb.addEventListener('cancel', function (e) { e.preventDefault(); closeLightbox(); });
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
    var avail = $('#profile-availability'); if (avail) avail.textContent = pField('availability', p.availability) || '';
    var bio = $('#profile-bio'); if (bio) bio.textContent = pField('bio', s.bio) || '';
    var note = $('#profile-note'); if (note) note.textContent = pField('note', s.note) || '';
    var stats = $('#stats-grid');
    if (stats) stats.innerHTML = (s.items || []).map(function (it, i) {
      return '<div class="stat"><b>' + esc(it.value) + '</b><span>' + esc(statLabel(i, it.label)) + '</span></div>';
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
    if (!grid.dataset.bound) {
      grid.dataset.bound = '1';
      grid.addEventListener('click', function (e) {
        var tile = e.target.closest && e.target.closest('[data-skill]');
        if (tile) selectSkill(Number(tile.getAttribute('data-skill')));
      });
    }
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
    var levelLabel = skillField(sk, 'levelLabel', sk.levelLabel);
    var text = skillField(sk, 'text', sk.text);
    host.innerHTML =
      '<div class="skill-detail__head"><h4>' + esc(sk.name) + '</h4><span class="skill-detail__level">' + esc(levelLabel) + ' · ' + sk.level + '%</span></div>' +
      '<p class="skill-detail__text">' + esc(text) + '</p>' +
      '<div class="bar" style="--bar-color:' + esc(sk.color) + ';--value:' + sk.level + '%">' +
        '<div class="bar__track"><div class="bar__fill" style="width:' + sk.level + '%"></div></div></div>' +
      '<ul class="skill-detail__systems">' + (sk.systems || []).map(function (x) { return '<li class="tag">' + esc(x) + '</li>'; }).join('') + '</ul>';
  }

  /* ── Contacto ────────────────────────────────────────────────────── */
  var contactActionsList = [];

  function renderContact() {
    var links = DATA.links || {};
    var lead = $('#contact-lead'); if (lead) lead.textContent = cField('lead', (DATA.contact || {}).lead);
    var note = $('#contact-note'); if (note) note.textContent = cField('note', (DATA.contact || {}).note);
    var title = $('#contact-title'); if (title) title.textContent = t('contactTitle', (DATA.contact || {}).title);

    var actions = [];
    if (links.cv) actions.push({ icon: 'cv', title: t('actionCv', 'Descargar CV'), sub: t('actionCvSub', 'PDF · 1 página'), href: links.cv, download: true });
    if (links.github) actions.push({ icon: 'github', title: t('actionGithub', 'GitHub'), sub: t('actionGithubSub', '@SrDragoDoro'), href: links.github });
    if (links.releases) actions.push({ icon: 'release', title: t('actionReleases', 'Releases'), sub: t('actionReleasesSub', 'Versiones públicas'), href: links.releases });
    if (links.linkedin) actions.push({ icon: 'linkedin', title: t('actionLinkedin', 'LinkedIn'), sub: t('actionLinkedinSub', 'Perfil profesional'), href: links.linkedin });
    if (links.itch) actions.push({ icon: 'itch', title: t('actionItch', 'Itch.io'), sub: t('actionItchSub', 'Juegos publicados'), href: links.itch });
    if (links.email) actions.push({ icon: 'mail', title: t('actionEmail', 'Copiar email'), sub: links.email, copy: links.email });
    if (links.site) actions.push({ icon: 'link', title: t('actionCopy', 'Copiar enlace'), sub: links.site.replace(/^https?:\/\//, ''), copy: links.site.replace(/^https?:\/\//, '') });

    var host = $('#contact-actions');
    if (!host) return;
    contactActionsList = actions;
    host.innerHTML = actions.map(function (a, i) {
      var inner = '<span class="action__icon" aria-hidden="true">' + (ACTION_ICONS[a.icon] || ACTION_ICONS.link) + '</span>' +
        '<span><b>' + esc(a.title) + '</b><small>' + esc(a.sub) + '</small></span>';
      if (a.copy) return '<button class="action" type="button" data-copy="' + i + '">' + inner + '</button>';
      return '<a class="action" href="' + esc(a.href) + '"' + (a.download ? ' download' : ' target="_blank" rel="noopener noreferrer"') + '>' + inner + '</a>';
    }).join('');
    if (!host.dataset.bound) {
      host.dataset.bound = '1';
      host.addEventListener('click', function (e) {
        var btn = e.target.closest && e.target.closest('[data-copy]');
        if (!btn) return;
        var a = contactActionsList[Number(btn.getAttribute('data-copy'))];
        if (a && a.copy) copyText(a.copy);
      });
    }
  }

  function copyText(text) {
    var done = function () { toast(fmt(t('copied', 'Copiado: {text}'), { text: text })); };
    var fail = function () { toast(t('copyFail', 'No se pudo copiar. Cópialo manualmente.')); };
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

  /* ── Idioma ──────────────────────────────────────────────────────── */
  function syncLangSelect() {
    var sel = $('#lang-select');
    if (sel) sel.value = lang;
  }

  function setLanguage(next) {
    if (!I18N || !I18N.dict[next]) return;
    lang = next;
    I18N.setLang(lang);
    document.documentElement.lang = lang;
    applyStaticI18n();
    refreshHeroText();
    renderProfile();
    renderProjects();
    renderSkills();
    renderContact();
    if ($('#modal') && $('#modal').open) closeModal();
    syncLangSelect();
    initReveal();
  }

  function initLang() {
    var sel = $('#lang-select');
    if (!sel) return;
    sel.value = lang;
    sel.addEventListener('change', function () { setLanguage(sel.value); });
  }

  /* ── Arranque ────────────────────────────────────────────────────── */
  function init() {
    document.documentElement.classList.add('js');
    if (!DATA || !DATA.projects) { console.warn('GD_DATA no disponible'); return; }

    lang = I18N ? I18N.getLang() : 'es';
    document.documentElement.lang = lang;
    applyStaticI18n();

    renderHero();
    renderProjects();
    renderProfile();
    renderSkills();
    renderContact();
    initNav();
    initReveal();
    initCursor();
    bindModal();
    bindLightbox();
    initLang();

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
      var lb = $('#lightbox');
      if (lb && lb.open) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); return; }
        if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); return; }
      }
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
