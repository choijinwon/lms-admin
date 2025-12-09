# 웹 브라우저와 Electron 모두에서 사용하기

이제 애플리케이션은 웹 브라우저와 Electron 모두에서 작동합니다!

## 아키텍처

### Electron 환경
- **IPC 통신** 사용
- 메인 프로세스에서 직접 `better-sqlite3` 사용
- 더 빠른 성능, 네이티브 접근

### 웹 브라우저 환경
- **HTTP API** 사용
- Express 서버를 통해 데이터베이스 접근
- 포트 3001에서 API 서버 실행

## 실행 방법

### 개발 모드 (웹 + Electron)

```powershell
npm run dev
```

이 명령은:
1. Express API 서버 시작 (포트 3001)
2. React 개발 서버 시작 (포트 3000)
3. Electron 앱 시작

### 웹 브라우저만 사용

```powershell
npm start
```

이 명령은:
1. Express API 서버 시작 (포트 3001)
2. React 개발 서버 시작 (포트 3000)
3. 브라우저에서 http://localhost:3000 접속

### Electron만 사용

```powershell
npm run electron-dev
```

## 자동 환경 감지

애플리케이션은 자동으로 실행 환경을 감지합니다:

- **Electron 감지**: `window.electronAPI` 확인
- **웹 브라우저 감지**: Electron API가 없으면 HTTP API 사용

## API 엔드포인트

웹 브라우저에서 사용하는 API:

- `GET /api/health` - 서버 상태 확인
- `GET /api/db/test` - 데이터베이스 연결 테스트
- `POST /api/db/initialize` - 데이터베이스 초기화
- `POST /api/db/run` - 쿼리 실행 (INSERT, UPDATE, DELETE)
- `POST /api/db/get` - 단일 행 조회
- `POST /api/db/all` - 다중 행 조회

## 환경 변수

`.env` 파일에 다음을 추가할 수 있습니다:

```env
# API 서버 포트 (기본값: 3001)
API_PORT=3001

# API 서버 URL (기본값: http://localhost:3001/api)
REACT_APP_API_URL=http://localhost:3001/api
```

## 문제 해결

### 웹 브라우저에서 데이터베이스 접근 불가

1. API 서버가 실행 중인지 확인:
   ```powershell
   # 다른 터미널에서 확인
   curl http://localhost:3001/api/health
   ```

2. CORS 오류가 발생하는 경우:
   - `server.js`의 CORS 설정 확인
   - 브라우저 콘솔에서 오류 메시지 확인

### Electron에서만 작동하고 웹에서 작동하지 않음

1. API 서버가 실행 중인지 확인
2. 브라우저 콘솔에서 네트워크 요청 확인
3. `src/services/ipcDatabase.ts`의 환경 감지 로직 확인

## 성능 비교

- **Electron**: IPC 통신으로 더 빠름
- **웹 브라우저**: HTTP 요청으로 약간 느림 (네트워크 오버헤드)

둘 다 동일한 데이터베이스 파일을 사용하므로 데이터는 공유됩니다.








