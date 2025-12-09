/// <reference types="node" />

import DatabaseConstructor from 'better-sqlite3';
import type BetterSqlite3 from 'better-sqlite3';

// Node.js 모듈을 동적으로 가져오기 (Electron 환경에서 필요)
// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
const path = require('path') as any;
// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
const fs = require('fs') as any;
// eslint-disable-next-line @typescript-eslint/no-var-requires
declare const require: any;
declare const process: any;

type Database = BetterSqlite3.Database;

// Get database path - works in both development and production
// In Electron, this will be resolved at runtime
const getDbPath = (): string => {
  try {
    // Try to use Electron's app.getPath if available
    // eslint-disable-next-line @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports
    const electron = (() => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        return require('electron');
      } catch {
        return null;
      }
    })();
    
    if (electron && electron.app) {
      const app = electron.app;
      if (!app.isPackaged) {
        // Development: use project root
        return path.join(process.cwd(), 'database', 'lms_lcms_admin.db');
      } else {
        // Production: use app userData
        return path.join(app.getPath('userData'), 'lms_lcms_admin.db');
      }
    }
  } catch {
    // Electron not available, use current working directory
  }
  // Fallback for Node.js context
  return path.join(process.cwd(), 'database', 'lms_lcms_admin.db');
};

const dbPath = getDbPath();

let db: Database | null = null;

// 데이터베이스 연결
export const connectDatabase = async (): Promise<Database> => {
  if (db) {
    return db;
  }

  try {
    // database 디렉토리가 없으면 생성 (프로젝트 루트에)
    const databaseDir = path.dirname(dbPath);
    if (!fs.existsSync(databaseDir)) {
      fs.mkdirSync(databaseDir, { recursive: true });
    }

    db = new DatabaseConstructor(dbPath);
    
    // WAL 모드 활성화 (성능 향상)
    db.pragma('journal_mode = WAL');

    console.log('SQLite 데이터베이스에 연결되었습니다:', dbPath);
    return db;
  } catch (error) {
    console.error('데이터베이스 연결 오류:', error);
    throw error;
  }
};

// 연결 테스트
export const testConnection = async (): Promise<boolean> => {
  try {
    const database = await connectDatabase();
    database.prepare('SELECT 1').get();
    console.log('데이터베이스 연결 성공');
    return true;
  } catch (error) {
    console.error('데이터베이스 연결 실패:', error);
    return false;
  }
};

// 데이터베이스 초기화 (테이블 생성)
export const initializeDatabase = async (): Promise<void> => {
  const database = await connectDatabase();
  
  try {
    // 사용자 테이블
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
    `);

    // 훈련학목 테이블
    database.exec(`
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
    `);

    // 출결 기록 테이블
    database.exec(`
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
    `);

    // 콘텐츠 테이블 (LCMS)
    database.exec(`
      CREATE TABLE IF NOT EXISTS content_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title VARCHAR(200) NOT NULL,
        type VARCHAR(50) NOT NULL CHECK (type IN ('video', 'document', 'quiz', 'interactive')),
        content_url TEXT,
        content_data TEXT, -- JSON 형태로 저장
        description TEXT,
        tags TEXT, -- 콤마로 구분된 태그
        is_published BOOLEAN DEFAULT 0,
        created_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id)
      );
    `);

    // 기본 관리자 계정 생성 (비밀번호는 'admin123')
    // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
    const bcrypt = require('bcryptjs');
    const hashedPassword = await new Promise<string>((resolve, reject) => {
      bcrypt.hash('admin123', 10, (err: Error | null, hash: string) => {
        if (err) reject(err);
        else resolve(hash);
      });
    });
    
    database.prepare(`
      INSERT OR IGNORE INTO users (username, password, role, name, email)
      VALUES ('admin', ?, 'admin', '시스템 관리자', 'admin@example.com')
    `).run(hashedPassword);

    // 업데이트 트리거 생성
    await createUpdateTriggers();

    console.log('데이터베이스 초기화 완료');
  } catch (error) {
    console.error('데이터베이스 초기화 실패:', error);
    throw error;
  }
};

// 업데이트 시간 자동 갱신 트리거
export const createUpdateTriggers = async (): Promise<void> => {
  const database = await connectDatabase();
  
  try {
    const tables = ['users', 'training_subjects', 'content_items'];
    
    for (const table of tables) {
      database.exec(`
        DROP TRIGGER IF EXISTS update_${table}_updated_at;
        CREATE TRIGGER update_${table}_updated_at
        AFTER UPDATE ON ${table}
        BEGIN
          UPDATE ${table} SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
        END;
      `);
    }

    console.log('데이터베이스 트리거 생성 완료');
  } catch (error) {
    console.error('트리거 생성 실패:', error);
    throw error;
  }
};

// 데이터베이스 연결 반환 (서비스에서 사용)
export const getDatabase = async (): Promise<Database> => {
  return await connectDatabase();
};

// 정리 함수
export const closeDatabase = (): void => {
  if (db) {
    db.close();
    db = null;
    console.log('데이터베이스 연결 종료');
  }
};

// SQLite 특화 유틸리티 함수들
export const runQuery = async (sql: string, params: any[] = []): Promise<any> => {
  const database = await connectDatabase();
  return database.prepare(sql).run(...params);
};

export const getQuery = async (sql: string, params: any[] = []): Promise<any> => {
  const database = await connectDatabase();
  return database.prepare(sql).get(...params);
};

export const allQuery = async (sql: string, params: any[] = []): Promise<any[]> => {
  const database = await connectDatabase();
  return database.prepare(sql).all(...params);
};
