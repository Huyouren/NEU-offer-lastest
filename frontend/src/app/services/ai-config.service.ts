import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../core/api.config';
import { ApiResponse } from '../models/api.model';

export interface AiModelConfig {
  provider: string;
  api_base: string;
  model: string;
  api_key: string;
  has_api_key?: boolean;
  max_tokens: number;
  temperature: number;
  updated_at?: string;
}

export interface DeepSeekConfig {
  provider: 'DeepSeek';
  baseUrl: string;
  defaultModel: string;
  proModel: string;
  model: string;
  maskedApiKey: string;
  hasApiKey: boolean;
  thinkingEnabled: boolean;
  maxTokens: number;
  temperature: number;
  timeoutMs: number;
  maxRetry: number;
  connectionStatus: '未测试' | '连接成功' | '连接失败';
  lastTestedAt: string;
  lastLatencyMs: number | null;
  lastError: string;
  updatedAt: string;
}

export interface DeepSeekStats {
  todayCalls: number;
  monthlyTokens: number;
  avgLatencyMs: number;
  successRate: number;
  failedCount: number;
  safetyBlocks: number;
}

export interface DeepSeekFeature {
  sceneKey: string;
  name: string;
  endpoint: '学生端' | '企业端' | '管理员端' | '全平台';
  clientType: 'student' | 'company' | 'admin';
  enabled: boolean;
  model: string;
  dailyQuota: number;
  recordLog: boolean;
  safetyReview: boolean;
  description: string;
}

export interface DeepSeekPrompt {
  sceneKey: string;
  templateName: string;
  endpoint: '学生端' | '企业端' | '管理员端' | '全平台';
  systemPrompt: string;
  userPromptTemplate: string;
  outputFormat: string;
  version: number;
  status: 'published' | 'draft' | string;
  updatedAt: string;
}

export interface DeepSeekQuota {
  role: 'student' | 'company' | 'admin' | string;
  roleName: string;
  dailyLimit: number;
  monthlyLimit: number;
  maxTokens: number;
}

export interface DeepSeekLog {
  id: string;
  requestId: string;
  sceneKey: string;
  sceneName: string;
  clientType: 'student' | 'company' | 'admin' | string;
  userId: string;
  username: string;
  userRole: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  latencyMs: number;
  status: 'success' | 'failed' | 'blocked' | string;
  errorCode: string | null;
  errorMessage: string | null;
  safetyHit: boolean;
  createdAt: string;
}

export interface DeepSeekAdminState {
  config: DeepSeekConfig;
  features: DeepSeekFeature[];
  prompts: DeepSeekPrompt[];
  quotas: DeepSeekQuota[];
  logs: DeepSeekLog[];
  stats: DeepSeekStats;
}

export interface DeepSeekConfigSaveRequest {
  apiKey?: string;
  baseUrl?: string;
  defaultModel?: string;
  proModel?: string;
  model?: string;
  thinkingEnabled?: boolean;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  maxRetry?: number;
}

export interface DeepSeekTestResult {
  success: boolean;
  provider: 'DeepSeek';
  model: string;
  latencyMs?: number;
  message: string;
  content?: string;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  errorCode?: string;
  errorMessage?: string;
}

@Injectable({ providedIn: 'root' })
export class AiConfigService {
  constructor(private readonly http: HttpClient) {}

  get(): Observable<ApiResponse<{ config: AiModelConfig }>> {
    return this.http.get<ApiResponse<{ config: AiModelConfig }>>(`${API_BASE_URL}/admin/ai-config`);
  }

  save(config: AiModelConfig): Observable<ApiResponse<{ config: AiModelConfig }>> {
    return this.http.post<ApiResponse<{ config: AiModelConfig }>>(`${API_BASE_URL}/admin/ai-config`, config);
  }

  getDeepSeekState(): Observable<ApiResponse<DeepSeekAdminState>> {
    return this.http.get<ApiResponse<DeepSeekAdminState>>(`${API_BASE_URL}/admin/ai/deepseek`);
  }

  saveDeepSeekConfig(config: DeepSeekConfigSaveRequest): Observable<ApiResponse<{ config: DeepSeekConfig }>> {
    return this.http.post<ApiResponse<{ config: DeepSeekConfig }>>(`${API_BASE_URL}/admin/ai/deepseek/config`, config);
  }

  testDeepSeek(testMessage = '你好，请用一句话介绍 NeuOffer。'): Observable<ApiResponse<DeepSeekTestResult>> {
    return this.http.post<ApiResponse<DeepSeekTestResult>>(`${API_BASE_URL}/admin/ai/deepseek/test`, { testMessage });
  }

  updateFeature(sceneKey: string, payload: Partial<DeepSeekFeature>): Observable<ApiResponse<{ feature: DeepSeekFeature }>> {
    return this.http.patch<ApiResponse<{ feature: DeepSeekFeature }>>(
      `${API_BASE_URL}/admin/ai/deepseek/features/${sceneKey}`,
      payload,
    );
  }

  updateQuota(role: string, payload: Partial<DeepSeekQuota>): Observable<ApiResponse<{ quota: DeepSeekQuota }>> {
    return this.http.patch<ApiResponse<{ quota: DeepSeekQuota }>>(`${API_BASE_URL}/admin/ai/deepseek/quotas/${role}`, payload);
  }
}
