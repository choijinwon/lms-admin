import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  Chip,
} from '@mui/material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { 
  EventNote as EventNoteIcon,
  CheckCircle as PresentIcon,
  Cancel as AbsentIcon,
  Schedule as LateIcon 
} from '@mui/icons-material';

import { AttendanceService } from '../services/attendanceService';
import { AttendanceRecord } from '../types';

interface AttendanceManagementProps {
  showNotification: (message: string, severity?: 'success' | 'error' | 'warning' | 'info') => void;
}

const AttendanceManagement: React.FC<AttendanceManagementProps> = ({ showNotification }) => {
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    present_count: 0,
    absent_count: 0,
    late_count: 0,
    attendance_rate: 0
  });

  // 출결 기록 로드
  const loadAttendanceRecords = async () => {
    try {
      setLoading(true);
      const response = await AttendanceService.getAttendanceRecords();
      
      if (response.success && response.data) {
        setAttendanceRecords(response.data);
      } else {
        showNotification('출결 기록을 불러오는데 실패했습니다.', 'error');
      }
    } catch (error) {
      console.error('출결 기록 로드 오류:', error);
      showNotification('출결 기록을 불러오는 중 오류가 발생했습니다.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // 출결 통계 로드
  const loadStats = async () => {
    try {
      const response = await AttendanceService.getAttendanceStats();
      
      if (response.success && response.data) {
        setStats(response.data);
      }
    } catch (error) {
      console.error('출결 통계 로드 오류:', error);
    }
  };

  useEffect(() => {
    loadAttendanceRecords();
    loadStats();
  }, []);

  // 컬럼 정의
  const columns: GridColDef[] = [
    { field: 'id', headerName: 'ID', width: 70 },
    { field: 'user_name', headerName: '이름', width: 120 },
    { field: 'subject_name', headerName: '훈련학목', width: 200 },
    { field: 'date', headerName: '날짜', width: 120,
      valueFormatter: (params) => {
        if (params.value) {
          return new Date(params.value).toLocaleDateString('ko-KR');
        }
        return '';
      },
    },
    {
      field: 'status',
      headerName: '출결 상태',
      width: 120,
      renderCell: (params) => {
        const statusConfig = {
          present: { label: '출석', color: 'success', icon: <PresentIcon /> },
          absent: { label: '결석', color: 'error', icon: <AbsentIcon /> },
          late: { label: '지각', color: 'warning', icon: <LateIcon /> },
        };
        
        const config = statusConfig[params.value as keyof typeof statusConfig];
        
        return (
          <Chip
            icon={config.icon}
            label={config.label}
            color={config.color as any}
            size="small"
          />
        );
      },
    },
    { field: 'notes', headerName: '비고', width: 200 },
  ];

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1">
          출결 관리
        </Typography>
        <Button
          variant="contained"
          startIcon={<EventNoteIcon />}
          onClick={() => {
            showNotification('출결 등록 기능은 구현 중입니다.', 'info');
          }}
        >
          출결 등록
        </Button>
      </Box>

      {/* 출결 통계 카드 */}
      <Grid container spacing={3} mb={3}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1}>
                <EventNoteIcon color="primary" />
                <Box>
                  <Typography variant="h6">{stats.total}</Typography>
                  <Typography color="text.secondary" variant="body2">
                    전체 기록
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1}>
                <PresentIcon color="success" />
                <Box>
                  <Typography variant="h6">{stats.present_count}</Typography>
                  <Typography color="text.secondary" variant="body2">
                    출석
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1}>
                <AbsentIcon color="error" />
                <Box>
                  <Typography variant="h6">{stats.absent_count}</Typography>
                  <Typography color="text.secondary" variant="body2">
                    결석
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1}>
                <LateIcon color="warning" />
                <Box>
                  <Typography variant="h6">{stats.attendance_rate}%</Typography>
                  <Typography color="text.secondary" variant="body2">
                    출석률
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 출결 기록 테이블 */}
      <Paper sx={{ height: 600, width: '100%' }}>
        <DataGrid
          rows={attendanceRecords}
          columns={columns}
          loading={loading}
          pageSizeOptions={[10, 25, 50]}
          initialState={{
            pagination: {
              paginationModel: { page: 0, pageSize: 10 },
            },
          }}
          checkboxSelection={false}
          disableRowSelectionOnClick
        />
      </Paper>
    </Box>
  );
};

export default AttendanceManagement;
