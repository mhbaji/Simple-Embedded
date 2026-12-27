# Cek alat pengembangan di Windows. Hanya membaca, tidak memasang apa pun.
foreach ($c in 'git','node','npm','rustc','cargo','arduino-cli','ngspice') {
  if (Get-Command $c -ErrorAction SilentlyContinue) {
    $v = (& $c --version 2>&1 | Select-Object -First 1)
    Write-Host "[ADA]    $c  $v"
  } else {
    Write-Host "[BELUM]  $c"
  }
}
$vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
$cpp = $null
if (Test-Path $vswhere) { $cpp = & $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property displayName }
if ($cpp) { Write-Host "[ADA]    C++ Build Tools ($cpp)" } else { Write-Host "[BELUM]  C++ Build Tools" }
$id = '{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
$wv = "HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\$id","HKCU:\Software\Microsoft\EdgeUpdate\Clients\$id" | Where-Object { Test-Path $_ }
if ($wv) { Write-Host "[ADA]    WebView2" } else { Write-Host "[BELUM]  WebView2" }
if (Get-Command arduino-cli -ErrorAction SilentlyContinue) { arduino-cli core list }
