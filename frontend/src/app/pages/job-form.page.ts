import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { JobsService } from '../services/jobs.service';

@Component({
  selector: 'app-job-form-page',
  imports: [ReactiveFormsModule],
  template: `
    <section class="page-head">
      <div>
        <h1 class="page-title">{{ editing ? '编辑岗位' : '发布岗位' }}</h1>
        <p class="page-subtitle">完善岗位信息，便于学生快速判断匹配度。</p>
      </div>
    </section>

    <form class="card job-form" [formGroup]="form" (ngSubmit)="submit()">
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
      <label class="field"><span>岗位描述</span><textarea class="control" formControlName="description"></textarea></label>
      <label class="field"><span>任职要求</span><textarea class="control" formControlName="requirements"></textarea></label>
      @if (message) {
        <div class="status" [class.error]="isError" [class.success]="!isError">{{ message }}</div>
      }
      <button class="btn btn-primary" type="submit" [disabled]="form.invalid || saving">{{ saving ? '保存中...' : '保存岗位' }}</button>
    </form>
  `,
  styles: `.job-form { display: grid; gap: 10px; }`,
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
