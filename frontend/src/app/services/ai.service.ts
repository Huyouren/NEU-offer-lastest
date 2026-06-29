import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { API_BASE_URL } from '../core/api.config';
import { ApiResponse } from '../models/api.model';

export interface AiChatRequest {
  prompt: string;
  scene?: string;
  context?: string;
}

export interface AiChatResponse {
  answer: string;
  content?: string;
  requestId?: string;
  latencyMs?: number;
}

export interface AiStatusResponse {
  provider: string;
  api_base: string;
  model: string;
  has_api_key: boolean;
}

@Injectable({ providedIn: 'root' })
export class AiService {
  constructor(private readonly http: HttpClient) {}

  status(): Observable<ApiResponse<AiStatusResponse>> {
    return this.http.get<ApiResponse<AiStatusResponse>>(`${API_BASE_URL}/ai/status`);
  }

  chat(payload: AiChatRequest): Observable<ApiResponse<AiChatResponse>> {
    const sceneKey = payload.scene || 'student_assistant';
    const clientType = sceneKey.startsWith('company_') || sceneKey === 'candidate-screening' || sceneKey === 'resume-summary' ? 'company' : 'student';
    return this.http
      .post<{
        success: boolean;
        sceneKey?: string;
        model?: string;
        content?: string;
        usage?: unknown;
        latencyMs?: number;
        requestId?: string;
      }>(`${API_BASE_URL}/ai/deepseek/chat`, {
        sceneKey,
        clientType,
        messages: [{ role: 'user', content: payload.prompt }],
        payload: {
          message: payload.prompt,
          context: payload.context || '',
        },
      })
      .pipe(
        map((response) => ({
          data: {
            answer: response.content || '',
            content: response.content,
            requestId: response.requestId,
            latencyMs: response.latencyMs,
          },
          message: '操作成功',
          error: null,
        })),
      );
  }

  generateResume(payload: AiChatRequest): Observable<ApiResponse<AiChatResponse>> {
    return this.http.post<ApiResponse<AiChatResponse>>(`${API_BASE_URL}/ai/resume/generate`, payload);
  }
}
