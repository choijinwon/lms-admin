# Visual Studio Build Tools 설치 가이드

`better-sqlite3`를 Electron용으로 빌드하려면 Visual Studio Build Tools가 필요합니다.

## Windows에서 설치하기

### 방법 1: Visual Studio Build Tools (권장)

1. **다운로드**
   - https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022
   - "Build Tools for Visual Studio 2022" 다운로드

2. **설치**
   - 설치 프로그램 실행
   - "C++ build tools" 워크로드 선택
   - 다음 구성 요소가 포함되어야 합니다:
     - MSVC v143 - VS 2022 C++ x64/x86 빌드 도구
     - Windows 10/11 SDK
     - C++ CMake tools for Windows

3. **설치 확인**
   ```powershell
   # Visual Studio Installer가 설치되었는지 확인
   Test-Path "C:\Program Files (x86)\Microsoft Visual Studio\Installer\vswhere.exe"
   ```

4. **재빌드**
   ```powershell
   npm run rebuild:electron
   ```

### 방법 2: windows-build-tools (구식, 비권장)

```powershell
npm install --global windows-build-tools
```

**참고:** 이 방법은 더 이상 공식적으로 지원되지 않으며, Visual Studio Build Tools를 직접 설치하는 것이 더 안정적입니다.

## 설치 후 확인

빌드 도구가 설치되었는지 확인:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/rebuild-for-electron.ps1
```

## 문제 해결

### "node-gyp failed" 오류
- Visual Studio Build Tools가 제대로 설치되었는지 확인
- PowerShell을 관리자 권한으로 실행
- Python이 PATH에 있는지 확인: `python --version`

### "MSBuild not found" 오류
- Visual Studio Build Tools 설치 시 "C++ build tools" 워크로드를 선택했는지 확인
- 컴퓨터 재시작 후 다시 시도

### 여전히 MODULE_VERSION 오류가 발생하는 경우
1. `node_modules` 폴더 삭제
2. `npm install` 실행
3. `npm run rebuild:electron` 실행

## 대안: Prebuilt Binaries 사용 (제한적)

일부 경우 prebuilt binaries를 사용할 수 있지만, Electron의 Node.js 버전과 정확히 일치하지 않으면 작동하지 않습니다.

```powershell
npm rebuild better-sqlite3 --build-from-source=false
```

**주의:** 이 방법은 Electron에서 MODULE_VERSION 오류를 일으킬 수 있습니다.








