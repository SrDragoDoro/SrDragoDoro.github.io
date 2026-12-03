/* =============================================================================
 * neural-welcome.js — Intro con constelación "BIENVENIDO"
 *
 * · Estado 0: partículas libres, capa fija, scroll bloqueado.
 * · Al superar ~70px de intención de scroll (wheel/touch/teclado) o al pulsar
 *   CONTINUAR, arranca una animación automática de ~0.9 s que acopla las
 *   partículas al contorno exacto del texto y después lo revela.
 * · El muestreo usa la caja real del DOM y los estilos computados del título,
 *   de modo que canvas y texto coinciden al píxel.
 * · Al terminar, la intro se oculta y el Hero queda como tope absoluto.
 * ========================================================================== */
(function () {
  'use strict';

  var intro = document.getElementById('intro');
  var seccion = document.getElementById('intro-overlay');
  var canvas = document.getElementById('lienzo-neuronal');
  var titulo = document.querySelector('.bienvenida__titulo');
  var boton = document.getElementById('intro-continuar');
  if (!intro || !seccion || !canvas) return;

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HUES = [335, 265, 190];           // rosa, violeta, cian
  var nodos = [];
  var pulsos = [];
  var raton = { x: -9999, y: -9999, activo: false };
  var W = 0, H = 0, DPR = 1, T = 0;
  var raf = 0, running = false, last = 0;
  var progreso = 0;
  var triggered = false, introDone = false, animStart = 0;
  var wheelAccum = 0, touchStart = null;
  var THRESHOLD = 70;

  var ALIGN_MS = 900;     // power3.out hasta el contorno
  var TEXT_START = 900;   // el texto entra al terminar la alineación
  var TEXT_MS = 380;
  var EXIT_START = 1730;  // mantener el texto y desvanecer hacia el Hero
  var EXIT_MS = 520;
  var END_MS = EXIT_START + EXIT_MS;

  var off = document.createElement('canvas');
  var offctx = off.getContext('2d');

  function azar(a, b) { return a + Math.random() * (b - a); }
  function tono() { return HUES[(Math.random() * HUES.length) | 0]; }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smoothstep(v) { v = clamp01(v); return v * v * (3 - 2 * v); }
  function easeOutCubic(v) { var u = 1 - clamp01(v); return 1 - u * u * u; }

  /* ── Muestreo exacto del contorno de "BIENVENIDO" ───────────────── */
  function puntosTexto() {
    var texto = (titulo && titulo.textContent ? titulo.textContent : 'BIENVENIDO').trim();
    if (!texto) return [];
    var rect = titulo.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return [];

    off.width = Math.max(1, W);
    off.height = Math.max(1, H);
    offctx.clearRect(0, 0, W, H);

    var cs = getComputedStyle(titulo);
    var fs = parseFloat(cs.fontSize) || 16;
    var font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    offctx.font = font;
    offctx.textAlign = 'left';
    offctx.textBaseline = 'alphabetic';
    offctx.fillStyle = '#ffffff';

    // Baseline calculada con las métricas de la fuente y el line-height real
    // del DOM, para que el canvas quede a la misma altura que las letras.
    var met = offctx.measureText(texto);
    var ascent = met.fontBoundingBoxAscent || met.actualBoundingBoxAscent || fs * 0.8;
    var descent = met.fontBoundingBoxDescent || met.actualBoundingBoxDescent || fs * 0.2;
    var lh = parseFloat(cs.lineHeight);
    if (!isFinite(lh) || lh <= 0) lh = fs * 1.2;
    var baseline = rect.top + (lh - (ascent + descent)) / 2 + ascent;

    // Cada letra se dibuja exactamente donde el DOM la ha colocado.
    var spans = titulo.querySelectorAll('.bienvenida__letra');
    if (spans.length) {
      for (var i = 0; i < spans.length; i++) {
        var ch = spans[i].textContent;
        if (!ch || !ch.trim()) continue;
        var sr = spans[i].getBoundingClientRect();
        offctx.fillText(ch, sr.left, baseline);
      }
    } else {
      var ls = parseFloat(cs.letterSpacing);
      if (!isFinite(ls)) ls = 0;
      var total = 0;
      for (var c = 0; c < texto.length; c++) total += offctx.measureText(texto.charAt(c)).width + ls;
      total -= ls;
      var x = rect.left + (rect.width - total) / 2;
      for (var d = 0; d < texto.length; d++) {
        var glyph = texto.charAt(d);
        offctx.fillText(glyph, x, baseline);
        x += offctx.measureText(glyph).width + ls;
      }
    }

    var img;
    try { img = offctx.getImageData(0, 0, W, H).data; }
    catch (e) { return []; }

    function alpha(px, py) {
      if (px < 0 || py < 0 || px >= W || py >= H) return 0;
      return img[(py * W + px) * 4 + 3];
    }

    var step = Math.max(4, Math.round(fs / 36));
    var pts = [];
    for (var yy = step; yy < H; yy += step) {
      for (var xx = step; xx < W; xx += step) {
        if (alpha(xx, yy) < 120) continue;
        if (alpha(xx - step, yy) < 80 || alpha(xx + step, yy) < 80 ||
            alpha(xx, yy - step) < 80 || alpha(xx, yy + step) < 80) {
          pts.push({ x: xx, y: yy });
        }
      }
    }

    if (pts.length > 360) {
      var filtrados = [];
      var salto = pts.length / 360;
      for (var k = 0; k < 360; k++) filtrados.push(pts[Math.floor(k * salto)]);
      pts = filtrados;
    }
    return pts;
  }

  function asignarObjetivos() {
    var pts = puntosTexto();
    if (!pts.length) {
      for (var z = 0; z < nodos.length; z++) { nodos[z].tx = nodos[z].bx; nodos[z].ty = nodos[z].by; }
      return;
    }
    pts.sort(function (a, b) { return a.x - b.x || a.y - b.y; });
    var orden = nodos.slice().sort(function (a, b) { return a.x - b.x || a.y - b.y; });
    for (var i = 0; i < orden.length; i++) {
      var pt = pts[Math.min(pts.length - 1, Math.floor(i * pts.length / orden.length))];
      orden[i].tx = pt.x;
      orden[i].ty = pt.y;
    }
  }

  function snapNodos() {
    for (var i = 0; i < nodos.length; i++) {
      nodos[i].x = nodos[i].tx;
      nodos[i].y = nodos[i].ty;
      nodos[i].vx = 0;
      nodos[i].vy = 0;
    }
  }

  /* ── Creación de nodos ──────────────────────────────────────────── */
  function reinit() {
    var total = Math.round(W * H / 2200);
    total = Math.max(110, Math.min(300, total));
    var visibles = Math.round(total * 0.34);
    nodos = [];
    for (var i = 0; i < total; i++) {
      var x = azar(0, W), y = azar(0, H);
      nodos.push({
        bx: x, by: y, x: x, y: y, tx: x, ty: y, vx: 0, vy: 0,
        r: azar(1.3, 2.9),
        hue: tono(),
        fase: azar(0, Math.PI * 2),
        seed: Math.random(),
        born: i < visibles ? 0 : ((i - visibles) / Math.max(1, total - visibles)) * 0.45,
        vis: i < visibles ? 1 : 0
      });
    }
    pulsos = [];
    asignarObjetivos();
  }

  function redimensionar() {
    if (introDone) return;
    W = Math.max(1, seccion.clientWidth);
    H = Math.max(1, seccion.clientHeight);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    reinit();
    if (triggered && progreso >= 0.999) snapNodos();
    if (!running) dibujar(0, true);
  }

  /* ── Curvas Bézier ──────────────────────────────────────────────── */
  function distanciaMax(align) {
    return (Math.min(W, H) * 0.085 + 22) * (1 - align) + 34 * align;
  }

  function curva(a, b, align) {
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    var dx = b.x - a.x, dy = b.y - a.y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len;
    var wob = Math.sin(T * 0.7 + a.seed * 6.28 + b.seed * 3.14) * (5 + len * 0.09) * (1 - align);
    return { cx: mx + nx * wob, cy: my + ny * wob };
  }

  function punto(a, b, c, t) {
    var u = 1 - t;
    return {
      x: u * u * a.x + 2 * u * t * c.cx + t * t * b.x,
      y: u * u * a.y + 2 * u * t * c.cy + t * t * b.y
    };
  }

  /* ── Física: deriva libre + acople a la constelación ────────────── */
  function actualizarFisica(dt, align) {
    var R = 140, R2 = R * R, k = Math.min(1.6, dt * 60);
    var drift = 1 - align;
    for (var i = 0; i < nodos.length; i++) {
      var n = nodos[i];
      var ax = (n.bx - n.x) * 0.012 * k * drift;
      var ay = (n.by - n.y) * 0.012 * k * drift;

      if (align > 0.001) {
        ax += (n.tx - n.x) * 0.07 * k * align;
        ay += (n.ty - n.y) * 0.07 * k * align;
      }

      if (raton.activo && align < 0.7) {
        var dx = n.x - raton.x, dy = n.y - raton.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 0.01) {
          var d = Math.sqrt(d2);
          var f = (1 - d / R) * 0.9 * k * (1 - align);
          ax += (dx / d) * f;
          ay += (dy / d) * f;
        }
      }

      var damp = 0.9 - 0.22 * align;
      n.vx = (n.vx + ax) * damp;
      n.vy = (n.vy + ay) * damp;
      n.x += n.vx;
      n.y += n.vy;

      if (align < 0.45) {
        if (n.x < -20) n.x = W + 20; else if (n.x > W + 20) n.x = -20;
        if (n.y < -20) n.y = H + 20; else if (n.y > H + 20) n.y = -20;
      } else {
        n.x = Math.max(-16, Math.min(W + 16, n.x));
        n.y = Math.max(-16, Math.min(H + 16, n.y));
      }
    }
  }

  /* ── Pulsos eléctricos ──────────────────────────────────────────── */
  function actualizarPulsos(dt, conexiones, align) {
    for (var i = pulsos.length - 1; i >= 0; i--) {
      pulsos[i].t += pulsos[i].vel * dt;
      if (pulsos[i].t >= 1) pulsos.splice(i, 1);
    }
    if (conexiones.length && pulsos.length < 16 && Math.random() < dt * (2.4 + align * 0.6)) {
      var c = conexiones[(Math.random() * conexiones.length) | 0];
      pulsos.push({ a: c.a, b: c.b, t: 0, vel: azar(0.5, 1.1), hue: c.hue });
    }
  }

  /* ── Dibujo de un fotograma ─────────────────────────────────────── */
  function dibujar(dt, estatico) {
    ctx.clearRect(0, 0, W, H);
    var align = smoothstep(progreso);
    if (!estatico) actualizarFisica(dt, align);

    var vi;
    for (vi = 0; vi < nodos.length; vi++) {
      var nd = nodos[vi];
      nd.vis = nd.born <= 0 ? 1 : clamp01((progreso - nd.born) / 0.08);
    }

    var md = distanciaMax(align), md2 = md * md;
    var conexiones = [];
    var i, j, a, b, dx, dy, d2;

    for (i = 0; i < nodos.length; i++) {
      a = nodos[i];
      if (a.vis <= 0.001) continue;
      for (j = i + 1; j < nodos.length; j++) {
        b = nodos[j];
        if (b.vis <= 0.001) continue;
        dx = a.x - b.x; dy = a.y - b.y; d2 = dx * dx + dy * dy;
        if (d2 > md2) continue;
        conexiones.push({
          a: a, b: b, hue: a.hue,
          alpha: (1 - Math.sqrt(d2) / md) * (0.34 + 0.38 * align) * Math.min(a.vis, b.vis)
        });
      }
    }

    ctx.lineWidth = 1;
    for (i = 0; i < conexiones.length; i++) {
      var cn = conexiones[i];
      var c = curva(cn.a, cn.b, align);
      ctx.strokeStyle = 'hsla(' + cn.hue + ', 92%, 68%, ' + cn.alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(cn.a.x, cn.a.y);
      ctx.quadraticCurveTo(c.cx, c.cy, cn.b.x, cn.b.y);
      ctx.stroke();
    }

    ctx.globalCompositeOperation = 'lighter';

    if (!estatico) {
      actualizarPulsos(dt, conexiones, align);
      for (i = 0; i < pulsos.length; i++) {
        var p = pulsos[i];
        var pc = curva(p.a, p.b, align);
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
      if (n.vis <= 0.001) continue;
      ctx.globalAlpha = n.vis;
      var pulso = 1 + Math.sin(T * 1.6 + n.fase) * 0.28;
      var hr = n.r * (4.6 - 2.2 * align) * pulso;
      var gn = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, hr);
      gn.addColorStop(0, 'hsla(' + n.hue + ', 96%, 78%, 0.9)');
      gn.addColorStop(0.35, 'hsla(' + n.hue + ', 96%, 66%, 0.35)');
      gn.addColorStop(1, 'hsla(' + n.hue + ', 96%, 60%, 0)');
      ctx.fillStyle = gn;
      ctx.beginPath(); ctx.arc(n.x, n.y, hr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'hsla(' + n.hue + ', 100%, 90%, 0.95)';
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.globalCompositeOperation = 'source-over';
  }

  /* ── Secuencia automática ──────────────────────────────────────── */
  function aplicarEstado(el) {
    var alignK = clamp01(el / ALIGN_MS);
    progreso = easeOutCubic(alignK);
    var text = smoothstep(clamp01((el - TEXT_START) / TEXT_MS));
    var exit = smoothstep(clamp01((el - EXIT_START) / EXIT_MS));
    if (titulo) titulo.style.opacity = (text * (1 - exit)).toFixed(3);
    if (canvas) canvas.style.opacity = '1';
    intro.style.opacity = (1 - exit).toFixed(3);
  }

  function finalizar() {
    if (introDone) return;
    introDone = true;
    detener();
    document.documentElement.classList.remove('intro-activa');
    intro.style.display = 'none';
    window.scrollTo(0, 0);
  }

  function trigger() {
    if (triggered || introDone) return;
    triggered = true;
    if (boton) {
      boton.style.opacity = '0';
      boton.style.pointerEvents = 'none';
    }
    if (reduce) {
      progreso = 1;
      if (titulo) titulo.style.opacity = '1';
      dibujar(0, true);
      finalizar();
      return;
    }
    animStart = performance.now();
    iniciar();
  }

  function frame(now) {
    if (!running) return;
    var dt = (now - last) / 1000;
    last = now;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;
    T += dt;

    if (!triggered) {
      progreso = 0;
      dibujar(dt, false);
    } else {
      var el = now - animStart;
      aplicarEstado(el);
      dibujar(dt, false);
      if (el >= END_MS) { finalizar(); return; }
    }
    raf = requestAnimationFrame(frame);
  }

  function iniciar() {
    if (running || introDone) return;
    if (reduce) { dibujar(0, true); return; }
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function detener() {
    running = false;
    cancelAnimationFrame(raf);
  }

  /* ── Umbral de entrada ──────────────────────────────────────────── */
  function alWheel(e) {
    if (introDone || triggered) return;
    if (e.ctrlKey) return; // deja pasar el zoom por pinch
    e.preventDefault();
    wheelAccum += e.deltaY;
    if (wheelAccum < 0) wheelAccum = 0;
    if (wheelAccum >= THRESHOLD) trigger();
  }
  window.addEventListener('wheel', alWheel, { passive: false });

  seccion.addEventListener('touchstart', function (e) {
    if (!introDone && !triggered) touchStart = e.touches[0].clientY;
  }, { passive: true });

  seccion.addEventListener('touchmove', function (e) {
    if (introDone || triggered) return;
    if (e.cancelable) e.preventDefault();
    if (touchStart == null) { touchStart = e.touches[0].clientY; return; }
    var dy = touchStart - e.touches[0].clientY;
    if (dy >= 60) trigger();
    else if (dy < 0) touchStart = e.touches[0].clientY;
  }, { passive: false });

  document.addEventListener('keydown', function (e) {
    if (introDone || triggered) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      trigger();
    }
  });

  // Ratón: la repulsión solo tiene sentido en la fase libre.
  window.addEventListener('pointermove', function (e) {
    if (introDone || triggered) { raton.activo = false; return; }
    var r = seccion.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom) { raton.activo = false; return; }
    raton.x = e.clientX - r.left;
    raton.y = e.clientY - r.top;
    raton.activo = true;
  }, { passive: true });
  window.addEventListener('pointerleave', function () { raton.activo = false; }, { passive: true });

  if (boton) boton.addEventListener('click', function (e) {
    e.preventDefault();
    trigger();
  });

  var skip = document.querySelector('.skip');
  if (skip) skip.addEventListener('click', function (e) {
    if (introDone) return;
    e.preventDefault();
    finalizar();
  });

  /* ── Enlaces profundos: saltar la intro ─────────────────────────── */
  var deepQuery = /[?&]proyecto=/.test(location.search);
  var hash = location.hash;
  if (deepQuery || (hash && hash !== '#intro' && hash !== '#intro-overlay')) {
    introDone = true;
    triggered = true;
    intro.style.display = 'none';
    document.documentElement.classList.remove('intro-activa');
    if (hash && hash !== '#intro' && hash !== '#intro-overlay') {
      var destino = document.querySelector(hash);
      if (destino) setTimeout(function () {
        var root = document.documentElement;
        var previo = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';
        destino.scrollIntoView({ block: 'start' });
        root.style.scrollBehavior = previo;
      }, 0);
    } else {
      window.scrollTo(0, 0);
    }
  } else {
    intro.style.opacity = '1';
    canvas.style.opacity = '1';
    if (titulo) titulo.style.opacity = '0';
    window.scrollTo(0, 0);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) detener();
    else if (!introDone) iniciar();
  });

  if ('ResizeObserver' in window) new ResizeObserver(redimensionar).observe(seccion);
  else window.addEventListener('resize', redimensionar);
  window.addEventListener('orientationchange', redimensionar);

  if (!introDone) {
    redimensionar();
    iniciar();
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (introDone) return;
      asignarObjetivos();
      if (triggered && progreso >= 0.999) snapNodos();
      if (!running) dibujar(0, true);
    });
  }

  // El título puede cambiar de idioma: recalcular el contorno.
  if (titulo && 'MutationObserver' in window) {
    new MutationObserver(function () {
      if (introDone) return;
      asignarObjetivos();
      if (triggered && progreso >= 0.999) snapNodos();
      if (!running) dibujar(0, true);
    }).observe(titulo, { childList: true, subtree: true, characterData: true });
  }
})();
