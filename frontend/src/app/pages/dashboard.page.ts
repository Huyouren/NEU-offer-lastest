import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { DashboardSummary } from '../models/dashboard.model';
import { AiConfigService, AiModelConfig } from '../services/ai-config.service';
import { DashboardService } from '../services/dashboard.service';

@Component({
  selector: 'app-dashboard-page',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="dashboard-hero">
      <div>
        <span class="badge">NEUOFFER INSIGHT</span>
        <h1 class="page-title">就业数据概览</h1>
        <p class="page-subtitle">把岗位、投递、企业活跃与地区机会汇总成一个可读的就业雷达。</p>
      </div>
      <div class="hero-actions">
        <a class="btn btn-ghost" routerLink="/posts">进入社区</a>
        <a class="btn btn-primary" routerLink="/jobs">浏览岗位</a>
      </div>
    </section>

    <section class="ai-config-card">
      <div class="panel-title">
        <div>
          <h2>AI 大模型配置</h2>
          <p>管理员在这里统一配置大模型 API Key，学生端和企业端所有 AI 功能都会读取这份配置。</p>
        </div>
        <span>{{ aiConfig.has_api_key ? '已配置' : '待配置' }}</span>
      </div>
      <form class="ai-config-form" (ngSubmit)="saveAiConfig()">
        <label>
          <span>服务商</span>
          <input [(ngModel)]="aiConfig.provider" name="provider" />
        </label>
        <label>
          <span>API Base URL</span>
          <input [(ngModel)]="aiConfig.api_base" name="apiBase" />
        </label>
        <label>
          <span>模型名称</span>
          <input [(ngModel)]="aiConfig.model" name="model" />
        </label>
        <label>
          <span>API Key</span>
          <input [(ngModel)]="aiConfig.api_key" name="apiKey" type="password" placeholder="输入新 Key；留空保留原 Key" />
        </label>
        <label>
          <span>Max Tokens</span>
          <input [(ngModel)]="aiConfig.max_tokens" name="maxTokens" type="number" min="256" max="8192" />
        </label>
        <label>
          <span>Temperature</span>
          <input [(ngModel)]="aiConfig.temperature" name="temperature" type="number" min="0" max="2" step="0.1" />
        </label>
        <button class="btn btn-primary" type="submit">保存 AI 配置</button>
      </form>
      @if (aiMessage) {
        <div class="status success">{{ aiMessage }}</div>
      }
    </section>

    @if (loading) {
      <div class="status">正在加载仪表盘数据...</div>
    } @else if (error) {
      <div class="status error">{{ error }}</div>
    } @else if (summary) {

      <section class="grid grid-4 metric-grid">
        <article class="card metric"><i>01</i><span>平台用户</span><strong>{{ summary.cards.total_users }}</strong><em>含学生与企业</em></article>
        <article class="card metric"><i>02</i><span>学生用户</span><strong>{{ summary.cards.student_count }}</strong><em>已注册学生</em></article>
        <article class="card metric"><i>03</i><span>开放岗位</span><strong>{{ summary.cards.active_jobs }}</strong><em>可投递岗位</em></article>
        <article class="card metric"><i>04</i><span>累计投递</span><strong>{{ summary.cards.total_applications }}</strong><em>岗位申请记录</em></article>
      </section>

      <section class="growth-suite">
        <div class="panel-title">
          <div>
            <h2>职业成长加速器</h2>
            <p>从 AI 诊断、资源训练到校友直推，形成更完整的高端就业服务闭环。</p>
          </div>
          <span>Premium tools</span>
        </div>
        <div class="suite-grid">
          @for (tool of growthTools; track tool.title) {
            <a class="suite-card" [routerLink]="tool.link">
              <small>{{ tool.kicker }}</small>
              <strong>{{ tool.title }}</strong>
              <p>{{ tool.description }}</p>
              <span>{{ tool.metric }}</span>
            </a>
          }
        </div>
      </section>

      <section class="grid grid-2 dashboard-panels">
        <div class="card rank-card">
          <div class="panel-title">
            <h2>热门企业</h2>
            <span>岗位供给</span>
          </div>
          @for (company of summary.hot_companies; track company.company_name) {
            <div class="rank-row">
              <span>{{ company.company_name }}</span>
              <i><b [style.width.%]="company.job_count * 18 > 100 ? 100 : company.job_count * 18"></b></i>
              <strong>{{ company.job_count }} 个岗位</strong>
            </div>
          } @empty {
            <p class="muted">暂无企业数据</p>
          }
        </div>
        <div class="card rank-card">
          <div class="panel-title">
            <h2>岗位地区分布</h2>
            <span>城市机会</span>
          </div>
          @for (item of summary.locations; track item.location) {
            <div class="rank-row">
              <span>{{ item.location }}</span>
              <i><b [style.width.%]="item.job_count * 18 > 100 ? 100 : item.job_count * 18"></b></i>
              <strong>{{ item.job_count }} 个岗位</strong>
            </div>
          } @empty {
            <p class="muted">暂无地区数据</p>
          }
        </div>
      </section>
    }
  `,
  styles: `
    .dashboard-hero { display: flex; justify-content: space-between; gap: 18px; align-items: end; margin-bottom: 18px; padding: 24px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); box-shadow: var(--shadow-soft); }
    .hero-actions { display: flex; flex-wrap: wrap; gap: 10px; }
    .metric-grid { margin-bottom: 16px; }
    .metric { position: relative; overflow: hidden; min-height: 150px; transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease; }
    .metric:hover { transform: translateY(-2px); border-color: rgba(31, 94, 255, .24); box-shadow: var(--shadow); }
    .metric::after { position: absolute; right: 16px; top: 16px; width: 42px; height: 3px; content: ""; border-radius: 999px; background: linear-gradient(90deg, var(--primary), var(--accent)); }
    .metric i { color: #cbd5e1; font-style: normal; font-weight: 900; }
    .metric span { display: block; margin-top: 18px; color: var(--muted); font-weight: 800; }
    .metric strong { display: block; margin-top: 8px; font-size: 34px; letter-spacing: 0; }
    .metric em { display: block; margin-top: 4px; color: var(--muted); font-size: 12px; font-style: normal; }
    .dashboard-panels { align-items: start; }
    .panel-title { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
    .panel-title h2 { margin: 0; }
    .panel-title p { margin: 4px 0 0; color: var(--muted); line-height: 1.7; }
    .panel-title span { color: var(--muted); font-size: 12px; font-weight: 800; }
    .growth-suite { display: grid; gap: 14px; margin-bottom: 16px; padding: 18px; border: 1px solid var(--line); border-radius: 8px; background: #fff; box-shadow: var(--shadow-soft); }
    .ai-config-card { display: grid; gap: 14px; margin-bottom: 16px; padding: 18px; border: 1px solid var(--line); border-radius: 8px; background: #fff; box-shadow: var(--shadow-soft); }
    .ai-config-form { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; align-items: end; }
    .ai-config-form label { display: grid; gap: 6px; }
    .ai-config-form label span { color: var(--muted); font-size: 12px; font-weight: 850; }
    .ai-config-form input { width: 100%; min-height: 42px; padding: 9px 11px; border: 1px solid var(--line); border-radius: 8px; background: #fff; outline: 0; }
    .ai-config-form button { min-height: 42px; }
    .suite-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .suite-card { display: grid; gap: 8px; min-height: 150px; padding: 16px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-soft); transition: transform .18s ease, border-color .18s ease, background .18s ease; }
    .suite-card:hover { transform: translateY(-2px); border-color: rgba(31, 94, 255, .24); background: #fff; }
    .suite-card small { color: var(--primary); font-weight: 900; }
    .suite-card strong { color: var(--text-strong); font-size: 18px; }
    .suite-card p { margin: 0; color: var(--muted); line-height: 1.7; }
    .suite-card span { width: max-content; padding: 5px 8px; border-radius: 999px; background: var(--primary-soft); color: var(--primary); font-size: 12px; font-weight: 900; }
    .rank-row { display: grid; grid-template-columns: minmax(110px, .8fr) minmax(100px, 1fr) auto; align-items: center; gap: 14px; padding: 12px 0; border-bottom: 1px solid var(--line); }
    .rank-row:last-child { border-bottom: 0; }
    .rank-row span { font-weight: 800; }
    .rank-row i { overflow: hidden; height: 7px; border-radius: 999px; background: var(--line-soft); }
    .rank-row b { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--primary), var(--accent)); }
    .rank-row strong { color: var(--muted); font-size: 13px; }
    @media (max-width: 860px) { .suite-grid, .ai-config-form { grid-template-columns: 1fr; } }
    @media (max-width: 760px) { .dashboard-hero { align-items: flex-start; flex-direction: column; } .rank-row { grid-template-columns: 1fr; } }
  `,
})
export class DashboardPage implements OnInit {
  loading = false;
  error = '';
  aiMessage = '';
  summary: DashboardSummary | null = null;
  aiConfig: AiModelConfig = {
    provider: 'DeepSeek',
    api_base: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    api_key: '',
    max_tokens: 2000,
    temperature: 0.7,
  };
  readonly growthTools = [
    { kicker: 'XIAOYOU', title: '小优助手', description: '简历诊断、岗位匹配、模拟面试和 Offer 比较，一站式生成行动建议。', metric: '4 类智能场景', link: '/ai-assistant' },
    { kicker: 'RESOURCE HUB', title: '资源库与专家咨询', description: '人才政策、考证指南、课程训练营和一对一专家预约集中管理。', metric: '1V1 可预约', link: '/resources' },
    { kicker: 'REFERRAL', title: '校友直推网络', description: '按公司、方向和推荐名额连接校友资源，让去向数据变成真实机会。', metric: '内推闭环', link: '/referrals' },
  ];

  constructor(
    private readonly dashboard: DashboardService,
    private readonly aiConfigService: AiConfigService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadAiConfig();
    this.loading = true;
    this.dashboard.summary().subscribe({
      next: (response) => {
        this.loading = false;
        this.summary = response.data;
        this.cdr.detectChanges();
      },
      error: (err: { error?: { message?: string } }) => {
        this.loading = false;
        this.cdr.detectChanges();
        this.error = err.error?.message || '仪表盘加载失败';
      },
    });
  }

  saveAiConfig(): void {
    this.aiConfigService.save(this.aiConfig).subscribe({
      next: (response) => {
        this.aiConfig = { ...response.data.config, api_key: '' };
        this.cdr.detectChanges();
        this.aiMessage = response.message || 'AI 大模型配置已保存';
      },
      error: (err: { error?: { message?: string } }) => {
        this.aiMessage = err.error?.message || 'AI 配置保存失败';
      },
    });
  }

  private loadAiConfig(): void {
    this.aiConfigService.get().subscribe({
      next: (response) => {
        this.aiConfig = { ...response.data.config, api_key: '' };
        this.cdr.detectChanges();
      },
    });
  }
}
