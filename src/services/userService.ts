import { pool } from './database';
import { User, LoginCredentials, ApiResponse } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

// Electron 환경 확인 헬퍼 (개선된 버전)
const isElectronAvailable = (): boolean => {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    const win = window as any;
    // 여러 방법으로 Electron 확인
    if (win.require) {
      try {
        const electron = win.require('electron');
        return electron && electron.ipcRenderer;
      } catch {
        // require는 있지만 electron이 없는 경우
      }
    }
    // Electron의 전역 객체 확인
    if (win.electron || win.process?.type === 'renderer') {
      return true;
    }
    return false;
  } catch {
    return false;
  }
};

// Electron이 준비될 때까지 기다리는 함수
const waitForElectron = async (maxWait = 3000): Promise<boolean> => {
  if (isElectronAvailable()) {
    return true;
  }
  
  const startTime = Date.now();
  while (Date.now() - startTime < maxWait) {
    if (isElectronAvailable()) {
      return true;
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
};

export class UserService {
  // 로그인
  static async login(credentials: LoginCredentials): Promise<ApiResponse<User>> {
    // 모든 환경에서 HTTP API 사용 (서버에서 비밀번호 확인)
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

  // 사용자 추가
  static async addUser(userData: Omit<User, 'id' | 'created_at' | 'updated_at'>): Promise<ApiResponse<User>> {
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

  // 사용자 목록 조회
  static async getUsers(): Promise<ApiResponse<User[]>> {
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

  // 사용자 수정
  static async updateUser(id: number, userData: Partial<User>): Promise<ApiResponse<User>> {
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

  // 사용자 삭제
  static async deleteUser(id: number): Promise<ApiResponse<boolean>> {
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
