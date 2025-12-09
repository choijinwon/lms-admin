import React, { useState, useMemo } from 'react';
import './DataTable.css';

export interface Column<T> {
  key: string;
  label: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  render?: (value: any, row: T) => React.ReactNode;
}

export interface FilterOption {
  label: string;
  value: string;
}

export interface DataTableProps<T> {
  title: string;
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  filterOptions?: FilterOption[];
  onFilterChange?: (filter: string) => void;
  onSearchChange?: (search: string) => void;
  onReset?: () => void;
  pageSize?: number;
  showSearch?: boolean;
  showDateFilter?: boolean;
  defaultSortColumn?: string;
  defaultSortDirection?: 'asc' | 'desc';
}

function DataTable<T extends Record<string, any>>({
  title,
  data,
  columns,
  loading = false,
  filterOptions,
  onFilterChange,
  onSearchChange,
  onReset,
  pageSize = 10,
  showSearch = true,
  showDateFilter = false,
  defaultSortColumn,
  defaultSortDirection = 'desc',
}: DataTableProps<T>) {
  const [currentPage, setCurrentPage] = useState(1);
  const [sortColumn, setSortColumn] = useState<string | null>(defaultSortColumn || null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(defaultSortDirection);
  const [searchValue, setSearchValue] = useState('');
  const [filterValue, setFilterValue] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // 정렬된 데이터
  const sortedData = useMemo(() => {
    if (!sortColumn) return data;

    return [...data].sort((a, b) => {
      const aValue = a[sortColumn];
      const bValue = b[sortColumn];

      // null/undefined 처리
      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;

      // 문자열 정렬
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        // 날짜 형식 문자열인지 확인 (YYYY-MM-DD 형식)
        const dateRegex = /^\d{4}-\d{2}-\d{2}/;
        if (dateRegex.test(aValue) && dateRegex.test(bValue)) {
          const aDate = new Date(aValue).getTime();
          const bDate = new Date(bValue).getTime();
          return sortDirection === 'asc' ? aDate - bDate : bDate - aDate;
        }
        // 일반 문자열 정렬
        return sortDirection === 'asc'
          ? aValue.localeCompare(bValue, 'ko')
          : bValue.localeCompare(aValue, 'ko');
      }

      // 숫자 정렬
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
      }

      // Date 객체 정렬
      if (aValue instanceof Date && bValue instanceof Date) {
        return sortDirection === 'asc'
          ? aValue.getTime() - bValue.getTime()
          : bValue.getTime() - aValue.getTime();
      }

      // 문자열로 변환하여 정렬
      const aStr = String(aValue);
      const bStr = String(bValue);
      return sortDirection === 'asc'
        ? aStr.localeCompare(bStr, 'ko')
        : bStr.localeCompare(aStr, 'ko');
    });
  }, [data, sortColumn, sortDirection]);

  // 페이지네이션
  const totalPages = Math.ceil(sortedData.length / pageSize);
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    return sortedData.slice(start, end);
  }, [sortedData, currentPage, pageSize]);

  // 정렬 핸들러
  const handleSort = (columnKey: string) => {
    if (sortColumn === columnKey) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(columnKey);
      setSortDirection('asc');
    }
  };

  // 검색 핸들러
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
    if (onSearchChange) {
      onSearchChange(value);
    }
  };

  // 필터 핸들러
  const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setFilterValue(value);
    if (onFilterChange) {
      onFilterChange(value);
    }
  };

  // 리셋 핸들러
  const handleReset = () => {
    setSearchValue('');
    setFilterValue('');
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
    if (onReset) {
      onReset();
    }
  };

  // 그리드 템플릿 컬럼 생성
  const gridTemplateColumns = columns.map((col) => col.width || '1fr').join(' ');

  // 정렬 아이콘
  const getSortIcon = (columnKey: string) => {
    if (sortColumn !== columnKey) {
      return (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M8 9l4-4 4 4M8 15l4 4 4-4" />
        </svg>
      );
    }
    if (sortDirection === 'asc') {
      return (
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M8 15l4-4 4 4" />
        </svg>
      );
    }
    return (
      <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M8 9l4 4 4-4" />
      </svg>
    );
  };

  const hasFilters = searchValue || filterValue || startDate || endDate;

  return (
    <div className="table-container">
      <div className="title-area">
        <div className="title-wrap">
          <h2 className="title">{title}</h2>
          <span className="title-count">({data.length})</span>
        </div>
        <div className="filter-area">
          {filterOptions && filterOptions.length > 0 && (
            <div className="select-filter">
              <select value={filterValue} onChange={handleFilterChange}>
                {filterOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          {showSearch && (
            <div className="text-field">
              <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <input
                type="text"
                placeholder="검색어를 입력하세요"
                value={searchValue}
                onChange={handleSearchChange}
              />
            </div>
          )}
          {showDateFilter && (
            <>
              <div className="date-field">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="date-field">
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </>
          )}
          <button
            className="reset-button"
            onClick={handleReset}
            disabled={!hasFilters}
          >
            <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
            </svg>
            초기화
          </button>
        </div>
      </div>

      <div className="table-header" style={{ gridTemplateColumns }}>
        {columns.map((column) => (
          <div
            key={column.key}
            className="table-header-cell"
            onClick={() => column.sortable && handleSort(column.key)}
            style={{
              cursor: column.sortable ? 'pointer' : 'default',
              justifyContent: column.align === 'left' ? 'flex-start' : column.align === 'right' ? 'flex-end' : 'center',
            }}
          >
            {column.label}
            {column.sortable && getSortIcon(column.key)}
          </div>
        ))}
      </div>

      <div className="table-body">
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#778dab' }}>
            로딩 중...
          </div>
        ) : paginatedData.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#778dab' }}>
            데이터가 없습니다.
          </div>
        ) : (
          paginatedData.map((row, rowIndex) => (
            <div key={rowIndex} className="table-row" style={{ gridTemplateColumns }}>
              {columns.map((column) => {
                const value = row[column.key];
                const cellContent = column.render ? column.render(value, row) : value;
                return (
                  <div
                    key={column.key}
                    className={`table-cell ${column.align === 'left' ? 'left-align' : ''}`}
                    style={{
                      justifyContent:
                        column.align === 'left'
                          ? 'flex-start'
                          : column.align === 'right'
                          ? 'flex-end'
                          : 'center',
                    }}
                  >
                    {cellContent}
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>

      {totalPages > 1 && (
        <div className="table-footer">
          <div className="pagination">
            <button
              className="pagination-button"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
            >
              <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <span className="pagination-info">
              {currentPage} / {totalPages}
            </span>
            <button
              className="pagination-button"
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
            >
              <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DataTable;
