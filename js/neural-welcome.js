/* =============================================================================
 * neural-welcome.js — Pantalla de bienvenida con red neuronal bioluminiscente
 *
 * · Canvas a pantalla completa (se adapta con ResizeObserver / resize).
 * · Nodos con halo neón (rosa / violeta / cian), curvas Bézier dinámicas y
 *   pulsos eléctricos que recorren las conexiones.
 * · El ratón repele suavemente los nodos.
 * · "Continuar", rueda, teclado o swipe deslizan al portafolio.
 * · Respeta prefers-reduced-motion (dibuja un fotograma estático) y detiene
 *   la animación cuando la bienvenida sale de pantalla.
 * ========================================================================== */
(function () {
  'use strict';

  var seccion = document.getElementById('intro-overlay');
  var cortina = document.getElementById('transicion-cuadro');
  var canvas = document.getElementById('lienzo-neuronal');
  if (!seccion || !canvas) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HUES = [335, 265, 190];           // rosa, violeta, cian
  var nodos = [];
  var pulsos = [];
  var raton = { x: -9999, y: -9999, activo: false };
  var W = 0, H = 0, DPR = 1, T = 0;
  var raf = 0, running = false, last = 0;
  var introActiva = document.documentElement.classList.contains('intro-activa');

  function azar(a, b) { return a + Math.random() * (b - a); }
  function tono() { return HUES[(Math.random() * HUES.length) | 0]; }

  /* ── Creación de nodos ──────────────────────────────────────────── */
  function reinit() {
    var total = Math.max(26, Math.min(80, Math.round((W * H) / 24000)));
    nodos = [];
    for (var i = 0; i < total; i++) {
      var x = azar(0, W), y = azar(0, H);
      nodos.push({
        bx: x, by: y, x: x, y: y, vx: 0, vy: 0,
        r: azar(1.4, 3.1),
        hue: tono(),
        fase: azar(0, Math.PI * 2),
        seed: Math.random()
      });
    }
    pulsos = [];
  }

  function redimensionar() {
    if (!introActiva) return;
    W = Math.max(1, seccion.clientWidth);
    H = Math.max(1, seccion.clientHeight);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    reinit();
    if (!running) dibujar(0, true);
  }

  /* ── Curvas Bézier ──────────────────────────────────────────────── */
  function distanciaMax() { return Math.min(W, H) * 0.2 + 42; }

  function curva(a, b) {
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    var dx = b.x - a.x, dy = b.y - a.y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len;
    var wob = Math.sin(T * 0.7 + a.seed * 6.28 + b.seed * 3.14) * (5 + len * 0.09);
    return { cx: mx + nx * wob, cy: my + ny * wob };
  }

  function punto(a, b, c, t) {
    var u = 1 - t;
    return {
      x: u * u * a.x + 2 * u * t * c.cx + t * t * b.x,
      y: u * u * a.y + 2 * u * t * c.cy + t * t * b.y
    };
  }

  /* ── Física: deriva + repulsión del ratón ───────────────────────── */
  function actualizarFisica(dt) {
    var R = 140, R2 = R * R, k = Math.min(1.6, dt * 60);
    for (var i = 0; i < nodos.length; i++) {
      var n = nodos[i];
      var ax = (n.bx - n.x) * 0.012 * k;
      var ay = (n.by - n.y) * 0.012 * k;
      if (raton.activo) {
        var dx = n.x - raton.x, dy = n.y - raton.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 0.01) {
          var d = Math.sqrt(d2);
          var f = (1 - d / R) * 0.9 * k;
          ax += (dx / d) * f;
          ay += (dy / d) * f;
        }
      }
      n.vx = (n.vx + ax) * 0.9;
      n.vy = (n.vy + ay) * 0.9;
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < -20) n.x = W + 20; else if (n.x > W + 20) n.x = -20;
      if (n.y < -20) n.y = H + 20; else if (n.y > H + 20) n.y = -20;
    }
  }

  /* ── Pulsos eléctricos ──────────────────────────────────────────── */
  function actualizarPulsos(dt, conexiones) {
    for (var i = pulsos.length - 1; i >= 0; i--) {
      pulsos[i].t += pulsos[i].vel * dt;
      if (pulsos[i].t >= 1) pulsos.splice(i, 1);
    }
    if (conexiones.length && pulsos.length < 16 && Math.random() < dt * 3.2) {
      var c = conexiones[(Math.random() * conexiones.length) | 0];
      pulsos.push({ a: c.a, b: c.b, t: 0, vel: azar(0.5, 1.1), hue: c.hue });
    }
  }

  /* ── Dibujo de un fotograma ─────────────────────────────────────── */
  function dibujar(dt, estatico) {
    ctx.clearRect(0, 0, W, H);
    if (!estatico) actualizarFisica(dt);

    var md = distanciaMax(), md2 = md * md;
    var conexiones = [];
    var i, j, a, b, dx, dy, d2;

    for (i = 0; i < nodos.length; i++) {
      a = nodos[i];
      for (j = i + 1; j < nodos.length; j++) {
        b = nodos[j];
        dx = a.x - b.x; dy = a.y - b.y; d2 = dx * dx + dy * dy;
        if (d2 > md2) continue;
        conexiones.push({ a: a, b: b, hue: a.hue, alpha: (1 - Math.sqrt(d2) / md) * 0.5 });
      }
    }

    // Curvas Bézier
    ctx.lineWidth = 1;
    for (i = 0; i < conexiones.length; i++) {
      var cn = conexiones[i];
      var c = curva(cn.a, cn.b);
      ctx.strokeStyle = 'hsla(' + cn.hue + ', 92%, 68%, ' + cn.alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(cn.a.x, cn.a.y);
      ctx.quadraticCurveTo(c.cx, c.cy, cn.b.x, cn.b.y);
      ctx.stroke();
    }

    // Pulsos + nodos con mezcla aditiva para el brillo
    ctx.globalCompositeOperation = 'lighter';

    if (!estatico) {
      actualizarPulsos(dt, conexiones);
      for (i = 0; i < pulsos.length; i++) {
        var p = pulsos[i];
        var pc = curva(p.a, p.b);
        var pt = punto(p.a, p.b, pc, p.t);
        var gp = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 9);
        gp.addColorStop(0, 'hsla(' + p.hue + ', 100%, 86%, 0.95)');
        gp.addColorStop(0.4, 'hsla(' + p.hue + ', 100%, 70%, 0.45)');
        gp.addColorStop(1, 'hsla(' + p.hue + ', 100%, 60%, 0)');
        ctx.fillStyle = gp;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'hsla(' + p.hue + ', 100%, 92%, 1)';
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 1.8, 0, Math.PI * 2); ctx.fill();
      }
    }

    for (i = 0; i < nodos.length; i++) {
      var n = nodos[i];
      var pulso = 1 + Math.sin(T * 1.6 + n.fase) * 0.28;
      var hr = n.r * 4.6 * pulso;
      var gn = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, hr);
      gn.addColorStop(0, 'hsla(' + n.hue + ', 96%, 78%, 0.9)');
      gn.addColorStop(0.35, 'hsla(' + n.hue + ', 96%, 66%, 0.35)');
      gn.addColorStop(1, 'hsla(' + n.hue + ', 96%, 60%, 0)');
      ctx.fillStyle = gn;
      ctx.beginPath(); ctx.arc(n.x, n.y, hr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'hsla(' + n.hue + ', 100%, 90%, 0.95)';
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
    }

    ctx.globalCompositeOperation = 'source-over';
  }

  /* ── Bucle de animación ─────────────────────────────────────────── */
  function frame(now) {
    if (!running) return;
    var dt = (now - last) / 1000;
    last = now;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;
    T += dt;
    dibujar(dt, false);
    raf = requestAnimationFrame(frame);
  }

  function iniciar() {
    if (running || reduce || !introActiva) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function detener() {
    running = false;
    cancelAnimationFrame(raf);
  }

  /* ── Ratón: repulsión suave ─────────────────────────────────────── */
  window.addEventListener('pointermove', function (e) {
    if (!introActiva) return;
    var r = seccion.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom) { raton.activo = false; return; }
    raton.x = e.clientX - r.left;
    raton.y = e.clientY - r.top;
    raton.activo = true;
  }, { passive: true });
  window.addEventListener('pointerleave', function () { raton.activo = false; }, { passive: true });

  /* ── Salir de la bienvenida: subir el overlay y revelar el portafolio ── */
  var saliendo = false;

  var DURACION_CORTINA = 800;   // debe coincidir con la transición CSS
  var ESPERA_CUBIERTO = 150;    // pausa breve con la pantalla cubierta

  function descubrirPortafolio() {
    introActiva = false;
    document.documentElement.classList.remove('intro-activa');  // scroll + nav
    seccion.classList.add('is-gone');
    seccion.setAttribute('aria-hidden', 'true');
    window.scrollTo(0, 0);
  }

  function irAlPortafolio() {
    if (!introActiva || saliendo) return;
    saliendo = true;
    detener(); // pausa el loop del canvas

    // Movimiento reducido o sin cortina: revelar de inmediato
    if (reduce || !cortina) { descubrirPortafolio(); return; }

    // Fase 1: la cortina sube hasta cubrir toda la pantalla.
    cortina.classList.add('activa', 'subiendo');

    setTimeout(function () {
      // El portafolio queda listo detrás de la cortina.
      descubrirPortafolio();

      // Fase 2: la cortina baja y deja ver el portafolio.
      setTimeout(function () {
        cortina.classList.remove('subiendo'); // transición de vuelta a translateY(100%)
        setTimeout(function () {
          cortina.classList.remove('activa'); // liberar interacción
        }, DURACION_CORTINA + 60);
      }, ESPERA_CUBIERTO);
    }, DURACION_CORTINA);
  }

  // Enlace CONTINUAR (texto limpio): evita el salto de ancla y usa la transición.
  var boton = document.getElementById('intro-continuar');
  if (boton) boton.addEventListener('click', function (e) {
    e.preventDefault();
    irAlPortafolio();
  });

  // Rueda hacia abajo: transición suave (sin romper el scroll posterior)
  window.addEventListener('wheel', function (e) {
    if (!introActiva) return;
    if (e.deltaY > 2) { e.preventDefault(); irAlPortafolio(); }
  }, { passive: false });

  // Teclado
  document.addEventListener('keydown', function (e) {
    if (!introActiva) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      irAlPortafolio();
    }
  });

  // Swipe en móvil
  var touchY = null;
  seccion.addEventListener('touchstart', function (e) {
    if (introActiva) touchY = e.touches[0].clientY;
  }, { passive: true });
  seccion.addEventListener('touchmove', function (e) {
    if (!introActiva || touchY === null) return;
    if (touchY - e.touches[0].clientY > 36) irAlPortafolio();
  }, { passive: true });
  seccion.addEventListener('touchend', function () { touchY = null; }, { passive: true });

  // Salida inmediata (sin animación) para deep links o scroll programático.
  function salirSinAnimar() {
    introActiva = false;
    saliendo = true;
    detener();
    document.documentElement.classList.remove('intro-activa');
    seccion.classList.add('is-gone');
    seccion.setAttribute('aria-hidden', 'true');
  }

  // Si algo desplaza la página (ancla, skip, enlace directo), quitar el overlay.
  window.addEventListener('scroll', function () {
    if (introActiva && window.scrollY > 8) salirSinAnimar();
  }, { passive: true });

  // Enlaces profundos: no bloquear la bienvenida.
  var deepQuery = /[?&]proyecto=/.test(location.search);
  if (deepQuery || (location.hash && location.hash !== '#intro-overlay')) {
    salirSinAnimar();
    if (deepQuery && !location.hash) window.scrollTo(0, 0);
  }

  /* ── Pausa cuando no se ve / pestaña oculta ─────────────────────── */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) iniciar(); else detener();
      });
    }, { threshold: 0.02 }).observe(seccion);
  } else if (!reduce) {
    iniciar();
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) detener(); else iniciar();
  });

  /* ── Tamaño ─────────────────────────────────────────────────────── */
  if ('ResizeObserver' in window) new ResizeObserver(redimensionar).observe(seccion);
  else window.addEventListener('resize', redimensionar);
  window.addEventListener('orientationchange', redimensionar);

  redimensionar();
  if (reduce) dibujar(0, true); else iniciar();
})();
