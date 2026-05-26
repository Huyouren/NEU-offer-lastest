import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';

import { DashboardSummary } from '../models/dashboard.model';
import { DashboardService } from '../services/dashboard.service';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink],
  template: `
    <section class="page-head">
      <div>
        <h1 class="page-title">就业数据概览</h1>
        <p class="page-subtitle">查看平台岗位、投递与企业活跃情况。</p>
      </div>
      <a class="btn btn-primary" routerLink="/jobs">浏览岗位</a>
    </section>

    @if (loading) {
      <div class="status">正在加载仪表盘数据...</div>
    } @else if (error) {
      <div class="status error">{{ error }}</div>
    } @else if (summary) {
      <section class="grid grid-4 metric-grid">
        <article class="card metric"><span>平台用户</span><strong>{{ summary.cards.total_users }}</strong><em>含学生与企业</em></article>
        <article class="card metric"><span>学生用户</span><strong>{{ summary.cards.student_count }}</strong><em>已注册学生</em></article>
        <article class="card metric"><span>开放岗位</span><strong>{{ summary.cards.active_jobs }}</strong><em>可投递岗位</em></article>
        <article class="card metric"><span>累计投递</span><strong>{{ summary.cards.total_applications }}</strong><em>岗位申请记录</em></article>
      </section>

      <section class="grid grid-2">
        <div class="card">
          <h2>热门企业</h2>
          @for (company of summary.hot_companies; track company.company_name) {
            <div class="rank-row"><span>{{ company.company_name }}</span><strong>{{ company.job_count }} 个岗位</strong></div>
          } @empty {
            <p class="muted">暂无企业数据</p>
          }
        </div>
        <div class="card">
          <h2>岗位地区分布</h2>
          @for (item of summary.locations; track item.location) {
            <div class="rank-row"><span>{{ item.location }}</span><strong>{{ item.job_count }} 个岗位</strong></div>
          } @empty {
            <p class="muted">暂无地区数据</p>
          }
        </div>
      </section>
    }
  `,
  styles: `
    .metric-grid { margin-bottom: 14px; }
    .metric span { color: var(--muted); font-weight: 700; }
    .metric strong { display: block; margin-top: 6px; font-size: 28px; }
    .metric em { display: block; margin-top: 2px; color: var(--muted); font-size: 12px; font-style: normal; }
    .rank-row { display: flex; justify-content: space-between; gap: 16px; padding: 10px 0; border-bottom: 1px solid var(--line); }
    .rank-row:last-child { border-bottom: 0; }
  `,
})
export class DashboardPage implements OnInit {
  loading = false;
  error = '';
  summary: DashboardSummary | null = null;

  constructor(private readonly dashboard: DashboardService) {}

  ngOnInit(): void {
    this.loading = true;
    this.dashboard.summary().subscribe({
      next: (response) => {
        this.loading = false;
        this.summary = response.data;
      },
      error: (err: { error?: { message?: string } }) => {
        this.loading = false;
        this.error = err.error?.message || '仪表盘加载失败';
      },
    });
  }
}
