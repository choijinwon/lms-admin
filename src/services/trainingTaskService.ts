import { TrainingTask, TrainingTaskFormData, ApiResponse } from '../types';
import { allQuery, runQuery, getQuery } from './ipcDatabase';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

// Electron 환경 확인 헬퍼
const checkElectronAvailable = (): boolean => {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    const win = window as any;
    return win.electronAPI && win.electronAPI.db;
  } catch {
    return false;
  }
};

const waitForElectron = async (maxWait = 10000): Promise<boolean> => {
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

export class TrainingTaskService {
  // 훈련 작업 목록 조회
  static async getTrainingTasks(): Promise<ApiResponse<TrainingTask[]>> {
    const isElectron = await waitForElectron();
    
    if (isElectron) {
      // Electron 환경: IPC를 통해 데이터베이스 쿼리
      try {
        const tasks = await allQuery(
          'SELECT * FROM training_tasks ORDER BY created_at DESC'
        );
        return { success: true, data: tasks };
      } catch (error: any) {
        console.error('[TrainingTaskService] 훈련 작업 목록 조회 IPC 오류:', error);
        return {
          success: false,
          message: error.message || '훈련 작업 목록 조회 중 오류가 발생했습니다.'
        };
      }
    } else {
      // 웹 브라우저 환경: HTTP API 사용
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
  }

  // 훈련 작업 추가
  static async addTrainingTask(taskData: TrainingTaskFormData): Promise<ApiResponse<TrainingTask>> {
    const isElectron = await waitForElectron();
    
    if (isElectron) {
      // Electron 환경: IPC를 통해 데이터베이스 쿼리
      try {
        const result = await runQuery(
          'INSERT INTO training_tasks (task_code, ssn_code, task, station, period, instructor, student, status, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            taskData.task_code,
            taskData.ssn_code,
            taskData.task,
            taskData.station || null,
            taskData.period || null,
            taskData.instructor || null,
            taskData.student || null,
            taskData.status || 'ready',
            taskData.date || null
          ]
        );
        
        const newTask = await getQuery('SELECT * FROM training_tasks WHERE id = ?', [result.lastID]);
        return { success: true, data: newTask };
      } catch (error: any) {
        console.error('[TrainingTaskService] 훈련 작업 추가 IPC 오류:', error);
        return {
          success: false,
          message: error.message || '훈련 작업 추가 중 오류가 발생했습니다.'
        };
      }
    } else {
      // 웹 브라우저 환경: HTTP API 사용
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
  }

  // 훈련 작업 수정
  static async updateTrainingTask(
    id: number,
    taskData: Partial<TrainingTaskFormData>
  ): Promise<ApiResponse<TrainingTask>> {
    const isElectron = await waitForElectron();
    
    if (isElectron) {
      // Electron 환경: IPC를 통해 데이터베이스 쿼리
      try {
        const updates = [];
        const params = [];
        
        if (taskData.task_code !== undefined) { updates.push('task_code = ?'); params.push(taskData.task_code); }
        if (taskData.ssn_code !== undefined) { updates.push('ssn_code = ?'); params.push(taskData.ssn_code); }
        if (taskData.task !== undefined) { updates.push('task = ?'); params.push(taskData.task); }
        if (taskData.station !== undefined) { updates.push('station = ?'); params.push(taskData.station); }
        if (taskData.period !== undefined) { updates.push('period = ?'); params.push(taskData.period); }
        if (taskData.instructor !== undefined) { updates.push('instructor = ?'); params.push(taskData.instructor); }
        if (taskData.student !== undefined) { updates.push('student = ?'); params.push(taskData.student); }
        if (taskData.status !== undefined) { updates.push('status = ?'); params.push(taskData.status); }
        if (taskData.date !== undefined) { updates.push('date = ?'); params.push(taskData.date); }
        
        if (updates.length === 0) {
          return { success: false, message: '수정할 데이터가 없습니다.' };
        }
        
        params.push(id);
        await runQuery(`UPDATE training_tasks SET ${updates.join(', ')} WHERE id = ?`, params);
        
        const updatedTask = await getQuery('SELECT * FROM training_tasks WHERE id = ?', [id]);
        return { success: true, data: updatedTask };
      } catch (error: any) {
        console.error('[TrainingTaskService] 훈련 작업 수정 IPC 오류:', error);
        return {
          success: false,
          message: error.message || '훈련 작업 수정 중 오류가 발생했습니다.'
        };
      }
    } else {
      // 웹 브라우저 환경: HTTP API 사용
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
  }

  // 훈련 작업 삭제
  static async deleteTrainingTask(id: number): Promise<ApiResponse<void>> {
    const isElectron = await waitForElectron();
    
    if (isElectron) {
      // Electron 환경: IPC를 통해 데이터베이스 쿼리
      try {
        await runQuery('DELETE FROM training_tasks WHERE id = ?', [id]);
        return { success: true };
      } catch (error: any) {
        console.error('[TrainingTaskService] 훈련 작업 삭제 IPC 오류:', error);
        return {
          success: false,
          message: error.message || '훈련 작업 삭제 중 오류가 발생했습니다.'
        };
      }
    } else {
      // 웹 브라우저 환경: HTTP API 사용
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
  }

  // 훈련 작업 상세 조회
  static async getTrainingTask(id: number): Promise<ApiResponse<TrainingTask>> {
    const isElectron = await waitForElectron();
    
    if (isElectron) {
      // Electron 환경: IPC를 통해 데이터베이스 쿼리
      try {
        const task = await getQuery('SELECT * FROM training_tasks WHERE id = ?', [id]);
        if (!task) {
          return { success: false, message: '훈련 작업을 찾을 수 없습니다.' };
        }
        return { success: true, data: task };
      } catch (error: any) {
        console.error('[TrainingTaskService] 훈련 작업 상세 조회 IPC 오류:', error);
        return {
          success: false,
          message: error.message || '훈련 작업 상세 조회 중 오류가 발생했습니다.'
        };
      }
    } else {
      // 웹 브라우저 환경: HTTP API 사용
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
}







