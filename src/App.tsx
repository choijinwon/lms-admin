import React, { useState, useEffect, useRef } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Box, Snackbar, Alert, CircularProgress, Typography } from '@mui/material';

// Components
import LoginPage from './pages/LoginPage';
import DashboardLayout from './components/layout/DashboardLayout';
import UserManagement from './pages/UserManagement';
import TrainingTaskManagement from './pages/TrainingTaskManagement';
import ContentManagement from './pages/ContentManagement';

// Services
import { initializeDatabase, testConnection, createUpdateTriggers } from './services/ipcDatabase';

// Types
import { User, NotificationState } from './types';

// Material-UI 테마 설정
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
      light: '#42a5f5',
      dark: '#1565c0',
    },
    secondary: {
      main: '#dc004e',
    },
    background: {
      default: '#f5f5f5',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: [
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
      '"Apple Color Emoji"',
      '"Segoe UI Emoji"',
      '"Segoe UI Symbol"',
    ].join(','),
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 600,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 8,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 12,
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8,
          },
        },
      },
    },
  },
});

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [initialized, setInitialized] = useState<boolean>(false); // 초기화 완료 플래그 추가
  const [notification, setNotification] = useState<NotificationState>({
    open: false,
    message: '',
    severity: 'info'
  });

  // 알림 표시 함수
  const showNotification = (message: string, severity: NotificationState['severity'] = 'info') => {
    setNotification({
      open: true,
      message,
      severity
    });
  };

  // 알림 닫기
  const handleCloseNotification = () => {
    setNotification(prev => ({ ...prev, open: false }));
  };

  // 로그인 처리
  const handleLogin = (userData: User) => {
    setUser(userData);
    setIsAuthenticated(true);
    showNotification(`${userData.name || userData.username}님, 환영합니다!`, 'success');
  };

  // 로그아웃 처리
  const handleLogout = () => {
    setUser(null);
    setIsAuthenticated(false);
    showNotification('로그아웃되었습니다.', 'info');
  };

  // Electron 환경 확인 헬퍼 (개선된 버전)
  const checkElectronEnvironment = (): boolean => {
    if (typeof window === 'undefined') {
      return false;
    }
    try {
      const win = window as any;
      // preload script를 통해 노출된 electronAPI 확인
      return win.electronAPI && win.electronAPI.db;
    } catch {
      return false;
    }
  };

  // Electron이 준비될 때까지 기다리는 함수
  const waitForElectron = async (maxWait = 5000): Promise<boolean> => {
    if (checkElectronEnvironment()) {
      return true;
    }
    
    const startTime = Date.now();
    while (Date.now() - startTime < maxWait) {
      if (checkElectronEnvironment()) {
        return true;
      }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    return false;
  };

  // 마운트 상태 추적을 위한 ref
  const mountedRef = useRef(true);
  
  // 앱 초기화
  useEffect(() => {
    // React.StrictMode에서 중복 실행 방지
    mountedRef.current = true;
    
    // 타임아웃 설정: 10초 후에도 로딩이 끝나지 않으면 강제로 해제
    const loadingTimeout = setTimeout(() => {
      if (mountedRef.current) {
        console.warn('⚠️ 로딩 타임아웃: 10초 후 강제로 로딩 상태 해제');
        setLoading(false);
      }
    }, 10000);
    
    const initializeApp = async () => {
      try {
        console.log('🔄 초기화 시작, 로딩 상태를 true로 설정');
        setLoading(true);
        
        // Electron 환경 확인 (대기 시간 포함)
        const isElectron = await waitForElectron();
        
        // 웹 브라우저와 Electron 모두에서 데이터베이스 초기화
        // 데이터베이스 연결 테스트
        const connected = await testConnection();
        
        if (!mountedRef.current) {
          clearTimeout(loadingTimeout);
          return;
        }
        
        if (connected) {
          // 데이터베이스 초기화
          try {
            console.log('📦 데이터베이스 초기화 시작...');
            await initializeDatabase();
            console.log('📦 데이터베이스 초기화 완료');
          } catch (initError) {
            console.error('❌ 데이터베이스 초기화 오류:', initError);
            // 초기화 실패해도 앱은 계속 실행
          }
          
          try {
            console.log('📦 트리거 생성 시작...');
            await createUpdateTriggers();
            console.log('📦 트리거 생성 완료');
          } catch (triggerError) {
            console.error('❌ 트리거 생성 오류:', triggerError);
            // 트리거 생성 실패해도 앱은 계속 실행
          }
          
          console.log('✅ 앱 초기화 완료');
          if (!isElectron) {
            console.log('🌐 웹 브라우저 모드: HTTP API를 통해 데이터베이스에 접근합니다.');
          }
        } else {
          console.warn('⚠️ 데이터베이스 연결에 실패했습니다.');
          if (!isElectron) {
            console.warn('⚠️ API 서버가 실행 중인지 확인하세요: http://localhost:3001/api/health');
          }
          showNotification('데이터베이스 연결에 실패했습니다. API 서버가 실행 중인지 확인하세요.', 'warning');
        }
      } catch (error) {
        if (!mountedRef.current) {
          console.log('⚠️ 컴포넌트가 언마운트되어 초기화 중단');
          return;
        }
        
        console.error('❌ 앱 초기화 오류:', error);
        if (error instanceof Error) {
          console.error('   오류 메시지:', error.message);
          console.error('   오류 스택:', error.stack);
        }
        // 모든 환경에서 오류 표시
        showNotification('앱 초기화 중 오류가 발생했습니다.', 'error');
      } finally {
        console.log('🔄 finally 블록 실행, mounted:', mountedRef.current);
        clearTimeout(loadingTimeout);
        if (mountedRef.current) {
          console.log('✅ 로딩 상태를 false로 설정');
          // 초기화 완료 플래그 설정
          setInitialized(true);
          // 즉시 업데이트
          setLoading(false);
          
          // React의 배치 업데이트를 우회하기 위해 requestAnimationFrame 사용
          requestAnimationFrame(() => {
            if (mountedRef.current) {
              console.log('✅ requestAnimationFrame에서 로딩 상태 업데이트');
              setLoading(false);
              setInitialized(true);
              // 추가 보장을 위해 한 번 더 시도
              setTimeout(() => {
                if (mountedRef.current) {
                  console.log('✅ setTimeout에서 로딩 상태 최종 확인');
                  setLoading(false);
                  setInitialized(true);
                }
              }, 100);
            }
          });
        } else {
          console.log('⚠️ 컴포넌트가 언마운트되어 로딩 상태 변경 취소');
        }
      }
    };

    initializeApp();
    
    return () => {
      mountedRef.current = false;
      clearTimeout(loadingTimeout);
    };
  }, []);

  // 로딩 상태 디버깅
  useEffect(() => {
    console.log('🔍 로딩 상태 변경:', loading);
    if (!loading) {
      console.log('✅ 로딩 상태가 false로 변경됨, 메인 앱 렌더링 준비 완료');
    }
  }, [loading]);

  // 로딩 상태가 true이고 초기화가 완료되지 않았을 때만 스피너 표시
  if (loading && !initialized) {
    console.log('🔄 로딩 스피너 렌더링 중... (loading:', loading, ', initialized:', initialized, ')');
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box
          display="flex"
          flexDirection="column"
          justifyContent="center"
          alignItems="center"
          minHeight="100vh"
          bgcolor="background.default"
        >
          <CircularProgress size={48} sx={{ mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            앱을 초기화하는 중...
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Electron 환경을 확인하고 있습니다
          </Typography>
        </Box>
      </ThemeProvider>
    );
  }
  
  console.log('✅ 로딩 완료, 메인 앱 렌더링 (loading:', loading, ')');

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Box sx={{ display: 'flex', minHeight: '100vh' }}>
          {!isAuthenticated ? (
            <Routes>
              <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          ) : (
            <DashboardLayout user={user} onLogout={handleLogout}>
              <Routes>
                <Route path="/" element={<Navigate to="/users" replace />} />
                <Route path="/users" element={<UserManagement showNotification={showNotification} />} />
                <Route path="/tasks" element={<TrainingTaskManagement showNotification={showNotification} />} />
                <Route path="/content" element={<ContentManagement showNotification={showNotification} />} />
                <Route path="/login" element={<Navigate to="/users" replace />} />
                <Route path="*" element={<Navigate to="/users" replace />} />
              </Routes>
            </DashboardLayout>
          )}
        </Box>

        {/* 전역 알림 */}
        <Snackbar
          open={notification.open}
          autoHideDuration={4000}
          onClose={handleCloseNotification}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <Alert
            onClose={handleCloseNotification}
            severity={notification.severity}
            variant="filled"
            sx={{ width: '100%' }}
          >
            {notification.message}
          </Alert>
        </Snackbar>
      </Router>
    </ThemeProvider>
  );
}

export default App;
