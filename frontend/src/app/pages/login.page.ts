import { ChangeDetectorRef, Component, ElementRef, NgZone, ViewChild, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { API_BASE_URL } from '../core/api.config';
import { AuthService } from '../services/auth.service';

type LoginRole = 'student' | 'company' | 'admin';
type AuthMode = 'login' | 'register' | 'register-success';
type RegisterType = 'student' | 'company';
type RegisterControlName =
  | 'studentName'
  | 'studentId'
  | 'studentEmail'
  | 'studentPassword'
  | 'studentConfirm'
  | 'collegeMajor'
  | 'grade'
  | 'companyName'
  | 'contactName'
  | 'companyEmail'
  | 'phone'
  | 'companyPassword'
  | 'companyConfirm'
  | 'companyType';

interface DemoAccount {
  role: LoginRole;
  title: string;
  subtitle: string;
  username: string;
  password: string;
  entry: string;
}

interface CompanyLogo {
  name: string;
  src: string;
}

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="page neu-login-page">
      <video class="video-bg" autoplay [muted]="true" [defaultMuted]="true" loop playsinline preload="auto" aria-hidden="true">
        <source src="/login-assets/platinum-loop-bg.mp4" type="video/mp4" />
      </video>
      <div class="video-tint" aria-hidden="true"></div>

      <header class="login-head">
        <a class="brand-lockup" routerLink="/student" aria-label="返回 NEUoffer 首页">
          <span class="crown-mark" aria-hidden="true">
            <img src="/home-assets/crown-logo-clean.png" alt="" />
          </span>
          <span class="brand-copy">
            <strong>NEU<span>offer</span></strong>
            <small>东北大学智慧招聘平台</small>
          </span>
        </a>
        <div class="platform-mark">
          东北大学 · 校园招聘平台
          <i aria-hidden="true"></i>
        </div>
      </header>

      <main class="login-stage">
        <section class="hero-copy-block" aria-label="NEUoffer 平台介绍">
          <p class="hero-kicker">SMART HIRING · 校园招聘新入口</p>
          <h1>智慧校园招聘，<br />从这里<span>高效启程。</span></h1>
          <p class="hero-desc">
            NEUoffer 聚焦校园招聘，连接优秀东大人才与优质企业，帮助学生更高效地迈向职业发展之路。
            <small>Connecting NEU Talent with Quality Opportunities.</small>
          </p>

          <div class="float-board" aria-hidden="true">
            <article class="float-card talent-card asset-backed">
              <img class="asset-card-img" src="/home-assets/featured-candidate-card-clean.png" alt="" />
            </article>

            <article class="float-card resume-card asset-backed">
              <img class="asset-card-img" src="/home-assets/hiring-impact-card-clean.png" alt="" />
            </article>

            <article class="float-card project-card asset-backed">
              <img class="asset-card-img" src="/home-assets/time-to-hire-card-clean.png" alt="" />
            </article>

            <article class="float-card resume-list-card">
              <strong>简历亮点</strong>
              <p>3段实习经历</p>
              <p>2个核心项目</p>
              <p>算法竞赛获奖</p>
              <p>技术栈匹配度高</p>
            </article>

            <article class="float-card project-list-card">
              <strong>项目经历</strong>
              <p><i class="icon-line calendar"></i>智能推荐系统</p>
              <small>Python / Django</small>
              <p><i class="icon-line doc"></i>校园交易平台</p>
              <small>Vue / Node.js</small>
            </article>

            <article class="float-card skill-card">
              <strong>能力标签</strong>
              <span>Java</span>
              <span>Python</span>
              <span>SQL</span>
              <span>算法</span>
              <span>系统设计</span>
            </article>

            <article class="float-card stat-card jobs-stat">
              <small>本周岗位</small>
              <strong>1,248</strong>
              <span>↑ 24%</span>
              <div class="bar-chart"><i></i><i></i><i></i><i></i></div>
            </article>

            <article class="float-card stat-card event-stat">
              <small>宣讲活动</small>
              <strong>18 <em>场</em></strong>
              <span>↑ 32%</span>
              <div class="line-chart"><i></i><i></i><i></i><i></i></div>
            </article>

            <article class="float-card direction-card asset-backed">
              <img class="asset-card-img" src="/home-assets/skill-trends-card-clean.png" alt="" />
            </article>
          </div>
        </section>

        <section class="login-card auth-card" [class.register-mode]="authMode === 'register'" [class.success-mode]="authMode === 'register-success'" aria-label="NeuOffer 认证中心">
          <div class="lock-halo" aria-hidden="true"><i></i></div>
          <div class="auth-panel" [class.panel-register]="authMode === 'register'" [class.panel-success]="authMode === 'register-success'">
            @if (authMode === 'login') {
              <form class="auth-mode-content" [formGroup]="loginForm" (ngSubmit)="submitLogin()" aria-label="账号登录">
                <div class="login-title">
                  <h2>欢迎登录</h2>
                  <p>登录 NeuOffer，开启你的求职之旅</p>
                </div>

                <label class="login-field">
                  <span>邮箱 / 学号</span>
                  <div class="input-shell">
                    <i class="field-icon mail" aria-hidden="true"></i>
                    <input formControlName="username" autocomplete="username" placeholder="请输入邮箱地址或学号" />
                  </div>
                  @if (showLoginError('username')) {
                    <small class="field-error">请输入邮箱地址或学号</small>
                  }
                </label>

                <label class="login-field">
                  <span>密码</span>
                  <div class="input-shell">
                    <i class="field-icon lock" aria-hidden="true"></i>
                    <input #loginPasswordInput formControlName="password" [type]="showLoginPassword ? 'text' : 'password'" autocomplete="current-password" placeholder="请输入密码" />
                    <button class="field-icon-button" type="button" (click)="showLoginPassword = !showLoginPassword" [attr.aria-label]="showLoginPassword ? '隐藏密码' : '显示密码'">
                      <i class="field-icon eye" aria-hidden="true"></i>
                    </button>
                  </div>
                  @if (showLoginError('password')) {
                    <small class="field-error">请输入密码</small>
                  }
                </label>

                <div class="form-row">
                  <label><input type="checkbox" formControlName="rememberMe" /><span>记住我</span></label>
                  <button type="button" (click)="openForgotDialog()">忘记密码?</button>
                </div>

                @if (message) {
                  <div class="status" [class.error]="isError" [class.success]="!isError">{{ message }}</div>
                }

                <button class="login-submit" type="submit" [disabled]="loading">
                  @if (loading) {
                    <span class="spinner" aria-hidden="true"></span>
                  }
                  <span>{{ loading ? '登录中...' : '立即登录' }}</span>
                  @if (!loading) {
                    <i aria-hidden="true"></i>
                  }
                </button>

                <div class="separator"><span>或</span></div>

                <button class="register-button" type="button" (click)="switchMode('register')">
                  <i class="register-icon" aria-hidden="true"></i>
                  注册账号
                </button>

                <div class="demo-strip" aria-label="登录角色提示">
                  @for (account of demoAccounts; track account.role) {
                    <button type="button" (click)="useDemo(account)">{{ account.title }}</button>
                  }
                </div>

                <p class="trust-note"><i aria-hidden="true"></i> 数据安全保障 · 隐私保护 · 合规可追溯</p>
              </form>
            } @else if (authMode === 'register') {
              <form class="auth-mode-content register-content" [formGroup]="registerForm" (ngSubmit)="submitRegister()" aria-label="账号注册">
                <div class="login-title register-title">
                  <h2>创建 NeuOffer 账号</h2>
                  <p>选择你的身份，填写基础信息，开启你的招聘平台体验。</p>
                </div>

                <div class="register-type-grid" role="radiogroup" aria-label="注册账号类型">
                  <button type="button" role="radio" [attr.aria-checked]="registerType === 'student'" [class.active]="registerType === 'student'" (click)="setRegisterType('student')">
                    <strong>学生</strong>
                    <span>注册后进入学生端，查看岗位、投递简历、预约宣讲。</span>
                    <i aria-hidden="true"></i>
                  </button>
                  <button type="button" role="radio" [attr.aria-checked]="registerType === 'company'" [class.active]="registerType === 'company'" (click)="setRegisterType('company')">
                    <strong>企业</strong>
                    <span>注册后进入企业端，发布岗位、管理投递、预约宣讲。</span>
                    <i aria-hidden="true"></i>
                  </button>
                </div>

                <div class="register-fields">
                  @if (registerType === 'student') {
                    <label class="login-field">
                      <span>姓名</span>
                      <div class="input-shell compact"><input formControlName="studentName" autocomplete="name" placeholder="请输入姓名" /></div>
                      @if (showRegisterError('studentName')) { <small class="field-error">姓名不能为空</small> }
                    </label>
                    <label class="login-field">
                      <span>学号</span>
                      <div class="input-shell compact"><input formControlName="studentId" autocomplete="username" placeholder="请输入学号" /></div>
                      @if (showRegisterError('studentId')) { <small class="field-error">学号不能为空</small> }
                    </label>
                    <label class="login-field">
                      <span>邮箱</span>
                      <div class="input-shell compact"><input formControlName="studentEmail" autocomplete="email" placeholder="name@example.com" /></div>
                      @if (showRegisterError('studentEmail')) { <small class="field-error">请输入有效邮箱</small> }
                    </label>
                    <label class="login-field">
                      <span>学院 / 专业 <em>可选</em></span>
                      <div class="input-shell compact"><input formControlName="collegeMajor" placeholder="如：软件学院 / 软件工程" /></div>
                    </label>
                    <label class="login-field">
                      <span>密码</span>
                      <div class="input-shell compact">
                        <input formControlName="studentPassword" [type]="showRegisterPassword ? 'text' : 'password'" autocomplete="new-password" placeholder="至少 6 位" />
                        <button class="field-icon-button" type="button" (click)="showRegisterPassword = !showRegisterPassword" [attr.aria-label]="showRegisterPassword ? '隐藏密码' : '显示密码'"><i class="field-icon eye" aria-hidden="true"></i></button>
                      </div>
                      @if (showRegisterError('studentPassword')) { <small class="field-error">密码至少 6 位</small> }
                    </label>
                    <label class="login-field">
                      <span>确认密码</span>
                      <div class="input-shell compact">
                        <input formControlName="studentConfirm" [type]="showConfirmPassword ? 'text' : 'password'" autocomplete="new-password" placeholder="请再次输入密码" />
                        <button class="field-icon-button" type="button" (click)="showConfirmPassword = !showConfirmPassword" [attr.aria-label]="showConfirmPassword ? '隐藏密码' : '显示密码'"><i class="field-icon eye" aria-hidden="true"></i></button>
                      </div>
                      @if (showStudentConfirmError()) { <small class="field-error">两次密码必须一致</small> }
                    </label>
                    <label class="login-field">
                      <span>年级 <em>可选</em></span>
                      <div class="input-shell compact"><input formControlName="grade" placeholder="如：2026 级" /></div>
                    </label>
                  } @else {
                    <label class="login-field">
                      <span>企业名称</span>
                      <div class="input-shell compact"><input formControlName="companyName" autocomplete="organization" placeholder="请输入企业名称" /></div>
                      @if (showRegisterError('companyName')) { <small class="field-error">企业名称不能为空</small> }
                    </label>
                    <label class="login-field">
                      <span>联系人姓名</span>
                      <div class="input-shell compact"><input formControlName="contactName" autocomplete="name" placeholder="请输入联系人姓名" /></div>
                      @if (showRegisterError('contactName')) { <small class="field-error">联系人姓名不能为空</small> }
                    </label>
                    <label class="login-field">
                      <span>企业邮箱</span>
                      <div class="input-shell compact"><input formControlName="companyEmail" autocomplete="email" placeholder="hr@example.com" /></div>
                      @if (showRegisterError('companyEmail')) { <small class="field-error">请输入有效邮箱</small> }
                    </label>
                    <label class="login-field">
                      <span>联系电话</span>
                      <div class="input-shell compact"><input formControlName="phone" autocomplete="tel" placeholder="请输入联系电话" /></div>
                      @if (showRegisterError('phone')) { <small class="field-error">联系电话不能为空</small> }
                    </label>
                    <label class="login-field">
                      <span>密码</span>
                      <div class="input-shell compact">
                        <input formControlName="companyPassword" [type]="showRegisterPassword ? 'text' : 'password'" autocomplete="new-password" placeholder="至少 6 位" />
                        <button class="field-icon-button" type="button" (click)="showRegisterPassword = !showRegisterPassword" [attr.aria-label]="showRegisterPassword ? '隐藏密码' : '显示密码'"><i class="field-icon eye" aria-hidden="true"></i></button>
                      </div>
                      @if (showRegisterError('companyPassword')) { <small class="field-error">密码至少 6 位</small> }
                    </label>
                    <label class="login-field">
                      <span>确认密码</span>
                      <div class="input-shell compact">
                        <input formControlName="companyConfirm" [type]="showConfirmPassword ? 'text' : 'password'" autocomplete="new-password" placeholder="请再次输入密码" />
                        <button class="field-icon-button" type="button" (click)="showConfirmPassword = !showConfirmPassword" [attr.aria-label]="showConfirmPassword ? '隐藏密码' : '显示密码'"><i class="field-icon eye" aria-hidden="true"></i></button>
                      </div>
                      @if (showCompanyConfirmError()) { <small class="field-error">两次密码必须一致</small> }
                    </label>
                    <label class="login-field">
                      <span>企业类型 <em>可选</em></span>
                      <div class="input-shell compact"><input formControlName="companyType" placeholder="如：科技企业 / 国企 / 互联网" /></div>
                    </label>
                  }
                </div>

                <div class="password-meter" [attr.data-level]="passwordStrengthLevel()">
                  <span><i></i><i></i><i></i></span>
                  <small>{{ passwordStrengthText() }}</small>
                </div>

                <label class="agreement-row">
                  <input type="checkbox" formControlName="agreement" />
                  @if (registerType === 'student') {
                    <span>我已阅读并同意《用户协议》和《隐私政策》</span>
                  } @else {
                    <span>我已阅读并同意《企业服务协议》和《隐私政策》</span>
                  }
                </label>
                @if (showAgreementError()) {
                  <small class="field-error agreement-error">请先勾选协议后再注册</small>
                }

                @if (message) {
                  <div class="status" [class.error]="isError" [class.success]="!isError">{{ message }}</div>
                }

                <button class="login-submit" type="submit" [disabled]="registerSubmitting">
                  @if (registerSubmitting) {
                    <span class="spinner" aria-hidden="true"></span>
                  }
                  <span>{{ registerSubmitting ? '注册中...' : '注册账号' }}</span>
                  @if (!registerSubmitting) {
                    <i aria-hidden="true"></i>
                  }
                </button>

                <button class="register-button secondary" type="button" (click)="switchMode('login')">已有账号登录</button>

              </form>
            } @else {
              <div class="auth-mode-content success-content" aria-label="注册成功">
                <div class="success-mark" aria-hidden="true"><i></i></div>
                <div class="login-title">
                  <h2>注册成功</h2>
                  <p>你的账号已创建成功，现在可以登录 NeuOffer 查看初始效果。</p>
                </div>
                <div class="success-account">
                  <span>已创建账号</span>
                  <strong>{{ recentRegisteredAccount }}</strong>
                </div>
                <button class="login-submit" type="button" (click)="goLoginAfterRegister()">
                  <span>去登录</span>
                  <i aria-hidden="true"></i>
                </button>
                <button class="register-button secondary" type="button" (click)="continueRegister()">继续注册其他账号</button>
                <p class="trust-note"><i aria-hidden="true"></i> 管理员账号由平台分配，请联系系统管理员。</p>
              </div>
            }
          </div>
        </section>
      </main>

      @if (showForgotDialog) {
        <div class="dialog-backdrop" role="presentation" (click)="closeForgotDialog()">
          <div class="forgot-dialog" role="dialog" aria-modal="true" aria-label="忘记密码" (click)="$event.stopPropagation()">
            <button class="dialog-close" type="button" aria-label="关闭" (click)="closeForgotDialog()"></button>
            <strong>忘记密码</strong>
            <p>请联系管理员或通过邮箱找回密码。</p>
            <button class="login-submit dialog-confirm" type="button" (click)="closeForgotDialog()">我知道了</button>
          </div>
        </div>
      }

      <div class="logo-marquee" aria-label="合作企业 logo">
        <div class="logo-track">
          @for (logo of companyLogos; track 'first-' + logo.src) {
            <img [src]="logo.src" [alt]="logo.name" />
          }
          @for (logo of companyLogos; track 'second-' + logo.src) {
            <img [src]="logo.src" [alt]="logo.name" aria-hidden="true" />
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }

    .page,
    .page * {
      box-sizing: border-box;
    }

    .page {
      position: relative;
      isolation: isolate;
      width: 100vw;
      height: 100vh;
      overflow: hidden;
      color: #10254d;
      background: #f7f8fb;
    }

    .video-bg,
    .video-tint {
      position: absolute;
      inset: 0;
      z-index: 0;
      pointer-events: none;
    }

    .video-bg {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
    }

    .video-tint {
      z-index: 1;
      background:
        linear-gradient(90deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.04) 54%, rgba(244, 248, 255, 0.18) 100%),
        radial-gradient(circle at 76% 52%, rgba(255, 255, 255, 0.16), transparent 30%);
    }

    .login-head {
      position: absolute;
      left: 5.2vw;
      right: 4.6vw;
      top: 3.1vh;
      z-index: 6;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 24px;
    }

    .brand-lockup {
      display: inline-flex;
      align-items: center;
      gap: 13px;
      color: inherit;
      text-decoration: none;
    }

    .crown-mark {
      display: grid;
      width: 64px;
      height: 50px;
      place-items: center;
      color: #c78b32;
      filter: drop-shadow(0 10px 18px rgba(145, 97, 30, 0.15));
    }

    .crown-mark img {
      display: block;
      width: 64px;
      height: 50px;
      object-fit: contain;
    }

    .brand-copy {
      display: grid;
      gap: 6px;
    }

    .brand-copy strong {
      color: #0b1f45;
      font-family: Georgia, "Times New Roman", "Microsoft YaHei", serif;
      font-size: clamp(31px, 2.4vw, 40px);
      font-weight: 900;
      line-height: 0.96;
      letter-spacing: 0;
    }

    .brand-copy strong span {
      color: #1768ff;
      font-family: "Segoe UI", "Microsoft YaHei", Arial, sans-serif;
      font-weight: 850;
    }

    .brand-copy small {
      color: rgba(19, 38, 79, 0.7);
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 4.8px;
      white-space: nowrap;
    }

    .brand-copy em {
      margin-top: 1px;
      color: #0b1f45;
      font-size: 14px;
      font-style: normal;
      font-weight: 600;
      line-height: 1.48;
      letter-spacing: 0;
    }

    .platform-mark {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      margin-top: 6px;
      color: #13264f;
      font-size: 14px;
      font-weight: 850;
      white-space: nowrap;
    }

    .platform-mark i {
      display: block;
      width: 40px;
      height: 2px;
      background: linear-gradient(90deg, #d8a55d, #bd8435);
    }

    .login-stage {
      position: relative;
      z-index: 5;
      display: grid;
      grid-template-columns: 58fr 42fr;
      gap: 3.2vw;
      width: 100%;
      height: 100%;
      padding: 15.4vh 5.2vw 10vh;
    }

    .hero-copy-block {
      position: relative;
      min-width: 0;
    }

    .hero-kicker {
      margin: 0 0 1.35vh;
      color: #bd8232;
      font-size: clamp(13px, 0.95vw, 16px);
      font-weight: 850;
      letter-spacing: 5px;
    }

    .hero-copy-block h1 {
      margin: 0;
      color: #0b1f45;
      font-family: Georgia, "Times New Roman", "Microsoft YaHei", serif;
      font-size: clamp(45px, 4.35vw, 66px);
      font-weight: 860;
      line-height: 1.02;
      letter-spacing: 0;
    }

    .hero-copy-block h1 br {
      display: block;
    }

    .hero-copy-block h1 span {
      display: inline-block;
      color: #1768ff;
      text-shadow: 0 12px 34px rgba(23, 104, 255, 0.15);
    }

    .hero-desc {
      max-width: 560px;
      margin: 1.55vh 0 0;
      color: rgba(35, 59, 103, 0.86);
      font-size: clamp(13px, 0.98vw, 15px);
      font-weight: 680;
      line-height: 1.62;
    }

    .hero-desc small {
      display: block;
      margin-top: 8px;
      color: rgba(32, 51, 86, 0.62);
      font-size: 0.86em;
      font-weight: 700;
      letter-spacing: 0.3px;
    }

    .float-board {
      position: relative;
      width: min(850px, 55vw);
      height: 36vh;
      min-height: 318px;
      margin-top: 1.8vh;
    }

    .float-card {
      position: absolute;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.72);
      border-radius: 24px;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.72), rgba(255, 255, 255, 0.48));
      box-shadow: 0 22px 64px rgba(15, 35, 75, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.88);
      backdrop-filter: blur(24px);
    }

    .float-card::before {
      position: absolute;
      inset: 0;
      content: "";
      pointer-events: none;
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.62), transparent 44%);
    }

    .float-card > * {
      position: relative;
      z-index: 1;
    }

    .asset-backed {
      display: grid;
      place-items: center;
      background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.82), rgba(255, 255, 255, 0.58));
    }

    .asset-backed::after {
      position: absolute;
      inset: 0;
      content: "";
      pointer-events: none;
      border-radius: inherit;
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.28), transparent 42%);
    }

    .asset-card-img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: contain;
      filter: drop-shadow(0 14px 28px rgba(15, 35, 75, 0.05));
    }

    .talent-card {
      left: 0.4vw;
      top: 0;
      width: 248px;
      height: 314px;
      padding: 12px 16px;
      z-index: 3;
    }

    .resume-card {
      left: 278px;
      top: 2px;
      width: 230px;
      height: 142px;
      padding: 12px 16px;
      z-index: 2;
    }

    .project-card {
      left: 526px;
      top: 2px;
      width: 218px;
      height: 142px;
      padding: 12px 16px;
      z-index: 2;
    }

    .resume-list-card,
    .project-list-card {
      display: none;
    }

    .skill-card {
      left: 350px;
      top: 124px;
      width: 352px;
      height: 102px;
      padding: 15px 20px;
      z-index: 2;
      display: none;
    }

    .match-card {
      left: 758px;
      top: 48px;
      width: 86px;
      height: 86px;
      padding: 0;
      z-index: 4;
      border-radius: 999px;
    }

    .jobs-stat {
      left: 0.4vw;
      top: 242px;
      width: 250px;
      height: 106px;
      padding: 14px 20px;
      display: none;
    }

    .event-stat {
      left: 267px;
      top: 242px;
      width: 210px;
      height: 106px;
      padding: 14px 20px;
      display: none;
    }

    .direction-card {
      left: 278px;
      top: 164px;
      width: 466px;
      height: 150px;
      padding: 14px 18px;
      z-index: 1;
    }

    .card-title {
      display: grid;
      gap: 4px;
    }

    .card-title strong,
    .float-card > strong {
      color: #1768ff;
      font-size: 13px;
      font-weight: 950;
      letter-spacing: 0.5px;
    }

    .card-title small {
      color: #596d91;
      font-size: 12px;
      font-weight: 750;
    }

    .talent-body {
      display: grid;
      grid-template-columns: 96px minmax(0, 1fr);
      gap: 16px;
      align-items: center;
      margin-top: 15px;
    }

    .avatar-shape {
      display: block;
      position: relative;
      width: 96px;
      height: 96px;
      border-radius: 50%;
      overflow: hidden;
      background: linear-gradient(180deg, #eef3fb, #dbe3ef);
      box-shadow: inset 0 0 0 4px rgba(255, 255, 255, 0.94), 0 0 0 2px rgba(23, 104, 255, 0.08);
    }

    .avatar-shape img {
      position: absolute;
      left: 50%;
      top: 54%;
      width: 132%;
      height: 132%;
      object-fit: cover;
      object-position: center top;
      transform: translate(-50%, -50%);
    }

    .avatar-shape::after {
      position: absolute;
      inset: -2px;
      content: "";
      border-radius: 50%;
      border: 4px solid transparent;
      border-top-color: #1768ff;
      border-right-color: rgba(23, 104, 255, 0.58);
      transform: rotate(28deg);
    }

    .talent-body b {
      display: block;
      margin-bottom: 7px;
      color: #172d58;
      font-size: 15px;
      font-weight: 950;
    }

    .talent-body p {
      margin: 0 0 5px;
      color: #4a5f83;
      font-size: 10px;
      font-weight: 760;
      line-height: 1.35;
    }

    .location-line {
      position: relative;
      padding-left: 13px;
      max-width: 138px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #7a8495 !important;
    }

    .location-line::before {
      position: absolute;
      left: 0;
      top: 0.34em;
      width: 6px;
      height: 6px;
      content: "";
      border: 1.5px solid currentColor;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
    }

    .talent-body em {
      display: none;
      min-height: 20px;
      align-items: center;
      margin-right: 5px;
      padding: 0 8px;
      border-radius: 999px;
      background: #e8f1ff;
      color: #1768ff;
      font-size: 11px;
      font-style: normal;
      font-weight: 900;
    }

    .talent-score {
      display: none;
    }

    .talent-score small {
      display: block;
      margin-top: 4px;
      color: #697994;
      font-size: 8px;
      font-weight: 820;
    }

    .mini-icons {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 7px;
      margin-top: 15px;
      padding-top: 9px;
      border-top: 1px solid rgba(199, 210, 228, 0.66);
    }

    .mini-icons span {
      display: grid;
      justify-items: center;
      gap: 4px;
      color: #1e3765;
      font-size: 9px;
      font-weight: 850;
      text-align: center;
    }

    .candidate-action {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 31px;
      margin-top: 16px;
      padding: 0 14px;
      border: 1px solid rgba(15, 35, 75, 0.1);
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.48);
      color: #0b1f45;
      font-size: 11px;
      font-weight: 850;
    }

    .candidate-action i {
      display: block;
      width: 9px;
      height: 9px;
      border-top: 1.7px solid currentColor;
      border-right: 1.7px solid currentColor;
      transform: rotate(45deg);
    }

    .icon-line,
    .field-icon,
    .register-icon {
      position: relative;
      display: inline-block;
      width: 20px;
      height: 20px;
      color: #1768ff;
    }

    .mini-icons .icon-line {
      border-radius: 7px;
      background: #eaf2ff;
    }

    .icon-line::before,
    .icon-line::after,
    .field-icon::before,
    .field-icon::after,
    .register-icon::before,
    .register-icon::after {
      position: absolute;
      content: "";
    }

    .icon-line.code::before {
      inset: 6px 5px;
      border: 2px solid currentColor;
      border-radius: 4px;
    }

    .icon-line.bag::before {
      left: 5px;
      top: 8px;
      width: 11px;
      height: 8px;
      border: 2px solid currentColor;
      border-radius: 3px;
    }

    .icon-line.bag::after {
      left: 8px;
      top: 5px;
      width: 5px;
      height: 4px;
      border: 2px solid currentColor;
      border-bottom: 0;
      border-radius: 5px 5px 0 0;
    }

    .icon-line.rocket::before {
      left: 8px;
      top: 4px;
      width: 7px;
      height: 13px;
      border: 2px solid currentColor;
      border-radius: 8px 8px 5px 5px;
      transform: rotate(38deg);
    }

    .icon-line.rocket::after {
      left: 5px;
      bottom: 5px;
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: currentColor;
    }

    .icon-line.team::before,
    .register-icon::before {
      left: 7px;
      top: 4px;
      width: 7px;
      height: 7px;
      border: 2px solid currentColor;
      border-radius: 50%;
    }

    .icon-line.team::after,
    .register-icon::after {
      left: 4px;
      bottom: 4px;
      width: 13px;
      height: 8px;
      border: 2px solid currentColor;
      border-bottom: 0;
      border-radius: 10px 10px 0 0;
    }

    .icon-line.calendar::before,
    .icon-line.doc::before {
      left: 5px;
      top: 5px;
      width: 11px;
      height: 12px;
      border: 2px solid currentColor;
      border-radius: 3px;
    }

    .icon-line.calendar::after {
      left: 6px;
      top: 9px;
      width: 9px;
      height: 2px;
      background: currentColor;
    }

    .icon-line.doc::after {
      left: 8px;
      top: 10px;
      width: 7px;
      height: 2px;
      background: currentColor;
      box-shadow: 0 4px 0 currentColor;
    }

    .resume-card p {
      position: relative;
      margin: 7px 0 0;
      padding-left: 11px;
      color: #1f3764;
      font-size: 11px;
      font-weight: 820;
      line-height: 1.22;
    }

    .resume-card p::before {
      position: absolute;
      left: 0;
      top: 0.55em;
      width: 4px;
      height: 4px;
      content: "";
      border-radius: 50%;
      background: #c88933;
    }

    .resume-card small,
    .project-card small {
      display: block;
      color: #1768ff;
      font-size: 9px;
      font-weight: 950;
      letter-spacing: 0.8px;
    }

    .resume-card strong,
    .project-card strong {
      display: block;
      margin-top: 8px;
      color: #0b1f45;
      font-family: Georgia, "Times New Roman", "Microsoft YaHei", serif;
      font-size: 25px;
      line-height: 0.95;
      letter-spacing: 0;
    }

    .resume-card span,
    .project-card span {
      display: block;
      margin-top: 8px;
      color: #5d6d88;
      font-size: 10px;
      font-weight: 820;
    }

    .resume-card em,
    .project-card em {
      display: block;
      margin-top: 5px;
      color: #16964f;
      font-size: 9px;
      font-style: normal;
      font-weight: 850;
      line-height: 1.1;
    }

    .resume-card em small,
    .project-card em small {
      display: block;
      margin-top: 2px;
      color: #7b8798;
      font-size: 9px;
      font-weight: 760;
    }

    .impact-bars {
      position: absolute;
      right: 18px;
      bottom: 16px;
      display: flex;
      align-items: end;
      gap: 7px;
      height: 44px;
      opacity: 0.75;
    }

    .impact-bars i {
      display: block;
      width: 9px;
      border-radius: 4px 4px 2px 2px;
      background: linear-gradient(180deg, #1768ff, rgba(23, 104, 255, 0.15));
    }

    .impact-bars i:nth-child(1) { height: 10px; opacity: 0.18; }
    .impact-bars i:nth-child(2) { height: 19px; opacity: 0.32; }
    .impact-bars i:nth-child(3) { height: 29px; opacity: 0.52; }
    .impact-bars i:nth-child(4) { height: 42px; opacity: 0.84; }

    .hire-line {
      position: absolute;
      right: 18px;
      bottom: 18px;
      width: 64px;
      height: 38px;
      opacity: 0.76;
    }

    .hire-line::before {
      position: absolute;
      left: 4px;
      right: 4px;
      top: 25px;
      height: 2px;
      content: "";
      border-radius: 999px;
      background: linear-gradient(90deg, rgba(23, 104, 255, 0.2), #1768ff);
      transform: rotate(-28deg);
      transform-origin: left center;
    }

    .hire-line i {
      position: absolute;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #1768ff;
      box-shadow: 0 0 0 4px rgba(23, 104, 255, 0.12);
    }

    .hire-line i:nth-child(1) { left: 4px; top: 27px; }
    .hire-line i:nth-child(2) { left: 30px; top: 15px; }
    .hire-line i:nth-child(3) { right: 4px; top: 5px; }

    .project-list-card p {
      display: grid;
      grid-template-columns: 18px 1fr;
      gap: 6px;
      align-items: center;
      margin: 8px 0 2px;
      color: #1f3764;
      font-size: 11px;
      font-weight: 850;
      line-height: 1.2;
    }

    .project-list-card small {
      display: block;
      margin-left: 24px;
      color: #617291;
      font-size: 10px;
      font-weight: 760;
    }

    .skill-card span {
      display: inline-flex;
      width: max-content;
      min-height: 24px;
      align-items: center;
      margin-top: 8px;
      padding: 0 10px;
      border-radius: 999px;
      background: #e7f0ff;
      color: #2f64bd;
      font-size: 12px;
      font-weight: 850;
    }

    .match-card {
      display: grid;
      justify-items: center;
      gap: 0;
      overflow: visible;
      background: transparent;
      border: 0;
      box-shadow: none;
      backdrop-filter: none;
    }

    .match-card::before {
      display: none;
    }

    .match-card img {
      display: block;
      width: 86px;
      height: 86px;
      object-fit: contain;
      filter: drop-shadow(0 12px 24px rgba(15, 35, 75, 0.14));
    }

    .stat-card small,
    .stat-card strong,
    .stat-card span {
      display: block;
    }

    .stat-card small {
      color: #1768ff;
      font-size: 12px;
      font-weight: 950;
    }

    .stat-card strong {
      margin-top: 9px;
      color: #11234d;
      font-family: Georgia, "Times New Roman", serif;
      font-size: 26px;
      line-height: 1;
    }

    .stat-card em {
      font-family: "Segoe UI", "Microsoft YaHei", Arial, sans-serif;
      font-size: 13px;
      font-style: normal;
    }

    .stat-card span {
      margin-top: 8px;
      color: #10936d;
      font-size: 12px;
      font-weight: 850;
    }

    .bar-chart {
      position: absolute;
      right: 22px;
      bottom: 16px;
      display: flex;
      align-items: end;
      gap: 9px;
      height: 65px;
    }

    .bar-chart i {
      width: 14px;
      border-radius: 4px 4px 0 0;
      background: linear-gradient(180deg, #1768ff, rgba(23, 104, 255, 0.1));
    }

    .bar-chart i:nth-child(1) { height: 18px; opacity: 0.2; }
    .bar-chart i:nth-child(2) { height: 33px; opacity: 0.42; }
    .bar-chart i:nth-child(3) { height: 48px; opacity: 0.7; }
    .bar-chart i:nth-child(4) { height: 62px; }

    .line-chart {
      position: absolute;
      right: 20px;
      bottom: 14px;
      width: 86px;
      height: 62px;
    }

    .line-chart::before {
      position: absolute;
      left: 7px;
      right: 8px;
      top: 41px;
      height: 3px;
      content: "";
      border-radius: 999px;
      background: linear-gradient(90deg, #78a8ff, #1768ff);
      transform: rotate(-30deg);
      transform-origin: left center;
    }

    .line-chart i {
      position: absolute;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #1768ff;
      box-shadow: 0 0 0 4px rgba(23, 104, 255, 0.15);
    }

    .line-chart i:nth-child(1) { left: 5px; top: 45px; }
    .line-chart i:nth-child(2) { left: 30px; top: 31px; }
    .line-chart i:nth-child(3) { left: 55px; top: 22px; }
    .line-chart i:nth-child(4) { left: 76px; top: 8px; }

    .direction-card {
      display: grid;
      grid-template-columns: 1fr 86px;
      gap: 7px 12px;
      align-content: center;
    }

    .direction-card strong {
      grid-column: 1;
      grid-row: 1;
      color: #0b1f45;
      font-size: 12px;
      letter-spacing: 1px;
      line-height: 1.2;
    }

    .direction-card div {
      grid-column: 1;
      display: grid;
      grid-template-columns: 98px minmax(0, 1fr) 34px;
      gap: 8px;
      align-items: center;
      color: #243a64;
      font-size: 10px;
      font-weight: 850;
    }

    .direction-card div i {
      height: 6px;
      overflow: hidden;
      border-radius: 999px;
      background: #dfe9ff;
    }

    .direction-card div i::before {
      display: block;
      width: var(--v);
      height: 100%;
      content: "";
      border-radius: inherit;
      background: linear-gradient(90deg, #1768ff, #88b1ff);
    }

    .direction-card div b {
      color: #697794;
      font-size: 11px;
    }

    .gold-orbit {
      position: absolute;
      right: 18px;
      top: 23px;
      width: 70px;
      height: 70px;
      opacity: 0.42;
      border-radius: 50%;
      background:
        radial-gradient(circle, rgba(199, 139, 44, 0.2) 0 20%, transparent 21%),
        repeating-conic-gradient(from 0deg, rgba(199, 139, 44, 0.5) 0 4deg, transparent 4deg 26deg);
      mask-image: radial-gradient(circle, transparent 0 38%, #000 39% 100%);
      animation: orbitSpin 24s linear infinite;
    }

    .login-card {
      position: relative;
      z-index: 6;
      display: grid;
      align-self: center;
      justify-self: center;
      width: clamp(440px, 31.5vw, 520px);
      min-height: 572px;
      max-height: 75vh;
      gap: 11px;
      padding: 30px 46px 22px;
      border: 1px solid rgba(255, 255, 255, 0.8);
      border-radius: 42px;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.76), rgba(255, 255, 255, 0.58));
      box-shadow: 0 34px 90px rgba(15, 35, 75, 0.11), inset 0 1px 0 rgba(255, 255, 255, 0.92);
      backdrop-filter: blur(26px);
      transform: translateY(-1.2vh);
      transition: min-height 0.26s ease, width 0.26s ease, padding 0.26s ease;
    }

    .login-card.register-mode {
      min-height: 642px;
      padding: 22px 38px 16px;
    }

    .login-card.success-mode {
      min-height: 520px;
    }

    .login-card::before {
      position: absolute;
      inset: 1px;
      content: "";
      border-radius: inherit;
      pointer-events: none;
      background:
        radial-gradient(circle at 50% 7%, rgba(216, 165, 70, 0.12), transparent 20%),
        linear-gradient(180deg, rgba(255, 255, 255, 0.34), transparent 24%);
    }

    .login-card > * {
      position: relative;
      z-index: 1;
    }

    .auth-panel {
      display: grid;
      min-height: 0;
    }

    .auth-mode-content {
      display: grid;
      gap: 11px;
      animation: authFadeSlide 0.24s ease both;
    }

    .register-content {
      gap: 8px;
    }

    .lock-halo {
      display: grid;
      width: 48px;
      height: 48px;
      place-items: center;
      justify-self: center;
      border-radius: 50%;
      background:
        radial-gradient(circle, rgba(236, 243, 255, 0.96) 0 58%, transparent 59%),
        conic-gradient(from 35deg, rgba(211, 154, 55, 0.32), rgba(23, 104, 255, 0.12), rgba(211, 154, 55, 0.22));
      color: #1768ff;
    }

    .lock-halo i {
      position: relative;
      width: 21px;
      height: 17px;
      border: 2px solid currentColor;
      border-radius: 5px;
    }

    .lock-halo i::before {
      position: absolute;
      left: 4px;
      top: -12px;
      width: 9px;
      height: 11px;
      content: "";
      border: 2px solid currentColor;
      border-bottom: 0;
      border-radius: 9px 9px 0 0;
    }

    .lock-halo i::after {
      position: absolute;
      left: 8px;
      top: 6px;
      width: 3px;
      height: 3px;
      content: "";
      border-radius: 50%;
      background: currentColor;
    }

    .login-title {
      display: grid;
      justify-items: center;
      gap: 6px;
      text-align: center;
    }

    .login-title h2 {
      margin: 0;
      color: #0b1f45;
      font-family: Georgia, "Times New Roman", "Microsoft YaHei", serif;
      font-size: 28px;
      line-height: 1.1;
      letter-spacing: 0;
    }

    .login-title p {
      margin: 0;
      color: #526687;
      font-size: 12px;
      font-weight: 650;
    }

    .register-title h2 {
      font-size: 24px;
    }

    .register-title p {
      max-width: 360px;
      line-height: 1.45;
    }

    .login-field {
      display: grid;
      gap: 6px;
      margin: 0;
    }

    .login-field span {
      color: rgba(19, 38, 79, 0.9);
      font-size: 13px;
      font-weight: 900;
    }

    .login-field span em {
      color: #8a98af;
      font-size: 11px;
      font-style: normal;
      font-weight: 760;
    }

    .input-shell {
      position: relative;
    }

    .input-shell input {
      width: 100%;
      height: 50px;
      padding: 0 48px;
      border: 1px solid rgba(15, 35, 75, 0.1);
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.64);
      color: #13264f;
      font: inherit;
      font-weight: 650;
      outline: 0;
      transition: border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
    }

    .input-shell.compact input {
      height: 39px;
      padding: 0 13px;
      border-radius: 12px;
      font-size: 12px;
    }

    .input-shell input::placeholder {
      color: #8b9ab3;
      font-weight: 650;
    }

    .input-shell input:focus {
      border-color: rgba(23, 104, 255, 0.42);
      background: rgba(255, 255, 255, 0.9);
      box-shadow: 0 0 0 4px rgba(23, 104, 255, 0.09), 0 14px 30px rgba(23, 104, 255, 0.07);
    }

    .field-icon {
      position: absolute;
      top: 50%;
      left: 18px;
      width: 19px;
      height: 19px;
      color: #637590;
      transform: translateY(-50%);
    }

    .field-icon.mail::before {
      inset: 4px 2px;
      border: 2px solid currentColor;
      border-radius: 3px;
    }

    .field-icon.mail::after {
      left: 4px;
      top: 7px;
      width: 11px;
      height: 8px;
      border-left: 2px solid currentColor;
      border-bottom: 2px solid currentColor;
      transform: rotate(-45deg);
    }

    .field-icon.lock::before {
      left: 4px;
      top: 8px;
      width: 11px;
      height: 8px;
      border: 2px solid currentColor;
      border-radius: 3px;
    }

    .field-icon.lock::after {
      left: 7px;
      top: 3px;
      width: 5px;
      height: 7px;
      border: 2px solid currentColor;
      border-bottom: 0;
      border-radius: 7px 7px 0 0;
    }

    .field-icon.eye {
      right: 18px;
      left: auto;
    }

    .field-icon-button {
      position: absolute;
      right: 0;
      top: 0;
      width: 50px;
      height: 100%;
      border: 0;
      background: transparent;
      color: #637590;
      cursor: pointer;
      font: inherit;
    }

    .field-icon-button .field-icon {
      pointer-events: none;
    }

    .field-icon.eye::before {
      left: 2px;
      top: 5px;
      width: 15px;
      height: 9px;
      border: 2px solid currentColor;
      border-radius: 50%;
      transform: rotate(-10deg);
    }

    .field-icon.eye::after {
      left: 7px;
      top: 8px;
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: currentColor;
    }

    .form-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .form-row label {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: #526687;
      font-size: 14px;
      font-weight: 760;
    }

    .form-row input {
      width: 16px;
      height: 16px;
      accent-color: #1768ff;
    }

    .form-row a,
    .form-row button {
      border: 0;
      background: transparent;
      color: #1768ff;
      cursor: pointer;
      font-size: 14px;
      font-weight: 900;
      text-decoration: none;
    }

    .field-error {
      margin-top: -2px;
      color: #b4232f;
      font-size: 11px;
      font-weight: 800;
      line-height: 1.2;
    }

    .status {
      padding: 9px 12px;
      border: 1px solid rgba(23, 104, 255, 0.15);
      border-radius: 10px;
      background: rgba(235, 243, 255, 0.72);
      color: #1a55be;
      font-size: 13px;
      font-weight: 800;
      line-height: 1.45;
    }

    .status.error {
      border-color: rgba(220, 38, 38, 0.18);
      background: rgba(255, 241, 242, 0.82);
      color: #b4232f;
    }

    .status.success {
      border-color: rgba(22, 163, 74, 0.18);
      background: rgba(240, 253, 244, 0.82);
      color: #15803d;
    }

    .login-submit,
    .register-button,
    .demo-strip button {
      font: inherit;
    }

    .login-submit {
      display: inline-flex;
      position: relative;
      align-items: center;
      justify-content: center;
      gap: 16px;
      height: 54px;
      overflow: hidden;
      border: 0;
      border-radius: 14px;
      background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.22), transparent 42%),
        linear-gradient(135deg, #6aa4ff 0%, #1768ff 62%, #0b58e8 100%);
      color: #fff;
      cursor: pointer;
      font-size: 16px;
      font-weight: 950;
      box-shadow: 0 18px 34px rgba(23, 104, 255, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.32);
      transition: transform 0.18s ease, box-shadow 0.18s ease, filter 0.18s ease;
    }

    .login-submit::before {
      position: absolute;
      inset: -20% auto -20% -35%;
      width: 28%;
      content: "";
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.56), transparent);
      transform: skewX(-18deg);
      transition: left 0.55s ease;
    }

    .login-submit span,
    .login-submit i {
      position: relative;
      z-index: 1;
    }

    .login-submit:hover:not(:disabled) {
      transform: translateY(-1px);
      filter: saturate(1.05);
      box-shadow: 0 20px 36px rgba(23, 104, 255, 0.3);
    }

    .login-submit:hover:not(:disabled)::before {
      left: 108%;
    }

    .login-submit:disabled {
      cursor: not-allowed;
      opacity: 0.7;
      box-shadow: none;
    }

    .login-submit i {
      width: 17px;
      height: 17px;
      border-top: 2px solid currentColor;
      border-right: 2px solid currentColor;
      transform: rotate(45deg);
    }

    .spinner {
      width: 17px;
      height: 17px;
      border: 2px solid rgba(255, 255, 255, 0.44);
      border-top-color: #fff;
      border-radius: 50%;
      animation: spin 0.82s linear infinite;
    }

    .separator {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      gap: 18px;
      align-items: center;
      color: #526687;
      font-size: 14px;
      font-weight: 800;
    }

    .separator::before,
    .separator::after {
      height: 1px;
      content: "";
      background: linear-gradient(90deg, transparent, rgba(180, 190, 207, 0.62));
    }

    .separator::after {
      background: linear-gradient(90deg, rgba(180, 190, 207, 0.62), transparent);
    }

    .register-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      height: 46px;
      border: 1px solid rgba(15, 35, 75, 0.1);
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.56);
      color: #0b1f45;
      font-size: 16px;
      font-weight: 950;
      text-decoration: none;
      transition: border-color 0.18s ease, background 0.18s ease, transform 0.18s ease;
    }

    .register-button:hover {
      border-color: rgba(23, 104, 255, 0.28);
      background: rgba(255, 255, 255, 0.82);
      transform: translateY(-1px);
    }

    .register-button.secondary {
      height: 39px;
      font-size: 14px;
    }

    .register-icon {
      color: #11234d;
    }

    .demo-strip {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 7px;
      margin-top: -2px;
    }

    .demo-strip button {
      min-height: 24px;
      padding: 0 10px;
      border: 1px solid rgba(23, 104, 255, 0.16);
      border-radius: 999px;
      background: rgba(235, 243, 255, 0.72);
      color: #315a9d;
      cursor: pointer;
      font-size: 12px;
      font-weight: 900;
    }

    .demo-strip button.active {
      border-color: rgba(23, 104, 255, 0.34);
      background: rgba(226, 239, 255, 0.92);
      color: #1768ff;
    }

    .compact-tags {
      margin-top: -4px;
    }

    .register-type-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .register-type-grid button {
      position: relative;
      display: grid;
      gap: 5px;
      min-height: 82px;
      padding: 13px 34px 13px 14px;
      border: 1px solid rgba(15, 35, 75, 0.1);
      border-radius: 18px;
      background: rgba(255, 255, 255, 0.55);
      color: #10254d;
      cursor: pointer;
      font: inherit;
      text-align: left;
      transition: transform 0.18s ease, border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
    }

    .register-type-grid button:hover,
    .register-type-grid button.active {
      border-color: rgba(23, 104, 255, 0.36);
      background: rgba(232, 242, 255, 0.82);
      box-shadow: 0 14px 30px rgba(23, 104, 255, 0.08);
      transform: translateY(-1px);
    }

    .register-type-grid strong {
      color: #0b1f45;
      font-size: 15px;
      font-weight: 950;
    }

    .register-type-grid span {
      color: #62718c;
      font-size: 11px;
      font-weight: 720;
      line-height: 1.45;
    }

    .register-type-grid i {
      position: absolute;
      right: 12px;
      top: 13px;
      width: 18px;
      height: 18px;
      border: 1px solid rgba(23, 104, 255, 0.3);
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.72);
    }

    .register-type-grid button.active i {
      background: #1768ff;
      border-color: #1768ff;
    }

    .register-type-grid button.active i::before {
      position: absolute;
      left: 5px;
      top: 4px;
      width: 7px;
      height: 4px;
      content: "";
      border-left: 2px solid #fff;
      border-bottom: 2px solid #fff;
      transform: rotate(-45deg);
    }

    .register-fields {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px 10px;
    }

    .password-meter {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      color: #697794;
      font-size: 11px;
      font-weight: 780;
    }

    .password-meter span {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 5px;
      width: 126px;
    }

    .password-meter i {
      height: 5px;
      border-radius: 999px;
      background: rgba(151, 164, 188, 0.22);
    }

    .password-meter[data-level="weak"] i:first-child,
    .password-meter[data-level="medium"] i:nth-child(-n + 2),
    .password-meter[data-level="strong"] i {
      background: #1768ff;
    }

    .password-meter[data-level="strong"] i {
      background: #18a76b;
    }

    .agreement-row {
      display: flex;
      align-items: center;
      gap: 8px;
      color: #526687;
      font-size: 12px;
      font-weight: 760;
      line-height: 1.35;
    }

    .agreement-row input {
      width: 15px;
      height: 15px;
      accent-color: #1768ff;
      flex: 0 0 auto;
    }

    .agreement-error {
      margin-top: -6px;
    }

    .success-content {
      justify-items: center;
      align-content: center;
      min-height: 386px;
      gap: 18px;
      text-align: center;
    }

    .success-mark {
      display: grid;
      width: 76px;
      height: 76px;
      place-items: center;
      border-radius: 50%;
      background:
        radial-gradient(circle, #eef7ff 0 58%, transparent 59%),
        conic-gradient(from 40deg, rgba(24, 167, 107, 0.36), rgba(23, 104, 255, 0.18), rgba(216, 165, 70, 0.2));
    }

    .success-mark i {
      width: 30px;
      height: 17px;
      border-left: 4px solid #18a76b;
      border-bottom: 4px solid #18a76b;
      transform: rotate(-45deg) translate(2px, -2px);
    }

    .success-account {
      display: grid;
      gap: 4px;
      min-width: 260px;
      padding: 14px 18px;
      border: 1px solid rgba(23, 104, 255, 0.13);
      border-radius: 18px;
      background: rgba(235, 243, 255, 0.62);
    }

    .success-account span {
      color: #697794;
      font-size: 12px;
      font-weight: 780;
    }

    .success-account strong {
      color: #0b1f45;
      font-size: 18px;
      font-weight: 950;
    }

    .trust-note {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 9px;
      margin: -4px 0 0;
      color: #697794;
      font-size: 13px;
      font-weight: 780;
    }

    .trust-note i {
      position: relative;
      width: 16px;
      height: 18px;
      border-radius: 4px 4px 8px 8px;
      background: linear-gradient(180deg, #d69c3d, #c1842d);
    }

    .trust-note i::before {
      position: absolute;
      left: 4px;
      top: 4px;
      width: 8px;
      height: 5px;
      content: "";
      border-left: 2px solid #fff;
      border-bottom: 2px solid #fff;
      transform: rotate(-45deg);
    }

    .dialog-backdrop {
      position: absolute;
      inset: 0;
      z-index: 20;
      display: grid;
      place-items: center;
      background: rgba(12, 27, 55, 0.18);
      backdrop-filter: blur(5px);
      animation: authFadeSlide 0.18s ease both;
    }

    .forgot-dialog {
      position: relative;
      display: grid;
      gap: 12px;
      width: min(360px, calc(100vw - 40px));
      padding: 28px;
      border: 1px solid rgba(255, 255, 255, 0.82);
      border-radius: 28px;
      background: rgba(255, 255, 255, 0.88);
      box-shadow: 0 30px 80px rgba(15, 35, 75, 0.18);
      color: #10254d;
      text-align: center;
    }

    .forgot-dialog strong {
      font-size: 22px;
      font-weight: 950;
    }

    .forgot-dialog p {
      margin: 0;
      color: #526687;
      font-size: 14px;
      font-weight: 720;
      line-height: 1.6;
    }

    .dialog-confirm {
      height: 44px;
      margin-top: 4px;
      font-size: 14px;
    }

    .dialog-close {
      position: absolute;
      right: 14px;
      top: 14px;
      width: 30px;
      height: 30px;
      border: 0;
      border-radius: 50%;
      background: rgba(235, 243, 255, 0.86);
      cursor: pointer;
    }

    .dialog-close::before,
    .dialog-close::after {
      position: absolute;
      left: 9px;
      top: 14px;
      width: 12px;
      height: 2px;
      content: "";
      border-radius: 999px;
      background: #526687;
    }

    .dialog-close::before {
      transform: rotate(45deg);
    }

    .dialog-close::after {
      transform: rotate(-45deg);
    }

    .logo-marquee {
      position: absolute;
      left: 50%;
      right: auto;
      bottom: 0.8vh;
      z-index: 7;
      display: flex;
      align-items: center;
      width: min(88vw, 1180px);
      height: 64px;
      overflow: hidden;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.46);
      backdrop-filter: blur(14px);
      mask-image: linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%);
      transform: translateX(-50%);
    }

    .logo-track {
      display: flex;
      align-items: center;
      gap: 68px;
      width: max-content;
      will-change: transform;
      animation: logoMarquee 22s linear infinite;
    }

    .logo-track img {
      flex-shrink: 0;
      width: auto;
      height: 22px;
      object-fit: contain;
      filter: grayscale(1);
      opacity: 0.52;
    }

    @keyframes logoMarquee {
      from { transform: translateX(0); }
      to { transform: translateX(-50%); }
    }

    @keyframes orbitSpin {
      to { transform: rotate(360deg); }
    }

    @keyframes authFadeSlide {
      from {
        opacity: 0;
        transform: translateX(14px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    @media (max-width: 1480px) {
      .login-stage {
        padding-left: 4vw;
        padding-right: 4vw;
        gap: 2.5vw;
      }

      .float-board {
        transform: scale(0.92);
        transform-origin: left top;
      }

      .hero-copy-block h1 {
        font-size: clamp(48px, 4.9vw, 74px);
      }
    }

    @media (max-width: 1120px) {
      .login-stage {
        grid-template-columns: 1fr;
        padding-top: 13vh;
      }

      .login-card {
        position: absolute;
        right: 4vw;
        top: 18vh;
      }

      .hero-copy-block {
        max-width: 60vw;
      }

      .float-board {
        display: none;
      }
    }

    @media (max-width: 760px) {
      .page {
        height: auto;
        min-height: 100vh;
        overflow: auto;
      }

      .login-head,
      .logo-marquee {
        display: none;
      }

      .login-stage {
        display: grid;
        grid-template-columns: 1fr;
        height: auto;
        min-height: 100vh;
        padding: 24px 16px;
      }

      .hero-copy-block {
        max-width: none;
      }

      .hero-kicker {
        letter-spacing: 3px;
      }

      .hero-copy-block h1 {
        font-size: clamp(38px, 12vw, 54px);
      }

      .login-card {
        position: relative;
        inset: auto;
        width: 100%;
        min-height: auto;
        margin-top: 20px;
        padding: 28px 18px;
        border-radius: 26px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .gold-orbit,
      .logo-track {
        animation: none;
      }
    }
  `,
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly zone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);

  @ViewChild('loginPasswordInput') private readonly loginPasswordInput?: ElementRef<HTMLInputElement>;

  authMode: AuthMode = 'login';
  registerType: RegisterType = 'student';
  loading = false;
  registerSubmitting = false;
  registerSubmitted = false;
  message = '';
  isError = false;
  showLoginPassword = false;
  showRegisterPassword = false;
  showConfirmPassword = false;
  showForgotDialog = false;
  recentRegisteredAccount = '';

  private readonly rememberedAccountKey = 'neuoffer_remembered_account';

  readonly demoAccounts: DemoAccount[] = [
    { role: 'student', title: '学生端', subtitle: '查看岗位、投递记录、简历和资源', username: 'student1', password: '123456', entry: '/student' },
    { role: 'company', title: '企业端', subtitle: '发布岗位、管理投递和候选人', username: 'huawei', password: '123456', entry: '/company' },
    { role: 'admin', title: '管理员端', subtitle: '进入平台管理控制台', username: 'admin', password: 'admin123', entry: '/admin' },
  ];

  readonly companyLogos: CompanyLogo[] = [
    { name: 'Huawei', src: '/company-logos/huawei.svg' },
    { name: 'Baidu', src: '/company-logos/baidu.svg' },
    { name: 'Tencent', src: '/company-logos/qq.svg' },
    { name: 'BYD', src: '/company-logos/dji.svg' },
    { name: 'Lenovo', src: '/company-logos/lenovo.svg' },
    { name: 'CMB', src: '/company-logos/alipay.svg' },
    { name: 'ByteDance', src: '/company-logos/bytedance.svg' },
    { name: 'Xiaomi', src: '/company-logos/xiaomi.svg' },
  ];

  readonly loginForm = this.fb.nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
    rememberMe: [false],
  });

  readonly registerForm = this.fb.nonNullable.group({
    studentName: [''],
    studentId: [''],
    studentEmail: [''],
    studentPassword: [''],
    studentConfirm: [''],
    collegeMajor: [''],
    grade: [''],
    companyName: [''],
    contactName: [''],
    companyEmail: [''],
    phone: [''],
    companyPassword: [''],
    companyConfirm: [''],
    companyType: [''],
    agreement: [false],
  });

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    this.setRegisterType('student');
    const remembered = localStorage.getItem(this.rememberedAccountKey);
    if (remembered) {
      this.loginForm.patchValue({ username: remembered, rememberMe: true });
    }
    const username = this.route.snapshot.queryParamMap.get('username');
    const registered = this.route.snapshot.queryParamMap.get('registered');
    if (username) {
      this.loginForm.patchValue({ username });
    }
    if (registered === '1') {
      this.isError = false;
      this.message = username ? `注册成功，已填入新用户名：${username}，请输入密码登录` : '注册成功，请登录';
    }
  }

  submitLogin(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.isError = true;
      this.message = this.loginForm.controls.username.invalid ? '请输入邮箱地址或学号' : '请输入密码';
      return;
    }
    this.loading = true;
    this.message = '';
    const { username, password, rememberMe } = this.loginForm.getRawValue();
    this.auth.login({ username, password }).subscribe({
      next: (response) => {
        this.loading = false;
        this.isError = false;
        this.message = '登录成功';
        if (rememberMe) {
          localStorage.setItem(this.rememberedAccountKey, username);
        } else {
          localStorage.removeItem(this.rememberedAccountKey);
        }
        void this.router.navigateByUrl(this.entryForRole(response.data.user.role));
      },
      error: (err: { status?: number; error?: { message?: string } }) => {
        this.loading = false;
        this.isError = true;
        this.message = this.loginErrorMessage(err);
      },
    });
  }

  useDemo(account: DemoAccount): void {
    this.authMode = 'login';
    this.loginForm.patchValue({ username: account.username, password: account.password });
    this.message = `${account.title}账号已填入：${account.username} / ${account.password}`;
    this.isError = false;
  }

  switchMode(mode: AuthMode): void {
    this.authMode = mode;
    this.message = '';
    this.isError = false;
    this.registerSubmitted = false;
    if (mode === 'register') {
      this.setRegisterType(this.registerType);
    }
  }

  setRegisterType(type: RegisterType): void {
    this.registerType = type;
    this.registerSubmitted = false;
    this.message = '';
    this.isError = false;
    const controls = this.registerForm.controls;
    const requiredStudent = ['studentName', 'studentId', 'studentEmail', 'studentPassword', 'studentConfirm'] as const;
    const requiredCompany = ['companyName', 'contactName', 'companyEmail', 'phone', 'companyPassword', 'companyConfirm'] as const;

    for (const control of Object.values(controls)) {
      control.clearValidators();
      control.updateValueAndValidity({ emitEvent: false });
    }

    if (type === 'student') {
      requiredStudent.forEach((name) => controls[name].setValidators([Validators.required]));
      controls.studentEmail.setValidators([Validators.required, Validators.email]);
      controls.studentPassword.setValidators([Validators.required, Validators.minLength(6)]);
      controls.studentConfirm.setValidators([Validators.required]);
    } else {
      requiredCompany.forEach((name) => controls[name].setValidators([Validators.required]));
      controls.companyEmail.setValidators([Validators.required, Validators.email]);
      controls.companyPassword.setValidators([Validators.required, Validators.minLength(6)]);
      controls.companyConfirm.setValidators([Validators.required]);
    }
    controls.agreement.setValidators([Validators.requiredTrue]);
    for (const control of Object.values(controls)) {
      control.updateValueAndValidity({ emitEvent: false });
    }
  }

  submitRegister(): void {
    this.registerSubmitted = true;
    this.message = '';
    this.isError = false;
    if (this.registerType !== 'student' && this.registerType !== 'company') {
      this.isError = true;
      this.message = '管理员账号由平台分配，请联系系统管理员。';
      return;
    }
    if (this.registerForm.invalid || this.passwordMismatch()) {
      this.registerForm.markAllAsTouched();
      this.isError = true;
      this.message = this.registerForm.controls.agreement.invalid ? '请先勾选协议后再注册' : '请先完善注册信息';
      return;
    }

    this.registerSubmitting = true;
    const payload = this.registerPayload();
    const request = new XMLHttpRequest();
    request.open('POST', `${API_BASE_URL}/auth/register`);
    request.setRequestHeader('Content-Type', 'application/json');
    request.onload = () => {
      this.zone.run(() => {
        const result = this.parseRegisterResponse(request.responseText);
        if (request.status < 200 || request.status >= 300) {
          this.registerSubmitting = false;
          this.isError = true;
          this.message = result?.message || result?.error || '注册失败，请检查表单';
          this.cdr.markForCheck();
          return;
        }
        this.auth.logout();
        this.recentRegisteredAccount = payload.username;
        this.loginForm.patchValue({ username: payload.username, password: '' });
        this.authMode = 'register-success';
        this.registerSubmitting = false;
        this.isError = false;
        this.message = '';
        this.cdr.markForCheck();
      });
    };
    request.onerror = () => {
      this.zone.run(() => {
        this.registerSubmitting = false;
        this.isError = true;
        this.message = '无法连接后端服务，请先启动 Flask：python run.py';
        this.cdr.markForCheck();
      });
    };
    request.ontimeout = () => {
      this.zone.run(() => {
        this.registerSubmitting = false;
        this.isError = true;
        this.message = '注册请求超时，请稍后重试';
        this.cdr.markForCheck();
      });
    };
    request.timeout = 10000;
    request.send(JSON.stringify(payload));
  }

  goLoginAfterRegister(): void {
    this.authMode = 'login';
    this.loginForm.patchValue({ username: this.recentRegisteredAccount, password: '' });
    this.isError = false;
    this.message = '注册成功，请登录查看初始效果。';
    setTimeout(() => this.loginPasswordInput?.nativeElement.focus(), 80);
  }

  continueRegister(): void {
    this.registerForm.reset({
      studentName: '',
      studentId: '',
      studentEmail: '',
      studentPassword: '',
      studentConfirm: '',
      collegeMajor: '',
      grade: '',
      companyName: '',
      contactName: '',
      companyEmail: '',
      phone: '',
      companyPassword: '',
      companyConfirm: '',
      companyType: '',
      agreement: false,
    });
    this.switchMode('register');
    this.setRegisterType(this.registerType);
  }

  openForgotDialog(): void {
    this.showForgotDialog = true;
  }

  closeForgotDialog(): void {
    this.showForgotDialog = false;
  }

  showLoginError(controlName: 'username' | 'password'): boolean {
    const control = this.loginForm.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }

  showRegisterError(controlName: RegisterControlName): boolean {
    const control = this.registerForm.controls[controlName];
    return control.invalid && (control.touched || control.dirty || this.registerSubmitted);
  }

  showStudentConfirmError(): boolean {
    const control = this.registerForm.controls.studentConfirm;
    return (control.touched || control.dirty || this.registerSubmitted) && Boolean(control.value) && this.registerForm.controls.studentPassword.value !== control.value;
  }

  showCompanyConfirmError(): boolean {
    const control = this.registerForm.controls.companyConfirm;
    return (control.touched || control.dirty || this.registerSubmitted) && Boolean(control.value) && this.registerForm.controls.companyPassword.value !== control.value;
  }

  showAgreementError(): boolean {
    return this.registerForm.controls.agreement.invalid && (this.registerForm.controls.agreement.touched || this.registerSubmitted);
  }

  passwordStrengthLevel(): string {
    const password = this.currentRegisterPassword();
    if (!password) {
      return 'empty';
    }
    let score = password.length >= 6 ? 1 : 0;
    if (/[A-Z]/.test(password) || /\d/.test(password)) {
      score += 1;
    }
    if (/[^A-Za-z0-9]/.test(password) && password.length >= 8) {
      score += 1;
    }
    return score >= 3 ? 'strong' : score === 2 ? 'medium' : 'weak';
  }

  passwordStrengthText(): string {
    const level = this.passwordStrengthLevel();
    if (level === 'strong') {
      return '密码强度：强';
    }
    if (level === 'medium') {
      return '密码强度：中';
    }
    if (level === 'weak') {
      return '密码强度：弱，建议加入数字或符号';
    }
    return '密码强度提示';
  }

  private passwordMismatch(): boolean {
    if (this.registerType === 'student') {
      return this.registerForm.controls.studentPassword.value !== this.registerForm.controls.studentConfirm.value;
    }
    return this.registerForm.controls.companyPassword.value !== this.registerForm.controls.companyConfirm.value;
  }

  private currentRegisterPassword(): string {
    return this.registerType === 'student' ? this.registerForm.controls.studentPassword.value : this.registerForm.controls.companyPassword.value;
  }

  private registerPayload(): {
    username: string;
    email: string;
    password: string;
    role: RegisterType;
    real_name?: string;
    student_id?: string;
    major?: string;
    grade?: string;
    company_name?: string;
    company_description?: string;
  } {
    const value = this.registerForm.getRawValue();
    if (this.registerType === 'student') {
      return {
        username: value.studentId.trim(),
        email: value.studentEmail.trim(),
        password: value.studentPassword,
        role: 'student',
        real_name: value.studentName.trim(),
        student_id: value.studentId.trim(),
        major: value.collegeMajor.trim(),
        grade: value.grade.trim(),
      };
    }
    return {
      username: value.companyEmail.trim(),
      email: value.companyEmail.trim(),
      password: value.companyPassword,
      role: 'company',
      real_name: value.contactName.trim(),
      company_name: value.companyName.trim(),
      company_description: [value.companyType.trim(), value.phone.trim()].filter(Boolean).join(' · '),
    };
  }

  private parseRegisterResponse(raw: string): { message?: string; error?: string | null } | null {
    try {
      return JSON.parse(raw) as { message?: string; error?: string | null };
    } catch {
      return null;
    }
  }

  private loginErrorMessage(err: { status?: number; error?: { message?: string } }): string {
    if (err.status === 0) {
      return '无法连接后端服务，请先启动 Flask：python run.py';
    }
    return err.error?.message || '登录失败，请检查账号密码';
  }

  private registerErrorMessage(err: { status?: number; error?: { message?: string } }): string {
    if (err.status === 0) {
      return '无法连接后端服务，请先启动 Flask：python run.py';
    }
    return err.error?.message || '注册失败，请检查表单';
  }

  private entryForRole(role: string): string {
    if (role === 'admin') {
      return '/admin';
    }
    if (role === 'company') {
      return '/company';
    }
    return '/student';
  }
}
