import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Button,
} from '@mui/material';
import {
  Add as AddIcon,
} from '@mui/icons-material';

import { ContentItem } from '../types';
import DataTable, { Column } from '../components/DataTable';

interface ContentManagementProps {
  showNotification: (message: string, severity?: 'success' | 'error' | 'warning' | 'info') => void;
}

const ContentManagement: React.FC<ContentManagementProps> = ({ showNotification }) => {
  const [contents, setContents] = useState<ContentItem[]>([
    {
      id: 1,
      title: '항공기 기본 구조',
      type: 'video',
      description: '항공기의 기본적인 구조와 부품에 대한 설명 영상',
      tags: ['항공기', '구조', '기본'],
      is_published: true,
      created_by: 1,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: 2,
      title: '정비 매뉴얼',
      type: 'document',
      description: 'FA-50M 항공기 정비 절차 매뉴얼',
      tags: ['정비', 'FA-50M', '매뉴얼'],
      is_published: false,
      created_by: 1,
      created_at: new Date(),
      updated_at: new Date(),
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [filteredContents, setFilteredContents] = useState<ContentItem[]>([]);
  const [searchText, setSearchText] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');

  useEffect(() => {
    setFilteredContents(contents);
  }, [contents]);

  // 필터링된 콘텐츠 목록
  useEffect(() => {
    let filtered = [...contents];

    if (typeFilter) {
      filtered = filtered.filter((content) => content.type === typeFilter);
    }

    if (searchText) {
      const searchLower = searchText.toLowerCase();
      filtered = filtered.filter(
        (content) =>
          content.title?.toLowerCase().includes(searchLower) ||
          content.description?.toLowerCase().includes(searchLower) ||
          content.tags?.some((tag) => tag.toLowerCase().includes(searchLower))
      );
    }

    setFilteredContents(filtered);
  }, [contents, typeFilter, searchText]);

  const getContentTypeLabel = (type: string) => {
    switch (type) {
      case 'video': return '동영상';
      case 'document': return '문서';
      case 'quiz': return '퀴즈';
      case 'interactive': return '인터랙티브';
      default: return '기타';
    }
  };

  // 컬럼 정의
  const columns: Column<ContentItem>[] = useMemo(
    () => [
      {
        key: 'id',
        label: 'ID',
        width: '80px',
        align: 'center',
        sortable: true,
      },
      {
        key: 'title',
        label: '제목',
        width: '300px',
        align: 'center',
        sortable: true,
      },
      {
        key: 'type',
        label: '유형',
        width: '120px',
        align: 'center',
        sortable: true,
        render: (value: string) => (
          <span className="status-chip" style={{ backgroundColor: '#bfcee6', color: '#00348a' }}>
            {getContentTypeLabel(value)}
          </span>
        ),
      },
      {
        key: 'description',
        label: '설명',
        width: '400px',
        align: 'center',
        sortable: false,
        render: (value: string) => (
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block', maxWidth: '100%' }}>
            {value || '-'}
          </span>
        ),
      },
      {
        key: 'tags',
        label: '태그',
        width: '200px',
        align: 'center',
        sortable: false,
        render: (value: string[]) => {
          if (!value || !Array.isArray(value) || value.length === 0) return '-';
          return (
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
              {value.join(', ')}
            </span>
          );
        },
      },
      {
        key: 'is_published',
        label: '게시 상태',
        width: '120px',
        align: 'center',
        sortable: true,
        render: (value: boolean) => (
          <span
            className={`status-chip ${value ? 'status-active' : 'status-inactive'}`}
          >
            {value ? '게시됨' : '미게시'}
          </span>
        ),
      },
      {
        key: 'created_at',
        label: '생성일',
        width: '150px',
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
        width: '200px',
        align: 'center',
        sortable: false,
        render: (_: any, row: ContentItem) => (
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                showNotification('콘텐츠 편집 기능은 구현 중입니다.', 'info');
              }}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '4px 8px',
                borderRadius: '4px',
                color: '#00348a',
                fontSize: '14px',
              }}
            >
              편집
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                showNotification('콘텐츠 미리보기 기능은 구현 중입니다.', 'info');
              }}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '4px 8px',
                borderRadius: '4px',
                color: '#00348a',
                fontSize: '14px',
              }}
            >
              미리보기
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm(`정말로 "${row.title}" 콘텐츠를 삭제하시겠습니까?`)) {
                  setContents(contents.filter((c) => c.id !== row.id));
                  showNotification('콘텐츠가 삭제되었습니다.', 'success');
                }
              }}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '4px 8px',
                borderRadius: '4px',
                color: '#d32f2f',
                fontSize: '14px',
              }}
            >
              삭제
            </button>
          </div>
        ),
      },
    ],
    [contents, showNotification]
  );

  const filterOptions = [
    { label: '전체', value: '' },
    { label: '동영상', value: 'video' },
    { label: '문서', value: 'document' },
    { label: '퀴즈', value: 'quiz' },
    { label: '인터랙티브', value: 'interactive' },
  ];

  return (
    <Box sx={{ padding: 0, width: '100%' }}>
      <Box display="flex" justifyContent="flex-end" alignItems="center" mb={2} sx={{ padding: '20px 20px 0 20px' }}>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => {
            showNotification('콘텐츠 추가 기능은 구현 중입니다.', 'info');
          }}
          sx={{
            backgroundColor: '#00348a',
            '&:hover': {
              backgroundColor: '#002a6e',
            },
          }}
        >
          콘텐츠 추가
        </Button>
      </Box>

      <DataTable
        title="콘텐츠 관리 (LCMS)"
        data={filteredContents}
        columns={columns}
        loading={loading}
        filterOptions={filterOptions}
        onFilterChange={(filter: string) => setTypeFilter(filter)}
        onSearchChange={(search: string) => setSearchText(search)}
        onReset={() => {
          setTypeFilter('');
          setSearchText('');
        }}
        pageSize={10}
      />
    </Box>
  );
};

export default ContentManagement;
