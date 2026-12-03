# Servidor estático mínimo para desarrollo local (Windows, sin instalar nada).
#
#   powershell -ExecutionPolicy Bypass -File .\serve.ps1
#   powershell -ExecutionPolicy Bypass -File .\serve.ps1 8770
#
# Después: http://localhost:8770
param(
  [int]$Port = 8770,
  [string]$Root = (Split-Path -Parent $MyInvocation.MyCommand.Path)
)

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Sirviendo $Root en http://localhost:$Port/  (Ctrl+C para parar)"

# Tipos MIME de los archivos que usa el sitio.
$mimes = @{
  '.html' = 'text/html; charset=utf-8'; '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'text/javascript; charset=utf-8'; '.svg' = 'image/svg+xml'
  '.webp' = 'image/webp'; '.mp4' = 'video/mp4'; '.png' = 'image/png'
  '.jpg'  = 'image/jpeg'; '.gif' = 'image/gif'; '.json' = 'application/json'
  '.pdf'  = 'application/pdf'
}

# Envía un archivo con soporte de Range (206 Partial Content), necesario para
# que los <video> puedan seekear y arrancar en un segundo concreto.
function Send-File($ctx, $file) {
  $ext = [System.IO.Path]::GetExtension($file).ToLowerInvariant()
  $ctx.Response.ContentType = if ($mimes.ContainsKey($ext)) { $mimes[$ext] } else { 'application/octet-stream' }
  $ctx.Response.Headers['Accept-Ranges'] = 'bytes'

  $length = (New-Object System.IO.FileInfo $file).Length
  $start = [int64]0
  $end = [int64]($length - 1)
  $partial = $false

  $range = $ctx.Request.Headers['Range']
  if ($range) {
    $match = [regex]::Match($range, 'bytes=(\d*)-(\d*)')
    if ($match.Success) {
      $partial = $true
      $hasStart = $match.Groups[1].Value -ne ''
      $hasEnd = $match.Groups[2].Value -ne ''
      if (-not $hasStart -and $hasEnd) {
        # Rango sufijo: bytes=-N = últimos N bytes (Chrome lo usa para el moov).
        $start = $length - [int64]$match.Groups[2].Value
        if ($start -lt 0) { $start = 0 }
        $end = $length - 1
      } else {
        if ($hasStart) { $start = [int64]$match.Groups[1].Value }
        if ($hasEnd) { $end = [int64]$match.Groups[2].Value }
      }
      if ($end -ge $length) { $end = $length - 1 }
      if ($start -ge $length -or $start -gt $end) {
        $ctx.Response.StatusCode = 416
        $ctx.Response.Headers['Content-Range'] = "bytes */$length"
        $ctx.Response.ContentLength64 = 0
        return
      }
    }
  }

  $count = $end - $start + 1
  if ($partial) {
    $ctx.Response.StatusCode = 206
    $ctx.Response.Headers['Content-Range'] = "bytes $start-$end/$length"
  }
  $ctx.Response.ContentLength64 = $count

  if ($ctx.Request.HttpMethod -eq 'HEAD') { return }

  $stream = [System.IO.File]::OpenRead($file)
  try {
    $stream.Seek($start, [System.IO.SeekOrigin]::Begin) | Out-Null
    $buffer = New-Object byte[] 131072
    $remaining = $count
    while ($remaining -gt 0) {
      $read = $stream.Read($buffer, 0, [int][Math]::Min($buffer.Length, $remaining))
      if ($read -le 0) { break }
      $ctx.Response.OutputStream.Write($buffer, 0, $read)
      $remaining -= $read
    }
  } finally {
    $stream.Dispose()
  }
}

while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  try {
    $path = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
    if ([string]::IsNullOrEmpty($path)) { $path = 'index.html' }
    $file = Join-Path $Root ($path -replace '/', '\')
    if (Test-Path -LiteralPath $file -PathType Leaf) {
      Send-File $ctx $file
    } else {
      $ctx.Response.StatusCode = 404
    }
  } catch {
    $ctx.Response.StatusCode = 500
  } finally {
    $ctx.Response.Close()
  }
}
