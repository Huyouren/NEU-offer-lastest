import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth-layout">
      <div class="auth-copy">
        <span class="badge">校园招聘</span>
        <h1 class="page-title">登录 NeuOffer</h1>
        <p class="page-subtitle">查看岗位、管理投递进度，企业账号可发布招聘信息。</p>
      </div>
      <form class="card auth-card" [formGroup]="form" (ngSubmit)="submit()">
        <h2>账号登录</h2>
        <label class="field">
          <span>用户名</span>
          <input class="control" formControlName="username" placeholder="请输入用户名" />
        </label>
        <label class="field">
          <span>密码</span>
          <input class="control" formControlName="password" type="password" placeholder="请输入密码" />
        </label>
        @if (message) {
          <div class="status" [class.error]="isError" [class.success]="!isError">{{ message }}</div>
        }
        <button class="btn btn-primary" type="submit" [disabled]="form.invalid || loading">
          {{ loading ? '登录中...' : '登录' }}
        </button>
        <p class="muted">还没有账号？<a routerLink="/register">立即注册</a></p>
      </form>
    </section>
  `,
  styles: `
    .auth-layout { display: grid; grid-template-columns: 1fr minmax(320px, 420px); gap: 24px; align-items: center; min-height: 64vh; }
    .auth-copy { padding: 18px 0; }
    .auth-card { display: grid; gap: 8px; }
    .auth-card h2 { margin: 0 0 8px; }
    @media (max-width: 860px) { .auth-layout { grid-template-columns: 1fr; } }
  `,
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  loading = false;
  message = '';
  isError = false;
  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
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
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.loading = false;
        this.isError = false;
        this.message = '登录成功';
        void this.router.navigateByUrl('/dashboard');
      },
      error: (err: { error?: { message?: string } }) => {
        this.loading = false;
        this.isError = true;
        this.message = err.error?.message || '登录失败，请检查用户名和密码';
      },
    });
  }
}
