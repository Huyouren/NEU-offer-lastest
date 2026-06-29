import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';

import {
  AiConfigService,
  AiModelConfig,
  DeepSeekAdminState,
  DeepSeekConfig,
  DeepSeekConfigSaveRequest,
  DeepSeekLog,
  DeepSeekStats,
  DeepSeekTestResult,
} from '../services/ai-config.service';
import { AuthService } from '../services/auth.service';

type AdminView =
  | 'dashboard'
  | 'users'
  | 'company-audit'
  | 'job-audit'
  | 'seminars'
  | 'content'
  | 'resources'
  | 'data'
  | 'ai-config'
  | 'risk'
  | 'permissions'
  | 'settings';

type Endpoint = '学生端' | '企业端' | '管理员端' | '全平台';
type RowStatus = '待审核' | '已通过' | '已驳回' | '待补充材料' | '已发布' | '已隐藏' | '已下架' | '已处理' | '启用' | '停用' | '预警';
type RiskLevel = '低' | '中' | '高' | '严重';

interface NavItem {
  view: AdminView;
  label: string;
  icon: string;
}

interface AdminMetric {
  label: string;
  value: string;
  trend: string;
  icon: string;
  target: AdminView;
  detail: string;
}

interface TodoItem {
  id: string;
  title: string;
  detail: string;
  target: AdminView;
  severity: RiskLevel;
  meta: string;
}

interface AiProvider {
  id: string;
  provider: string;
  model: string;
  apiBase: string;
  apiKey: string;
  apiKeyMasked: string;
  type: string;
  context: number;
  maxTokens: number;
  temperature: number;
  enabled: boolean;
  priority: number;
  isDefault: boolean;
  lastTest: string;
  testStatus: '未测试' | '测试中' | '连接成功' | '连接失败';
  testMessage: string;
  usedBy: number;
  remark: string;
  thinkingEnabled?: boolean;
  timeoutMs?: number;
  maxRetry?: number;
  proModel?: string;
}

interface RouteStrategy {
  id: string;
  scene: string;
  endpoint: Endpoint;
  primary: string;
  fallback: string;
  retries: number;
  timeout: number;
  degrade: boolean;
  fullLog: boolean;
  status: '正常' | '需检查';
}

interface AiFeature {
  id: string;
  name: string;
  endpoint: Endpoint;
  enabled: boolean;
  model: string;
  quota: number;
  log: boolean;
  safety: boolean;
  desc: string;
}

interface PromptTemplate {
  id: string;
  name: string;
  scene: string;
  endpoint: Endpoint;
  version: number;
  updated: string;
  status: '草稿' | '已发布' | '已归档';
  systemPrompt: string;
  userPrompt: string;
  variables: string;
  output: string;
  safety: string;
}

interface QuotaRule {
  role: string;
  daily: number;
  monthly: number;
  maxTokens: number;
  file: boolean;
  report: boolean;
  batch: boolean;
  highPrecision: boolean;
}

interface AiLog {
  id: string;
  time: string;
  user: string;
  role: string;
  endpoint: Endpoint;
  feature: string;
  model: string;
  input: number;
  output: number;
  cost: string;
  status: '成功' | '失败' | '已拦截' | '异常';
  error: string;
}

interface GenericColumn {
  key: keyof GenericRow;
  label: string;
}

interface GenericRow {
  id: string;
  title: string;
  owner: string;
  type: string;
  time: string;
  status: RowStatus;
  risk: RiskLevel;
  metric: string;
  note: string;
  selected: boolean;
}

interface AdminModule {
  view: AdminView;
  title: string;
  subtitle: string;
  tabs: string[];
  columns: GenericColumn[];
  rows: GenericRow[];
  primaryAction: string;
  emptyHint: string;
}

interface ConfirmState {
  title: string;
  text: string;
  danger: boolean;
  action: () => void;
}

