/* =============================================================================
 * nier-panel.js — panel de proyecto compartido por el portafolio y el océano.
 * Un solo componente, un solo CSS y el mismo tamaño en ambos accesos.
 * ========================================================================== */
(function () {
  'use strict';

  var I18N = window.I18N || null;
  var AUTO_MS = 5000;

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function lang() { return I18N ? I18N.getLang() : 'es'; }
  function t(key, fallback) { return I18N ? I18N.ui(lang(), key, fallback) : fallback; }
  function tp(project, key, fallback) { return I18N ? I18N.field(lang(), 'projects', project.id, key, fallback) : fallback; }
  function categoryLabel(project) { return t(project.category === 'apps' ? 'navApps' : 'navGames', project.category === 'apps' ? 'APPS' : 'JUEGOS'); }

  function projectSlides(project) {
    var slides = [];
    var media = project.media;
    if (media && media.type === 'video' && media.src) {
      slides.push({ type: 'video', src: media.src, poster: media.posterLarge || media.poster || '', label: project.name });
    } else if (media && media.type === 'image' && media.src) {
      slides.push({ type: 'image', src: media.src, poster: media.poster || media.src, label: project.name });
    }
    (project.gallery || []).forEach(function (src, index) {
      if (src) slides.push({ type: 'image', src: src, poster: src, label: project.name + ' · ' + (index + 1) });
    });
    return slides;
  }

  function slideHtml(slide, index) {
    if (slide.type === 'video') {
      return '<video controls playsinline preload="none" poster="' + esc(slide.poster) + '">' +
        '<source src="' + esc(slide.src) + '" type="video/mp4"></video>';
    }
    return '<img src="' + esc(slide.src) + '" alt="' + esc(slide.label) + '" loading="' + (index ? 'lazy' : 'eager') + '">';
  }

  function carouselHtml(slides) {
    if (!slides.length) return '';
    var multi = slides.length > 1;
    var body = slides.map(function (slide, index) {
      return '<figure class="nier-panel__slide' + (index === 0 ? ' is-active' : '') + '" data-panel-slide="' + index + '">' +
        slideHtml(slide, index) + '</figure>';
    }).join('');
    var dots = slides.map(function (slide, index) {
      return '<button class="nier-panel__dot' + (index === 0 ? ' is-active' : '') + '" type="button" data-panel-dot="' + index + '" aria-label="' + (index + 1) + ' / ' + slides.length + '"></button>';
    }).join('');
    return '<div class="nier-panel__carousel">' +
      '<div class="nier-panel__viewport">' +
        '<div class="nier-panel__track">' + body + '</div>' +
        (multi ? '<button class="nier-panel__nav nier-panel__nav--prev" type="button" data-panel-prev aria-label="' + esc(t('galleryPrev', 'Anterior')) + '">‹</button>' : '') +
        (multi ? '<button class="nier-panel__nav nier-panel__nav--next" type="button" data-panel-next aria-label="' + esc(t('galleryNext', 'Siguiente')) + '">›</button>' : '') +
      '</div>' +
      '<div class="nier-panel__carouselfoot">' +
        '<div class="nier-panel__dots">' + (multi ? dots : '') + '</div>' +
        '<span class="nier-panel__count" data-panel-count>01 / ' + pad(slides.length) + '</span>' +
      '</div>' +
    '</div>';
  }

  function modalRow(label, value) {
    if (value == null || value === '') return '';
    return '<div class="nier-panel__row"><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>';
  }

  function renderTab(project, tab, slides) {
    var summary = tp(project, 'summary', project.summary || '');
    var description = tp(project, 'description', project.description || '');
    var status = tp(project, 'status', project.status || '');
    var genre = tp(project, 'genre', project.genre || '');
    var role = tp(project, 'role', project.role || '');
    var patterns = (tp(project, 'patterns', project.patterns) || []).slice(0, 3);
    var tags = project.tags || [];
    var bars = project.bars || [];

    if (tab === 'info') {
      return (summary ? '<p class="nier-panel__lead">' + esc(summary) + '</p>' : '') +
        (description ? '<p class="nier-panel__description">' + esc(description) + '</p>' : '') +
        '<dl class="nier-panel__rows">' +
          modalRow(t('labelGenre', 'GÉNERO'), genre) +
          modalRow(t('labelYear', 'AÑO'), project.year) +
          modalRow(t('labelRole', 'ROL'), role) +
          modalRow(t('labelStatus', 'ESTADO'), status) +
        '</dl>';
    }
    if (tab === 'architecture') {
      return '<dl class="nier-panel__rows">' + modalRow(t('labelEngine', 'MOTOR'), project.engine) + '</dl>' +
        (patterns.length ? '<div class="nier-panel__sectionhead">' + esc(t('patternsLabel', 'DECISIONES TÉCNICAS')) + '</div>' +
          '<ul class="nier-panel__patterns">' + patterns.map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('') + '</ul>' : '');
    }
    if (tab === 'status') {
      var hp = bars.slice(0, 2).map(function (bar, index) {
        var label = index === 0 ? t('barArchitecture', 'Arquitectura & Sistemas') : t('barGameplay', 'Gameplay & Pulido');
        return '<div class="nier-panel__hp">' +
          '<div class="nier-panel__hp__label"><span>' + esc(label) + '</span><span>' + bar.value + '%</span></div>' +
          '<div class="nier-panel__hp__track"><i class="nier-panel__hp__fill" style="width:' + bar.value + '%"></i></div>' +
        '</div>';
      }).join('');
      return '<dl class="nier-panel__rows">' + modalRow(t('labelPhase', 'FASE'), status) + '</dl>' +
        (hp ? '<div class="nier-panel__hp-list">' + hp + '</div>' : '');
    }
    if (tab === 'tech') {
      return tags.length ? '<div class="nier-panel__tags">' + tags.map(function (tag) { return '<span>' + esc(tag) + '</span>'; }).join('') + '</div>' : '';
    }
    if (tab === 'gallery') {
      var thumbs = slides.map(function (slide, index) {
        var media = slide.type === 'video'
          ? (slide.poster ? '<img src="' + esc(slide.poster) + '" alt="" loading="lazy">' : '')
          : '<img src="' + esc(slide.src) + '" alt="" loading="lazy">';
        return '<button class="nier-panel__thumb' + (index === 0 ? ' is-active' : '') + '" type="button" data-panel-gallery="' + index + '">' +
          media + (slide.type === 'video' ? '<span class="nier-panel__thumb-play">▶</span>' : '') +
          '<span class="nier-panel__thumb-num">' + pad(index + 1) + '</span></button>';
      }).join('');
      return '<div class="nier-panel__gallery">' + thumbs + '</div>';
    }
    return '';
  }

  function destroy(host) {
    if (!host || !host.__nierPanel) return;
    var state = host.__nierPanel;
    window.clearTimeout(state.timer);
    state.timer = 0;
    if (state.root) {
      Array.prototype.forEach.call(state.root.querySelectorAll('video'), function (video) {
        try { video.pause(); } catch (e) {}
      });
    }
    host.__nierPanel = null;
    host.innerHTML = '';
  }

  function mount(host, project, options) {
    if (!host || !project) return null;
    options = options || {};
    destroy(host);

    var slides = projectSlides(project);
    var tabDefs = [
      { id: 'info', label: t('tabInfo', 'INFORMACIÓN'), show: true },
      { id: 'architecture', label: t('tabArchitecture', 'ARQUITECTURA'), show: !!(project.engine || (project.patterns || []).length) },
      { id: 'status', label: t('tabStatus', 'ESTADO'), show: !!(project.status || (project.bars || []).length) },
      { id: 'tech', label: t('tabTech', 'TECNOLOGÍAS'), show: !!(project.tags || []).length },
      { id: 'gallery', label: t('tabGallery', 'GALERÍA'), show: slides.length > 0 }
    ].filter(function (tab) { return tab.show; });
    var activeTab = tabDefs.length ? tabDefs[0].id : 'info';
    var tabs = tabDefs.map(function (tab) {
      return '<button class="nier-panel__tab' + (tab.id === activeTab ? ' is-active' : '') + '" type="button" data-panel-tab="' + tab.id + '" role="tab" aria-selected="' + (tab.id === activeTab) + '">' + esc(tab.label) + '</button>';
    }).join('');
    var repo = project.links && project.links.repo
      ? '<a class="nier-panel__btn" href="' + esc(project.links.repo) + '" target="_blank" rel="noopener noreferrer">↗ ' + esc(t('sceneRepo', 'Repositorio')) + '</a>'
      : '';
    var award = tp(project, 'award', project.award || '');
    var preview = slides.length ? '<div class="nier-panel__preview">' + carouselHtml(slides) + '</div>' : '';
    var contentClass = 'nier-panel__content' + (slides.length ? '' : ' nier-panel__content--single');
    var index = (window.GD_DATA && window.GD_DATA.projects || []).map(function (p) { return p.id; }).indexOf(project.id);

    host.innerHTML =
      '<div class="nier-panel" role="dialog" aria-modal="true" aria-labelledby="nier-panel-title">' +
        '<div class="nier-panel__tabs" role="tablist">' + tabs + '</div>' +
        '<div class="nier-panel__titlebar">' +
          '<div class="nier-panel__titleblock">' +
            '<p class="nier-panel__eyebrow">' + esc(categoryLabel(project)) + ' · ' + esc(project.year || '') + '</p>' +
            '<h2 class="nier-panel__title" id="nier-panel-title">' + esc(project.name) + '</h2>' +
          '</div>' +
          '<span class="nier-panel__code">No. ' + pad((index > -1 ? index : 0) + 1) + '</span>' +
          '<button class="nier-panel__close" type="button" data-panel-close aria-label="' + esc(t('playerClose', 'Cerrar')) + '">×</button>' +
        '</div>' +
        (award ? '<div class="nier-panel__award" role="note"><span class="nier-panel__award-mark" aria-hidden="true"></span><span class="nier-panel__award-text">' + esc(award) + '</span></div>' : '') +
        '<div class="' + contentClass + '">' +
          preview +
          '<div class="nier-panel__status">' +
            '<div class="nier-panel__tabpanel" data-panel-panel data-active-tab="' + activeTab + '">' + renderTab(project, activeTab, slides) + '</div>' +
            (repo ? '<div class="nier-panel__links">' + repo + '</div>' : '') +
          '</div>' +
        '</div>' +
        '<div class="nier-panel__footer">' +
          '<span>' + esc(t('modalSelect', 'Select item.')) + '</span>' +
          '<span class="nier-panel__keys"><kbd>Esc</kbd> ' + esc(t('modalBack', 'Volver')) +
            ' · <kbd>Enter</kbd> ' + esc(t('modalConfirm', 'Confirmar')) + '</span>' +
        '</div>' +
      '</div>';

    var root = host.querySelector('.nier-panel');
    var panel = host.querySelector('[data-panel-panel]');
    var state = {
      host: host,
      root: root,
      project: project,
      slides: slides,
      slideEls: Array.prototype.slice.call(root.querySelectorAll('[data-panel-slide]')),
      index: 0,
      timer: 0,
      hover: false,
      videoPlaying: false,
      activeTab: activeTab
    };

    function stopTimer() { window.clearTimeout(state.timer); state.timer = 0; }
    function canAdvance() { return state.slides.length > 1 && !state.hover && !state.videoPlaying; }
    function startTimer() {
      stopTimer();
      if (!canAdvance()) return;
      state.timer = window.setTimeout(function () { goTo(state.index + 1); }, AUTO_MS);
    }
    function goTo(next) {
      if (!state.slides.length) return;
      state.index = ((next % state.slides.length) + state.slides.length) % state.slides.length;
      state.slideEls.forEach(function (slide, i) {
        var active = i === state.index;
        slide.classList.toggle('is-active', active);
        if (!active) {
          var video = slide.querySelector('video');
          if (video) { try { video.pause(); } catch (e) {} }
        }
      });
      Array.prototype.forEach.call(root.querySelectorAll('[data-panel-dot]'), function (dot, i) {
        dot.classList.toggle('is-active', i === state.index);
      });
      Array.prototype.forEach.call(root.querySelectorAll('[data-panel-gallery]'), function (thumb, i) {
        thumb.classList.toggle('is-active', i === state.index);
      });
      var count = root.querySelector('[data-panel-count]');
      if (count) count.textContent = pad(state.index + 1) + ' / ' + pad(state.slides.length);
      startTimer();
    }
    function close() {
      destroy(host);
      if (typeof options.onClose === 'function') options.onClose();
    }

    var closeButton = root.querySelector('[data-panel-close]');
    if (closeButton) closeButton.addEventListener('click', close);
    root.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') { event.preventDefault(); close(); return; }
      if (event.key === 'Enter' && !event.target.closest('button, a, video')) {
        var repoLink = root.querySelector('.nier-panel__btn');
        if (repoLink) { event.preventDefault(); repoLink.click(); }
      }
    });

    Array.prototype.forEach.call(root.querySelectorAll('[data-panel-tab]'), function (button) {
      button.addEventListener('click', function () {
        state.activeTab = button.getAttribute('data-panel-tab');
        Array.prototype.forEach.call(root.querySelectorAll('[data-panel-tab]'), function (tab) {
          var active = tab === button;
          tab.classList.toggle('is-active', active);
          tab.setAttribute('aria-selected', String(active));
        });
        if (panel) {
          panel.setAttribute('data-active-tab', state.activeTab);
          panel.innerHTML = renderTab(project, state.activeTab, slides);
        }
      });
    });

    var carousel = root.querySelector('.nier-panel__carousel');
    if (carousel) {
      carousel.addEventListener('mouseenter', function () { state.hover = true; stopTimer(); });
      carousel.addEventListener('mouseleave', function () { state.hover = false; startTimer(); });
      carousel.addEventListener('focusin', function () { state.hover = true; stopTimer(); });
      carousel.addEventListener('focusout', function (event) {
        if (!carousel.contains(event.relatedTarget)) { state.hover = false; startTimer(); }
      });
      carousel.addEventListener('click', function (event) {
        if (event.target.closest('[data-panel-prev]')) { goTo(state.index - 1); return; }
        if (event.target.closest('[data-panel-next]')) { goTo(state.index + 1); return; }
        var dot = event.target.closest('[data-panel-dot]');
        if (dot) goTo(Number(dot.getAttribute('data-panel-dot')));
      });
      Array.prototype.forEach.call(root.querySelectorAll('video'), function (video) {
        video.addEventListener('play', function () { state.videoPlaying = true; stopTimer(); });
        video.addEventListener('pause', function () { state.videoPlaying = false; startTimer(); });
        video.addEventListener('ended', function () { state.videoPlaying = false; startTimer(); });
      });
    }
    if (panel) {
      panel.addEventListener('click', function (event) {
        var thumb = event.target.closest('[data-panel-gallery]');
        if (thumb) goTo(Number(thumb.getAttribute('data-panel-gallery')));
      });
    }

    goTo(0);
    host.__nierPanel = {
      destroy: function () { destroy(host); },
      close: close,
      goTo: goTo
    };
    return host.__nierPanel;
  }

  window.NierPanel = { mount: mount, destroy: destroy };
})();
