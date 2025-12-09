import { pool } from './database';
import { allQuery, getQuery, runQuery } from './ipcDatabase';
import { User, LoginCredentials, ApiResponse } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

// Electron 환경 확인 헬퍼 (ipcDatabase와 동일한 방식)
const checkElectronAvailable = (): boolean => {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    const win = window as any;
    // preload script를 통해 노출된 electronAPI 확인
    // electronAPI가 존재하고 db가 있으면 Electron 환경으로 간주
    // auth는 나중에 확인 (없으면 오류 반환)
    const hasElectronAPI = win.electronAPI !== undefined;
    const hasDB = win.electronAPI && win.electronAPI.db !== undefined;
    
    return hasElectronAPI && hasDB;
  } catch (error) {
    console.error('[UserService] Electron 환경 확인 오류:', error);
    return false;
  }
};

// Electron이 준비될 때까지 기다리는 함수
const waitForElectron = async (maxWait = 10000): Promise<boolean> => {
  console.log('[UserService] Electron 환경 확인 시작...');
  
  if (checkElectronAvailable()) {
    console.log('[UserService] ✓ Electron 환경 감지됨 (즉시)');
    return true;
  }
  
  const startTime = Date.now();
  let checkCount = 0;
  
  while (Date.now() - startTime < maxWait) {
    checkCount++;
    if (checkElectronAvailable()) {
      console.log(`[UserService] ✓ Electron 환경 감지됨 (${checkCount}번째 시도, ${Date.now() - startTime}ms)`);
      return true;
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  console.warn(`[UserService] ⚠ Electron 환경 감지 실패 (${checkCount}번 시도, ${maxWait}ms 타임아웃)`);
  console.warn('[UserService] window.electronAPI:', typeof window !== 'undefined' ? (window as any).electronAPI : 'undefined');
  return false;
};

export class UserService {
  // 로그인
  static async login(credentials: LoginCredentials): Promise<ApiResponse<User>> {
    // Electron 환경 확인
    const isElectron = await waitForElectron();
    
    console.log('[UserService] 로그인 시도 - Electron 환경:', isElectron);
    
    if (isElectron) {
      // Electron 환경: IPC를 통해 로그인 처리
      try {
        const win = window as any;
        const electronAPI = win.electronAPI;
        
        console.log('[UserService] Electron API 확인:', {
          hasElectronAPI: !!electronAPI,
          hasAuth: !!(electronAPI && electronAPI.auth),
          electronAPIKeys: electronAPI ? Object.keys(electronAPI) : []
        });
        
        if (!electronAPI || !electronAPI.auth) {
          console.error('[UserService] Electron API 또는 auth가 없습니다.');
          return {
            success: false,
            message: 'Electron API를 사용할 수 없습니다. 앱을 재시작해주세요.'
          };
        }
        
        console.log('[UserService] IPC 로그인 호출:', credentials.username);
        const result = await electronAPI.auth.login(credentials.username, credentials.password);
        console.log('[UserService] IPC 로그인 결과:', result.success ? '성공' : '실패');
        return result;
      } catch (error: any) {
        console.error('[UserService] 로그인 IPC 오류:', error);
        return {
          success: false,
          message: error.message || '로그인 중 오류가 발생했습니다.'
        };
      }
    } else {
      console.log('[UserService] 웹 브라우저 환경 - HTTP API 사용');
      // 웹 브라우저 환경: HTTP API 사용
      try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(credentials),
        });

        // 응답이 JSON인지 확인
        let data;
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          data = await response.json();
        } else {
          const text = await response.text();
          console.error('서버가 JSON이 아닌 응답을 반환했습니다:', text);
          return {
            success: false,
            message: `서버 오류 (${response.status}): ${response.statusText}`
          };
        }
        
        if (!response.ok) {
          return {
            success: false,
            message: data.message || data.error || `로그인에 실패했습니다. (${response.status})`
          };
        }
        
        return data;
      } catch (error: any) {
        console.error('로그인 API 오류:', error);
        
        // 네트워크 오류인지 확인
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
          return {
            success: false,
            message: 'API 서버에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요. (http://localhost:3001)'
          };
        }
        
        return {
          success: false,
          message: error.message || '로그인 중 오류가 발생했습니다. API 서버가 실행 중인지 확인하세요.'
        };
      }
    }
  }

  // 사용자 추가
  static async addUser(userData: Omit<User, 'id' | 'created_at' | 'updated_at'>): Promise<ApiResponse<User>> {
    const isElectron = await waitForElectron();
    
    if (isElectron) {
      // Electron 환경: IPC를 통해 사용자 추가
      try {
        const win = window as any;
        const electronAPI = win.electronAPI;
        
        if (!electronAPI || !electronAPI.users) {
          return {
            success: false,
            message: 'Electron API를 사용할 수 없습니다.'
          };
        }
        
        const result = await electronAPI.users.add(userData);
        return result;
      } catch (error: any) {
        console.error('[UserService] 사용자 추가 IPC 오류:', error);
        return {
          success: false,
          message: error.message || '사용자 추가 중 오류가 발생했습니다.'
        };
      }
    } else {
      // 웹 브라우저 환경: HTTP API 사용
      try {
        const response = await fetch(`${API_BASE_URL}/users`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(userData),
        });

        const contentType = response.headers.get('content-type');
        let data;
        if (contentType && contentType.includes('application/json')) {
          data = await response.json();
        } else {
          const text = await response.text();
          console.error('서버가 JSON이 아닌 응답을 반환했습니다:', text);
          return {
            success: false,
            message: `서버 오류 (${response.status}): ${response.statusText}`
          };
        }
        
        if (!response.ok) {
          return {
            success: false,
            message: data.message || data.error || `사용자 추가에 실패했습니다. (${response.status})`
          };
        }
        
        return data;
      } catch (error: any) {
        console.error('사용자 추가 오류:', error);
        
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
          return {
            success: false,
            message: 'API 서버에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요.'
          };
        }
        
        return {
          success: false,
          message: error.message || '사용자 추가 중 오류가 발생했습니다.'
        };
      }
    }
  }

  // 사용자 목록 조회
  static async getUsers(): Promise<ApiResponse<User[]>> {
    const isElectron = await waitForElectron();
    
    if (isElectron) {
      // Electron 환경: IPC를 통해 데이터베이스 쿼리
      try {
        const users = await allQuery(
          'SELECT id, username, role, email, name, created_at, updated_at, is_active FROM users ORDER BY created_at DESC'
        );
        return { success: true, data: users };
      } catch (error: any) {
        console.error('[UserService] 사용자 목록 조회 IPC 오류:', error);
        return {
          success: false,
          message: error.message || '사용자 목록 조회 중 오류가 발생했습니다.'
        };
      }
    } else {
      // 웹 브라우저 환경: HTTP API 사용
      try {
        const response = await fetch(`${API_BASE_URL}/users`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        const contentType = response.headers.get('content-type');
        let data;
        if (contentType && contentType.includes('application/json')) {
          data = await response.json();
        } else {
          const text = await response.text();
          console.error('서버가 JSON이 아닌 응답을 반환했습니다:', text);
          return {
            success: false,
            message: `서버 오류 (${response.status}): ${response.statusText}`
          };
        }
        
        if (!response.ok) {
          return {
            success: false,
            message: data.message || data.error || `사용자 목록 조회에 실패했습니다. (${response.status})`
          };
        }
        
        return data;
      } catch (error: any) {
        console.error('사용자 목록 조회 오류:', error);
        
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
          return {
            success: false,
            message: 'API 서버에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요.'
          };
        }
        
        return {
          success: false,
          message: error.message || '사용자 목록 조회 중 오류가 발생했습니다.'
        };
      }
    }
  }

  // 사용자 수정
  static async updateUser(id: number, userData: Partial<User>): Promise<ApiResponse<User>> {
    const isElectron = await waitForElectron();
    
    if (isElectron) {
      // Electron 환경: IPC를 통해 사용자 수정
      try {
        const win = window as any;
        const electronAPI = win.electronAPI;
        
        if (!electronAPI || !electronAPI.users) {
          return {
            success: false,
            message: 'Electron API를 사용할 수 없습니다.'
          };
        }
        
        const result = await electronAPI.users.update(id, userData);
        return result;
      } catch (error: any) {
        console.error('[UserService] 사용자 수정 IPC 오류:', error);
        return {
          success: false,
          message: error.message || '사용자 수정 중 오류가 발생했습니다.'
        };
      }
    } else {
      // 웹 브라우저 환경: HTTP API 사용
      try {
        const response = await fetch(`${API_BASE_URL}/users/${id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(userData),
        });

        const contentType = response.headers.get('content-type');
        let data;
        if (contentType && contentType.includes('application/json')) {
          data = await response.json();
        } else {
          const text = await response.text();
          console.error('서버가 JSON이 아닌 응답을 반환했습니다:', text);
          return {
            success: false,
            message: `서버 오류 (${response.status}): ${response.statusText}`
          };
        }
        
        if (!response.ok) {
          return {
            success: false,
            message: data.message || data.error || `사용자 수정에 실패했습니다. (${response.status})`
          };
        }
        
        return data;
      } catch (error: any) {
        console.error('사용자 수정 오류:', error);
        
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
          return {
            success: false,
            message: 'API 서버에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요.'
          };
        }
        
        return {
          success: false,
          message: error.message || '사용자 수정 중 오류가 발생했습니다.'
        };
      }
    }
  }

  // 사용자 삭제
  static async deleteUser(id: number): Promise<ApiResponse<boolean>> {
    const isElectron = await waitForElectron();
    
    if (isElectron) {
      // Electron 환경: IPC를 통해 사용자 삭제
      try {
        const win = window as any;
        const electronAPI = win.electronAPI;
        
        if (!electronAPI || !electronAPI.users) {
          return {
            success: false,
            message: 'Electron API를 사용할 수 없습니다.'
          };
        }
        
        const result = await electronAPI.users.delete(id);
        return result;
      } catch (error: any) {
        console.error('[UserService] 사용자 삭제 IPC 오류:', error);
        return {
          success: false,
          message: error.message || '사용자 삭제 중 오류가 발생했습니다.'
        };
      }
    } else {
      // 웹 브라우저 환경: HTTP API 사용
      try {
        const response = await fetch(`${API_BASE_URL}/users/${id}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        const contentType = response.headers.get('content-type');
        let data;
        if (contentType && contentType.includes('application/json')) {
          data = await response.json();
        } else {
          const text = await response.text();
          console.error('서버가 JSON이 아닌 응답을 반환했습니다:', text);
          return {
            success: false,
            message: `서버 오류 (${response.status}): ${response.statusText}`
          };
        }
        
        if (!response.ok) {
          return {
            success: false,
            message: data.message || data.error || `사용자 삭제에 실패했습니다. (${response.status})`
          };
        }
        
        return data;
      } catch (error: any) {
        console.error('사용자 삭제 오류:', error);
        
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
          return {
            success: false,
            message: 'API 서버에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요.'
          };
        }
        
        return {
          success: false,
          message: error.message || '사용자 삭제 중 오류가 발생했습니다.'
        };
      }
    }
  }

  // 사용자 권한 관리
  static async updateUserRole(id: number, role: User['role']): Promise<ApiResponse<User>> {
    try {
      const response = await fetch(`${API_BASE_URL}/users/${id}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role }),
      });

      const contentType = response.headers.get('content-type');
      let data;
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        console.error('서버가 JSON이 아닌 응답을 반환했습니다:', text);
        return {
          success: false,
          message: `서버 오류 (${response.status}): ${response.statusText}`
        };
      }
      
      if (!response.ok) {
        return {
          success: false,
          message: data.message || data.error || `사용자 권한 변경에 실패했습니다. (${response.status})`
        };
      }
      
      return data;
    } catch (error: any) {
      console.error('사용자 권한 수정 오류:', error);
      
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        return {
          success: false,
          message: 'API 서버에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요.'
        };
      }
      
      return {
        success: false,
        message: error.message || '사용자 권한 수정 중 오류가 발생했습니다.'
      };
    }
  }
}
