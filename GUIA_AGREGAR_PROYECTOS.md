# Guía para añadir proyectos

Esta guía está pensada para que otra persona (o IA) pueda añadir un proyecto nuevo
sin romper la vista orbital, el océano, el panel de detalle, los sonidos ni las
traducciones.

---

## 1. Dónde vive cada cosa

| Archivo | Responsabilidad |
| --- | --- |
| `js/data.js` | Datos base de todos los proyectos (ES), perfil, skills, stats y links. |
| `js/i18n.js` | Traducciones EN/JA de proyectos y textos de interfaz. |
| `js/portfolio.js` | Vista orbital, selector Juegos/Apps, apertura del panel y lógica de la luna. |
| `js/nier-panel.js` | Panel de detalle compartido por el portafolio y el océano. |
| `css/portfolio.css` | Estética de la luna, órbita, HUD, intro y menús. |
| `css/nier-panel.css` | Estética y estructura del panel de detalle. |
| `css/nier.css` | **Única fuente de colores y tipografías.** |
| `js/audio.js` | Reproductor, playlist, mute, SFX y ambiente de nado. |
| `css/audio-player.css` | Reproductor compacto. |
| `oceano.html` | Motor 3D, `POSES`, controles y HUD base del océano. |
| `oceano/oceano-ui.js` | Proyectos del océano (`ORDER`, `ICONS`), brújula, radar, marcadores, viaje y panel. |
| `oceano/oceano-ui.css` | HUD, brújula, radar, marcadores y panel del océano. |

### Regla de oro de colores
No añadir colores literales (`#hex`, `rgb()`, `hsl()`) en CSS ni en JS visual.
Usar siempre variables de `css/nier.css` (`--nier-bg`, `--nier-ink`, `--nier-light`,
`--nier-line`, `--nier-accent`, etc.). Para Japón existe `--nier-font-ja`.

---

## 2. Checklist rápido

1. Crear los archivos de vídeo/imagen.
2. Añadir el objeto en `js/data.js` → `projects`.
3. Añadir traducciones EN/JA en `js/i18n.js` → `projects.<id>` (incluido `award` si existe).
4. Añadir el id a `ORDER` y a `ICONS` en `oceano/oceano-ui.js`.
5. Añadir o reutilizar una pose en `POSES` de `oceano.html`.
6. Probar órbita, panel, océano, ES/EN/JA y consola.
7. Comprobar que los sonidos de botones siguen funcionando.
8. No añadir numeración a las esferas orbitales.

---

## 3. Crear los medios

### Vídeo principal
```text
video/<id>-gameplay.mp4
video/<id>-preview.mp4      (opcional, solo para la esfera orbital)
img/<id>-poster.webp        (póster del vídeo)
```

- `<id>` debe ser ASCII, en minúsculas, sin espacios ni tildes. Ejemplo: `nova-jump`.
- Formato recomendado: MP4 H.264 + AAC, 16:9.
- El vídeo del panel se reproduce con controles.
- La esfera orbital usa `previewSrc` si existe; si no, usa `src`.
- Las previews deben ser cortas, silenciosas y ligeras.

### Imágenes
```text
img/<id>-poster.webp
img/shots/<id>-1.webp
img/shots/<id>-2.webp
img/shots/<id>-3.webp
```

- Formato WebP, 16:9, optimizado.
- `poster` se usa en vídeos y como miniatura de la galería.
- `gallery` son las capturas que aparecen después del vídeo principal.
- Todas las rutas son **relativas a la raíz** del sitio.

### Dónde se muestra cada cosa

- **Esfera orbital:** `media.previewSrc` (vídeo corto) o `media.src` (imagen), con
  `media.poster` como póster. Si `media` es `null`, se dibuja un canvas con iniciales.
- **Panel de detalle:** el primer slide es `media.src`; después se añaden las
  imágenes de `gallery`. El carrusel avanza solo cada 5 s y se pausa al pasar el
  ratón/enfocar.
- **Océano, recuadro cercano:** `media` (vídeo silenciado en bucle o imagen).
- **Océano, panel de detalle:** el mismo `NierPanel` compartido; por tanto, los
  mismos medios y galería que en la órbita.

---

## 4. Añadir el proyecto en `js/data.js`

Dentro de `window.GD_DATA.projects`, añadir un objeto:

