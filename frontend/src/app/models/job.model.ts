import { Pagination } from './api.model';
import { User } from './user.model';

export type JobType = 'internship' | 'fulltime' | 'parttime';
export type JobStatus = 'active' | 'closed';

export interface Job {
  id: number;
  title: string;
  company_name: string;
  job_type: JobType;
  location: string;
  salary_range?: string | null;
  description: string;
  requirements?: string | null;
  status: JobStatus;
  publisher_id: number;
  publisher?: string | null;
  application_count?: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface JobListPayload {
  jobs: Job[];
  pagination: Pagination;
}

export interface JobDetailPayload {
  job: Job;
  has_applied: boolean;
  similar_jobs: Job[];
}

export interface JobMutationPayload {
  job: Job;
}

export interface Application {
  id: number;
  job_id: number;
  user_id: number;
  status: string;
  cover_letter?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  job?: Job | null;
  applicant?: User | null;
}

export interface ApplicationsPayload {
  applications: Application[];
}
