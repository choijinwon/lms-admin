import { pool } from './database';
import { AttendanceRecord, ApiResponse } from '../types';

export class AttendanceService {
  // 출결 등록
  static async recordAttendance(records: AttendanceRecord[]): Promise<ApiResponse<AttendanceRecord[]>> {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const insertedRecords: AttendanceRecord[] = [];
      
      for (const record of records) {
        const query = `
          INSERT INTO attendance_records (user_id, training_subject_id, date, status, notes)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (user_id, training_subject_id, date) 
          DO UPDATE SET 
            status = EXCLUDED.status,
            notes = EXCLUDED.notes
          RETURNING *
        `;
        
        const result = await client.query(query, [
          record.user_id,
          record.training_subject_id || null,
          record.date,
          record.status,
          record.notes
        ]);
        
        insertedRecords.push(result.rows[0]);
      }
      
      await client.query('COMMIT');
      
      return {
        success: true,
        data: insertedRecords
      };
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('출결 등록 오류:', error);
      return {
        success: false,
        message: '출결 등록 중 오류가 발생했습니다.'
      };
    } finally {
      client.release();
    }
  }

  // 출결 등록 수정
  static async updateAttendance(id: number, data: Partial<AttendanceRecord>): Promise<ApiResponse<AttendanceRecord>> {
    try {
      const updates: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (data.status) {
        updates.push(`status = $${paramCount}`);
        values.push(data.status);
        paramCount++;
      }

      if (data.notes !== undefined) {
        updates.push(`notes = $${paramCount}`);
        values.push(data.notes);
        paramCount++;
      }

      if (data.date) {
        updates.push(`date = $${paramCount}`);
        values.push(data.date);
        paramCount++;
      }

      if (updates.length === 0) {
        return {
          success: false,
          message: '수정할 데이터가 없습니다.'
        };
      }

      values.push(id);
      
      const query = `
        UPDATE attendance_records 
        SET ${updates.join(', ')}
        WHERE id = $${paramCount}
        RETURNING *
      `;

      const result = await pool.query(query, values);

      if (result.rows.length === 0) {
        return {
          success: false,
          message: '출결 기록을 찾을 수 없습니다.'
        };
      }

      return {
        success: true,
        data: result.rows[0]
      };
    } catch (error) {
      console.error('출결 수정 오류:', error);
      return {
        success: false,
        message: '출결 수정 중 오류가 발생했습니다.'
      };
    }
  }

  // 출결 현황 조회
  static async getAttendanceRecords(filters?: {
    userId?: number;
    subjectId?: number;
    date?: Date;
    startDate?: Date;
    endDate?: Date;
  }): Promise<ApiResponse<AttendanceRecord[]>> {
    try {
      let query = `
        SELECT 
          ar.*,
          u.username,
          u.name as user_name,
          ts.name as subject_name,
          ts.code as subject_code
        FROM attendance_records ar
        LEFT JOIN users u ON ar.user_id = u.id
        LEFT JOIN training_subjects ts ON ar.training_subject_id = ts.id
        WHERE 1=1
      `;
      
      const values: any[] = [];
      let paramCount = 1;

      if (filters?.userId) {
        query += ` AND ar.user_id = $${paramCount}`;
        values.push(filters.userId);
        paramCount++;
      }

      if (filters?.subjectId) {
        query += ` AND ar.training_subject_id = $${paramCount}`;
        values.push(filters.subjectId);
        paramCount++;
      }

      if (filters?.date) {
        query += ` AND ar.date = $${paramCount}`;
        values.push(filters.date);
        paramCount++;
      }

      if (filters?.startDate && filters?.endDate) {
        query += ` AND ar.date BETWEEN $${paramCount} AND $${paramCount + 1}`;
        values.push(filters.startDate, filters.endDate);
        paramCount += 2;
      }

      query += ` ORDER BY ar.date DESC, u.name ASC`;

      const result = await pool.query(query, values);
      
      return {
        success: true,
        data: result.rows
      };
    } catch (error) {
      console.error('출결 조회 오류:', error);
      return {
        success: false,
        message: '출결 조회 중 오류가 발생했습니다.'
      };
    }
  }

  // 출결 통계
  static async getAttendanceStats(filters?: {
    userId?: number;
    subjectId?: number;
    startDate?: Date;
    endDate?: Date;
  }): Promise<ApiResponse<any>> {
    try {
      let query = `
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN status = 'present' THEN 1 END) as present_count,
          COUNT(CASE WHEN status = 'absent' THEN 1 END) as absent_count,
          COUNT(CASE WHEN status = 'late' THEN 1 END) as late_count,
          ROUND(
            (COUNT(CASE WHEN status = 'present' THEN 1 END) * 100.0 / COUNT(*)), 2
          ) as attendance_rate
        FROM attendance_records ar
        WHERE 1=1
      `;
      
      const values: any[] = [];
      let paramCount = 1;

      if (filters?.userId) {
        query += ` AND ar.user_id = $${paramCount}`;
        values.push(filters.userId);
        paramCount++;
      }

      if (filters?.subjectId) {
        query += ` AND ar.training_subject_id = $${paramCount}`;
        values.push(filters.subjectId);
        paramCount++;
      }

      if (filters?.startDate && filters?.endDate) {
        query += ` AND ar.date BETWEEN $${paramCount} AND $${paramCount + 1}`;
        values.push(filters.startDate, filters.endDate);
        paramCount += 2;
      }

      const result = await pool.query(query, values);
      
      return {
        success: true,
        data: result.rows[0] || {
          total: 0,
          present_count: 0,
          absent_count: 0,
          late_count: 0,
          attendance_rate: 0
        }
      };
    } catch (error) {
      console.error('출결 통계 조회 오류:', error);
      return {
        success: false,
        message: '출결 통계 조회 중 오류가 발생했습니다.'
      };
    }
  }

  // 출결 삭제
  static async deleteAttendance(id: number): Promise<ApiResponse<boolean>> {
    try {
      const query = 'DELETE FROM attendance_records WHERE id = $1';
      const result = await pool.query(query, [id]);

      if (result.rowCount === 0) {
        return {
          success: false,
          message: '출결 기록을 찾을 수 없습니다.'
        };
      }

      return {
        success: true,
        data: true
      };
    } catch (error) {
      console.error('출결 삭제 오류:', error);
      return {
        success: false,
        message: '출결 삭제 중 오류가 발생했습니다.'
      };
    }
  }

  // 일별 출결 현황
  static async getDailyAttendance(date: Date, subjectId?: number): Promise<ApiResponse<any[]>> {
    try {
      let query = `
        SELECT 
          u.id as user_id,
          u.username,
          u.name,
          ar.status,
          ar.notes,
          ar.id as attendance_id
        FROM users u
        LEFT JOIN attendance_records ar ON u.id = ar.user_id AND ar.date = $1
      `;
      
      const values: any[] = [date];
      let paramCount = 2;

      if (subjectId) {
        query += ` AND ar.training_subject_id = $${paramCount}`;
        values.push(subjectId);
        paramCount++;
      }

      query += ` WHERE u.role IN ('student', 'instructor') AND u.is_active = true`;
      query += ` ORDER BY u.name ASC`;

      const result = await pool.query(query, values);
      
      return {
        success: true,
        data: result.rows
      };
    } catch (error) {
      console.error('일별 출결 조회 오류:', error);
      return {
        success: false,
        message: '일별 출결 조회 중 오류가 발생했습니다.'
      };
    }
  }
}
