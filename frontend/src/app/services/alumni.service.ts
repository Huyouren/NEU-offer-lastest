import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../core/api.config';
import { ApiResponse } from '../models/api.model';
import { AlumniListPayload, AlumniPayload, AlumniRecord } from '../models/alumni.model';

@Injectable({ providedIn: 'root' })
export class AlumniService {
  constructor(private readonly http: HttpClient) {}

  list(filters: { keyword?: string; page?: number } = {}): Observable<ApiResponse<AlumniListPayload>> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });
    return this.http.get<ApiResponse<AlumniListPayload>>(`${API_BASE_URL}/alumni`, { params });
  }

  detail(id: number): Observable<ApiResponse<AlumniPayload>> {
    return this.http.get<ApiResponse<AlumniPayload>>(`${API_BASE_URL}/alumni/${id}`);
  }

  create(value: Partial<AlumniRecord>): Observable<ApiResponse<AlumniPayload>> {
    return this.http.post<ApiResponse<AlumniPayload>>(`${API_BASE_URL}/alumni`, value);
  }

  update(id: number, value: Partial<AlumniRecord>): Observable<ApiResponse<AlumniPayload>> {
    return this.http.put<ApiResponse<AlumniPayload>>(`${API_BASE_URL}/alumni/${id}`, value);
  }

  delete(id: number): Observable<ApiResponse<{ id: number }>> {
    return this.http.delete<ApiResponse<{ id: number }>>(`${API_BASE_URL}/alumni/${id}`);
  }
}
