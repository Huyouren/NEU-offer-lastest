import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { AlumniRecord } from '../models/alumni.model';
import { AlumniService } from '../services/alumni.service';

@Component({
  selector: 'app-alumni-manage-page',
  imports: [ReactiveFormsModule],
  template: `
    <section class="page-head">
      <div>
        <h1 class="page-title">学长去向管理</h1>
        <p class="page-subtitle">维护毕业去向、职位、城市和经验说明。</p>
      </div>
    </section>

    <section class="grid grid-2">
      <form class="card manage-form" [formGroup]="form" (ngSubmit)="save()">
        <h2>{{ editingId ? '编辑记录' : '新增记录' }}</h2>
        <div class="grid grid-2">
          <label class="field"><span>姓名</span><input class="control" formControlName="name" /></label>
          <label class="field"><span>学号</span><input class="control" formControlName="student_id" /></label>
          <label class="field"><span>专业</span><input class="control" formControlName="major" /></label>
          <label class="field"><span>毕业年份</span><input class="control" formControlName="graduation_year" /></label>
          <label class="field"><span>公司</span><input class="control" formControlName="company" /></label>
          <label class="field"><span>职位</span><input class="control" formControlName="position" /></label>
          <label class="field"><span>地点</span><input class="control" formControlName="location" /></label>
          <label class="field"><span>薪资</span><input class="control" formControlName="salary_range" /></label>
        </div>
        <label class="field"><span>说明</span><textarea class="control" formControlName="description"></textarea></label>
        @if (message) {
          <div class="status" [class.error]="isError" [class.success]="!isError">{{ message }}</div>
        }
        <div class="toolbar compact">
          <button class="btn btn-primary" type="submit" [disabled]="form.invalid || saving">{{ saving ? '保存中...' : '保存' }}</button>
          <button class="btn btn-ghost" type="button" (click)="reset()">清空</button>
        </div>
      </form>

      <div class="card">
        <h2>记录列表</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>姓名</th><th>公司</th><th>职位</th><th>操作</th></tr>
            </thead>
            <tbody>
              @for (record of records; track record.id) {
                <tr>
                  <td>{{ record.name }}</td>
                  <td>{{ record.company }}</td>
                  <td>{{ record.position || '-' }}</td>
                  <td class="actions">
                    <button class="btn btn-ghost" type="button" (click)="edit(record)">编辑</button>
                    <button class="btn btn-danger" type="button" (click)="delete(record.id)">删除</button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="4" class="muted">暂无记录</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `,
  styles: `
    .manage-form { display: grid; gap: 10px; }
    .compact { margin: 0; }
    .actions { display: flex; gap: 8px; }
  `,
})
export class AlumniManagePage implements OnInit {
  private readonly fb = inject(FormBuilder);
  records: AlumniRecord[] = [];
  editingId = 0;
  saving = false;
  message = '';
  isError = false;
  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    student_id: [''],
    major: [''],
    graduation_year: [''],
    company: ['', Validators.required],
    position: [''],
    location: [''],
    salary_range: [''],
    description: [''],
  });

  constructor(
    private readonly alumni: AlumniService,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  save(): void {
    if (this.form.invalid) {
      return;
    }
    this.saving = true;
    const value = this.form.getRawValue();
    const request = this.editingId ? this.alumni.update(this.editingId, value) : this.alumni.create(value);
    request.subscribe({
      next: () => {
        this.saving = false;
        this.message = '保存成功';
        this.isError = false;
        this.reset();
        this.load();
      },
      error: (err: { error?: { message?: string } }) => {
        this.saving = false;
        this.message = err.error?.message || '保存失败';
        this.isError = true;
      },
    });
  }

  edit(record: AlumniRecord): void {
    this.editingId = record.id;
    this.form.patchValue({
      name: record.name || '',
      student_id: record.student_id || '',
      major: record.major || '',
      graduation_year: record.graduation_year || '',
      company: record.company || '',
      position: record.position || '',
      location: record.location || '',
      salary_range: record.salary_range || '',
      description: record.description || '',
    });
  }

  delete(id: number): void {
    if (!confirm('确定删除这条学长去向记录吗？')) {
      return;
    }
    this.alumni.delete(id).subscribe(() => this.load());
  }

  reset(): void {
    this.editingId = 0;
    this.form.reset({
      name: '',
      student_id: '',
      major: '',
      graduation_year: '',
      company: '',
      position: '',
      location: '',
      salary_range: '',
      description: '',
    });
  }

  private load(): void {
    this.alumni.list().subscribe((response) => (this.records = response.data.alumni));
  }
}
