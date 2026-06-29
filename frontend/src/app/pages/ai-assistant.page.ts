import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AiService } from '../services/ai.service';

interface QuickPrompt {
  title: string;
  prompt: string;
  tag: string;
}

interface AssistantMessage {
  role: 'assistant' | 'user';
  content: string;
}

interface AiRuntimeStatus {
  provider: string;
  api_base: string;
  model: string;
  has_api_key: boolean;
}

@Component({
  selector: 'app-ai-assistant-page',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="ai-hero">
      <div>
        <span class="badge">XIAOYOU CAREER COPILOT</span>
        <h1 class="page-title">小优助手</h1>
        <p class="page-subtitle">把简历诊断、岗位匹配、面试模拟和 Offer 比较集中到一个职业规划工作台。</p>
      </div>
      <div class="ai-hero-score">
        <span>职业准备度</span>
        <strong>86</strong>
        <i><b style="width: 86%"></b></i>
      </div>
    </section>

    <section class="ai-layout">
      <main class="assistant-panel">
        <div class="assistant-head">
          <div>
            <h2>职业规划对话</h2>
            <p>选择一个高频场景，或直接输入你的问题。</p>
          </div>
          <span>{{ runtimeStatus?.provider || 'DeepSeek' }}</span>
        </div>

        @if (runtimeStatus) {
          <div class="runtime-status" [class.ready]="runtimeStatus.has_api_key">
            <strong>{{ runtimeStatus.has_api_key ? 'DeepSeek 已接入' : 'DeepSeek 待配置' }}</strong>
            <span>{{ runtimeStatus.model }} · {{ runtimeStatus.api_base }}</span>
            @if (!runtimeStatus.has_api_key) {
              <em>后续在 .env 中补充 DEEPSEEK_API_KEY 后重启后端即可真实回答。</em>
            }
          </div>
        }

        <div class="prompt-grid">
          @for (item of quickPrompts; track item.title) {
            <button type="button" class="prompt-card" (click)="usePrompt(item.prompt)">
              <small>{{ item.tag }}</small>
              <strong>{{ item.title }}</strong>
              <span>{{ item.prompt }}</span>
            </button>
          }
        </div>

        <div class="chat-window" aria-label="小优助手对话">
          @for (message of messages; track message.content) {
            <article class="chat-row" [class.user]="message.role === 'user'">
              <span>{{ message.role === 'assistant' ? 'AI' : '我' }}</span>
              <p>{{ message.content }}</p>
            </article>
          }
        </div>

        <form class="assistant-input" (ngSubmit)="send()">
          <input class="control" [(ngModel)]="draft" name="draft" placeholder="例如：帮我判断这份实习经历适合投哪些岗位" />
          <button class="btn btn-primary" type="submit" [disabled]="sending">{{ sending ? '思考中...' : '发送' }}</button>
        </form>
      </main>

      <aside class="career-side">
        <section class="side-card">
          <div class="panel-title">
            <h2>智能行动清单</h2>
            <span>本周</span>
          </div>
          @for (item of actionItems; track item) {
            <label class="action-item">
              <input type="checkbox" [checked]="completedActions.has(item)" (change)="toggleAction(item)" />
              <span>{{ item }}</span>
            </label>
          }
        </section>

        <section class="side-card">
          <div class="panel-title">
            <h2>能力雷达</h2>
            <span>Profile</span>
          </div>
          @for (skill of skills; track skill.name) {
            <div class="skill-row">
              <span>{{ skill.name }}</span>
              <i><b [style.width.%]="skill.value"></b></i>
              <strong>{{ skill.value }}%</strong>
            </div>
          }
        </section>

        <section class="side-card service-card">
          <h2>需要真人指导？</h2>
          <p>预约专家咨询，获得简历精修、行业选择和面试复盘建议。</p>
          <a class="btn btn-ghost" routerLink="/resources">查看专家咨询</a>
        </section>
      </aside>
    </section>
  `,
  styles: `
    .ai-hero { display: flex; justify-content: space-between; gap: 18px; align-items: end; margin-bottom: 18px; padding: 24px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); box-shadow: var(--shadow-soft); }
    .ai-hero-score { display: grid; gap: 6px; min-width: 168px; padding: 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-soft); color: var(--muted); }
    .ai-hero-score strong { color: var(--text-strong); font-size: 32px; line-height: 1; }
    .ai-hero-score i, .skill-row i { overflow: hidden; height: 7px; border-radius: 999px; background: var(--line-soft); }
    .ai-hero-score b, .skill-row b { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--primary), var(--accent)); }
    .ai-layout { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 16px; align-items: start; }
    .assistant-panel, .side-card { border: 1px solid var(--line); border-radius: 8px; background: #fff; box-shadow: var(--shadow-soft); }
    .assistant-panel { display: grid; gap: 14px; padding: 18px; min-width: 0; }
    .assistant-head, .panel-title { display: flex; justify-content: space-between; gap: 12px; align-items: start; }
    .assistant-head h2, .panel-title h2, .side-card h2 { margin: 0; }
    .assistant-head p { margin: 4px 0 0; color: var(--muted); }
    .assistant-head span, .panel-title span { color: var(--muted); font-size: 12px; font-weight: 850; }
    .prompt-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
    .runtime-status { display: grid; gap: 5px; padding: 12px; border: 1px solid rgba(245, 158, 11, .28); border-radius: 8px; background: #fffbeb; color: #92400e; }
    .runtime-status.ready { border-color: rgba(16, 185, 129, .28); background: #ecfdf5; color: #047857; }
    .runtime-status strong { font-size: 14px; }
    .runtime-status span, .runtime-status em { font-style: normal; font-size: 12px; line-height: 1.55; }
    .prompt-card { display: grid; gap: 6px; min-height: 120px; padding: 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-soft); color: var(--text); text-align: left; cursor: pointer; transition: transform .18s ease, border-color .18s ease, background .18s ease; }
    .prompt-card:hover { transform: translateY(-2px); border-color: rgba(31, 94, 255, .24); background: #fff; }
    .prompt-card small { color: var(--primary); font-weight: 900; }
    .prompt-card span { color: var(--muted); line-height: 1.6; }
    .chat-window { display: grid; gap: 10px; max-height: 360px; overflow: auto; padding: 14px; border: 1px solid var(--line); border-radius: 8px; background: #fbfdff; }
    .chat-row { display: grid; grid-template-columns: 34px minmax(0, 1fr); gap: 10px; align-items: start; }
    .chat-row span { display: grid; width: 34px; height: 34px; place-items: center; border-radius: 8px; background: linear-gradient(135deg, #111827, var(--primary)); color: #fff; font-size: 12px; font-weight: 900; }
    .chat-row p { margin: 0; padding: 10px 12px; border: 1px solid var(--line-soft); border-radius: 8px; background: #fff; color: #344054; line-height: 1.75; }
    .chat-row.user span { background: var(--accent); }
    .chat-row.user p { background: var(--primary-soft); }
    .assistant-input { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; }
    .career-side { position: sticky; top: 88px; display: grid; gap: 14px; }
    .side-card { display: grid; gap: 12px; padding: 16px; }
    .action-item { display: flex; align-items: center; gap: 10px; padding: 10px; border: 1px solid var(--line-soft); border-radius: 8px; background: var(--surface-soft); color: #344054; font-weight: 750; }
    .skill-row { display: grid; grid-template-columns: 76px minmax(0, 1fr) 42px; gap: 8px; align-items: center; color: var(--muted); font-size: 13px; }
    .skill-row strong { color: var(--text); text-align: right; }
    .service-card p { margin: 0; color: var(--muted); line-height: 1.7; }
    @media (max-width: 980px) { .ai-layout { grid-template-columns: 1fr; } .career-side { position: static; } }
    @media (max-width: 760px) { .ai-hero, .assistant-input, .prompt-grid { grid-template-columns: 1fr; } .ai-hero { align-items: flex-start; flex-direction: column; } }
  `,
})
export class AiAssistantPage implements OnInit {
  draft = '';
  sending = false;
  runtimeStatus: AiRuntimeStatus | null = null;
  readonly completedActions = new Set<string>();
  readonly quickPrompts: QuickPrompt[] = [
    { tag: '简历', title: '简历诊断', prompt: '请帮我把项目经历改成更适合互联网产品岗位的表达。' },
    { tag: '匹配', title: '岗位匹配', prompt: '我会 Java 和 Vue，适合投递哪些类型的实习岗位？' },
    { tag: '面试', title: '模拟面试', prompt: '请用一面官的方式追问我的项目难点和指标。' },
  ];
  readonly messages: AssistantMessage[] = [
    { role: 'assistant', content: '你好，我是小优助手。你可以把目标岗位、简历片段或面试问题发给我，我会给出可执行的下一步建议。' },
  ];
  readonly actionItems = ['完善一段 STAR 项目经历', '选择 5 个高匹配岗位', '完成一次 20 分钟模拟面试', '整理一版薪资与城市偏好'];
  readonly skills = [
    { name: '简历表达', value: 78 },
    { name: '岗位匹配', value: 84 },
    { name: '面试准备', value: 69 },
    { name: '职业规划', value: 91 },
  ];

  constructor(private readonly ai: AiService) {}

  ngOnInit(): void {
    this.ai.status().subscribe({
      next: (response) => {
        this.runtimeStatus = response.data;
      },
      error: () => {
        this.runtimeStatus = {
          provider: 'DeepSeek',
          api_base: 'http://127.0.0.1:5000/api/v1',
          model: 'deepseek-v4-flash',
          has_api_key: false,
        };
      },
    });
  }

  usePrompt(prompt: string): void {
    this.draft = prompt;
  }

  send(): void {
    const content = this.draft.trim();
    if (!content) {
      return;
    }
    this.messages.push({ role: 'user', content });
    this.draft = '';
    this.sending = true;
    this.ai.chat({ prompt: content, scene: 'student-assistant', context: this.contextSnapshot() }).subscribe({
      next: (response) => {
        this.messages.push({ role: 'assistant', content: response.data.answer });
        this.sending = false;
      },
      error: (err: { error?: { message?: string } }) => {
        this.messages.push({
          role: 'assistant',
          content: err.error?.message || 'AI 服务暂时不可用，请确认管理员已配置大模型 API Key。',
        });
        this.sending = false;
      },
    });
  }

  toggleAction(item: string): void {
    if (this.completedActions.has(item)) {
      this.completedActions.delete(item);
      this.messages.push({ role: 'assistant', content: `已取消「${item}」完成状态，我会继续帮你盯着这项任务。` });
      return;
    }
    this.completedActions.add(item);
    this.messages.push({ role: 'assistant', content: `已完成「${item}」，行动清单进度更新为 ${this.completedActions.size}/${this.actionItems.length}。` });
  }

  private contextSnapshot(): string {
    return [
      `行动清单完成：${this.completedActions.size}/${this.actionItems.length}`,
      `能力雷达：${this.skills.map((skill) => `${skill.name} ${skill.value}%`).join('；')}`,
    ].join('\n');
  }
}
