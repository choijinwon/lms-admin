const { app, BrowserWindow, Menu, ipcMain, session } = require('electron');
const path = require('path');
const fs = require('fs');
// 개발 모드 확인: 환경 변수 또는 빌드 파일 존재 여부로 판단
// build:dev 실행 시에도 개발 모드로 인식하도록 ELECTRON_IS_DEV 확인
const isDev = process.env.ELECTRON_IS_DEV === 'true' || 
              process.env.NODE_ENV === 'development' ||
              (!fs.existsSync(path.join(__dirname, '../build/index.html')) && process.env.ELECTRON_IS_DEV !== 'false');

console.log('[Electron] 개발 모드 확인:', {
  ELECTRON_IS_DEV: process.env.ELECTRON_IS_DEV,
  NODE_ENV: process.env.NODE_ENV,
  buildExists: fs.existsSync(path.join(__dirname, '../build/index.html')),
  isDev: isDev
});

// 데이터베이스 모듈 import (메인 프로세스에서만 사용 가능)
let dbModule = null;
try {
  // TypeScript 파일을 직접 require할 수 없으므로, 컴파일된 JS 파일을 사용하거나
  // database/database.ts를 JavaScript로 변환하거나
  // 또는 여기서 직접 데이터베이스 로직을 구현해야 합니다.
  // 일단 동적으로 로드 시도
  const dbPath = path.join(__dirname, '../database/database.ts');
  // TypeScript는 직접 require할 수 없으므로, 별도의 JS 파일로 변환하거나
  // 여기서 직접 구현해야 합니다.
} catch (error) {
  console.error('데이터베이스 모듈 로드 실패:', error);
}

