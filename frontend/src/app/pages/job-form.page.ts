import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { JobsService } from '../services/jobs.service';

@Component({
  selector: 'app-job-form-page',
  imports: [ReactiveFormsModule],
  template: `
    <section class="form-hero">
      <div>
        <span class="badge">EMPLOYER TOOL</span>
        <h1 class="page-title">{{ editing ? '编辑岗位' : '发布岗位' }}</h1>
        <p class="page-subtitle">把岗位职责、要求和薪资范围写清楚，学生会更快判断是否匹配。</p>
      </div>
      <div class="form-progress">
        <span>基础信息</span>
        <i></i>
        <span>岗位内容</span>
      </div>
    </section>

    <form class="job-form-shell" [formGroup]="form" (ngSubmit)="submit()">
      <section class="card job-form">
        <div class="form-section-title">
          <span>01</span>
          <div>
            <h2>岗位基础信息</h2>
            <p>用于列表、搜索和岗位详情首屏展示。</p>
          </div>
        </div>
        <div class="grid grid-2">
          <label class="field"><span>岗位名称</span><input class="control" formControlName="title" /></label>
          <label class="field"><span>公司名称</span><input class="control" formControlName="company_name" /></label>
          <label class="field">
            <span>岗位类型</span>
            <select class="control" formControlName="job_type">
              <option value="fulltime">全职</option>
              <option value="internship">实习</option>
              <option value="parttime">兼职</option>
            </select>
          </label>
          <label class="field"><span>工作地点</span><input class="control" formControlName="location" /></label>
          <label class="field"><span>薪资范围</span><input class="control" formControlName="salary_range" /></label>
          <label class="field">
            <span>状态</span>
            <select class="control" formControlName="status">
              <option value="active">开放</option>
              <option value="closed">关闭</option>
            </select>
          </label>
        </div>
      </section>

      <section class="card job-form">
        <div class="form-section-title">
          <span>02</span>
          <div>
            <h2>岗位内容</h2>
            <p>描述越具体，投递质量越高。</p>
          </div>
        </div>
        <label class="field"><span>岗位描述</span><textarea class="control" formControlName="description"></textarea></label>
        <label class="field"><span>任职要求</span><textarea class="control" formControlName="requirements"></textarea></label>
        @if (message) {
          <div class="status" [class.error]="isError" [class.success]="!isError">{{ message }}</div>
        }
        <div class="form-actions">
          <button class="btn btn-primary" type="submit" [disabled]="form.invalid || saving">{{ saving ? '保存中...' : '保存岗位' }}</button>
        </div>
      </section>
    </form>
  `,
  styles: `
    .form-hero { display: flex; justify-content: space-between; gap: 18px; align-items: end; margin-bottom: 18px; padding: 24px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); box-shadow: var(--shadow-soft); }
    .form-progress { display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: 12px; font-weight: 850; }
    .form-progress i { width: 72px; height: 2px; border-radius: 999px; background: linear-gradient(90deg, var(--primary), var(--accent)); }
    .job-form-shell { display: grid; gap: 14px; }
    .job-form { display: grid; gap: 14px; }
    .form-section-title { display: flex; gap: 12px; align-items: start; padding-bottom: 10px; border-bottom: 1px solid var(--line); }
    .form-section-title span { display: grid; width: 34px; height: 34px; place-items: center; border-radius: 8px; background: var(--primary-soft); color: var(--primary); font-weight: 900; }
    .form-section-title h2 { margin: 0; }
    .form-section-title p { margin: 4px 0 0; color: var(--muted); }
    .form-actions { display: flex; justify-content: flex-end; }
    @media (max-width: 760px) { .form-hero { align-items: flex-start; flex-direction: column; } }
  `,
})
export class JobFormPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  editing = false;
  saving = false;
  jobId = 0;
  message = '';
  isError = false;
  readonly form = this.fb.nonNullable.group({
    title: ['', Validators.required],
    company_name: [''],
    job_type: ['fulltime', Validators.required],
    location: ['', Validators.required],
    salary_range: [''],
    description: ['', [Validators.required, Validators.minLength(8)]],
    requirements: [''],
    status: ['active'],
  });

  constructor(
    private readonly jobs: JobsService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.jobId = Number(this.route.snapshot.paramMap.get('id'));
    this.editing = Boolean(this.jobId);
    if (this.editing) {
      this.jobs.detail(this.jobId).subscribe((response) => {
        const job = response.data.job;
        this.form.patchValue({
          title: job.title,
          company_name: job.company_name,
          job_type: job.job_type,
          location: job.location,
          salary_range: job.salary_range || '',
          description: job.description,
          requirements: job.requirements || '',
          status: job.status,
        });
      });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      return;
    }
    this.saving = true;
    this.message = '';
    const request = this.editing
      ? this.jobs.update(this.jobId, this.form.getRawValue())
      : this.jobs.create(this.form.getRawValue());
    request.subscribe({
      next: (response) => {
        this.saving = false;
        this.isError = false;
        this.message = '保存成功';
        void this.router.navigate(['/jobs', response.data.job.id]);
      },
      error: (err: { error?: { message?: string } }) => {
        this.saving = false;
        this.isError = true;
        this.message = err.error?.message || '保存失败';
      },
    });
  }
}
