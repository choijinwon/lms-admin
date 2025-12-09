# 📁 프로젝트 구조

```
lms-lcms-admin/
├── 📄 package.json                    # 프로젝트 설정 및 의존성
├── 📄 tsconfig.json                   # TypeScript 설정
├── 📄 .env                            # 환경 변수 (env-template.txt 참고)
├── 📄 README.md                       # 프로젝트 설명서
├── 📄 INSTALL.md                      # 설치 가이드
│
├── 📁 database/
│   ├── 📄 README.md                   # 데이터베이스 정보
│   └── 📄 lms_lcms_admin.db          # SQLite3 데이터베이스 (자동 생성)
│
├── 📁 public/
│   ├── 📄 index.html                  # React HTML 템플릿
│   └── 📄 electron.js                 # Electron 메인 프로세스
│
├── 📁 scripts/
│   ├── 📄 setup-db.sh                 # Linux/Mac용 DB 설정 스크립트
│   └── 📄 setup-database.bat          # Windows용 DB 설정 스크립트
│
└── 📁 src/
    ├── 📄 index.tsx                   # React 엔트리 포인트
    ├── 📄 App.tsx                     # 메인 애플리케이션 컴포넌트
    │
    ├── 📁 components/
    │   └── 📁 layout/
    │       └── 📄 DashboardLayout.tsx  # 대시보드 레이아웃
    │
    ├── 📁 pages/
    │   ├── 📄 LoginPage.tsx            # 로그인 페이지
    │   ├── 📄 UserManagement.tsx       # 사용자 관리 페이지
    │   ├── 📄 AttendanceManagement.tsx # 출결 관리 페이지
    │   ├── 📄 TrainingSubjectManagement.tsx # 훈련학목 관리 페이지
    │   └── 📄 ContentManagement.tsx    # 콘텐츠 관리 페이지 (LCMS)
    │
    ├── 📁 services/
    │   ├── 📄 database.ts              # 데이터베이스 연결 및 초기화
    │   ├── 📄 userService.ts           # 사용자 관리 API
    │   ├── 📄 attendanceService.ts     # 출결 관리 API
    │   └── 📄 trainingSubjectService.ts # 훈련학목 관리 API
    │
    ├── 📁 types/
    │   └── 📄 index.ts                 # TypeScript 타입 정의
    │
    ├── 📁 hooks/                       # React 커스텀 훅 (비어있음)
    └── 📁 utils/                       # 유틸리티 함수 (비어있음)
```

## 🎯 주요 파일 설명

### 📋 설정 파일
- `package.json`: npm 의존성 및 스크립트 정의
- `tsconfig.json`: TypeScript 컴파일 옵션
- `.env`: 환경 변수 (DB 연결 정보 등)

### ⚙️ 백엔드 (Electron)
- `public/electron.js`: Electron 메인 프로세스, 윈도우 관리

### 🎨 프론트엔드 (React)
- `src/App.tsx`: 라우팅, 테마, 전역 상태 관리
- `src/components/`: 재사용 가능한 UI 컴포넌트
- `src/pages/`: 각 페이지별 컴포넌트
- `src/services/`: 데이터베이스 API 서비스
- `src/types/`: TypeScript 타입 정의

### 📊 데이터베이스
PostgreSQL을 사용하며, 다음 테이블들이 자동 생성됩니다:
- `users`: 사용자 관리
- `training_subjects`: 훈련학목 관리
- `attendance_records`: 출결 기록
- `content_items`: 콘텐츠 관리

## 🚀 실행 순서

1. `npm install` - 의존성 설치
2. `.env` 파일 설정 - 데이터베이스 연결 정보
3. `./scripts/setup-db.sh` (또는 setup-database.bat) - DB 설정
4. `npm run dev` - 개발 서버 실행
