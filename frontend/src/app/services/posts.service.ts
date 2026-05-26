import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../core/api.config';
import { ApiResponse } from '../models/api.model';
import { PostListPayload, PostPayload } from '../models/post.model';

@Injectable({ providedIn: 'root' })
export class PostsService {
  constructor(private readonly http: HttpClient) {}

  list(filters: { category?: string; keyword?: string; page?: number } = {}): Observable<ApiResponse<PostListPayload>> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });
    return this.http.get<ApiResponse<PostListPayload>>(`${API_BASE_URL}/posts`, { params });
  }

  detail(id: number): Observable<ApiResponse<PostPayload>> {
    return this.http.get<ApiResponse<PostPayload>>(`${API_BASE_URL}/posts/${id}`);
  }

  create(value: { title: string; content: string; category: string; tags?: string; is_anonymous?: boolean }): Observable<ApiResponse<PostPayload>> {
    return this.http.post<ApiResponse<PostPayload>>(`${API_BASE_URL}/posts`, value);
  }

  reply(postId: number, value: { content: string; is_anonymous?: boolean }): Observable<ApiResponse<unknown>> {
    return this.http.post<ApiResponse<unknown>>(`${API_BASE_URL}/posts/${postId}/replies`, value);
  }

  like(postId: number): Observable<ApiResponse<{ liked: boolean; like_count: number }>> {
    return this.http.post<ApiResponse<{ liked: boolean; like_count: number }>>(`${API_BASE_URL}/posts/${postId}/like`, {});
  }

  delete(postId: number): Observable<ApiResponse<{ id: number }>> {
    return this.http.delete<ApiResponse<{ id: number }>>(`${API_BASE_URL}/posts/${postId}`);
  }
}
