$ErrorActionPreference = 'Stop'
$php = Join-Path $env:LOCALAPPDATA 'Programs\NeoPHP84\php.exe'
if ($env:PHP_BIN) { $php = $env:PHP_BIN }
if (!(Test-Path $php)) { $php = (Get-Command php).Source }
$login = (Read-Host 'Username admin baru').Trim()
if ($login -notmatch '^[a-zA-Z0-9_.-]{3,50}$') { throw 'Gunakan 3-50 karakter: huruf, angka, titik, garis atau garis bawah.' }
$secure = Read-Host 'Password baru (minimal 12 karakter)' -AsSecureString
if ($secure.Length -lt 12) { throw 'Password terlalu pendek.' }
$credential = [PSCredential]::new($login, $secure)
Push-Location (Join-Path $PSScriptRoot '..')
try {
  $env:NEO_AGENCY_ADMIN_USERNAME = $login
  $env:NEO_AGENCY_ADMIN_PASSWORD = $credential.GetNetworkCredential().Password
  $options = @()
  if ($php -like '*NeoPHP84*') { $options = @('-d', ('extension_dir=' + (Join-Path (Split-Path $php) 'ext')), '-d','extension=pdo_sqlite','-d','extension=mbstring') }
  & $php @options scripts/setup-admin.php
  if ($LASTEXITCODE -ne 0) { throw 'Akun tidak berhasil dibuat.' }
} finally {
  Remove-Item Env:NEO_AGENCY_ADMIN_USERNAME,Env:NEO_AGENCY_ADMIN_PASSWORD -ErrorAction SilentlyContinue
  Pop-Location
}
