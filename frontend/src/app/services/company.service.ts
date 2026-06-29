import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../core/api.config';
import { ApiResponse } from '../models/api.model';
import { CompanyApplicationsPayload, CompanyOverview } from '../models/company.model';

export interface CompanyApplicationFilters {
  status?: string;
  job_id?: number | '';
  page?: number;
}

@Injectable({ providedIn: 'root' })
export class CompanyService {
  constructor(private readonly http: HttpClient) {}

  overview(): Observable<ApiResponse<CompanyOverview>> {
    return this.http.get<ApiResponse<CompanyOverview>>(`${API_BASE_URL}/company/overview`);
  }

  applications(filters: CompanyApplicationFilters = {}): Observable<ApiResponse<CompanyApplicationsPayload>> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });
    return this.http.get<ApiResponse<CompanyApplicationsPayload>>(`${API_BASE_URL}/company/applications`, { params });
  }
}
