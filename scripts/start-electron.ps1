# Electron 앱 시작 스크립트
# 올바른 방법으로 Electron 앱을 시작합니다

Write-Host "`n=== Electron 앱 시작 ===" -ForegroundColor Cyan
Write-Host ""

# React 개발 서버가 실행 중인지 확인
Write-Host "React 개발 서버 확인 중..." -ForegroundColor Yellow
$reactRunning = $false
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000" -TimeoutSec 2 -ErrorAction SilentlyContinue
    if ($response.StatusCode -eq 200) {
        $reactRunning = $true
        Write-Host "✓ React 개발 서버가 실행 중입니다" -ForegroundColor Green
    }
} catch {
    Write-Host "⚠ React 개발 서버가 실행되지 않았습니다" -ForegroundColor Yellow
    Write-Host "  React 서버를 시작하려면 다른 터미널에서 'npm start'를 실행하세요" -ForegroundColor Gray
    Write-Host "  또는 'npm run dev'를 사용하여 React와 Electron을 함께 시작할 수 있습니다" -ForegroundColor Gray
    Write-Host ""
    $continue = Read-Host "계속하시겠습니까? (y/n)"
    if ($continue -ne "y" -and $continue -ne "Y") {
        Write-Host "종료합니다." -ForegroundColor Yellow
        exit 0
    }
}

# Electron 시작
Write-Host "`nElectron 앱 시작 중..." -ForegroundColor Yellow
Write-Host ""

# 올바른 명령으로 Electron 시작
npm run electron-dev








