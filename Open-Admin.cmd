@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $node=(Get-Command node.exe -ErrorAction SilentlyContinue).Source; if (-not $node) { $runtime=Get-AppxPackage 'OpenAI.CodexPrimaryRuntime*' | Sort-Object Version -Descending | Select-Object -First 1; if ($runtime) { $node=Join-Path $runtime.InstallLocation 'dependencies\node\bin\node.exe' } }; if (-not $node) { throw 'Node.js 22.18 or newer is required.' }; & $node 'scripts/admin.mjs' '--open'; exit $LASTEXITCODE"
if errorlevel 1 pause
