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
index.html            Intro, escena, nav, tarjeta de identidad y panel.
css/portfolio.css     Sistema visual, responsive, modales y estados.
js/portfolio.js       Canvas, constelaciones, órbitas, estados y fichas.
js/data.js            >>> CONTENIDO EDITABLE: proyectos, skills, stats, links.
js/i18n.js            Traducciones ES / EN / JA y cadenas de interfaz.
cv.html               CV imprimible (fuente del PDF).
cv/DragoDoro-CV.pdf   CV descargable.
img/                  Avatar, icono, pósteres y capturas.
img/shots/            Capturas de los proyectos.
video/                Gameplays locales y clip de vista previa de Doros.
oceano.html           Experiencia 3D del océano.
serve.ps1             Servidor local de desarrollo en Windows.
```

Los archivos `js/main.js`, `js/canvas.js`, `js/audio.js`,
`js/neural-welcome.js` y `css/style.css` pertenecen a versiones anteriores y
**no los carga `index.html`**.

## Cómo funciona

### Fase 1 · Intro

- Canvas con estrellas, enlaces de constelación y líneas que responden al cursor.
- Título luminoso `BIENVENIDO` y un indicador de entrada.
- Se entra con **clic** o con **scroll/swipe hacia abajo**.
- Desde el estado inicial de la escena principal, **scroll hacia arriba** vuelve
  a mostrar la intro.

### Fase 2 · Playa nocturna

- **Escenario fijo de 100vh**, sin scroll vertical de página.
- **Luna centrada** sobre el horizonte marino, con superficie y cráteres en
  rotación lenta.
- **Título con levitación:** `SR. DRAGODORO` se divide en letras individuales
  que flotan con un desfase sutil; `SR.` conserva el acento coral.
- Seis **esferas de proyecto** en una única órbita circular, con separación
  angular uniforme y la misma velocidad para que nunca se solapen. Cada esfera
  contiene una vista previa:
  - `<video autoplay loop muted playsinline>` si el proyecto tiene vídeo.
  - `<img>` si tiene imagen.
  - `<canvas>` animado si no tiene media.
- Cada esfera extiende una **tira HUD con el nombre** del proyecto. La tira usa
  fondo sólido, borde de dos colores (acento + cian) y solo aparece cuando el
  cursor se acerca a la esfera; en móvil se oculta.
- Las esferas giran alrededor de la luna con una rotación de marco y
  **contra-rotación del contenido** para que la imagen nunca quede boca abajo.
- Al pasar el cursor:
  - La órbita se detiene suavemente.
  - La esfera escala a **1.18**, aumenta su brillo y muestra su tira.
- Al hacer clic, la esfera se **agranda en un zoom circular** hasta el centro y
  después se abre la ficha con media, descripción, decisiones técnicas, barras,
  tags, galería, enlaces y repositorio.
- **Océano:** canvas con marea y oleaje periódico, capas de olas, crestas de
  espuma, destellos, reflejo lunar roto, **reflejos líquidos de los proyectos**
  y ondas al mover el cursor. Al pasar el cursor sube la marea, aumenta el cian
  y aparece `ENTRAR AL OCÉANO`; toda la franja enlaza a `oceano.html`.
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
| `INICIO` | Todos los proyectos en órbita + tarjeta de identidad. |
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
  skills: [ ... ],        // Stack: nivel, color, descripción y herramientas.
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
