/**
 * electron-builder beforePack 훅
 * package.json의 main 필드를 올바르게 설정
 */

const fs = require('fs');
const path = require('path');

module.exports = function(context) {
  // projectDir이 없으면 현재 작업 디렉토리 사용
  const projectDir = context.projectDir || context.packager?.projectDir || process.cwd();
  
  // 프로젝트 루트의 package.json 수정
  const packageJsonPath = path.join(projectDir, 'package.json');
  if (fs.existsSync(packageJsonPath)) {
    try {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
      // main 필드가 올바르게 설정되어 있는지 확인 및 수정
      if (!packageJson.main || packageJson.main !== 'public/electron.js') {
        console.log('[electron-builder] beforePack: package.json의 main 필드를 public/electron.js로 설정');
        console.log('[electron-builder] 현재 main 필드:', packageJson.main);
        packageJson.main = 'public/electron.js';
        fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2));
        console.log('[electron-builder] ✓ main 필드 수정 완료');
      } else {
        console.log('[electron-builder] ✓ main 필드가 이미 올바르게 설정되어 있습니다:', packageJson.main);
      }
    } catch (error) {
      console.warn('[electron-builder] ⚠ package.json 수정 실패:', error.message);
    }
  }

  // 패키징된 앱의 package.json도 수정 (appOutDir이 있는 경우)
  if (context.appOutDir) {
    const appPackageJsonPath = path.join(context.appOutDir, 'resources', 'app', 'package.json');
    if (fs.existsSync(appPackageJsonPath)) {
      try {
        const appPackageJson = JSON.parse(fs.readFileSync(appPackageJsonPath, 'utf8'));
        if (!appPackageJson.main || appPackageJson.main !== 'public/electron.js') {
          console.log('[electron-builder] beforePack: 패키징된 앱의 package.json main 필드 수정');
          appPackageJson.main = 'public/electron.js';
          fs.writeFileSync(appPackageJsonPath, JSON.stringify(appPackageJson, null, 2));
          console.log('[electron-builder] ✓ 패키징된 앱의 main 필드 수정 완료');
        }
      } catch (error) {
        console.warn('[electron-builder] ⚠ 패키징된 앱의 package.json 수정 실패:', error.message);
      }
    }
  }
};

