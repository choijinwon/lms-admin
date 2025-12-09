# Rebuild better-sqlite3 for Electron
# This script rebuilds better-sqlite3 specifically for Electron's Node.js version

Write-Host "`n=== Rebuilding better-sqlite3 for Electron ===" -ForegroundColor Cyan
Write-Host ""

# Check if Electron is installed
Write-Host "Checking Electron installation..." -ForegroundColor Yellow
$electronVersion = npm list electron --depth=0 2>&1 | Select-String "electron@"
if ($electronVersion) {
    Write-Host "✓ $electronVersion" -ForegroundColor Green
} else {
    Write-Host "✗ Electron not found. Installing..." -ForegroundColor Red
    npm install electron --save-dev
}

# Check if electron-rebuild is available
Write-Host "`nChecking electron-rebuild..." -ForegroundColor Yellow
$rebuildAvailable = Get-Command npx -ErrorAction SilentlyContinue
if ($rebuildAvailable) {
    Write-Host "✓ npx available" -ForegroundColor Green
} else {
    Write-Host "✗ npx not found" -ForegroundColor Red
    exit 1
}

# Check for build tools
Write-Host "`nChecking for build tools..." -ForegroundColor Yellow
$vsBuildTools = Get-Command "C:\Program Files (x86)\Microsoft Visual Studio\Installer\vswhere.exe" -ErrorAction SilentlyContinue
if ($vsBuildTools) {
    $vsInstances = & "C:\Program Files (x86)\Microsoft Visual Studio\Installer\vswhere.exe" -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
    if ($vsInstances) {
        Write-Host "✓ Visual Studio Build Tools found" -ForegroundColor Green
    } else {
        Write-Host "⚠ C++ Build Tools not found" -ForegroundColor Yellow
        Write-Host "  Rebuild may fail. Install from:" -ForegroundColor Yellow
        Write-Host "  https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022" -ForegroundColor Yellow
    }
} else {
    Write-Host "⚠ Visual Studio Build Tools not found" -ForegroundColor Yellow
    Write-Host "  Rebuild may fail. Install from:" -ForegroundColor Yellow
    Write-Host "  https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022" -ForegroundColor Yellow
}

# Rebuild for Electron
Write-Host "`nRebuilding better-sqlite3 for Electron..." -ForegroundColor Yellow
Write-Host "This may take a few minutes..." -ForegroundColor Gray
Write-Host ""

npx electron-rebuild -f -w better-sqlite3

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n✓ Rebuild completed successfully!" -ForegroundColor Green
    
    # Verify the rebuild
    Write-Host "`nVerifying rebuild..." -ForegroundColor Yellow
    $binaryPath = "node_modules\better-sqlite3\build\Release\better_sqlite3.node"
    if (Test-Path $binaryPath) {
        $file = Get-Item $binaryPath
        Write-Host "✓ Binary found: $($file.FullName)" -ForegroundColor Green
        Write-Host "  Modified: $($file.LastWriteTime)" -ForegroundColor Gray
        
        # Test with Electron
        Write-Host "`nTesting with Electron..." -ForegroundColor Yellow
        $testResult = npx electron -e "try { const Database = require('better-sqlite3'); const db = new Database(':memory:'); db.prepare('SELECT 1').get(); console.log('OK'); db.close(); } catch(e) { console.error('ERROR:', e.message); process.exit(1); }" 2>&1
        if ($testResult -match "OK") {
            Write-Host "✓ better-sqlite3 works with Electron!" -ForegroundColor Green
        } else {
            Write-Host "✗ Test failed: $testResult" -ForegroundColor Red
            Write-Host "`nYou may need to install Visual Studio Build Tools:" -ForegroundColor Yellow
            Write-Host "  https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022" -ForegroundColor Yellow
        }
    }
} else {
    Write-Host "`n✗ Rebuild failed" -ForegroundColor Red
    Write-Host "`nTo fix this, you need to install Visual Studio Build Tools:" -ForegroundColor Yellow
    Write-Host "  1. Download from: https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022" -ForegroundColor Yellow
    Write-Host "  2. Install with 'C++ build tools' workload" -ForegroundColor Yellow
    Write-Host "  3. Run this script again: npm run rebuild:electron" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Alternatively, you can try:" -ForegroundColor Yellow
    Write-Host "  npm install --global windows-build-tools" -ForegroundColor Yellow
    exit 1
}

Write-Host "`n=== Done ===" -ForegroundColor Cyan
Write-Host ""








