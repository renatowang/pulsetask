param(
  [int]$Port = 8765
)

$Root = $PSScriptRoot
$Prefix = "http://localhost:$Port/"
$Listener = New-Object System.Net.HttpListener
$Listener.Prefixes.Add($Prefix)
$Listener.Start()

Write-Host "PulseTask server running at $Prefix (serving $Root)"
Write-Host "Press Ctrl+C to stop."

$MimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".ico"  = "image/x-icon"
}

try {
  while ($Listener.IsListening) {
    $Context = $Listener.GetContext()
    $Request = $Context.Request
    $Response = $Context.Response

    $RelPath = [System.Uri]::UnescapeDataString($Request.Url.AbsolutePath.TrimStart('/'))
    if ([string]::IsNullOrWhiteSpace($RelPath)) {
      $RelPath = "index.html"
    }

    $FullPath = [System.IO.Path]::GetFullPath((Join-Path $Root $RelPath))
    if (-not $FullPath.StartsWith($Root, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $FullPath -PathType Leaf)) {
      $Response.StatusCode = 404
      $Bytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
      $Response.ContentType = "text/plain; charset=utf-8"
      $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
      $Response.Close()
      continue
    }

    $Ext = [System.IO.Path]::GetExtension($FullPath).ToLowerInvariant()
    $Response.ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
    $Response.Headers.Add("Cache-Control", "no-store")

    $FileBytes = [System.IO.File]::ReadAllBytes($FullPath)
    $Response.ContentLength64 = $FileBytes.Length
    $Response.OutputStream.Write($FileBytes, 0, $FileBytes.Length)
    $Response.Close()
  }
} finally {
  $Listener.Stop()
  $Listener.Close()
}
