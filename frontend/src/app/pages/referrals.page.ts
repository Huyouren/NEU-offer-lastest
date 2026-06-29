import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

interface ReferralMentor {
  name: string;
  company: string;
  role: string;
  direction: string;
  response: string;
  quota: number;
  tags: string[];
}

interface ReferralStep {
  title: string;
  detail: string;
}

@Component({
  selector: 'app-referrals-page',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="referral-hero">
      <div>
        <span class="badge">ALUMNI REFERRAL NETWORK</span>
        <h1 class="page-title">校友直推</h1>
        <p class="page-subtitle">把校友资源从“去向展示”升级为可申请、可跟踪、可沉淀的内推服务网络。</p>
      </div>
      <div class="referral-stats">
        <span><strong>{{ mentors.length }}</strong> 位校友</span>
        <span><strong>{{ totalQuota() }}</strong> 个名额</span>
        <span><strong>24h</strong> 响应提醒</span>
      </div>
    </section>

    <section class="referral-layout">
      <main class="mentor-board">
        <section class="filter-bar">
          <label>
            <span>目标方向</span>
            <select class="control" [(ngModel)]="direction">
              <option value="all">全部方向</option>
              <option value="后端开发">后端开发</option>
              <option value="产品运营">产品运营</option>
              <option value="数据分析">数据分析</option>
              <option value="硬件研发">硬件研发</option>
            </select>
          </label>
          <label>
            <span>关键词</span>
            <input class="control" [(ngModel)]="keyword" placeholder="搜索公司、岗位或校友" />
          </label>
        </section>

        <section class="mentor-grid">
          @for (mentor of filteredMentors(); track mentor.name) {
            <article class="mentor-card" [class.selected]="selectedMentor === mentor.name">
              <div class="mentor-top">
                <span class="mentor-avatar">{{ mentor.name.slice(0, 1) }}</span>
                <div>
                  <h2>{{ mentor.name }}</h2>
                  <p>{{ mentor.company }} · {{ mentor.role }}</p>
                </div>
              </div>
              <div class="mentor-meta">
                <span>{{ mentor.direction }}</span>
                <span>{{ mentor.response }}</span>
                <span>{{ mentor.quota }} 个名额</span>
              </div>
              <div class="tag-row">
                @for (tag of mentor.tags; track tag) {
                  <small># {{ tag }}</small>
                }
              </div>
              <button class="btn btn-primary" type="button" (click)="selectMentor(mentor.name)">申请直推</button>
            </article>
          }
        </section>
      </main>

      <aside class="apply-panel">
        <div class="panel-title">
          <div>
            <h2>直推申请</h2>
            <p>提交后进入校友审核队列，平台可继续补充材料提醒和进度追踪。</p>
          </div>
        </div>

        <form class="apply-form" (ngSubmit)="submitReferral()">
          <label class="field">
            <span>选择校友</span>
            <select class="control" [(ngModel)]="selectedMentor" name="selectedMentor">
              @for (mentor of mentors; track mentor.name) {
                <option [value]="mentor.name">{{ mentor.name }} · {{ mentor.company }}</option>
              }
            </select>
          </label>
          <label class="field">
            <span>目标岗位</span>
            <input class="control" [(ngModel)]="targetRole" name="targetRole" placeholder="例如：后端开发实习生" />
          </label>
          <label class="field">
            <span>申请说明</span>
            <textarea class="control" [(ngModel)]="applyNote" name="applyNote" placeholder="说明你的背景、项目亮点和希望校友帮助的地方"></textarea>
          </label>
          <button class="btn btn-primary" type="submit">提交直推申请</button>
          @if (message) {
            <div class="status success">{{ message }}</div>
          }
        </form>

        <section class="process-card">
          <h2>推荐流程</h2>
          @for (step of steps; track step.title; let index = $index) {
            <div class="process-step">
              <span>{{ index + 1 }}</span>
              <div>
                <strong>{{ step.title }}</strong>
                <p>{{ step.detail }}</p>
              </div>
            </div>
          }
        </section>

        <a class="btn btn-ghost" routerLink="/alumni">查看学长去向</a>
      </aside>
    </section>
  `,
  styles: `
    .referral-hero { display: flex; justify-content: space-between; gap: 18px; align-items: end; margin-bottom: 18px; padding: 24px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); box-shadow: var(--shadow-soft); }
    .referral-stats { display: flex; flex-wrap: wrap; gap: 10px; }
    .referral-stats span { display: grid; min-width: 104px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-soft); color: var(--muted); font-size: 12px; }
    .referral-stats strong { color: var(--text-strong); font-size: 20px; }
    .referral-layout { display: grid; grid-template-columns: minmax(0, 1fr) 342px; gap: 16px; align-items: start; }
    .mentor-board { display: grid; gap: 14px; min-width: 0; }
    .filter-bar, .apply-panel { border: 1px solid var(--line); border-radius: 8px; background: #fff; box-shadow: var(--shadow-soft); }
    .filter-bar { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 12px; padding: 16px; }
    .filter-bar label { display: grid; gap: 7px; color: var(--muted); font-size: 12px; font-weight: 850; }
    .mentor-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    .mentor-card { display: grid; gap: 14px; padding: 16px; border: 1px solid var(--line); border-radius: 8px; background: #fff; box-shadow: var(--shadow-soft); transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease; }
    .mentor-card:hover, .mentor-card.selected { transform: translateY(-2px); border-color: rgba(31, 94, 255, .28); box-shadow: var(--shadow); }
    .mentor-top { display: flex; gap: 12px; align-items: center; }
    .mentor-avatar { display: grid; width: 48px; height: 48px; place-items: center; border-radius: 8px; background: linear-gradient(135deg, #111827, var(--primary)); color: #fff; font-weight: 900; }
    .mentor-top h2 { margin: 0; font-size: 18px; }
    .mentor-top p { margin: 4px 0 0; color: var(--muted); }
    .mentor-meta { display: flex; flex-wrap: wrap; gap: 8px; }
    .mentor-meta span { padding: 5px 8px; border-radius: 999px; background: var(--surface-soft); color: var(--muted); font-size: 12px; font-weight: 850; }
    .tag-row { display: flex; flex-wrap: wrap; gap: 6px; }
    .tag-row small { color: var(--primary); font-weight: 850; }
    .apply-panel { position: sticky; top: 88px; display: grid; gap: 14px; padding: 18px; }
    .panel-title h2, .process-card h2 { margin: 0; }
    .panel-title p { margin: 5px 0 0; color: var(--muted); line-height: 1.7; }
    .apply-form { display: grid; gap: 10px; }
    .apply-form textarea.control { min-height: 96px; }
    .process-card { display: grid; gap: 12px; padding-top: 12px; border-top: 1px solid var(--line-soft); }
    .process-step { display: grid; grid-template-columns: 32px minmax(0, 1fr); gap: 10px; }
    .process-step > span { display: grid; width: 32px; height: 32px; place-items: center; border-radius: 8px; background: var(--primary-soft); color: var(--primary); font-weight: 900; }
    .process-step p { margin: 4px 0 0; color: var(--muted); line-height: 1.6; }
    @media (max-width: 980px) { .referral-layout { grid-template-columns: 1fr; } .apply-panel { position: static; } }
    @media (max-width: 760px) { .referral-hero { align-items: flex-start; flex-direction: column; } .filter-bar, .mentor-grid { grid-template-columns: 1fr; } }
  `,
})
export class ReferralsPage {
  direction = 'all';
  keyword = '';
  selectedMentor = '赵学长';
  targetRole = '';
  applyNote = '';
  message = '';

  readonly mentors: ReferralMentor[] = [
    { name: '赵学长', company: '字节跳动', role: '后端工程师', direction: '后端开发', response: '平均 12h 响应', quota: 3, tags: ['Java', '分布式', '暑期实习'] },
    { name: '孙学姐', company: '腾讯', role: '产品经理', direction: '产品运营', response: '平均 18h 响应', quota: 2, tags: ['产品作品集', '用户研究', '校招'] },
    { name: '周学长', company: '华为', role: '硬件研发工程师', direction: '硬件研发', response: '平均 24h 响应', quota: 4, tags: ['嵌入式', '硬件测试', '制造业'] },
    { name: '林学姐', company: '美团', role: '数据分析师', direction: '数据分析', response: '平均 10h 响应', quota: 2, tags: ['SQL', '指标体系', '业务分析'] },
  ];

  readonly steps: ReferralStep[] = [
    { title: '提交申请', detail: '填写目标岗位、简历亮点和需要校友帮助的内容。' },
    { title: '校友审核', detail: '校友判断岗位匹配度，必要时要求补充材料。' },
    { title: '发起内推', detail: '通过后进入企业内推系统，并同步推荐状态。' },
  ];

  filteredMentors(): ReferralMentor[] {
    const keyword = this.keyword.trim().toLowerCase();
    return this.mentors.filter((mentor) => {
      const matchesDirection = this.direction === 'all' || mentor.direction === this.direction;
      const text = `${mentor.name} ${mentor.company} ${mentor.role} ${mentor.tags.join(' ')}`.toLowerCase();
      return matchesDirection && (!keyword || text.includes(keyword));
    });
  }

  totalQuota(): number {
    return this.mentors.reduce((sum, mentor) => sum + mentor.quota, 0);
  }

  selectMentor(name: string): void {
    this.selectedMentor = name;
  }

  submitReferral(): void {
    const role = this.targetRole.trim() || '目标岗位';
    this.message = `已提交给 ${this.selectedMentor}，申请方向：${role}。`;
  }
}
