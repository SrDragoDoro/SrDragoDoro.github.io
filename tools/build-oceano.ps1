# =============================================================================
# build-oceano.ps1 — Reconstruye oceano.html a partir del código fuente legible
# de abyssal-garden (sin Node/esbuild) y le inyecta la UI del portafolio.
#
#   - Concatena source/src/*.js en el orden oficial (igual que build.mjs).
#   - Expone la cámara (F,POSES,...) en window.__ocean para anclar marcadores 3D.
#   - Inyecta oceano/oceano-ui.{css,html,js} y js/data.js.
#
# Uso:  powershell -ExecutionPolicy Bypass -File .\tools\build-oceano.ps1
# =============================================================================
$ErrorActionPreference = 'Stop'

$site = Split-Path -Parent $PSScriptRoot            # SrDragoDoro.github.io
$work = Split-Path -Parent $site                    # X:\Personal\Trabajo
$src  = Join-Path $work 'abyssal-garden\source'
$out  = Join-Path $site 'oceano.html'

if (-not (Test-Path (Join-Path $src 'template.html'))) {
  throw "No encuentro la fuente de abyssal-garden en: $src"
}

$order = 'quality.js', 'math.js', 'shaders.js', 'world.js', 'main.js', 'audio.js'
$sb = New-Object System.Text.StringBuilder
foreach ($f in $order) {
  $path = Join-Path $src "src\$f"
  if (-not (Test-Path $path)) { throw "Falta el archivo fuente: $path" }
  [void]$sb.Append([System.IO.File]::ReadAllText($path))
  [void]$sb.Append("`n")
}

# Exponer la cámara y los viewpoints al resto de la UI (misma scope del bundle).
$expose = @'
;window.__ocean = {
  F: F, POSES: POSES, TANH: TANH,
  CX: CX, CY: CY, CZ: CZ, YAW: YAW, PIT: PIT,
  FX: FX, FY: FY, FZ: FZ, RX: RX, RZ: RZ, UX: UX, UY: UY, UZ: UZ
};
'@
[void]$sb.Append($expose)
$js = $sb.ToString()

$wrapBefore = '(async()=>{' + "`n"
$wrapAfter = "`n" + '})().catch(e=>{console.error(e);document.body.className="l e";document.getElementById("s").textContent=(e.cause?"":"Failed to start: ")+e.message});'
$wrap = $wrapBefore + $js + $wrapAfter

$tpl = [System.IO.File]::ReadAllText((Join-Path $src 'template.html'))
if (-not $tpl.Contains('/*SCRIPT*/')) { throw 'El template no contiene /*SCRIPT*/' }
$html = $tpl.Replace('/*SCRIPT*/', $wrap)

# CSS de la UI (después del CSS del motor)
$html = $html.Replace('</head>', '<link rel="stylesheet" href="oceano/oceano-ui.css">' + "`n" + '</head>')

# Marcado de la UI al inicio del body
$ui = [System.IO.File]::ReadAllText((Join-Path $site 'oceano\oceano-ui.html'))
$html = $html.Replace('<body class=l>', '<body class=l>' + "`n" + $ui + "`n")

# Datos reales del portafolio + lógica de UI, antes de </body>
$inject = '<script src="js/i18n.js"></script>' + "`n" + '<script src="js/data.js"></script>' + "`n" + '<script src="js/nier-panel.js"></script>' + "`n" + '<script src="oceano/oceano-ui.js"></script>' + "`n"
$html = $html.Replace('</body>', $inject + '</body>')

$enc = New-Object System.Text.UTF8Encoding($false)   # UTF-8 sin BOM
[System.IO.File]::WriteAllText($out, $html, $enc)

$kb = [math]::Round(([System.IO.FileInfo]$out).Length / 1KB, 1)
Write-Output "OK -> $out ($kb KB)"
Write-Output ("  <script> inline: " + ([regex]::Matches($html, '<script>')).Count + " | <script src>: " + ([regex]::Matches($html, '<script src')).Count)
Write-Output ("  window.__ocean: " + $html.Contains('window.__ocean'))
Write-Output ("  oceano-ui.css: " + $html.Contains('oceano/oceano-ui.css'))
Write-Output ("  oceano-ui.js : " + $html.Contains('oceano/oceano-ui.js'))
Write-Output ("  js/data.js   : " + $html.Contains('js/data.js'))
