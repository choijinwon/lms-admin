# Rebuild better-sqlite3 for Node.js (not Electron)
# This script rebuilds better-sqlite3 for the current Node.js version
# Use this when running the API server (server.js) separately

Write-Host "`n=== Rebuilding better-sqlite3 for Node.js ===" -ForegroundColor Cyan
Write-Host ""

# Check if any Node.js processes are running
$nodeProcesses = Get-Process | Where-Object {$_.ProcessName -like "*node*" -or $_.ProcessName -like "*electron*"}
if ($nodeProcesses) {
    Write-Host "⚠ Warning: Node.js/Electron processes are running:" -ForegroundColor Yellow
    $nodeProcesses | ForEach-Object { Write-Host "  - $($_.ProcessName) (PID: $($_.Id))" -ForegroundColor Yellow }
    Write-Host ""
    Write-Host "Please stop the server (Ctrl+C) before rebuilding." -ForegroundColor Yellow
    Write-Host "Press any key to continue anyway, or Ctrl+C to cancel..." -ForegroundColor Yellow
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
    Write-Host ""
}

# Remove the old build to force rebuild
Write-Host "Removing old build files..." -ForegroundColor Yellow
$buildPath = "node_modules\better-sqlite3\build"
if (Test-Path $buildPath) {
    try {
        Remove-Item -Recurse -Force $buildPath -ErrorAction Stop
        Write-Host "✓ Old build files removed" -ForegroundColor Green
    } catch {
        Write-Host "⚠ Could not remove build files (may be locked): $($_.Exception.Message)" -ForegroundColor Yellow
        Write-Host "  Trying to rebuild anyway..." -ForegroundColor Yellow
    }
}

# Rebuild for current Node.js version
Write-Host "`nRebuilding better-sqlite3 for Node.js $(node --version)..." -ForegroundColor Yellow
Write-Host "This may take a few minutes..." -ForegroundColor Yellow

# Use regular node-gyp, not electron-rebuild
$env:npm_config_build_from_source = "true"
npm rebuild better-sqlite3 --build-from-source=false

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ better-sqlite3 rebuilt successfully" -ForegroundColor Green
} else {
    Write-Host "✗ Rebuild failed" -ForegroundColor Red
    Write-Host "  You may need to install Visual Studio Build Tools" -ForegroundColor Yellow
    Write-Host "  See: docs/INSTALL-BUILD-TOOLS.md" -ForegroundColor Yellow
    exit 1
}

# Verify installation
Write-Host "`nVerifying installation..." -ForegroundColor Yellow
$testResult = node -e "try { const Database = require('better-sqlite3'); const db = new Database(':memory:'); db.prepare('SELECT 1').get(); db.close(); console.log('OK'); } catch(e) { console.error('ERROR:', e.message); process.exit(1); }" 2>&1

if ($testResult -eq "OK") {
    Write-Host "✓ better-sqlite3 is working correctly!" -ForegroundColor Green
} else {
    Write-Host "✗ Verification failed: $testResult" -ForegroundColor Red
    exit 1
}

Write-Host "`n=== Rebuild Complete ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Note: If you need to use Electron, run 'npm run rebuild:electron' after this." -ForegroundColor Yellow
Write-Host ""