// 데이터베이스 초기화 (메인 프로세스에서 직접 구현)
async function initializeDatabase() {
  try {
    console.log('[DB] 데이터베이스 초기화 시작...');
    console.log('[DB] 현재 작업 디렉토리:', process.cwd());
    console.log('[DB] __dirname:', __dirname);
    console.log('[DB] NODE_ENV:', process.env.NODE_ENV);
    console.log('[DB] ELECTRON_IS_DEV:', process.env.ELECTRON_IS_DEV);
    
    // sqlite3 모듈 로드 시도
    let sqlite3;
    try {
      console.log('[DB] sqlite3 모듈 로드 시도...');
      const sqlite3Path = require.resolve('sqlite3');
      console.log('[DB] sqlite3 경로:', sqlite3Path);
      
      sqlite3 = require('sqlite3');
      console.log('[DB] ✓ sqlite3 모듈 로드 성공');
      console.log('[DB] sqlite3:', typeof sqlite3);
    } catch (error) {
      console.error('[DB] ✗ sqlite3 모듈 로드 실패');
      console.error('[DB] 오류 타입:', error.constructor.name);
      console.error('[DB] 오류 메시지:', error.message);
      console.error('[DB] 오류 코드:', error.code);
      console.error('[DB] 오류 스택:', error.stack);
      
      // MODULE_VERSION 오류 처리
      if (error.message && error.message.includes('NODE_MODULE_VERSION')) {
        const errorMsg = `sqlite3가 Electron의 Node.js 버전과 호환되지 않습니다.\n\n` +
          `해결 방법:\n` +
          `1. Visual Studio Build Tools 설치: https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022\n` +
          `2. 다음 명령 실행: npm run rebuild:electron\n\n` +
          `자세한 내용: docs/INSTALL-BUILD-TOOLS.md`;
        console.error('[DB]', errorMsg);
        // 앱은 계속 실행되지만 데이터베이스 기능은 사용할 수 없음
        return null;
      }
      
      // 더 자세한 오류 정보 제공
      if (error.code === 'MODULE_NOT_FOUND') {
        const errorMsg = `sqlite3 모듈을 찾을 수 없습니다. 'npm install sqlite3'를 실행하세요.`;
        console.error('[DB]', errorMsg);
        return null;
      } else if (error.message && error.message.includes('Cannot find module')) {
        const errorMsg = `sqlite3 모듈을 찾을 수 없습니다. 네이티브 모듈이 제대로 빌드되지 않았을 수 있습니다.`;
        console.error('[DB]', errorMsg);
        return null;
      } else {
        const errorMsg = `sqlite3 모듈 로드 실패: ${error.message}`;
        console.error('[DB]', errorMsg);
        return null;
      }
    }
    
    const fs = require('fs');
    const bcrypt = require('bcryptjs');
    const { promisify } = require('util');
    const hashAsync = promisify(bcrypt.hash);
    
    // 개발 환경에서는 프로젝트 루트의 database 폴더 사용
    const dbPath = isDev 
      ? path.join(process.cwd(), 'database', 'lms_lcms_admin.db')
      : path.join(app.getPath('userData'), 'lms_lcms_admin.db');
    const dbDir = path.dirname(dbPath);
    
    console.log('[DB] 데이터베이스 경로:', dbPath);
    console.log('[DB] 데이터베이스 디렉토리:', dbDir);
    
    if (!fs.existsSync(dbDir)) {
      console.log('[DB] 데이터베이스 디렉토리 생성 중...');
      fs.mkdirSync(dbDir, { recursive: true });
      console.log('[DB] ✓ 디렉토리 생성 완료');
    }
    
    console.log('[DB] 데이터베이스 연결 시도 중...');
    
    // sqlite3는 비동기이므로 Promise로 래핑
    return new Promise((resolve, reject) => {
      const db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          console.error('[DB] ✗ 데이터베이스 인스턴스 생성 실패:', err);
          reject(new Error(`데이터베이스 연결 실패: ${err.message}`));
          return;
        }
        
        console.log('[DB] ✓ 데이터베이스 인스턴스 생성 성공');
        
        // WAL 모드 설정
        db.run('PRAGMA journal_mode = WAL', (pragmaErr) => {
          if (pragmaErr) {
            console.warn('[DB] ⚠ WAL 모드 설정 실패 (계속 진행):', pragmaErr.message);
          } else {
            console.log('[DB] ✓ WAL 모드 설정 완료');
          }
          
          // 테이블 생성
          db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'instructor', 'student')),
        email VARCHAR(100),
        name VARCHAR(100),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        is_active BOOLEAN DEFAULT 1
      );
      
      CREATE TABLE IF NOT EXISTS training_subjects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name VARCHAR(200) NOT NULL,
        code VARCHAR(50) UNIQUE NOT NULL,
        description TEXT,
        duration_hours INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS attendance_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        training_subject_id INTEGER,
        date DATE NOT NULL,
        status VARCHAR(20) NOT NULL CHECK (status IN ('present', 'absent', 'late')),
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (training_subject_id) REFERENCES training_subjects(id)
      );
      
      CREATE TABLE IF NOT EXISTS content_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title VARCHAR(200) NOT NULL,
        type VARCHAR(50) NOT NULL CHECK (type IN ('video', 'document', 'quiz', 'interactive')),
        content_url TEXT,
        content_data TEXT,
        description TEXT,
        tags TEXT,
        is_published BOOLEAN DEFAULT 0,
        created_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id)
      );
      
      CREATE TABLE IF NOT EXISTS training_tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_code VARCHAR(50) NOT NULL,
        ssn_code VARCHAR(50) NOT NULL,
        task TEXT NOT NULL,
        station VARCHAR(100),
        period VARCHAR(50),
        instructor VARCHAR(200),
        student VARCHAR(200),
        status VARCHAR(20) NOT NULL CHECK (status IN ('ready', 'in-use', 'complete')),
        date VARCHAR(50),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `, (execErr) => {
            if (execErr) {
              reject(execErr);
              return;
            }
            
            // 기본 관리자 계정 생성 (비동기 처리)
            hashAsync('admin123', 10)
              .then((hash) => {
                db.run(`
                  INSERT OR IGNORE INTO users (username, password, role, name, email)
                  VALUES ('admin', ?, 'admin', '시스템 관리자', 'admin@example.com')
                `, [hash], (insertErr) => {
                  if (insertErr) {
                    console.error('관리자 계정 생성 실패:', insertErr);
                  }
                  
                  // 트리거 생성
                  const tables = ['users', 'training_subjects', 'content_items', 'training_tasks'];
                  let triggerCount = 0;
                  
                  if (tables.length === 0) {
                    console.log('[DB] ✓ 데이터베이스 초기화 완료');
                    resolve(db);
                    return;
                  }
                  
                  tables.forEach(table => {
                    db.exec(`
                      DROP TRIGGER IF EXISTS update_${table}_updated_at;
                      CREATE TRIGGER update_${table}_updated_at
                      AFTER UPDATE ON ${table}
                      BEGIN
                        UPDATE ${table} SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
                      END;
                    `, (triggerErr) => {
                      if (triggerErr) {
                        console.error(`트리거 생성 실패 (${table}):`, triggerErr);
                      }
                      triggerCount++;
                      if (triggerCount === tables.length) {
                        console.log('[DB] ✓ 데이터베이스 초기화 완료');
                        resolve(db);
                      }
                    });
                  });
                });
              })
              .catch((err) => {
                console.error('관리자 계정 생성 실패:', err);
                reject(err);
              });
          });
        });
      });
    });
  } catch (error) {
    console.error('[DB] ✗ 데이터베이스 초기화 실패');
    console.error('[DB] 오류 타입:', error.constructor.name);
    console.error('[DB] 오류 메시지:', error.message);
    console.error('[DB] 오류 스택:', error.stack);
    
    // MODULE_VERSION 오류인 경우 사용자에게 안내
    if (error.message && error.message.includes('NODE_MODULE_VERSION')) {
      console.error('\n[DB] ⚠️ sqlite3가 Electron의 Node.js 버전과 호환되지 않습니다.');
      console.error('[DB] 해결 방법:');
      console.error('[DB] 1. Visual Studio Build Tools 설치');
      console.error('[DB] 2. npm run rebuild:electron 실행');
      console.error('[DB] 자세한 내용: docs/INSTALL-BUILD-TOOLS.md\n');
    }
    
    // 앱은 계속 실행되도록 오류를 throw하지 않음
    // 대신 null을 반환하여 데이터베이스가 사용 불가능함을 표시
    return null;
  }
}

let dbInstance = null;

// IPC 핸들러 등록
ipcMain.handle('db:test-connection', async () => {
  try {
    console.log('[IPC] ========================================');
    console.log('[IPC] 데이터베이스 연결 테스트 시작...');
    console.log('[IPC] 현재 dbInstance:', dbInstance ? '존재함' : 'null');
    
    if (!dbInstance) {
      console.log('[IPC] 데이터베이스 인스턴스가 없습니다. 초기화 중...');
      try {
        dbInstance = await initializeDatabase();
        if (!dbInstance) {
          console.error('[IPC] ✗ 데이터베이스 초기화 실패 (null 반환)');
          return { success: false, error: '데이터베이스 초기화 실패. sqlite3를 Electron용으로 재빌드해야 합니다. npm run rebuild:electron 실행하세요.' };
        }
        console.log('[IPC] ✓ 데이터베이스 초기화 완료');
        console.log('[IPC] dbInstance:', dbInstance ? '존재함' : 'null');
      } catch (initError) {
        console.error('[IPC] ✗ 데이터베이스 초기화 중 오류 발생');
        console.error('[IPC] 오류 타입:', initError.constructor.name);
        console.error('[IPC] 오류 메시지:', initError.message);
        console.error('[IPC] 오류 스택:', initError.stack);
        return { success: false, error: `데이터베이스 초기화 실패: ${initError.message}` };
      }
    }
    
    if (!dbInstance) {
      console.error('[IPC] ✗ 데이터베이스 인스턴스 초기화 실패: dbInstance가 null입니다');
      return { success: false, error: '데이터베이스 인스턴스가 null입니다' };
    }
    
    // 간단한 쿼리로 연결 테스트
    try {
      console.log('[IPC] 쿼리 실행 시도: SELECT 1 as test');
      // sqlite3는 비동기이므로 Promise로 래핑
      const result = await new Promise((resolve, reject) => {
        dbInstance.get('SELECT 1 as test', (err, row) => {
          if (err) reject(err);
          else resolve(row);
        });
      });
      console.log('[IPC] ✓ 쿼리 실행 성공:', result);
      console.log('[IPC] ========================================');
      return { success: true };
    } catch (queryError) {
      console.error('[IPC] ✗ 쿼리 실행 실패');
      console.error('[IPC] 오류 타입:', queryError.constructor.name);
      console.error('[IPC] 오류 메시지:', queryError.message);
      console.error('[IPC] 오류 스택:', queryError.stack);
      return { success: false, error: `쿼리 실행 실패: ${queryError.message}` };
    }
  } catch (error) {
    console.error('[IPC] ✗ 예상치 못한 오류 발생');
    console.error('[IPC] 오류 타입:', error.constructor.name);
    console.error('[IPC] 오류 메시지:', error.message);
    console.error('[IPC] 오류 스택:', error.stack);
    console.log('[IPC] ========================================');
    return { success: false, error: error.message || String(error) };
  }
});

ipcMain.handle('db:initialize', async () => {
  try {
    if (!dbInstance) {
      dbInstance = await initializeDatabase();
      if (!dbInstance) {
        return { success: false, error: '데이터베이스 초기화 실패. better-sqlite3를 Electron용으로 재빌드해야 합니다.' };
      }
    }
    return { success: true };
  } catch (error) {
    console.error('데이터베이스 초기화 실패:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:create-triggers', async () => {
  try {
    if (!dbInstance) {
      dbInstance = await initializeDatabase();
    }
    // 트리거는 이미 initializeDatabase에서 생성됨
    return { success: true };
  } catch (error) {
    console.error('트리거 생성 실패:', error);
    throw error;
  }
});

ipcMain.handle('db:run-query', async (event, sql, params) => {
  try {
    if (!dbInstance) {
      dbInstance = await initializeDatabase();
      if (!dbInstance) {
        throw new Error('데이터베이스가 초기화되지 않았습니다. sqlite3를 Electron용으로 재빌드해야 합니다.');
      }
    }
    return new Promise((resolve, reject) => {
      dbInstance.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve({ lastID: this.lastID, changes: this.changes });
      });
    });
  } catch (error) {
    console.error('쿼리 실행 실패:', error);
    throw error;
  }
});

ipcMain.handle('db:get-query', async (event, sql, params) => {
  try {
    if (!dbInstance) {
      dbInstance = await initializeDatabase();
      if (!dbInstance) {
        throw new Error('데이터베이스가 초기화되지 않았습니다. sqlite3를 Electron용으로 재빌드해야 합니다.');
      }
    }
    return new Promise((resolve, reject) => {
      dbInstance.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  } catch (error) {
    console.error('쿼리 실행 실패:', error);
    throw error;
  }
});

ipcMain.handle('db:all-query', async (event, sql, params) => {
  try {
    if (!dbInstance) {
      dbInstance = await initializeDatabase();
      if (!dbInstance) {
        throw new Error('데이터베이스가 초기화되지 않았습니다. sqlite3를 Electron용으로 재빌드해야 합니다.');
      }
    }
    return new Promise((resolve, reject) => {
      dbInstance.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });
  } catch (error) {
    console.error('쿼리 실행 실패:', error);
    throw error;
  }
});

// 로그인 IPC 핸들러
ipcMain.handle('auth:login', async (event, username, password) => {
  try {
    if (!dbInstance) {
      dbInstance = await initializeDatabase();
      if (!dbInstance) {
        return { success: false, message: '데이터베이스가 초기화되지 않았습니다.' };
      }
    }
    
    if (!username || !password) {
      return { success: false, message: '사용자명과 비밀번호를 입력해주세요.' };
    }
    
    // 사용자 조회
    const user = await new Promise((resolve, reject) => {
      dbInstance.get('SELECT * FROM users WHERE username = ? AND is_active = 1', [username], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
    
    if (!user) {
      return { success: false, message: '사용자를 찾을 수 없습니다.' };
    }
    
    // 비밀번호 확인
    const bcrypt = require('bcryptjs');
    const { promisify } = require('util');
    const compareAsync = promisify(bcrypt.compare);
    const validPassword = await compareAsync(password, user.password);
    
    if (!validPassword) {
      return { success: false, message: '비밀번호가 올바르지 않습니다.' };
    }
    
    // 관리자만 로그인 가능하도록 체크
    if (user.role !== 'admin') {
      return { success: false, message: '시스템 관리자만 로그인할 수 있습니다.' };
    }
    
    // 비밀번호 제외한 사용자 정보 반환
    const { password: _, ...userWithoutPassword } = user;
    
    return { success: true, data: userWithoutPassword };
  } catch (error) {
    console.error('로그인 오류:', error);
    return { success: false, message: '로그인 중 오류가 발생했습니다: ' + error.message };
  }
});

// 사용자 추가 IPC 핸들러
ipcMain.handle('users:add', async (event, userData) => {
  try {
    if (!dbInstance) {
      dbInstance = await initializeDatabase();
      if (!dbInstance) {
        return { success: false, message: '데이터베이스가 초기화되지 않았습니다.' };
      }
    }
    
    const { username, password, role, email, name, is_active } = userData;
    
    if (!username || !password) {
      return { success: false, message: '사용자명과 비밀번호를 입력해주세요.' };
    }
    
    // 비밀번호 해시화
    const bcrypt = require('bcryptjs');
    const { promisify } = require('util');
    const hashAsync = promisify(bcrypt.hash);
    const hashedPassword = await hashAsync(password, 10);
    
    // 사용자 추가 (역할은 항상 'admin')
    const result = await new Promise((resolve, reject) => {
      dbInstance.run(
        'INSERT INTO users (username, password, role, email, name, is_active) VALUES (?, ?, ?, ?, ?, ?)',
        [username, hashedPassword, 'admin', email || null, name || null, is_active !== undefined ? is_active : true],
        function(err) {
          if (err) reject(err);
          else resolve({ lastID: this.lastID, changes: this.changes });
        }
      );
    });
    
    // 추가된 사용자 조회
    const newUser = await new Promise((resolve, reject) => {
      dbInstance.get(
        'SELECT id, username, role, email, name, created_at, updated_at, is_active FROM users WHERE id = ?',
        [result.lastID],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });
    
    return { success: true, data: newUser };
  } catch (error) {
    console.error('사용자 추가 오류:', error);
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return { success: false, message: '이미 존재하는 사용자명입니다.' };
    }
    return { success: false, message: '사용자 추가 중 오류가 발생했습니다: ' + error.message };
  }
});

// 사용자 수정 IPC 핸들러
ipcMain.handle('users:update', async (event, id, userData) => {
  try {
    if (!dbInstance) {
      dbInstance = await initializeDatabase();
      if (!dbInstance) {
        return { success: false, message: '데이터베이스가 초기화되지 않았습니다.' };
      }
    }
    
    const { username, password, role, email, name, is_active } = userData;
    const updates = [];
    const params = [];
    
    if (username !== undefined) {
      updates.push('username = ?');
      params.push(username);
    }
    if (password !== undefined && password.trim()) {
      const bcrypt = require('bcryptjs');
      const { promisify } = require('util');
      const hashAsync = promisify(bcrypt.hash);
      const hashedPassword = await hashAsync(password, 10);
      updates.push('password = ?');
      params.push(hashedPassword);
    }
    if (email !== undefined) {
      updates.push('email = ?');
      params.push(email);
    }
    if (name !== undefined) {
      updates.push('name = ?');
      params.push(name);
    }
    if (is_active !== undefined) {
      updates.push('is_active = ?');
      params.push(is_active);
    }
    
    if (updates.length === 0) {
      return { success: false, message: '수정할 데이터가 없습니다.' };
    }
    
    params.push(id);
    
    await new Promise((resolve, reject) => {
      dbInstance.run(
        `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
        params,
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
    
    // 수정된 사용자 조회
    const updatedUser = await new Promise((resolve, reject) => {
      dbInstance.get(
        'SELECT id, username, role, email, name, created_at, updated_at, is_active FROM users WHERE id = ?',
        [id],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });
    
    return { success: true, data: updatedUser };
  } catch (error) {
    console.error('사용자 수정 오류:', error);
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return { success: false, message: '이미 존재하는 사용자명입니다.' };
    }
    return { success: false, message: '사용자 수정 중 오류가 발생했습니다: ' + error.message };
  }
});

