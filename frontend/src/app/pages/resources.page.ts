import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { StudentInteractionService } from '../services/student-interaction.service';

interface ResourceCard {
  category: '求职攻略' | '行业洞察' | '模板工具' | '课程中心';
  title: string;
  detail: string;
  meta: string;
  action: string;
}

@Component({
  selector: 'app-resources-page',
  imports: [FormsModule],
  template: `
    <section class="personal-main">
      <section class="personal-hero">
        <div>
          <span class="badge">CAREER RESOURCE HUB</span>
          <h1>资源库</h1>
          <p>资料、行业洞察、模板工具和课程中心都可以直接操作。点击分类会跳到对应内容，点击下载会生成文件。</p>
          <div class="personal-hero-actions">
            @for (category of categories; track category) {
              <button type="button" [class.primary]="activeCategory === category" (click)="selectCategory(category)">{{ category }}</button>
            }
          </div>
        </div>
        <div class="personal-kpis">
          <span><strong>{{ resources.length }}</strong>资源</span>
          <span><strong>{{ downloaded }}</strong>已下载</span>
          <span><strong>{{ courses.length }}</strong>课程</span>
        </div>
      </section>

      @if (message) {
        <div class="personal-toast">{{ message }}</div>
      }

      <section class="personal-card" id="resource-main-list">
        <div class="personal-card-head">
          <div>
            <h2>{{ activeCategory }}专区</h2>
            <small>内容会随着分类切换同步变化</small>
          </div>
          <button type="button" class="primary" (click)="downloadCategory()">下载本分类清单</button>
        </div>

        <div class="personal-list">
          @for (item of filteredResources(); track item.title) {
            <article class="personal-row" [id]="item.category === '行业洞察' ? 'industry-insight-section' : null">
              <div>
                <h3>{{ item.title }}</h3>
                <p>{{ item.detail }}</p>
                <div class="personal-tags">
                  <span class="personal-pill" [class.green]="item.category === '课程中心'" [class.orange]="item.category === '行业洞察'">{{ item.category }}</span>
                  <em>{{ item.meta }}</em>
                </div>
              </div>
              <div class="personal-actions">
                <button type="button" class="primary" (click)="handleResource(item)">{{ item.action }}</button>
                <button type="button" (click)="saveResource(item)">收藏</button>
              </div>
            </article>
          }
        </div>
      </section>

      <section class="personal-card" id="course-center-section">
        <div class="personal-card-head">
          <div>
            <h2>课程中心</h2>
            <small>点击学习会记录你的课程动作</small>
          </div>
        </div>
        <div class="personal-grid">
          @for (course of courses; track course.title) {
            <article class="personal-card pad">
              <h3>{{ course.title }}</h3>
              <p>{{ course.detail }}</p>
              <div class="personal-tags">
                <em>{{ course.meta }}</em>
              </div>
              <div class="personal-actions">
                <button type="button" class="primary" (click)="startCourse(course.title)">去学习</button>
                <button type="button" (click)="downloadCourse(course.title)">下载讲义</button>
              </div>
            </article>
          }
        </div>
      </section>
    </section>
  `,
})
export class ResourcesPage {
  readonly categories: ResourceCard['category'][] = ['求职攻略', '行业洞察', '模板工具', '课程中心'];
  activeCategory: ResourceCard['category'] = '求职攻略';
  downloaded = 0;
  message = '';