```js
{
  id: 'mi-proyecto',
  category: 'games',                 // 'games' | 'apps'
  name: 'Mi Proyecto',
  engine: 'Unity 6 · C#',
  genre: 'Plataformas 2D',
  role: 'Programación y diseño',
  year: '2026',
  status: 'EN DESARROLLO',
  difficulty: 'normal',              // normal | harder | insane | demon
  difficultyNote: 'Texto corto para la tarjeta',
  summary: 'Una frase para la ficha y la tarjeta.',
  description: 'Descripción amplia. Aparece en INFORMACIÓN.',
  patterns: [
    'Decisión técnica 1',
    'Decisión técnica 2',
    'Decisión técnica 3'
  ],
  bars: [
    { label: 'Arquitectura & Sistemas', value: 80 },
    { label: 'Gameplay & Pulido', value: 70 }
  ],
  tags: ['Unity 6', 'C#', 'URP', 'Input System'],
  media: {
    type: 'video',                   // 'video' | 'image' | null
    src: 'video/mi-proyecto-gameplay.mp4',
    previewSrc: 'video/mi-proyecto-preview.mp4',
    poster: 'img/mi-proyecto-poster.webp'
  },
  gallery: [
    'img/shots/mi-proyecto-1.webp',
    'img/shots/mi-proyecto-2.webp'
  ],
  links: {
    repo: 'https://github.com/Usuario/Repositorio'
  }
}
```

### Campos importantes

| Campo | Uso |
| --- | --- |
| `id` | Clave única. Debe coincidir con `ORDER` del océano y con las traducciones. |
| `category` | Decide si aparece en JUEGOS o APPS. |
| `name` | Título visible. No se traduce; usa el nombre real. |
| `engine`, `year` | Se muestran en el panel; no se traducen. |
| `genre`, `role`, `status` | Se traducen en EN/JA. |
| `summary` | Frase corta de la ficha. |
| `description` | Texto largo de INFORMACIÓN. |
| `patterns` | Solo se muestran **los 3 primeros** en ARQUITECTURA. |
| `bars` | Solo se muestran **las 2 primeras** en ESTADO. |
| `tags` | Se muestran en TECNOLOGÍAS. |
| `media` | Vídeo/imagen principal; `null` deja placeholder. |
| `gallery` | Capturas adicionales del carrusel. |
| `links.repo` | Botón “Repositorio” del panel. Es el único link que pinta `NierPanel` actualmente. |
| `award` | Texto opcional de premio. Se muestra en la franja de la esfera orbital, en su `aria-label` y como cinta roja bajo el título del panel. Debe traducirse en `i18n.js` para EN/JA. |

> `difficulty` y `difficultyNote` se usan en la lógica visual de la órbita;
> mantén valores coherentes con el resto.

---

## 5. Traducciones EN/JA

En `js/i18n.js`, dentro de `en.projects` y `ja.projects`, añadir una entrada con
la misma clave `id`:

```js
mi-proyecto: {
  status: 'IN DEVELOPMENT',
  award: '2ND PLACE · INTERNATIONAL GAME JAM 2026 · TECSUP × CANADORE',
  genre: '2D platformer',
  role: 'Programming and design',
  patterns: [
    'Technical decision 1',
    'Technical decision 2',
    'Technical decision 3'
  ],
  summary: 'One-line summary.',
  description: 'Long description.'
}
```

- El español vive en `js/data.js`; **no** hace falta duplicarlo en `i18n.js`.
- Si falta una traducción, se usa el texto de `data.js` como fallback.
- No traduzcas `name`, `engine` ni `year` salvo que quieras hacerlo manualmente
  en ambos archivos; el panel los toma directamente del proyecto.

---

## 6. Integración en la órbita (luna)

La vista orbital se alimenta directamente de `DATA.projects`:

- `renderOrbs()` filtra por `category` y crea un botón `.project-orb` por proyecto.
- El orden visual es el orden de los objetos dentro de `projects` para esa categoría.
- Cada esfera lleva `data-sfx="orbit"`, por lo que el clic ya suena correcto.
- Al pulsar una esfera se abre `NierPanel` con todos los datos y medios.

**No hay que tocar `portfolio.js`** para añadir un proyecto si los datos y medios
son correctos.

> **No añadir numeración a las esferas orbitales.** Las esferas no muestran
> `01`, `02`, etc. El número no aporta información y se retiró expresamente.
> No reinsertar `project-orb__id` ni numerar los discos.

### Premios
Si el proyecto tiene `award`, la franja orbital lo muestra y también se usa en
el `aria-label`. Traduce ese texto en `i18n.js`:

```js
award: '2ND PLACE · INTERNATIONAL GAME JAM 2026 · TECSUP × CANADORE'
```