// 사용자 삭제 IPC 핸들러
ipcMain.handle('users:delete', async (event, id) => {
  try {
    if (!dbInstance) {
      dbInstance = await initializeDatabase();
      if (!dbInstance) {
        return { success: false, message: '데이터베이스가 초기화되지 않았습니다.' };
      }
    }
    
    await new Promise((resolve, reject) => {
      dbInstance.run('DELETE FROM users WHERE id = ?', [id], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
    
    return { success: true, data: true };
  } catch (error) {
    console.error('사용자 삭제 오류:', error);
    return { success: false, message: '사용자 삭제 중 오류가 발생했습니다: ' + error.message };
  }
});

function createWindow() {
  // Preload script path resolution
  // In development: __dirname is public/ (where electron.js is located)
  // In production: __dirname is the app.asar directory
  const preloadPath = path.join(__dirname, 'preload.js');
  
  // Verify preload script exists
  const fs = require('fs');
  if (!fs.existsSync(preloadPath)) {
    console.error('⚠️ Preload script not found at:', preloadPath);
    console.error('   Current __dirname:', __dirname);
  } else {
    console.log('✓ Preload script found at:', preloadPath);
  }
  
  // 메인 윈도우 생성
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      // Security best practices
      nodeIntegration: false, // Disable node integration for security
      contextIsolation: true, // Enable context isolation
      // 프로덕션 모드에서 file:// 프로토콜 사용을 위해 webSecurity 비활성화
      // 개발 모드에서도 경고를 없애기 위해 false로 설정 (보안상 권장되지 않지만 경고 억제)
      webSecurity: false, // file:// 프로토콜 사용을 위해 비활성화
      allowRunningInsecureContent: false, // Disable insecure content
      // Preload script for secure IPC communication
      preload: preloadPath,
      // 서비스 워커 비활성화 (Electron 앱에서는 필요 없음)
      enableBlinkFeatures: '',
      disableBlinkFeatures: 'ServiceWorker'
    },
    // 아이콘은 electron-builder가 자동으로 처리함
    // icon: path.join(__dirname, 'assets/icon.png'),
    title: 'LMS/LCMS 관리자 시스템'
  });

  // 페이지 로드 이벤트 핸들러
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('페이지 로드 실패:', errorCode, errorDescription, validatedURL);
    console.error('실패한 URL:', validatedURL);
    if (isDev) {
      // 개발 환경에서 로드 실패 시 재시도
      setTimeout(() => {
        console.log('페이지 재시도 중...');
        mainWindow.loadURL('http://localhost:3000');
      }, 2000);
    } else {
      // 프로덕션 모드에서도 오류 정보 표시
      console.error('프로덕션 모드에서 페이지 로드 실패');
      mainWindow.webContents.openDevTools();
    }
  });

  // 페이지 로드 완료 이벤트
  mainWindow.webContents.on('did-finish-load', () => {
    console.log('✓ 페이지 로드 완료');
    if (!isDev) {
      // 프로덕션 모드에서 페이지 제목 확인
      setTimeout(() => {
        mainWindow.webContents.executeJavaScript('document.title')
          .then(title => {
            console.log('✓ 페이지 제목:', title);
            // React 앱이 로드되었는지 확인
            return mainWindow.webContents.executeJavaScript(`
              (function() {
                const root = document.getElementById('root');
                if (!root) return { exists: false, hasContent: false, length: 0 };
                return {
                  exists: true,
                  hasContent: root.innerHTML.trim().length > 0,
                  length: root.innerHTML.length,
                  children: root.children.length
                };
              })()
            `);
          })
          .then(rootInfo => {
            console.log('✓ Root 요소 정보:', rootInfo);
            if (!rootInfo.exists) {
              console.error('❌ root 요소를 찾을 수 없습니다.');
              mainWindow.webContents.openDevTools();
            } else if (!rootInfo.hasContent) {
              console.warn('⚠️ React 앱이 로드되지 않았습니다. root 요소가 비어있습니다.');
              console.warn('⚠️ 콘솔 오류를 확인하세요.');
              mainWindow.webContents.openDevTools();
            } else {
              console.log('✅ React 앱이 로드되었습니다. (길이:', rootInfo.length, ', 자식 요소:', rootInfo.children, ')');
            }
          })
          .catch(err => {
            console.error('페이지 확인 중 오류:', err);
            mainWindow.webContents.openDevTools();
          });
      }, 1000); // React가 렌더링될 시간을 줌
    }
  });

  // DOM 준비 완료 이벤트
  mainWindow.webContents.on('dom-ready', () => {
    console.log('✓ DOM 준비 완료');
  });

  // 콘솔 메시지 출력
  mainWindow.webContents.on('console-message', (event, level, message) => {
    console.log(`[Console ${level}]`, message);
  });
  
  // 리소스 로드 실패 이벤트
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (isMainFrame) {
      console.error('✗ 메인 프레임 로드 실패:', errorCode, errorDescription);
      console.error('✗ URL:', validatedURL);
    } else {
      console.warn('⚠️ 서브 리소스 로드 실패:', errorCode, errorDescription);
      console.warn('⚠️ URL:', validatedURL);
    }
  });

  // 로드 시작
  if (isDev) {
    const startUrl = 'http://localhost:3000';
    console.log('페이지 로드 시작 (개발 모드):', startUrl);
    mainWindow.loadURL(startUrl).catch((error) => {
      console.error('URL 로드 오류:', error);
      setTimeout(() => {
        console.log('재시도 중...');
        mainWindow.loadURL(startUrl);
      }, 3000);
    });
  } else {
    // 프로덕션 모드: 빌드된 파일 로드
    console.log('========================================');
    console.log('[Electron] 프로덕션 모드 시작');
    console.log('[Electron] __dirname:', __dirname);
    console.log('[Electron] process.cwd():', process.cwd());
    
    const appPath = app.getAppPath();
    console.log('[Electron] App path:', appPath);
    
    // electron-builder 패키징 구조:
    // - public/electron.js는 resources/app/public/electron.js로 배치 (asar 밖)
    // - build/**/*는 app.asar/build/로 배치 (asar 안)
    // - app.getAppPath()는 app.asar 경로를 반환
    
    // app.asar 내부의 build/index.html 경로
    const buildIndexPath = path.join(appPath, 'build', 'index.html');
    console.log('[Electron] Build index.html path:', buildIndexPath);
    
    // 파일 존재 여부 확인
    const fs = require('fs');
    const fileExists = fs.existsSync(buildIndexPath);
    console.log('[Electron] 파일 존재 여부:', fileExists);
    
    console.log('✓ 페이지 로드 시작 (프로덕션 모드)');
    
    // 파일이 존재하는 경우에만 로드 시도
    if (fileExists) {
      // 절대 경로로 loadFile 시도 (가장 안정적)
      mainWindow.loadFile(buildIndexPath)
        .then(() => {
          console.log('✓ loadFile 절대 경로로 로드 성공');
          console.log('========================================');
        })
        .catch((error) => {
          console.error('✗ loadFile 절대 경로 오류:', error.message);
          console.error('오류 상세:', error);
          
          // fallback 1: 상대 경로로 시도 (app.asar 기준)
          console.log('Fallback 1: loadFile 상대 경로 시도');
          mainWindow.loadFile('build/index.html')
            .then(() => {
              console.log('✓ loadFile 상대 경로로 로드 성공');
              console.log('========================================');
            })
            .catch((err1) => {
              console.error('✗ loadFile 상대 경로도 실패:', err1.message);
              
              // fallback 2: loadURL로 시도 (file:// 프로토콜)
              console.log('Fallback 2: loadURL로 시도');
              // Windows 경로를 file:// URL로 변환
              let fileUrl = buildIndexPath.replace(/\\/g, '/');
              // Windows 드라이브 경로 처리 (C:/ -> file:///C:/)
              if (fileUrl.match(/^[A-Z]:\//i)) {
                fileUrl = 'file:///' + fileUrl;
              } else if (!fileUrl.startsWith('file://')) {
                fileUrl = 'file://' + fileUrl;
              }
              console.log('[Electron] File URL:', fileUrl);
              
              mainWindow.loadURL(fileUrl)
                .then(() => {
                  console.log('✓ loadURL로 로드 성공');
                  console.log('========================================');
                })
                .catch((err2) => {
                  console.error('✗ loadURL도 실패:', err2.message);
                  handleLoadError(mainWindow, buildIndexPath, error);
                });
            });
        });
    } else {
      // 파일이 없는 경우: 여러 경로 시도
      console.warn('⚠️ 기본 경로에 파일이 없습니다. 대체 경로 시도 중...');
      
      // 대체 경로 1: __dirname 기준
      const altPath1 = path.join(__dirname, '..', 'build', 'index.html');
      console.log('[Electron] 대체 경로 1:', altPath1);
      
      if (fs.existsSync(altPath1)) {
        mainWindow.loadFile(altPath1)
          .then(() => {
            console.log('✓ 대체 경로 1로 로드 성공');
            console.log('========================================');
          })
          .catch((err) => {
            console.error('✗ 대체 경로 1 실패:', err.message);
            handleLoadError(mainWindow, buildIndexPath, new Error('파일을 찾을 수 없습니다'));
          });
      } else {
        // 대체 경로 2: process.cwd() 기준
        const altPath2 = path.join(process.cwd(), 'build', 'index.html');
        console.log('[Electron] 대체 경로 2:', altPath2);
        
        if (fs.existsSync(altPath2)) {
          mainWindow.loadFile(altPath2)
            .then(() => {
              console.log('✓ 대체 경로 2로 로드 성공');
              console.log('========================================');
            })
            .catch((err) => {
              console.error('✗ 대체 경로 2 실패:', err.message);
              handleLoadError(mainWindow, buildIndexPath, new Error('파일을 찾을 수 없습니다'));
            });
        } else {
          handleLoadError(mainWindow, buildIndexPath, new Error('build/index.html 파일을 찾을 수 없습니다'));
        }
      }
    }
  }
  
  // 오류 처리 함수
  function handleLoadError(mainWindow, buildIndexPath, error) {
    console.error('❌ 모든 로드 시도 실패');
    console.error('최종 시도 경로:', buildIndexPath);
    console.error('오류:', error.message);
    
    // 오류 페이지 표시
    mainWindow.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>페이지 로드 오류</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; background: #f5f5f5; }
          .error { background: white; padding: 20px; border-radius: 8px; max-width: 600px; margin: 50px auto; }
          h1 { color: #d32f2f; }
          code { background: #f5f5f5; padding: 2px 6px; border-radius: 3px; }
          pre { background: #f5f5f5; padding: 10px; border-radius: 4px; overflow-x: auto; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="error">
          <h1>페이지 로드 실패</h1>
          <p>경로: <code>${buildIndexPath}</code></p>
          <p>오류: <code>${error.message}</code></p>
          <p>콘솔(DevTools)에서 자세한 로그를 확인하세요.</p>
          <p>F12를 눌러 DevTools를 열 수 있습니다.</p>
        </div>
      </body>
      </html>
    `));
    mainWindow.webContents.openDevTools();
    console.log('========================================');
  }

  // 개발 환경에서 DevTools 열기
  if (isDev) {
    mainWindow.webContents.openDevTools();
  } else {
    // 프로덕션 모드에서도 디버깅을 위해 DevTools 열기 (임시)
    // 나중에 제거하거나 환경 변수로 제어 가능
    mainWindow.webContents.openDevTools();
  }

  // 메뉴바 설정
  const template = [
    {
      label: '파일',
      submenu: [
        {
          label: '새로고침',
          accelerator: 'CmdOrCtrl+R',
          click: () => {
            mainWindow.reload();
          }
        },
        {
          label: '종료',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: '편집',
      submenu: [
        { role: 'undo', label: '실행 취소' },
        { role: 'redo', label: '다시 실행' },
        { type: 'separator' },
        { role: 'cut', label: '잘라내기' },
        { role: 'copy', label: '복사' },
        { role: 'paste', label: '붙여넣기' }
      ]
    },
    {
      label: '보기',
      submenu: [
        { role: 'reload', label: '새로고침' },
        { role: 'forceReload', label: '강제 새로고침' },
        { role: 'toggleDevTools', label: '개발자 도구' },
        { type: 'separator' },
        { role: 'resetZoom', label: '실제 크기' },
        { role: 'zoomIn', label: '확대' },
        { role: 'zoomOut', label: '축소' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '전체 화면' }
      ]
    },
    {
      label: '도움말',
      submenu: [
        {
          label: '정보',
          click: () => {
            // 정보 다이얼로그 표시
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

app.whenReady().then(() => {
  // CSP 설정 (개발 및 프로덕션 모드 모두)
  try {
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      let csp;
      // React가 작동하기 위해 unsafe-eval이 필요하므로 모든 모드에서 허용
      // 경고를 억제하기 위해 프로덕션 모드와 동일한 CSP 사용
      if (isDev) {
        // 개발 모드: React DevTools와 개발 서버를 위해 추가 허용
        csp = "default-src 'self' http://localhost:* https: file:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; style-src 'self' 'unsafe-inline' http://localhost:* https://cdn.jsdelivr.net; img-src 'self' data: https: file:; font-src 'self' data: https://cdn.jsdelivr.net file:; connect-src 'self' http://localhost:* ws://localhost:* ws://127.0.0.1:* https:;";
      } else {
        // 프로덕션 모드: React가 작동하기 위해 unsafe-eval 필요
        // Electron 앱에서는 IPC를 사용하므로 HTTP API는 필요 없지만, 
        // 개발/테스트 목적으로 localhost 연결 허용 (선택사항)
        // 보안을 위해 필요 없으면 'self' https:만 사용 가능
        csp = "default-src 'self' file: https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; img-src 'self' data: https: file:; font-src 'self' data: https://cdn.jsdelivr.net file:; connect-src 'self' file: https:;";
      }
      
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [csp]
        }
      });
    });
    console.log('CSP 헤더 설정 완료');
  } catch (error) {
    console.warn('CSP 헤더 설정 실패 (무시 가능):', error.message);
  }
  
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
