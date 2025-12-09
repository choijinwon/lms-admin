# 빌드 요구사항

## Python 설치 필요

`better-sqlite3`는 네이티브 모듈이므로 Electron용으로 빌드하려면 Python이 필요합니다.

### Windows에서 Python 설치 방법

1. **Python 다운로드 및 설치**
   - https://www.python.org/downloads/ 에서 Python 3.11 이상 다운로드
   - 설치 시 "Add Python to PATH" 옵션을 반드시 체크

2. **설치 확인**
   ```powershell
   python --version
   ```

3. **npm에 Python 경로 설정 (선택사항)**
   ```powershell
   npm config set python "C:\Python311\python.exe"
   ```

4. **Electron용 재빌드**
   ```powershell
   npm run rebuild
   ```

### Python 없이 사용하기

Python을 설치하지 않고도 개발할 수 있습니다:
- Node.js용으로 빌드된 `better-sqlite3`는 일반적으로 Electron에서도 작동합니다
- 빌드 오류가 발생해도 앱은 실행될 수 있습니다 (런타임 오류 가능)

### 문제 해결

Python이 설치되어 있지만 찾을 수 없는 경우:
1. Python이 PATH에 있는지 확인
2. PowerShell을 재시작
3. `npm config set python "C:\Path\To\python.exe"` 명령으로 직접 경로 지정

