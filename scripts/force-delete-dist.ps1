# dist 폴더 강제 삭제 스크립트
Write-Host "dist 폴더 삭제를 시도합니다..." -ForegroundColor Yellow

# Electron 관련 프로세스 종료
$processes = Get-Process | Where-Object { 
    $_.ProcessName -like "*electron*" -or 
    $_.ProcessName -like "*LMS*" -or
    $_.Path -like "*dist*"
}
if ($processes) {
    Write-Host "관련 프로세스를 종료합니다..." -ForegroundColor Yellow
    $processes | Stop-Process -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
}

# 파일 속성 변경 및 삭제 시도
if (Test-Path "dist") {
    Write-Host "파일 속성을 변경하고 삭제를 시도합니다..." -ForegroundColor Yellow
    
    # 모든 파일의 읽기 전용 속성 제거
    Get-ChildItem -Path "dist" -Recurse -Force -ErrorAction SilentlyContinue | ForEach-Object {
        try {
            $_.Attributes = 'Normal'
        } catch {
            # 무시
        }
    }
    
    Start-Sleep -Seconds 1
    
    # 삭제 시도
    try {
        Remove-Item -Path "dist" -Force -Recurse -ErrorAction Stop
        Write-Host "dist 폴더가 성공적으로 삭제되었습니다!" -ForegroundColor Green
    } catch {
        Write-Host "삭제 실패: $($_.Exception.Message)" -ForegroundColor Red
        Write-Host "다음 방법을 시도해보세요:" -ForegroundColor Yellow
        Write-Host "1. 파일 탐색기에서 dist 폴더를 닫으세요" -ForegroundColor Cyan
        Write-Host "2. 작업 관리자에서 모든 Electron/Node 프로세스를 종료하세요" -ForegroundColor Cyan
        Write-Host "3. 컴퓨터를 재부팅한 후 다시 시도하세요" -ForegroundColor Cyan
    }
} else {
    Write-Host "dist 폴더가 이미 존재하지 않습니다." -ForegroundColor Green
}