En japonés, por ejemplo:

```js
award: '第2位 · 国際ゲームジャム 2026 · TECSUP × CANADORE'
```

El panel de detalle muestra el premio como una cinta roja bajo el título, tanto
en la vista orbital como en el océano.

### Segmentación del panel de detalle

El panel compartido se organiza así:

- **INFORMACIÓN:** `summary`, `description`, género, año, rol y estado.
- **ARQUITECTURA:** motor + los 3 primeros `patterns`.
- **ESTADO:** estado + las 2 primeras `bars`.
- **TECNOLOGÍAS:** `tags`.
- **GALERÍA:** miniaturas de todos los slides.
- **Carrusel lateral:** `media` como primer slide y luego `gallery`.
- **Cinta de premio:** si `award` existe, aparece bajo el título en todas las pestañas.
- Navegación: flechas ‹ ›, puntos, miniaturas, teclado y `Esc`.
- El cierre (× o Esc) y las acciones internas suenan con `secondary`.

Si añades un campo nuevo al panel, hazlo en `js/nier-panel.js` y añade su etiqueta
traducida en `js/i18n.js`; no dupliques el panel en el océano.

---

## 7. Integración en el océano

El océano **no** lee `DATA.projects` automáticamente. Hay que registrar el id:

### 7.1 `ORDER`
En `oceano/oceano-ui.js`:

```js
var ORDER = ['bookworm', 'rescatadoros', 'doros', 'oopsmeinfecto', 'cursorrotator', 'mi-proyecto'];
```

- El orden define los números `01`, `02`, `03`… y el orden de la rueda/teclas.
- Añade el id al final o en la posición deseada.
- **No dupliques ids**.

### 7.2 `ICONS`
En el mismo archivo:

```js
var ICONS = {
  bookworm: '▣',
  rescatadoros: '◈',
  doros: '▲',
  oopsmeinfecto: '◇',
  cursorrotator: '◉',
  'mi-proyecto': '◎'
};
```

Es solo el glifo de la lista de proyectos. No uses emojis; el estilo NieR usa
símbolos geométricos o texto plano.

### 7.3 `POSES`
En `oceano.html`, el array `POSES` define las poses de cámara del océano:

```js
const POSES = [
  [10, 1.3, 7, -9, -31, -10],    // bookworm
  [50, 1.3, 34, 58, -23, 8],     // rescatadoros
  [-26, 2.2, -100, 0, -9, -108], // doros
  [-55, 1.5, -18, -60, -30, 8],  // oopsmeinfecto
  [10, 1.2, -62, 6, -22, -90],   // cursorrotator
  [3, 1.6, 62, 1, -28, 100],     // libre / siguiente proyecto
];
```

Cada fila es:

```text
[cámaraX, cámaraY, cámaraZ, mirarX, mirarY, mirarZ]
```

**La relación es por índice:** `ORDER[i]` usa `POSES[i]`.

- Al quitar “Este portafolio”, la pose 6 quedó libre. Puedes reutilizarla para el
  siguiente proyecto añadiéndolo al final de `ORDER`.
- Si añades más proyectos que poses, añade filas nuevas a `POSES` y el haz/estructura
  del mundo se generará alrededor de esa nueva zona.
- `UP` en `oceano/oceano-ui.js` ajusta la altura del preview. Si añades muchas
  poses, amplía `UP` si hace falta.
- No cambies el orden de `POSES` sin cambiar también `ORDER`, o los proyectos
  aparecerán en la pose equivocada.

### 7.4 Comprobaciones del océano

- `ORDER.length` debe ser igual al número de proyectos que quieres navegar.
- Las teclas `1`–`6` usan `ORDER`; si hay menos de 6 proyectos, las teclas
  sobrantes no hacen nada.
- La rueda recorre `ORDER` con vuelta al inicio.
- El radar y la brújula usan las mismas anclas calculadas desde `POSES`.
- El recuadro cercano usa `media`; el panel usa `NierPanel` y `gallery`.

---

## 8. Sonidos e interacción

El mapa actual:

| Interacción | Sonido |
| --- | --- |
| Hover sobre botón/enlace/opción | `main-click` (`BotónComún`) |
| Clic en botón normal | `secondary` (`SonidoBotónSegundario`) |
| Clic en proyecto orbital | `orbit-project` |
| Acciones del mundo del océano (abrir recuadro, rueda, 1-6) | `ocean-action` |
| Continuar desde la bienvenida | `start-strong` |
| Pestañas, carrusel, cierre, repositorio, reproductor y confirmaciones | `secondary` |

