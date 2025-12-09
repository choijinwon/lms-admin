# 앱 실행 가이드

## 올바른 실행 방법

### 방법 1: 개발 모드 (권장)

React 개발 서버와 Electron을 함께 시작:
```powershell
npm run dev
```

이 명령은:
1. React 개발 서버를 시작합니다 (`npm start`)
2. 서버가 준비될 때까지 대기합니다
3. Electron 앱을 시작합니다

### 방법 2: 수동 실행

**터미널 1 - React 개발 서버:**
```powershell
npm start
```

**터미널 2 - Electron 앱:**
```powershell
npm run electron-dev
```

### 방법 3: 스크립트 사용

```powershell
powershell -ExecutionPolicy Bypass -File scripts/start-electron.ps1
```

## ❌ 잘못된 실행 방법

다음과 같은 방법으로 실행하면 **오류가 발생**합니다:

```powershell
# 잘못된 방법 1: 직접 electron 실행
electron .

# 잘못된 방법 2: 테스트 명령을 인자로 전달
electron -e "const Database = require('better-sqlite3'); ..."

# 잘못된 방법 3: 파일을 더블클릭
# (electron.js 파일을 직접 실행)
```

## 오류 해결

### "Unable to find Electron app" 오류

이 오류는 Electron이 잘못된 경로를 찾으려고 할 때 발생합니다.

**해결 방법:**
1. 올바른 명령 사용: `npm run electron-dev` 또는 `npm run dev`
2. 프로젝트 루트 디렉토리에서 실행 확인
3. `package.json`의 `main` 필드가 `public/electron.js`를 가리키는지 확인

### MODULE_VERSION 오류

`better-sqlite3`가 Electron의 Node.js 버전과 호환되지 않을 때 발생합니다.

**해결 방법:**
1. Visual Studio Build Tools 설치: [INSTALL-BUILD-TOOLS.md](INSTALL-BUILD-TOOLS.md)
2. Electron용 재빌드: `npm run rebuild:electron`

자세한 내용: [TROUBLESHOOTING.md](TROUBLESHOOTING.md)

## 프로덕션 빌드

앱을 빌드하려면:
```powershell
npm run build
```

빌드된 앱은 `dist` 폴더에 생성됩니다.

## 문제 해결

자세한 문제 해결 가이드는 [TROUBLESHOOTING.md](TROUBLESHOOTING.md)를 참조하세요.

