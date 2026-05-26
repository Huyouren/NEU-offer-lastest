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
      <section class="page-head">
        <div>
          <span class="badge">{{ payload.job.company_name }}</span>
          <h1 class="page-title">{{ payload.job.title }}</h1>
          <p class="page-subtitle">{{ payload.job.location }} · {{ payload.job.salary_range || '薪资面议' }}</p>
        </div>
        <div class="toolbar compact">
          @if (canEdit(payload.job)) {
            <a class="btn btn-ghost" [routerLink]="['/jobs', payload.job.id, 'edit']">编辑</a>
            <button class="btn btn-danger" type="button" (click)="deleteJob(payload.job.id)">删除</button>
          }
        </div>
      </section>

      <section class="grid grid-2">
        <article class="card">
          <h2>岗位描述</h2>
          <p class="preline">{{ payload.job.description }}</p>
          <h2>任职要求</h2>
          <p class="preline">{{ payload.job.requirements || '暂无补充要求' }}</p>
        </article>
        <aside class="card">
          <h2>投递岗位</h2>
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
        <h2>相似岗位</h2>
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
    .preline { white-space: pre-line; line-height: 1.8; }
    .related { margin-top: 16px; }
    .mini-job { display: grid; gap: 6px; padding: 12px; border: 1px solid var(--line); border-radius: 8px; }
    .mini-job span { color: var(--muted); }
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
