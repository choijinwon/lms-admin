#!/bin/bash

# LMS/LCMS 관리자 시스템 데이터베이스 설정 스크립트

echo "🚀 LMS/LCMS 관리자 시스템 데이터베이스 설정을 시작합니다..."

# PostgreSQL이 설치되어 있는지 확인
if ! command -v psql &> /dev/null; then
    echo "❌ PostgreSQL이 설치되어 있지 않습니다."
    echo "📦 PostgreSQL을 설치해주세요:"
    echo "   - macOS: brew install postgresql"
    echo "   - Ubuntu: sudo apt install postgresql postgresql-contrib"
    echo "   - Windows: https://www.postgresql.org/download/windows/"
    exit 1
fi

# PostgreSQL 서비스 상태 확인 및 시작
echo "🔍 PostgreSQL 서비스를 확인합니다..."

if pgrep -x "postgres" > /dev/null; then
    echo "✅ PostgreSQL 서비스가 실행 중입니다."
else
    echo "🔄 PostgreSQL 서비스를 시작합니다..."
    if command -v brew &> /dev/null; then
        # macOS (Homebrew)
        brew services start postgresql@14 2>/dev/null || brew services start postgresql
    elif command -v systemctl &> /dev/null; then
        # Linux (systemd)
        sudo systemctl start postgresql
    else
        echo "⚠️  PostgreSQL 서비스를 수동으로 시작해주세요."
    fi
fi

# 환경 변수 로드
if [ -f .env ]; then
    echo "📁 환경 변수를 로드합니다..."
    source .env
else
    echo "⚠️  .env 파일이 없습니다. 기본값을 사용합니다."
    DB_HOST="${DB_HOST:-localhost}"
    DB_PORT="${DB_PORT:-5432}"
    DB_NAME="${DB_NAME:-lms_lcms_admin}"
    DB_USER="${DB_USER:-postgres}"
    DB_PASSWORD="${DB_PASSWORD:-password}"
fi

# 데이터베이스 생성
echo "🗄️  데이터베이스를 생성합니다..."
PGPASSWORD="$DB_PASSWORD" createdb -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$DB_NAME" 2>/dev/null

if [ $? -eq 0 ]; then
    echo "✅ 데이터베이스 '$DB_NAME'가 생성되었습니다."
else
    echo "ℹ️  데이터베이스 '$DB_NAME'가 이미 존재하거나 생성 중 오류가 발생했습니다."
fi

# 연결 테스트
echo "🔌 데이터베이스 연결을 테스트합니다..."
PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "SELECT version();" > /dev/null 2>&1

if [ $? -eq 0 ]; then
    echo "✅ 데이터베이스 연결이 성공했습니다!"
    echo ""
    echo "📋 데이터베이스 정보:"
    echo "   - 호스트: $DB_HOST"
    echo "   - 포트: $DB_PORT"
    echo "   - 데이터베이스: $DB_NAME"
    echo "   - 사용자: $DB_USER"
    echo ""
    echo "🎯 이제 애플리케이션을 실행할 수 있습니다:"
    echo "   npm run dev"
else
    echo "❌ 데이터베이스 연결에 실패했습니다."
    echo "🔧 다음 사항을 확인해주세요:"
    echo "   - PostgreSQL 서비스가 실행 중인지 확인"
    echo "   - .env 파일의 데이터베이스 설정 확인"
    echo "   - 사용자 권한 확인"
    exit 1
fi

echo ""
echo "🚀 설정이 완료되었습니다!"
echo "📝 기본 관리자 계정:"
echo "   - 사용자명: admin"
echo "   - 비밀번호: admin123"
echo ""
