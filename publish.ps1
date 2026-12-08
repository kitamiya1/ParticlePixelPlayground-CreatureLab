<#
  ビルド済みのブラウザ版（vite の dist/）を、比較実験として GitHub Pages に載せる。
  ビルドはしない。渡された dist をそのまま exp/<Slug>/ へ写し、保存先を分ける行を HTML に差し込む。

  例:
    powershell -NoProfile -File publish.ps1 -Dist D:\AI-Projects\ParticlePixelPlayground-BlindTest\dist `
      -Slug 2026-12-09-frog -Title "トウキョウダルマガエル" -Note "淡水水槽に雌雄1匹ずつ" -Push

  同じ Slug をもう一度出すと上書きする（保存データはその実験の名前空間のまま残る）。
#>
param(
  [Parameter(Mandatory)][string]$Dist,
  [Parameter(Mandatory)][ValidatePattern('^[a-z0-9][a-z0-9-]*$')][string]$Slug,
  [Parameter(Mandatory)][string]$Title,
  [string]$Note = '',
  [string]$Entry = 'aquarium.html?dev=1',
  [switch]$Push
)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$utf8 = New-Object System.Text.UTF8Encoding($false)
if (-not (Test-Path (Join-Path $Dist 'index.html'))) { throw "dist ではなさそう: $Dist" }

$dest = Join-Path $root "exp\$Slug"
if (Test-Path $dest) { Remove-Item -Recurse -Force $dest }
New-Item -ItemType Directory -Force $dest | Out-Null
Copy-Item -Recurse -Force (Join-Path $Dist '*') $dest

$inject = "<head>`n    <script>window.__LAB_NS='$Slug'</script><script src=`"../../lab-storage.js`"></script>"
Get-ChildItem $dest -Filter *.html | ForEach-Object {
  $t = [IO.File]::ReadAllText($_.FullName, $utf8)
  if ($t -notmatch '<head>') { throw "<head> がない: $($_.Name)" }
  $t = ([regex]'<head>').Replace($t, $inject, 1)
  [IO.File]::WriteAllText($_.FullName, $t, $utf8)
}

$built = (Get-Item (Join-Path $Dist 'index.html')).LastWriteTime.ToString('yyyy-MM-dd HH:mm')
$listPath = Join-Path $root 'experiments.json'
$list = @()
if (Test-Path $listPath) { $list = @([IO.File]::ReadAllText($listPath, $utf8) | ConvertFrom-Json) }
$list = @($list | Where-Object { $_.slug -ne $Slug })
$list += [pscustomobject]@{ slug = $Slug; title = $Title; note = $Note; entry = $Entry; built = $built; published = (Get-Date).ToString('yyyy-MM-dd HH:mm') }
$list = @($list | Sort-Object published -Descending)
[IO.File]::WriteAllText($listPath, (ConvertTo-Json -InputObject $list -Depth 3), $utf8)

Write-Output "exp/$Slug を作りました（ビルド $built）"
if ($Push) {
  git -C $root add -A
  git -C $root commit -m "Publish $Slug" | Out-Null
  git -C $root push
  $owner = (gh repo view --json owner -q .owner.login)
  $name = (gh repo view --json name -q .name)
  Write-Output "https://$owner.github.io/$name/exp/$Slug/$Entry"
}
