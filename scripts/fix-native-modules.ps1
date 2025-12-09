# Fix Native Modules Script for Windows
# This script helps diagnose and fix better-sqlite3 rebuild issues

Write-Host "`n=== Native Module Rebuild Helper ===" -ForegroundColor Cyan
Write-Host ""

# Check if Python is installed
Write-Host "Checking for Python..." -ForegroundColor Yellow
$python = Get-Command python -ErrorAction SilentlyContinue
if ($python) {
    $pythonVersion = python --version 2>&1
    Write-Host "✓ Python found: $pythonVersion" -ForegroundColor Green
} else {
    Write-Host "✗ Python not found" -ForegroundColor Red
    Write-Host "  Install Python from https://www.python.org/downloads/" -ForegroundColor Yellow
    Write-Host "  Or install via: winget install Python.Python.3.11" -ForegroundColor Yellow
}

# Check if Visual Studio Build Tools are installed
Write-Host "`nChecking for Visual Studio Build Tools..." -ForegroundColor Yellow
$vsBuildTools = Get-Command "C:\Program Files (x86)\Microsoft Visual Studio\Installer\vswhere.exe" -ErrorAction SilentlyContinue
if ($vsBuildTools) {
    Write-Host "✓ Visual Studio Installer found" -ForegroundColor Green
    $vsInstances = & "C:\Program Files (x86)\Microsoft Visual Studio\Installer\vswhere.exe" -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
    if ($vsInstances) {
        Write-Host "✓ C++ Build Tools found" -ForegroundColor Green
    } else {
        Write-Host "✗ C++ Build Tools not found" -ForegroundColor Red
        Write-Host "  Install from: https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022" -ForegroundColor Yellow
        Write-Host "  Select 'C++ build tools' workload" -ForegroundColor Yellow
    }
} else {
    Write-Host "✗ Visual Studio Build Tools not found" -ForegroundColor Red
    Write-Host "  Install from: https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022" -ForegroundColor Yellow
    Write-Host "  Select 'C++ build tools' workload" -ForegroundColor Yellow
}

# Check Node.js version
Write-Host "`nChecking Node.js version..." -ForegroundColor Yellow
$nodeVersion = node --version
Write-Host "✓ Node.js: $nodeVersion" -ForegroundColor Green

# Check Electron version
Write-Host "`nChecking Electron version..." -ForegroundColor Yellow
$electronVersion = npm list electron --depth=0 2>&1 | Select-String "electron@"
if ($electronVersion) {
    Write-Host "✓ $electronVersion" -ForegroundColor Green
} else {
    Write-Host "✗ Electron not found in node_modules" -ForegroundColor Red
}

# Check better-sqlite3
Write-Host "`nChecking better-sqlite3..." -ForegroundColor Yellow
$betterSqlite3Path = "node_modules\better-sqlite3"
if (Test-Path $betterSqlite3Path) {
    Write-Host "✓ better-sqlite3 found" -ForegroundColor Green
    
    # Check for prebuilt binaries
    $buildReleasePath = "$betterSqlite3Path\build\Release"
    if (Test-Path $buildReleasePath) {
        $binaries = Get-ChildItem $buildReleasePath -Filter "*.node" -ErrorAction SilentlyContinue
        if ($binaries) {
            Write-Host "✓ Prebuilt binaries found" -ForegroundColor Green
            foreach ($binary in $binaries) {
                Write-Host "  - $($binary.Name)" -ForegroundColor Gray
            }
        } else {
            Write-Host "✗ No prebuilt binaries found" -ForegroundColor Red
        }
    } else {
        Write-Host "✗ Build directory not found" -ForegroundColor Red
    }
} else {
    Write-Host "✗ better-sqlite3 not found in node_modules" -ForegroundColor Red
    Write-Host "  Run: npm install" -ForegroundColor Yellow
}

Write-Host "`n=== Recommendations ===" -ForegroundColor Cyan
Write-Host ""

# If build tools are missing, recommend using prebuilt binaries
if (-not $python -or -not $vsInstances) {
    Write-Host "Option 1: Use prebuilt binaries (Recommended)" -ForegroundColor Green
    Write-Host "  Run: npm rebuild better-sqlite3 --build-from-source=false" -ForegroundColor Yellow
    Write-Host "  This will download prebuilt binaries instead of building from source." -ForegroundColor Gray
    Write-Host ""
    Write-Host "Option 2: Install build tools" -ForegroundColor Green
    Write-Host "  1. Install Python: https://www.python.org/downloads/" -ForegroundColor Yellow
    Write-Host "  2. Install Visual Studio Build Tools:" -ForegroundColor Yellow
    Write-Host "     https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022" -ForegroundColor Yellow
    Write-Host "  3. Select 'C++ build tools' workload during installation" -ForegroundColor Yellow
    Write-Host "  4. Run: npm run rebuild" -ForegroundColor Yellow
} else {
    Write-Host "Build tools are installed. You can rebuild with:" -ForegroundColor Green
    Write-Host "  npm run rebuild" -ForegroundColor Yellow
}

Write-Host "`n=== Quick Fix ===" -ForegroundColor Cyan
Write-Host "To use prebuilt binaries (no build tools needed):" -ForegroundColor Yellow
Write-Host "  npm rebuild better-sqlite3 --build-from-source=false" -ForegroundColor White
Write-Host ""

