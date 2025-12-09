import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  TextField,
  Button,
  Typography,
  Card,
  CardContent,
  Alert,
  InputAdornment,
  IconButton,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import LockIcon from '@mui/icons-material/Lock';
import PersonIcon from '@mui/icons-material/Person';

import { UserService } from '../services/userService';
import { LoginCredentials, User } from '../types';

interface LoginPageProps {
  onLogin: (user: User) => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [formData, setFormData] = useState<LoginCredentials>({
    username: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [isElectron, setIsElectron] = useState<boolean | null>(null);

  // Electron 환경 확인
  useEffect(() => {
    const checkElectron = async () => {
      const checkElectronEnvironment = (): boolean => {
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

      if (checkElectronEnvironment()) {
        setIsElectron(true);
        return;
      }

      const startTime = Date.now();
      while (Date.now() - startTime < 3000) {
        if (checkElectronEnvironment()) {
          setIsElectron(true);
          return;
        }
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      setIsElectron(false);
    };

    checkElectron();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error when user starts typing
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (!formData.username || !formData.password) {
      setError('ID와 비밀번호를 입력해주세요.');
      return;
    }

    setLoading(true);

    try {
      const response = await UserService.login(formData);

      if (response.success && response.data) {
        // 클라이언트 측에서도 역할 확인 (이중 체크)
        if (response.data.role !== 'admin') {
          setError('시스템 관리자만 로그인할 수 있습니다.');
          return;
        }
        onLogin(response.data);
      } else {
        setError(response.message || 'ID 또는 비밀번호가 일치하지 않습니다.');
      }
    } catch (err) {
      console.error('로그인 오류:', err);
      setError('ID 또는 비밀번호가 일치하지 않습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  const isFormValid = formData.username.trim() !== '' && formData.password.trim() !== '';

  return (
    <Box
      sx={{
        fontFamily: "'Pretendard', 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        backgroundImage: 'url(./img/login.png)',
        width: '100%',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* Background overlay */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.3)',
          zIndex: 0,
        }}
      />

      <Container
        maxWidth="sm"
        sx={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: '600px',
          padding: '20px',
        }}
      >
        {/* Header */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            marginBottom: '32px',
          }}
        >
      
   
        </Box>

        {/* Login Card */}
        <Card
          sx={{
            width: '100%',
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(10px)',
            borderRadius: '8px',
            padding: '32px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          }}
        >
          <CardContent sx={{ p: 0 }}>
            {/* Title Section */}
            <Box sx={{ marginBottom: '32px' }}>
              <Typography
                sx={{
                  fontSize: '28px',
                  fontWeight: 600,
                  lineHeight: '33px',
                  color: '#1a1a1a',
                  marginBottom: '4px',
                  fontFamily: "'Pretendard', 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
                }}
              >
                FA-50M VCBT
              </Typography>
              <Typography
                sx={{
                  fontSize: '18px',
                  fontWeight: 500,
                  lineHeight: '21px',
                  color: '#666666',
                  fontFamily: "'Pretendard', 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
                }}
              >
                Instructor Operating System
              </Typography>
            </Box>

            {/* Form */}
            <form onSubmit={handleSubmit}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* ID Field */}
                <Box>
                  <TextField
                    name="username"
                    placeholder="ID"
                    value={formData.username}
                    onChange={handleChange}
                    fullWidth
                    disabled={loading}
                    autoComplete="username"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        height: '56px',
                        borderRadius: '8px',
                        backgroundColor: '#ffffff',
                        paddingLeft: '48px',
                        '& fieldset': {
                          borderColor: '#d5dee9',
                        },
                        '&:hover fieldset': {
                          borderColor: '#d5dee9',
                        },
                        '&.Mui-focused fieldset': {
                          borderColor: '#00348a',
                        },
                      },
                      '& .MuiInputBase-input': {
                        fontFamily: "'Pretendard', 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
                        fontSize: '16px',
                        fontWeight: 500,
                        color: '#3e4f65',
                        '&::placeholder': {
                          color: '#3e4f65',
                          opacity: 1,
                        },
                      },
                    }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment
                          position="start"
                          sx={{
                            position: 'absolute',
                            left: '16px',
                            margin: 0,
                          }}
                        >
                          <PersonIcon
                            sx={{
                              width: '24px',
                              height: '24px',
                              color: '#3e4f65',
                            }}
                          />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Box>

                {/* Password Field */}
                <Box>
                  <TextField
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="PW"
                    value={formData.password}
                    onChange={handleChange}
                    fullWidth
                    disabled={loading}
                    autoComplete="current-password"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        height: '56px',
                        borderRadius: '8px',
                        backgroundColor: '#ffffff',
                        paddingLeft: '48px',
                        paddingRight: '48px',
                        '& fieldset': {
                          borderColor: '#d5dee9',
                        },
                        '&:hover fieldset': {
                          borderColor: '#d5dee9',
                        },
                        '&.Mui-focused fieldset': {
                          borderColor: '#00348a',
                        },
                      },
                      '& .MuiInputBase-input': {
                        fontFamily: "'Pretendard', 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
                        fontSize: '16px',
                        fontWeight: 500,
                        color: '#3e4f65',
                        '&::placeholder': {
                          color: '#3e4f65',
                          opacity: 1,
                        },
                      },
                    }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment
                          position="start"
                          sx={{
                            position: 'absolute',
                            left: '16px',
                            margin: 0,
                          }}
                        >
                          <LockIcon
                            sx={{
                              width: '24px',
                              height: '24px',
                              color: '#3e4f65',
                            }}
                          />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment
                          position="end"
                          sx={{
                            position: 'absolute',
                            right: '16px',
                            margin: 0,
                          }}
                        >
                          <IconButton
                            onClick={handleTogglePasswordVisibility}
                            edge="end"
                            disabled={loading}
                            sx={{
                              color: '#3e4f65',
                              padding: '4px',
                              '&:hover': {
                                color: '#00348a',
                                backgroundColor: 'transparent',
                              },
                            }}
                            aria-label="비밀번호 표시/숨김"
                          >
                            {showPassword ? (
                              <VisibilityOffIcon sx={{ width: '20px', height: '20px' }} />
                            ) : (
                              <VisibilityIcon sx={{ width: '20px', height: '20px' }} />
                            )}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                </Box>

                {/* Electron Info Alert */}
                {isElectron === false && (
                  <Alert
                    severity="info"
                    sx={{
                      borderRadius: '8px',
                      backgroundColor: 'rgba(33, 150, 243, 0.1)',
                      border: '1px solid #2196f3',
                      padding: '8px 12px',
                      fontSize: '12px',
                      color: '#1976d2',
                      fontFamily: "'Pretendard', 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
                      fontWeight: 400,
                      lineHeight: '12px',
                    }}
                  >
                    웹 브라우저 모드: API 서버가 실행 중이어야 합니다 (포트 3001)
                  </Alert>
                )}

                {/* Error Message */}
                {error && (
                  <Alert
                    severity="error"
                    sx={{
                      borderRadius: '8px',
                      backgroundColor: 'rgba(255, 71, 71, 0.2)',
                      border: '1px solid #d32f2f',
                      padding: '8px 12px',
                      marginBottom: '16px',
                      fontSize: '12px',
                      color: '#d32f2f',
                      fontFamily: "'Pretendard', 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
                      fontWeight: 400,
                      lineHeight: '12px',
                    }}
                  >
                    {error}
                  </Alert>
                )}

                {/* Login Button */}
                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  disabled={!isFormValid || loading}
                  sx={{
                    marginTop: '8px',
                    height: '48px',
                    borderRadius: '8px',
                    fontFamily: "'Pretendard', 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
                    fontSize: '16px',
                    fontWeight: 500,
                    textTransform: 'none',
                    backgroundColor: isFormValid ? '#00348a' : '#d7d7d7',
                    color: isFormValid ? '#ffffff' : '#778dab',
                    '&:hover': {
                      backgroundColor: isFormValid ? '#002d6f' : '#d7d7d7',
                    },
                    '&:disabled': {
                      backgroundColor: '#d7d7d7',
                      color: '#778dab',
                      cursor: 'not-allowed',
                    },
                    ...(loading && {
                      position: 'relative',
                      color: 'transparent',
                      '&::after': {
                        content: '""',
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: '20px',
                        height: '20px',
                        border: '2px solid #ffffff',
                        borderTopColor: 'transparent',
                        borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite',
                        '@keyframes spin': {
                          to: {
                            transform: 'translate(-50%, -50%) rotate(360deg)',
                          },
                        },
                      },
                    }),
                  }}
                >
                  {!loading && 'LOG IN'}
                </Button>
              </Box>
            </form>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
};

export default LoginPage;
