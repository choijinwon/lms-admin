# Setup Native Modules Script
# Ensures better-sqlite3 uses prebuilt binaries instead of rebuilding

Write-Host "`n=== Setting up Native Modules ===" -ForegroundColor Cyan
Write-Host ""

# Ensure better-sqlite3 uses prebuilt binaries
Write-Host "Installing better-sqlite3 with prebuilt binaries..." -ForegroundColor Yellow
npm rebuild better-sqlite3 --build-from-source=false

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ better-sqlite3 prebuilt binaries installed successfully" -ForegroundColor Green
} else {
    Write-Host "⚠ Warning: Rebuild command failed, but prebuilt binaries may still work" -ForegroundColor Yellow
}

# Verify installation
Write-Host "`nVerifying installation..." -ForegroundColor Yellow
$binaryPath = "node_modules\better-sqlite3\build\Release\better_sqlite3.node"
if (Test-Path $binaryPath) {
    Write-Host "✓ Prebuilt binary found: $binaryPath" -ForegroundColor Green
    
    # Test if it works
    $testResult = node -e "try { const Database = require('better-sqlite3'); const db = new Database(':memory:'); db.prepare('SELECT 1').get(); db.close(); console.log('OK'); } catch(e) { console.error('ERROR:', e.message); process.exit(1); }" 2>&1
    if ($testResult -eq "OK") {
        Write-Host "✓ better-sqlite3 is working correctly!" -ForegroundColor Green
    } else {
        Write-Host "✗ better-sqlite3 test failed: $testResult" -ForegroundColor Red
    }
} else {
    Write-Host "✗ Prebuilt binary not found" -ForegroundColor Red
    Write-Host "  You may need to install Visual Studio Build Tools to build from source" -ForegroundColor Yellow
}

Write-Host "`n=== Setup Complete ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Note: If you see electron-rebuild errors, they can be safely ignored" -ForegroundColor Yellow
Write-Host "      as long as better-sqlite3 is working (verified above)." -ForegroundColor Yellow
Write-Host ""

