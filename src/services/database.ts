/**
 * 통합 데이터베이스 서비스
 * Electron과 웹 브라우저 모두에서 사용 가능
 * 내부적으로 ipcDatabase를 사용 (자동으로 환경 감지)
 */

// ipcDatabase를 re-export (환경에 따라 IPC 또는 HTTP API 사용)
export * from './ipcDatabase';

// Electron IPC가 사용 가능한지 확인하는 함수
const checkElectronAvailable = (): boolean => {
  if (typeof window === 'undefined') {
    return false;
  }
  
  try {
    // window.require가 있는지 확인 (nodeIntegration: true일 때)
    const win = window as any;
    if (win.require) {
      const electron = win.require('electron');
      return electron && electron.ipcRenderer;
    }
    return false;
  } catch {
    return false;
  }
};

// Electron이 준비될 때까지 기다리는 함수
const waitForElectron = async (maxWait = 5000): Promise<boolean> => {
  const startTime = Date.now();
  
  while (Date.now() - startTime < maxWait) {
    if (checkElectronAvailable()) {
      return true;
    }
    // 100ms마다 체크
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  return false;
};

// IPC 통신 헬퍼
const ipcInvoke = async (channel: string, ...args: any[]): Promise<any> => {
  // Electron이 준비될 때까지 기다림
  const isAvailable = await waitForElectron();
  
  if (!isAvailable) {
    console.warn('Electron 환경이 감지되지 않았습니다. 개발 서버에서 실행 중일 수 있습니다.');
    // 개발 서버에서 실행 중일 때는 false 반환 (오류 대신)
    return false;
  }
  
  try {
    const { ipcRenderer } = (window as any).require('electron');
    return await ipcRenderer.invoke(channel, ...args);
  } catch (error) {
    console.error(`IPC 호출 실패 (${channel}):`, error);
    throw error;
  }
};

// 데이터베이스 연결 (호환성을 위한 래퍼)
export const connectDatabase = async (): Promise<any> => {
  // IPC를 통해 연결 테스트
  const connected = await testConnection();
  if (!connected) {
    throw new Error('데이터베이스 연결 실패');
  }
  // 더미 객체 반환 (실제로는 IPC를 통해 작업 수행)
  return { connected: true };
};

// 연결 테스트
export const testConnection = async (): Promise<boolean> => {
  try {
    return await ipcInvoke('db:test-connection');
  } catch (error) {
    console.error('데이터베이스 연결 테스트 실패:', error);
    return false;
  }
};

// 데이터베이스 초기화 (테이블 생성)
export const initializeDatabase = async (): Promise<void> => {
  try {
    await ipcInvoke('db:initialize');
    console.log('데이터베이스 초기화 완료');
  } catch (error) {
    console.error('데이터베이스 초기화 실패:', error);
    throw error;
  }
};

// 업데이트 시간 자동 갱신 트리거
export const createUpdateTriggers = async (): Promise<void> => {
  try {
    await ipcInvoke('db:create-triggers');
    console.log('데이터베이스 트리거 생성 완료');
  } catch (error) {
    console.error('트리거 생성 실패:', error);
    throw error;
  }
};

// 데이터베이스 연결 반환 (서비스에서 사용)
export const getDatabase = async (): Promise<any> => {
  return await connectDatabase();
};

// 정리 함수 (IPC에서는 필요 없지만 호환성을 위해 유지)
export const closeDatabase = async (): Promise<void> => {
  // IPC에서는 연결을 직접 닫을 필요가 없음
  console.log('데이터베이스 연결 종료 (IPC)');
};

// SQLite 특화 유틸리티 함수들
export const runQuery = async (sql: string, params: any[] = []): Promise<any> => {
  const result = await ipcInvoke('db:run-query', sql, params);
  if (result === false) {
    throw new Error('Electron 환경이 필요합니다. 데이터베이스 작업을 수행할 수 없습니다.');
  }
  return result;
};

export const getQuery = async (sql: string, params: any[] = []): Promise<any> => {
  const result = await ipcInvoke('db:get-query', sql, params);
  if (result === false) {
    throw new Error('Electron 환경이 필요합니다. 데이터베이스 작업을 수행할 수 없습니다.');
  }
  return result;
};

export const allQuery = async (sql: string, params: any[] = []): Promise<any[]> => {
  const result = await ipcInvoke('db:all-query', sql, params);
  if (result === false) {
    throw new Error('Electron 환경이 필요합니다. 데이터베이스 작업을 수행할 수 없습니다.');
  }
  return Array.isArray(result) ? result : [];
};

// Electron이 준비될 때까지 기다리는 함수 (database.ts용)
const waitForElectronDB = async (maxWait = 3000): Promise<boolean> => {
  if (checkElectronAvailable()) {
    return true;
  }
  
  const startTime = Date.now();
  while (Date.now() - startTime < maxWait) {
    if (checkElectronAvailable()) {
      return true;
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
};

// PostgreSQL-style pool compatibility layer for existing services
export const pool = {
  query: async (sql: string, params: any[] = []): Promise<{ rows: any[]; rowCount: number }> => {
    // Electron 환경 확인 (대기 시간 포함)
    const isElectron = await waitForElectronDB();
    if (!isElectron) {
      console.warn('Electron 환경이 아닙니다. 데이터베이스 쿼리를 실행할 수 없습니다.');
      return { rows: [], rowCount: 0 };
    }
    
    // Convert PostgreSQL-style $1, $2 parameters to SQLite ? placeholders
    let sqliteSql = sql;
    const sqliteParams: any[] = [];
    
    // Simple parameter conversion (handles $1, $2, etc.)
    for (let i = 0; i < params.length; i++) {
      const placeholder = `$${i + 1}`;
      if (sqliteSql.includes(placeholder)) {
        sqliteSql = sqliteSql.replace(placeholder, '?');
        sqliteParams.push(params[i]);
      }
    }
    
    // Check if it's a SELECT query (returns rows) or INSERT/UPDATE/DELETE (returns changes)
    const isSelect = sqliteSql.trim().toUpperCase().startsWith('SELECT');
    
    try {
      if (isSelect) {
        const rows = await allQuery(sqliteSql, sqliteParams);
        return { rows: rows as any[], rowCount: rows.length };
      } else {
        // For INSERT/UPDATE/DELETE, use run() which returns changes
        const result = await runQuery(sqliteSql, sqliteParams);
        return { rows: [], rowCount: (result as any).changes || 0 };
      }
    } catch (error) {
      console.error('데이터베이스 쿼리 실행 실패:', error);
      throw error;
    }
  },
  connect: async () => {
    return {
      query: async (sql: string, params: any[] = []): Promise<{ rows: any[] }> => {
        const result = await pool.query(sql, params);
        return { rows: result.rows };
      },
      release: () => {
        // No-op for SQLite
      }
    };
  }
};
