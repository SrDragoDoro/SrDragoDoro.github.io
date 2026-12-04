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
  var orbitSpeed = 0;
  var orbitPaused = false;
  var activeCategory = null;
  var categoryProgress = 0;
  var categoryTarget = 0;
  var TAU = Math.PI * 2;
  var categorySelect = $('#category-select');
  var categoryButtons = $$('.category-btn');
  var moonEl = $('.moon');
  var orbitBack = $('#orbit-back');
  var orbitEmpty = $('#orbit-empty');
  var langSelect = $('#lang-select');
  var langToggle = $('#lang-toggle');
  var langList = $('#lang-list');
  var langCurrent = $('#lang-current');
  var langOptions = $$('.lang-select__option');
  var langOpen = false;
  var langGate = $('#lang-gate');
  var langGateTitle = $('#lang-gate-title');
  var langGateHint = $('#lang-gate-hint');
  var gateRows = $$('.lang-gate__lang');
  var langConfirm = $('#lang-confirm');
  var langDialog = $('#lang-dialog');
  var langDialogBar = $('#lang-dialog-bar');
  var langDialogTitle = $('#lang-dialog-title');
  var langDialogQuestion = $('#lang-dialog-question');
  var langYes = $('#lang-yes');
  var langNo = $('#lang-no');
  var gateOpen = false;
  var confirmOpen = false;
  var confirmLang = 'es';
  var gateIndex = 0;
  var dragState = null;
  var orbs = [];
  var orbCanvases = [];
  var reflectionImages = {};
  var reflectionCanvases = {};
  var moonSize = 0;
  var moonCenterX = 0;
  var moonCenterY = 0;
  var orbBaseSize = 0;
  var oceanW = 0;
  var oceanH = 0;
  var oceanLeft = 0;
  var lastRingW = 0;
  var lastRingH = 0;
  var moonLeft = 0;
  var moonTop = 0;
  var moonW = 0;
  var moonH = 0;
  var moonVisualRect = null;
  var uiRects = { nav: null, back: null, audio: null, ocean: null };
  var previewEl = null;
  var previewProject = null;
  var previewOrbEl = null;
  var previewVideo = null;
  var previewOpen = false;
  var previewHovered = false;
  var hoveredOrb = null;
  var previewToken = 0;
  var previewOpenTimer = 0;
  var previewCloseTimer = 0;
  var previewHideTimer = 0;
  var isTouch = window.matchMedia('(hover: none)').matches;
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
  var carouselTimer = 0;
  var carouselSlides = [];
  var carouselIndex = 0;
  var carouselHover = false;
  var carouselVideoPlaying = false;
  var activeModalTab = 'info';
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

  function normalizeLang(value) { return value === 'en' || value === 'ja' ? value : 'es'; }
  function easeOutCubic(v) { var u = 1 - Math.max(0, Math.min(1, v)); return 1 - u * u * u; }
  function projectsByCategory(category) {
    return (DATA.projects || []).filter(function (p) { return (p.category || 'games') === category; });
  }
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
  function tLang(code, key, fallback) { return I18N ? I18N.ui(normalizeLang(code), key, fallback) : fallback; }
  function tp(project, key, fallback) { return I18N ? I18N.field(lang, 'projects', project.id, key, fallback) : fallback; }
  function ts(skill, key, fallback) { return I18N ? I18N.field(lang, 'skills', skill.id, key, fallback) : fallback; }
  function profileText(key, fallback) { return I18N ? I18N.profile(lang, key, fallback) : fallback; }
  function contactText(key, fallback) { return I18N ? I18N.contact(lang, key, fallback) : fallback; }
  function statText(index, fallback) { return I18N ? I18N.stat(lang, index, fallback) : fallback; }
  function categoryLabel(project) {
    return t(project.category === 'apps' ? 'navApps' : 'navGames', project.category === 'apps' ? 'APPS' : 'JUEGOS');
  }
  function isOverPanelScroll(target) {
    return stateIndex === 3 && target && target.closest && target.closest('.about__scroll');
  }

  /* ── Entrada: selección de idioma y bienvenida ──────────────────── */
  var LANG_NAMES = { es: 'Español', en: 'English', ja: '日本語' };
  function sessionGet(key) { try { return window.sessionStorage.getItem(key); } catch (e) { return null; } }
  function sessionSet(key, value) { try { window.sessionStorage.setItem(key, value); } catch (e) {} }
  function sessionRemove(key) { try { window.sessionStorage.removeItem(key); } catch (e) {} }

  function updateGateTexts() {
    var row = gateRows[gateIndex];
    var code = row ? row.getAttribute('data-gate-lang') : lang;
    if (langGateHint) {
      langGateHint.innerHTML = '<kbd>↑</kbd> <kbd>↓</kbd> ' + esc(tLang(code, 'langHint', 'elegir · Enter confirmar'));
    }
    updateGateTitle();
  }
  function updateGateTitle() {
    if (!langGateTitle) return;
    var row = gateRows[gateIndex];
    var code = row ? row.getAttribute('data-gate-lang') : lang;
    langGateTitle.textContent = tLang(code, 'langTitle', 'SELECCIÓN DE IDIOMA');
  }
  function renderGateRows() {
    gateRows.forEach(function (row, index) {
      var active = index === gateIndex;
      row.classList.toggle('is-selected', active);
      row.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    updateGateTexts();
  }
  function gateIndexFor(code) {
    for (var i = 0; i < gateRows.length; i++) if (gateRows[i].getAttribute('data-gate-lang') === code) return i;
    return 0;
  }
  function focusGateRow(index) {
    gateIndex = clamp(index, 0, gateRows.length - 1);
    renderGateRows();
    var row = gateRows[gateIndex];
    if (row) row.focus();
  }
  function showLanguageGate() {
    if (!langGate || !gateRows.length) return;
    gateOpen = true;
    gateIndex = gateIndexFor(lang);
    langGate.hidden = false;
    langGate.classList.remove('is-hidden');
    renderGateRows();
    if (intro) {
      intro.inert = true;
      intro.setAttribute('aria-hidden', 'true');
    }
    window.setTimeout(function () {
      if (gateOpen) focusGateRow(gateIndex);
    }, 80);
  }
  function hideLanguageGate(immediate) {
    if (!langGate) return;
    gateOpen = false;
    langGate.classList.add('is-hidden');
    if (intro) {
      intro.inert = false;
      intro.setAttribute('aria-hidden', 'false');
    }
    if (immediate) {
      langGate.hidden = true;
    } else {
      window.setTimeout(function () { if (!gateOpen) langGate.hidden = true; }, 500);
    }
  }
  function updateConfirmTexts() {
    var selected = normalizeLang(confirmLang);
    var name = LANG_NAMES[selected] || selected.toUpperCase();
    if (langDialog) langDialog.setAttribute('data-lang', selected);
    if (langDialogTitle) langDialogTitle.textContent = I18N ? I18N.ui(selected, 'langDialogTitle', 'CONFIRMAR IDIOMA') : 'CONFIRMAR IDIOMA';
    if (langDialogQuestion) langDialogQuestion.textContent = fmt(I18N ? I18N.ui(selected, 'langConfirm', '¿Confirmar idioma: {lang}?') : '¿Confirmar idioma: {lang}?', { lang: name });
    if (langYes) langYes.textContent = I18N ? I18N.ui(selected, 'langYes', 'Sí') : 'Sí';
    if (langNo) langNo.textContent = I18N ? I18N.ui(selected, 'langNo', 'No') : 'No';
  }
  function centerLanguageDialog() {
    if (!langDialog) return;
    var w = langDialog.offsetWidth || 480;
    var h = langDialog.offsetHeight || 220;
    langDialog.style.left = Math.max(8, (window.innerWidth - w) / 2) + 'px';
    langDialog.style.top = Math.max(8, (window.innerHeight - h) / 2) + 'px';
  }
  function openLanguageConfirm(code) {
    if (!langConfirm || !langDialog) return;
    confirmLang = normalizeLang(code);
    confirmOpen = true;
    updateConfirmTexts();
    langConfirm.hidden = false;
    langConfirm.setAttribute('aria-hidden', 'false');
    centerLanguageDialog();
    if (langYes) langYes.focus();
  }
  function closeLanguageConfirm(focusRow) {
    if (!langConfirm) return;
    confirmOpen = false;
    langConfirm.hidden = true;
    langConfirm.setAttribute('aria-hidden', 'true');
    if (focusRow) focusGateRow(gateIndex);
  }
  function confirmLanguageYes(fromKeyboard) {
    if (!confirmOpen) return;
    if (fromKeyboard && window.GDAudio) window.GDAudio.playSfx('secondary');
    var selected = confirmLang;
    closeLanguageConfirm(false);
    sessionSet('sdg-lang-seen', '1');
    applyLanguage(selected);
    hideLanguageGate();
    window.setTimeout(function () {
      var enter = $('#intro-enter');
      if (enter && phase === 'intro' && !gateOpen) enter.focus();
    }, 520);
  }
  function confirmLanguageNo(fromKeyboard) {
    if (!confirmOpen) return;
    if (fromKeyboard && window.GDAudio) window.GDAudio.playSfx('secondary');
    closeLanguageConfirm(true);
  }
  function setupLanguageGate() {
    if (!langGate || !gateRows.length) return;
    gateRows.forEach(function (row, index) {
      row.addEventListener('pointerenter', function () {
        if (gateIndex === index) return;
        gateIndex = index;
        renderGateRows();
      });
      row.addEventListener('click', function () {
        gateIndex = index;
        renderGateRows();
        openLanguageConfirm(row.getAttribute('data-gate-lang'));
      });
    });
    langGate.addEventListener('keydown', function (event) {
      if (confirmOpen) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        var step = event.key === 'ArrowDown' ? 1 : -1;
        focusGateRow((gateIndex + step + gateRows.length) % gateRows.length);
        if (window.GDAudio) window.GDAudio.playSfx('main');
      }
    });
    if (langYes) langYes.addEventListener('click', function () { confirmLanguageYes(false); });
    if (langNo) langNo.addEventListener('click', function () { confirmLanguageNo(false); });
    if (langConfirm) {
      langConfirm.addEventListener('keydown', function (event) {
        var first = langYes;
        var second = langNo;
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          confirmLanguageNo(true);
        } else if (event.key === 'Enter') {
          event.preventDefault();
          event.stopPropagation();
          if (document.activeElement === second) confirmLanguageNo(true);
          else confirmLanguageYes(true);
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
          event.preventDefault();
          event.stopPropagation();
          if (!first || !second) return;
          (document.activeElement === first ? second : first).focus();
          if (window.GDAudio) window.GDAudio.playSfx('main');
        } else if (event.key === 'Tab') {
          event.preventDefault();
          if (!first || !second) return;
          (document.activeElement === first ? second : first).focus();
        }
      });
    }
    if (langDialogBar && langDialog) {
      langDialogBar.addEventListener('pointerdown', function (event) {
        if (event.button != null && event.button !== 0) return;
        var rect = langDialog.getBoundingClientRect();
        dragState = { dx: event.clientX - rect.left, dy: event.clientY - rect.top, pointerId: event.pointerId };
        langDialog.classList.add('is-dragging');
        try { langDialogBar.setPointerCapture(event.pointerId); } catch (e) {}
        event.preventDefault();
      });
      langDialogBar.addEventListener('pointermove', function (event) {
        if (!dragState) return;
        var w = langDialog.offsetWidth;
        var h = langDialog.offsetHeight;
        var x = clamp(event.clientX - dragState.dx, 0, Math.max(0, window.innerWidth - w));
        var y = clamp(event.clientY - dragState.dy, 0, Math.max(0, window.innerHeight - h));
        langDialog.style.left = x + 'px';
        langDialog.style.top = y + 'px';
      });
      function endDrag() {
        if (!dragState) return;
        try { langDialogBar.releasePointerCapture(dragState.pointerId); } catch (e) {}
        dragState = null;
        langDialog.classList.remove('is-dragging');
      }
      langDialogBar.addEventListener('pointerup', endDrag);
      langDialogBar.addEventListener('pointercancel', endDrag);
      langDialogBar.addEventListener('lostpointercapture', endDrag);
      window.addEventListener('resize', function () {
        if (!confirmOpen) return;
        var w = langDialog.offsetWidth;
        var h = langDialog.offsetHeight;
        var x = parseFloat(langDialog.style.left) || 0;
        var y = parseFloat(langDialog.style.top) || 0;
        langDialog.style.left = clamp(x, 0, Math.max(0, window.innerWidth - w)) + 'px';
        langDialog.style.top = clamp(y, 0, Math.max(0, window.innerHeight - h)) + 'px';
      });
    }
  }
  function setupEntry() {
    var returned = sessionGet('sdg-return') === '1';
    var langSeen = sessionGet('sdg-lang-seen') === '1';
    var welcomeSeen = sessionGet('sdg-welcome-seen') === '1';
    if (returned) sessionRemove('sdg-return');
    if (returned || welcomeSeen) {
      if (langGate) langGate.hidden = true;
      gateOpen = false;
      enterMain();
      return;
    }
    if (window.GDAudio) window.GDAudio.playIntro();
    if (langSeen) {
      if (langGate) langGate.hidden = true;
      gateOpen = false;
      if (intro) {
        intro.inert = false;
        intro.setAttribute('aria-hidden', 'false');
      }
      window.setTimeout(function () {
        var enter = $('#intro-enter');
        if (enter) enter.focus();
      }, 260);
    } else {
      showLanguageGate();
    }
  }
  function continueFromWelcome() {
    if (gateOpen || confirmOpen || phase !== 'intro') return;
    sessionSet('sdg-welcome-seen', '1');
    if (window.GDAudio) window.GDAudio.playSfx('start');
    enterMain();
  }

  /* ── Selector de idioma desplegable ─────────────────────────────── */
  var LANG_LABELS = { es: 'ES', en: 'EN', ja: '日本語' };
  function updateLangSelect() {
    var label = LANG_LABELS[lang] || lang.toUpperCase();
    if (langCurrent) langCurrent.textContent = label;
    if (langToggle) langToggle.setAttribute('aria-label', 'Idioma / Language: ' + label);
    langOptions.forEach(function (option) {
      var active = option.getAttribute('data-lang') === lang;
      option.classList.toggle('is-selected', active);
      option.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }
  function openLangSelect() {
    if (!langSelect || !langToggle || !langList || langOpen) return;
    langOpen = true;
    langSelect.classList.add('is-open');
    langList.hidden = false;
    langToggle.setAttribute('aria-expanded', 'true');
    var active = langOptions.filter(function (option) {
      return option.getAttribute('data-lang') === lang;
    })[0] || langOptions[0];
    if (active) active.focus();
  }
  function closeLangSelect(focusToggle) {
    if (!langOpen || !langSelect || !langToggle || !langList) return;
    langOpen = false;
    langSelect.classList.remove('is-open');
    langList.hidden = true;
    langToggle.setAttribute('aria-expanded', 'false');
    if (focusToggle) langToggle.focus();
  }
  function chooseLangOption(option) {
    var next = option && option.getAttribute('data-lang');
    closeLangSelect(true);
    if (next) applyLanguage(next);
  }
  function applyLanguage(next) {
    var value = normalizeLang(next);
    if (value === lang) { updateLangSelect(); return; }
    lang = value;
    if (I18N) I18N.setLang(lang);
    try {
      var url = new URL(window.location.href);
      url.searchParams.set('lang', lang);
      window.history.replaceState(null, '', url);
    } catch (e) {}
    document.documentElement.lang = lang;
    if (window.GDAudio) window.GDAudio.setLanguage(lang);
    updateGateTexts();
    closeProject();
    closeReel();
    applyStaticI18n();
    renderIdentity();
    renderAbout();
    updateLangSelect();
    updateOrbitMode();
    $$('.project-orb').forEach(function (orb) {
      var project = (DATA.projects || []).filter(function (p) { return p.id === orb.getAttribute('data-project'); })[0];
      if (!project) return;
      var award = tp(project, 'award', project.award);
      orb.setAttribute('aria-label', project.name + ' · ' + categoryLabel(project) + (award ? ' · ' + award : ''));
      var awardEl = orb.querySelector('.project-orb__strip-award');
      if (awardEl) awardEl.textContent = award || '';
    });
    closeOrbPreview(true);
    if (previewEl) {
      var previewOpenBtn = previewEl.querySelector('.orbit-preview__open');
      if (previewOpenBtn) previewOpenBtn.textContent = t('projectOpen', 'DETALLES');
    }
    measureLayout();
    positionCategoryButtons();
  }

  /* ── i18n estática ──────────────────────────────────────────────── */
  function applyStaticI18n() {
    $$('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'), el.textContent);
    });
    var close = $('#about-close');
    if (close) close.setAttribute('aria-label', t('playerClose', 'Cerrar'));
  }

  /* ── Identidad ──────────────────────────────────────────────────── */
  function renderIdentity() {
    var ocean = $('#ocean');
    if (ocean) ocean.setAttribute('aria-label', t('heroOcean', 'Entrar al océano'));
  }

  /* ── Estados ────────────────────────────────────────────────────── */
  function stateName(index) {
    return [t('orbitSelect', 'SELECCIONA CATEGORÍA'), t('navGames', 'JUEGOS'), t('navApps', 'APPS'), t('navAbout', 'SOBRE MÍ')][index] || '';
  }
  function updateOrbitMode() {
    var mode = $('#orbit-mode');
    if (!mode) return;
    if (stateIndex === 0) mode.textContent = t('orbitSelect', 'SELECCIONA CATEGORÍA');
    else if (stateIndex === 3) mode.textContent = '';
    else mode.textContent = t('orbitLabel', 'ÓRBITA') + ' · ' + stateName(stateIndex);
  }
  function syncEmptyCategory() {
    if (!orbitEmpty) return;
    var empty = stateIndex === 2 && projectsByCategory('apps').length === 0;
    orbitEmpty.classList.toggle('is-on', empty);
  }
  function setState(index, options) {
    var next = clamp(Number(index) || 0, 0, 3);
    var previous = stateIndex;
    stateIndex = next;
    if (next === 1 || next === 2) {
      activeCategory = next === 1 ? 'games' : 'apps';
      categoryTarget = 1;
    } else {
      categoryTarget = 0;
    }
    app.setAttribute('data-state', String(next));
    closeOrbPreview(true);
    hoveredOrb = null;
    orbitPaused = false;
    measureLayout();
    updateOrbitMode();
    syncEmptyCategory();
    if (next === 0) {
      window.setTimeout(positionCategoryButtons, 0);
      window.setTimeout(positionCategoryButtons, 800);
    }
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
  function enterMain() {
    if (phase === 'main') return;
    if (gateOpen || confirmOpen) return;
    phase = 'main';
    app.classList.remove('intro-phase');
    if (intro) {
      intro.classList.add('is-hidden');
      intro.setAttribute('aria-hidden', 'true');
      intro.inert = false;
    }
    if (langGate) langGate.hidden = true;
    wheelAccum = 0;
    touchStartY = null;
    lastStep = performance.now();
    setState(0, { focus: false });
    if (window.GDAudio) {
      window.GDAudio.mountPlayer('index');
      window.GDAudio.showPlayer();
      window.GDAudio.startPlaylist();
    }
  }
  function showIntro() {
    if (phase === 'intro') return;
    phase = 'intro';
    setState(0, { focus: false });
    closeProject();
    closeReel();
    app.classList.add('intro-phase');
    if (intro) {
      intro.classList.remove('is-hidden');
      intro.setAttribute('aria-hidden', 'false');
      intro.inert = false;
    }
    orbitPaused = false;
    wheelAccum = 0;
    touchStartY = null;
    lastStep = performance.now();
    if (window.GDAudio) {
      window.GDAudio.hidePlayer();
      window.GDAudio.stopPlaylist(1.5);
      window.GDAudio.playIntro();
    }
  }
  function stepState(dir) {
    if (gateOpen || confirmOpen) return;
    if (phase === 'intro') {
      if (dir > 0) continueFromWelcome();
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
  function orbImageSrc(project) {
    var media = (project && project.media) || {};
    return project.logo || media.logo || media.poster || (media.type === 'image' ? media.src : '');
  }

  function orbMediaHtml(project) {
    var src = orbImageSrc(project);
    if (src) {
      return '<span class="project-orb__media"><img src="' + esc(src) + '" alt="" loading="lazy" decoding="async"></span>';
    }
    return '<span class="project-orb__media"><canvas width="240" height="240"></canvas></span>';
  }

  function renderOrbs() {
    var host = $('#orbits');
    if (!host) return;
    closeOrbPreview(true);
    host.innerHTML = '';
    orbs = [];
    orbCanvases = [];
    ensureOrbPreview();
    var projects = DATA.projects || [];
    var ordered = projects.slice();

    ordered.forEach(function (project, projectIndex) {
      var award = tp(project, 'award', project.award);
      var node = document.createElement('button');
      node.type = 'button';
      node.className = 'project-orb' + (award ? ' project-orb--award' : '');
      node.setAttribute('data-project', project.id);
      node.setAttribute('data-category', project.category || 'games');
      node.setAttribute('data-sfx', 'main');
      node.__projectIndex = projectIndex;
      node.setAttribute('aria-label', project.name + ' · ' + categoryLabel(project) + (award ? ' · ' + award : ''));
      node.innerHTML =
        '<span class="project-orb__disc">' + orbMediaHtml(project) + '</span>' +
        (award ? '<span class="project-orb__award">2°</span>' : '') +
        '<span class="project-orb__strip">' +
          '<span class="project-orb__strip-name">' + esc(project.name) + '</span>' +
          (award ? '<span class="project-orb__strip-award">' + esc(award) + '</span>' : '') +
        '</span>';

      node.addEventListener('pointerenter', function () { orbPointerEnter(project, node); });
      node.addEventListener('pointerleave', function () { orbPointerLeave(project, node); });
      node.addEventListener('focus', function () { orbFocus(project, node); });
      node.addEventListener('blur', function () { orbBlur(project, node); });
      node.addEventListener('click', function (event) { orbActivate(project, node, event); });

      host.appendChild(node);

      var canvas = node.querySelector('canvas');
      if (canvas) {
        orbCanvases.push({ canvas: canvas, ctx: canvas.getContext('2d'), project: project, seed: Math.random() * 10 });
      }

      orbs.push({
        el: node,
        project: project,
        index: projectIndex,
        category: project.category || 'games'
      });
    });
    updateOrbs(0);
  }

  function positionCategoryButtons() {
    if (!categoryButtons.length || !moonEl) return;
    var moonRect = moonEl.getBoundingClientRect();
    if (!moonRect.width) return;
    var centerX = moonRect.left + moonRect.width / 2;
    var centerY = moonRect.top + moonRect.height / 2;
    var gap = Math.max(12, Math.min(24, moonRect.width * 0.06));
    var margin = Math.max(16, window.innerWidth * 0.04);
    categoryButtons.forEach(function (button, index) {
      var width = button.offsetWidth || 150;
      var offset = moonRect.width / 2 + gap + width / 2;
      var x = centerX + (index === 0 ? -offset : offset);
      x = Math.max(margin + width / 2, Math.min(window.innerWidth - margin - width / 2, x));
      button.style.left = x.toFixed(1) + 'px';
      button.style.top = centerY.toFixed(1) + 'px';
    });
  }

  /* ── Vista previa en hover ────────────────────────────────────────── */
  function previewMedia(project) {
    var m = (project && project.media) || {};
    if (m.type !== 'video' || !m.src) return null;
    var preview = m.previewSrc || project.previewSrc;
    if (!preview) return null;
    return {
      preview: preview,
      poster: orbImageSrc(project) || m.poster || ''
    };
  }

  function ensureOrbPreview() {
    if (previewEl || !moonSystem) return previewEl;
    var el = document.createElement('div');
    el.className = 'orbit-preview';
    el.hidden = true;
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'Vista previa del proyecto');
    el.innerHTML =
      '<div class="orbit-preview__frame">' +
        '<div class="orbit-preview__media">' +
          '<img class="orbit-preview__poster" alt="" decoding="async">' +
        '</div>' +
        '<div class="orbit-preview__bar">' +
          '<span class="orbit-preview__num"></span>' +
          '<span class="orbit-preview__name"></span>' +
          '<button class="orbit-preview__open" type="button" data-sfx="main">' + esc(t('projectOpen', 'DETALLES')) + '</button>' +
        '</div>' +
      '</div>';
    moonSystem.appendChild(el);
    previewEl = el;
    el.addEventListener('pointerenter', function () {
      previewHovered = true;
      cancelPreviewClose();
      orbitPaused = true;
    });
    el.addEventListener('pointerleave', function () {
      previewHovered = false;
      schedulePreviewClose(120);
    });
    el.addEventListener('focusin', function () {
      previewHovered = true;
      cancelPreviewClose();
      orbitPaused = true;
    });
    el.addEventListener('focusout', function (event) {
      if (previewEl.contains(event.relatedTarget)) return;
      previewHovered = false;
      schedulePreviewClose(120);
    });
    el.querySelector('.orbit-preview__open').addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      var project = previewProject;
      var orbEl = previewOrbEl;
      closeOrbPreview(true);
      if (project && orbEl) zoomProject(project, orbEl);
    });
    return el;
  }

  function previewSizeFor(orb) {
    var width = clamp(window.innerWidth * 0.38, 216, 280);
    width = Math.min(width, window.innerWidth - 32);
    var height = Math.round(width * 9 / 16);
    var maxHeight = Math.max(110, window.innerHeight - 48);
    if (height > maxHeight) {
      height = maxHeight;
      width = Math.round(height * 16 / 9);
    }
    return { w: Math.round(width), h: height };
  }

  function padPreviewRect(r, pad) {
    if (!r) return null;
    pad = pad || 0;
    return { x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 };
  }

  function previewOverlap(a, b) {
    if (!a || !b) return 0;
    var x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
    var y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    return x * y;
  }

  function previewOutsideArea(r, vw, vh, margin) {
    var outside = 0;
    if (r.x < margin) outside += (margin - r.x) * r.h;
    if (r.y < margin) outside += (margin - r.y) * r.w;
    if (r.x + r.w > vw - margin) outside += (r.x + r.w - (vw - margin)) * r.h;
    if (r.y + r.h > vh - margin) outside += (r.y + r.h - (vh - margin)) * r.w;
    return outside;
  }

  function previewObstacles(ownOrb) {
    var list = [];
    orbs.forEach(function (orb) {
      if (orb === ownOrb || orb.screenX == null || orb.reveal == null || orb.reveal <= 0.01) return;
      var half = (orb.baseSize || 0) / 2;
      if (!half) return;
      list.push(padPreviewRect({ x: orb.screenX - half, y: orb.screenY - half, w: half * 2, h: half * 2 }, 4));
    });
    if (moonVisualRect) list.push(padPreviewRect(moonVisualRect, 12));
    [uiRects.nav, uiRects.back, uiRects.audio].forEach(function (rect) {
      if (rect) list.push(padPreviewRect(rect, 8));
    });
    if (uiRects.ocean) list.push(padPreviewRect(uiRects.ocean, 2));
    return list;
  }

  function orbStateFor(el) {
    if (!el) return null;
    if (el.el) return el;
    for (var i = 0; i < orbs.length; i++) if (orbs[i].el === el) return orbs[i];
    return null;
  }

  function placeOrbPreview(orbInput) {
    var orb = orbStateFor(orbInput) || orbInput;
    if (!previewEl || !orb || orb.screenX == null || orb.screenY == null) return;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var margin = 16;
    var size = previewSizeFor(orb);
    var w = size.w;
    var h = size.h;
    var half = (orb.baseSize || orbBaseSize || 64) / 2;
    var cx = orb.screenX;
    var cy = orb.screenY;
    var gap = 12;
    var orbRect = { x: cx - half, y: cy - half, w: half * 2, h: half * 2 };
    var obstacles = previewObstacles(orb);
    var dirX = cx - moonCenterX;
    var dirY = cy - moonCenterY;
    var dirLen = Math.hypot(dirX, dirY) || 1;

    function buildCandidates(w, h) {
      var sides = [
        { side: 'right', dx: 1, dy: 0, x: orbRect.x + orbRect.w + gap, y: cy - h / 2 },
        { side: 'left', dx: -1, dy: 0, x: orbRect.x - gap - w, y: cy - h / 2 },
        { side: 'top', dx: 0, dy: -1, x: cx - w / 2, y: orbRect.y - gap - h },
        { side: 'bottom', dx: 0, dy: 1, x: cx - w / 2, y: orbRect.y + orbRect.h + gap }
      ];
      var shifts = [0, -0.55, 0.55, -0.95, 0.95, -1.4, 1.4];
      var list = [];
      sides.forEach(function (s) {
        shifts.forEach(function (k) {
          var x = s.x;
          var y = s.y;
          if (s.side === 'right' || s.side === 'left') y += k * h;
          else x += k * w;
          list.push({ side: s.side, dx: s.dx, dy: s.dy, x: x, y: y, shift: Math.abs(k) });
        });
      });
      return list;
    }

    function evaluateSize(w, h) {
      var free = null;
      var freeScore = -Infinity;
      var fallback = null;
      var fallbackPenalty = Infinity;
      buildCandidates(w, h).forEach(function (c) {
        var r = { x: c.x, y: c.y, w: w, h: h };
        var outside = previewOutsideArea(r, vw, vh, margin);
        var overlap = 0;
        for (var i = 0; i < obstacles.length; i++) overlap += previewOverlap(r, obstacles[i]);
        if (!outside && !overlap) {
          var score = (c.dx * dirX + c.dy * dirY) / dirLen - c.shift * 0.12;
          if (score > freeScore) {
            freeScore = score;
            free = { side: c.side, r: r, free: true };
          }
          return;
        }
        var penalty = outside * 8 + overlap + c.shift * 40;
        if (penalty < fallbackPenalty) {
          fallbackPenalty = penalty;
          fallback = { side: c.side, r: r, free: false };
        }
      });
      return { w: w, h: h, free: free, fallback: fallback, penalty: fallbackPenalty };
    }

    var sizes = [size.w];
    if (size.w > 208) sizes.push(208);
    if (size.w > 184) sizes.push(184);
    if (size.w > 156) sizes.push(156);
    if (size.w > 140) sizes.push(140);
    var chosen = null;
    var fallbackResult = null;
    sizes.forEach(function (sw) {
      var sh = Math.round(sw * 9 / 16);
      var result = evaluateSize(sw, sh);
      if (result.free && !chosen) chosen = result;
      if (!fallbackResult || result.penalty < fallbackResult.penalty) fallbackResult = result;
    });
    if (!chosen) chosen = fallbackResult;
    if (!chosen || !(chosen.free || chosen.fallback)) return;
    var w = chosen.w;
    var h = chosen.h;
    var best = chosen.free || chosen.fallback;

    if (!best) return;
    var final = best.r;
    final.x = clamp(final.x, margin, Math.max(margin, vw - w - margin));
    final.y = clamp(final.y, margin, Math.max(margin, vh - h - margin));
    var minTop = margin;
    if (uiRects.nav) minTop = Math.max(minTop, uiRects.nav.bottom + 8);
    var maxBottom = vh - margin;
    if (uiRects.ocean) maxBottom = Math.min(maxBottom, uiRects.ocean.y - 8);
    var maxTop = maxBottom - h;
    if (maxTop < minTop) maxTop = maxBottom - h;
    final.y = clamp(final.y, Math.min(minTop, maxTop), Math.max(Math.min(minTop, maxTop), maxTop));
    var finalFree = previewOutsideArea(final, vw, vh, margin) === 0;
    if (finalFree) {
      for (var fi = 0; fi < obstacles.length; fi++) {
        if (previewOverlap(final, obstacles[fi]) > 0) { finalFree = false; break; }
      }
    }
    if (finalFree) best.free = true;

    previewEl.style.width = w + 'px';
    previewEl.style.height = h + 'px';
    previewEl.style.left = (final.x - moonLeft).toFixed(1) + 'px';
    previewEl.style.top = (final.y - moonTop).toFixed(1) + 'px';
    previewEl.setAttribute('data-side', best.side);
    previewEl.classList.toggle('is-overlap', !best.free);
    var origins = {
      right: '0% 50%',
      left: '100% 50%',
      top: '50% 100%',
      bottom: '50% 0%'
    };
    previewEl.style.transformOrigin = origins[best.side] || '0% 50%';
  }

  function destroyPreviewVideo() {
    if (!previewVideo) return;
    var video = previewVideo;
    previewVideo = null;
    try { video.pause(); } catch (e) {}
    try { video.removeAttribute('src'); } catch (e) {}
    try { video.load(); } catch (e) {}
    if (video.parentNode) video.parentNode.removeChild(video);
  }

  function openOrbPreview(project, orbEl) {
    var assets = previewMedia(project);
    if (!assets) return;
    if (!previewEl) ensureOrbPreview();
    if (!previewEl) return;
    measureLayout();
    if (previewOpen && previewProject === project && previewOrbEl === orbEl) {
      placeOrbPreview(orbEl);
      return;
    }
    closeOrbPreview(true);
    var token = ++previewToken;
    previewOpen = true;
    previewProject = project;
    previewOrbEl = orbEl;
    previewHovered = false;
    hoveredOrb = orbEl;
    if (orbEl) orbEl.classList.add('is-previewing');
    var poster = previewEl.querySelector('.orbit-preview__poster');
    var mediaBox = previewEl.querySelector('.orbit-preview__media');
    var num = previewEl.querySelector('.orbit-preview__num');
    var name = previewEl.querySelector('.orbit-preview__name');
    if (poster) poster.src = assets.poster;
    if (num) num.textContent = String((orbEl && orbEl.__projectIndex != null ? orbEl.__projectIndex : 0) + 1).padStart(2, '0');
    if (name) name.textContent = project.name || '';
    previewEl.classList.remove('is-open', 'is-playing', 'is-overlap');
    previewEl.hidden = false;
    previewEl.setAttribute('aria-hidden', 'false');
    placeOrbPreview(orbEl);

    var video = document.createElement('video');
    video.className = 'orbit-preview__video';
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('loop', '');
    video.setAttribute('aria-hidden', 'true');
    video.tabIndex = -1;
    video.addEventListener('playing', function () {
      if (token === previewToken && previewVideo === video) previewEl.classList.add('is-playing');
    });
    video.addEventListener('error', function () {
      if (token === previewToken && previewVideo === video) destroyPreviewVideo();
    });
    video.src = assets.preview;
    mediaBox.appendChild(video);
    previewVideo = video;
    try { video.load(); } catch (e) {}
    var promise = video.play();
    if (promise && promise.catch) promise.catch(function () {});
    orbitPaused = true;
    orbitSpeed = 0;
    requestAnimationFrame(function () {
      if (token !== previewToken || !previewOpen) return;
      previewEl.classList.add('is-open');
    });
  }

  function closeOrbPreview(immediate) {
    ++previewToken;
    clearTimeout(previewOpenTimer);
    clearTimeout(previewCloseTimer);
    clearTimeout(previewHideTimer);
    previewOpen = false;
    previewHovered = false;
    hoveredOrb = null;
    destroyPreviewVideo();
    if (previewOrbEl) previewOrbEl.classList.remove('is-previewing');
    previewOrbEl = null;
    previewProject = null;
    if (!previewEl) return;
    previewEl.classList.remove('is-open', 'is-playing', 'is-overlap');
    previewEl.setAttribute('aria-hidden', 'true');
    if (immediate) {
      previewEl.hidden = true;
    } else {
      previewHideTimer = setTimeout(function () {
        if (!previewOpen && previewEl) previewEl.hidden = true;
      }, 230);
    }
  }

  function cancelPreviewClose() {
    clearTimeout(previewCloseTimer);
    clearTimeout(previewHideTimer);
  }

  function schedulePreviewOpen(project, orbEl, delay) {
    clearTimeout(previewOpenTimer);
    previewOpenTimer = setTimeout(function () {
      if (isTouch) return;
      if (hoveredOrb !== orbEl && document.activeElement !== orbEl) return;
      openOrbPreview(project, orbEl);
    }, delay == null ? 150 : delay);
  }

  function schedulePreviewClose(delay) {
    clearTimeout(previewCloseTimer);
    previewCloseTimer = setTimeout(function () {
      if (previewHovered) return;
      if (hoveredOrb && hoveredOrb.matches(':hover')) return;
      if (previewEl && previewEl.contains(document.activeElement)) return;
      if (previewOrbEl && previewOrbEl === document.activeElement) return;
      closeOrbPreview(false);
      if (!projectModal.open && !reelModal.open && !hoveredOrb && stateIndex !== 3) {
        orbitPaused = false;
      }
    }, delay == null ? 120 : delay);
  }

  function orbPointerEnter(project, orbEl) {
    if (isTouch || !previewMedia(project)) {
      if (!isTouch) {
        hoveredOrb = orbEl;
        cancelPreviewClose();
        orbitPaused = true;
        orbitSpeed = 0;
      }
      return;
    }
    hoveredOrb = orbEl;
    cancelPreviewClose();
    orbitPaused = true;
    orbitSpeed = 0;
    if (previewOpen && previewProject === project && previewOrbEl === orbEl) return;
    schedulePreviewOpen(project, orbEl, 150);
  }

  function orbPointerLeave(project, orbEl) {
    if (isTouch) return;
    if (hoveredOrb === orbEl) hoveredOrb = null;
    clearTimeout(previewOpenTimer);
    schedulePreviewClose(120);
  }

  function orbFocus(project, orbEl) {
    if (!orbEl.matches(':focus-visible')) return;
    hoveredOrb = orbEl;
    cancelPreviewClose();
    orbitPaused = true;
    orbitSpeed = 0;
    if (!previewMedia(project)) return;
    schedulePreviewOpen(project, orbEl, 120);
  }

  function orbBlur(project, orbEl) {
    if (previewEl && previewEl.contains(document.activeElement)) return;
    if (hoveredOrb === orbEl) hoveredOrb = null;
    clearTimeout(previewOpenTimer);
    schedulePreviewClose(120);
  }

  function orbActivate(project, orbEl, event) {
    var hasPreview = !!previewMedia(project);
    if (isTouch && hasPreview) {
      if (previewOpen && previewProject === project) {
        closeOrbPreview(true);
        zoomProject(project, orbEl);
      } else {
        clearTimeout(previewOpenTimer);
        clearTimeout(previewCloseTimer);
        openOrbPreview(project, orbEl);
      }
      return;
    }
    closeOrbPreview(true);
    zoomProject(project, orbEl);
  }

  function updateOrbs(dt) {
    if (!moonSystem) return;
    var canOrbit = (stateIndex === 1 || stateIndex === 2) && activeCategory &&
      !orbitPaused && !projectModal.open && !reelModal.open && !reduceMotion;
    var targetSpeed = canOrbit ? 1 : 0;
    orbitSpeed += (targetSpeed - orbitSpeed) * Math.min(1, dt * 5);
    orbitTime += dt * orbitSpeed;

    categoryProgress += (categoryTarget - categoryProgress) * Math.min(1, dt * 6.5);
    if (categoryTarget === 0 && categoryProgress < 0.002) {
      categoryProgress = 0;
      activeCategory = null;
    }

    var size = moonSize;
    if (!size) { measureLayout(); size = moonSize; }
    if (!size) return;
    var rx = size * 0.46;
    var ry = size * 0.19;
    var ringW = (rx * 2).toFixed(1) + 'px';
    var ringH = (ry * 2).toFixed(1) + 'px';
    if (ringW !== lastRingW || ringH !== lastRingH) {
      moonSystem.style.setProperty('--ring-w', ringW);
      moonSystem.style.setProperty('--ring-h', ringH);
      lastRingW = ringW;
      lastRingH = ringH;
    }
    var tilt = -0.10472; /* -6deg */
    var ct = Math.cos(tilt), st = Math.sin(tilt);

    var visible = activeCategory ? orbs.filter(function (orb) { return orb.category === activeCategory; }) : [];
    var reveal = easeOutCubic(categoryProgress);
    var mx = mouse.active ? mouse.x * window.innerWidth : -9999;
    var my = mouse.active ? mouse.y * window.innerHeight : -9999;

    orbs.forEach(function (orb) {
      var index = visible.indexOf(orb);
      if (index === -1 || reveal <= 0.001) {
        orb.el.classList.add('is-hidden');
        orb.el.classList.remove('is-near', 'is-left');
        orb.reveal = 0;
        orb.opacity = 0;
        orb.front = 0;
        orb.scale = 0.2;
        orb.screenX = null;
        orb.screenY = null;
        orb.baseSize = 0;
        orb.near = false;
        return;
      }

      orb.el.classList.remove('is-hidden');
      var base = (index / Math.max(1, visible.length)) * TAU - Math.PI / 2;
      var angle = base + orbitTime * 0.1;
      var front = (Math.sin(angle) + 1) / 2;
      var x = Math.cos(angle) * rx;
      var y = Math.sin(angle) * ry;
      var xr = x * ct - y * st;
      var yr = x * st + y * ct;
      var scale = 0.62 + front * 0.5;
      var opacity = 0.32 + front * 0.68;
      var z = reveal < 0.5 ? 1 : (front >= 0.5 ? 20 + Math.round(front * 6) : 1 + Math.round((1 - front) * 6));
      var shownScale = 0.2 + (scale - 0.2) * reveal;
      var transform = 'translate3d(' + (xr * reveal).toFixed(2) + 'px,' + (yr * reveal).toFixed(2) + 'px,0) translate(-50%,-50%) scale(' + shownScale.toFixed(3) + ')';
      var opacityValue = (opacity * reveal).toFixed(3);
      var zValue = String(z);
      if (orb.lastTransform !== transform) { orb.el.style.transform = transform; orb.lastTransform = transform; }
      if (orb.lastOpacity !== opacityValue) { orb.el.style.opacity = opacityValue; orb.lastOpacity = opacityValue; }
      if (orb.lastZ !== zValue) { orb.el.style.zIndex = zValue; orb.lastZ = zValue; }
      orb.el.classList.toggle('is-left', xr < 0);

      var centerX = moonCenterX + xr * reveal;
      var centerY = moonCenterY + yr * reveal;
      var baseSize = orbBaseSize * shownScale;
      var near = Math.hypot(centerX - mx, centerY - my) < baseSize * 0.5 + 55;
      orb.el.classList.toggle('is-near', near);
      orb.reveal = reveal;
      orb.opacity = opacity * reveal;
      orb.front = front;
      orb.scale = shownScale;
      orb.screenX = centerX;
      orb.screenY = centerY;
      orb.baseSize = baseSize;
      orb.near = near;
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

  function cachedRect(el) {
    if (!el) return null;
    var cs = window.getComputedStyle(el);
    if (el.hidden || cs.display === 'none' || cs.visibility === 'hidden') return null;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return { x: r.left, y: r.top, w: r.width, h: r.height, right: r.right, bottom: r.bottom };
  }

  function measureLayout() {
    if (moonSystem) {
      var mr = moonSystem.getBoundingClientRect();
      moonSize = mr.width;
      moonCenterX = mr.left + mr.width / 2;
      moonCenterY = mr.top + mr.height / 2;
      moonLeft = mr.left;
      moonTop = mr.top;
      moonW = mr.width;
      moonH = mr.height;
    }
    moonVisualRect = cachedRect(moonEl);
    uiRects.nav = cachedRect($('#nav'));
    uiRects.back = cachedRect(orbitBack);
    uiRects.audio = cachedRect($('.audio-player'));
    uiRects.ocean = cachedRect(ocean);
    var cs = window.getComputedStyle(document.documentElement);
    orbBaseSize = parseFloat(cs.getPropertyValue('--orb')) || 100;
    if (ocean) {
      oceanW = ocean.clientWidth;
      oceanH = ocean.clientHeight;
      oceanLeft = ocean.getBoundingClientRect().left;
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
    measureLayout();
    positionCategoryButtons();
    if (previewOpen && previewOrbEl) {
      updateOrbs(0);
      placeOrbPreview(previewOrbEl);
    }
  }

  function reflectionSource(project) {
    var src = orbImageSrc(project);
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

  function reflectionCanvasFor(project) {
    var cached = reflectionCanvases[project.id];
    if (cached) return cached;
    var img = reflectionSource(project);
    if (!img) return null;
    var W = 192, H = 256;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var sourceW = img.naturalWidth, sourceH = img.naturalHeight;
    var slices = 18;
    ctx.filter = 'sepia(0.58) saturate(0.42) contrast(0.95) brightness(0.9)';
    for (var s = 0; s < slices; s++) {
      var t = s / slices;
      var srcY = Math.max(0, sourceH * (1 - t) - sourceH / slices);
      var dy = t * H;
      var dw = W * (0.82 + t * 0.16);
      var dx = (W - dw) / 2 + Math.sin(t * 6.5 + project.id.length) * (1 + t * 5);
      ctx.globalAlpha = Math.pow(1 - t, 1.15) * 0.9;
      ctx.drawImage(img, 0, srcY, sourceW, Math.max(1, sourceH / slices), dx, dy, dw, H / slices + 0.6);
    }
    // Difumina los bordes laterales del reflejo para que no se vea el rectángulo.
    ctx.filter = 'none';
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-in';
    var edge = ctx.createLinearGradient(0, 0, W, 0);
    edge.addColorStop(0, 'rgba(0,0,0,0)');
    edge.addColorStop(0.18, 'rgba(0,0,0,1)');
    edge.addColorStop(0.82, 'rgba(0,0,0,1)');
    edge.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    reflectionCanvases[project.id] = canvas;
    return canvas;
  }

  function drawOcean(now) {
    if (!ocean || !oceanCanvas || !oceanCtx) return;
    var w = oceanW || ocean.clientWidth;
    var h = oceanH || ocean.clientHeight;
    if (!w || !h) return;
    var dpr = Math.min(1.5, window.devicePixelRatio || 1);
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

    // Reflejos de las esferas: un único drawImage por orbe usando un canvas
    // de reflejo pre-horneado (espejado, sepia y ondulación ya aplicados).
    if (activeCategory && categoryProgress > 0.01 &&
        stateIndex !== 3 && !projectModal.open && !reelModal.open) {
      orbs.forEach(function (orb) {
        if (orb.category !== activeCategory) return;
        if (orb.reveal == null || orb.reveal <= 0.001 || orb.screenX == null) return;
        var fade = clamp(orb.opacity || 0, 0, 1);
        if (fade <= 0.001) return;
        var cx = orb.screenX - oceanLeft;
        if (cx < -110 || cx > w + 110) return;
        var refl = reflectionCanvasFor(orb.project);
        if (!refl) return;
        var near = orb.near === true;
        var boost = near ? 1.35 : 1;
        var baseSize = clamp((orb.baseSize || 0) * 0.95, 44, 96);
        var reflH = clamp(baseSize * 0.95 + h * 0.06, 44, h * 0.92);
        var top = h * 0.035 + Math.sin(time * 0.7 + cx * 0.012) * 2.2;
        var dw = baseSize * 1.4;
        ctx.save();
        ctx.globalAlpha = (0.38 + tide * 0.12) * boost * fade;
        ctx.drawImage(refl, cx - dw / 2, top, dw, reflH);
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
    if (document.hidden) {
      loopRaf = requestAnimationFrame(loop);
      return;
    }
    if (!loopLast) loopLast = now;
    var dt = Math.min(0.05, Math.max(0.001, (now - loopLast) / 1000));
    loopLast = now;
    var w = window.innerWidth, h = window.innerHeight;
    var orbsActive = !!activeCategory && stateIndex !== 3 &&
      !projectModal.open && !reelModal.open;
    if (orbsActive) updateOrbs(dt);
    // El mar se anima siempre en la vista principal; solo se pausa con un modal abierto.
    if (!projectModal.open && !reelModal.open) drawOcean(now);
    drawStarfield(skyCtx, w, h, mainStars, mainLinks, reduceMotion ? 0 : now / 1000, false);
    if (phase === 'intro') {
      drawStarfield(introCtx, w, h, introStars, introLinks, reduceMotion ? 0 : now / 1000, true);
    }
    if (orbCanvases.length) drawOrbCanvases(now);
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

  /* ── Modal de proyecto: secciones + carrusel ─────────────────────── */
  function projectSlides(project) {
    var list = [];
    var media = project.media;
    if (media && media.type === 'video' && media.src) {
      list.push({ type: 'video', src: media.src, poster: media.posterLarge || media.poster || '', label: project.name });
    } else if (media && media.type === 'image' && media.src) {
      list.push({ type: 'image', src: media.src, poster: media.poster || media.src, label: project.name });
    }
    (project.gallery || []).forEach(function (src, index) {
      if (src) list.push({ type: 'image', src: src, poster: src, label: project.name + ' · ' + (index + 1) });
    });
    return list;
  }

  function slideMediaHtml(slide, index) {
    if (slide.type === 'video') {
      return '<video class="nier-carousel__video" controls playsinline preload="none" poster="' + esc(slide.poster) + '">' +
        '<source src="' + esc(slide.src) + '" type="video/mp4"></video>';
    }
    return '<img src="' + esc(slide.src) + '" alt="' + esc(slide.label) + '" loading="' + (index ? 'lazy' : 'eager') + '">';
  }

  function renderCarousel(slides) {
    if (!slides.length) return '';
    var multi = slides.length > 1;
    var slidesHtml = slides.map(function (slide, index) {
      return '<figure class="nier-carousel__slide' + (index === 0 ? ' is-active' : '') + '" data-slide="' + index + '">' +
        slideMediaHtml(slide, index) + '</figure>';
    }).join('');
    var dots = slides.map(function (slide, index) {
      return '<button class="nier-carousel__dot' + (index === 0 ? ' is-active' : '') + '" type="button" data-carousel-dot="' + index + '" aria-label="' + (index + 1) + ' / ' + slides.length + '"></button>';
    }).join('');
    return '<div class="nier-carousel" id="nier-carousel">' +
      '<div class="nier-carousel__viewport">' +
        '<div class="nier-carousel__track">' + slidesHtml + '</div>' +
        (multi ? '<button class="nier-carousel__nav nier-carousel__nav--prev" type="button" data-carousel-prev aria-label="' + esc(t('galleryPrev', 'Anterior')) + '">‹</button>' : '') +
        (multi ? '<button class="nier-carousel__nav nier-carousel__nav--next" type="button" data-carousel-next aria-label="' + esc(t('galleryNext', 'Siguiente')) + '">›</button>' : '') +
        '<span class="nier-carousel__count" id="nier-carousel-count">01 / ' + pad(slides.length) + '</span>' +
      '</div>' +
      (multi ? '<div class="nier-carousel__dots" id="nier-carousel-dots">' + dots + '</div>' : '') +
    '</div>';
  }

  function carouselStopTimer() { window.clearTimeout(carouselTimer); carouselTimer = 0; }

  function carouselStartTimer() {
    carouselStopTimer();
    if (carouselSlides.length < 2 || carouselHover || carouselVideoPlaying) return;
    carouselTimer = window.setTimeout(function () {
      carouselGoTo(carouselIndex + 1);
    }, 5000);
  }

  function carouselGoTo(index) {
    if (!carouselSlides.length) return;
    carouselIndex = ((index % carouselSlides.length) + carouselSlides.length) % carouselSlides.length;
    $$('.nier-carousel__slide', projectModal).forEach(function (slide, i) {
      var active = i === carouselIndex;
      slide.classList.toggle('is-active', active);
      if (!active) {
        var video = slide.querySelector('video');
        if (video) { try { video.pause(); } catch (e) {} }
      }
    });
    $$('[data-carousel-dot]', projectModal).forEach(function (dot, i) {
      dot.classList.toggle('is-active', i === carouselIndex);
    });
    $$('[data-gallery-slide]', projectModal).forEach(function (thumb, i) {
      thumb.classList.toggle('is-active', i === carouselIndex);
    });
    var count = $('#nier-carousel-count', projectModal);
    if (count) count.textContent = pad(carouselIndex + 1) + ' / ' + pad(carouselSlides.length);
    carouselStartTimer();
  }

  function stopCarousel() {
    carouselStopTimer();
    carouselHover = false;
    carouselVideoPlaying = false;
    $$('#nier-carousel video', projectModal).forEach(function (video) {
      try { video.pause(); } catch (e) {}
    });
  }

  function bindCarousel() {
    var root = $('#nier-carousel', projectModal);
    if (!root) { carouselSlides = []; return; }
    carouselIndex = 0;
    carouselHover = false;
    carouselVideoPlaying = false;
    root.addEventListener('mouseenter', function () { carouselHover = true; carouselStopTimer(); });
    root.addEventListener('mouseleave', function () { carouselHover = false; carouselStartTimer(); });
    root.addEventListener('focusin', function () { carouselHover = true; carouselStopTimer(); });
    root.addEventListener('focusout', function (event) {
      if (!root.contains(event.relatedTarget)) { carouselHover = false; carouselStartTimer(); }
    });
    root.addEventListener('click', function (event) {
      if (event.target.closest('[data-carousel-prev]')) { carouselGoTo(carouselIndex - 1); return; }
      if (event.target.closest('[data-carousel-next]')) { carouselGoTo(carouselIndex + 1); return; }
      var dot = event.target.closest('[data-carousel-dot]');
      if (dot) carouselGoTo(Number(dot.getAttribute('data-carousel-dot')));
    });
    $$('#nier-carousel video', projectModal).forEach(function (video) {
      video.addEventListener('play', function () { carouselVideoPlaying = true; carouselStopTimer(); });
      video.addEventListener('pause', function () { carouselVideoPlaying = false; carouselStartTimer(); });
      video.addEventListener('ended', function () { carouselVideoPlaying = false; carouselStartTimer(); });
    });
    carouselGoTo(0);
  }

  function modalRow(label, value) {
    if (value == null || value === '') return '';
    return '<div class="nier-row"><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>';
  }

  function renderTabPanel(project, tab) {
    var summary = tp(project, 'summary', project.summary);
    var status = tp(project, 'status', project.status);
    var genre = tp(project, 'genre', project.genre || '');
    var role = tp(project, 'role', project.role || '');
    var patterns = (tp(project, 'patterns', project.patterns) || []).slice(0, 3);
    var tags = (project.tags || []).map(function (item) { return '<span>' + esc(item) + '</span>'; }).join('');
    var bars = (project.bars || []).slice(0, 2).map(function (bar, index) {
      var label = index === 0 ? t('barArchitecture', 'Arquitectura & Sistemas') : t('barGameplay', 'Gameplay & Pulido');
      return '<div class="nier-hp">' +
        '<div class="nier-hp__label"><span>' + esc(label) + '</span><span>' + bar.value + '%</span></div>' +
        '<div class="nier-hp__track"><i class="nier-hp__fill" style="width:' + bar.value + '%"></i></div>' +
      '</div>';
    }).join('');

    if (tab === 'info') {
      return (summary ? '<p class="nier-tab-lead">' + esc(summary) + '</p>' : '') +
        '<dl class="nier-rows">' +
          modalRow(t('labelGenre', 'GÉNERO'), genre) +
          modalRow(t('labelYear', 'AÑO'), project.year) +
          modalRow(t('labelRole', 'ROL'), role) +
          modalRow(t('labelStatus', 'ESTADO'), status) +
        '</dl>';
    }
    if (tab === 'architecture') {
      return '<dl class="nier-rows">' + modalRow(t('labelEngine', 'MOTOR'), project.engine) + '</dl>' +
        (patterns.length ? '<div class="nier-modal__sectionhead">' + esc(t('patternsLabel', 'DECISIONES TÉCNICAS')) + '</div><ul class="nier-modal__patterns">' + patterns.map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('') + '</ul>' : '');
    }
    if (tab === 'status') {
      return '<dl class="nier-rows">' + modalRow(t('labelPhase', 'FASE'), status) + '</dl>' +
        (bars ? '<div class="nier-hp-list">' + bars + '</div>' : '');
    }
    if (tab === 'tech') {
      return tags ? '<div class="nier-modal__tags">' + tags + '</div>' : '';
    }
    if (tab === 'gallery') {
      var thumbs = carouselSlides.map(function (slide, index) {
        var media = slide.type === 'video'
          ? (slide.poster ? '<img src="' + esc(slide.poster) + '" alt="" loading="lazy">' : '<span class="nier-gallery-thumb__empty">▶</span>')
          : '<img src="' + esc(slide.src) + '" alt="" loading="lazy">';
        return '<button class="nier-gallery-thumb' + (index === carouselIndex ? ' is-active' : '') + '" type="button" data-gallery-slide="' + index + '">' +
          media + (slide.type === 'video' ? '<span class="nier-gallery-thumb__play">▶</span>' : '') +
          '<span class="nier-gallery-thumb__num">' + pad(index + 1) + '</span></button>';
      }).join('');
      return '<div class="nier-gallery-grid">' + thumbs + '</div>';
    }
    return '';
  }

  function bindModalTabs(project) {
    var panel = $('#nier-modal-panel', projectModal);
    $$('[data-modal-tab]', projectModal).forEach(function (button) {
      button.addEventListener('click', function () {
        activeModalTab = button.getAttribute('data-modal-tab');
        $$('[data-modal-tab]', projectModal).forEach(function (tab) {
          tab.classList.toggle('is-active', tab === button);
        });
        if (panel) panel.innerHTML = renderTabPanel(project, activeModalTab);
      });
    });
    if (panel) {
      panel.addEventListener('click', function (event) {
        var thumb = event.target.closest('[data-gallery-slide]');
        if (thumb) carouselGoTo(Number(thumb.getAttribute('data-gallery-slide')));
      });
    }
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
    closeOrbPreview(true);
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
    window.clearTimeout(zoomTimer);
    zoomTimer = window.setTimeout(function () {
      openProject(project);
      zoomTimer = window.setTimeout(cleanupZoom, 430);
    }, 560);
  }

  function openProject(project) {
    if (!project || !projectModal) return;
    closeReel();
    if (!window.NierPanel) return;
    window.NierPanel.mount(projectModal, project, {
      onClose: function () { closeProject(); }
    });
    if (!projectModal.open) showModal(projectModal);
  }
  function closeProject() { if (projectModal && projectModal.open) projectModal.close(); }

  /* ── Modal de reel ──────────────────────────────────────────────── */
  function openReel() {
    if (!reelModal) return;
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
      if (gateOpen || confirmOpen) return;
      if (e.target && e.target.closest && e.target.closest('#intro-enter')) {
        e.preventDefault();
      }
      if (phase === 'intro') continueFromWelcome();
    });

    $$('[data-state]').filter(function (el) { return el !== app; }).forEach(function (button) {
      button.addEventListener('click', function () {
        if (gateOpen || confirmOpen) return;
        if (phase === 'intro') enterMain();
        setState(button.getAttribute('data-state'));
      });
    });

    categoryButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        if (gateOpen || confirmOpen) return;
        if (phase === 'intro') enterMain();
        setState(button.getAttribute('data-category') === 'apps' ? 2 : 1);
      });
    });
    if (orbitBack) orbitBack.addEventListener('click', function () { setState(0); });

    if (langToggle && langList) {
      langToggle.addEventListener('click', function (event) {
        event.stopPropagation();
        if (langOpen) closeLangSelect(true);
        else openLangSelect();
      });
      langList.addEventListener('click', function (event) {
        var option = event.target.closest ? event.target.closest('.lang-select__option') : null;
        if (option) chooseLangOption(option);
      });
      langToggle.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          openLangSelect();
        } else if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (langOpen) closeLangSelect(true);
          else openLangSelect();
        } else if (event.key === 'Escape' && langOpen) {
          event.preventDefault();
          event.stopPropagation();
          closeLangSelect(true);
        }
      });
      langList.addEventListener('keydown', function (event) {
        var count = langOptions.length;
        if (!count) return;
        var index = langOptions.indexOf(document.activeElement);
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          langOptions[(index + 1 + count) % count].focus();
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          langOptions[index <= 0 ? count - 1 : index - 1].focus();
        } else if (event.key === 'Home') {
          event.preventDefault();
          langOptions[0].focus();
        } else if (event.key === 'End') {
          event.preventDefault();
          langOptions[count - 1].focus();
        } else if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          chooseLangOption(document.activeElement);
        } else if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          closeLangSelect(true);
        } else if (event.key === 'Tab') {
          closeLangSelect(false);
        }
      });
      document.addEventListener('click', function (event) {
        if (!langOpen) return;
        if (event.target.closest && event.target.closest('#lang-select')) return;
        closeLangSelect(false);
      });
    }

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
      if (window.NierPanel) window.NierPanel.destroy(projectModal);
      else projectModal.innerHTML = '';
      orbitPaused = false;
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
    });

    if (ocean) {
      ocean.addEventListener('click', function () {
        if (!window.GDAudio) return;
        try {
          window.GDAudio.saveState();
          var url = new URL(ocean.href, window.location.href);
          url.searchParams.set('audio', JSON.stringify(window.GDAudio.getState()));
          ocean.href = url.toString();
        } catch (e) {}
      });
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
      if (gateOpen || confirmOpen) return;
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
      if (gateOpen || confirmOpen) { touchStartY = null; return; }
      if (projectModal.open || reelModal.open) { touchStartY = null; return; }
      if (isOverPanelScroll(event.target)) { touchStartY = null; return; }
      if (event.touches.length !== 1) { touchStartY = null; return; }
      touchStartY = event.touches[0].clientY;
    }, { passive: true });

    window.addEventListener('touchmove', function (event) {
      if (gateOpen || confirmOpen) return;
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
      if (event.key !== 'Escape' || gateOpen || confirmOpen) return;
      if (projectModal.open || reelModal.open || stateIndex === 3) {
        if (window.GDAudio) window.GDAudio.playSfx('secondary');
      }
    }, true);

    document.addEventListener('keydown', function (event) {
      if (projectModal.open || reelModal.open) return;
      if (gateOpen || confirmOpen) return;
      if (event.key === 'Escape') {
        if (previewOpen) {
          closeOrbPreview(true);
          orbitPaused = false;
          return;
        }
        if (stateIndex === 3) setState(0);
        return;
      }
      if (/^(input|textarea|select)$/i.test((event.target && event.target.tagName) || '')) return;
      if (phase === 'intro' && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        continueFromWelcome();
        return;
      }
      if (event.key === 'ArrowDown' && phase === 'main') { event.preventDefault(); if (stateIndex < 3) setState(stateIndex + 1); }
      else if (event.key === 'ArrowUp' && phase === 'main') {
        event.preventDefault();
        if (stateIndex > 0) setState(stateIndex - 1); else showIntro();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { cancelAnimationFrame(loopRaf); loopRaf = 0; }
      else startLoop();
    });
  }

  /* ── Arranque ───────────────────────────────────────────────────── */
  function init() {
    if (I18N) I18N.setLang(lang);
    document.documentElement.lang = lang;
    activeCategory = null;
    categoryProgress = 0;
    categoryTarget = 0;
    about.inert = true;
    about.setAttribute('aria-hidden', 'true');
    app.setAttribute('data-state', '0');
    applyStaticI18n();
    renderIdentity();
    renderOrbs();
    renderAbout();
    updateLangSelect();
    updateOrbitMode();
    syncEmptyCategory();
    resizeCanvases();
    window.addEventListener('load', function () {
      measureLayout();
      if (previewOpen && previewOrbEl) placeOrbPreview(previewOrbEl);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measureLayout).catch(function () {});
    }
    if (window.ResizeObserver && ocean) {
      new ResizeObserver(function () {
        measureLayout();
      }).observe(ocean);
    }
    bindEvents();
    setupLanguageGate();
    setupEntry();
    requestAnimationFrame(function () { app.classList.add('is-ready'); });
    startLoop();
  }

  init();
})();
