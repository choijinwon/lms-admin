import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// 서비스 워커 관련 경고 방지 (Electron 앱에서는 서비스 워커가 필요 없음)
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  // 모든 서비스 워커 등록 해제
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    registrations.forEach((registration) => {
      registration.unregister().catch(() => {
        // 무시 (이미 해제된 경우)
      });
    });
  }).catch(() => {
    // 무시
  });
  
  // 서비스 워커 컨트롤러가 있으면 해제
  if (navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' });
  }
  
  // 서비스 워커 메시지 리스너 제거
  navigator.serviceWorker.addEventListener('message', () => {
    // 무시
  });
}

// Chrome 확장 프로그램 메시지 에러 무시
if (typeof window !== 'undefined') {
  const win = window as any;
  if (win.chrome && win.chrome.runtime && win.chrome.runtime.onMessage) {
    try {
      win.chrome.runtime.onMessage.addListener((
        message: any,
        sender: any,
        sendResponse: any
      ) => {
        // 확장 프로그램 메시지를 무시하지만 에러를 발생시키지 않음
        // 비동기 응답이 필요한 경우를 위해 true 반환
        return true;
      });
    } catch (error) {
      // 무시 (이미 리스너가 있거나 다른 문제)
    }
  }
}

// 전역 에러 핸들러로 Chrome 확장 프로그램 관련 에러 무시
if (typeof window !== 'undefined') {
  const originalError = window.console.error;
  window.console.error = (...args: any[]) => {
    const errorMessage = args.join(' ');
    
    // Chrome 확장 프로그램 관련 에러는 무시
    if (
      errorMessage.includes('runtime.lastError') ||
      errorMessage.includes('Could not establish connection') ||
      errorMessage.includes('message channel closed') ||
      errorMessage.includes('Receiving end does not exist')
    ) {
      // 에러를 무시하고 콘솔에 출력하지 않음
      return;
    }
    
    // 다른 에러는 정상적으로 출력
    originalError.apply(console, args);
  };
}

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
