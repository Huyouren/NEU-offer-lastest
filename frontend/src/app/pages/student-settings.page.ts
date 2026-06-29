import { Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { StudentInteractionService, StudentSettings } from '../services/student-interaction.service';

@Component({
  selector: 'app-student-settings-page',
  imports: [FormsModule, RouterLink, RouterLinkActive],
  template: `
    <section class="personal-console" [class.embedded]="embedded">
      @if (!embedded) {
      <aside class="personal-sidebar">
        <div class="personal-profile">
          <span class="personal-avatar">张</span>
          <div>
            <strong>{{ settings.realName }}</strong>
            <small>学生个人中心</small>
          </div>
        </div>
        <nav class="personal-menu" aria-label="个人中心导航">
          <a routerLink="/my-work" routerLinkActive="active"><i>投</i>我的投递</a>
          <a routerLink="/my-favorites" routerLinkActive="active"><i>藏</i>我的收藏</a>
          <a routerLink="/my-resume" routerLinkActive="active"><i>历</i>我的简历</a>
          <a routerLink="/settings" routerLinkActive="active"><i>设</i>设置中心</a>
        </nav>
      </aside>
      }

      <main class="personal-main">
        <section class="personal-hero">
          <div>
            <span class="badge">ACCOUNT SETTINGS</span>
            <h1>把求职偏好调成你的节奏</h1>
            <p>维护基础信息、目标岗位、通知方式与隐私设置。保存后会写入本地状态，刷新仍保留。</p>
            <div class="personal-hero-actions">
              <button class="primary" type="button" (click)="save()">保存设置</button>
              <button type="button" (click)="exportSettings()">导出设置</button>
            </div>
          </div>
          <div class="personal-kpis">
            <span><strong>{{ enabledCount() }}</strong>提醒开启</span>
            <span><strong>{{ settings.publicProfile ? '开' : '关' }}</strong>公开画像</span>
            <span><strong>4</strong>设置分组</span>
          </div>
        </section>

        @if (message) {
          <div class="personal-toast">{{ message }}</div>
        }

        <section class="personal-grid two">
          <form class="personal-card pad personal-form" (ngSubmit)="save()">
            <div class="personal-card-head" style="padding:0 0 14px;border-bottom:0;min-height:auto">
              <div>
                <h2>基础资料</h2>
                <small>用于简历、投递和通知展示</small>
              </div>
            </div>

            <div class="personal-form-grid">
              <label class="personal-field">
                <span>姓名</span>
                <input [(ngModel)]="settings.realName" name="realName" />
              </label>
              <label class="personal-field">
                <span>邮箱</span>
                <input [(ngModel)]="settings.email" name="email" />
              </label>
              <label class="personal-field">
                <span>手机</span>
                <input [(ngModel)]="settings.phone" name="phone" />
              </label>
              <label class="personal-field">
                <span>目标城市</span>
                <input [(ngModel)]="settings.targetCity" name="targetCity" />
              </label>
            </div>

            <label class="personal-field">
              <span>目标岗位</span>
              <input [(ngModel)]="settings.targetRole" name="targetRole" />
            </label>

            <div class="personal-actions">
              <button class="primary" type="submit">保存资料</button>
              <button type="button" (click)="reset()">恢复默认</button>
            </div>
          </form>

          <section class="personal-card pad">
            <div class="personal-card-head" style="padding:0 0 14px;border-bottom:0;min-height:auto">
              <div>
                <h2>通知与隐私</h2>
                <small>切换后需要点击保存设置</small>
              </div>
            </div>

            <label class="personal-toggle">
              <span>
                <strong>岗位推荐提醒</strong>
                <small>有高匹配岗位时提醒你查看</small>
              </span>
              <input type="checkbox" [(ngModel)]="settings.jobAlert" name="jobAlert" />
            </label>
            <label class="personal-toggle">
              <span>
                <strong>面试日程提醒</strong>
                <small>面试前一天和当天提醒准备</small>
              </span>
              <input type="checkbox" [(ngModel)]="settings.interviewAlert" name="interviewAlert" />
            </label>
            <label class="personal-toggle">
              <span>
                <strong>每周成长报告</strong>
                <small>汇总投递、学习和简历变化</small>
              </span>
              <input type="checkbox" [(ngModel)]="settings.weeklyReport" name="weeklyReport" />
            </label>
            <label class="personal-toggle">
              <span>
                <strong>公开求职画像</strong>
                <small>允许校友或企业看到你的简要画像</small>
              </span>
              <input type="checkbox" [(ngModel)]="settings.publicProfile" name="publicProfile" />
            </label>
          </section>
        </section>
      </main>
    </section>
  `,
})
export class StudentSettingsPage {
  @Input() embedded = false;
  settings: StudentSettings;
  message = '';

  constructor(private readonly interactions: StudentInteractionService) {
    this.settings = { ...this.interactions.settings() };
  }

  enabledCount(): number {
    return [this.settings.jobAlert, this.settings.interviewAlert, this.settings.weeklyReport].filter(Boolean).length;
  }

  save(): void {
    this.interactions.saveSettings(this.settings);
    this.message = '设置已保存，刷新页面后仍会保留';
  }

  exportSettings(): void {
    this.save();
    const fileName = this.interactions.downloadTextFile('NeuOffer个人设置', this.interactions.buildSettingsExport(this.settings));
    this.message = `已生成并下载 ${fileName}`;
  }

  reset(): void {
    localStorage.removeItem('neuoffer_student_settings');
    this.settings = { ...this.interactions.settings() };
    this.message = '已恢复默认设置';
  }
}
