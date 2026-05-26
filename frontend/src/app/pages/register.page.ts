import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth-layout">
      <div>
        <span class="badge">账号申请</span>
        <h1 class="page-title">创建 NeuOffer 账号</h1>
        <p class="page-subtitle">学生账号可投递岗位，企业账号可发布岗位；管理员账号用于学长去向管理。</p>
      </div>
      <form class="card auth-card" [formGroup]="form" (ngSubmit)="submit()">
        <div class="grid grid-2">
          <label class="field">
            <span>用户名</span>
            <input class="control" formControlName="username" />
          </label>
          <label class="field">
            <span>邮箱</span>
            <input class="control" formControlName="email" />
          </label>
        </div>
        <div class="grid grid-2">
          <label class="field">
            <span>密码</span>
            <input class="control" formControlName="password" type="password" />
          </label>
          <label class="field">
            <span>角色</span>
            <select class="control" formControlName="role">
              <option value="student">学生</option>
              <option value="company">企业</option>
            </select>
          </label>
        </div>

        @if (form.controls.role.value === 'student') {
          <div class="grid grid-2">
            <label class="field"><span>姓名</span><input class="control" formControlName="real_name" /></label>
            <label class="field"><span>学号</span><input class="control" formControlName="student_id" /></label>
            <label class="field"><span>专业</span><input class="control" formControlName="major" /></label>
            <label class="field"><span>年级</span><input class="control" formControlName="grade" /></label>
          </div>
        } @else {
          <label class="field"><span>企业名称</span><input class="control" formControlName="company_name" /></label>
          <label class="field"><span>企业简介</span><textarea class="control" formControlName="company_description"></textarea></label>
        }

        @if (message) {
          <div class="status" [class.error]="isError" [class.success]="!isError">{{ message }}</div>
        }
        <button class="btn btn-primary" type="submit" [disabled]="form.invalid || loading">
          {{ loading ? '注册中...' : '注册并登录' }}
        </button>
        <p class="muted">已有账号？<a routerLink="/login">去登录</a></p>
      </form>
    </section>
  `,
  styles: `
    .auth-layout { display: grid; grid-template-columns: 0.85fr 1.15fr; gap: 24px; align-items: start; }
    .auth-card { display: grid; gap: 8px; }
    @media (max-width: 860px) { .auth-layout { grid-template-columns: 1fr; } }
  `,
})
export class RegisterPage {
  private readonly fb = inject(FormBuilder);
  loading = false;
  message = '';
  isError = false;
  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: this.fb.nonNullable.control<'student' | 'company'>('student'),
    real_name: [''],
    student_id: [''],
    major: [''],
    grade: [''],
    company_name: [''],
    company_description: [''],
  });

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  submit(): void {
    if (this.form.invalid) {
      return;
    }
    this.loading = true;
    this.message = '';
    this.auth.register(this.form.getRawValue()).subscribe({
      next: () => {
        this.loading = false;
        this.isError = false;
        this.message = '注册成功';
        void this.router.navigateByUrl('/dashboard');
      },
      error: (err: { error?: { message?: string } }) => {
        this.loading = false;
        this.isError = true;
        this.message = err.error?.message || '注册失败，请检查表单';
      },
    });
  }
}
