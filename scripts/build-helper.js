#!/usr/bin/env node

/**
 * 빌드 헬퍼 스크립트
 * 빌드 프로세스의 전반적인 관리를 담당합니다.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// 색상 코드 (터미널 출력용)
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logStep(step, message) {
  log(`\n[${step}] ${message}`, 'cyan');
}

function logSuccess(message) {
  log(`✓ ${message}`, 'green');
}

function logError(message) {
  log(`✗ ${message}`, 'red');
}

function logWarning(message) {
  log(`⚠ ${message}`, 'yellow');
}

function logInfo(message) {
  log(`ℹ ${message}`, 'blue');
}

// 빌드 시작 시간 기록
const startTime = Date.now();

function getElapsedTime() {
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
  return `${elapsed}s`;
}

// Node.js 버전 체크
function checkNodeVersion() {
  logStep('CHECK', 'Node.js 버전 확인 중...');
  const nodeVersion = process.version;
  const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
  
  if (majorVersion < 18) {
    logError(`Node.js 18.0.0 이상이 필요합니다. 현재 버전: ${nodeVersion}`);
    process.exit(1);
  }
  logSuccess(`Node.js 버전: ${nodeVersion}`);
}

// 필수 디렉토리 확인
function checkDirectories() {
  logStep('CHECK', '필수 디렉토리 확인 중...');
  const requiredDirs = ['src', 'public', 'database'];
  
  for (const dir of requiredDirs) {
    if (!fs.existsSync(path.join(process.cwd(), dir))) {
      logError(`필수 디렉토리가 없습니다: ${dir}`);
      process.exit(1);
    }
  }
  logSuccess('모든 필수 디렉토리가 존재합니다.');
}

// 빌드 디렉토리 정리 (크로스 플랫폼 호환)
function cleanBuildDirectories() {
  logStep('CLEAN', '빌드 디렉토리 정리 중...');
  const buildDirs = ['build', 'dist'];
  
  for (const dir of buildDirs) {
    const dirPath = path.join(process.cwd(), dir);
    if (fs.existsSync(dirPath)) {
      try {
        // Node.js 14.14.0+ 에서 fs.rmSync 사용 가능
        // 그 이하 버전에서는 fs.rmdirSync 사용
        if (fs.rmSync) {
          fs.rmSync(dirPath, { recursive: true, force: true });
        } else {
          // 폴백: 재귀적으로 삭제
          deleteDirectoryRecursive(dirPath);
        }
        logSuccess(`${dir} 디렉토리 삭제 완료`);
      } catch (error) {
        logWarning(`${dir} 디렉토리 삭제 실패: ${error.message}`);
      }
    }
  }
}

// 재귀적 디렉토리 삭제 (구버전 Node.js 호환)
function deleteDirectoryRecursive(dirPath) {
  if (fs.existsSync(dirPath)) {
    fs.readdirSync(dirPath).forEach((file) => {
      const curPath = path.join(dirPath, file);
      if (fs.lstatSync(curPath).isDirectory()) {
        deleteDirectoryRecursive(curPath);
      } else {
        fs.unlinkSync(curPath);
      }
    });
    fs.rmdirSync(dirPath);
  }
}

// TypeScript 타입 체크
function typeCheck() {
  logStep('TYPE-CHECK', 'TypeScript 타입 체크 중...');
  try {
    execSync('npx tsc --noEmit', { 
      stdio: 'inherit',
      cwd: process.cwd()
    });
    logSuccess('타입 체크 통과');
  } catch (error) {
    logError('타입 체크 실패');
    process.exit(1);
  }
}

// React 빌드
function buildReact(isDev = false) {
  logStep('BUILD', `React 앱 빌드 중... (${isDev ? '개발 모드' : '프로덕션 모드'})`);
  try {
    // 환경 변수 설정 (크로스 플랫폼 호환)
    const env = Object.assign({}, process.env, {
      GENERATE_SOURCEMAP: isDev ? 'true' : 'false', // 개발 모드에서는 소스맵 활성화
      INLINE_RUNTIME_CHUNK: 'false',
      NODE_ENV: isDev ? 'development' : 'production',
      CI: 'false' // CI 환경에서 경고를 에러로 처리하지 않도록
    });
    
    execSync('react-app-rewired build', {
      stdio: 'inherit',
      cwd: process.cwd(),
      env: env,
      shell: process.platform === 'win32' ? true : undefined
    });
    
    // 빌드 결과 확인
    const buildPath = path.join(process.cwd(), 'build');
    if (!fs.existsSync(buildPath)) {
      throw new Error('build 디렉토리가 생성되지 않았습니다.');
    }
    
    const indexHtml = path.join(buildPath, 'index.html');
    if (!fs.existsSync(indexHtml)) {
      throw new Error('index.html이 생성되지 않았습니다.');
    }
    
    // Electron용: index.html에 base 태그 추가하여 상대 경로 문제 해결
    try {
      let htmlContent = fs.readFileSync(indexHtml, 'utf8');
      
      // base 태그가 없으면 추가
      if (!htmlContent.includes('<base')) {
        // <head> 태그 바로 다음에 base 태그 추가
        htmlContent = htmlContent.replace(
          /(<head[^>]*>)/i,
          '$1<base href="./">'
        );
        fs.writeFileSync(indexHtml, htmlContent, 'utf8');
        logInfo('index.html에 base 태그 추가 완료');
      }
    } catch (error) {
      logWarning(`index.html 수정 실패 (계속 진행): ${error.message}`);
    }
    
    // build 폴더의 electron.js와 preload.js 삭제 (public 폴더의 것을 사용해야 함)
    try {
      const buildElectronJs = path.join(buildPath, 'electron.js');
      const buildPreloadJs = path.join(buildPath, 'preload.js');
      
      if (fs.existsSync(buildElectronJs)) {
        fs.unlinkSync(buildElectronJs);
        logInfo('build/electron.js 삭제 완료 (public/electron.js 사용)');
      }
      if (fs.existsSync(buildPreloadJs)) {
        fs.unlinkSync(buildPreloadJs);
        logInfo('build/preload.js 삭제 완료 (public/preload.js 사용)');
      }
    } catch (error) {
      logWarning(`build 폴더의 electron.js/preload.js 삭제 실패 (계속 진행): ${error.message}`);
    }
    
    logSuccess(`React 빌드 완료 (${getElapsedTime()})`);
  } catch (error) {
    logError(`React 빌드 실패: ${error.message}`);
    process.exit(1);
  }
}

// 네이티브 모듈 확인 (Electron용)
function checkNativeModules() {
  logStep('CHECK', '네이티브 모듈 확인 중...');
  try {
    const betterSqlite3Path = path.join(process.cwd(), 'node_modules', 'better-sqlite3');
    if (fs.existsSync(betterSqlite3Path)) {
      logInfo('better-sqlite3 모듈 발견');
      
      // prebuilt 바이너리 확인
      const releasePath = path.join(betterSqlite3Path, 'build', 'Release');
      if (fs.existsSync(releasePath)) {
        const files = fs.readdirSync(releasePath);
        const hasBinary = files.some(file => 
          file.endsWith('.node') || 
          file.endsWith('.dll') || 
          file.endsWith('.so') || 
          file.endsWith('.dylib')
        );
        
        if (hasBinary) {
          logSuccess('better-sqlite3 prebuilt 바이너리 확인됨');
          return;
        }
      }
      
      logWarning('better-sqlite3 prebuilt 바이너리를 찾을 수 없습니다.');
      logInfo('electron-builder가 자동으로 처리할 것입니다.');
    } else {
      logWarning('better-sqlite3 모듈을 찾을 수 없습니다.');
    }
  } catch (error) {
    logWarning(`네이티브 모듈 확인 중 오류: ${error.message}`);
    logInfo('계속 진행합니다...');
  }
}

// Electron 빌드
function buildElectron() {
  logStep('BUILD', 'Electron 앱 빌드 중...');
  try {
    // Windows에서 winCodeSign 캐시 삭제 (심볼릭 링크 문제 방지)
    if (process.platform === 'win32') {
      const winCodeSignCache = path.join(process.env.LOCALAPPDATA || '', 'electron-builder', 'Cache', 'winCodeSign');
      if (fs.existsSync(winCodeSignCache)) {
        try {
          logInfo('winCodeSign 캐시 삭제 중...');
          fs.rmSync(winCodeSignCache, { recursive: true, force: true });
          logSuccess('winCodeSign 캐시 삭제 완료');
        } catch (error) {
          logWarning(`winCodeSign 캐시 삭제 실패 (계속 진행): ${error.message}`);
        }
      }
    }
    
    // better-sqlite3의 install 스크립트를 임시로 비활성화
    const betterSqlite3Path = path.join(process.cwd(), 'node_modules', 'better-sqlite3');
    const packageJsonPath = path.join(betterSqlite3Path, 'package.json');
    let originalInstallScript = null;
    
    if (fs.existsSync(packageJsonPath)) {
      try {
        const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
        if (packageJson.scripts && packageJson.scripts.install) {
          originalInstallScript = packageJson.scripts.install;
          if (originalInstallScript.includes('node-gyp') || originalInstallScript.includes('build')) {
            logInfo('better-sqlite3 install 스크립트 임시 비활성화');
            packageJson.scripts.install = 'echo "Skipping build - using prebuilt binary"';
            fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2));
          }
        }
      } catch (error) {
        logWarning(`package.json 수정 실패: ${error.message}`);
      }
    }
    
    // 환경 변수 설정 (Windows 빌드 최적화)
    const env = Object.assign({}, process.env);
    
    // 코드 서명 완전 비활성화 (모든 플랫폼)
    env.CSC_IDENTITY_AUTO_DISCOVERY = 'false';
    
    // Windows에서 코드 서명 관련 환경 변수 완전 제거
    if (process.platform === 'win32') {
      // 환경 변수 완전 제거 (빈 문자열이 아닌 undefined로 설정)
      delete env.CSC_LINK;
      delete env.CSC_KEY_PASSWORD;
      delete env.WIN_CSC_LINK;
      delete env.WIN_CSC_KEY_PASSWORD;
      // 코드 서명 완전 비활성화
      env.CSC_IDENTITY_AUTO_DISCOVERY = 'false';
    }
    
    // 공통 환경 변수
    env.npm_config_build_from_source = 'false';
    env.npm_config_better_sqlite3_binary_host_mirror = '';
    env.SKIP_NATIVE_REBUILD = 'true';
    env.ELECTRON_BUILDER_ALLOW_UNRESOLVED_DEPENDENCIES = 'true';
    
    try {
      // Windows에서 코드 서명 완전 비활성화 (환경 변수로 처리)
      execSync('electron-builder', {
        stdio: 'inherit',
        cwd: process.cwd(),
        shell: process.platform === 'win32' ? true : undefined,
        env: env
      });
    } finally {
      // 원래 install 스크립트 복원
      if (originalInstallScript && fs.existsSync(packageJsonPath)) {
        try {
          const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
          packageJson.scripts.install = originalInstallScript;
          fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2));
          logInfo('better-sqlite3 install 스크립트 복원 완료');
        } catch (error) {
          logWarning(`package.json 복원 실패: ${error.message}`);
        }
      }
    }
    
    // 빌드 결과 확인
    const distPath = path.join(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      const files = fs.readdirSync(distPath);
      if (files.length > 0) {
        logSuccess(`Electron 빌드 완료 (${getElapsedTime()})`);
        logInfo(`빌드 결과물: ${distPath}`);
        return;
      }
    }
    
    logWarning('dist 디렉토리가 비어있거나 생성되지 않았습니다.');
  } catch (error) {
    logError(`Electron 빌드 실패: ${error.message}`);
    process.exit(1);
  }
}

// 빌드 검증
function verifyBuild() {
  logStep('VERIFY', '빌드 결과 검증 중...');
  
  const buildPath = path.join(process.cwd(), 'build');
  const requiredFiles = ['index.html', 'static'];
  
  for (const file of requiredFiles) {
    const filePath = path.join(buildPath, file);
    if (!fs.existsSync(filePath)) {
      logError(`필수 파일이 없습니다: ${file}`);
      process.exit(1);
    }
  }
  
  logSuccess('빌드 검증 완료');
}

// 빌드 크기 정보 출력
function showBuildInfo() {
  logStep('INFO', '빌드 정보 수집 중...');
  
  const buildPath = path.join(process.cwd(), 'build');
  if (fs.existsSync(buildPath)) {
    const size = getDirectorySize(buildPath);
    const sizeMB = (size / 1024 / 1024).toFixed(2);
    logInfo(`빌드 크기: ${sizeMB} MB`);
  }
  
  const distPath = path.join(process.cwd(), 'dist');
  if (fs.existsSync(distPath)) {
    const files = fs.readdirSync(distPath);
    logInfo(`Electron 패키지 파일 수: ${files.length}`);
  }
}

function getDirectorySize(dirPath) {
  let size = 0;
  try {
    const files = fs.readdirSync(dirPath);
    for (const file of files) {
      const filePath = path.join(dirPath, file);
      const stat = fs.statSync(filePath);
      if (stat.isDirectory()) {
        size += getDirectorySize(filePath);
      } else {
        size += stat.size;
      }
    }
  } catch (error) {
    // 무시
  }
  return size;
}

// 메인 함수
function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'full';
  
  log('\n' + '='.repeat(60), 'bright');
  log('  LMS/LCMS 관리자 시스템 빌드 프로세스', 'bright');
  log('='.repeat(60) + '\n', 'bright');
  
  try {
    // 공통 체크
    checkNodeVersion();
    checkDirectories();
    
    switch (command) {
      case 'clean':
        cleanBuildDirectories();
        logSuccess('정리 완료');
        break;
        
      case 'type-check':
        typeCheck();
        break;
        
      case 'react':
        cleanBuildDirectories();
        buildReact();
        verifyBuild();
        showBuildInfo();
        break;
        
      case 'electron':
        checkNativeModules();
        buildElectron();
        break;
        
      case 'dev':
        // 개발 모드 빌드: React와 Electron 모두 빌드
        logStep('BUILD', '개발 모드 빌드 시작...');
        cleanBuildDirectories();
        buildReact(true); // 개발 모드로 빌드
        verifyBuild();
        checkNativeModules();
        buildElectron();
        showBuildInfo();
        logInfo('개발 모드 빌드 완료!');
        logInfo('빌드된 앱: dist/win-unpacked/LMS LCMS 관리자.exe');
        break;
        
      case 'prepare':
        logStep('PREPARE', '빌드 준비 중...');
        checkNativeModules();
        logInfo('better-sqlite3 prebuilt 바이너리 확인 완료');
        logInfo('이제 npm run build를 실행하세요.');
        break;
        
      case 'full':
      default:
        cleanBuildDirectories();
        typeCheck();
        buildReact();
        verifyBuild();
        checkNativeModules();
        buildElectron();
        showBuildInfo();
        break;
    }
    
    const totalTime = ((Date.now() - startTime) / 1000).toFixed(2);
    log('\n' + '='.repeat(60), 'green');
    log(`  빌드 완료! (총 소요 시간: ${totalTime}초)`, 'green');
    log('='.repeat(60) + '\n', 'green');
    
  } catch (error) {
    logError(`\n빌드 프로세스 오류: ${error.message}`);
    process.exit(1);
  }
}

// 실행
if (require.main === module) {
  main();
}

module.exports = {
  checkNodeVersion,
  checkDirectories,
  cleanBuildDirectories,
  typeCheck,
  buildReact,
  checkNativeModules,
  buildElectron,
  verifyBuild,
  showBuildInfo,
};

