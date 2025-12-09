// 사용자 관련 타입
export interface User {
  id: number;
  username: string;
  password: string;
  role: 'admin' | 'instructor' | 'student';
  email?: string;
  name?: string;
  created_at: Date;
  updated_at: Date;
  is_active: boolean;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

// 출결 관리 타입
export interface AttendanceRecord {
  id: number;
  user_id: number;
  training_subject_id?: number;
  date: Date;
  status: 'present' | 'absent' | 'late';
  notes?: string;
  created_at: Date;
}

export interface AttendanceForm {
  attendance_records: AttendanceRecord[];
  course_id?: number;
  session_id?: number;
}

// 훈련학목 관리 타입
export interface TrainingSubject {
  id: number;
  name: string;
  code: string;
  description?: string;
  duration_hours: number;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

// 훈련학목 수정/조회 타입
export interface TrainingSubjectFilter {
  name?: string;
  code?: string;
  is_active?: boolean;
}

export interface TrainingSubjectUpdate {
  name?: string;
  description?: string;
  duration_hours?: number;
  is_active?: boolean;
}

// 훈련학목 조회 타입
export interface TrainingSubjectQuery {
  search_text?: string;
  course_id?: number;
  instructor_id?: number;
}

// 훈련학목 삭제 타입
export interface TrainingSubjectDelete {
  id: number;
  confirm: boolean;
}

// 훈련학목 상세보기 타입
export interface TrainingSubjectDetail extends TrainingSubject {
  enrolled_students: number;
  completion_rate: number;
  average_score: number;
}

// 콘텐츠 관리 타입 (LCMS)
export interface ContentItem {
  id: number;
  title: string;
  type: 'video' | 'document' | 'quiz' | 'interactive';
  content_url?: string;
  content_data?: any;
  description?: string;
  tags: string[];
  is_published: boolean;
  created_by: number;
  created_at: Date;
  updated_at: Date;
}

// 훈련 작업 관리 타입
export interface TrainingTask {
  id: number;
  task_code: string;
  ssn_code: string;
  task: string;
  station: string;
  period: string;
  instructor: string;
  student: string;
  status: 'ready' | 'in-use' | 'complete';
  date: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface TrainingTaskFormData {
  task_code: string;
  ssn_code: string;
  task: string;
  station: string;
  period: string;
  instructor: string;
  student: string;
  status: 'ready' | 'in-use' | 'complete';
  date: string;
}

export interface ContentFilter {
  title?: string;
  type?: ContentItem['type'];
  is_published?: boolean;
  tags?: string[];
  created_by?: number;
}

// API 응답 타입
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// 컴포넌트 Props 타입
export interface TableColumn<T> {
  id: keyof T;
  label: string;
  minWidth?: number;
  align?: 'left' | 'right' | 'center';
  format?: (value: any) => string;
  sortable?: boolean;
}

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
}

// 폼 관련 타입
export interface FormFieldProps {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'password' | 'select' | 'textarea' | 'date';
  required?: boolean;
  options?: { value: any; label: string }[];
  multiline?: boolean;
  rows?: number;
}

// 알림/메시지 타입
export interface NotificationState {
  open: boolean;
  message: string;
  severity: 'success' | 'error' | 'warning' | 'info';
}

// 애플리케이션 상태 타입
export interface AppState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  notification: NotificationState;
}
