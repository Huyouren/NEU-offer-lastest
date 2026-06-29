import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../core/api.config';
import { ApiResponse } from '../models/api.model';
import { ApplicationsPayload, JobDetailPayload, JobListPayload, JobMutationPayload } from '../models/job.model';

export interface JobFormValue {
  title: string;
  company_name?: string;
  job_type: string;
  location: string;
  salary_range?: string;
  description: string;
  requirements?: string;
  status?: string;
}

@Injectable({ providedIn: 'root' })
export class JobsService {
  constructor(private readonly http: HttpClient) {}

  list(filters: { keyword?: string; type?: string; location?: string; page?: number; per_page?: number } = {}): Observable<ApiResponse<JobListPayload>> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });
    return this.http.get<ApiResponse<JobListPayload>>(`${API_BASE_URL}/jobs`, { params });
  }

  mine(): Observable<ApiResponse<JobListPayload>> {
    return this.http.get<ApiResponse<JobListPayload>>(`${API_BASE_URL}/jobs/mine`);
  }

  detail(id: number): Observable<ApiResponse<JobDetailPayload>> {
    return this.http.get<ApiResponse<JobDetailPayload>>(`${API_BASE_URL}/jobs/${id}`);
  }

  create(value: JobFormValue): Observable<ApiResponse<JobMutationPayload>> {
    return this.http.post<ApiResponse<JobMutationPayload>>(`${API_BASE_URL}/jobs`, value);
  }

  update(id: number, value: Partial<JobFormValue>): Observable<ApiResponse<JobMutationPayload>> {
    return this.http.put<ApiResponse<JobMutationPayload>>(`${API_BASE_URL}/jobs/${id}`, value);
  }

  delete(id: number): Observable<ApiResponse<{ id: number }>> {
    return this.http.delete<ApiResponse<{ id: number }>>(`${API_BASE_URL}/jobs/${id}`);
  }

  apply(id: number, coverLetter: string): Observable<ApiResponse<{ application: unknown }>> {
    return this.http.post<ApiResponse<{ application: unknown }>>(`${API_BASE_URL}/jobs/${id}/apply`, {
      cover_letter: coverLetter,
    });
  }

  applications(jobId: number): Observable<ApiResponse<ApplicationsPayload>> {
    return this.http.get<ApiResponse<ApplicationsPayload>>(`${API_BASE_URL}/jobs/${jobId}/applications`);
  }

  updateApplicationStatus(applicationId: number, status: string): Observable<ApiResponse<{ application: unknown }>> {
    return this.http.patch<ApiResponse<{ application: unknown }>>(`${API_BASE_URL}/applications/${applicationId}/status`, { status });
  }

  myApplications(): Observable<ApiResponse<ApplicationsPayload>> {
    return this.http.get<ApiResponse<ApplicationsPayload>>(`${API_BASE_URL}/applications/me`);
  }
}