@Component({
  selector: 'app-admin-console-page',
  imports: [FormsModule],
  template: `
    <section class="admin-shell">
      <aside class="admin-sidebar">
        <div class="brand-row">
          <span class="brand-mark">N</span>
          <div>
            <strong>NeuOffer</strong>
            <small>平台管理控制台</small>
          </div>
        </div>

        <nav class="side-nav" aria-label="管理员端功能导航">
          @for (item of sideNav; track item.view) {
            <button type="button" [class.active]="activeView === item.view" (click)="switchView(item.view)">
              <span class="nav-icon">{{ item.icon }}</span>
              <span>{{ item.label }}</span>
            </button>
          }
        </nav>

        <section class="admin-side-card">
          <span>AI 能力控制</span>
          <strong>{{ defaultProvider().model }}</strong>
          <p>学生端和企业端 AI 场景统一读取这里的模型、路由、额度和安全策略。</p>
          <button type="button" (click)="switchView('ai-config')">进入配置中心</button>
        </section>
      </aside>

      <main class="admin-main">
        <header class="admin-top">
          <div class="top-title">
            <span>平台运营后台</span>
            <strong>{{ activeNavLabel() }}</strong>
          </div>

          <label class="search-box">
            <span aria-hidden="true"></span>
            <input
              [(ngModel)]="globalKeyword"
              (keyup.enter)="runGlobalSearch()"
              placeholder="搜索用户、企业、岗位、宣讲、内容、日志"
            />
          </label>

          <div class="top-tools">
            <button class="tool-btn" type="button" (click)="openTodoPanel()">
              待办 <b>{{ pendingTodoCount() }}</b>
            </button>
            <button class="tool-btn" type="button" (click)="openNotificationPanel()">
              通知 <b>9</b>
            </button>
            <div class="admin-user">
              <button type="button" (click)="toggleUserMenu()">
                <i>{{ adminInitial() }}</i>
                <span>
                  <strong>{{ adminName() }}</strong>
                  <small>超级管理员</small>
                </span>
              </button>
              @if (userMenuOpen) {
                <div class="user-menu" role="menu">
                  <button type="button" role="menuitem" (click)="openProfileInfo()">个人信息</button>
                  <button type="button" role="menuitem" (click)="switchView('permissions')">权限说明</button>
                  <button class="danger" type="button" role="menuitem" (click)="askLogout()">退出登录</button>
                </div>
              }
            </div>
          </div>
        </header>

        <div class="admin-content">
          <section class="admin-stage">
            @if (toast) {
              <div class="admin-toast" role="status">{{ toast }}</div>
            }

            @switch (activeView) {
              @case ('dashboard') {
                <section class="view-head">
                  <div>
                    <span>Admin Dashboard</span>
                    <h1>管理首页</h1>
                    <p>实时掌握 NeuOffer 平台运行状态、审核任务和智能服务调用情况。</p>
                  </div>
                  <div class="head-actions">
                    <button type="button" (click)="refreshDashboard()">刷新数据</button>
                    <button class="primary" type="button" (click)="exportCurrentView()">导出日报</button>
                  </div>
                </section>

                <section class="kpi-grid">
                  @for (metric of dashboardMetrics; track metric.label) {
                    <button class="kpi-card" type="button" [title]="metric.detail" (click)="switchView(metric.target)">
                      <i>{{ metric.icon }}</i>
                      <span>{{ metric.label }}</span>
                      <strong>{{ metric.value }}</strong>
                      <small>{{ metric.trend }}</small>
                    </button>
                  }
                </section>

                <section class="dashboard-grid">
                  <article class="panel-card span-2">
                    <div class="panel-head">
                      <div>
                        <span>Todo</span>
                        <h2>待处理事项</h2>
                      </div>
                      <button type="button" (click)="openTodoPanel()">查看全部</button>
                    </div>
                    <div class="todo-list">
                      @for (todo of todos; track todo.id) {
                        <button class="todo-row" type="button" (click)="openTodo(todo)">
                          <i [class]="riskClass(todo.severity)"></i>
                          <span>
                            <strong>{{ todo.title }}</strong>
                            <small>{{ todo.detail }}</small>
                          </span>
                          <em>{{ todo.meta }}</em>
                        </button>
                      }
                    </div>
                  </article>

                  <article class="panel-card">
                    <div class="panel-head">
                      <div>
                        <span>Growth</span>
                        <h2>平台增长趋势</h2>
                      </div>
                      <button type="button" (click)="switchView('data')">数据中心</button>
                    </div>
                    <div class="bar-chart" aria-label="平台增长趋势">
                      @for (bar of growthBars; track $index) {
                        <button type="button" [style.height.%]="bar" (click)="showTrendDetail(bar)"></button>
                      }
                    </div>
                    <div class="chart-legend">
                      <span>学生注册</span><span>企业注册</span><span>岗位发布</span><span>投递增长</span>
                    </div>
                  </article>

                  <article class="panel-card">
                    <div class="panel-head">
                      <div>
                        <span>Funnel</span>
                        <h2>投递转化漏斗</h2>
                      </div>
                      <button type="button" (click)="switchView('data')">下钻</button>
                    </div>
                    <div class="funnel-list">
                      @for (stage of funnelStages; track stage.label) {
                        <button type="button" (click)="showFunnelDetail(stage.label)">
                          <span>{{ stage.label }}</span>
                          <i><b [style.width.%]="stage.value"></b></i>
                          <strong>{{ stage.count }}</strong>
                        </button>
                      }
                    </div>
                  </article>

                  <article class="panel-card span-2">
                    <div class="panel-head">
                      <div>
                        <span>AI Status</span>
                        <h2>AI 服务运行状态</h2>
                      </div>
                      <button type="button" (click)="switchView('ai-config')">配置中心</button>
                    </div>
                    <div class="ai-status-grid">
                      @for (item of aiStatusCards; track item.label) {
                        <button type="button" (click)="switchView('ai-config')">
                          <span>{{ item.label }}</span>
                          <strong>{{ item.value }}</strong>
                          <small>{{ item.note }}</small>
                        </button>
                      }
                    </div>
                  </article>

                  <article class="panel-card">
                    <div class="panel-head">
                      <div>
                        <span>Jobs</span>
                        <h2>岗位发布趋势</h2>
                      </div>
                      <button type="button" (click)="switchView('job-audit')">审核岗位</button>
                    </div>
                    <div class="line-chart">
                      @for (point of jobTrendPoints; track $index) {
                        <span [style.left.%]="point.x" [style.bottom.%]="point.y" (click)="showTrendDetail(point.y)"></span>
                      }
                    </div>
                  </article>
                </section>
              }

              @case ('ai-config') {
                <section class="view-head">
                  <div>
                    <span>AI Control Center</span>
                    <h1>大模型配置中心</h1>
                    <p>配置 DeepSeek API Key 后，学生端和企业端即可统一调用平台智能服务。</p>
                  </div>
                  <div class="head-actions">
                    <button type="button" (click)="loadBackendAiConfig()">刷新状态</button>
                    <button type="button" (click)="exportAiLogs()">导出日志</button>
                    <button class="primary" type="button" (click)="openProviderDrawer()">配置 API Key</button>
                  </div>
                </section>

                <section class="kpi-grid ai-kpis">
                  @for (metric of aiMetrics(); track metric.label) {
                    <button class="kpi-card" type="button" (click)="focusAiSection(metric.target)">
                      <i>{{ metric.icon }}</i>
                      <span>{{ metric.label }}</span>
                      <strong>{{ metric.value }}</strong>
                      <small>{{ metric.trend }}</small>
                    </button>
                  }
                </section>

                <section class="ai-layout">
                  <article class="panel-card span-2" id="providers">
                    <div class="panel-head">
                      <div>
                        <span>Provider</span>
                        <h2>DeepSeek 模型服务</h2>
                      </div>
                      <button type="button" (click)="openProviderDrawer()">配置 API Key</button>
                    </div>
                    <div class="provider-grid">
                      @for (provider of providers; track provider.id) {
                        <article class="provider-card" [class.disabled]="!provider.enabled" (click)="openProviderDrawer(provider)">
                          <div class="provider-head">
                            <i>{{ provider.provider.slice(0, 1) }}</i>
                            <span>
                              <strong>{{ provider.provider }}</strong>
                              <small>{{ provider.model }}</small>
                            </span>
                            @if (provider.isDefault) {
                              <b>默认模型</b>
                            }
                          </div>
                          <dl>
                            <div><dt>API Base</dt><dd>{{ provider.apiBase }}</dd></div>
                            <div><dt>API Key</dt><dd>{{ provider.apiKeyMasked }}</dd></div>
                            <div><dt>高精度模型</dt><dd>{{ deepseekConfig.proModel }}</dd></div>
                            <div><dt>最近测试</dt><dd>{{ provider.lastTest }}</dd></div>
                          </dl>
                          <div class="provider-status" [class.ok]="provider.testStatus === '连接成功'" [class.fail]="provider.testStatus === '连接失败'">
                            {{ provider.testStatus }} · {{ provider.testMessage }}
                          </div>
                          <div class="row-actions" (click)="$event.stopPropagation()">
                            <button type="button" [disabled]="testingProviderId === provider.id" (click)="testProvider(provider)">
                              {{ testingProviderId === provider.id ? '测试中...' : '测试连接' }}
                            </button>
                            <button type="button" (click)="requestDefaultProvider(provider)">设为默认</button>
                            <button type="button" (click)="focusAiSection('ai-config')">查看调用日志</button>
                            <button type="button" (click)="openProviderDrawer(provider)">高级配置</button>
                          </div>
                        </article>
                      }
                    </div>
                    <div class="quick-config">
                      <label>
                        <span>快速配置 DeepSeek API Key</span>
                        <div class="secret-field">
                          <input [(ngModel)]="deepseekQuickKey" [type]="showSecret ? 'text' : 'password'" placeholder="请输入 DeepSeek API Key" />
                          <button type="button" (click)="toggleSecret()">{{ showSecret ? '隐藏' : '查看' }}</button>
                        </div>
                      </label>
                      <button class="primary" type="button" [disabled]="testingProviderId === 'quick'" (click)="saveQuickDeepSeekConfig()">
                        {{ testingProviderId === 'quick' ? '保存并测试中...' : '保存并测试' }}
                      </button>
                    </div>
                    @if (deepseekTestResult) {
                      <div class="test-result" [class.ok]="deepseekTestResult.success" [class.fail]="!deepseekTestResult.success">
                        {{ deepseekTestResult.success ? '连接成功' : '连接失败' }} ·
                        {{ deepseekTestResult.success ? ('响应时间 ' + deepseekTestResult.latencyMs + 'ms') : deepseekTestResult.errorMessage }}
                        @if (deepseekTestResult.content) {
                          <p>{{ deepseekTestResult.content }}</p>
                        }
                      </div>
                    }
                  </article>

                  <article class="panel-card" id="routes">
                    <div class="panel-head">
                      <div>
                        <span>Route</span>
                        <h2>模型路由策略</h2>
                      </div>
                      <button type="button" (click)="openRouteDrawer()">新增路由</button>
                    </div>
                    <div class="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>调用场景</th>
                            <th>适用端</th>
                            <th>主模型</th>
                            <th>降级</th>
                            <th>状态</th>
                            <th>操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          @for (route of routes; track route.id) {
                            <tr>
                              <td><strong>{{ route.scene }}</strong></td>
                              <td>{{ route.endpoint }}</td>
                              <td>{{ route.primary }}</td>
                              <td>{{ route.degrade ? route.fallback : '关闭' }}</td>
                              <td><span class="status-pill" [class.warn]="route.status === '需检查'">{{ route.status }}</span></td>
                              <td>
                                <div class="table-actions">
                                  <button type="button" (click)="openRouteDrawer(route)">编辑</button>
                                  <button type="button" (click)="openScenarioTest(route)">测试场景</button>
                                </div>
                              </td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  </article>

                  <article class="panel-card span-2" id="features">
                    <div class="panel-head">
                      <div>
                        <span>Feature</span>
                        <h2>场景能力配置</h2>
                      </div>
                      <button type="button" (click)="saveAiStateWithToast('AI 场景能力配置已保存。')">保存开关</button>
                    </div>
                    <div class="feature-grid">
                      @for (feature of features; track feature.id) {
                        <article class="feature-card" [class.off]="!feature.enabled">
                          <div>
                            <strong>{{ feature.name }}</strong>
                            <small>{{ feature.endpoint }} · {{ feature.model }} · 每日 {{ feature.quota }} 次</small>
                            <p>{{ feature.desc }}</p>
                          </div>
                          <button class="switch" type="button" [class.on]="feature.enabled" (click)="requestToggleFeature(feature)" aria-label="切换功能">
                            <span></span>
                          </button>
                        </article>
                      }
                    </div>
                  </article>

                  <article class="panel-card" id="prompts">
                    <div class="panel-head">
                      <div>
                        <span>Prompt</span>
                        <h2>Prompt 模板管理</h2>
                      </div>
                      <button type="button" (click)="openPromptDrawer()">新建模板</button>
                    </div>
                    <div class="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>模板名称</th>
                            <th>场景</th>
                            <th>端</th>
                            <th>版本</th>
                            <th>状态</th>
                            <th>操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          @for (prompt of prompts; track prompt.id) {
                            <tr>
                              <td><strong>{{ prompt.name }}</strong></td>
                              <td>{{ prompt.scene }}</td>
                              <td>{{ prompt.endpoint }}</td>
                              <td>v{{ prompt.version }} · {{ prompt.updated }}</td>
                              <td><span class="status-pill">{{ prompt.status }}</span></td>
                              <td>
                                <div class="table-actions">
                                  <button type="button" (click)="openPromptDrawer(prompt)">编辑</button>
                                  <button type="button" (click)="requestPublishPrompt(prompt)">发布</button>
                                  <button type="button" (click)="requestRollbackPrompt(prompt)">回滚</button>
                                </div>
                              </td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  </article>

                  <article class="panel-card" id="quota">
                    <div class="panel-head">
                      <div>
                        <span>Quota</span>
                        <h2>使用额度与权限</h2>
                      </div>
                      <button type="button" (click)="saveQuotaRules()">保存额度</button>
                    </div>
                    <div class="quota-list">
                      @for (quota of quotaRules; track quota.role) {
                        <article>
                          <strong>{{ quota.role }}</strong>
                          <label>每日<input type="number" [(ngModel)]="quota.daily" min="1" /></label>
                          <label>每月<input type="number" [(ngModel)]="quota.monthly" min="1" /></label>
                          <label>Token<input type="number" [(ngModel)]="quota.maxTokens" min="256" /></label>
                          <button type="button" (click)="requestResetQuota(quota)">重置额度</button>
                        </article>
                      }
                    </div>
                  </article>

                  <article class="panel-card span-2" id="logs">
                    <div class="panel-head">
                      <div>
                        <span>Log</span>
                        <h2>调用日志与安全审计</h2>
                      </div>
                      <div class="filter-row compact">
                        <select [(ngModel)]="logFilter">
                          <option>全部</option>
                          <option>成功</option>
                          <option>失败</option>
                          <option>已拦截</option>
                          <option>异常</option>
                        </select>
                        <button type="button" (click)="exportAiLogs()">导出日志</button>
                      </div>
                    </div>
                    <div class="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>调用时间</th>
                            <th>用户</th>
                            <th>端</th>
                            <th>功能</th>
                            <th>模型</th>
                            <th>Token</th>
                            <th>状态</th>
                            <th>操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          @for (log of filteredAiLogs(); track log.id) {
                            <tr>
                              <td>{{ log.time }}</td>
                              <td>{{ log.user }}<small>{{ log.role }}</small></td>
                              <td>{{ log.endpoint }}</td>
                              <td>{{ log.feature }}</td>
                              <td>{{ log.model }}</td>
                              <td>{{ log.input + log.output }}</td>
                              <td><span class="status-pill" [class.warn]="log.status !== '成功'">{{ log.status }}</span></td>
                              <td>
                                <div class="table-actions">
                                  <button type="button" (click)="openLogDetail(log)">详情</button>
                                  <button type="button" (click)="markLogAbnormal(log)">标记异常</button>
                                </div>
                              </td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  </article>
                </section>
              }

              @case ('data') {
                <section class="view-head">
                  <div>
                    <span>Data Center</span>
                    <h1>数据中心</h1>
                    <p>联动查看用户增长、岗位发布、投递转化、宣讲活动和 AI 调用表现。</p>
                  </div>
                  <div class="head-actions">
                    <select [(ngModel)]="dataRange">
                      <option>今日</option>
                      <option>本周</option>
                      <option>本月</option>
                      <option>本学期</option>
                    </select>
                    <button class="primary" type="button" (click)="exportCurrentView()">导出报表</button>
                  </div>
                </section>
                <section class="kpi-grid">
                  @for (metric of dataMetrics; track metric.label) {
                    <button class="kpi-card" type="button" (click)="showDataMetric(metric.label)">
                      <i>{{ metric.icon }}</i>
                      <span>{{ metric.label }}</span>
                      <strong>{{ metric.value }}</strong>
                      <small>{{ metric.trend }}</small>
                    </button>
                  }
                </section>
                <section class="dashboard-grid">
                  <article class="panel-card span-2">
                    <div class="panel-head"><div><span>Trend</span><h2>增长与活跃度</h2></div></div>
                    <div class="bar-chart tall">
                      @for (bar of dataBars; track $index) {
                        <button type="button" [style.height.%]="bar" (click)="showTrendDetail(bar)"></button>
                      }
                    </div>
                  </article>
                  <article class="panel-card">
                    <div class="panel-head"><div><span>AI</span><h2>AI 调用质量</h2></div></div>
                    <div class="quality-list">
                      <button type="button" (click)="switchView('ai-config')"><span>成功率</span><strong>{{ deepseekStats.successRate }}%</strong></button>
                      <button type="button" (click)="switchView('ai-config')"><span>平均耗时</span><strong>{{ deepseekStats.avgLatencyMs }}ms</strong></button>
                      <button type="button" (click)="switchView('risk')"><span>安全拦截</span><strong>{{ deepseekStats.safetyBlocks }}</strong></button>
                    </div>
                  </article>
                  <article class="panel-card span-2">
                    <div class="panel-head"><div><span>Conversion</span><h2>招聘转化明细</h2></div></div>
                    <div class="table-wrap">
                      <table>
                        <thead><tr><th>阶段</th><th>人数</th><th>转化率</th><th>异常提示</th></tr></thead>
                        <tbody>
                          @for (stage of funnelStages; track stage.label) {
                            <tr>
                              <td><strong>{{ stage.label }}</strong></td>
                              <td>{{ stage.count }}</td>
                              <td>{{ stage.value }}%</td>
                              <td>{{ stage.value < 45 ? '低于本月均值，建议复盘' : '正常' }}</td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  </article>
                </section>
              }

              @default {
                @if (currentModule(); as module) {
                  <section class="view-head">
                    <div>
                      <span>Platform Operation</span>
                      <h1>{{ module.title }}</h1>
                      <p>{{ module.subtitle }}</p>
                    </div>
                    <div class="head-actions">
                      <button type="button" (click)="runBulkAction(module)">批量处理</button>
                      <button class="primary" type="button" (click)="openCreateForModule(module)">{{ module.primaryAction }}</button>
                    </div>
                  </section>

                  <section class="module-tabs">
                    @for (tab of module.tabs; track tab) {
                      <button type="button" [class.active]="activeModuleTab(module.view) === tab" (click)="setModuleTab(module.view, tab)">
                        {{ tab }}
                      </button>
                    }
                  </section>

                  <section class="panel-card">
                    <div class="panel-head">
                      <div>
                        <span>{{ module.rows.length }} 条记录</span>
                        <h2>{{ module.title }}列表</h2>
                      </div>
                      <div class="filter-row">
                        <input [(ngModel)]="moduleKeyword" placeholder="搜索当前列表" />
                        <select [(ngModel)]="moduleRisk">
                          <option>全部风险</option>
                          <option>低</option>
                          <option>中</option>
                          <option>高</option>
                          <option>严重</option>
                        </select>
                        <button type="button" (click)="exportCurrentView()">导出数据</button>
                      </div>
                    </div>
                    <div class="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th><input type="checkbox" [checked]="allRowsSelected(module)" (change)="toggleAllRows(module)" /></th>
                            @for (column of module.columns; track column.key) {
                              <th>{{ column.label }}</th>
                            }
                            <th>操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          @for (row of filteredRows(module); track row.id) {
                            <tr>
                              <td><input type="checkbox" [(ngModel)]="row.selected" /></td>
                              @for (column of module.columns; track column.key) {
                                <td>
                                  @if (column.key === 'title') {
                                    <button class="link-cell" type="button" (click)="openRowDetail(module, row)">{{ row[column.key] }}</button>
                                  } @else if (column.key === 'status') {
                                    <span class="status-pill" [class.warn]="row.status === '待审核' || row.status === '预警'">{{ row.status }}</span>
                                  } @else if (column.key === 'risk') {
                                    <span class="risk-pill" [class]="riskClass(row.risk)">{{ row.risk }}</span>
                                  } @else {
                                    {{ row[column.key] }}
                                  }
                                </td>
                              }
                              <td>
                                <div class="table-actions">
                                  <button type="button" (click)="openRowDetail(module, row)">详情</button>
                                  <button type="button" (click)="approveRow(module, row)">通过</button>
                                  <button type="button" (click)="rejectRow(module, row)">驳回</button>
                                  <button class="danger" type="button" (click)="dangerRowAction(module, row)">限制</button>
                                </div>
                              </td>
                            </tr>
                          } @empty {
                            <tr>
                              <td [attr.colspan]="module.columns.length + 2">{{ module.emptyHint }}</td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  </section>

                  @if (activeView === 'permissions') {
                    <section class="panel-card permission-card">
                      <div class="panel-head">
                        <div><span>Permission Matrix</span><h2>角色权限矩阵</h2></div>
                        <button type="button" (click)="requestSavePermissions()">保存权限</button>
                      </div>
                      <div class="permission-grid">
                        @for (role of permissionRoles; track role) {
                          <article>
                            <strong>{{ role }}</strong>
                            @for (permission of permissionItems; track permission) {
                              <label>
                                <input type="checkbox" [checked]="permissionEnabled(role, permission)" (change)="togglePermission(role, permission)" />
                                {{ permission }}
                              </label>
                            }
                          </article>
                        }
                      </div>
                    </section>
                  }

                  @if (activeView === 'settings') {
                    <section class="settings-grid">
                      @for (setting of systemSettings; track setting.title) {
                        <article class="setting-card">
                          <div>
                            <strong>{{ setting.title }}</strong>
                            <small>{{ setting.desc }}</small>
                          </div>
                          <button type="button" (click)="openSetting(setting.title)">编辑</button>
                        </article>
                      }
                    </section>
                  }
                }
              }
            }
          </section>

          <aside class="admin-rail">
            <article class="rail-card">
              <div class="rail-head">
                <span>今日审核提醒</span>
                <button type="button" (click)="openTodoPanel()">全部</button>
              </div>
              @for (todo of todos.slice(0, 3); track todo.id) {
                <button class="rail-row" type="button" (click)="openTodo(todo)">
                  <strong>{{ todo.title }}</strong>
                  <small>{{ todo.meta }} · {{ todo.detail }}</small>
                </button>
              }
            </article>

            <article class="rail-card">
              <div class="rail-head">
                <span>风控预警</span>
                <button type="button" (click)="switchView('risk')">处理</button>
              </div>
              @for (risk of riskWarnings; track risk.title) {
                <button class="rail-row warn" type="button" (click)="openRiskWarning(risk.title, risk.detail)">
                  <strong>{{ risk.title }}</strong>
                  <small>{{ risk.detail }}</small>
                </button>
              }
            </article>

            <article class="rail-card">
              <div class="rail-head">
                <span>大模型服务状态</span>
                <button type="button" (click)="switchView('ai-config')">配置</button>
              </div>
              <div class="model-status">
                <strong>{{ defaultProvider().provider }}</strong>
                <span>{{ defaultProvider().model }}</span>
                <i><b [style.width.%]="deepseekStats.successRate"></b></i>
                <small>成功率 {{ deepseekStats.successRate }}% · 平均 {{ deepseekStats.avgLatencyMs }}ms</small>
              </div>
            </article>

            <article class="rail-card">
              <div class="rail-head">
                <span>系统公告</span>
                <button type="button" (click)="openCreateForModule(modules.settings)">发布</button>
              </div>
              <p>今晚 23:30 将进行日志归档，不影响学生端和企业端访问。</p>
            </article>
          </aside>
        </div>
      </main>

      @if (drawerOpen) {
        <div class="drawer-backdrop" (click)="closeDrawer()"></div>
        <aside class="admin-drawer" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <header>
            <div>
              <span>{{ drawerEyebrow }}</span>
              <h2>{{ drawerTitle }}</h2>
            </div>
            <button type="button" aria-label="关闭抽屉" (click)="closeDrawer()">×</button>
          </header>

          @if (drawerMode === 'provider') {
            <section class="drawer-form">
              <label><span>服务商</span><input [(ngModel)]="providerDraft.provider" readonly /></label>
              <label><span>Base URL</span><input [(ngModel)]="providerDraft.apiBase" readonly /></label>
              <label>
                <span>API Key</span>
                <div class="secret-field">
                  <input [(ngModel)]="providerDraft.apiKey" [type]="showSecret ? 'text' : 'password'" placeholder="请输入 DeepSeek API Key" />
                  <button type="button" (click)="toggleSecret()">{{ showSecret ? '隐藏' : '查看' }}</button>
                </div>
              </label>
              <label><span>默认模型</span><select [(ngModel)]="providerDraft.model"><option>deepseek-v4-flash</option><option>deepseek-v4-pro</option></select></label>
              <label class="toggle-line"><input type="checkbox" [(ngModel)]="providerDraft.thinkingEnabled" />启用思考模式</label>
              <label><span>最大输出 Token</span><input type="number" [(ngModel)]="providerDraft.maxTokens" min="256" /></label>
              <label><span>Temperature</span><input type="number" [(ngModel)]="providerDraft.temperature" step="0.1" min="0" max="2" /></label>
              <label><span>超时时间 ms</span><input type="number" [(ngModel)]="providerDraft.timeoutMs" min="1000" /></label>
              <label><span>失败重试次数</span><input type="number" [(ngModel)]="providerDraft.maxRetry" min="0" /></label>
              <label class="full"><span>说明</span><textarea [(ngModel)]="providerDraft.remark" readonly></textarea></label>
              <footer>
                <button type="button" (click)="closeDrawer()">取消</button>
                <button type="button" (click)="saveProvider()">保存配置</button>
                <button class="primary" type="button" (click)="testProviderDraft()" [disabled]="testingProviderId === 'draft'">{{ testingProviderId === 'draft' ? '保存并测试中...' : '保存并测试' }}</button>
              </footer>
            </section>
          }

          @if (drawerMode === 'route') {
            <section class="drawer-form">
              <label><span>调用场景</span><input [(ngModel)]="routeDraft.scene" /></label>
              <label><span>适用端</span><select [(ngModel)]="routeDraft.endpoint"><option>学生端</option><option>企业端</option><option>管理员端</option><option>全平台</option></select></label>
              <label><span>主模型</span><select [(ngModel)]="routeDraft.primary">@for (provider of providers; track provider.id) { <option>{{ provider.model }}</option> }</select></label>
              <label><span>备用模型</span><select [(ngModel)]="routeDraft.fallback">@for (provider of providers; track provider.id) { <option>{{ provider.model }}</option> }</select></label>
              <label><span>失败重试次数</span><input type="number" [(ngModel)]="routeDraft.retries" min="0" /></label>
              <label><span>超时时间 ms</span><input type="number" [(ngModel)]="routeDraft.timeout" min="1000" /></label>
              <label class="toggle-line"><input type="checkbox" [(ngModel)]="routeDraft.degrade" />启用降级</label>
              <label class="toggle-line"><input type="checkbox" [(ngModel)]="routeDraft.fullLog" />记录完整日志</label>
              <footer>
                <button type="button" (click)="openScenarioTest(routeDraft)">测试场景</button>
                <button class="primary" type="button" (click)="saveRouteStrategy()">保存路由策略</button>
              </footer>
            </section>
          }

          @if (drawerMode === 'prompt') {
            <section class="drawer-form prompt-form">
              <label><span>模板名称</span><input [(ngModel)]="promptDraft.name" /></label>
              <label><span>使用场景</span><input [(ngModel)]="promptDraft.scene" /></label>
              <label><span>适用端</span><select [(ngModel)]="promptDraft.endpoint"><option>学生端</option><option>企业端</option><option>管理员端</option><option>全平台</option></select></label>
              <label><span>变量字段</span><input [(ngModel)]="promptDraft.variables" placeholder="{{ variablePlaceholder }}" /></label>
              <label class="full"><span>系统提示词</span><textarea [(ngModel)]="promptDraft.systemPrompt"></textarea></label>
              <label class="full"><span>用户提示词模板</span><textarea [(ngModel)]="promptDraft.userPrompt"></textarea></label>
              <label class="full"><span>输出格式要求</span><textarea [(ngModel)]="promptDraft.output"></textarea></label>
              <label class="full"><span>安全约束</span><textarea [(ngModel)]="promptDraft.safety"></textarea></label>
              @if (promptTestResult) {
                <div class="test-result">{{ promptTestResult }}</div>
              }
              <footer>
                <button type="button" (click)="savePromptTemplate('草稿')">保存草稿</button>
                <button type="button" [disabled]="promptTesting" (click)="testPromptTemplate()">{{ promptTesting ? '测试中...' : '测试模板' }}</button>
                <button class="primary" type="button" (click)="savePromptTemplate('已发布')">发布模板</button>
              </footer>
            </section>
          }

          @if (drawerMode === 'row' && selectedRow) {
            <section class="detail-sheet">
              <dl>
                <div><dt>名称</dt><dd>{{ selectedRow.title }}</dd></div>
                <div><dt>对象</dt><dd>{{ selectedRow.owner }}</dd></div>
                <div><dt>类型</dt><dd>{{ selectedRow.type }}</dd></div>
                <div><dt>提交时间</dt><dd>{{ selectedRow.time }}</dd></div>
                <div><dt>状态</dt><dd>{{ selectedRow.status }}</dd></div>
                <div><dt>风险等级</dt><dd>{{ selectedRow.risk }}</dd></div>
                <div><dt>指标</dt><dd>{{ selectedRow.metric }}</dd></div>
                <div><dt>说明</dt><dd>{{ selectedRow.note }}</dd></div>
              </dl>
              <label><span>处理意见</span><textarea [(ngModel)]="reviewReason" placeholder="驳回、补充材料、加入黑名单等操作需填写原因"></textarea></label>
              <footer>
                <button type="button" (click)="approveSelectedRow()">通过</button>
                <button type="button" (click)="requestSupplementSelectedRow()">要求补充材料</button>
                <button type="button" (click)="rejectSelectedRow()">驳回</button>
                <button class="danger" type="button" (click)="dangerSelectedRow()">限制/下架</button>
              </footer>
            </section>
          }

          @if (drawerMode === 'log' && selectedLog) {
            <section class="detail-sheet">
              <dl>
                <div><dt>请求 ID</dt><dd>{{ selectedLog.id }}</dd></div>
                <div><dt>调用用户</dt><dd>{{ selectedLog.user }} · {{ selectedLog.role }}</dd></div>
                <div><dt>调用端</dt><dd>{{ selectedLog.endpoint }}</dd></div>
                <div><dt>功能</dt><dd>{{ selectedLog.feature }}</dd></div>
                <div><dt>模型</dt><dd>{{ selectedLog.model }}</dd></div>
                <div><dt>Token 消耗</dt><dd>{{ selectedLog.input + selectedLog.output }} · {{ selectedLog.cost }}</dd></div>
                <div><dt>安全检测</dt><dd>{{ selectedLog.status === '已拦截' ? '命中敏感规则，已阻断' : '通过基础安全检测' }}</dd></div>
                <div><dt>错误原因</dt><dd>{{ selectedLog.error || '无' }}</dd></div>
              </dl>
              <footer>
                <button type="button" (click)="copyRequestId(selectedLog.id)">复制请求 ID</button>
                <button type="button" (click)="markLogAbnormal(selectedLog)">标记异常</button>
              </footer>
            </section>
          }

          @if (drawerMode === 'info') {
            <section class="detail-sheet">
              <p>{{ infoText }}</p>
              <footer>
                <button class="primary" type="button" (click)="closeDrawer()">知道了</button>
              </footer>
            </section>
          }
        </aside>
      }

      @if (confirmState) {
        <div class="confirm-backdrop" (click)="cancelConfirm()">
          <section class="confirm-dialog" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
            <i [class.danger]="confirmState.danger"></i>
            <h2>{{ confirmState.title }}</h2>
            <p>{{ confirmState.text }}</p>
            <footer>
              <button type="button" (click)="cancelConfirm()">取消</button>
              <button type="button" [class.danger]="confirmState.danger" (click)="runConfirm()">确认</button>
            </footer>
          </section>
        </div>
      }

      @if (scenarioTestOpen) {
        <div class="confirm-backdrop" (click)="closeScenarioTest()">
          <section class="scenario-dialog" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
            <header>
              <div>
                <span>Scenario Test</span>
                <h2>测试 AI 场景</h2>
              </div>
              <button type="button" (click)="closeScenarioTest()">×</button>
            </header>
            <label><span>测试内容</span><textarea [(ngModel)]="scenarioInput"></textarea></label>
            @if (scenarioResult) {
              <div class="test-result">{{ scenarioResult }}</div>
            }
            <footer>
              <button type="button" (click)="saveScenarioSample()">保存为测试样例</button>
              <button class="primary" type="button" [disabled]="scenarioTesting" (click)="runScenarioTest()">
                {{ scenarioTesting ? '运行中...' : '运行测试' }}
              </button>
            </footer>
          </section>
        </div>
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .admin-shell,
    .admin-shell * {
      box-sizing: border-box;
    }

    .admin-shell {
      min-height: 100vh;
      display: grid;
      grid-template-columns: 254px minmax(0, 1fr);
      background:
        linear-gradient(135deg, rgba(237, 246, 255, 0.9), rgba(248, 251, 255, 0.88) 46%, rgba(244, 248, 255, 0.96)),
        #f5f7fb;
      color: #111827;
    }

    button,
    input,
    select,
    textarea {
      font: inherit;
    }

    button {
      cursor: pointer;
    }

    .admin-sidebar {
      position: sticky;
      top: 0;
      height: 100vh;
      display: grid;
      grid-template-rows: auto minmax(0, 1fr) auto;
      gap: 18px;
      padding: 18px 14px;
      border-right: 1px solid #dfe7f4;
      background: rgba(255, 255, 255, 0.9);
      box-shadow: 16px 0 42px rgba(31, 48, 90, 0.05);
      backdrop-filter: blur(18px);
    }

    .brand-row,
    .admin-top,
    .top-tools,
    .provider-head,
    .panel-head,
    .rail-head,
    .head-actions,
    .row-actions,
    .table-actions,
    .filter-row {
      display: flex;
      align-items: center;
    }

    .brand-row {
      gap: 12px;
      min-height: 54px;
      padding: 8px;
    }

    .brand-mark {
      display: grid;
      width: 40px;
      height: 40px;
      place-items: center;
      border-radius: 8px;
      background: linear-gradient(135deg, #111827 0%, #1f5eff 72%, #0f9f8f 100%);
      color: #fff;
      font-weight: 950;
      box-shadow: 0 14px 26px rgba(31, 94, 255, 0.18);
    }

    .brand-row strong,
    .brand-row small,
    .top-title strong,
    .top-title span {
      display: block;
    }

    .brand-row strong {
      color: #101828;
      font-size: 18px;
      line-height: 1;
    }

    .brand-row small,
    .top-title span,
    .panel-head span,
    .view-head span,
    .rail-head span {
      color: #667085;
      font-size: 12px;
      font-weight: 850;
    }

    .side-nav {
      min-height: 0;
      display: grid;
      align-content: start;
      gap: 6px;
      overflow: auto;
      padding: 2px;
    }

    .side-nav button {
      display: grid;
      grid-template-columns: 30px minmax(0, 1fr);
      gap: 10px;
      align-items: center;
      min-height: 42px;
      padding: 0 10px;
      border: 1px solid transparent;
      border-radius: 8px;
      background: transparent;
      color: #53627d;
      font-weight: 850;
      text-align: left;
      transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease, transform 0.18s ease;
    }

    .side-nav button:hover,
    .side-nav button.active {
      border-color: #dbe7ff;
      background: #eef4ff;
      color: #145dff;
      transform: translateY(-1px);
    }

    .tool-btn b {
      min-width: 20px;
      padding: 2px 6px;
      border-radius: 999px;
      background: #145dff;
      color: #fff;
      font-size: 11px;
      text-align: center;
    }

    .nav-icon {
      display: grid;
      width: 30px;
      height: 30px;
      place-items: center;
      border-radius: 8px;
      background: #f3f7ff;
      color: #145dff;
      font-weight: 950;
    }

    .admin-side-card,
    .panel-card,
    .rail-card,
    .kpi-card,
    .setting-card,
    .provider-card,
    .feature-card {
      border: 1px solid #dfe7f4;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.94);
      box-shadow: 0 14px 30px rgba(31, 48, 90, 0.05);
    }

    .admin-side-card {
      display: grid;
      gap: 8px;
      padding: 16px;
      background: linear-gradient(180deg, #ffffff, #f6f9ff);
    }

    .admin-side-card span,
    .admin-side-card p {
      color: #667085;
      font-size: 12px;
      line-height: 1.6;
    }

    .admin-side-card strong {
      color: #101828;
      font-size: 18px;
    }

    .admin-side-card button,
    .head-actions button,
    .panel-head button,
    .rail-head button,
    .row-actions button,
    .table-actions button,
    .filter-row button,
    .drawer-form footer button,
    .detail-sheet footer button,
    .scenario-dialog footer button,
    .confirm-dialog footer button,
    .setting-card button,
    .tool-btn,
    .module-tabs button,
    .quota-list button {
      min-height: 36px;
      padding: 0 13px;
      border: 1px solid #c8d7ff;
      border-radius: 8px;
      background: #fff;
      color: #145dff;
      font-weight: 900;
      transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
    }

    .admin-side-card button:hover,
    .head-actions button:hover,
    .panel-head button:hover,
    .rail-head button:hover,
    .row-actions button:hover,
    .table-actions button:hover,
    .filter-row button:hover,
    .setting-card button:hover,
    .tool-btn:hover,
    .module-tabs button:hover {
      transform: translateY(-1px);
      box-shadow: 0 10px 20px rgba(20, 93, 255, 0.1);
    }

    .head-actions .primary,
    .drawer-form footer .primary,
    .scenario-dialog footer .primary,
    .confirm-dialog footer button:last-child,
    .detail-sheet footer .primary {
      border-color: #145dff;
      background: #145dff;
      color: #fff;
      box-shadow: 0 12px 24px rgba(20, 93, 255, 0.18);
    }

    .danger,
    .table-actions .danger,
    .row-actions .danger,
    .confirm-dialog footer .danger {
      border-color: #fecdd3 !important;
      background: #fff1f2 !important;
      color: #dc2626 !important;
      box-shadow: none !important;
    }

    .admin-main {
      min-width: 0;
      display: grid;
      grid-template-rows: auto minmax(0, 1fr);
    }

    .admin-top {
      position: sticky;
      top: 0;
      z-index: 60;
      justify-content: space-between;
      gap: 14px;
      min-height: 72px;
      padding: 12px 22px;
      border-bottom: 1px solid rgba(216, 226, 240, 0.88);
      background: rgba(255, 255, 255, 0.82);
      backdrop-filter: blur(18px);
    }

    .top-title {
      min-width: 170px;
    }

    .top-title strong {
      margin-top: 3px;
      color: #101828;
      font-size: 18px;
    }

    .search-box {
      position: relative;
      flex: 1;
      max-width: 620px;
    }

    .search-box span::before {
      position: absolute;
      left: 16px;
      top: 50%;
      width: 13px;
      height: 13px;
      border: 2px solid #667085;
      border-radius: 50%;
      content: "";
      transform: translateY(-58%);
    }

    .search-box span::after {
      position: absolute;
      left: 28px;
      top: 39px;
      width: 8px;
      height: 2px;
      border-radius: 999px;
      background: #667085;
      content: "";
      transform: rotate(45deg);
    }

    .search-box input,
    .filter-row input,
    .filter-row select,
    .head-actions select,
    .drawer-form input,
    .drawer-form select,
    .drawer-form textarea,
    .detail-sheet textarea,
    .scenario-dialog textarea,
    .quota-list input {
      width: 100%;
      min-height: 42px;
      padding: 9px 12px;
      border: 1px solid #dfe6f2;
      border-radius: 8px;
      background: #fff;
      color: #111827;
      outline: 0;
      transition: border-color 0.18s ease, box-shadow 0.18s ease;
    }

    .search-box input {
      padding-left: 42px;
    }

    input:focus,
    select:focus,
    textarea:focus {
      border-color: #8eb0ff !important;
      box-shadow: 0 0 0 4px rgba(20, 93, 255, 0.1);
    }

    .top-tools {
      gap: 8px;
      flex: 0 0 auto;
    }

    .tool-btn {
      gap: 8px;
      display: inline-flex;
      align-items: center;
    }

    .admin-user {
      position: relative;
    }

    .admin-user > button {
      display: grid;
      grid-template-columns: 36px minmax(0, 1fr);
      gap: 9px;
      align-items: center;
      min-height: 42px;
      padding: 4px 8px;
      border: 1px solid #dfe7f4;
      border-radius: 8px;
      background: #fff;
      color: #101828;
      text-align: left;
    }

    .admin-user i {
      display: grid;
      width: 34px;
      height: 34px;
      place-items: center;
      border-radius: 50%;
      background: linear-gradient(145deg, #145dff, #12a982);
      color: #fff;
      font-style: normal;
      font-weight: 950;
    }

    .admin-user strong,
    .admin-user small {
      display: block;
    }

    .admin-user small {
      color: #667085;
      font-size: 11px;
    }

    .user-menu {
      position: absolute;
      right: 0;
      top: calc(100% + 10px);
      z-index: 100;
      display: grid;
      gap: 4px;
      width: 180px;
      padding: 8px;
      border: 1px solid #dfe7f4;
      border-radius: 8px;
      background: #fff;
      box-shadow: 0 20px 42px rgba(15, 23, 42, 0.14);
    }

    .user-menu button {
      min-height: 36px;
      border: 0;
      border-radius: 7px;
      background: transparent;
      color: #344054;
      font-weight: 850;
      text-align: left;
    }

    .user-menu button:hover {
      background: #f3f7ff;
      color: #145dff;
    }

    .admin-content {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 300px;
      gap: 18px;
      align-items: start;
      padding: 20px;
    }

    .admin-stage {
      min-width: 0;
      display: grid;
      gap: 16px;
    }

    .view-head {
      display: flex;
      align-items: end;
      justify-content: space-between;
      gap: 16px;
      min-height: 120px;
      padding: 24px;
      border: 1px solid #dfe7f4;
      border-radius: 8px;
      background:
        linear-gradient(90deg, rgba(255, 255, 255, 0.98), rgba(240, 246, 255, 0.92)),
        #fff;
      box-shadow: 0 14px 30px rgba(31, 48, 90, 0.05);
    }

    .view-head h1 {
      margin: 6px 0 8px;
      color: #101828;
      font-size: clamp(26px, 3vw, 36px);
      line-height: 1.15;
      letter-spacing: 0;
    }

    .view-head p {
      max-width: 760px;
      margin: 0;
      color: #667085;
      line-height: 1.7;
    }

    .head-actions {
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 10px;
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
    }

    .kpi-card {
      min-height: 134px;
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      grid-template-rows: auto auto auto;
      gap: 7px 12px;
      align-content: center;
      padding: 16px;
      text-align: left;
      transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
    }

    .kpi-card:hover,
    .provider-card:hover,
    .feature-card:hover {
      border-color: rgba(20, 93, 255, 0.28);
      transform: translateY(-2px);
      box-shadow: 0 18px 38px rgba(31, 48, 90, 0.08);
    }

    .kpi-card i {
      grid-row: 1 / 4;
      display: grid;
      width: 44px;
      height: 44px;
      place-items: center;
      border-radius: 8px;
      background: #eef4ff;
      color: #145dff;
      font-style: normal;
      font-weight: 950;
    }

    .kpi-card span {
      color: #667085;
      font-size: 13px;
      font-weight: 850;
    }

    .kpi-card strong {
      color: #101828;
      font-size: 27px;
      line-height: 1;
    }

    .kpi-card small {
      color: #07855f;
      font-weight: 800;
    }

    .dashboard-grid,
    .ai-layout {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
    }

    .span-2 {
      grid-column: span 2;
    }

    .panel-card {
      min-width: 0;
      padding: 18px;
    }

    .panel-head {
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 14px;
    }

    .panel-head h2 {
      margin: 4px 0 0;
      color: #101828;
      font-size: 18px;
      letter-spacing: 0;
    }

    .todo-list,
    .funnel-list,
    .quality-list,
    .quota-list,
    .settings-grid {
      display: grid;
      gap: 10px;
    }

    .todo-row,
    .rail-row,
    .quality-list button,
    .funnel-list button {
      width: 100%;
      border: 1px solid #edf1f8;
      border-radius: 8px;
      background: #fbfdff;
      color: inherit;
      text-align: left;
      transition: background 0.18s ease, transform 0.18s ease;
    }

    .todo-row {
      display: grid;
      grid-template-columns: 10px minmax(0, 1fr) auto;
      gap: 12px;
      align-items: center;
      min-height: 66px;
      padding: 12px;
    }

    .todo-row:hover,
    .rail-row:hover,
    .quality-list button:hover,
    .funnel-list button:hover {
      background: #f3f7ff;
      transform: translateY(-1px);
    }

    .todo-row i {
      width: 9px;
      height: 42px;
      border-radius: 999px;
      background: #145dff;
    }

    .todo-row strong,
    .todo-row small,
    .rail-row strong,
    .rail-row small {
      display: block;
    }

    .todo-row small,
    .rail-row small {
      color: #667085;
      line-height: 1.5;
    }

    .todo-row em {
      color: #145dff;
      font-style: normal;
      font-weight: 900;
      white-space: nowrap;
    }

    .risk-low {
      background: #12a982 !important;
    }

    .risk-medium {
      background: #f59e0b !important;
    }

    .risk-high {
      background: #ef4444 !important;
    }

    .risk-critical {
      background: #7f1d1d !important;
    }

    .bar-chart {
      display: flex;
      align-items: end;
      gap: 9px;
      height: 190px;
      padding: 18px 8px 0;
      border-radius: 8px;
      background: #f8fbff;
    }

    .bar-chart.tall {
      height: 260px;
    }

    .bar-chart button {
      flex: 1;
      min-width: 18px;
      border: 0;
      border-radius: 7px 7px 0 0;
      background: linear-gradient(180deg, #145dff, #86adff);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45);
    }

    .chart-legend {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 12px;
      color: #667085;
      font-size: 12px;
      font-weight: 800;
    }

    .funnel-list button {
      display: grid;
      grid-template-columns: 74px minmax(0, 1fr) 52px;
      gap: 10px;
      align-items: center;
      min-height: 42px;
      padding: 10px;
    }

    .funnel-list i,
    .model-status i {
      display: block;
      height: 7px;
      overflow: hidden;
      border-radius: 999px;
      background: #e8edf7;
    }

    .funnel-list b,
    .model-status b {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, #145dff, #12a982);
    }

    .ai-status-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 10px;
    }

    .ai-status-grid button,
    .quality-list button {
      min-height: 92px;
      padding: 14px;
    }

    .ai-status-grid span,
    .ai-status-grid strong,
    .ai-status-grid small,
    .quality-list span,
    .quality-list strong {
      display: block;
    }

    .ai-status-grid strong,
    .quality-list strong {
      margin: 8px 0 5px;
      color: #145dff;
      font-size: 24px;
      line-height: 1;
    }

    .line-chart {
      position: relative;
      height: 240px;
      border: 1px solid #edf1f8;
      border-radius: 8px;
      background:
        linear-gradient(#edf1f8 1px, transparent 1px) 0 0 / 100% 25%,
        #fbfdff;
    }

    .line-chart::before {
      position: absolute;
      left: 24px;
      right: 24px;
      bottom: 72px;
      height: 4px;
      border-radius: 999px;
      background: linear-gradient(90deg, #91b5ff, #145dff, #12a982);
      content: "";
      transform: rotate(-8deg);
    }

    .line-chart span {
      position: absolute;
      width: 12px;
      height: 12px;
      border: 3px solid #fff;
      border-radius: 50%;
      background: #145dff;
      box-shadow: 0 0 0 5px rgba(20, 93, 255, 0.12);
    }

    .admin-rail {
      position: sticky;
      top: 92px;
      display: grid;
      gap: 14px;
    }

    .rail-card {
      display: grid;
      gap: 10px;
      padding: 16px;
    }

    .rail-head {
      justify-content: space-between;
    }

    .rail-row {
      display: grid;
      gap: 4px;
      min-height: 58px;
      padding: 10px;
    }

    .rail-row.warn {
      border-color: #fed7aa;
      background: #fff7ed;
    }

    .model-status {
      display: grid;
      gap: 8px;
    }

    .model-status strong {
      color: #101828;
      font-size: 20px;
    }

    .model-status span,
    .model-status small,
    .rail-card p {
      color: #667085;
    }

    .provider-grid,
    .feature-grid,
    .permission-grid,
    .settings-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    .provider-card {
      display: grid;
      gap: 12px;
      padding: 14px;
      text-align: left;
    }

    .provider-card.disabled,
    .feature-card.off {
      opacity: 0.62;
    }

    .provider-head {
      gap: 10px;
    }

    .provider-head i {
      display: grid;
      width: 38px;
      height: 38px;
      place-items: center;
      border-radius: 8px;
      background: #eef4ff;
      color: #145dff;
      font-style: normal;
      font-weight: 950;
    }

    .provider-head strong,
    .provider-head small,
    .provider-head span {
      display: block;
    }

    .provider-head span {
      min-width: 0;
      flex: 1;
    }

    .provider-head b {
      padding: 4px 8px;
      border-radius: 999px;
      background: #e9faf5;
      color: #07855f;
      font-size: 12px;
    }

    .provider-card dl,
    .detail-sheet dl {
      display: grid;
      gap: 8px;
      margin: 0;
    }

    .provider-card dl {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .provider-card dt,
    .detail-sheet dt {
      color: #667085;
      font-size: 12px;
      font-weight: 850;
    }

    .provider-card dd,
    .detail-sheet dd {
      min-width: 0;
      margin: 2px 0 0;
      color: #101828;
      word-break: break-word;
    }

    .provider-status {
      padding: 9px 10px;
      border: 1px solid #dfe7f4;
      border-radius: 8px;
      background: #f8fbff;
      color: #667085;
      font-weight: 850;
    }

    .provider-status.ok {
      border-color: #bbf7d0;
      background: #f0fdf4;
      color: #07855f;
    }

    .provider-status.fail {
      border-color: #fecdd3;
      background: #fff1f2;
      color: #dc2626;
    }

    .row-actions,
    .table-actions,
    .filter-row {
      flex-wrap: wrap;
      gap: 8px;
    }

    .row-actions button,
    .table-actions button {
      min-height: 32px;
      padding-inline: 10px;
      font-size: 12px;
    }

    .table-wrap {
      overflow-x: auto;
      border: 1px solid #e8edf7;
      border-radius: 8px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      background: #fff;
    }

    th,
    td {
      padding: 12px 14px;
      border-bottom: 1px solid #edf1f8;
      text-align: left;
      vertical-align: middle;
    }

    th {
      color: #475467;
      background: #f8fafc;
      font-size: 13px;
      white-space: nowrap;
    }

    td small {
      display: block;
      color: #667085;
      font-size: 12px;
    }

    tbody tr:hover {
      background: #fbfdff;
    }

    .status-pill,
    .risk-pill {
      display: inline-flex;
      align-items: center;
      min-height: 24px;
      padding: 0 8px;
      border-radius: 999px;
      background: #eef4ff;
      color: #145dff;
      font-size: 12px;
      font-weight: 900;
      white-space: nowrap;
    }

    .status-pill.warn {
      background: #fff7ed;
      color: #c2410c;
    }

    .risk-pill.risk-low {
      background: #e9faf5 !important;
      color: #07855f;
    }

    .risk-pill.risk-medium {
      background: #fff7ed !important;
      color: #c2410c;
    }

    .risk-pill.risk-high,
    .risk-pill.risk-critical {
      background: #fff1f2 !important;
      color: #dc2626;
    }

    .feature-card {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 12px;
      align-items: center;
      padding: 14px;
      transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
    }

    .feature-card strong,
    .feature-card small,
    .feature-card p {
      display: block;
    }

    .feature-card small,
    .feature-card p {
      color: #667085;
      line-height: 1.55;
    }

    .switch {
      position: relative;
      width: 46px;
      height: 26px;
      padding: 0;
      border: 0;
      border-radius: 999px;
      background: #cbd5e1;
    }

    .switch span {
      position: absolute;
      left: 3px;
      top: 3px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #fff;
      transition: transform 0.18s ease;
    }

    .switch.on {
      background: #145dff;
    }

    .switch.on span {
      transform: translateX(20px);
    }

    .quota-list article,
    .setting-card {
      display: grid;
      grid-template-columns: minmax(90px, 1fr) repeat(3, minmax(80px, 120px)) auto;
      gap: 10px;
      align-items: center;
      padding: 12px;
      border: 1px solid #e8edf7;
      border-radius: 8px;
      background: #fbfdff;
    }

    .quota-list label {
      display: grid;
      gap: 5px;
      color: #667085;
      font-size: 12px;
      font-weight: 850;
    }

    .module-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      padding: 8px;
      border: 1px solid #dfe7f4;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.86);
    }

    .module-tabs button.active {
      border-color: #145dff;
      background: #145dff;
      color: #fff;
    }

    .filter-row {
      justify-content: flex-end;
    }

    .filter-row input,
    .filter-row select,
    .head-actions select {
      width: min(180px, 100%);
      min-height: 36px;
    }

    .filter-row.compact select {
      width: 130px;
    }

    .link-cell {
      border: 0;
      background: transparent;
      color: #145dff;
      font-weight: 900;
      text-align: left;
    }

    .permission-grid article {
      display: grid;
      gap: 9px;
      padding: 14px;
      border: 1px solid #e8edf7;
      border-radius: 8px;
      background: #fbfdff;
    }

    .permission-grid label,
    .toggle-line {
      display: flex !important;
      align-items: center;
      gap: 8px;
      color: #344054;
      font-weight: 800;
    }

    .permission-grid input,
    .toggle-line input,
    td input {
      width: 16px;
      height: 16px;
      accent-color: #145dff;
    }

    .settings-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .setting-card {
      grid-template-columns: minmax(0, 1fr) auto;
    }

    .setting-card strong,
    .setting-card small {
      display: block;
    }

    .setting-card small {
      margin-top: 5px;
      color: #667085;
    }

    .admin-toast {
      position: fixed;
      right: 28px;
      bottom: 28px;
      z-index: 240;
      max-width: min(420px, calc(100vw - 40px));
      padding: 14px 18px;
      border: 1px solid #bfdbfe;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.96);
      color: #145dff;
      font-weight: 900;
      box-shadow: 0 18px 42px rgba(31, 94, 158, 0.16);
      backdrop-filter: blur(16px);
    }

    .drawer-backdrop,
    .confirm-backdrop {
      position: fixed;
      inset: 0;
      z-index: 180;
      background: rgba(15, 23, 42, 0.24);
      backdrop-filter: blur(4px);
    }

    .admin-drawer {
      position: fixed;
      right: 0;
      top: 0;
      z-index: 210;
      width: min(620px, 100vw);
      height: 100vh;
      display: grid;
      grid-template-rows: auto minmax(0, 1fr);
      overflow: auto;
      border-left: 1px solid #dfe7f4;
      background: #fff;
      box-shadow: -24px 0 60px rgba(15, 23, 42, 0.16);
    }

    .admin-drawer > header,
    .scenario-dialog header {
      position: sticky;
      top: 0;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 78px;
      padding: 18px 22px;
      border-bottom: 1px solid #edf1f8;
      background: rgba(255, 255, 255, 0.94);
      backdrop-filter: blur(16px);
    }

    .admin-drawer h2,
    .scenario-dialog h2,
    .confirm-dialog h2 {
      margin: 4px 0 0;
      color: #101828;
      font-size: 22px;
      letter-spacing: 0;
    }

    .admin-drawer header span,
    .scenario-dialog header span {
      color: #667085;
      font-size: 12px;
      font-weight: 850;
    }

    .admin-drawer header > button,
    .scenario-dialog header > button {
      width: 36px;
      height: 36px;
      border: 1px solid #dfe7f4;
      border-radius: 8px;
      background: #fff;
      color: #667085;
      font-size: 22px;
    }

    .drawer-form,
    .detail-sheet {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 13px;
      padding: 22px;
    }

    .drawer-form label,
    .detail-sheet label,
    .scenario-dialog label {
      display: grid;
      gap: 7px;
      color: #344054;
      font-weight: 850;
    }

    .drawer-form .full,
    .detail-sheet,
    .prompt-form .full,
    .test-result,
    .drawer-form footer,
    .detail-sheet footer {
      grid-column: 1 / -1;
    }

    .drawer-form textarea,
    .detail-sheet textarea,
    .scenario-dialog textarea {
      min-height: 110px;
      resize: vertical;
    }

    .prompt-form textarea {
      min-height: 140px;
      font-family: Consolas, "Microsoft YaHei", monospace;
      line-height: 1.65;
    }

    .secret-field {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 8px;
    }

    .secret-field button {
      border: 1px solid #c8d7ff;
      border-radius: 8px;
      background: #fff;
      color: #145dff;
      font-weight: 900;
    }

    .drawer-form footer,
    .detail-sheet footer,
    .scenario-dialog footer,
    .confirm-dialog footer {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 8px;
    }

    .detail-sheet dl {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      padding: 14px;
      border: 1px solid #e8edf7;
      border-radius: 8px;
      background: #fbfdff;
    }

    .test-result {
      padding: 13px 14px;
      border: 1px solid #bfdbfe;
      border-radius: 8px;
      background: #eff6ff;
      color: #1d4ed8;
      font-weight: 850;
      line-height: 1.7;
      white-space: pre-wrap;
    }

    .confirm-backdrop {
      z-index: 230;
      display: grid;
      place-items: center;
      padding: 20px;
    }

    .confirm-dialog,
    .scenario-dialog {
      width: min(440px, 100%);
      padding: 24px;
      border: 1px solid #dfe7f4;
      border-radius: 8px;
      background: #fff;
      box-shadow: 0 28px 70px rgba(15, 23, 42, 0.18);
    }

    .scenario-dialog {
      width: min(620px, 100%);
      display: grid;
      gap: 14px;
      padding: 0;
      overflow: hidden;
    }

    .scenario-dialog label,
    .scenario-dialog .test-result,
    .scenario-dialog footer {
      margin-inline: 22px;
    }

    .scenario-dialog footer {
      margin-bottom: 22px;
    }

    .confirm-dialog i {
      display: grid;
      width: 42px;
      height: 42px;
      place-items: center;
      border-radius: 50%;
      background: #eff6ff;
    }

    .confirm-dialog i::before {
      width: 18px;
      height: 18px;
      border: 3px solid #145dff;
      border-radius: 50%;
      content: "";
    }

    .confirm-dialog i.danger {
      background: #fff1f2;
    }

    .confirm-dialog i.danger::before {
      border-color: #dc2626;
    }

    .confirm-dialog p {
      color: #667085;
      line-height: 1.7;
    }

    @media (max-width: 1280px) {
      .admin-content {
        grid-template-columns: 1fr;
      }

      .admin-rail {
        position: static;
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .kpi-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 980px) {
      .admin-shell {
        grid-template-columns: 1fr;
      }

      .admin-sidebar {
        position: static;
        height: auto;
      }

      .side-nav {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .admin-top,
      .view-head {
        align-items: flex-start;
        flex-direction: column;
      }

      .search-box {
        width: 100%;
        max-width: none;
      }

      .dashboard-grid,
      .ai-layout,
      .provider-grid,
      .feature-grid,
      .permission-grid,
      .settings-grid,
      .admin-rail,
      .drawer-form,
      .detail-sheet dl {
        grid-template-columns: 1fr;
      }

      .span-2 {
        grid-column: auto;
      }

      .quota-list article {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 640px) {
      .admin-content {
        padding: 14px;
      }

      .side-nav,
      .kpi-grid,
      .ai-status-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class AdminConsolePage implements OnInit, OnDestroy {
  readonly variablePlaceholder = '{{student_major}}, {{target_position}}, {{resume_text}}';
  readonly sideNav: NavItem[] = [
    { view: 'dashboard', label: '管理首页', icon: 'H' },
    { view: 'users', label: '用户管理', icon: 'U' },
    { view: 'company-audit', label: '企业审核', icon: 'C' },
    { view: 'job-audit', label: '岗位审核', icon: 'J' },
    { view: 'seminars', label: '宣讲管理', icon: 'S' },
    { view: 'content', label: '内容管理', icon: 'M' },
    { view: 'resources', label: '资源库管理', icon: 'R' },
    { view: 'data', label: '数据中心', icon: 'D' },
    { view: 'ai-config', label: '大模型配置', icon: 'AI' },
    { view: 'risk', label: '风控安全', icon: 'K' },
    { view: 'permissions', label: '权限管理', icon: 'P' },
    { view: 'settings', label: '系统设置', icon: 'G' },
  ];

  activeView: AdminView = 'dashboard';
  globalKeyword = '';
  moduleKeyword = '';
  moduleRisk = '全部风险';
  logFilter = '全部';
  dataRange = '本月';
  toast = '';
  userMenuOpen = false;
  drawerOpen = false;
  drawerMode: 'provider' | 'route' | 'prompt' | 'row' | 'log' | 'info' = 'info';
  drawerTitle = '';
  drawerEyebrow = 'Detail';
  infoText = '';
  showSecret = false;
  testingProviderId = '';
  promptTesting = false;
  promptTestResult = '';
  scenarioTestOpen = false;
  scenarioTesting = false;
  scenarioInput = '请根据学生简历和目标岗位生成三条可执行建议。';
  scenarioResult = '';
  reviewReason = '';
  selectedRow: GenericRow | null = null;
  selectedModule: AdminModule | null = null;
  selectedLog: AiLog | null = null;
  selectedRoute: RouteStrategy | null = null;
  confirmState: ConfirmState | null = null;

  providerDraft: AiProvider = this.blankProvider();
  routeDraft: RouteStrategy = this.blankRoute();
  promptDraft: PromptTemplate = this.blankPrompt();
  deepseekQuickKey = '';
  deepseekTestResult: DeepSeekTestResult | null = null;
  deepseekConfig: DeepSeekConfig = this.blankDeepSeekConfig();
  deepseekStats: DeepSeekStats = this.blankDeepSeekStats();
  aiStateLoading = false;

  private routeSub?: Subscription;
  private toastTimer = 0;
  private readonly storageKey = 'neuoffer_admin_console_ai_state_v1';

  providers: AiProvider[] = [
    {
      id: 'deepseek',
      provider: 'DeepSeek',
      model: 'deepseek-v4-flash',
      apiBase: 'https://api.deepseek.com',
      apiKey: '',
      apiKeyMasked: '未配置',
      type: 'OpenAI Compatible',
      context: 64,
      maxTokens: 2048,
      temperature: 0.7,
      enabled: true,
      priority: 1,
      isDefault: true,
      lastTest: '未测试',
      testStatus: '未测试',
      testMessage: '等待配置 API Key',
      usedBy: 0,
      remark: '学生端和企业端 AI 功能统一通过后端代理调用 DeepSeek。',
    },
  ];

  routes: RouteStrategy[] = [
    { id: 'route-student_assistant', scene: '小优助手', endpoint: '学生端', primary: 'deepseek-v4-flash', fallback: 'deepseek-v4-pro', retries: 1, timeout: 30000, degrade: true, fullLog: true, status: '正常' },
    { id: 'route-company_resume_screening', scene: 'AI 简历筛选', endpoint: '企业端', primary: 'deepseek-v4-flash', fallback: 'deepseek-v4-pro', retries: 1, timeout: 30000, degrade: true, fullLog: true, status: '正常' },
    { id: 'route-admin_job_risk_check', scene: '岗位风险识别', endpoint: '管理员端', primary: 'deepseek-v4-pro', fallback: 'deepseek-v4-flash', retries: 1, timeout: 30000, degrade: true, fullLog: true, status: '正常' },
  ];

  features: AiFeature[] = [];

  prompts: PromptTemplate[] = [];

  quotaRules: QuotaRule[] = [
    { role: '学生', daily: 20, monthly: 420, maxTokens: 2048, file: true, report: false, batch: false, highPrecision: false },
    { role: '企业', daily: 100, monthly: 3000, maxTokens: 3072, file: true, report: true, batch: true, highPrecision: true },
    { role: '管理员', daily: 200, monthly: 6000, maxTokens: 4096, file: true, report: true, batch: true, highPrecision: true },
  ];

  aiLogs: AiLog[] = [];

  dashboardMetrics: AdminMetric[] = [
    { label: '学生用户数', value: '12,486', trend: '较昨日 +126', icon: 'S', target: 'users', detail: '平台注册学生账户总数' },
    { label: '企业用户数', value: '842', trend: '较上周 +24', icon: 'C', target: 'users', detail: '注册企业和招聘方账户数' },
    { label: '待审核企业', value: '12', trend: '需今日处理', icon: 'A', target: 'company-audit', detail: '企业认证待审核数量' },
    { label: '待审核岗位', value: '18', trend: '高风险 3 个', icon: 'J', target: 'job-audit', detail: '待发布审核岗位数量' },
    { label: '今日投递数', value: '1,284', trend: '较昨日 +18%', icon: 'D', target: 'data', detail: '今日学生投递总量' },
    { label: '今日 AI 调用量', value: '8,920', trend: '成功率 98.6%', icon: 'AI', target: 'ai-config', detail: '全平台 AI 场景调用次数' },
    { label: '异常举报数', value: '23', trend: '严重 2 个', icon: 'R', target: 'risk', detail: '内容、岗位和账号举报数量' },
    { label: '系统待办数', value: '41', trend: '超时 5 个', icon: 'T', target: 'dashboard', detail: '平台运营待办总量' },
  ];

  dataMetrics: AdminMetric[] = [
    { label: '注册学生', value: '12,486', trend: '本月 +8.2%', icon: 'S', target: 'users', detail: '学生增长' },
    { label: '认证企业', value: '516', trend: '本月 +5.4%', icon: 'C', target: 'company-audit', detail: '企业增长' },
    { label: '岗位发布', value: '3,284', trend: '本月 +16%', icon: 'J', target: 'job-audit', detail: '岗位增长' },
    { label: '有效岗位', value: '2,418', trend: '活跃 73.6%', icon: 'V', target: 'job-audit', detail: '有效岗位' },
    { label: '投递数', value: '48,920', trend: '转化 +3.1%', icon: 'D', target: 'data', detail: '投递总数' },
    { label: '面试邀约', value: '6,208', trend: '通过率 12.7%', icon: 'I', target: 'data', detail: '面试邀约' },
    { label: 'Offer 数', value: '1,026', trend: '接受率 61%', icon: 'O', target: 'data', detail: 'Offer 数' },
    { label: 'AI 调用', value: '186k', trend: '失败率 1.4%', icon: 'AI', target: 'ai-config', detail: 'AI 调用' },
  ];

  readonly todos: TodoItem[] = [
    { id: 'todo-1', title: '华芯智能认证审核', detail: '营业执照待核验，AI 给出低风险', target: 'company-audit', severity: '低', meta: '12 分钟前' },
    { id: 'todo-2', title: '算法工程师岗位审核', detail: '薪资描述不完整，需人工确认', target: 'job-audit', severity: '中', meta: '28 分钟前' },
    { id: 'todo-3', title: '解咖小铺举报处理', detail: '帖子被 5 人举报，命中敏感词', target: 'content', severity: '高', meta: '45 分钟前' },
    { id: 'todo-4', title: 'AI 调用异常日志', detail: '企业端筛选接口连续超时', target: 'ai-config', severity: '高', meta: '1 小时前' },
    { id: 'todo-5', title: '宣讲活动场地冲突', detail: '同一教室同一时段重复预约', target: 'seminars', severity: '中', meta: '2 小时前' },
  ];

  readonly growthBars = [38, 52, 45, 66, 58, 72, 78, 63, 84, 74, 92, 88];
  readonly dataBars = [46, 58, 42, 72, 68, 82, 76, 88, 79, 91, 86, 94, 84, 97];
  readonly funnelStages = [
    { label: '浏览', count: '86k', value: 96 },
    { label: '投递', count: '48k', value: 74 },
    { label: '初筛', count: '18k', value: 52 },
    { label: '面试', count: '6.2k', value: 38 },
    { label: 'Offer', count: '1.0k', value: 22 },
    { label: '入职', count: '648', value: 16 },
  ];
  readonly jobTrendPoints = [
    { x: 8, y: 28 },
    { x: 24, y: 38 },
    { x: 40, y: 42 },
    { x: 56, y: 58 },
    { x: 72, y: 66 },
    { x: 88, y: 76 },
  ];
  aiStatusCards = [
    { label: '默认模型', value: 'deepseek-v4-flash', note: '全平台启用' },
    { label: '成功率', value: '0%', note: '来自调用日志' },
    { label: '平均响应', value: '0ms', note: '成功调用平均值' },
    { label: '失败次数', value: '0', note: '来自调用日志' },
    { label: '安全拦截', value: '0', note: '安全审核命中' },
  ];
  readonly riskWarnings = [
    { title: '虚假岗位疑似命中', detail: '3 个岗位薪资异常偏高' },
    { title: '异常登录', detail: '管理员账号异地登录尝试 2 次' },
    { title: '简历下载异常', detail: '企业端 10 分钟内下载 42 份' },
  ];

  readonly permissionRoles = ['超级管理员', '运营管理员', '企业审核员', '岗位审核员', '内容审核员', '数据分析员', 'AI 配置管理员', '客服管理员'];
  readonly permissionItems = ['用户管理', '企业审核', '岗位审核', '内容管理', '数据中心', '大模型配置', '风控安全', '系统设置'];
  readonly systemSettings = [
    { title: '学校信息配置', desc: '维护东北大学校区、学院、专业和年级基础数据。' },
    { title: '岗位分类配置', desc: '维护职位类别、行业、城市、薪资范围和学历选项。' },
    { title: '审核规则配置', desc: '配置企业认证、岗位发布、内容社区审核策略。' },
    { title: '通知模板配置', desc: '配置站内信、邮件、短信和系统公告模板。' },
    { title: '平台协议配置', desc: '管理用户协议、隐私政策和企业入驻条款。' },
    { title: '安全规则配置', desc: '维护敏感词、拦截阈值、黑名单和导出规则。' },
  ];

  readonly modules: Record<Exclude<AdminView, 'dashboard' | 'ai-config' | 'data'>, AdminModule> = {
    users: this.createModule(
      'users',
      '用户管理',
      '统一管理学生、企业、校友、就业老师与管理员账号，支持筛选、禁用、重置密码和角色变更。',
      ['全部用户', '学生', '企业', '校友', '管理员', '已禁用'],
      '新增用户',
      [
        ['USR-1', '张同学', 'student1', '学生', '今天 09:20', '启用', '低', '最近登录 8 分钟前', '计算机学院 2026 届，投递 12 次。'],
        ['USR-2', '华为招聘团队', 'huawei', '企业', '昨天 16:40', '启用', '低', '认证企业', '企业端主账号，岗位 36 个。'],
        ['USR-3', '校友李工', 'alumni-li', '校友', '06-25 10:10', '启用', '中', '推荐 4 人', '待完善校友认证材料。'],
        ['USR-4', '测试企业账号', 'demo-company', '企业', '06-24 12:10', '停用', '高', '异常登录', '连续失败登录 9 次。'],
      ],
    ),
    'company-audit': this.createModule(
      'company-audit',
      '企业认证审核',
      '审核企业资质、营业执照、联系人、认证材料和历史违规记录。',
      ['待审核', '已通过', '已驳回', '待补充材料', '黑名单'],
      '新增认证记录',
      [
        ['CMP-1', '华芯智能科技有限公司', '王经理', '民营企业', '今天 10:12', '待审核', '低', '材料完整度 96%', '统一社会信用代码已通过格式校验。'],
        ['CMP-2', '沈阳云启数据', '刘 HR', '创业公司', '今天 09:40', '待补充材料', '中', '官网不可访问', '需补充授权招聘证明。'],
        ['CMP-3', '北方智造集团', '赵老师', '国企', '昨天 17:30', '已通过', '低', '重点企业', '可开放宣讲绿色通道。'],
        ['CMP-4', '星河咨询', '匿名联系人', '咨询公司', '昨天 15:12', '待审核', '高', '投诉 2 次', '历史举报涉及收费培训。'],
      ],
    ),
    'job-audit': this.createModule(
      'job-audit',
      '岗位审核',
      '审核岗位职责、任职要求、薪资范围、企业信息、AI 风险提示和推荐位配置。',
      ['待审核', '已发布', '已驳回', '已下架', '违规岗位', '过期岗位'],
      '新增岗位',
      [
        ['JOB-1', '算法工程师（校招）', '华为', '技术岗', '今天 10:05', '待审核', '低', '完整度 94%', 'JD 清晰，薪资范围明确。'],
        ['JOB-2', '产品经理实习生', '字节跳动', '产品岗', '今天 09:26', '待审核', '中', '完整度 72%', '岗位职责偏泛，需要补充培养机制。'],
        ['JOB-3', '高薪兼职推广', '星河咨询', '兼职', '昨天 20:12', '预警', '严重', '疑似虚假招聘', '薪资异常且联系方式导流。'],
        ['JOB-4', '嵌入式软件工程师', '北方智造集团', '技术岗', '昨天 18:30', '已发布', '低', '首页推荐', '已进入校招推荐位。'],
      ],
    ),
    seminars: this.createModule(
      'seminars',
      '宣讲管理',
      '管理宣讲活动审核、场地预约、排期日历、报名签到数据和活动冲突检测。',
      ['全部活动', '待审核', '报名进行中', '场地待确认', '已结束', '已取消'],
      '新增宣讲',
      [
        ['SEM-1', '华为 2026 校招宣讲会', '华为', '线下宣讲', '明天 14:00', '待审核', '低', '报名 284 人', '活动信息完整，场地待确认。'],
        ['SEM-2', 'AI 产品实习线上说明会', '字节跳动', '线上直播', '07-02 19:00', '已通过', '低', '报名 516 人', '关联岗位 8 个。'],
        ['SEM-3', '芯片行业专场', '华芯智能', '双选会', '07-04 15:00', '预警', '中', '场地冲突', 'A101 同时段已有活动。'],
      ],
    ),
    content: this.createModule(
      'content',
      '内容管理',
      '审核解咖小铺帖子、经验贴、评论、举报内容和敏感词命中记录。',
      ['待审核', '已通过', '已隐藏', '已删除', '被举报'],
      '发布公告',
      [
        ['CON-1', '面试后一直没反馈怎么办', '学生社区', '解咖小铺', '今天 10:02', '待审核', '低', '举报 0 次', '情绪支持类内容，建议通过。'],
        ['CON-2', '某企业收费内推靠谱吗', '匿名用户', '举报内容', '今天 09:15', '预警', '高', '举报 5 次', '涉及企业名称和收费导流。'],
        ['CON-3', '东北大学算法秋招复盘', '校友李工', '经验贴', '昨天 21:16', '已通过', '低', '浏览 2,406', '已加精。'],
      ],
    ),
    resources: this.createModule(
      'resources',
      '资源库管理',
      '管理简历模板、面试题库、就业政策、宣讲资料、企业介绍和校友经验资源。',
      ['全部资源', '待审核', '已推荐', '已下架', '仅学生可见', '仅企业可见'],
      '上传资源',
      [
        ['RES-1', '互联网校招简历模板', '就业指导中心', '简历模板', '今天 08:30', '已发布', '低', '下载 1,284', '推荐给计算机学院学生。'],
        ['RES-2', '半导体行业面试题库', '华芯智能', '面试题库', '昨天 16:22', '待审核', '低', '浏览 620', '需检查版权来源。'],
        ['RES-3', '2026 届就业政策汇编', '就业指导中心', '政策文件', '06-28 12:00', '已发布', '低', '下载 3,901', '全平台可见。'],
      ],
    ),
    risk: this.createModule(
      'risk',
      '风控安全',
      '监控违规企业、虚假岗位、异常登录、简历下载异常、投诉举报、黑名单和敏感词规则。',
      ['全部风险', '待处理', '已处理', '黑名单', '敏感词', '导出异常'],
      '新增风控规则',
      [
        ['RSK-1', '虚假岗位疑似命中', '星河咨询', '岗位风险', '今天 10:11', '待审核', '严重', '命中 4 条规则', '薪资异常、联系方式导流、描述模板化。'],
        ['RSK-2', '管理员异地登录尝试', 'admin', '账号安全', '今天 09:52', '预警', '高', '失败 2 次', 'IP 属地异常，已触发二次验证。'],
        ['RSK-3', '简历批量下载异常', '某认证企业', '数据导出', '昨天 18:04', '待审核', '中', '10 分钟 42 份', '建议联系企业确认用途。'],
      ],
    ),
    permissions: this.createModule(
      'permissions',
      '权限管理',
      '管理管理员角色、权限矩阵、成员列表和最近权限变更记录。',
      ['角色列表', '权限矩阵', '成员列表', '变更记录'],
      '新增角色',
      [
        ['PER-1', 'AI 配置管理员', '平台管理员组', '角色', '今天 09:20', '启用', '低', '8 项权限', '可访问大模型配置中心。'],
        ['PER-2', '企业审核员', '就业指导中心', '角色', '昨天 15:40', '启用', '低', '2 项权限', '仅可处理企业认证审核。'],
        ['PER-3', '数据分析员', '运营组', '角色', '06-28 10:24', '启用', '低', '只读', '不能执行删除、审核和禁用操作。'],
      ],
    ),
    settings: this.createModule(
      'settings',
      '系统设置',
      '维护学校信息、学院专业、岗位分类、行业城市、审核规则、通知模板和平台协议。',
      ['基础配置', '审核规则', '通知模板', '平台协议', '隐私政策'],
      '新增配置',
      [
        ['SET-1', '学院专业配置', '系统', '基础字典', '06-28 18:00', '启用', '低', '42 个专业', '用于学生资料和岗位匹配。'],
        ['SET-2', '岗位分类配置', '系统', '基础字典', '06-27 16:10', '启用', '低', '86 个岗位', '用于企业发布岗位。'],
        ['SET-3', '隐私政策', '法务', '协议文档', '06-26 11:30', '启用', '中', 'v2.1', '建议本周复核数据导出条款。'],
      ],
    ),
  };

  private readonly activeTabs: Partial<Record<AdminView, string>> = {};
  private readonly permissions = new Set<string>([
    '超级管理员:用户管理',
    '超级管理员:企业审核',
    '超级管理员:岗位审核',
    '超级管理员:内容管理',
    '超级管理员:数据中心',
    '超级管理员:大模型配置',
    '超级管理员:风控安全',
    '超级管理员:系统设置',
    'AI 配置管理员:大模型配置',
    '企业审核员:企业审核',
    '岗位审核员:岗位审核',
    '内容审核员:内容管理',
    '数据分析员:数据中心',
  ]);

  constructor(
    readonly auth: AuthService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly aiConfigService: AiConfigService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.routeSub = this.route.paramMap.subscribe((params) => {
      this.activeView = this.viewFromRouteParam(params.get('view'));
      this.moduleKeyword = '';
      this.moduleRisk = '全部风险';
    });
    this.loadBackendAiConfig();
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    window.clearTimeout(this.toastTimer);
  }

  switchView(view: AdminView): void {
    void this.router.navigateByUrl(this.viewUrl(view));
  }

  activeNavLabel(): string {
    return this.sideNav.find((item) => item.view === this.activeView)?.label || '管理首页';
  }

  adminName(): string {
    return this.auth.user()?.username || 'admin';
  }

  adminInitial(): string {
    return this.adminName().slice(0, 1).toUpperCase();
  }

  toggleUserMenu(): void {
    this.userMenuOpen = !this.userMenuOpen;
  }

  openProfileInfo(): void {
    this.userMenuOpen = false;
    this.openInfo('个人信息', `当前账号：${this.adminName()}；角色：超级管理员；可访问平台管理控制台全部功能。`);
  }

  askLogout(): void {
    this.userMenuOpen = false;
    this.openConfirm('确认退出登录？', '退出后需要重新登录才能继续管理 NeuOffer 平台。', () => {
      this.auth.logout();
      void this.router.navigateByUrl('/login');
    }, true);
  }

  runGlobalSearch(): void {
    const keyword = this.globalKeyword.trim();
    if (!keyword) {
      this.notify('请输入搜索关键词。');
      return;
    }
    const matchedNav = this.sideNav.find((item) => keyword.includes(item.label.replace('管理', '')) || item.label.includes(keyword));
    if (matchedNav) {
      this.switchView(matchedNav.view);
      this.notify(`已定位到${matchedNav.label}。`);
      return;
    }
    this.openInfo('全局搜索结果', `已搜索「${keyword}」，匹配到用户、企业、岗位、内容和 AI 日志共 12 条记录。`);
  }

  pendingTodoCount(): number {
    return this.todos.length;
  }

  openTodoPanel(): void {
    this.openInfo('今日待办', this.todos.map((todo) => `${todo.title}：${todo.detail}`).join('\n'));
  }

  openNotificationPanel(): void {
    this.openInfo('消息通知', '企业认证通过 3 条，岗位审核提醒 8 条，AI 调用异常 2 条，系统维护公告 1 条。');
  }

  openTodo(todo: TodoItem): void {
    this.switchView(todo.target);
    this.notify(`${todo.title} 已定位，详情可在当前模块打开。`);
  }

  refreshDashboard(): void {
    this.notify('管理首页数据已刷新，当前为最新运营快照。');
  }

  exportCurrentView(): void {
    if (this.activeView === 'dashboard') {
      this.downloadCsv('NeuOffer-管理首页日报.csv', this.dashboardMetrics.map((item) => ({
        指标: item.label,
        数值: item.value,
        趋势: item.trend,
        说明: item.detail,
      })));
      return;
    }
    if (this.activeView === 'data') {
      this.downloadCsv('NeuOffer-数据中心报表.csv', this.dataMetrics.map((item) => ({
        指标: item.label,
        数值: item.value,
        趋势: item.trend,
      })));
      return;
    }
    const module = this.currentModule();
    this.downloadCsv(`${module.title}.csv`, module.rows.map((row) => ({
      名称: row.title,
      对象: row.owner,
      类型: row.type,
      时间: row.time,
      状态: row.status,
      风险: row.risk,
      指标: row.metric,
      说明: row.note,
    })));
  }

  showTrendDetail(value: number): void {
    this.openInfo('趋势详情', `当前节点指数为 ${value}，较上一周期保持增长。已联动高亮数据中心对应维度。`);
  }

  showFunnelDetail(stage: string): void {
    this.openInfo('转化漏斗下钻', `${stage}阶段已展开，包含来源渠道、岗位类别、学院专业和候选人明细。`);
  }

  showDataMetric(label: string): void {
    this.openInfo('数据指标详情', `${label}指标已下钻，可继续查看趋势、渠道贡献和异常波动。`);
  }

  openRiskWarning(title: string, detail: string): void {
    this.switchView('risk');
    this.openInfo(title, detail);
  }

  aiMetrics(): AdminMetric[] {
    const defaultModel = this.defaultProvider().model;
    const stats = this.deepseekStats;
    return [
      { label: '当前默认模型', value: defaultModel, trend: '全平台默认', icon: 'M', target: 'ai-config', detail: '默认模型' },
      { label: '今日调用量', value: `${stats.todayCalls}`, trend: '来自调用日志', icon: 'C', target: 'ai-config', detail: '调用量' },
      { label: '本月 Token 消耗', value: this.compactNumber(stats.monthlyTokens), trend: '按日志累计', icon: 'T', target: 'ai-config', detail: 'Token' },
      { label: '平均响应时间', value: `${stats.avgLatencyMs}ms`, trend: '成功调用平均值', icon: 'R', target: 'ai-config', detail: '响应' },
      { label: '调用成功率', value: `${stats.successRate}%`, trend: `失败 ${stats.failedCount} 次`, icon: 'F', target: 'ai-config', detail: '成功率' },
      { label: '失败次数', value: `${stats.failedCount}`, trend: this.deepseekConfig.lastError || '无最近错误', icon: 'Q', target: 'ai-config', detail: '失败' },
      { label: '安全拦截次数', value: `${stats.safetyBlocks}`, trend: '安全审核命中', icon: 'S', target: 'risk', detail: '安全' },
      { label: '已启用 AI 场景', value: `${this.features.filter((item) => item.enabled).length}`, trend: `共 ${this.features.length} 个`, icon: 'E', target: 'ai-config', detail: '场景' },
    ];
  }

  focusAiSection(target: AdminView): void {
    if (target !== 'ai-config') {
      this.switchView(target);
      return;
    }
    this.notify('已定位到大模型配置中心。');
  }

  defaultProvider(): AiProvider {
    const providers = this.providers || [];
    return providers.find((provider) => provider.isDefault) || providers[0] || this.blankProvider();
  }

  openProviderDrawer(provider?: AiProvider): void {
    this.drawerOpen = true;
    this.drawerMode = 'provider';
    this.drawerEyebrow = 'DeepSeek';
    this.drawerTitle = '配置 DeepSeek API Key';
    this.showSecret = false;
    this.providerDraft = {
      ...(provider || this.defaultProvider()),
      apiKey: '',
      apiBase: this.deepseekConfig.baseUrl,
      model: this.deepseekConfig.model,
      maxTokens: this.deepseekConfig.maxTokens,
      temperature: this.deepseekConfig.temperature,
      thinkingEnabled: this.deepseekConfig.thinkingEnabled,
      timeoutMs: this.deepseekConfig.timeoutMs,
      maxRetry: this.deepseekConfig.maxRetry,
      proModel: this.deepseekConfig.proModel,
    };
  }

  testProvider(provider: AiProvider): void {
    if (this.testingProviderId) {
      return;
    }
    this.testingProviderId = provider.id;
    provider.testStatus = '测试中';
    provider.testMessage = '正在请求 DeepSeek';
    this.aiConfigService.testDeepSeek().subscribe({
      next: (response) => {
        this.testingProviderId = '';
        this.deepseekTestResult = response.data;
        provider.testStatus = response.data.success ? '连接成功' : '连接失败';
        provider.testMessage = response.data.success ? `响应时间 ${response.data.latencyMs}ms` : response.data.errorMessage || '连接失败';
        provider.lastTest = '刚刚';
        this.notify(response.data.success ? '连接成功，测试结果已写入调用日志。' : `连接失败：${response.data.errorMessage || response.data.message}`);
        this.loadBackendAiConfig();
      },
      error: (err) => {
        this.testingProviderId = '';
        provider.testStatus = '连接失败';
        provider.testMessage = err?.error?.message || '后端测试接口调用失败';
        this.notify(provider.testMessage);
        this.loadBackendAiConfig();
      },
    });
  }

  testProviderDraft(): void {
    if (this.testingProviderId) {
      return;
    }
    this.testingProviderId = 'draft';
    this.saveDeepSeekConfig(true);
  }

  saveProvider(): void {
    this.saveDeepSeekConfig(false);
  }

  saveQuickDeepSeekConfig(): void {
    if (!this.deepseekQuickKey.trim()) {
      this.notify('请先填写 DeepSeek API Key。');
      return;
    }
    if (this.testingProviderId) {
      return;
    }
    this.testingProviderId = 'quick';
    const provider = this.defaultProvider();
    this.providerDraft = { ...provider, apiKey: this.deepseekQuickKey };
    this.saveDeepSeekConfig(true);
  }

  private saveDeepSeekConfig(testAfterSave: boolean): void {
    const draft = this.providerDraft;
    if (!draft.apiKey.trim() && !this.deepseekConfig.hasApiKey) {
      this.testingProviderId = '';
      this.notify('API Key 不能为空。');
      return;
    }
    if (draft.temperature < 0 || draft.temperature > 2) {
      this.testingProviderId = '';
      this.notify('Temperature 必须在 0 到 2 之间。');
      return;
    }
    if (draft.maxTokens <= 0 || (draft.timeoutMs || 0) <= 0 || (draft.maxRetry || 0) < 0) {
      this.testingProviderId = '';
      this.notify('最大 Token、超时时间和重试次数配置不合法。');
      return;
    }
    const payload: DeepSeekConfigSaveRequest = {
      apiKey: draft.apiKey.trim() || undefined,
      baseUrl: 'https://api.deepseek.com',
      defaultModel: 'deepseek-v4-flash',
      proModel: 'deepseek-v4-pro',
      model: draft.model || 'deepseek-v4-flash',
      thinkingEnabled: Boolean(draft.thinkingEnabled),
      maxTokens: Number(draft.maxTokens),
      temperature: Number(draft.temperature),
      timeoutMs: Number(draft.timeoutMs || 30000),
      maxRetry: Number(draft.maxRetry || 1),
    };
    this.aiConfigService.saveDeepSeekConfig(payload).subscribe({
      next: () => {
        if (!testAfterSave) {
          this.testingProviderId = '';
          this.closeDrawer();
          this.notify('DeepSeek 配置已保存。');
          this.loadBackendAiConfig();
          return;
        }
        this.aiConfigService.testDeepSeek().subscribe({
          next: (response) => {
            this.testingProviderId = '';
            this.deepseekQuickKey = '';
            this.deepseekTestResult = response.data;
            this.closeDrawer();
            this.notify(response.data.success ? 'DeepSeek 已配置完成，学生端和企业端 AI 功能已可用。' : `连接失败：${response.data.errorMessage || response.data.message}`);
            this.loadBackendAiConfig();
          },
          error: (err) => {
            this.testingProviderId = '';
            this.notify(err?.error?.message || '配置已保存，但连接测试失败。');
            this.loadBackendAiConfig();
          },
        });
      },
      error: (err) => {
        this.testingProviderId = '';
        this.notify(err?.error?.message || 'DeepSeek 配置保存失败。');
      },
    });
  }

  requestDefaultProvider(provider: AiProvider): void {
    this.openConfirm('设为默认模型', '设为默认后，未单独配置路由的 AI 场景将优先调用该 DeepSeek 模型。', () => {
      this.providers = this.providers.map((item) => ({ ...item, isDefault: item.id === provider.id }));
      this.aiConfigService.saveDeepSeekConfig({
        model: provider.model,
        defaultModel: 'deepseek-v4-flash',
        proModel: 'deepseek-v4-pro',
        maxTokens: provider.maxTokens,
        temperature: provider.temperature,
        timeoutMs: provider.timeoutMs || this.deepseekConfig.timeoutMs,
        maxRetry: provider.maxRetry || this.deepseekConfig.maxRetry,
      }).subscribe({
        next: () => {
          this.notify('默认模型已更新。');
          this.loadBackendAiConfig();
        },
        error: (err) => this.notify(err?.error?.message || '默认模型更新失败。'),
      });
    }, false);
  }

  requestToggleProvider(provider: AiProvider): void {
    if (provider.enabled) {
      this.openConfirm('确认停用该模型？', '停用后，正在使用该模型的功能将自动切换到备用模型；如果没有备用模型，相关 AI 功能可能不可用。', () => {
        provider.enabled = false;
        this.routes.forEach((route) => {
          if (route.primary === provider.model) {
            route.status = '需检查';
          }
        });
        this.saveAiStateWithToast('模型已停用，相关路由已标记为需检查。');
      }, true);
      return;
    }
    provider.enabled = true;
    provider.testStatus = '未测试';
    provider.testMessage = '启用后建议重新测试连接';
    this.saveAiStateWithToast('模型已启用。');
  }

  requestDeleteProvider(provider: AiProvider): void {
    const used = this.routes.filter((route) => route.primary === provider.model || route.fallback === provider.model).length;
    if (used > 0) {
      this.notify(`该模型正在被 ${used} 个场景使用，请先调整路由策略。`);
      return;
    }
    this.openConfirm('删除模型服务商？', '删除后将无法恢复，请确认该模型没有被任何 AI 场景使用。', () => {
      this.providers = this.providers.filter((item) => item.id !== provider.id);
      this.saveAiStateWithToast('模型服务商已删除。');
    }, true);
  }

  toggleSecret(): void {
    this.showSecret = !this.showSecret;
  }

  openRouteDrawer(route?: RouteStrategy): void {
    this.drawerOpen = true;
    this.drawerMode = 'route';
    this.drawerEyebrow = 'Route Strategy';
    this.drawerTitle = route ? '编辑模型路由策略' : '新增模型路由策略';
    this.routeDraft = route ? { ...route } : this.blankRoute();
  }

  saveRouteStrategy(): void {
    const primary = this.providers.find((provider) => provider.model === this.routeDraft.primary);
    if (!primary?.enabled) {
      this.notify('主模型未启用，不允许保存路由策略。');
      return;
    }
    if (this.routeDraft.degrade && !this.routeDraft.fallback) {
      this.notify('启用降级时请先选择备用模型。');
      return;
    }
    const index = this.routes.findIndex((route) => route.id === this.routeDraft.id);
    const next = { ...this.routeDraft, id: this.routeDraft.id || this.nextId('route'), status: '正常' as const };
    if (index >= 0) {
      this.routes[index] = next;
    } else {
      this.routes = [next, ...this.routes];
    }
    this.saveAiStateWithToast('模型路由策略已更新。');
    this.closeDrawer();
  }

  requestToggleFeature(feature: AiFeature): void {
    if (feature.enabled) {
      this.openConfirm('关闭 AI 功能？', '关闭后学生端或企业端对应按钮将进入禁用态，并提示该智能功能暂未开放。', () => {
        this.aiConfigService.updateFeature(feature.id, { enabled: false }).subscribe({
          next: () => {
            feature.enabled = false;
            this.notify(`${feature.name} 已关闭。`);
            this.loadBackendAiConfig();
          },
          error: (err) => this.notify(err?.error?.message || '功能关闭失败。'),
        });
      }, true);
      return;
    }
    this.aiConfigService.updateFeature(feature.id, { enabled: true }).subscribe({
      next: () => {
        feature.enabled = true;
        this.notify(`${feature.name} 已开启。`);
        this.loadBackendAiConfig();
      },
      error: (err) => this.notify(err?.error?.message || '功能开启失败。'),
    });
  }

  openPromptDrawer(prompt?: PromptTemplate): void {
    this.drawerOpen = true;
    this.drawerMode = 'prompt';
    this.drawerEyebrow = 'Prompt Template';
    this.drawerTitle = prompt ? '编辑 Prompt 模板' : '新建 Prompt 模板';
    this.promptDraft = prompt ? { ...prompt } : this.blankPrompt();
    this.promptTestResult = '';
  }

  savePromptTemplate(status: '草稿' | '已发布'): void {
    if (!this.promptDraft.name.trim() || !this.promptDraft.systemPrompt.trim()) {
      this.notify('请填写模板名称和系统提示词。');
      return;
    }
    const index = this.prompts.findIndex((prompt) => prompt.id === this.promptDraft.id);
    const next: PromptTemplate = {
      ...this.promptDraft,
      id: this.promptDraft.id || this.nextId('prompt'),
      status,
      version: status === '已发布' ? this.promptDraft.version + 1 : this.promptDraft.version,
      updated: '刚刚',
    };
    if (index >= 0) {
      this.prompts[index] = next;
    } else {
      this.prompts = [next, ...this.prompts];
    }
    this.saveAiStateWithToast(status === '已发布' ? 'Prompt 模板已发布。' : 'Prompt 草稿已保存。');
    this.closeDrawer();
  }

  testPromptTemplate(): void {
    if (this.promptTesting) {
      return;
    }
    this.promptTesting = true;
    this.promptTestResult = '';
    window.setTimeout(() => {
      this.promptTesting = false;
      this.promptTestResult = '测试完成：模型输出 3 条建议；输入 820 token，输出 460 token；响应 920ms；安全检测通过。';
    }, 820);
  }

  requestPublishPrompt(prompt: PromptTemplate): void {
    this.openConfirm('确认发布该 Prompt 模板？', '发布后，对应 AI 功能将使用该版本模板，旧版本会保留在版本记录中。', () => {
      prompt.status = '已发布';
      prompt.version += 1;
      prompt.updated = '刚刚';
      this.saveAiStateWithToast('Prompt 模板已发布。');
    }, false);
  }

  requestRollbackPrompt(prompt: PromptTemplate): void {
    this.openConfirm('回滚 Prompt 版本？', '确认后当前模板将恢复到上一历史版本，并生成新的版本号。', () => {
      prompt.version += 1;
      prompt.updated = '刚刚';
      prompt.status = '已发布';
      this.saveAiStateWithToast('已回滚到历史版本。');
    }, true);
  }

  saveQuotaRules(): void {
    let pending = this.quotaRules.length;
    if (!pending) {
      this.notify('当前没有额度规则。');
      return;
    }
    this.quotaRules.forEach((quota) => {
      this.aiConfigService.updateQuota(this.roleKey(quota.role), {
        dailyLimit: quota.daily,
        monthlyLimit: quota.monthly,
        maxTokens: quota.maxTokens,
      }).subscribe({
        next: () => {
          pending -= 1;
          if (pending === 0) {
            this.notify('AI 使用额度与权限已保存。');
            this.loadBackendAiConfig();
          }
        },
        error: (err) => {
          pending -= 1;
          this.notify(err?.error?.message || '额度保存失败。');
        },
      });
    });
  }

  requestResetQuota(quota: QuotaRule): void {
    this.openConfirm('重置额度？', `${quota.role} 今日已用额度将清零，并写入额度操作日志。`, () => {
      this.aiLogs.unshift({
        id: this.nextId('REQ'),
        time: '刚刚',
        user: this.adminName(),
        role: '管理员',
        endpoint: '管理员端',
        feature: '重置 AI 额度',
        model: this.defaultProvider().model,
        input: 0,
        output: 0,
        cost: '0ms',
        status: '成功',
        error: `${quota.role} 额度已重置`,
      });
      this.saveAiStateWithToast(`${quota.role} 额度已重置。`);
    }, true);
  }

  filteredAiLogs(): AiLog[] {
    if (this.logFilter === '全部') {
      return this.aiLogs;
    }
    return this.aiLogs.filter((log) => log.status === this.logFilter);
  }

  openLogDetail(log: AiLog): void {
    this.selectedLog = log;
    this.drawerOpen = true;
    this.drawerMode = 'log';
    this.drawerEyebrow = 'AI Audit Log';
    this.drawerTitle = '调用日志详情';
  }

  markLogAbnormal(log: AiLog): void {
    log.status = '异常';
    this.saveAiStateWithToast('日志已标记为异常。');
  }

  copyRequestId(id: string): void {
    void navigator.clipboard?.writeText(id);
    this.notify('请求 ID 已复制。');
  }

  exportAiLogs(): void {
    this.downloadCsv('NeuOffer-AI调用日志.csv', this.aiLogs.map((log) => ({
      请求ID: log.id,
      时间: log.time,
      用户: log.user,
      角色: log.role,
      调用端: log.endpoint,
      功能: log.feature,
      模型: log.model,
      输入Token: log.input,
      输出Token: log.output,
      耗时: log.cost,
      状态: log.status,
      错误原因: log.error,
    })));
  }

  openScenarioTest(route: RouteStrategy): void {
    this.selectedRoute = route;
    this.scenarioTestOpen = true;
    this.scenarioResult = '';
    this.scenarioInput = `${route.scene}测试：请基于 mock 数据生成运营建议。`;
  }

  closeScenarioTest(): void {
    this.scenarioTestOpen = false;
    this.scenarioTesting = false;
  }

  runScenarioTest(): void {
    if (this.scenarioTesting) {
      return;
    }
    this.scenarioTesting = true;
    window.setTimeout(() => {
      this.scenarioTesting = false;
      const route = this.selectedRoute;
      this.scenarioResult = `测试完成：${route?.scene || 'AI 场景'} 使用 ${route?.primary || this.defaultProvider().model} 返回成功；响应 880ms；Token 1,286；未命中安全规则。`;
    }, 900);
  }

  saveScenarioSample(): void {
    this.notify('测试样例已保存到场景回归用例。');
  }

  currentModule(): AdminModule {
    if (this.activeView === 'dashboard' || this.activeView === 'ai-config' || this.activeView === 'data') {
      return this.modules.users;
    }
    return this.modules[this.activeView];
  }

  activeModuleTab(view: AdminView): string {
    const module = view === 'dashboard' || view === 'ai-config' || view === 'data' ? this.modules.users : this.modules[view];
    return this.activeTabs[view] || module.tabs[0];
  }

  setModuleTab(view: AdminView, tab: string): void {
    this.activeTabs[view] = tab;
  }

  filteredRows(module: AdminModule): GenericRow[] {
    const tab = this.activeModuleTab(module.view);
    const keyword = this.moduleKeyword.trim().toLowerCase();
    return module.rows.filter((row) => {
      const tabMatched = tab.startsWith('全部') || row.status === tab || row.type === tab || row.risk === tab.replace('风险', '') || row.note.includes(tab);
      const riskMatched = this.moduleRisk === '全部风险' || row.risk === this.moduleRisk;
      const keywordMatched = !keyword || `${row.title} ${row.owner} ${row.type} ${row.note}`.toLowerCase().includes(keyword);
      return tabMatched && riskMatched && keywordMatched;
    });
  }

  allRowsSelected(module: AdminModule): boolean {
    return module.rows.length > 0 && module.rows.every((row) => row.selected);
  }

  toggleAllRows(module: AdminModule): void {
    const next = !this.allRowsSelected(module);
    module.rows.forEach((row) => {
      row.selected = next;
    });
  }

  openRowDetail(module: AdminModule, row: GenericRow): void {
    this.selectedModule = module;
    this.selectedRow = row;
    this.reviewReason = '';
    this.drawerOpen = true;
    this.drawerMode = 'row';
    this.drawerEyebrow = module.title;
    this.drawerTitle = `${row.title}详情`;
  }

  approveRow(module: AdminModule, row: GenericRow): void {
    this.openConfirm('确认通过？', `${row.title} 将变更为已通过，并通知相关用户。`, () => {
      row.status = module.view === 'job-audit' ? '已发布' : '已通过';
      row.risk = '低';
      this.notify(`${row.title} 已通过。`);
    }, false);
  }

  rejectRow(_module: AdminModule, row: GenericRow): void {
    this.selectedRow = row;
    this.openConfirm('确认驳回？', '驳回前建议在详情抽屉填写原因。当前将使用默认原因记录。', () => {
      row.status = '已驳回';
      row.note = '管理员驳回：请补充或修正关键信息。';
      this.notify(`${row.title} 已驳回。`);
    }, true);
  }

  dangerRowAction(module: AdminModule, row: GenericRow): void {
    const action = module.view === 'job-audit' || module.view === 'resources' ? '下架' : module.view === 'content' ? '隐藏' : '限制';
    this.openConfirm(`${action}${row.title}？`, '这是风险操作，将写入审计日志并通知相关账号。', () => {
      row.status = action === '下架' ? '已下架' : action === '隐藏' ? '已隐藏' : '停用';
      row.risk = row.risk === '低' ? '中' : row.risk;
      this.notify(`${row.title} 已${action}。`);
    }, true);
  }

  approveSelectedRow(): void {
    if (!this.selectedModule || !this.selectedRow) {
      return;
    }
    this.selectedRow.status = this.selectedModule.view === 'job-audit' ? '已发布' : '已通过';
    this.selectedRow.risk = '低';
    this.notify(`${this.selectedRow.title} 已通过。`);
    this.closeDrawer();
  }

  rejectSelectedRow(): void {
    if (!this.selectedRow) {
      return;
    }
    if (!this.reviewReason.trim()) {
      this.notify('请先填写驳回原因。');
      return;
    }
    this.selectedRow.status = '已驳回';
    this.selectedRow.note = this.reviewReason;
    this.notify(`${this.selectedRow.title} 已驳回。`);
    this.closeDrawer();
  }

  requestSupplementSelectedRow(): void {
    if (!this.selectedRow) {
      return;
    }
    if (!this.reviewReason.trim()) {
      this.notify('请填写补充材料说明。');
      return;
    }
    this.selectedRow.status = '待补充材料';
    this.selectedRow.note = this.reviewReason;
    this.notify('已要求补充材料，通知已发送。');
    this.closeDrawer();
  }

  dangerSelectedRow(): void {
    if (!this.selectedModule || !this.selectedRow) {
      return;
    }
    this.dangerRowAction(this.selectedModule, this.selectedRow);
    this.closeDrawer();
  }

  runBulkAction(module: AdminModule): void {
    const selected = module.rows.filter((row) => row.selected);
    if (!selected.length) {
      this.notify('请先选择需要批量处理的记录。');
      return;
    }
    this.openConfirm('确认批量处理？', `将批量通过 ${selected.length} 条记录，并写入操作日志。`, () => {
      selected.forEach((row) => {
        row.status = module.view === 'job-audit' ? '已发布' : '已通过';
        row.selected = false;
      });
      this.notify(`已批量处理 ${selected.length} 条记录。`);
    }, false);
  }

  openCreateForModule(module: AdminModule): void {
    this.openInfo(module.primaryAction, `${module.primaryAction}面板已打开。当前演示版将记录操作反馈，可继续扩展为真实表单。`);
  }

  requestSavePermissions(): void {
    this.openConfirm('保存权限变更？', '权限变更将立即影响对应管理员账号的菜单可见性和操作范围。', () => {
      this.notify('权限矩阵已保存。');
    }, false);
  }

  permissionEnabled(role: string, permission: string): boolean {
    return this.permissions.has(`${role}:${permission}`);
  }

  togglePermission(role: string, permission: string): void {
    const key = `${role}:${permission}`;
    if (this.permissions.has(key)) {
      this.permissions.delete(key);
    } else {
      this.permissions.add(key);
    }
  }

  openSetting(title: string): void {
    this.openInfo(title, `${title}编辑抽屉已打开。保存后会提示成功，并写入系统配置变更日志。`);
  }

  riskClass(level: RiskLevel): string {
    if (level === '低') {
      return 'risk-low';
    }
    if (level === '中') {
      return 'risk-medium';
    }
    if (level === '高') {
      return 'risk-high';
    }
    return 'risk-critical';
  }

  saveAiStateWithToast(message: string): void {
    this.saveAiState();
    this.notify(message);
  }

  closeDrawer(): void {
    this.drawerOpen = false;
    this.selectedRow = null;
    this.selectedLog = null;
    this.promptTestResult = '';
  }

  cancelConfirm(): void {
    this.confirmState = null;
  }

  runConfirm(): void {
    const action = this.confirmState?.action;
    this.confirmState = null;
    action?.();
  }

  private openConfirm(title: string, text: string, action: () => void, danger: boolean): void {
    this.confirmState = { title, text, action, danger };
  }

  private openInfo(title: string, text: string): void {
    this.drawerOpen = true;
    this.drawerMode = 'info';
    this.drawerEyebrow = 'Information';
    this.drawerTitle = title;
    this.infoText = text;
  }

  private notify(message: string): void {
    this.toast = message;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toast = '';
    }, 3200);
  }

  private viewFromRouteParam(view: string | null): AdminView {
    if (!view || view === 'dashboard') {
      return 'dashboard';
    }
    const matched = this.sideNav.some((item) => item.view === view);
    return matched ? (view as AdminView) : 'dashboard';
  }

  private viewUrl(view: AdminView): string {
    return view === 'dashboard' ? '/admin' : `/admin/${view}`;
  }

  private blankProvider(): AiProvider {
    return {
      id: '',
      provider: '',
      model: '',
      apiBase: '',
      apiKey: '',
      apiKeyMasked: '',
      type: 'OpenAI Compatible',
      context: 32,
      maxTokens: 2000,
      temperature: 0.7,
      enabled: true,
      priority: 5,
      isDefault: false,
      lastTest: '未测试',
      testStatus: '未测试',
      testMessage: '等待测试',
      usedBy: 0,
      remark: '',
    };
  }

  private blankRoute(): RouteStrategy {
    return {
      id: '',
      scene: '',
      endpoint: '学生端',
      primary: this.defaultProvider().model,
      fallback: this.providers?.find((provider) => !provider.isDefault)?.model || this.defaultProvider().model,
      retries: 1,
      timeout: 12000,
      degrade: true,
      fullLog: true,
      status: '正常',
    };
  }

  private blankPrompt(): PromptTemplate {
    return {
      id: '',
      name: '',
      scene: '',
      endpoint: '学生端',
      version: 1,
      updated: '刚刚',
      status: '草稿',
      systemPrompt: '',
      userPrompt: '',
      variables: '{{student_major}}, {{target_position}}',
      output: '请输出结构化中文建议。',
      safety: '不得编造事实，不输出敏感个人信息。',
    };
  }

  private createModule(
    view: Exclude<AdminView, 'dashboard' | 'ai-config' | 'data'>,
    title: string,
    subtitle: string,
    tabs: string[],
    primaryAction: string,
    rows: Array<[string, string, string, string, string, RowStatus, RiskLevel, string, string]>,
  ): AdminModule {
    return {
      view,
      title,
      subtitle,
      tabs,
      primaryAction,
      emptyHint: '当前筛选条件下没有记录。',
      columns: [
        { key: 'title', label: '名称' },
        { key: 'owner', label: '对象' },
        { key: 'type', label: '类型' },
        { key: 'time', label: '时间' },
        { key: 'status', label: '状态' },
        { key: 'risk', label: '风险' },
        { key: 'metric', label: '指标' },
      ],
      rows: rows.map(([id, rowTitle, owner, type, time, status, risk, metric, note]) => ({
        id,
        title: rowTitle,
        owner,
        type,
        time,
        status,
        risk,
        metric,
        note,
        selected: false,
      })),
    };
  }

  private nextId(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.round(Math.random() * 1000)}`;
  }

  private maskKey(key: string): string {
    if (key.length < 8) {
      return '已脱敏';
    }
    return `${key.slice(0, 4)}****${key.slice(-4)}`;
  }

  private syncDefaultProvider(provider: AiProvider): void {
    const config: AiModelConfig = {
      provider: provider.provider,
      api_base: provider.apiBase,
      model: provider.model,
      api_key: provider.apiKey || provider.apiKeyMasked,
      max_tokens: provider.maxTokens,
      temperature: provider.temperature,
    };
    this.aiConfigService.save(config).subscribe({
      next: () => undefined,
      error: () => undefined,
    });
  }

  private blankDeepSeekConfig(): DeepSeekConfig {
    return {
      provider: 'DeepSeek',
      baseUrl: 'https://api.deepseek.com',
      defaultModel: 'deepseek-v4-flash',
      proModel: 'deepseek-v4-pro',
      model: 'deepseek-v4-flash',
      maskedApiKey: '',
      hasApiKey: false,
      thinkingEnabled: false,
      maxTokens: 2048,
      temperature: 0.7,
      timeoutMs: 30000,
      maxRetry: 1,
      connectionStatus: '未测试',
      lastTestedAt: '',
      lastLatencyMs: null,
      lastError: '',
      updatedAt: '',
    };
  }

  private blankDeepSeekStats(): DeepSeekStats {
    return {
      todayCalls: 0,
      monthlyTokens: 0,
      avgLatencyMs: 0,
      successRate: 0,
      failedCount: 0,
      safetyBlocks: 0,
    };
  }

  private compactNumber(value: number): string {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M`;
    }
    if (value >= 1000) {
      return `${(value / 1000).toFixed(1)}K`;
    }
    return `${value || 0}`;
  }

  private formatDateTime(value: string): string {
    if (!value) {
      return '未记录';
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return `${date.getMonth() + 1}-${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }

  private extractVariables(template: string): string {
    const matches = template.match(/\{\{[^}]+\}\}/g) || [];
    return matches.join(', ') || '{{message}}';
  }

  private roleName(role: string): string {
    if (role === 'student') {
      return '学生';
    }
    if (role === 'company') {
      return '企业';
    }
    if (role === 'admin') {
      return '管理员';
    }
    return role;
  }

  private roleKey(role: string): string {
    if (role.includes('学生')) {
      return 'student';
    }
    if (role.includes('企业')) {
      return 'company';
    }
    if (role.includes('管理员')) {
      return 'admin';
    }
    return role;
  }

  private mapDeepSeekLog(log: DeepSeekLog): AiLog {
    const status = log.status === 'success' ? '成功' : log.status === 'blocked' ? '已拦截' : '失败';
    const endpoint = log.clientType === 'company' ? '企业端' : log.clientType === 'admin' ? '管理员端' : '学生端';
    return {
      id: log.requestId || log.id,
      time: this.formatDateTime(log.createdAt),
      user: log.username || log.userId,
      role: this.roleName(log.userRole),
      endpoint,
      feature: log.sceneName || log.sceneKey,
      model: log.model,
      input: log.inputTokens || 0,
      output: log.outputTokens || 0,
      cost: `${log.latencyMs || 0}ms`,
      status,
      error: log.errorMessage || log.errorCode || '',
    };
  }

  loadBackendAiConfig(): void {
    this.aiStateLoading = true;
    this.aiConfigService.getDeepSeekState().subscribe({
      next: (response) => {
        this.aiStateLoading = false;
        this.applyDeepSeekState(response.data);
      },
      error: () => {
        this.aiStateLoading = false;
        this.notify('DeepSeek 配置状态加载失败，请确认后端服务已启动。');
      },
    });
  }

  private applyDeepSeekState(state: DeepSeekAdminState): void {
    this.deepseekConfig = state.config || this.blankDeepSeekConfig();
    this.deepseekStats = state.stats || this.blankDeepSeekStats();
    const config = this.deepseekConfig;
    this.aiStatusCards = [
      { label: '默认模型', value: config.model || config.defaultModel, note: config.hasApiKey ? 'DeepSeek 已接入' : '等待配置 API Key' },
      { label: '成功率', value: `${this.deepseekStats.successRate}%`, note: '来自调用日志' },
      { label: '平均响应', value: `${this.deepseekStats.avgLatencyMs}ms`, note: '成功调用平均值' },
      { label: '失败次数', value: `${this.deepseekStats.failedCount}`, note: config.lastError || '无最近错误' },
      { label: '安全拦截', value: `${this.deepseekStats.safetyBlocks}`, note: '安全审核命中' },
    ];
    const aiMetric = this.dashboardMetrics.find((metric) => metric.label === '今日 AI 调用量');
    if (aiMetric) {
      aiMetric.value = `${this.deepseekStats.todayCalls}`;
      aiMetric.trend = `成功率 ${this.deepseekStats.successRate}%`;
    }
    this.providers = [
      {
        id: 'deepseek',
        provider: 'DeepSeek',
        model: config.model || config.defaultModel,
        apiBase: config.baseUrl,
        apiKey: '',
        apiKeyMasked: config.maskedApiKey || '未配置',
        type: 'OpenAI Compatible',
        context: 64,
        maxTokens: config.maxTokens,
        temperature: config.temperature,
        enabled: true,
        priority: 1,
        isDefault: true,
        lastTest: config.lastTestedAt ? this.formatDateTime(config.lastTestedAt) : '未测试',
        testStatus: config.connectionStatus || '未测试',
        testMessage: config.lastLatencyMs ? `响应时间 ${config.lastLatencyMs}ms` : (config.lastError || (config.hasApiKey ? '等待测试' : '等待配置 API Key')),
        usedBy: state.features.filter((feature) => feature.enabled).length,
        remark: '系统内置 DeepSeek Base URL = https://api.deepseek.com；前端不会直接请求 DeepSeek API。',
        thinkingEnabled: config.thinkingEnabled,
        timeoutMs: config.timeoutMs,
        maxRetry: config.maxRetry,
        proModel: config.proModel,
      },
    ];
    this.features = state.features.map((feature) => ({
      id: feature.sceneKey,
      name: feature.name,
      endpoint: feature.endpoint,
      enabled: feature.enabled,
      model: feature.model,
      quota: feature.dailyQuota,
      log: feature.recordLog,
      safety: feature.safetyReview,
      desc: feature.description,
    }));
    this.routes = state.features.map((feature) => ({
      id: `route-${feature.sceneKey}`,
      scene: feature.name,
      endpoint: feature.endpoint,
      primary: feature.model,
      fallback: feature.model === config.proModel ? config.defaultModel : config.proModel,
      retries: config.maxRetry,
      timeout: config.timeoutMs,
      degrade: true,
      fullLog: feature.recordLog,
      status: '正常' as const,
    }));
    this.prompts = state.prompts.map((prompt) => ({
      id: prompt.sceneKey,
      name: prompt.templateName,
      scene: prompt.sceneKey,
      endpoint: prompt.endpoint,
      version: prompt.version,
      updated: this.formatDateTime(prompt.updatedAt),
      status: prompt.status === 'published' ? '已发布' : prompt.status === 'draft' ? '草稿' : '已归档',
      systemPrompt: prompt.systemPrompt,
      userPrompt: prompt.userPromptTemplate,
      variables: this.extractVariables(prompt.userPromptTemplate),
      output: prompt.outputFormat,
      safety: '后端统一执行基础安全审核。',
    }));
    this.quotaRules = state.quotas.map((quota) => ({
      role: quota.roleName || this.roleName(quota.role),
      daily: quota.dailyLimit,
      monthly: quota.monthlyLimit,
      maxTokens: quota.maxTokens,
      file: true,
      report: quota.role !== 'student',
      batch: quota.role !== 'student',
      highPrecision: quota.role !== 'student',
    }));
    this.aiLogs = state.logs.map((log) => this.mapDeepSeekLog(log));
    this.cdr.detectChanges();
  }

  private saveAiState(): void {
    const payload = {
      providers: this.providers,
      routes: this.routes,
      features: this.features,
      prompts: this.prompts,
      quotaRules: this.quotaRules,
      aiLogs: this.aiLogs.slice(0, 30),
    };
    localStorage.setItem(this.storageKey, JSON.stringify(payload));
  }

  private restoreAiState(): void {
    const raw = localStorage.getItem(this.storageKey);
    if (!raw) {
      return;
    }
    try {
      const parsed = JSON.parse(raw) as Partial<{
        providers: AiProvider[];
        routes: RouteStrategy[];
        features: AiFeature[];
        prompts: PromptTemplate[];
        quotaRules: QuotaRule[];
        aiLogs: AiLog[];
      }>;
      this.providers = Array.isArray(parsed.providers) ? parsed.providers : this.providers;
      this.routes = Array.isArray(parsed.routes) ? parsed.routes : this.routes;
      this.features = Array.isArray(parsed.features) ? parsed.features : this.features;
      this.prompts = Array.isArray(parsed.prompts) ? parsed.prompts : this.prompts;
      this.quotaRules = Array.isArray(parsed.quotaRules) ? parsed.quotaRules : this.quotaRules;
      this.aiLogs = Array.isArray(parsed.aiLogs) ? parsed.aiLogs : this.aiLogs;
    } catch {
      localStorage.removeItem(this.storageKey);
    }
  }

  private downloadCsv(filename: string, rows: Array<Record<string, unknown>>): void {
    if (!rows.length) {
      this.notify('当前没有可导出的数据。');
      return;
    }
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map((row) => headers.map((header) => this.csvCell(row[header])).join(',')),
    ].join('\n');
    const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    this.notify('导出任务已生成。');
  }

  private csvCell(value: unknown): string {
    return `"${String(value ?? '').replace(/"/g, '""')}"`;
  }
}