  readonly resources: ResourceCard[] = [
    { category: '求职攻略', title: '2025 校招全流程攻略', detail: '从网申、笔试、面试到入职的时间线和材料清单。', meta: 'PDF · 1.2w 次下载', action: '下载' },
    { category: '求职攻略', title: '结构化面试通关训练营讲义', detail: '拆解高频题型、答题框架和复盘方法。', meta: 'PDF · 3.2k 次下载', action: '下载' },
    { category: '行业洞察', title: '互联网行业洞察报告（2025）', detail: '热门赛道趋势、薪酬水平、岗位能力模型深度分析。', meta: 'PDF · 5.4k 次下载', action: '下载' },
    { category: '行业洞察', title: '东北地区产业机会图谱', detail: '先进制造、软件服务、能源材料方向的岗位机会拆解。', meta: 'DOC · 2.7k 次下载', action: '下载' },
    { category: '模板工具', title: 'STAR 项目经历模板', detail: '把课程设计、科研、竞赛经历转写成岗位可读表达。', meta: 'DOC · 8.1k 次下载', action: '下载' },
    { category: '模板工具', title: 'Offer 比较决策表', detail: '从城市、成长、薪酬、稳定性和风险偏好做量化比较。', meta: 'XLS · 6.8k 次下载', action: '下载' },
    { category: '课程中心', title: 'Python 数据分析实战入门', detail: '适合投递数据分析、产品和算法方向前置学习。', meta: '课程 · 24 课时', action: '去学习' },
    { category: '课程中心', title: '简历项目经历深度优化', detail: '逐段优化项目表达，补齐量化成果与技术细节。', meta: '课程 · 32 分钟', action: '去学习' },
  ];

  readonly courses = [
    { title: 'Python 数据分析实战入门', detail: '从数据清洗、可视化到业务指标拆解。', meta: '24 课时' },
    { title: '简历项目经历深度优化', detail: '把项目写得更像真实业务贡献。', meta: '32 分钟' },
    { title: '系统设计入门实战', detail: '面向后端开发岗位的系统设计基础。', meta: '60 分钟' },
  ];

  constructor(private readonly interactions: StudentInteractionService) {}

  filteredResources(): ResourceCard[] {
    return this.resources.filter((item) => item.category === this.activeCategory);
  }

  selectCategory(category: ResourceCard['category']): void {
    this.activeCategory = category;
    const target = category === '课程中心' ? 'course-center-section' : category === '行业洞察' ? 'industry-insight-section' : 'resource-main-list';
    window.setTimeout(() => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    this.message = `已切换到「${category}」`;
  }

  handleResource(item: ResourceCard): void {
    if (item.action === '去学习') {
      this.startCourse(item.title);
      return;
    }
    this.downloadResource(item);
  }

  downloadResource(item: ResourceCard): void {
    const fileName = this.interactions.downloadTextFile(item.title, this.resourceText(item));
    this.downloaded += 1;
    this.message = `已下载 ${fileName}`;
  }

  downloadCategory(): void {
    const content = this.filteredResources().map((item, index) => `${index + 1}. ${item.title}\n${item.detail}\n${item.meta}`).join('\n\n');
    const fileName = this.interactions.downloadTextFile(`${this.activeCategory}清单`, content);
    this.downloaded += 1;
    this.message = `已下载 ${fileName}`;
  }

  saveResource(item: ResourceCard): void {
    const favorites = this.interactions.favorites();
    if (!favorites.some((favorite) => favorite.title === item.title)) {
      this.interactions.saveFavorites([
        { id: Date.now(), type: '资源', title: item.title, source: '资源库', meta: item.meta, fit: 82, savedAt: '刚刚', tags: [item.category] },
        ...favorites,
      ]);
    }
    this.message = `已收藏「${item.title}」`;
  }

  startCourse(title: string): void {
    this.message = `已进入「${title}」学习，并记录到成长中心`;
  }

  downloadCourse(title: string): void {
    const fileName = this.interactions.downloadTextFile(`${title}讲义`, `NeuOffer 课程讲义\n课程：${title}\n建议：完成课程后把相关项目或技能补充进简历。`);
    this.downloaded += 1;
    this.message = `已下载 ${fileName}`;
  }

  private resourceText(item: ResourceCard): string {
    return [
      'NeuOffer 资源下载',
      `标题：${item.title}`,
      `分类：${item.category}`,
      `说明：${item.detail}`,
      `元信息：${item.meta}`,
      `生成时间：${new Date().toLocaleString()}`,
    ].join('\n');
  }
}
