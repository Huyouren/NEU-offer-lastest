export type UserRole = 'student' | 'company' | 'admin';

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  real_name?: string | null;
  student_id?: string | null;
  major?: string | null;
  grade?: string | null;
  company_name?: string | null;
  company_description?: string | null;
  is_verified: boolean;
  created_at?: string | null;
}

export interface AuthPayload {
  user: User;
  token: string;
}
