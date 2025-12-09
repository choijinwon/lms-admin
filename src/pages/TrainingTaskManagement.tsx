import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Typography,
  Divider,
  Chip,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
} from '@mui/icons-material';

import { TrainingTaskService } from '../services/trainingTaskService';
import { TrainingTask, TrainingTaskFormData } from '../types';
import DataTable, { Column } from '../components/DataTable';

interface TrainingTaskManagementProps {
  showNotification: (message: string, severity?: 'success' | 'error' | 'warning' | 'info') => void;
}

const TrainingTaskManagement: React.FC<TrainingTaskManagementProps> = ({ showNotification }) => {
  const [tasks, setTasks] = useState<TrainingTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TrainingTask | null>(null);
  const [viewingTask, setViewingTask] = useState<TrainingTask | null>(null);
  const [formData, setFormData] = useState<TrainingTaskFormData>({
    task_code: '',
    ssn_code: '',
    task: '',
    station: '',
    period: '',
    instructor: '',
    student: '',
    status: 'ready',
    date: '',
  });
  const [filteredTasks, setFilteredTasks] = useState<TrainingTask[]>([]);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  // 훈련 작업 목록 로드
  const loadTasks = async () => {
    try {
      setLoading(true);
      const response = await TrainingTaskService.getTrainingTasks();
      
      if (response.success && response.data) {
        setTasks(response.data);
        setFilteredTasks(response.data);
      } else {
        showNotification('훈련 작업 목록을 불러오는데 실패했습니다.', 'error');
      }
    } catch (error) {
      console.error('훈련 작업 목록 로드 오류:', error);
      showNotification('훈련 작업 목록을 불러오는 중 오류가 발생했습니다.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  // 필터링된 훈련 작업 목록
  useEffect(() => {
    let filtered = [...tasks];

    if (statusFilter) {
      filtered = filtered.filter((task) => task.status === statusFilter);
    }

    if (searchText) {
      const searchLower = searchText.toLowerCase();
      filtered = filtered.filter(
        (task) =>
          task.task_code?.toLowerCase().includes(searchLower) ||
          task.ssn_code?.toLowerCase().includes(searchLower) ||
          task.task?.toLowerCase().includes(searchLower) ||
          task.station?.toLowerCase().includes(searchLower) ||
          task.instructor?.toLowerCase().includes(searchLower) ||
          task.student?.toLowerCase().includes(searchLower)
      );
    }

    setFilteredTasks(filtered);
  }, [tasks, statusFilter, searchText]);

  // 폼 데이터 변경 핸들러
  const handleInputChange = (field: keyof TrainingTaskFormData) => (
    event: React.ChangeEvent<HTMLInputElement | { value: unknown }>
  ) => {
    const value = event.target.value;
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // 다이얼로그 열기
  const handleOpenDialog = (task?: TrainingTask) => {
    if (task) {
      setEditingTask(task);
      setFormData({
        task_code: task.task_code,
        ssn_code: task.ssn_code,
        task: task.task,
        station: task.station,
        period: task.period,
        instructor: task.instructor,
        student: task.student,
        status: task.status,
        date: task.date,
      });
    } else {
      setEditingTask(null);
      setFormData({
        task_code: '',
        ssn_code: '',
        task: '',
        station: '',
        period: '',
        instructor: '',
        student: '',
        status: 'ready',
        date: '',
      });
    }
    setDialogOpen(true);
  };

  // 다이얼로그 닫기
  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingTask(null);
  };

  // 상세 보기 다이얼로그 열기
  const handleOpenDetailDialog = (task: TrainingTask) => {
    setViewingTask(task);
    setDetailDialogOpen(true);
  };

  // 상세 보기 다이얼로그 닫기
  const handleCloseDetailDialog = () => {
    setDetailDialogOpen(false);
    setViewingTask(null);
  };

  // 훈련 작업 저장
  const handleSaveTask = async () => {
    if (!formData.task_code.trim() || !formData.ssn_code.trim() || !formData.task.trim()) {
      showNotification('작업 코드, SSN 코드, 작업명을 모두 입력해주세요.', 'warning');
      return;
    }

    try {
      let response;
      
      if (editingTask) {
        response = await TrainingTaskService.updateTrainingTask(editingTask.id, formData);
      } else {
        response = await TrainingTaskService.addTrainingTask(formData);
      }

      if (response.success) {
        showNotification(
          editingTask ? '훈련 작업이 수정되었습니다.' : '훈련 작업이 추가되었습니다.',
          'success'
        );
        handleCloseDialog();
        loadTasks();
      } else {
        showNotification(response.message || '저장에 실패했습니다.', 'error');
      }
    } catch (error) {
      console.error('훈련 작업 저장 오류:', error);
      showNotification('저장 중 오류가 발생했습니다.', 'error');
    }
  };

  // 훈련 작업 삭제
  const handleDeleteTask = async (task: TrainingTask) => {
    if (window.confirm(`정말로 작업 코드 "${task.task_code}" 훈련 작업을 삭제하시겠습니까?`)) {
      try {
        const response = await TrainingTaskService.deleteTrainingTask(task.id);
        
        if (response.success) {
          showNotification('훈련 작업이 삭제되었습니다.', 'success');
          loadTasks();
        } else {
          showNotification(response.message || '삭제에 실패했습니다.', 'error');
        }
      } catch (error) {
        console.error('훈련 작업 삭제 오류:', error);
        showNotification('삭제 중 오류가 발생했습니다.', 'error');
      }
    }
  };

  // 상태 레이블 및 스타일
  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'ready': return 'Ready';
      case 'in-use': return 'In Use';
      case 'complete': return 'Complete';
      default: return status;
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'ready': return 'status-ready';
      case 'in-use': return 'status-in-use';
      case 'complete': return 'status-complete';
      default: return 'status-ready';
    }
  };

  // 컬럼 정의 (84vw 기준, 제공된 값들을 비율로 조정)
  // 원래 값: 9.24, 9.24, 18.48, 7.56, 7.56, 10.92, 10.92, 7.56, 6.72, 8.4 (합계: 95.6vw)
  // 84vw 기준으로 비율 조정: 각 값을 95.6으로 나누어 비율 계산
  const columns: Column<TrainingTask>[] = useMemo(
    () => [
      {
        key: 'task_code',
        label: 'Task Code',
        width: 'calc(84vw * 0.09665)',
        align: 'center',
        sortable: true,
      },
      {
        key: 'ssn_code',
        label: 'SSN Code',
        width: 'calc(84vw * 0.09665)',
        align: 'center',
        sortable: true,
      },
      {
        key: 'task',
        label: 'Task',
        width: 'calc(84vw * 0.19331)',
        align: 'center',
        sortable: true,
      },
      {
        key: 'station',
        label: 'Station',
        width: 'calc(84vw * 0.07908)',
        align: 'center',
        sortable: true,
      },
      {
        key: 'period',
        label: 'Period',
        width: 'calc(84vw * 0.07908)',
        align: 'center',
        sortable: true,
      },
      {
        key: 'instructor',
        label: 'Instructor',
        width: 'calc(84vw * 0.11423)',
        align: 'center',
        sortable: true,
      },
      {
        key: 'student',
        label: 'Student',
        width: 'calc(84vw * 0.11423)',
        align: 'center',
        sortable: true,
      },
      {
        key: 'status',
        label: 'Status',
        width: 'calc(84vw * 0.07908)',
        align: 'center',
        sortable: true,
        render: (value: string) => (
          <span className={`status-chip ${getStatusClass(value)}`}>
            {getStatusLabel(value)}
          </span>
        ),
      },
      {
        key: 'date',
        label: 'Date',
        width: 'calc(84vw * 0.07029)',
        align: 'center',
        sortable: true,
      },
      {
        key: 'actions',
        label: '작업',
        width: 'calc(84vw * 0.09658)',
        align: 'center',
        sortable: false,
        render: (_: any, row: TrainingTask) => (
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-start', alignItems: 'flex-start' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenDetailDialog(row);
              }}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '4px 8px',
                borderRadius: '4px',
                display: 'flex',
                alignItems: 'flex-start',
                color: '#00348a',
              }}
              title="상세 보기"
            >
              <VisibilityIcon style={{ fontSize: '20px' }} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenDialog(row);
              }}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '4px 8px',
                borderRadius: '4px',
                display: 'flex',
                alignItems: 'flex-start',
                color: '#00348a',
              }}
              title="수정"
            >
              <EditIcon style={{ fontSize: '20px' }} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteTask(row);
              }}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '4px 8px',
                borderRadius: '4px',
                display: 'flex',
                alignItems: 'flex-start',
                color: '#d32f2f',
              }}
              title="삭제"
            >
              <DeleteIcon style={{ fontSize: '20px' }} />
            </button>
          </div>
        ),
      },
    ],
    []
  );

  const filterOptions = [
    { label: '전체', value: '' },
    { label: 'Ready', value: 'ready' },
    { label: 'In Use', value: 'in-use' },
    { label: 'Complete', value: 'complete' },
  ];

  return (
    <Box sx={{ padding: 0, width: '100%' }}>
      <Box display="flex" justifyContent="flex-end" alignItems="center" mb={2} sx={{ padding: '20px 20px 0 20px' }}>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          sx={{
            backgroundColor: '#00348a',
            '&:hover': {
              backgroundColor: '#002a6e',
            },
          }}
        >
          훈련 작업 추가
        </Button>
      </Box>

      <DataTable
        title="훈련항목 리스트"
        data={filteredTasks}
        columns={columns}
        loading={loading}
        filterOptions={filterOptions}
        onFilterChange={(filter: string) => setStatusFilter(filter)}
        onSearchChange={(search: string) => setSearchText(search)}
        onReset={() => {
          setStatusFilter('');
          setSearchText('');
        }}
        pageSize={10}
        defaultSortColumn="date"
        defaultSortDirection="desc"
      />

      {/* 훈련 작업 추가/수정 다이얼로그 */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingTask ? '훈련 작업 수정' : '훈련 작업 추가'}
        </DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={2} mt={1}>
            <Box display="flex" gap={2}>
              <TextField
                fullWidth
                label="Task Code"
                value={formData.task_code}
                onChange={handleInputChange('task_code')}
                required
                disabled={!!editingTask}
              />
              <TextField
                fullWidth
                label="SSN Code"
                value={formData.ssn_code}
                onChange={handleInputChange('ssn_code')}
                required
              />
            </Box>
            
            <TextField
              fullWidth
              label="Task"
              value={formData.task}
              onChange={handleInputChange('task')}
              required
              multiline
              rows={2}
            />
            
            <Box display="flex" gap={2}>
              <TextField
                fullWidth
                label="Station"
                value={formData.station}
                onChange={handleInputChange('station')}
                required
              />
              <TextField
                fullWidth
                label="Period"
                value={formData.period}
                onChange={handleInputChange('period')}
                required
              />
            </Box>
            
            <TextField
              fullWidth
              label="Instructor"
              value={formData.instructor}
              onChange={handleInputChange('instructor')}
              required
            />
            
            <TextField
              fullWidth
              label="Student"
              value={formData.student}
              onChange={handleInputChange('student')}
              required
            />
            
            <Box display="flex" gap={2}>
              <FormControl fullWidth>
                <InputLabel>Status</InputLabel>
                <Select
                  value={formData.status}
                  label="Status"
                  onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                >
                  <MenuItem value="ready">Ready</MenuItem>
                  <MenuItem value="in-use">In Use</MenuItem>
                  <MenuItem value="complete">Complete</MenuItem>
                </Select>
              </FormControl>
              <TextField
                fullWidth
                label="Date"
                type="date"
                value={formData.date}
                onChange={handleInputChange('date')}
                InputLabelProps={{
                  shrink: true,
                }}
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>취소</Button>
          <Button onClick={handleSaveTask} variant="contained">
            {editingTask ? '수정' : '추가'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* 훈련 작업 상세 보기 다이얼로그 */}
      <Dialog open={detailDialogOpen} onClose={handleCloseDetailDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          훈련 작업 상세 정보
        </DialogTitle>
        <DialogContent>
          {viewingTask && (
            <Box display="flex" flexDirection="column" gap={3} mt={1}>
              <Box display="flex" gap={4}>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    Task Code
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 500 }}>
                    {viewingTask.task_code}
                  </Typography>
                </Box>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    SSN Code
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 500 }}>
                    {viewingTask.ssn_code}
                  </Typography>
                </Box>
              </Box>

              <Divider />

              <Box>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Task
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  {viewingTask.task}
                </Typography>
              </Box>

              <Divider />

              <Box display="flex" gap={4}>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    Station
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 500 }}>
                    {viewingTask.station}
                  </Typography>
                </Box>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    Period
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 500 }}>
                    {viewingTask.period}
                  </Typography>
                </Box>
              </Box>

              <Divider />

              <Box>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Instructor
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  {viewingTask.instructor}
                </Typography>
              </Box>

              <Divider />

              <Box>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Student
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  {viewingTask.student}
                </Typography>
              </Box>

              <Divider />

              <Box display="flex" gap={4}>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    Status
                  </Typography>
                  <Chip
                    label={getStatusLabel(viewingTask.status)}
                    className={getStatusClass(viewingTask.status)}
                    sx={{
                      backgroundColor: viewingTask.status === 'ready' ? '#ebebeb' :
                                      viewingTask.status === 'in-use' ? '#fee8aa' : '#bfcee6',
                      color: viewingTask.status === 'ready' ? '#6e6e6e' :
                             viewingTask.status === 'in-use' ? '#a08026' : '#00348a',
                      fontWeight: 600,
                    }}
                  />
                </Box>
                <Box flex={1}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    Date
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 500 }}>
                    {viewingTask.date || '-'}
                  </Typography>
                </Box>
              </Box>

              {viewingTask.created_at && (
                <>
                  <Divider />
                  <Box display="flex" gap={4}>
                    <Box flex={1}>
                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                        생성일
                      </Typography>
                      <Typography variant="body1">
                        {new Date(viewingTask.created_at).toLocaleString('ko-KR')}
                      </Typography>
                    </Box>
                    {viewingTask.updated_at && (
                      <Box flex={1}>
                        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                          수정일
                        </Typography>
                        <Typography variant="body1">
                          {new Date(viewingTask.updated_at).toLocaleString('ko-KR')}
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDetailDialog}>닫기</Button>
          {viewingTask && (
            <Button
              onClick={() => {
                handleCloseDetailDialog();
                handleOpenDialog(viewingTask);
              }}
              variant="contained"
              startIcon={<EditIcon />}
            >
              수정
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default TrainingTaskManagement;

