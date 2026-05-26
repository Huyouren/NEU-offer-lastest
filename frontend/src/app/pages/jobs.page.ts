import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, Subscription, debounceTime, distinctUntilChanged, startWith, switchMap, tap } from 'rxjs';

import { Job, JobListPayload } from '../models/job.model';
import { AuthService } from '../services/auth.service';
import { JobsService } from '../services/jobs.service';

@Component({
  selector: 'app-jobs-page',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="page-head">
      <div>
        <h1 class="page-title">岗位中心</h1>
        <p class="page-subtitle">搜索、筛选、查看详情，企业用户可发布和维护岗位。</p>
      </div>
      @if (auth.hasRole('company', 'admin')) {
        <a class="btn btn-primary" routerLink="/jobs/new">发布岗位</a>
      }
    </section>

    <section class="card toolbar">
      <input class="control" [ngModel]="keyword" (ngModelChange)="onKeyword($event)" placeholder="搜索岗位、公司或描述" />
      <select class="control" [(ngModel)]="type" (ngModelChange)="reload()">
        <option value="">全部类型</option>
        <option value="fulltime">全职</option>
        <option value="internship">实习</option>
        <option value="parttime">兼职</option>
      </select>
      <input class="control" [(ngModel)]="location" (ngModelChange)="reload()" placeholder="城市筛选" />
    </section>

    @if (loading) {
      <div class="status">正在加载岗位...</div>
    } @else if (error) {
      <div class="status error">{{ error }}</div>
    } @else if (jobs.length === 0) {
      <div class="status">暂无匹配岗位，可以调整搜索条件。</div>
    } @else {
      <section class="job-list card">
        @for (job of jobs; track job.id) {
          <article class="job-row">
            <div class="job-main">
              <div class="job-title-line">
                <h2>{{ job.title }}</h2>
                <span class="badge">{{ labelType(job.job_type) }}</span>
              </div>
              <p class="company">{{ job.company_name }}</p>
              <p class="muted clamp">{{ job.description }}</p>
            </div>
            <div class="job-side">
              <strong>{{ job.salary_range || '薪资面议' }}</strong>
              <span class="muted">{{ job.location }}</span>
              <span class="muted">{{ job.application_count || 0 }} 次投递</span>
              <a class="btn btn-ghost" [routerLink]="['/jobs', job.id]">详情</a>
            </div>
          </article>
        }
      </section>
    }
  `,
  styles: `
    .job-list { padding: 0; overflow: hidden; }
    .job-row { display: grid; grid-template-columns: minmax(0, 1fr) 170px; gap: 18px; padding: 16px; border-bottom: 1px solid var(--line); }
    .job-row:last-child { border-bottom: 0; }
    .job-title-line { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }
    .job-title-line h2 { margin: 0; font-size: 18px; }
    .company { margin: 0; font-weight: 800; color: #334155; }
    .clamp { margin-bottom: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .job-side { display: grid; align-content: center; justify-items: end; gap: 6px; text-align: right; }
    .job-side strong { color: var(--success); }
    @media (max-width: 760px) {
      .job-row { grid-template-columns: 1fr; }
      .job-side { justify-items: start; text-align: left; }
    }
  `,
})
export class JobsPage implements OnInit, OnDestroy {
  jobs: Job[] = [];
  keyword = '';
  type = '';
  location = '';
  loading = false;
  error = '';
  private readonly search$ = new Subject<string>();
  private subscription?: Subscription;

  constructor(
    readonly auth: AuthService,
    private readonly jobsService: JobsService,
  ) {}

  ngOnInit(): void {
    this.subscription = this.search$
      .pipe(
        startWith(''),
        debounceTime(280),
        distinctUntilChanged(),
        tap(() => {
          this.loading = true;
          this.error = '';
        }),
        switchMap((keyword) => this.jobsService.list({ keyword, type: this.type, location: this.location, page: 1 })),
      )
      .subscribe({
        next: (response) => this.applyPayload(response.data),
        error: (err: { error?: { message?: string } }) => {
          this.loading = false;
          this.error = err.error?.message || '岗位加载失败';
        },
      });
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  onKeyword(value: string): void {
    this.keyword = value;
    this.search$.next(value);
  }

  reload(): void {
    this.search$.next(this.keyword);
  }

  labelType(type: string): string {
    return { fulltime: '全职', internship: '实习', parttime: '兼职' }[type] || type;
  }

  private applyPayload(payload: JobListPayload): void {
    this.jobs = payload.jobs;
    this.loading = false;
  }
}
