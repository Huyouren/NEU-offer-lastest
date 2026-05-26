import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { API_BASE_URL } from '../core/api.config';
import { ApiResponse } from '../models/api.model';
import { AuthPayload, User } from '../models/user.model';

interface LoginRequest {
  username: string;
  password: string;
}

interface RegisterRequest extends LoginRequest {
  email: string;
  role: 'student' | 'company';
  real_name?: string;
  student_id?: string;
  major?: string;
  grade?: string;
  company_name?: string;
  company_description?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenKey = 'neuoffer_token';
  readonly user = signal<User | null>(this.restoreUser());
  readonly token = signal<string | null>(localStorage.getItem(this.tokenKey));

  constructor(private readonly http: HttpClient) {}

  login(payload: LoginRequest): Observable<ApiResponse<AuthPayload>> {
    return this.http
      .post<ApiResponse<AuthPayload>>(`${API_BASE_URL}/auth/login`, payload)
      .pipe(tap((response) => this.saveSession(response.data)));
  }

  register(payload: RegisterRequest): Observable<ApiResponse<AuthPayload>> {
    return this.http
      .post<ApiResponse<AuthPayload>>(`${API_BASE_URL}/auth/register`, payload)
      .pipe(tap((response) => this.saveSession(response.data)));
  }

  loadMe(): Observable<ApiResponse<{ user: User }>> {
    return this.http.get<ApiResponse<{ user: User }>>(`${API_BASE_URL}/auth/me`).pipe(
      tap((response) => {
        this.user.set(response.data.user);
        localStorage.setItem('neuoffer_user', JSON.stringify(response.data.user));
      }),
    );
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem('neuoffer_user');
    this.token.set(null);
    this.user.set(null);
  }

  isLoggedIn(): boolean {
    return Boolean(this.token());
  }

  hasRole(...roles: string[]): boolean {
    const user = this.user();
    return Boolean(user && roles.includes(user.role));
  }

  private saveSession(payload: AuthPayload): void {
    localStorage.setItem(this.tokenKey, payload.token);
    localStorage.setItem('neuoffer_user', JSON.stringify(payload.user));
    this.token.set(payload.token);
    this.user.set(payload.user);
  }

  private restoreUser(): User | null {
    const raw = localStorage.getItem('neuoffer_user');
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as User;
    } catch {
      localStorage.removeItem('neuoffer_user');
      return null;
    }
  }
}
