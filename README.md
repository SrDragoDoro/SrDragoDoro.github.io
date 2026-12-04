# Sr. DragoDoro · Portfolio

Portafolio de **Sr. DragoDoro**, Gameplay & Systems Programmer.
Web estática publicada con GitHub Pages: **https://srdragodoro.github.io**

La experiencia tiene **dos fases fluidas**:

1. **Intro de constelaciones:** pantalla completa con canvas interactivo,
   `BIENVENIDO` y un indicador para deslizar.
2. **Playa nocturna fija:** cielo estrellado, luna centrada, océano con reflejo
   lunar y proyectos en órbita. Sin scroll de página.

---

## Estructura

```text
index.html            Intro, escena, nav y panel.
css/nier.css          >>> TOKENS: paleta NieR, tipografía Rajdhani y scanlines.
css/portfolio.css     Sistema visual, responsive, modales y estados.
js/portfolio.js       Canvas, constelaciones, órbitas, estados y fichas.
js/data.js            >>> CONTENIDO EDITABLE: proyectos, skills, stats, links.
js/i18n.js            Traducciones ES / EN / JA y cadenas de interfaz.
cv.html               CV imprimible (fuente del PDF), también en paleta NieR.
cv/DragoDoro-CV.pdf   CV descargable.
img/                  Avatar, icono, pósteres y capturas.
img/shots/            Capturas de los proyectos.
video/                Gameplays locales y clip de vista previa de Doros.
oceano.html           Experiencia 3D del océano.
serve.ps1             Servidor local de desarrollo en Windows.
```

Los archivos `js/main.js`, `js/canvas.js`, `js/audio.js`,
`js/neural-welcome.js` y `css/style.css` pertenecen a versiones anteriores,
**no los carga `index.html`** y sus colores se neutralizaron para que no
queden restos de la paleta roja.

## Cómo funciona

### Fase 1 · Intro

- Canvas con constelaciones de tinta sobre papel beige y líneas que responden al cursor.
- Título `BIENVENIDO` en tinta oscura y un indicador de entrada plano.
- Se entra con **clic** o con **scroll/swipe hacia abajo**.
- Desde el estado inicial de la escena principal, **scroll hacia arriba** vuelve
  a mostrar la intro.

### Fase 2 · Escena sepia

- **Escenario fijo de 100vh**, sin scroll vertical de página.
- **Luna centrada** sobre el horizonte marino, con superficie y cráteres en
  rotación lenta.
- El nombre aparece **una sola vez**, en el header, en crema (`--nier-light`).
  No hay tarjeta de identidad duplicada ni rojo en el nombre.
- Seis **esferas de proyecto** en una única órbita circular, con borde fino
  `--nier-line` y hover en `--nier-light`. Cada esfera contiene una vista previa:
  - `<video autoplay loop muted playsinline>` si el proyecto tiene vídeo.
  - `<img>` si tiene imagen.
  - `<canvas>` animado si no tiene media.
- Cada esfera extiende una **etiqueta plana beige** con el nombre, texto oscuro
  y marcador cuadrado, al estilo de los menús de NieR. Solo aparece al acercar
  el cursor; en móvil se oculta.
- Las esferas giran alrededor de la luna con una rotación de marco y
  **contra-rotación del contenido** para que la imagen nunca quede boca abajo.
- Al pasar el cursor:
  - La órbita se detiene suavemente.
  - La esfera escala suavemente, cambia el borde a crema y muestra su etiqueta.
- Al hacer clic, la esfera se agranda hasta el centro y se abre una ficha
  NieR breve: título, resumen a dos líneas, Status con filas y barras planas,
  tecnologías, máximo 3 decisiones técnicas y repositorio.
- **Océano:** canvas con marea y oleaje periódico, capas de olas, crestas de
  espuma, destellos, reflejo lunar roto, **reflejos líquidos de los proyectos**
  y ondas al mover el cursor. `ENTRAR AL OCÉANO` es una barra beige plana;
  toda la franja enlaza a `oceano.html`.
- **Oops, me infectó** luce borde plateado, insignia `2°` y su premio:
  **2° PUESTO · GAME JAM INTERNACIONAL 2026 · TECSUP × CANADORE**.
- **DorosLaInvasión** reproduce el walkthrough de gameplay (720p, 3:08) desde
  el inicio de la partida, sin el escritorio ni el arranque del editor. La
  esfera usa un clip de 15 s para la vista previa; la ficha reproduce el
  walkthrough completo con controles.
- Los vídeos de las esferas se pausan al abrir una ficha para no competir por
  ancho de banda, y se reanudan al cerrarla.

### Estados de la escena

El scroll vertical se interpreta como una máquina de estados con umbral
acumulado (~70 px) y cooldown para evitar saltos accidentales:

| Estado | Contenido |
| --- | --- |
| `INICIO` | Todos los proyectos en órbita. |
| `VIDEOJUEGOS` | Solo esferas de videojuegos. |
| `CREACIONES` | Solo esferas de herramientas / shaders / creaciones. |
| `SOBRE MÍ` | Panel lateral derecho deslizante con perfil y stack técnico. |

- La barra superior sincroniza los mismos estados.
- El panel de **SOBRE MÍ** se desliza desde la derecha y tiene scroll interno.
- Incluye **PLAYER PROFILE** (avatar, estado, bio, métricas y canales) y
  **STACK TÉCNICO** interactivo (8 skills con nivel, descripción y tags).
- En `SOBRE MÍ`, el scroll dentro del panel se reserva para leer su contenido.

## Editar el contenido

Todo el contenido vive en `js/data.js`:

```js
window.GD_DATA = {
  profile: { ... },       // Nombre, rol, tagline, ubicación, avatar.
  videos: [ ... ],        // Reel: mp4 locales o YouTube.
  projects: [ ... ],      // Proyectos con group, media, gallery y links.
  skills: [ ... ],        // Stack: nivel, descripción y herramientas.
  stats: { ... },         // Bio, métricas y nota técnica.
  links: { ... },         // GitHub, releases, web, CV...
  contact: { ... },       // Textos de contacto.
};
```

Para un proyecto nuevo, copia un objeto de `projects` y ajusta `id`, `group`
(`juegos` o `creaciones`), `name`, `engine`, `status`, `summary`,
`description`, `patterns`, `bars`, `tags`, `media`, `gallery` y `links`.
Aparecerá automáticamente como esfera en la órbita y en su estado de filtro.

Las traducciones están en `js/i18n.js`.

## Probar en local

Para probar el sitio con los vídeos, usa Python (atiende varios flujos a la vez):

```powershell
python -m http.server 8770
```

Abre <http://localhost:8770>.

También existe `serve.ps1` para servir archivos estáticos sin instalar nada:

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1 8770
```

Es un servidor monohilo: sirve bien HTML, CSS, JS e imágenes, pero puede
atascarse si hay varios `<video>` reproduciéndose a la vez. Para revisar la
ficha de Doros o el reel, usa el servidor de Python.

## Desplegar

GitHub Pages sirve la rama `main` tal cual:

`Settings → Pages → Deploy from a branch → main → / (root)`

No hay build ni dependencias que instalar.

---

Hecho con HTML, CSS, Canvas 2D y JavaScript vanilla.
