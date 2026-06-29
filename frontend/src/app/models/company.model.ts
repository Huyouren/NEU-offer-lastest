import { Pagination } from './api.model';
import { Application, Job } from './job.model';
import { User } from './user.model';

export interface CompanyPipeline {
  submitted: number;
  pending: number;
  viewed: number;
  interview: number;
  accepted: number;
  rejected: number;
  [status: string]: number;
}

export interface CompanyCards {
  total_jobs: number;
  active_jobs: number;
  closed_jobs: number;
  total_applications: number;
  pending_applications: number;
  interview_applications: number;
  accepted_applications: number;
}

export interface CompanyOverview {
  profile: User;
  cards: CompanyCards;
  pipeline: CompanyPipeline;
  jobs: Job[];
  recent_applications: Application[];
}

export interface CompanyApplicationsPayload {
  applications: Application[];
  pagination: Pagination;
}
