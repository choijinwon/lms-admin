/**
 * Express API 서버
 * 웹 브라우저와 Electron 모두에서 데이터베이스에 접근할 수 있도록 API 제공
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const { promisify } = require('util');

const app = express();
const PORT = process.env.API_PORT || 3001;

// sqlite3 모듈 로드
let sqlite3;
try {
  sqlite3 = require('sqlite3');
} catch (error) {
  console.error('✗ sqlite3 모듈을 로드할 수 없습니다:', error.message);
  
  // MODULE_VERSION 오류인 경우 안내
  if (error.message && error.message.includes('NODE_MODULE_VERSION')) {
    console.error('\n⚠️ sqlite3가 현재 Node.js 버전과 호환되지 않습니다.');
    console.error('해결 방법:');
    console.error('  1. npm rebuild sqlite3 --build-from-source=false');
    console.error('  2. 또는 Visual Studio Build Tools 설치 후 npm rebuild sqlite3');
    console.error('\n서버는 계속 실행되지만 데이터베이스 기능은 사용할 수 없습니다.');
    sqlite3 = null;
  } else {
    console.error('  npm install sqlite3를 실행하세요.');
    process.exit(1);
  }
}

// 데이터베이스 인스턴스
let db = null;
const dbPath = path.join(process.cwd(), 'database', 'lms_lcms_admin.db');

// CORS 설정 (개발 환경에서 모든 origin 허용)
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}));

// JSON 파싱 미들웨어
app.use(express.json());

// 데이터베이스 연결 상태
let dbConnected = false;

// 데이터베이스 연결 (Promise 래퍼)
function connectDatabase() {
  return new Promise((resolve, reject) => {
    if (db) {
      resolve(db);
      return;
    }

    if (!sqlite3) {
      reject(new Error('sqlite3 모듈을 로드할 수 없습니다. MODULE_VERSION 오류일 수 있습니다.'));
      return;
    }

    try {
      // database 디렉토리가 없으면 생성
      const dbDir = path.dirname(dbPath);
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }

      db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          console.error('✗ 데이터베이스 연결 오류:', err.message);
          
          // MODULE_VERSION 오류인 경우 더 자세한 안내
          if (err.message && (err.message.includes('NODE_MODULE_VERSION') || err.message.includes('was compiled against'))) {
            console.error('\n⚠️ sqlite3를 현재 Node.js 버전에 맞게 재빌드해야 합니다.');
            console.error('현재 Node.js 버전:', process.version);
            console.error('다음 명령을 실행하세요:');
            console.error('  npm rebuild sqlite3 --build-from-source=false');
            console.error('\n서버는 계속 실행되지만 데이터베이스 기능은 사용할 수 없습니다.');
            reject(err);
            return;
          }
          
          reject(err);
          return;
        }
        
        // WAL 모드 활성화
        db.run('PRAGMA journal_mode = WAL', (err) => {
          if (err) {
            console.warn('⚠ WAL 모드 설정 실패 (계속 진행):', err.message);
          }
          console.log('✓ SQLite 데이터베이스에 연결되었습니다:', dbPath);
          resolve(db);
        });
      });
    } catch (error) {
      reject(error);
    }
  });
}

// 데이터베이스 초기화
async function initializeDatabase() {
  const database = await connectDatabase();
  
  if (!database) {
    throw new Error('데이터베이스 연결에 실패했습니다. sqlite3를 재빌드하세요.');
  }
  
  try {
    // 테이블 생성 (비동기)
    await new Promise((resolve, reject) => {
      database.exec(`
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
    `, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // 기본 관리자 계정 생성
    try {
      const hashAsync = promisify(bcrypt.hash);
      const hashedPassword = await hashAsync('admin123', 10);
      await new Promise((resolve, reject) => {
        database.run(`
          INSERT OR IGNORE INTO users (username, password, role, name, email)
          VALUES ('admin', ?, 'admin', '시스템 관리자', 'admin@example.com')
        `, [hashedPassword], (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    } catch (err) {
      console.error('관리자 계정 생성 실패:', err);
    }

    // 트리거 생성
    const tables = ['users', 'training_subjects', 'content_items', 'training_tasks'];
    for (const table of tables) {
      await new Promise((resolve, reject) => {
        database.exec(`
          DROP TRIGGER IF EXISTS update_${table}_updated_at;
          CREATE TRIGGER update_${table}_updated_at
          AFTER UPDATE ON ${table}
          BEGIN
            UPDATE ${table} SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
          END;
        `, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    }

    console.log('✓ 데이터베이스 초기화 완료');
  } catch (error) {
    console.error('✗ 데이터베이스 초기화 실패:', error.message);
    throw error;
  }
}

// 트리거 생성
async function createUpdateTriggers() {
  const database = await connectDatabase();
  
  if (!database) {
    throw new Error('데이터베이스 연결에 실패했습니다. sqlite3를 재빌드하세요.');
  }
  
  const tables = ['users', 'training_subjects', 'content_items'];
  
  for (const table of tables) {
    await new Promise((resolve, reject) => {
      database.exec(`
        DROP TRIGGER IF EXISTS update_${table}_updated_at;
        CREATE TRIGGER update_${table}_updated_at
        AFTER UPDATE ON ${table}
        BEGIN
          UPDATE ${table} SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
        END;
      `, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
}

// 쿼리 실행 함수들 (Promise 래퍼)
async function runQuery(sql, params = []) {
  const database = await connectDatabase();
  if (!database) {
    throw new Error('데이터베이스 연결에 실패했습니다. sqlite3를 재빌드하세요.');
  }
  return new Promise((resolve, reject) => {
    database.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

async function getQuery(sql, params = []) {
  const database = await connectDatabase();
  if (!database) {
    throw new Error('데이터베이스 연결에 실패했습니다. sqlite3를 재빌드하세요.');
  }
  return new Promise((resolve, reject) => {
    database.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

async function allQuery(sql, params = []) {
  const database = await connectDatabase();
  if (!database) {
    throw new Error('데이터베이스 연결에 실패했습니다. sqlite3를 재빌드하세요.');
  }
  return new Promise((resolve, reject) => {
    database.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

// 데이터베이스 초기화 (전체)
async function initDB() {
  try {
    const database = connectDatabase();
    if (!database) {
      dbConnected = false;
      console.error('✗ 데이터베이스 연결 실패: better-sqlite3 모듈을 로드할 수 없습니다.');
      return;
    }
    
    await initializeDatabase();
    createUpdateTriggers();
    dbConnected = true;
    console.log('✓ 데이터베이스 초기화 완료');
  } catch (error) {
    console.error('✗ 데이터베이스 초기화 실패:', error.message);
    dbConnected = false;
  }
}

// API 라우트

// 헬스 체크
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    database: dbConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

// 데이터베이스 연결 테스트
app.get('/api/db/test', async (req, res) => {
  try {
    if (!dbConnected) {
      await initDB();
    }
    
    if (!db || !dbConnected) {
      return res.status(503).json({ 
        success: false, 
        error: '데이터베이스가 연결되지 않았습니다. sqlite3를 재빌드하세요: npm rebuild sqlite3 --build-from-source=false' 
      });
    }
    
    const result = await getQuery('SELECT 1 as test');
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('데이터베이스 연결 테스트 실패:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 데이터베이스 초기화
app.post('/api/db/initialize', async (req, res) => {
  try {
    await initDB();
    res.json({ success: true, message: '데이터베이스 초기화 완료' });
  } catch (error) {
    console.error('데이터베이스 초기화 실패:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 쿼리 실행 (INSERT, UPDATE, DELETE)
app.post('/api/db/run', async (req, res) => {
  try {
    const { sql, params = [] } = req.body;
    
    if (!sql) {
      return res.status(400).json({ 
        success: false, 
        error: 'SQL 쿼리가 필요합니다' 
      });
    }
    
    if (!dbConnected) {
      await initDB();
    }
    
    const result = await runQuery(sql, params);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('쿼리 실행 실패:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 단일 행 조회
app.post('/api/db/get', async (req, res) => {
  try {
    const { sql, params = [] } = req.body;
    
    if (!sql) {
      return res.status(400).json({ 
        success: false, 
        error: 'SQL 쿼리가 필요합니다' 
      });
    }
    
    if (!dbConnected) {
      await initDB();
    }
    
    const result = await getQuery(sql, params);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('쿼리 실행 실패:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 다중 행 조회
app.post('/api/db/all', async (req, res) => {
  try {
    const { sql, params = [] } = req.body;
    
    if (!sql) {
      return res.status(400).json({ 
        success: false, 
        error: 'SQL 쿼리가 필요합니다' 
      });
    }
    
    if (!dbConnected) {
      await initDB();
    }
    
    const result = await allQuery(sql, params);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('쿼리 실행 실패:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 로그인 API
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ 
        success: false, 
        message: '사용자명과 비밀번호를 입력해주세요.' 
      });
    }
    
    // 데이터베이스 연결 확인 및 초기화
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다. sqlite3를 재빌드하세요: npm rebuild sqlite3 --build-from-source=false' 
        });
      }
    }
    
    // 사용자 조회
    let user;
    try {
      user = await getQuery('SELECT * FROM users WHERE username = ? AND is_active = 1', [username]);
    } catch (dbError) {
      console.error('데이터베이스 쿼리 오류:', dbError);
      return res.status(503).json({ 
        success: false, 
        message: '데이터베이스 연결 오류: ' + dbError.message 
      });
    }
    
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: '사용자를 찾을 수 없습니다.' 
      });
    }
    
    // 비밀번호 확인
    const compareAsync = promisify(bcrypt.compare);
    const validPassword = await compareAsync(password, user.password);
    
    if (!validPassword) {
      return res.status(401).json({ 
        success: false, 
        message: '비밀번호가 올바르지 않습니다.' 
      });
    }
    
    // 관리자만 로그인 가능하도록 체크
    if (user.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: '시스템 관리자만 로그인할 수 있습니다.' 
      });
    }
    
    // 비밀번호 제외한 사용자 정보 반환
    const { password: _, ...userWithoutPassword } = user;
    
    res.json({ 
      success: true, 
      data: userWithoutPassword 
    });
  } catch (error) {
    console.error('로그인 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '로그인 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 사용자 목록 조회 API
app.get('/api/users', async (req, res) => {
  try {
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다.' 
        });
      }
    }
    
    const users = await allQuery(
      'SELECT id, username, role, email, name, created_at, updated_at, is_active FROM users ORDER BY created_at DESC'
    );
    
    res.json({ success: true, data: users });
  } catch (error) {
    console.error('사용자 목록 조회 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '사용자 목록 조회 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 사용자 추가 API
app.post('/api/users', async (req, res) => {
  try {
    const { username, password, role, email, name, is_active } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ 
        success: false, 
        message: '사용자명과 비밀번호를 입력해주세요.' 
      });
    }
    
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다.' 
        });
      }
    }
    
    // 역할 검증: 관리자만 등록 가능
    if (role && role !== 'admin') {
      return res.status(400).json({ 
        success: false, 
        message: '관리자 역할만 등록할 수 있습니다.' 
      });
    }
    
    // 비밀번호 해시화
    const hashAsync = promisify(bcrypt.hash);
    const hashedPassword = await hashAsync(password, 10);
    
    // 사용자 추가 (역할은 항상 'admin')
    const result = await runQuery(
      'INSERT INTO users (username, password, role, email, name, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [username, hashedPassword, 'admin', email || null, name || null, is_active !== undefined ? is_active : true]
    );
    
    // 추가된 사용자 조회
    const newUser = await getQuery(
      'SELECT id, username, role, email, name, created_at, updated_at, is_active FROM users WHERE id = ?',
      [result.lastID]
    );
    
    res.json({ success: true, data: newUser });
  } catch (error) {
    console.error('사용자 추가 오류:', error);
    
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ 
        success: false, 
        message: '이미 존재하는 사용자명입니다.' 
      });
    }
    
    res.status(500).json({ 
      success: false, 
      message: '사용자 추가 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 사용자 수정 API
app.put('/api/users/:id', async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { username, password, role, email, name, is_active } = req.body;
    
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다.' 
        });
      }
    }
    
    // 업데이트할 필드 구성
    const updates = [];
    const params = [];
    
    if (username !== undefined) {
      updates.push('username = ?');
      params.push(username);
    }
    if (password !== undefined && password.trim()) {
      const hashAsync = promisify(bcrypt.hash);
      const hashedPassword = await hashAsync(password, 10);
      updates.push('password = ?');
      params.push(hashedPassword);
    }
    if (role !== undefined) {
      // 역할 변경 시 관리자만 허용
      if (role !== 'admin') {
        return res.status(400).json({ 
          success: false, 
          message: '관리자 역할만 설정할 수 있습니다.' 
        });
      }
      updates.push('role = ?');
      params.push(role);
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
      return res.status(400).json({ 
        success: false, 
        message: '수정할 데이터가 없습니다.' 
      });
    }
    
    params.push(userId);
    
    // 사용자 업데이트
    await runQuery(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      params
    );
    
    // 업데이트된 사용자 조회
    const updatedUser = await getQuery(
      'SELECT id, username, role, email, name, created_at, updated_at, is_active FROM users WHERE id = ?',
      [userId]
    );
    
    if (!updatedUser) {
      return res.status(404).json({ 
        success: false, 
        message: '사용자를 찾을 수 없습니다.' 
      });
    }
    
    res.json({ success: true, data: updatedUser });
  } catch (error) {
    console.error('사용자 수정 오류:', error);
    
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ 
        success: false, 
        message: '이미 존재하는 사용자명입니다.' 
      });
    }
    
    res.status(500).json({ 
      success: false, 
      message: '사용자 수정 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 사용자 삭제 API
app.delete('/api/users/:id', async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다.' 
        });
      }
    }
    
    const result = await runQuery('DELETE FROM users WHERE id = ?', [userId]);
    
    if (result.changes === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '사용자를 찾을 수 없습니다.' 
      });
    }
    
    res.json({ success: true, data: true });
  } catch (error) {
    console.error('사용자 삭제 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '사용자 삭제 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 사용자 권한 변경 API
app.patch('/api/users/:id/role', async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { role } = req.body;
    
    // 역할 검증: 관리자만 허용
    if (!role || role !== 'admin') {
      return res.status(400).json({ 
        success: false, 
        message: '관리자 역할만 설정할 수 있습니다.' 
      });
    }
    
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다.' 
        });
      }
    }
    
    await runQuery('UPDATE users SET role = ? WHERE id = ?', [role, userId]);
    
    const updatedUser = await getQuery(
      'SELECT id, username, role, email, name, created_at, updated_at, is_active FROM users WHERE id = ?',
      [userId]
    );
    
    if (!updatedUser) {
      return res.status(404).json({ 
        success: false, 
        message: '사용자를 찾을 수 없습니다.' 
      });
    }
    
    res.json({ success: true, data: updatedUser });
  } catch (error) {
    console.error('사용자 권한 변경 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '사용자 권한 변경 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 훈련항목 목록 조회 API
app.get('/api/training-subjects', async (req, res) => {
  try {
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다.' 
        });
      }
    }
    
    const { name, code, is_active } = req.query;
    let query = 'SELECT * FROM training_subjects WHERE 1=1';
    const params = [];
    
    if (name) {
      query += ' AND name LIKE ?';
      params.push(`%${name}%`);
    }
    if (code) {
      query += ' AND code LIKE ?';
      params.push(`%${code}%`);
    }
    if (is_active !== undefined) {
      query += ' AND is_active = ?';
      params.push(is_active === 'true' ? 1 : 0);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const subjects = await allQuery(query, params);
    res.json({ success: true, data: subjects });
  } catch (error) {
    console.error('훈련항목 목록 조회 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '훈련항목 목록 조회 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 훈련항목 상세 조회 API
app.get('/api/training-subjects/:id', async (req, res) => {
  try {
    const subjectId = parseInt(req.params.id);
    
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다.' 
        });
      }
    }
    
    // 기본 정보 조회
    const subject = await getQuery('SELECT * FROM training_subjects WHERE id = ?', [subjectId]);
    
    if (!subject) {
      return res.status(404).json({ 
        success: false, 
        message: '훈련항목을 찾을 수 없습니다.' 
      });
    }
    
    // 통계 정보 조회
    const stats = await getQuery(`
      SELECT 
        COUNT(DISTINCT ar.user_id) as enrolled_students,
        COUNT(ar.id) as total_records,
        COUNT(CASE WHEN ar.status = 'present' THEN 1 END) as present_count,
        ROUND(
          (COUNT(CASE WHEN ar.status = 'present' THEN 1 END) * 100.0 / NULLIF(COUNT(ar.id), 0)), 2
        ) as attendance_rate
      FROM attendance_records ar
      WHERE ar.training_subject_id = ?
    `, [subjectId]);
    
    res.json({ 
      success: true, 
      data: {
        ...subject,
        enrolled_students: stats?.enrolled_students || 0,
        total_records: stats?.total_records || 0,
        present_count: stats?.present_count || 0,
        attendance_rate: stats?.attendance_rate || 0
      }
    });
  } catch (error) {
    console.error('훈련항목 상세 조회 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '훈련항목 상세 조회 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 훈련항목 추가 API
app.post('/api/training-subjects', async (req, res) => {
  try {
    const { name, code, description, duration_hours, is_active } = req.body;
    
    if (!name || !code) {
      return res.status(400).json({ 
        success: false, 
        message: '과목명과 과목코드를 입력해주세요.' 
      });
    }
    
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다.' 
        });
      }
    }
    
    // 훈련항목 추가
    const result = await runQuery(
      'INSERT INTO training_subjects (name, code, description, duration_hours, is_active) VALUES (?, ?, ?, ?, ?)',
      [name, code, description || null, duration_hours || 0, is_active !== undefined ? is_active : true]
    );
    
    // 추가된 훈련항목 조회
    const newSubject = await getQuery(
      'SELECT * FROM training_subjects WHERE id = ?',
      [result.lastID]
    );
    
    res.json({ success: true, data: newSubject });
  } catch (error) {
    console.error('훈련항목 추가 오류:', error);
    
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ 
        success: false, 
        message: '이미 존재하는 과목 코드입니다.' 
      });
    }
    
    res.status(500).json({ 
      success: false, 
      message: '훈련항목 추가 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 훈련항목 수정 API
app.put('/api/training-subjects/:id', async (req, res) => {
  try {
    const subjectId = parseInt(req.params.id);
    const { name, description, duration_hours, is_active } = req.body;
    
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다.' 
        });
      }
    }
    
    // 업데이트할 필드 구성
    const updates = [];
    const params = [];
    
    if (name !== undefined) {
      updates.push('name = ?');
      params.push(name);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      params.push(description);
    }
    if (duration_hours !== undefined) {
      updates.push('duration_hours = ?');
      params.push(duration_hours);
    }
    if (is_active !== undefined) {
      updates.push('is_active = ?');
      params.push(is_active);
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: '수정할 데이터가 없습니다.' 
      });
    }
    
    params.push(subjectId);
    
    // 훈련항목 업데이트
    await runQuery(
      `UPDATE training_subjects SET ${updates.join(', ')} WHERE id = ?`,
      params
    );
    
    // 업데이트된 훈련항목 조회
    const updatedSubject = await getQuery(
      'SELECT * FROM training_subjects WHERE id = ?',
      [subjectId]
    );
    
    if (!updatedSubject) {
      return res.status(404).json({ 
        success: false, 
        message: '훈련항목을 찾을 수 없습니다.' 
      });
    }
    
    res.json({ success: true, data: updatedSubject });
  } catch (error) {
    console.error('훈련항목 수정 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '훈련항목 수정 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 훈련항목 삭제 API
app.delete('/api/training-subjects/:id', async (req, res) => {
  try {
    const subjectId = parseInt(req.params.id);
    
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다.' 
        });
      }
    }
    
    // 관련된 출결 기록이 있는지 확인 (선택사항 - 주석 처리하여 삭제 가능하도록 함)
    // const attendanceCheck = await getQuery(
    //   'SELECT COUNT(*) as count FROM attendance_records WHERE training_subject_id = ?',
    //   [subjectId]
    // );
    
    // if (attendanceCheck && attendanceCheck.count > 0) {
    //   return res.status(400).json({ 
    //     success: false, 
    //     message: '출결 기록이 있는 훈련항목은 삭제할 수 없습니다.' 
    //   });
    // }
    
    const result = await runQuery('DELETE FROM training_subjects WHERE id = ?', [subjectId]);
    
    if (result.changes === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '훈련항목을 찾을 수 없습니다.' 
      });
    }
    
    res.json({ success: true, data: true, message: '훈련항목이 삭제되었습니다.' });
  } catch (error) {
    console.error('훈련항목 삭제 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '훈련항목 삭제 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 서버 시작
app.listen(PORT, async () => {
  console.log(`\n🚀 API 서버가 포트 ${PORT}에서 실행 중입니다`);
  console.log(`📡 API 엔드포인트: http://localhost:${PORT}/api`);
  console.log('');
  
  // 데이터베이스 초기화 시도
  await initDB();
  
  console.log(`\n✅ 서버 준비 완료`);
  console.log(`   웹 브라우저: http://localhost:3000`);
  console.log(`   API 서버: http://localhost:${PORT}`);
  console.log('');
});

// 훈련 작업 목록 조회 API
app.get('/api/training-tasks', async (req, res) => {
  try {
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다.' 
        });
      }
    }
    
    const tasks = await allQuery(
      'SELECT * FROM training_tasks ORDER BY created_at DESC'
    );
    
    res.json({ success: true, data: tasks });
  } catch (error) {
    console.error('훈련 작업 목록 조회 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '훈련 작업 목록 조회 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 훈련 작업 상세 조회 API
app.get('/api/training-tasks/:id', async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다.' 
        });
      }
    }
    
    const task = await getQuery(
      'SELECT * FROM training_tasks WHERE id = ?',
      [taskId]
    );
    
    if (!task) {
      return res.status(404).json({ 
        success: false, 
        message: '훈련 작업을 찾을 수 없습니다.' 
      });
    }
    
    res.json({ success: true, data: task });
  } catch (error) {
    console.error('훈련 작업 조회 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '훈련 작업 조회 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 훈련 작업 추가 API
app.post('/api/training-tasks', async (req, res) => {
  try {
    const { task_code, ssn_code, task, station, period, instructor, student, status, date } = req.body;
    
    if (!task_code || !ssn_code || !task) {
      return res.status(400).json({ 
        success: false, 
        message: '작업 코드, SSN 코드, 작업명을 입력해주세요.' 
      });
    }
    
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다.' 
        });
      }
    }
    
    const result = await runQuery(
      'INSERT INTO training_tasks (task_code, ssn_code, task, station, period, instructor, student, status, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [task_code, ssn_code, task, station || null, period || null, instructor || null, student || null, status || 'ready', date || null]
    );
    
    const newTask = await getQuery(
      'SELECT * FROM training_tasks WHERE id = ?',
      [result.lastID]
    );
    
    res.json({ success: true, data: newTask });
  } catch (error) {
    console.error('훈련 작업 추가 오류:', error);
    
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ 
        success: false, 
        message: '이미 존재하는 작업 코드입니다.' 
      });
    }
    
    res.status(500).json({ 
      success: false, 
      message: '훈련 작업 추가 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 훈련 작업 수정 API
app.put('/api/training-tasks/:id', async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    const { task_code, ssn_code, task, station, period, instructor, student, status, date } = req.body;
    
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다.' 
        });
      }
    }
    
    const updates = [];
    const params = [];
    
    if (task_code !== undefined) {
      updates.push('task_code = ?');
      params.push(task_code);
    }
    if (ssn_code !== undefined) {
      updates.push('ssn_code = ?');
      params.push(ssn_code);
    }
    if (task !== undefined) {
      updates.push('task = ?');
      params.push(task);
    }
    if (station !== undefined) {
      updates.push('station = ?');
      params.push(station);
    }
    if (period !== undefined) {
      updates.push('period = ?');
      params.push(period);
    }
    if (instructor !== undefined) {
      updates.push('instructor = ?');
      params.push(instructor);
    }
    if (student !== undefined) {
      updates.push('student = ?');
      params.push(student);
    }
    if (status !== undefined) {
      updates.push('status = ?');
      params.push(status);
    }
    if (date !== undefined) {
      updates.push('date = ?');
      params.push(date);
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: '수정할 데이터가 없습니다.' 
      });
    }
    
    params.push(taskId);
    
    await runQuery(
      `UPDATE training_tasks SET ${updates.join(', ')} WHERE id = ?`,
      params
    );
    
    const updatedTask = await getQuery(
      'SELECT * FROM training_tasks WHERE id = ?',
      [taskId]
    );
    
    if (!updatedTask) {
      return res.status(404).json({ 
        success: false, 
        message: '훈련 작업을 찾을 수 없습니다.' 
      });
    }
    
    res.json({ success: true, data: updatedTask });
  } catch (error) {
    console.error('훈련 작업 수정 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '훈련 작업 수정 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 훈련 작업 삭제 API
app.delete('/api/training-tasks/:id', async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    
    if (!dbConnected || !db) {
      await initDB();
      if (!dbConnected || !db) {
        return res.status(503).json({ 
          success: false, 
          message: '데이터베이스가 연결되지 않았습니다.' 
        });
      }
    }
    
    const task = await getQuery(
      'SELECT * FROM training_tasks WHERE id = ?',
      [taskId]
    );
    
    if (!task) {
      return res.status(404).json({ 
        success: false, 
        message: '훈련 작업을 찾을 수 없습니다.' 
      });
    }
    
    await runQuery(
      'DELETE FROM training_tasks WHERE id = ?',
      [taskId]
    );
    
    res.json({ success: true, message: '훈련 작업이 삭제되었습니다.' });
  } catch (error) {
    console.error('훈련 작업 삭제 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '훈련 작업 삭제 중 오류가 발생했습니다: ' + error.message 
    });
  }
});

// 404 핸들러 (모든 API 라우트 이후에 배치)
app.use('/api', (req, res) => {
  console.error(`404 - API 라우트를 찾을 수 없습니다: ${req.method} ${req.originalUrl}`);
  res.status(404).json({ 
    success: false, 
    message: `API 엔드포인트를 찾을 수 없습니다: ${req.method} ${req.originalUrl}`,
    availableEndpoints: [
      'GET /api/health',
      'GET /api/users',
      'POST /api/users',
      'PUT /api/users/:id',
      'DELETE /api/users/:id',
      'GET /api/training-subjects',
      'POST /api/training-subjects',
      'PUT /api/training-subjects/:id',
      'DELETE /api/training-subjects/:id',
      'GET /api/training-tasks',
      'GET /api/training-tasks/:id',
      'POST /api/training-tasks',
      'PUT /api/training-tasks/:id',
      'DELETE /api/training-tasks/:id'
    ]
  });
});

// 에러 핸들러
app.use((err, req, res, next) => {
  console.error('서버 오류:', err);
  res.status(500).json({ 
    success: false, 
    error: err.message 
  });
});

module.exports = app;

