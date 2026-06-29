import { Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { StudentApplicationItem, StudentInteractionService } from '../services/student-interaction.service';

@Component({
  selector: 'app-my-work-page',
  imports: [FormsModule, RouterLink, RouterLinkActive],
  template: `
    <section class="personal-console" [class.embedded]="embedded">
      @if (!embedded) {
      <aside class="personal-sidebar">
        <div class="personal-profile">
          <span class="personal-avatar">张</span>
          <div>
            <strong>张三</strong>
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
            <span class="badge">APPLICATION TRACKER</span>
            <h1>我的投递进度，一屏掌握</h1>
            <p>把已投递、筛选中、面试中和 Offer 阶段串起来，下一步要做什么也直接显示出来。</p>
            <div class="personal-hero-actions">
              <a class="primary" routerLink="/student/jobs">继续投递</a>
              <button type="button" (click)="downloadReport()">下载投递报告</button>
            </div>
          </div>
          <div class="personal-kpis">
            <span><strong>{{ applications.length }}</strong>全部记录</span>
            <span><strong>{{ interviewCount() }}</strong>面试中</span>
            <span><strong>{{ offerCount() }}</strong>Offer</span>
          </div>
        </section>

        @if (message) {
          <div class="personal-toast">{{ message }}</div>
        }

        <section class="personal-card">
          <div class="personal-card-head">
            <div>
              <h2>投递清单</h2>
              <small>点击状态按钮会实时更新本地记录</small>
            </div>
            <div class="personal-toolbar">
              @for (tab of filters; track tab) {
                <button type="button" [class.primary]="filter === tab" (click)="filter = tab">{{ tab }}</button>
              }
            </div>
          </div>

          <div class="personal-list">
            @for (application of filteredApplications(); track application.id) {
              <article class="personal-row">
                <div>
                  <h3>{{ application.company }} · {{ application.title }}</h3>
                  <p>{{ application.city }} · {{ application.salary }} · 更新于 {{ application.updatedAt }}</p>
                  <div class="personal-tags">
                    <span class="personal-pill" [class.green]="application.status === 'Offer'" [class.orange]="application.status === '已撤回'">{{ application.status }}</span>
                    @for (tag of application.tags; track tag) {
                      <em>{{ tag }}</em>
                    }
                  </div>
                </div>
                <div class="personal-progress">
                  <strong>{{ application.progress }}%</strong>
                  <i><b [style.width.%]="application.progress"></b></i>
                  <small>{{ application.nextAction }}</small>
                  <div class="personal-actions">
                    <button type="button" class="primary" (click)="advance(application)">推进</button>
                    <button type="button" (click)="prepare(application)">准备</button>
                    <button type="button" (click)="withdraw(application)">撤回</button>
                  </div>
                </div>
              </article>
            } @empty {
              <article class="personal-row">
                <div>
                  <h3>当前筛选下暂无记录</h3>
                  <p>可以切换筛选条件，或者返回岗位推荐继续投递。</p>
                </div>
                <a class="primary" routerLink="/student/jobs">去找岗位</a>
              </article>
            }
          </div>
        </section>
      </main>
    </section>
  `,
})
export class MyWorkPage {
  @Input() embedded = false;
  readonly filters = ['全部', '已投递', '简历筛选', '面试中', 'Offer', '已撤回'];
  filter = '全部';
  message = '';
  applications: StudentApplicationItem[] = [];

  constructor(private readonly interactions: StudentInteractionService) {
    this.applications = this.interactions.applications();
  }

  filteredApplications(): StudentApplicationItem[] {
    if (this.filter === '全部') {
      return this.applications;
    }
    return this.applications.filter((item) => item.status === this.filter);
  }

  interviewCount(): number {
    return this.applications.filter((item) => item.status === '面试中').length;
  }

  offerCount(): number {
    return this.applications.filter((item) => item.status === 'Offer').length;
  }

  advance(application: StudentApplicationItem): void {
    const flow: StudentApplicationItem['status'][] = ['已投递', '简历筛选', '面试中', 'Offer'];
    const index = flow.indexOf(application.status);
    const nextStatus = flow[Math.min(index + 1, flow.length - 1)] || '简历筛选';
    const progressMap = { 已投递: 28, 简历筛选: 52, 面试中: 76, Offer: 100, 已撤回: 0 };
    application.status = nextStatus;
    application.progress = progressMap[nextStatus];
    application.updatedAt = '刚刚';
    application.nextAction = nextStatus === 'Offer' ? '对比 Offer 条件并确认意向' : nextStatus === '面试中' ? '准备面试题与项目复盘' : '补充简历亮点并关注消息';
    this.persist(`已将「${application.company} · ${application.title}」推进到 ${nextStatus}`);
  }

  prepare(application: StudentApplicationItem): void {
    application.nextAction = '已生成面试准备清单：项目复盘、岗位 JD、常见问题';
    application.updatedAt = '刚刚';
    this.persist(`已为「${application.title}」生成准备清单`);
  }

  withdraw(application: StudentApplicationItem): void {
    application.status = '已撤回';
    application.progress = 0;
    application.nextAction = '已撤回，可在收藏中重新选择更匹配岗位';
    application.updatedAt = '刚刚';
    this.persist(`已撤回「${application.company} · ${application.title}」投递`);
  }

  downloadReport(): void {
    const fileName = this.interactions.downloadTextFile('我的投递进度报告', this.interactions.buildApplicationReport(this.applications));
    this.message = `已生成并下载 ${fileName}`;
  }

  private persist(message: string): void {
    this.applications = [...this.applications];
    this.interactions.saveApplications(this.applications);
    this.message = message;
  }
}
