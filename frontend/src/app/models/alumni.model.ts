import { Pagination } from './api.model';

export interface AlumniRecord {
  id: number;
  name: string;
  student_id?: string | null;
  major?: string | null;
  graduation_year?: string | null;
  company: string;
  position?: string | null;
  location?: string | null;
  salary_range?: string | null;
  description?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface AlumniListPayload {
  alumni: AlumniRecord[];
  pagination: Pagination;
}

export interface AlumniPayload {
  alumni: AlumniRecord;
}
