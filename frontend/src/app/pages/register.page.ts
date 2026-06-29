import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../services/auth.service';

type RegisterRole = 'student' | 'company';

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth-layout">
      <div class="register-copy">
        <span class="badge">ROLE ONBOARDING</span>
        <h1 class="page-title">创建 NeuOffer 账号</h1>
        <p class="page-subtitle">新账号只创建登录身份，初始信息保持为空或 0，后续进入对应工作台再补充资料。</p>
        <div class="register-points">
          <span><strong>学生端</strong><em>岗位推荐、我的投递、简历、资源库、校友直推</em></span>
          <span><strong>企业端</strong><em>发布岗位、管理投递、查看候选人反馈</em></span>
          <span><strong>管理员端</strong><em>管理员账号由系统统一分配，不在注册页公开展示</em></span>
        </div>
      </div>

      <form class="card auth-card" [formGroup]="form" (ngSubmit)="submit()">
        <div class="form-intro">
          <div>
            <h2>填写账号信息</h2>
            <p>注册成功后回到登录页，用新账号登录查看初始效果。</p>
          </div>
          <a routerLink="/login">已有账号登录</a>
        </div>

        <div class="role-segment" role="radiogroup" aria-label="注册身份">
          <button
            type="button"
            role="radio"
            [attr.aria-checked]="form.controls.role.value === 'student'"
            [class.active]="form.controls.role.value === 'student'"
            (click)="setRole('student')"
          >
            <strong>学生</strong>
            <span>注册后进入学生端</span>
          </button>
          <button
            type="button"
            role="radio"
            [attr.aria-checked]="form.controls.role.value === 'company'"
            [class.active]="form.controls.role.value === 'company'"
            (click)="setRole('company')"
          >
            <strong>企业</strong>
            <span>注册后进入企业端</span>
          </button>
        </div>

        <div class="grid grid-2">
          <label class="field">
            <span>用户名</span>
            <input class="control" formControlName="username" placeholder="至少 3 个字符" autocomplete="username" />
            @if (showError('username')) {
              <small class="field-error">用户名至少 3 个字符</small>
            }
          </label>
          <label class="field">
            <span>邮箱</span>
            <input class="control" formControlName="email" placeholder="name@example.com" autocomplete="email" />
            @if (showError('email')) {
              <small class="field-error">请输入有效邮箱</small>
            }
          </label>
        </div>

        <label class="field">
          <span>密码</span>
          <input class="control" formControlName="password" type="password" placeholder="至少 6 位" autocomplete="new-password" />
          @if (showError('password')) {
            <small class="field-error">密码至少 6 位</small>
          }
        </label>

        <section class="initial-panel">
          <div class="profile-title">
            <strong>{{ form.controls.role.value === 'company' ? '企业账号初始状态' : '学生账号初始状态' }}</strong>
            <span>保持真实空白，从 0 开始</span>
          </div>
          <div class="initial-grid">
            <span><strong>认证状态</strong><em>未认证</em></span>
            <span><strong>积分余额</strong><em>0</em></span>
            <span><strong>账户余额</strong><em>0</em></span>
            <span><strong>{{ form.controls.role.value === 'company' ? '已发布岗位' : '投递记录' }}</strong><em>0</em></span>
          </div>
        </section>

        @if (message) {
          <div class="status" [class.error]="isError" [class.success]="!isError">{{ message }}</div>
        }

        <div class="register-actions">
          <button class="btn btn-primary" type="submit" [disabled]="form.invalid || loading">
            {{ loading ? '注册中...' : submitLabel() }}
          </button>
          <a class="btn btn-ghost" routerLink="/login">返回登录</a>
        </div>
      </form>
    </section>
  `,
  styles: `
    .auth-layout { display: grid; grid-template-columns: 0.85fr 1.15fr; gap: 24px; align-items: start; padding: 24px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); box-shadow: var(--shadow-soft); }
    .register-copy { position: sticky; top: 96px; display: grid; gap: 10px; }
    .register-points { display: grid; gap: 10px; margin-top: 16px; }
    .register-points span { display: grid; gap: 3px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-soft); color: #334155; }
    .register-points strong { color: var(--text-strong); font-weight: 900; }
    .register-points em { color: var(--muted); font-size: 12px; font-style: normal; line-height: 1.55; }
    .auth-card { display: grid; gap: 14px; }
    .form-intro { display: flex; justify-content: space-between; gap: 12px; align-items: start; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
    .form-intro h2 { margin: 0; }
    .form-intro p { margin: 6px 0 0; color: var(--muted); }
    .form-intro a { color: var(--primary); font-size: 13px; font-weight: 900; white-space: nowrap; }
    .role-segment { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .role-segment button { display: grid; gap: 4px; min-height: 82px; padding: 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-soft); color: var(--text); cursor: pointer; text-align: left; transition: border-color .18s ease, background .18s ease, box-shadow .18s ease, transform .18s ease; }
    .role-segment button:hover, .role-segment button.active { transform: translateY(-1px); border-color: rgba(31, 94, 255, .38); background: #fff; box-shadow: var(--shadow-soft); }
    .role-segment strong { color: var(--text-strong); font-size: 17px; }
    .role-segment span { color: var(--muted); font-size: 12px; line-height: 1.6; }
    .initial-panel { display: grid; gap: 12px; padding: 14px; border: 1px solid var(--line-soft); border-radius: 8px; background: var(--surface-soft); }
    .profile-title { display: flex; justify-content: space-between; gap: 10px; align-items: center; }
    .profile-title strong { color: var(--text-strong); }
    .profile-title span { color: var(--muted); font-size: 12px; font-weight: 800; }
    .initial-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
    .initial-grid span { display: grid; gap: 4px; padding: 10px; border-radius: 8px; background: #fff; border: 1px solid var(--line); }
    .initial-grid strong { color: var(--muted); font-size: 12px; }
    .initial-grid em { color: var(--text-strong); font-size: 18px; font-style: normal; font-weight: 900; }
    .field { margin-bottom: 0; }
    .field-error { color: var(--danger); font-size: 12px; font-weight: 800; }
    .register-actions { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; }
    @media (max-width: 860px) { .auth-layout, .role-segment, .register-actions, .initial-grid { grid-template-columns: 1fr; } .register-copy { position: static; } }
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
    role: this.fb.nonNullable.control<RegisterRole>('student'),
  });

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.isError = true;
      this.message = '请先完善必填账号信息';
      return;
    }
    this.loading = true;
    this.message = '';
    this.auth.register(this.form.getRawValue()).subscribe({
      next: (response) => {
        this.loading = false;
        this.isError = false;
        this.auth.logout();
        this.message = '注册成功，请使用新账号登录';
        void this.router.navigate(['/login'], {
          queryParams: {
            registered: '1',
            username: response.data.user.username,
            role: response.data.user.role,
          },
        });
      },
      error: (err: { status?: number; error?: { message?: string } }) => {
        this.loading = false;
        this.isError = true;
        this.message = this.registerErrorMessage(err);
      },
    });
  }

  setRole(role: RegisterRole): void {
    this.form.controls.role.setValue(role);
  }

  showError(controlName: 'username' | 'email' | 'password'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }

  submitLabel(): string {
    return this.form.controls.role.value === 'company' ? '注册企业账号' : '注册学生账号';
  }

  private registerErrorMessage(err: { status?: number; error?: { message?: string } }): string {
    if (err.status === 0) {
      return '无法连接后端服务，请先启动 Flask：python run.py';
    }
    return err.error?.message || '注册失败，请检查表单';
  }

}
