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

### Fase 2 · Selector y anillo de proyectos

- **Escenario fijo de 100vh**, sin scroll vertical de página.
- Estado inicial: **luna grande y centrada**, sin proyectos, con los botones
  planos **JUEGOS** (izquierda) y **APPS** (derecha).
- Al elegir categoría, los botones se desvanecen, la luna se aleja y los
  proyectos salen desde detrás de ella en una **órbita elíptica inclinada**.
- Cada proyecto calcula posición, escala, opacidad y z-index con seno/coseno:
  los de atrás van más arriba, pequeños y tenues; los de delante, más abajo,
  grandes y nítidos. La elipse usa un ancho suficiente para evitar solapes.
- Cada esfera mantiene **etiqueta beige plana** con marcador cuadrado, hover y
  clic para abrir la ficha.
- **APPS** sin proyectos muestra `PRÓXIMAMENTE` traducido. El botón
  **‹ VOLVER** invierte la animación.
- El selector principal incluye **ES / EN / 日本語** y traduce todos los textos.
- Al hacer clic, la esfera se agranda y abre el panel de secciones:
  **INFORMACIÓN, ARQUITECTURA, ESTADO, TECNOLOGÍAS y GALERÍA**.
- La galería es un **carrusel 16:9** que mezcla el vídeo y las capturas, con
  flechas, indicadores y avance automático cada 5 s; se pausa al pasar el ratón
  o mientras el vídeo se reproduce.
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
| `INICIO` | Selector de categoría: luna grande + JUEGOS / APPS. |
| `JUEGOS` | Anillo elíptico con los proyectos de `category: "games"`. |
| `APPS` | Anillo de `category: "apps"` o `PRÓXIMAMENTE` si está vacío. |
| `SOBRE MÍ` | Panel lateral derecho deslizante con perfil y stack técnico. |

- La barra superior sincroniza los mismos estados.
- El panel de **SOBRE MÍ** se desliza desde la derecha y tiene scroll interno.
- Incluye **PLAYER PROFILE** (avatar, estado, bio, métricas y canales) y
  **STACK TÉCNICO** interactivo (8 skills con nivel, descripción y tags).
- En `SOBRE MÍ`, el scroll dentro del panel se reserva para leer su contenido.

### Océano

- Los proyectos cercanos muestran solo un **recuadro de vista previa 16:9**;
  se abre con clic izquierdo (también con pointer lock) o con F/Enter.
- Cada proyecto tiene una **baliza vertical 3D** tenue y un **indicador de borde**
  con flecha, número y distancia en metros.
- El **minimapa** dibuja todos los proyectos con marcadores claros.
- La ficha rápida del océano y el HUD respetan el idioma ES / EN / JA.

## Editar el contenido

Todo el contenido vive en `js/data.js`:

```js
window.GD_DATA = {
  profile: { ... },       // Nombre, rol, tagline, ubicación, avatar.
  videos: [ ... ],        // Reel: mp4 locales o YouTube.
  projects: [ ... ],      // Proyectos con category, genre, role, media, gallery y links.
  skills: [ ... ],        // Stack: nivel, descripción y herramientas.
  stats: { ... },         // Bio, métricas y nota técnica.
  links: { ... },         // GitHub, releases, web, CV...
  contact: { ... },       // Textos de contacto.
};
```

Para un proyecto nuevo, copia un objeto de `projects` y ajusta `id`,
`category` (`games` o `apps`), `name`, `engine`, `genre`, `role`, `status`,
`summary`, `patterns`, `bars`, `tags`, `media`, `gallery` y `links`.
Aparecerá automáticamente en el selector, en el anillo de su categoría y en
las pestañas de su ficha. Si una categoría no tiene proyectos se muestra
`PRÓXIMAMENTE`.

Las traducciones están en `js/i18n.js`.

Para añadir un proyecto completo a la órbita y al océano, incluidos medios,
traducciones, poses, sonidos y panel de detalle, sigue la guía detallada:
**[`GUIA_AGREGAR_PROYECTOS.md`](GUIA_AGREGAR_PROYECTOS.md)**.

## Audio

Los sonidos y la música viven dentro del repositorio, con rutas relativas:

```text
assets/audio/sfx/main-click.mp3
assets/audio/sfx/ocean-action.mp3
assets/audio/sfx/secondary.mp3
assets/audio/sfx/orbit-project.mp3
assets/audio/sfx/start-strong.mp3
assets/audio/music/intro/significance.mp3
assets/audio/music/playlist/*.mp3
assets/audio/music/playlist.json
tools/build-playlist.js
```

La playlist es estática y se genera desde la carpeta de canciones. Para añadir
una canción:

1. Copia el `.mp3` en `assets/audio/music/playlist/` con un nombre ASCII
   (minúsculas, sin espacios ni tildes).
2. Ejecuta:

```powershell
node tools/build-playlist.js
```

El script lee la carpeta, limpia los títulos a partir del nombre del archivo y
reescribe `assets/audio/music/playlist.json`. No hay dependencias que instalar.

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