- Los SFX viven en `assets/audio/sfx/`.
- El reproductor y la playlist viven en `assets/audio/music/`.
- La playlist se regenera con:

```powershell
node tools/build-playlist.js
```

- Si añades un botón nuevo:
  - El hover ya suena solo si es `button`, `a[href]` o `[role="option"]`.
  - Para el clic, añade `data-sfx="secondary"` o el valor adecuado.
  - No añadas otro `addEventListener('click')` que reproduzca sonido: el motor
    central de `js/audio.js` ya lo hace.
  - Los botones del panel y el reproductor ya están cubiertos por selectores
    globales.

### Música y ambiente

- El estado de canción/posición viaja entre index y océano con `window.name`
  y `localStorage`.
- El mute vive en `sessionStorage`; se mantiene dentro de la sesión.
- El ambiente de nado es procedural, sigue la velocidad de la cámara y respeta
  el mute.
- No detengas la playlist al abrir el océano: el módulo la reanuda; añadir otro
  reproductor independiente rompería la continuidad.

---

## 9. Diseño y estructura visual

- **Paleta:** solo `css/nier.css` (`:root`). No uses colores hardcodeados.
- **Tipografía:** `--nier-font-display`, `--nier-font-sans`, `--nier-font-mono`;
  para japonés, `--nier-font-ja`.
- **Estilo:** plano, cuadrado, sin esquinas redondeadas ni sombras suaves.
  Los bordes y el contraste vienen de `--nier-line` y `--nier-light`.
- **Órbita:** `css/portfolio.css` (esferas, etiquetas, selector de categoría,
  océano inferior).
- **Panel:** `css/nier-panel.css`; mantiene el mismo aspecto en index y océano.
- **Océano:** `oceano/oceano-ui.css` (brújula, radar, marcadores, hint, lista).
- **Reproductor:** `css/audio-player.css`.
- En móvil, mantener el panel legible y no tapar el radar, la brújula, el hint,
  el CTA del océano ni el botón de proyectos.

---

## 10. Probar un proyecto nuevo

1. Sirve el sitio:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\serve.ps1 8770
   ```
   o:
   ```powershell
   python -m http.server 8770
   ```
2. Abre `http://localhost:8770`.
3. Prueba:
   - La esfera aparece en la categoría correcta.
   - El vídeo/preview y el póster cargan.
   - El clic en la esfera suena con `orbit-project`.
   - El panel muestra INFORMACIÓN, ARQUITECTURA, ESTADO, TECNOLOGÍAS y GALERÍA.
   - El carrusel muestra el vídeo principal y todas las capturas.
   - El botón Repositorio apunta al repo correcto.
   - En el océano aparece el número correcto, la brújula, el radar y el recuadro.
   - Rueda y teclas 1-6 navegan al proyecto correcto.
   - El panel del océano es el mismo y los sonidos `secondary`/`ocean-action`
     no se duplican.
   - ES / EN / JA muestran los textos correctos; el japonés usa `--nier-font-ja`.
   - No hay errores en la consola.
4. Si cambias la playlist:
   ```powershell
   node tools/build-playlist.js
   ```

---

## 11. Errores frecuentes

| Síntoma | Causa probable |
| --- | --- |
| La esfera aparece sin imagen/vídeo | Ruta incorrecta, archivo no publicado o `media.type` mal escrito. |
| El panel no muestra descripción traducida | Falta la entrada `projects.<id>` en `i18n.js` para EN/JA. |
| El océano no muestra el proyecto | Falta el id en `ORDER` o no hay `POSES` en ese índice. |
| El proyecto sale en la pose equivocada | `ORDER` y `POSES` están desalineados. |
| Suenan dos veces los botones | Se añadió otro listener de sonido además del motor central. |
| La música se reinicia al entrar al océano | Se añadió otro reproductor o se rompió el handoff de `window.name`/estado. |
| La consola muestra 404 de audio | Faltan los MP3 en `assets/audio/` o no están publicados. |
| Un color no coincide | Se usó un color literal en vez de una variable de `:root`. |

---

## 12. Estado actual de proyectos

La vista orbital y el océano usan los mismos ids:

```text
bookworm
rescatadoros
doros
oopsmeinfecto
cursorrotator
```

“Este portafolio” fue retirado de ambas vistas. La sexta pose del océano queda
libre para el próximo proyecto: sigue existiendo como zona/escenario del mundo,
pero ya no tiene proyecto, número ni indicador asociado.
