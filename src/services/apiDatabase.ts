/**
 * HTTP API를 통한 데이터베이스 서비스
 * 웹 브라우저에서 Express API 서버를 통해 데이터베이스에 접근
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

// HTTP 요청 헬퍼
const apiRequest = async (endpoint: string, options: RequestInit = {}): Promise<any> => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`API 요청 실패 (${endpoint}):`, error);
    throw error;
  }
};

// 데이터베이스 연결 테스트
export const testConnection = async (): Promise<boolean> => {
  try {
    const result = await apiRequest('/db/test');
    return result.success === true;
  } catch (error) {
    console.error('데이터베이스 연결 테스트 실패:', error);
    return false;
  }
};

// 데이터베이스 초기화
export const initializeDatabase = async (): Promise<void> => {
  try {
    const result = await apiRequest('/db/initialize', {
      method: 'POST',
    });
    if (!result.success) {
      throw new Error(result.error || '데이터베이스 초기화 실패');
    }
  } catch (error) {
    console.error('데이터베이스 초기화 실패:', error);
    throw error;
  }
};

// 트리거 생성
export const createUpdateTriggers = async (): Promise<void> => {
  // API 서버에서 자동으로 처리됨
  return Promise.resolve();
};

// 쿼리 실행 (INSERT, UPDATE, DELETE)
export const runQuery = async (sql: string, params: any[] = []): Promise<any> => {
  const result = await apiRequest('/db/run', {
    method: 'POST',
    body: JSON.stringify({ sql, params }),
  });
  if (!result.success) {
    throw new Error(result.error || '쿼리 실행 실패');
  }
  return result.data;
};

// 단일 행 조회
export const getQuery = async (sql: string, params: any[] = []): Promise<any> => {
  const result = await apiRequest('/db/get', {
    method: 'POST',
    body: JSON.stringify({ sql, params }),
  });
  if (!result.success) {
    throw new Error(result.error || '쿼리 실행 실패');
  }
  return result.data;
};

// 다중 행 조회
export const allQuery = async (sql: string, params: any[] = []): Promise<any[]> => {
  const result = await apiRequest('/db/all', {
    method: 'POST',
    body: JSON.stringify({ sql, params }),
  });
  if (!result.success) {
    throw new Error(result.error || '쿼리 실행 실패');
  }
  return Array.isArray(result.data) ? result.data : [];
};

// PostgreSQL-style pool compatibility layer
export const pool = {
  query: async (sql: string, params: any[] = []): Promise<{ rows: any[]; rowCount: number }> => {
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








