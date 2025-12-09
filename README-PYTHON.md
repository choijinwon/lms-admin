# Python 설치 가이드 (better-sqlite3 빌드용)

`better-sqlite3`를 Electron용으로 빌드하려면 Python이 필요합니다.

## Windows에서 Python 설치하기

### 방법 1: 공식 Python 설치 (권장)

1. [Python 공식 웹사이트](https://www.python.org/downloads/)에서 Python 3.11 이상 다운로드
2. 설치 시 **"Add Python to PATH"** 옵션을 반드시 체크
3. 설치 완료 후 새 터미널을 열고 확인:
   ```bash
   python --version
   ```

### 방법 2: Microsoft Store에서 설치

1. Microsoft Store에서 "Python 3.11" 검색
2. 설치 후 자동으로 PATH에 추가됨

## 설치 후 확인

```bash
python --version
```

Python이 설치되면 다음 명령어로 Electron용 모듈을 빌드할 수 있습니다:

```bash
npm run rebuild
```

## 참고

- Python이 설치되어 있지 않아도 앱은 실행됩니다 (prebuilt 바이너리 사용)
- 하지만 Electron용으로 최적화된 빌드를 원한다면 Python 설치가 필요합니다
- Python 설치 후 `npm run rebuild`를 실행하면 Electron 버전에 맞게 재빌드됩니다

