export interface DashboardSummary {
  cards: {
    total_users: number;
    student_count: number;
    company_count: number;
    total_jobs: number;
    active_jobs: number;
    total_applications: number;
  };
  hot_companies: Array<{ company_name: string; job_count: number }>;
  locations: Array<{ location: string; job_count: number }>;
}
