# 웹 브라우저에서 데이터베이스 접근

이제 웹 브라우저에서도 데이터베이스에 접근할 수 있습니다!

## 실행 방법

### 전체 실행 (웹 + Electron + API 서버)

```powershell
npm run dev
```

이 명령은 다음을 동시에 실행합니다:
1. **Express API 서버** (포트 3001) - 데이터베이스 접근용
2. **React 개발 서버** (포트 3000) - 웹 앱
3. **Electron 앱** - 데스크톱 앱

### 웹 브라우저만 사용

```powershell
npm start
```

이 명령은:
1. Express API 서버 시작 (포트 3001)
2. React 개발 서버 시작 (포트 3000)
3. 브라우저에서 `http://localhost:3000` 접속

## 작동 방식

### 자동 환경 감지

애플리케이션은 자동으로 실행 환경을 감지합니다:

- **Electron 환경**: `window.electronAPI`가 있으면 IPC 통신 사용
- **웹 브라우저**: Electron API가 없으면 HTTP API 사용

### 데이터 흐름

**웹 브라우저:**
```
브라우저 → HTTP API (포트 3001) → Express 서버 → better-sqlite3 → 데이터베이스
```

**Electron:**
```
렌더러 프로세스 → IPC → 메인 프로세스 → better-sqlite3 → 데이터베이스
```

## API 엔드포인트

웹 브라우저에서 사용하는 API:

- `GET /api/health` - 서버 상태 확인
- `GET /api/db/test` - 데이터베이스 연결 테스트
- `POST /api/db/initialize` - 데이터베이스 초기화
- `POST /api/db/run` - 쿼리 실행 (INSERT, UPDATE, DELETE)
- `POST /api/db/get` - 단일 행 조회
- `POST /api/db/all` - 다중 행 조회

## 확인 방법

### 1. API 서버 상태 확인

브라우저에서:
```
http://localhost:3001/api/health
```

또는 PowerShell에서:
```powershell
Invoke-WebRequest -Uri "http://localhost:3001/api/health" -UseBasicParsing
```

### 2. 데이터베이스 연결 테스트

브라우저에서:
```
http://localhost:3001/api/db/test
```

### 3. 웹 앱 접속

브라우저에서:
```
http://localhost:3000
```

## 문제 해결

### "데이터베이스 연결에 실패했습니다" 오류

1. **API 서버가 실행 중인지 확인:**
   ```powershell
   # 다른 터미널에서 확인
   Invoke-WebRequest -Uri "http://localhost:3001/api/health" -UseBasicParsing
   ```

2. **API 서버를 수동으로 시작:**
   ```powershell
   npm run server
   ```

3. **포트가 사용 중인지 확인:**
   ```powershell
   netstat -ano | findstr :3001
   ```

### CORS 오류

- `server.js`의 CORS 설정이 올바른지 확인
- 브라우저 콘솔에서 네트워크 요청 확인

### 데이터베이스 파일 경로

- 웹 브라우저 모드: `database/lms_lcms_admin.db` (프로젝트 루트)
- Electron 모드: 동일한 파일 사용

## 성능

- **Electron**: IPC 통신으로 더 빠름
- **웹 브라우저**: HTTP 요청으로 약간 느림 (네트워크 오버헤드)

둘 다 동일한 데이터베이스 파일을 사용하므로 데이터는 공유됩니다.








