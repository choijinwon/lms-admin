/**
 * 데이터베이스 초기화 스크립트
 * Node.js 환경에서 실행하여 데이터베이스와 테이블을 생성합니다.
 */

const path = require('path');
const { initializeDatabase, testConnection, closeDatabase } = require('../database/database.ts');

async function initDatabase() {
  try {
    console.log('데이터베이스 초기화를 시작합니다...');
    
    // 데이터베이스 초기화 (테이블 생성 및 기본 데이터 삽입)
    await initializeDatabase();
    
    // 연결 테스트
    const isConnected = await testConnection();
    
    if (isConnected) {
      console.log('✅ 데이터베이스 초기화가 완료되었습니다!');
      console.log('기본 관리자 계정:');
      console.log('  사용자명: admin');
      console.log('  비밀번호: admin123');
    } else {
      console.error('❌ 데이터베이스 연결 테스트 실패');
      process.exit(1);
    }
    
    // 데이터베이스 연결 종료
    closeDatabase();
    
  } catch (error) {
    console.error('❌ 데이터베이스 초기화 중 오류 발생:', error);
    process.exit(1);
  }
}

// 스크립트 실행
initDatabase();

