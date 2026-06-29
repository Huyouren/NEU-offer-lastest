import { ChangeDetectorRef, Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { AiService } from '../services/ai.service';
import { ResumeSection, StudentInteractionService } from '../services/student-interaction.service';

@Component({
  selector: 'app-my-resume-page',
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
            <span class="badge">RESUME BUILDER</span>
            <h1>让简历从“写完”变成“能打”</h1>
            <p>按个人优势、教育经历、项目经历和技能证书拆分维护，系统会给出完整度与优化动作。</p>
            <div class="personal-hero-actions">
              <button class="primary" type="button" (click)="optimize()" [disabled]="aiWorking">{{ aiWorking ? 'AI 生成中...' : 'AI 优化简历' }}</button>
              <button type="button" (click)="generateNewResume()">生成新简历</button>
              <button type="button" (click)="downloadResume()">下载简历</button>
            </div>
          </div>
          <div class="personal-kpis">
            <span><strong>{{ averageScore() }}%</strong>完整度</span>
            <span><strong>{{ strongSections() }}</strong>优秀模块</span>
            <span><strong>{{ sections.length }}</strong>简历模块</span>
          </div>
        </section>

        @if (message) {
          <div class="personal-toast">{{ message }}</div>
        }

        <section class="personal-card pad resume-preview-card">
          <div class="personal-card-head" style="padding:0 0 14px;border-bottom:0;min-height:auto">
            <div>
              <h2>新生成简历</h2>
              <small>这里展示系统生成后的完整简历，编辑左侧模块后可重新生成</small>
            </div>
            <div class="preview-actions">
              <button class="primary" type="button" (click)="generateNewResume()">重新生成</button>
              <button type="button" (click)="downloadResume()">下载</button>
            </div>
          </div>
          <article class="resume-paper">
            <pre>{{ generatedResume }}</pre>
          </article>
        </section>

        <section class="personal-grid two">
          <div class="personal-card">
            <div class="personal-card-head">
              <div>
                <h2>简历模块</h2>
                <small>点击模块后可在右侧编辑</small>
              </div>
              <button type="button" (click)="save()">保存</button>
            </div>
            <div class="personal-list">
              @for (section of sections; track section.key) {
                <button class="personal-row" type="button" (click)="selectedKey = section.key">
                  <div>
                    <h3>{{ section.title }}</h3>
                    <p>{{ section.status }}</p>
                  </div>
                  <div class="personal-progress">
                    <strong>{{ section.score }}%</strong>
                    <i><b [style.width.%]="section.score"></b></i>
                  </div>
                </button>
              }
            </div>
          </div>

          <form class="personal-card pad personal-form" (ngSubmit)="save()">
            <div class="personal-card-head" style="padding:0 0 14px;border-bottom:0;min-height:auto">
              <div>
                <h2>{{ selectedSection().title }}</h2>
                <small>把经历写成有结果、有指标、有角色的表达</small>
              </div>
            </div>

            <label class="personal-field">
              <span>模块状态</span>
              <select [ngModel]="selectedSection().status" (ngModelChange)="updateSelected('status', $event)" name="status">
                <option>优秀</option>
                <option>较完整</option>
                <option>待强化</option>
                <option>可补充</option>
              </select>
            </label>

            <label class="personal-field">
              <span>模块内容</span>
              <textarea [ngModel]="selectedSection().content" (ngModelChange)="updateSelected('content', $event)" name="content"></textarea>
            </label>

            <label class="personal-field">
              <span>完成度：{{ selectedSection().score }}%</span>
              <input type="range" min="0" max="100" [ngModel]="selectedSection().score" (ngModelChange)="updateSelected('score', $event)" name="score" />
            </label>

            <div class="personal-actions">
              <button class="primary" type="submit">保存修改</button>
              <button type="button" (click)="polishSelected()">优化本模块</button>
            </div>
          </form>
        </section>
      </main>
    </section>
  `,
})
export class MyResumePage {
  @Input() embedded = false;
  sections: ResumeSection[] = [];
  settings = this.interactionsDefaults();
  selectedKey = 'profile';
  message = '';
  generatedResume = '';
  aiWorking = false;

  constructor(
    private readonly interactions: StudentInteractionService,
    private readonly ai: AiService,
    private readonly cdr: ChangeDetectorRef,
  ) {
    this.sections = this.interactions.resumeSections();
    this.settings = this.interactions.settings();
    this.selectedKey = this.sections[0]?.key || 'profile';
    this.generateNewResume('已根据当前模块生成一份新简历');
  }

  selectedSection(): ResumeSection {
    return this.sections.find((section) => section.key === this.selectedKey) || this.sections[0];
  }

  updateSelected(field: 'status' | 'content' | 'score', value: string): void {
    const section = this.selectedSection();
    if (field === 'score') {
      section.score = Number(value);
      return;
    }
    section[field] = value;
  }

  averageScore(): number {
    return Math.round(this.sections.reduce((sum, section) => sum + Number(section.score), 0) / this.sections.length);
  }

  strongSections(): number {
    return this.sections.filter((section) => section.score >= 85).length;
  }

  polishSelected(): void {
    const section = this.selectedSection();
    section.score = Math.min(100, Number(section.score) + 8);
    section.status = section.score >= 88 ? '优秀' : '较完整';
    if (!section.content.includes('量化')) {
      section.content += ' 建议补充量化结果、个人职责和业务影响，让招聘方快速判断贡献。';
    }
    this.generateNewResume(`已更新「${section.title}」模块，并生成新简历`);
  }

  optimize(): void {
    this.save('正在调用大模型生成优化版简历...');
    this.aiWorking = true;
    this.ai.generateResume({
      scene: 'resume',
      prompt: '请基于以下简历模块，生成一份适合校招投递的中文简历。要求结构清晰、突出量化结果、语气专业，不要输出与简历无关的解释。',
      context: this.interactions.buildResumeText(this.sections, this.settings),
    }).subscribe({
      next: (response) => {
        this.generatedResume = response.data.answer;
        this.message = 'AI 已生成优化版新简历';
        this.aiWorking = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        const detail = err?.error?.message || '请先在管理员端配置可用的大模型 API Key';
        this.message = `AI 简历生成失败：${detail}`;
        this.aiWorking = false;
        this.cdr.detectChanges();
      },
    });
  }

  save(message = '简历已保存'): void {
    this.sections = [...this.sections];
    this.interactions.saveResumeSections(this.sections);
    this.message = message;
  }

  generateNewResume(message = '已生成一份新的完整简历'): void {
    this.save(message);
    this.generatedResume = this.interactions.buildResumeText(this.sections, this.settings);
  }

  downloadResume(): void {
    this.save();
    const fileName = this.interactions.downloadTextFile('张三-NeuOffer简历', this.generatedResume || this.interactions.buildResumeText(this.sections, this.settings));
    this.message = `已生成并下载 ${fileName}`;
  }

  private interactionsDefaults() {
    return {
      realName: '张三',
      email: 'student1@neu.edu.cn',
      phone: '13800000000',
      targetRole: '算法工程师 / 后端开发',
      targetCity: '北京、上海、深圳',
      jobAlert: true,
      interviewAlert: true,
      weeklyReport: true,
      publicProfile: false,
    };
  }
}
