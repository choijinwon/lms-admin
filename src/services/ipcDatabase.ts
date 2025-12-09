/**
 * 통합 데이터베이스 서비스
 * Electron 환경에서는 IPC를 사용하고, 웹 브라우저에서는 HTTP API를 사용
 */

import * as apiDatabase from './apiDatabase';

// Electron IPC가 사용 가능한지 확인하는 함수
const checkElectronAvailable = (): boolean => {
  if (typeof window === 'undefined') {
    return false;
  }
  
  try {
    // preload script를 통해 노출된 electronAPI 확인
    const win = window as any;
    return win.electronAPI && win.electronAPI.db;
  } catch {
    return false;
  }
};

// 현재 환경 확인 (Electron 또는 웹)
const isElectronEnvironment = (): boolean => {
  return checkElectronAvailable();
};

// Electron이 준비될 때까지 기다리는 함수
const waitForElectron = async (maxWait = 10000): Promise<boolean> => {
  const startTime = Date.now();
  
  while (Date.now() - startTime < maxWait) {
    if (checkElectronAvailable()) {
      const win = window as any;
      if (win.electronAPI && win.electronAPI.db) {
        console.log('✓ Electron API 준비 완료');
        return true;
      }
    }
    // 100ms마다 체크
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  console.warn('⚠️ Electron API를 기다리는 시간 초과');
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
    const win = window as any;
    const electronAPI = win.electronAPI;
    
    // Map channel names to electronAPI methods
    switch (channel) {
      case 'db:test-connection':
        return await electronAPI.db.testConnection();
      case 'db:initialize':
        return await electronAPI.db.initialize();
      case 'db:create-triggers':
        return await electronAPI.db.createTriggers();
      case 'db:run-query':
        return await electronAPI.db.runQuery(args[0], args[1]);
      case 'db:get-query':
        return await electronAPI.db.getQuery(args[0], args[1]);
      case 'db:all-query':
        return await electronAPI.db.allQuery(args[0], args[1]);
      default:
        throw new Error(`Unknown IPC channel: ${channel}`);
    }
  } catch (error) {
    console.error(`IPC 호출 실패 (${channel}):`, error);
    throw error;
  }
};

// 데이터베이스 연결 테스트
export const testConnection = async (): Promise<boolean> => {
  try {
    console.log('🔍 데이터베이스 연결 테스트 시작...');
    
    // 먼저 Electron이 사용 가능한지 확인
    const isElectronAvailable = await waitForElectron();
    
    if (!isElectronAvailable) {
      console.log('🌐 웹 브라우저 환경 감지 - HTTP API 사용');
      // 웹 브라우저에서는 HTTP API 사용
      return await apiDatabase.testConnection();
    }
    
    // Electron이 사용 가능하면 IPC 호출
    const win = window as any;
    const electronAPI = win.electronAPI;
    
    if (!electronAPI) {
      console.error('❌ electronAPI를 찾을 수 없습니다.');
      console.error('   window.electronAPI:', electronAPI);
      return false;
    }
    
    if (!electronAPI.db) {
      console.error('❌ electronAPI.db를 찾을 수 없습니다.');
      console.error('   electronAPI:', Object.keys(electronAPI));
      return false;
    }
    
    console.log('📡 IPC 호출: db.testConnection()');
    let result;
    try {
      result = await electronAPI.db.testConnection();
      console.log('📥 IPC 응답 수신:', result);
      console.log('📥 응답 타입:', typeof result);
      console.log('📥 응답 값:', JSON.stringify(result));
    } catch (ipcError) {
      console.error('❌ IPC 호출 중 오류 발생:', ipcError);
      if (ipcError instanceof Error) {
        console.error('   오류 타입:', ipcError.constructor.name);
        console.error('   오류 메시지:', ipcError.message);
        console.error('   오류 스택:', ipcError.stack);
      } else {
        console.error('   오류 값:', String(ipcError));
      }
      return false;
    }
    
    // 결과가 객체인 경우 (새로운 형식)
    if (result && typeof result === 'object' && !Array.isArray(result)) {
      if (result.success === true) {
        console.log('✅ 데이터베이스 연결 성공');
        return true;
      } else {
        console.error('❌ 데이터베이스 연결 테스트 실패:', result.error || '알 수 없는 오류');
        console.error('   반환된 객체:', result);
        return false;
      }
    }
    
    // 결과가 boolean인 경우 (이전 형식, 호환성 유지)
    if (result === true) {
      console.log('✅ 데이터베이스 연결 성공 (boolean)');
      return true;
    } else if (result === false) {
      console.error('❌ 데이터베이스 연결 테스트 실패: 연결이 false를 반환했습니다.');
      console.error('   반환된 값:', result);
      console.error('   이는 IPC 핸들러에서 오류가 발생했거나 데이터베이스 초기화에 실패했을 수 있습니다.');
      console.error('   Electron 메인 프로세스 콘솔을 확인하세요.');
      return false;
    }
    
    // 예상치 못한 반환값
    console.error('❌ 예상치 못한 반환값:', result);
    console.error('   타입:', typeof result);
    return false;
  } catch (error) {
    console.error('❌ 데이터베이스 연결 테스트 실패:', error);
    console.error('   오류 상세:', error instanceof Error ? error.stack : error);
    return false;
  }
};

// 데이터베이스 초기화
export const initializeDatabase = async (): Promise<void> => {
  try {
    if (isElectronEnvironment()) {
      await ipcInvoke('db:initialize');
    } else {
      await apiDatabase.initializeDatabase();
    }
  } catch (error) {
    console.error('데이터베이스 초기화 실패:', error);
    throw error;
  }
};

// 트리거 생성
export const createUpdateTriggers = async (): Promise<void> => {
  try {
    if (isElectronEnvironment()) {
      await ipcInvoke('db:create-triggers');
    } else {
      await apiDatabase.createUpdateTriggers();
    }
  } catch (error) {
    console.error('트리거 생성 실패:', error);
    throw error;
  }
};

// 쿼리 실행
export const runQuery = async (sql: string, params: any[] = []): Promise<any> => {
  if (isElectronEnvironment()) {
    return await ipcInvoke('db:run-query', sql, params);
  } else {
    return await apiDatabase.runQuery(sql, params);
  }
};

export const getQuery = async (sql: string, params: any[] = []): Promise<any> => {
  if (isElectronEnvironment()) {
    return await ipcInvoke('db:get-query', sql, params);
  } else {
    return await apiDatabase.getQuery(sql, params);
  }
};

export const allQuery = async (sql: string, params: any[] = []): Promise<any[]> => {
  if (isElectronEnvironment()) {
    const result = await ipcInvoke('db:all-query', sql, params);
    return Array.isArray(result) ? result : [];
  } else {
    return await apiDatabase.allQuery(sql, params);
  }
};

// PostgreSQL-style pool compatibility layer
export const pool = {
  query: async (sql: string, params: any[] = []): Promise<{ rows: any[]; rowCount: number }> => {
    if (isElectronEnvironment()) {
      const result = await allQuery(sql, params);
      return { rows: result, rowCount: result.length };
    } else {
      return await apiDatabase.pool.query(sql, params);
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

