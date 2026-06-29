import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { Job, JobDetailPayload } from '../models/job.model';
import { AuthService } from '../services/auth.service';
import { JobsService } from '../services/jobs.service';

@Component({
  selector: 'app-job-detail-page',
  imports: [FormsModule, RouterLink],
  template: `
    @if (loading) {
      <div class="status">正在加载岗位详情...</div>
    } @else if (error) {
      <div class="status error">{{ error }}</div>
    } @else if (payload) {
      <section class="job-detail-hero">
        <div>
          <span class="badge">{{ payload.job.company_name }}</span>
          <h1 class="page-title">{{ payload.job.title }}</h1>
          <p class="page-subtitle">{{ payload.job.location }} · {{ payload.job.salary_range || '薪资面议' }}</p>
          <div class="detail-tags">
            <span>{{ payload.job.status === 'active' ? '开放投递' : payload.job.status }}</span>
            <span>{{ payload.job.application_count || 0 }} 次投递</span>
            <span>{{ payload.job.job_type }}</span>
          </div>
        </div>
        <div class="toolbar compact">
          @if (canEdit(payload.job)) {
            <a class="btn btn-ghost" [routerLink]="['/jobs', payload.job.id, 'edit']">编辑</a>
            <button class="btn btn-danger" type="button" (click)="deleteJob(payload.job.id)">删除</button>
          }
        </div>
      </section>

      <section class="job-detail-grid">
        <article class="card job-copy-card">
          <div class="section-title">
            <span>01</span>
            <h2>岗位描述</h2>
          </div>
          <p class="preline">{{ payload.job.description }}</p>
          <div class="section-title">
            <span>02</span>
            <h2>任职要求</h2>
          </div>
          <p class="preline">{{ payload.job.requirements || '暂无补充要求' }}</p>
        </article>
        <aside class="card apply-card">
          <div class="apply-head">
            <span class="company-avatar">{{ payload.job.company_name.slice(0, 1) }}</span>
            <div>
              <h2>投递岗位</h2>
              <p>{{ payload.job.company_name }}</p>
            </div>
          </div>
          @if (!auth.isLoggedIn()) {
            <p class="muted">登录学生账号后即可投递。</p>
            <a class="btn btn-primary" routerLink="/login">去登录</a>
          } @else if (!auth.hasRole('student')) {
            <div class="status">企业或管理员账号不能投递岗位。</div>
          } @else if (payload.has_applied) {
            <div class="status success">你已经投递过该岗位。</div>
          } @else {
            <label class="field">
              <span>求职信</span>
              <textarea class="control" [(ngModel)]="coverLetter" placeholder="简单说明你的优势"></textarea>
            </label>
            <button class="btn btn-primary" type="button" (click)="apply(payload.job.id)" [disabled]="submitting">
              {{ submitting ? '提交中...' : '提交投递' }}
            </button>
          }
          @if (message) {
            <div class="status" [class.error]="isError" [class.success]="!isError">{{ message }}</div>
          }
        </aside>
      </section>

      <section class="card related">
        <div class="section-title inline">
          <span>03</span>
          <h2>相似岗位</h2>
        </div>
        <div class="grid grid-3">
          @for (job of payload.similar_jobs; track job.id) {
            <a class="mini-job" [routerLink]="['/jobs', job.id]">
              <strong>{{ job.title }}</strong>
              <span>{{ job.company_name }} · {{ job.location }}</span>
            </a>
          } @empty {
            <p class="muted">暂无相似岗位</p>
          }
        </div>
      </section>
    }
  `,
  styles: `
    .compact { margin: 0; }
    .job-detail-hero { display: flex; justify-content: space-between; gap: 18px; align-items: start; margin-bottom: 18px; padding: 24px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); box-shadow: var(--shadow-soft); }
    .detail-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
    .detail-tags span { padding: 6px 10px; border: 1px solid var(--line-soft); border-radius: 999px; background: var(--surface-soft); color: var(--muted); font-size: 12px; font-weight: 800; }
    .job-detail-grid { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 16px; align-items: start; }
    .job-copy-card, .apply-card { display: grid; gap: 14px; }
    .section-title { display: flex; align-items: center; gap: 10px; }
    .section-title.inline { margin-bottom: 12px; }
    .section-title span { display: grid; width: 32px; height: 32px; place-items: center; border-radius: 8px; background: var(--primary-soft); color: var(--primary); font-size: 12px; font-weight: 900; }
    .section-title h2 { margin: 0; }
    .preline { margin-top: 0; white-space: pre-line; line-height: 1.9; color: #334155; }
    .apply-head { display: flex; align-items: center; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
    .apply-head h2 { margin: 0; }
    .apply-head p { margin: 4px 0 0; color: var(--muted); }
    .company-avatar { display: grid; width: 48px; height: 48px; place-items: center; border-radius: 8px; background: linear-gradient(135deg, #111827, var(--primary)); color: #fff; font-weight: 900; }
    .related { margin-top: 16px; }
    .mini-job { display: grid; gap: 6px; padding: 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-soft); transition: transform .18s ease, border-color .18s ease, background .18s ease; }
    .mini-job:hover { transform: translateY(-2px); border-color: rgba(31, 94, 255, .24); background: #fff; }
    .mini-job span { color: var(--muted); }
    @media (max-width: 860px) { .job-detail-hero { flex-direction: column; } .job-detail-grid { grid-template-columns: 1fr; } }
  `,
})
export class JobDetailPage implements OnInit {
  payload: JobDetailPayload | null = null;
  loading = false;
  submitting = false;
  error = '';
  message = '';
  isError = false;
  coverLetter = '';

  constructor(
    readonly auth: AuthService,
    private readonly jobs: JobsService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  canEdit(job: Job): boolean {
    const user = this.auth.user();
    return Boolean(user && (user.role === 'admin' || job.publisher_id === user.id));
  }

  apply(id: number): void {
    this.submitting = true;
    this.message = '';
    this.jobs.apply(id, this.coverLetter).subscribe({
      next: () => {
        this.submitting = false;
        this.message = '投递成功';
        this.isError = false;
        this.load();
      },
      error: (err: { error?: { message?: string } }) => {
        this.submitting = false;
        this.message = err.error?.message || '投递失败';
        this.isError = true;
      },
    });
  }

  deleteJob(id: number): void {
    if (!confirm('确定删除该岗位吗？')) {
      return;
    }
    this.jobs.delete(id).subscribe({
      next: () => void this.router.navigateByUrl('/jobs'),
      error: (err: { error?: { message?: string } }) => {
        this.message = err.error?.message || '删除失败';
        this.isError = true;
      },
    });
  }

  private load(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loading = true;
    this.error = '';
    this.jobs.detail(id).subscribe({
      next: (response) => {
        this.payload = response.data;
        this.loading = false;
      },
      error: (err: { error?: { message?: string } }) => {
        this.error = err.error?.message || '岗位详情加载失败';
        this.loading = false;
      },
    });
  }
}
