import { TrainingTask, TrainingTaskFormData, ApiResponse } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

export class TrainingTaskService {
  // 훈련 작업 목록 조회
  static async getTrainingTasks(): Promise<ApiResponse<TrainingTask[]>> {
    try {
      const response = await fetch(`${API_BASE_URL}/training-tasks`, {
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
          message: data.message || data.error || `훈련 작업 목록 조회에 실패했습니다. (${response.status})`
        };
      }
      
      return data;
    } catch (error: any) {
      console.error('훈련 작업 목록 조회 오류:', error);
      
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        return {
          success: false,
          message: 'API 서버에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요.'
        };
      }
      
      return {
        success: false,
        message: error.message || '훈련 작업 목록 조회 중 오류가 발생했습니다.'
      };
    }
  }

  // 훈련 작업 추가
  static async addTrainingTask(taskData: TrainingTaskFormData): Promise<ApiResponse<TrainingTask>> {
    try {
      const response = await fetch(`${API_BASE_URL}/training-tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskData),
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
          message: data.message || data.error || `훈련 작업 추가에 실패했습니다. (${response.status})`
        };
      }
      
      return data;
    } catch (error: any) {
      console.error('훈련 작업 추가 오류:', error);
      
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        return {
          success: false,
          message: 'API 서버에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요.'
        };
      }
      
      return {
        success: false,
        message: error.message || '훈련 작업 추가 중 오류가 발생했습니다.'
      };
    }
  }

  // 훈련 작업 수정
  static async updateTrainingTask(
    id: number,
    taskData: Partial<TrainingTaskFormData>
  ): Promise<ApiResponse<TrainingTask>> {
    try {
      const response = await fetch(`${API_BASE_URL}/training-tasks/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskData),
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
          message: data.message || data.error || `훈련 작업 수정에 실패했습니다. (${response.status})`
        };
      }
      
      return data;
    } catch (error: any) {
      console.error('훈련 작업 수정 오류:', error);
      
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        return {
          success: false,
          message: 'API 서버에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요.'
        };
      }
      
      return {
        success: false,
        message: error.message || '훈련 작업 수정 중 오류가 발생했습니다.'
      };
    }
  }

  // 훈련 작업 삭제
  static async deleteTrainingTask(id: number): Promise<ApiResponse<void>> {
    try {
      const response = await fetch(`${API_BASE_URL}/training-tasks/${id}`, {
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
          message: data.message || data.error || `훈련 작업 삭제에 실패했습니다. (${response.status})`
        };
      }
      
      return data;
    } catch (error: any) {
      console.error('훈련 작업 삭제 오류:', error);
      
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        return {
          success: false,
          message: 'API 서버에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요.'
        };
      }
      
      return {
        success: false,
        message: error.message || '훈련 작업 삭제 중 오류가 발생했습니다.'
      };
    }
  }

  // 훈련 작업 상세 조회
  static async getTrainingTask(id: number): Promise<ApiResponse<TrainingTask>> {
    try {
      const response = await fetch(`${API_BASE_URL}/training-tasks/${id}`, {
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
          message: data.message || data.error || `훈련 작업 조회에 실패했습니다. (${response.status})`
        };
      }
      
      return data;
    } catch (error: any) {
      console.error('훈련 작업 조회 오류:', error);
      
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        return {
          success: false,
          message: 'API 서버에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요.'
        };
      }
      
      return {
        success: false,
        message: error.message || '훈련 작업 조회 중 오류가 발생했습니다.'
      };
    }
  }
}







