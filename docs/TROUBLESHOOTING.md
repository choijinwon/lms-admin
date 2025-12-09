# Troubleshooting Guide

## better-sqlite3 MODULE_VERSION 오류

### Problem
Electron에서 다음과 같은 오류가 발생할 수 있습니다:
```
The module was compiled against a different Node.js version using
NODE_MODULE_VERSION 115. This version of Node.js requires
NODE_MODULE_VERSION 140.
```

### Solution
이 오류는 `better-sqlite3`가 Electron의 Node.js 버전에 맞게 재빌드되지 않아서 발생합니다.

**해결 방법:**

1. **Visual Studio Build Tools 설치 (필수)**
   - 자세한 내용은 [INSTALL-BUILD-TOOLS.md](INSTALL-BUILD-TOOLS.md) 참조
   - https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022

2. **Electron용 재빌드**
   ```powershell
   npm run rebuild:electron
   ```

3. **또는 스크립트 사용**
   ```powershell
   npm run rebuild:electron:script
   ```

## better-sqlite3 Rebuild Errors

### Problem
You may see errors like:
```
✖ Rebuild Failed
An unhandled error occurred inside electron-rebuild
node-gyp failed to rebuild 'better-sqlite3'
```

### Solution
이 오류는 Visual Studio Build Tools가 설치되지 않아서 발생합니다. Build Tools를 설치한 후 재빌드하세요.

### Why This Happens
- `better-sqlite3` is a native module that needs to be compiled for your platform
- Electron uses a different Node.js version than your system Node.js
- Rebuilding requires Visual Studio Build Tools (Windows) or Xcode (macOS)
- Prebuilt binaries are downloaded automatically and work fine

### Quick Fix

1. **Use prebuilt binaries (Recommended - No build tools needed):**
   ```powershell
   npm rebuild better-sqlite3 --build-from-source=false
   ```

2. **Or run the setup script:**
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/setup-native-modules.ps1
   ```

3. **Verify it works:**
   ```powershell
   node -e "const Database = require('better-sqlite3'); const db = new Database(':memory:'); db.prepare('SELECT 1').get(); console.log('OK'); db.close();"
   ```

### If You Need to Rebuild (Optional)

If you want to rebuild for Electron specifically (usually not necessary):

1. **Install Visual Studio Build Tools:**
   - Download from: https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022
   - Select "C++ build tools" workload during installation

2. **Install Python:**
   - Download from: https://www.python.org/downloads/
   - Make sure to check "Add Python to PATH" during installation

3. **Rebuild:**
   ```powershell
   npm run rebuild
   ```

### Verification

Check if better-sqlite3 is working:
```powershell
node -e "const Database = require('better-sqlite3'); console.log('✓ Working!');"
```

### Common Issues

**Issue:** "Could not locate the bindings file"
- **Solution:** Run `npm rebuild better-sqlite3 --build-from-source=false`

**Issue:** Rebuild errors during `npm install`
- **Solution:** These can be ignored. The prebuilt binaries will be used automatically.

**Issue:** App crashes when using database
- **Solution:** Make sure better-sqlite3 is properly installed:
  ```powershell
  npm uninstall better-sqlite3
  npm install better-sqlite3 --build-from-source=false
  ```

### For Electron Builds

The `electron-builder` configuration is already set to:
- `nodeGypRebuild: false` - Don't rebuild during packaging
- `npmRebuild: false` - Don't rebuild npm packages
- `buildDependenciesFromSource: false` - Use prebuilt binaries

This means your Electron app will use the prebuilt binaries, which work fine.

