Set-Location $PSScriptRoot
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { Write-Host 'Install Node.js 22 LTS from https://nodejs.org/'; Read-Host 'Press Enter to exit'; exit 1 }
$major = [int](node -p "process.versions.node.split('.')[0]")
if ($major -lt 22) { Write-Host 'StudyFlow requires Node.js 22 or newer.'; node -v; Read-Host 'Press Enter to exit'; exit 1 }
if (-not (Test-Path 'node_modules')) { npm install; if ($LASTEXITCODE -ne 0) { Read-Host 'Install failed. Press Enter to exit'; exit 1 } }
npm run dev
