import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Switch,
  SelectChangeEvent,
  Typography,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';

import { UserService } from '../services/userService';
import { User } from '../types';
import DataTable, { Column } from '../components/DataTable';

interface UserManagementProps {
  showNotification: (message: string, severity?: 'success' | 'error' | 'warning' | 'info') => void;
}

interface UserFormData {
  username: string;
  password: string;
  role: 'admin' | 'instructor' | 'student';
  email: string;
  name: string;
  is_active: boolean;
}

const UserManagement: React.FC<UserManagementProps> = ({ showNotification }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedRole, setSelectedRole] = useState<User['role']>('student');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState<UserFormData>({
    username: '',
    password: '',
    role: 'admin',
    email: '',
    name: '',
    is_active: true,
  });
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [searchText, setSearchText] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');

  // 사용자 목록 로드
  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await UserService.getUsers();
      
      if (response.success && response.data) {
        setUsers(response.data);
        setFilteredUsers(response.data);
      } else {
        showNotification('사용자 목록을 불러오는데 실패했습니다.', 'error');
      }
    } catch (error) {
      console.error('사용자 목록 로드 오류:', error);
      showNotification('사용자 목록을 불러오는 중 오류가 발생했습니다.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // 필터링된 사용자 목록 (관리자만)
  useEffect(() => {
    const filtered = users.filter((user) => user.role === 'admin');
    setFilteredUsers(filtered);
  }, [users]);

  // 폼 데이터 변경 핸들러
  const handleInputChange = (field: keyof UserFormData) => (
    event: React.ChangeEvent<HTMLInputElement | { value: unknown }>
  ) => {
    const value = event.target.value;
    setFormData(prev => ({
      ...prev,
      [field]: field === 'is_active' ? (event.target as HTMLInputElement).checked : value
    }));
  };

  // Select 컴포넌트용 핸들러
  const handleSelectChange = (field: keyof UserFormData) => (
    event: SelectChangeEvent<string>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
  };

  // 다이얼로그 열기
  const handleOpenDialog = (user?: User) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        username: user.username,
        password: '',
        role: user.role,
        email: user.email || '',
        name: user.name || '',
        is_active: user.is_active,
      });
    } else {
      setEditingUser(null);
      setFormData({
        username: '',
        password: '',
        role: 'admin',
        email: '',
        name: '',
        is_active: true,
      });
    }
    setDialogOpen(true);
  };

  // 다이얼로그 닫기
  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingUser(null);
    setFormData({
      username: '',
      password: '',
      role: 'admin',
      email: '',
      name: '',
      is_active: true,
    });
  };

  // 사용자 저장
  const handleSaveUser = async () => {
    if (!formData.username.trim()) {
      showNotification('사용자명을 입력해주세요.', 'warning');
      return;
    }

    if (!editingUser && !formData.password.trim()) {
      showNotification('비밀번호를 입력해주세요.', 'warning');
      return;
    }

    try {
      let response;
      
      if (editingUser) {
        // 수정
        const updateData: Partial<User> = {
          username: formData.username,
          role: formData.role,
          email: formData.email,
          name: formData.name,
          is_active: formData.is_active,
        };
        
        if (formData.password.trim()) {
          updateData.password = formData.password;
        }
        
        response = await UserService.updateUser(editingUser.id, updateData);
      } else {
        // 추가
        response = await UserService.addUser({
          username: formData.username,
          password: formData.password,
          role: formData.role,
          email: formData.email || undefined,
          name: formData.name || undefined,
          is_active: formData.is_active,
        });
      }

      if (response.success) {
        showNotification(
          editingUser ? '사용자가 수정되었습니다.' : '사용자가 추가되었습니다.',
          'success'
        );
        handleCloseDialog();
        loadUsers();
      } else {
        console.error('사용자 저장 실패 응답:', response);
        showNotification(response.message || '저장에 실패했습니다.', 'error');
      }
    } catch (error) {
      console.error('사용자 저장 오류:', error);
      showNotification('저장 중 오류가 발생했습니다.', 'error');
    }
  };

  // 사용자 삭제
  const handleDeleteUser = async (user: User) => {
    if (window.confirm(`정말로 "${user.username}" 사용자를 삭제하시겠습니까?`)) {
      try {
        const response = await UserService.deleteUser(user.id);
        
        if (response.success) {
          showNotification('사용자가 삭제되었습니다.', 'success');
          loadUsers();
        } else {
          showNotification(response.message || '삭제에 실패했습니다.', 'error');
        }
      } catch (error) {
        console.error('사용자 삭제 오류:', error);
        showNotification('삭제 중 오류가 발생했습니다.', 'error');
      }
    }
  };

  // 역할 변경
  const handleRoleChange = async (user: User, newRole: User['role']) => {
    try {
      const response = await UserService.updateUserRole(user.id, newRole);
      
      if (response.success) {
        showNotification('사용자 권한이 변경되었습니다.', 'success');
        loadUsers();
      } else {
        showNotification(response.message || '권한 변경에 실패했습니다.', 'error');
      }
    } catch (error) {
      console.error('권한 변경 오류:', error);
      showNotification('권한 변경 중 오류가 발생했습니다.', 'error');
    }
  };

  // 컬럼 정의 (84vw 기준)
  const columns: Column<User>[] = useMemo(
    () => [
      {
        key: 'id',
        label: 'ID',
        width: 'calc(84vw * 0.05)',
        align: 'center',
        sortable: true,
      },
      {
        key: 'username',
        label: '사용자명',
        width: 'calc(84vw * 0.12)',
        align: 'center',
        sortable: true,
      },
      {
        key: 'name',
        label: '이름',
        width: 'calc(84vw * 0.12)',
        align: 'center',
        sortable: true,
      },
      {
        key: 'email',
        label: '이메일',
        width: 'calc(84vw * 0.18)',
        align: 'center',
        sortable: true,
      },
      {
        key: 'role',
        label: '역할',
        width: 'calc(84vw * 0.08)',
        align: 'center',
        sortable: true,
        render: (value: string) => {
          const roleLabels: Record<string, string> = {
            admin: '관리자',
            instructor: '강사',
            student: '학생',
          };
          return (
            <span className="status-chip" style={{ backgroundColor: '#bfcee6', color: '#00348a' }}>
              {roleLabels[value] || value}
            </span>
          );
        },
      },
      {
        key: 'is_active',
        label: '상태',
        width: 'calc(84vw * 0.08)',
        align: 'center',
        sortable: true,
        render: (value: boolean) => (
          <span
            className={`status-chip ${value ? 'status-active' : 'status-inactive'}`}
          >
            {value ? '활성' : '비활성'}
          </span>
        ),
      },
      {
        key: 'created_at',
        label: '생성일',
        width: 'calc(84vw * 0.12)',
        align: 'center',
        sortable: true,
        render: (value: Date | string) => {
          if (value) {
            return new Date(value).toLocaleDateString('ko-KR');
          }
          return '';
        },
      },
      {
        key: 'actions',
        label: '작업',
        width: 'calc(84vw * 0.15)',
        align: 'center',
        sortable: false,
        render: (_: any, row: User) => (
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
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
                alignItems: 'center',
                color: '#00348a',
              }}
              title="수정"
            >
              <EditIcon style={{ fontSize: '20px' }} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteUser(row);
              }}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '4px 8px',
                borderRadius: '4px',
                display: 'flex',
                alignItems: 'center',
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
          사용자 추가
        </Button>
      </Box>

      <DataTable
        title="사용자 관리"
        data={filteredUsers}
        columns={columns}
        loading={loading}
        filterOptions={undefined}
        showSearch={false}
        showDateFilter={false}
        onReset={() => {}}
        pageSize={10}
      />

      {/* 역할 변경 다이얼로그 */}
      <Dialog open={roleDialogOpen} onClose={() => setRoleDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>사용자 권한 변경</DialogTitle>
        <DialogContent>
          <Box mt={2}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              사용자: <strong>{selectedUser?.username}</strong> ({selectedUser?.name})
            </Typography>
            <FormControl fullWidth sx={{ mt: 2 }}>
              <InputLabel>역할</InputLabel>
              <Select
                value={selectedRole}
                label="역할"
                onChange={(e) => {
                  setSelectedRole(e.target.value as User['role']);
                }}
                disabled
              >
                <MenuItem value="admin">관리자</MenuItem>
              </Select>
            </FormControl>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              * 역할은 관리자만 설정할 수 있습니다.
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRoleDialogOpen(false)}>취소</Button>
          <Button 
            onClick={() => {
              if (selectedUser && selectedRole !== selectedUser.role) {
                handleRoleChange(selectedUser, selectedRole);
              }
              setRoleDialogOpen(false);
            }} 
            variant="contained"
          >
            변경
          </Button>
        </DialogActions>
      </Dialog>

      {/* 사용자 추가/수정 다이얼로그 */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingUser ? '사용자 수정' : '사용자 추가'}
        </DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={2} mt={1}>
            <TextField
              fullWidth
              label="사용자명"
              value={formData.username}
              onChange={handleInputChange('username')}
              required
            />
            
            <TextField
              fullWidth
              label={editingUser ? '새 비밀번호 (변경시에만)' : '비밀번호'}
              type="password"
              value={formData.password}
              onChange={handleInputChange('password')}
              required={!editingUser}
            />
            
            <TextField
              fullWidth
              label="이름"
              value={formData.name}
              onChange={handleInputChange('name')}
            />
            
            <TextField
              fullWidth
              label="이메일"
              type="email"
              value={formData.email}
              onChange={handleInputChange('email')}
            />
            
            <FormControl fullWidth>
              <InputLabel>역할</InputLabel>
              <Select
                value={formData.role}
                label="역할"
                onChange={handleSelectChange('role')}
                disabled={!editingUser}
              >
                <MenuItem value="admin">관리자</MenuItem>
              </Select>
            </FormControl>
            {!editingUser && (
              <Typography variant="caption" color="text.secondary">
                * 새 사용자는 관리자 역할로만 등록됩니다.
              </Typography>
            )}
            
            <FormControlLabel
              control={
                <Switch
                  checked={formData.is_active}
                  onChange={handleInputChange('is_active')}
                />
              }
              label="활성 상태"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>취소</Button>
          <Button onClick={handleSaveUser} variant="contained">
            {editingUser ? '수정' : '추가'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default UserManagement;
