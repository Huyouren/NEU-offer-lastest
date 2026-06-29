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
    <section class="jobs-hero">
      <div>
        <span class="badge">JOB MATCH</span>
        <h1 class="page-title">岗位中心</h1>
        <p class="page-subtitle">像浏览机会雷达一样搜索岗位、城市与企业，把合适的机会先筛出来。</p>
      </div>
      <div class="job-hero-stats">
        <span><strong>{{ jobs.length }}</strong> 当前结果</span>
        <span><strong>{{ activeFilterCount() }}</strong> 筛选条件</span>
      </div>
      @if (auth.hasRole('company', 'admin')) {
        <a class="btn btn-primary" routerLink="/jobs/new">发布岗位</a>
      }
    </section>

    <section class="card job-filter">
      <label>
        <span>关键词</span>
        <input class="control" [ngModel]="keyword" (ngModelChange)="onKeyword($event)" placeholder="搜索岗位、公司或描述" />
      </label>
      <label>
        <span>岗位类型</span>
        <select class="control" [(ngModel)]="type" (ngModelChange)="reload()">
          <option value="">全部类型</option>
          <option value="fulltime">全职</option>
          <option value="internship">实习</option>
          <option value="parttime">兼职</option>
        </select>
      </label>
      <label>
        <span>城市</span>
        <input class="control" [(ngModel)]="location" (ngModelChange)="reload()" placeholder="城市筛选" />
      </label>
    </section>

    @if (loading) {
      <div class="status">正在加载岗位...</div>
    } @else if (error) {
      <div class="status error">{{ error }}</div>
    } @else if (jobs.length === 0) {
      <div class="status">暂无匹配岗位，可以调整搜索条件。</div>
    } @else {
      <section class="job-list">
        @for (job of jobs; track job.id) {
          <article class="job-row">
            <div class="job-main">
              <span class="company-avatar">{{ companyInitial(job.company_name) }}</span>
              <div class="job-title-line">
                <h2>{{ job.title }}</h2>
                <span class="badge">{{ labelType(job.job_type) }}</span>
              </div>
              <p class="company">{{ job.company_name }}</p>
              <p class="muted clamp">{{ job.description }}</p>
              <div class="job-meta">
                <span>{{ job.location || '地点待定' }}</span>
                <span>{{ job.application_count || 0 }} 次投递</span>
                <span>{{ job.status === 'active' ? '开放中' : job.status }}</span>
              </div>
            </div>
            <div class="job-side">
              <strong>{{ job.salary_range || '薪资面议' }}</strong>
              <a class="btn btn-primary" [routerLink]="['/jobs', job.id]">查看详情</a>
            </div>
          </article>
        }
      </section>
    }
  `,
  styles: `
    .jobs-hero { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 16px; align-items: end; margin-bottom: 18px; padding: 22px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); box-shadow: var(--shadow-soft); }
    .job-hero-stats { display: flex; gap: 10px; }
    .job-hero-stats span { display: grid; min-width: 92px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-soft); color: var(--muted); font-size: 12px; }
    .job-hero-stats strong { color: var(--text); font-size: 20px; }
    .job-filter { display: grid; grid-template-columns: minmax(240px, 1.4fr) minmax(160px, .7fr) minmax(160px, .7fr); gap: 12px; align-items: end; margin-bottom: 16px; }
    .job-filter label { display: grid; gap: 7px; color: var(--muted); font-size: 12px; font-weight: 800; }
    .job-list { display: grid; gap: 12px; }
    .job-row { display: grid; grid-template-columns: minmax(0, 1fr) 190px; gap: 18px; padding: 18px; border: 1px solid var(--line); border-radius: 8px; background: #ffffff; box-shadow: var(--shadow-soft); transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease; }
    .job-row:hover { transform: translateY(-2px); border-color: rgba(31, 94, 255, .24); box-shadow: var(--shadow); }
    .job-main { position: relative; min-width: 0; padding-left: 58px; }
    .company-avatar { position: absolute; left: 0; top: 0; display: grid; width: 44px; height: 44px; place-items: center; border-radius: 8px; background: linear-gradient(135deg, #111827, var(--primary)); color: #fff; font-weight: 900; }
    .job-title-line { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 6px; }
    .job-title-line h2 { margin: 0; font-size: 19px; letter-spacing: 0; }
    .company { margin: 0; font-weight: 850; color: #334155; }
    .clamp { margin-bottom: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .job-meta { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .job-meta span { padding: 5px 8px; border-radius: 999px; background: var(--surface-soft); color: var(--muted); font-size: 12px; font-weight: 800; }
    .job-side { display: grid; align-content: center; justify-items: end; gap: 12px; text-align: right; }
    .job-side strong { color: var(--success); font-size: 17px; }
    @media (max-width: 760px) {
      .jobs-hero, .job-filter, .job-row { grid-template-columns: 1fr; }
      .job-hero-stats { flex-wrap: wrap; }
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

  activeFilterCount(): number {
    return [this.keyword, this.type, this.location].filter(Boolean).length;
  }

  companyInitial(name: string): string {
    return (name || '企').slice(0, 1).toUpperCase();
  }

  private applyPayload(payload: JobListPayload): void {
    this.jobs = payload.jobs;
    this.loading = false;
  }
}
