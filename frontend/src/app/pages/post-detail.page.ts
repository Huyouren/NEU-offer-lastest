import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, timeout } from 'rxjs';

import { Post, Reply } from '../models/post.model';
import { AuthService } from '../services/auth.service';
import { PostsService } from '../services/posts.service';

@Component({
  selector: 'app-post-detail-page',
  imports: [FormsModule, RouterLink],
  template: `
    <a class="btn btn-ghost back" routerLink="/posts">返回解忧小铺</a>

    @if (loading) {
      <div class="thread-state">正在加载讨论...</div>
    } @else if (message && isError) {
      <div class="status error">{{ message }}</div>
    } @else if (post) {
      <section class="thread-shell">
        <main class="thread-main">
          <article class="thread-post">
            <div class="vote-column">
              <button type="button" [class.active]="post.liked" (click)="like()" [disabled]="!auth.isLoggedIn()">
                <strong>{{ post.like_count }}</strong>
                <span>{{ post.liked ? '已赞' : '赞同' }}</span>
              </button>
              <a href="#reply-box">回复</a>
            </div>

            <div class="thread-body">
              <div class="thread-meta">
                <span class="badge">{{ categoryName(post.category) }}</span>
                @if (post.is_pinned) {
                  <span class="state-chip">置顶</span>
                }
                @if (post.is_featured) {
                  <span class="state-chip warm">精选</span>
                }
                <span>{{ post.created_at }}</span>
              </div>

              <h1>{{ post.title }}</h1>

              <div class="author-card">
                <span class="avatar">{{ post.author.slice(0, 1).toUpperCase() }}</span>
                <div>
                  <strong>{{ post.author }}</strong>
                  <span>发起讨论 · {{ heatLabel() }}</span>
                </div>
                <em>{{ post.view_count }} 浏览</em>
              </div>

              <p class="content">{{ post.content }}</p>

              <div class="thread-tags">
                @for (tag of postTags(); track tag) {
                  <span># {{ tag }}</span>
                }
              </div>

              <div class="thread-actions">
                <button class="btn btn-primary" type="button" (click)="like()" [disabled]="!auth.isLoggedIn()">
                  {{ post.liked ? '取消赞同' : '赞同这个问题' }}
                </button>
                <a class="btn btn-ghost" href="#reply-box">写回复</a>
                @if (canDelete()) {
                  <button class="btn btn-danger" type="button" (click)="deletePost()">删除帖子</button>
                }
              </div>
            </div>
          </article>

          <section class="reply-composer" id="reply-box">
            <div class="composer-title">
              <div>
                <h2>{{ post.replies?.length || 0 }} 条回复</h2>
                <span>把经验、判断依据和下一步建议讲清楚。</span>
              </div>
              <strong>{{ replyQualityLabel() }}</strong>
            </div>
            @if (auth.isLoggedIn()) {
              <textarea class="control" [(ngModel)]="replyContent" placeholder="例如：我遇到过类似二面，建议你先把项目拆成背景、难点、指标、复盘四段..."></textarea>
              <div class="composer-actions">
                <span>回复至少 2 个字符</span>
                <button class="btn btn-primary" type="button" (click)="reply()">发表回复</button>
              </div>
            } @else {
              <div class="login-reply">
                <span>登录后可以回复、点赞和继续追问。</span>
                <a class="btn btn-primary" routerLink="/login">去登录</a>
              </div>
            }
          </section>

          <section class="reply-list" aria-label="回复列表">
            @for (reply of sortedReplies(); track reply.id; let index = $index) {
              <article class="reply-card" [class.best]="index === 0 && sortedReplies().length > 1">
                <div class="reply-rank">
                  <span>{{ index + 1 }}</span>
                  @if (index === 0 && sortedReplies().length > 1) {
                    <small>热</small>
                  }
                </div>
                <div class="reply-content">
                  <div class="reply-head">
                    <div class="author-line">
                      <span class="avatar small">{{ reply.author.slice(0, 1).toUpperCase() }}</span>
                      <div>
                        <strong>{{ reply.author }}</strong>
                        <span>{{ reply.created_at }}</span>
                      </div>
                    </div>
                    <span class="mini-stat">{{ reply.like_count }} 赞同</span>
                  </div>
                  <p>{{ reply.content }}</p>
                </div>
              </article>
            } @empty {
              <div class="thread-state">还没有回复，来做第一个给建议的人。</div>
            }
          </section>
        </main>

        <aside class="thread-aside">
          <div class="side-panel">
            <div class="panel-title">
              <h2>讨论数据</h2>
              <span>{{ heatLabel() }}</span>
            </div>
            <div class="metric"><span>浏览</span><strong>{{ post.view_count }}</strong></div>
            <div class="metric"><span>赞同</span><strong>{{ post.like_count }}</strong></div>
            <div class="metric"><span>回复</span><strong>{{ post.reply_count }}</strong></div>
            <div class="heat-line"><span [style.width.%]="heatPercent()"></span></div>
          </div>

          <div class="side-panel">
            <div class="panel-title">
              <h2>相关标签</h2>
              <span>Explore</span>
            </div>
            <div class="side-tags">
              @for (tag of postTags(); track tag) {
                <a routerLink="/posts" [queryParams]="{ keyword: tag }"># {{ tag }}</a>
              }
            </div>
          </div>

          <div class="side-panel guide-panel">
            <h2>参与建议</h2>
            <p>优先回复真实经历、准备路径、风险判断和下一步行动。清晰建议比简单安慰更有帮助。</p>
            <a class="btn btn-ghost" href="#reply-box">写下建议</a>
          </div>
        </aside>
      </section>

      @if (message && !isError) {
        <div class="status success floating-status">{{ message }}</div>
      }
    }
  `,
  styles: `
    .back { margin-bottom: 14px; }
    .thread-shell { display: grid; grid-template-columns: minmax(0, 1fr) 276px; gap: 16px; align-items: start; }
    .thread-main { display: grid; gap: 14px; min-width: 0; }
    .thread-post, .reply-composer, .reply-card, .thread-state, .side-panel { border: 1px solid var(--line); border-radius: 8px; background: #fff; box-shadow: var(--shadow-soft); }
    .thread-post { display: grid; grid-template-columns: 76px minmax(0, 1fr); gap: 14px; padding: 16px; }
    .vote-column { display: grid; gap: 8px; align-content: start; text-align: center; }
    .vote-column button { position: sticky; top: 86px; display: grid; gap: 4px; width: 58px; min-height: 70px; border: 1px solid var(--line); border-radius: 8px; background: #f8fafc; color: var(--muted); cursor: pointer; }
    .vote-column button.active, .vote-column button:hover:not(:disabled) { border-color: rgba(31, 94, 255, .3); background: var(--primary-soft); color: var(--primary); }
    .vote-column strong { color: var(--text); font-size: 20px; }
    .vote-column a { color: var(--muted); font-size: 12px; font-weight: 850; }
    .thread-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; color: var(--muted); font-size: 12px; }
    .state-chip { padding: 3px 7px; border-radius: 999px; background: var(--primary-soft); color: var(--primary); font-weight: 850; }
    .state-chip.warm { background: #fff7ed; color: #b45309; }
    .thread-body h1 { margin: 12px 0; font-size: clamp(25px, 4vw, 34px); line-height: 1.25; letter-spacing: 0; }
    .author-card { display: grid; grid-template-columns: 42px minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 10px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-soft); color: var(--muted); }
    .author-card strong, .author-line strong { display: block; color: var(--text); }
    .author-card em { font-style: normal; font-weight: 850; }
    .avatar { display: grid; width: 40px; height: 40px; place-items: center; border-radius: 50%; background: linear-gradient(135deg, #111827, var(--primary)); color: #fff; font-weight: 900; }
    .avatar.small { width: 32px; height: 32px; font-size: 13px; }
    .content { margin: 20px 0; white-space: pre-line; color: #334155; font-size: 15px; line-height: 1.95; }
    .thread-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
    .thread-tags span, .side-tags a { padding: 6px 9px; border: 1px solid var(--line); border-radius: 999px; background: #fff; color: var(--muted); font-size: 12px; font-weight: 850; }
    .side-tags a:hover { border-color: var(--primary); color: var(--primary); }
    .thread-actions { display: flex; flex-wrap: wrap; gap: 10px; }
    .reply-composer { display: grid; gap: 12px; padding: 16px; }
    .composer-title { display: flex; justify-content: space-between; gap: 12px; align-items: start; }
    .composer-title h2 { margin: 0 0 3px; font-size: 18px; }
    .composer-title span, .composer-actions span { color: var(--muted); }
    .composer-title strong { padding: 5px 8px; border-radius: 999px; background: var(--primary-soft); color: var(--primary); font-size: 12px; }
    .reply-composer textarea.control { min-height: 124px; }
    .composer-actions, .login-reply { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .login-reply { color: var(--muted); }
    .reply-list { display: grid; gap: 10px; }
    .reply-card { display: grid; grid-template-columns: 48px minmax(0, 1fr); gap: 12px; padding: 14px; }
    .reply-card.best { border-color: rgba(31, 94, 255, .28); }
    .reply-rank { display: grid; gap: 5px; align-content: start; justify-items: center; color: var(--muted); font-weight: 900; }
    .reply-rank span { display: grid; width: 34px; height: 34px; place-items: center; border-radius: 8px; background: var(--primary-soft); color: var(--primary); }
    .reply-rank small { color: #b45309; }
    .reply-head { display: flex; justify-content: space-between; gap: 12px; align-items: center; }
    .author-line { display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: 13px; }
    .mini-stat { color: var(--muted); font-weight: 800; }
    .reply-content p { margin: 12px 0 0; color: #334155; line-height: 1.8; }
    .thread-aside { position: sticky; top: 82px; display: grid; gap: 14px; }
    .side-panel { display: grid; gap: 10px; padding: 14px; }
    .panel-title { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .side-panel h2 { margin: 0; font-size: 15px; }
    .panel-title span { color: var(--muted); font-size: 12px; font-weight: 850; }
    .metric { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid var(--line); color: var(--muted); }
    .metric strong { color: var(--text); }
    .heat-line { overflow: hidden; height: 7px; border-radius: 999px; background: var(--line-soft); }
    .heat-line span { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #1f4fd8, #16a085, #f2c94c); }
    .side-tags { display: flex; flex-wrap: wrap; gap: 8px; }
    .guide-panel p { margin: 0; color: var(--muted); line-height: 1.7; }
    .thread-state { padding: 26px; color: var(--muted); text-align: center; }
    .floating-status { margin-top: 14px; }
    @media (max-width: 920px) {
      .thread-shell { grid-template-columns: 1fr; }
      .thread-aside { position: static; grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    @media (max-width: 680px) {
      .thread-post, .reply-card, .author-card { grid-template-columns: 1fr; }
      .vote-column { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .vote-column button { position: static; width: 100%; min-height: 46px; }
      .thread-aside { grid-template-columns: 1fr; }
      .composer-actions, .login-reply, .reply-head, .composer-title { align-items: start; flex-direction: column; }
    }
  `,
})
export class PostDetailPage implements OnInit {
  post: Post | null = null;
  replyContent = '';
  loading = false;
  message = '';
  isError = false;

  constructor(
    readonly auth: AuthService,
    private readonly posts: PostsService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  canDelete(): boolean {
    const user = this.auth.user();
    return Boolean(this.post && user && (user.role === 'admin' || this.post.user_id === user.id));
  }

  like(): void {
    if (!this.post) {
      return;
    }
    this.posts.like(this.post.id).subscribe({
      next: (response) => {
        if (!this.post) {
          return;
        }
        this.post.liked = response.data.liked;
        this.post.like_count = response.data.like_count;
      },
    });
  }

  reply(): void {
    if (!this.post || this.replyContent.trim().length < 2) {
      this.message = '回复至少 2 个字符';
      this.isError = true;
      return;
    }
    this.posts.reply(this.post.id, { content: this.replyContent }).subscribe({
      next: () => {
        this.replyContent = '';
        this.message = '回复成功';
        this.isError = false;
        this.load();
      },
      error: (err: { error?: { message?: string } }) => {
        this.message = err.error?.message || '回复失败';
        this.isError = true;
      },
    });
  }

  deletePost(): void {
    if (!this.post || !confirm('确定删除这个帖子吗？')) {
      return;
    }
    this.posts.delete(this.post.id).subscribe({
      next: () => void this.router.navigateByUrl('/posts'),
      error: (err: { error?: { message?: string } }) => {
        this.message = err.error?.message || '删除失败';
        this.isError = true;
      },
    });
  }

  sortedReplies(): Reply[] {
    return [...(this.post?.replies || [])].sort((a, b) => b.like_count - a.like_count || a.id - b.id);
  }

  categoryName(category: string): string {
    const names: Record<string, string> = {
      general: '综合',
      interview: '面试经验',
      resume: '简历求助',
      offer: 'Offer 比较',
      life: '求职心情',
    };
    return names[category] || category;
  }

  heatLabel(): string {
    const score = this.heatScore();
    if (score >= 80) {
      return '高热讨论';
    }
    if (score >= 35) {
      return '正在升温';
    }
    return '新讨论';
  }

  heatPercent(): number {
    return Math.min(100, Math.max(8, this.heatScore()));
  }

  replyQualityLabel(): string {
    const count = this.post?.replies?.length || 0;
    if (count >= 5) {
      return '多视角讨论';
    }
    if (count >= 2) {
      return '已有建议';
    }
    return '等待经验';
  }

  postTags(): string[] {
    if (!this.post) {
      return [];
    }
    const text = `${this.post.title} ${this.post.content} ${this.post.tags || ''}`;
    const tags = new Set<string>();
    const rules: Array<[string, string]> = [
      ['面试', '面试'],
      ['简历', '简历'],
      ['offer', 'Offer'],
      ['薪', '谈薪'],
      ['实习', '实习'],
      ['校友', '校友'],
      ['腾讯', '腾讯'],
      ['阿里', '阿里'],
      ['华为', '华为'],
    ];
    rules.forEach(([keyword, label]) => {
      if (text.toLowerCase().includes(keyword.toLowerCase())) {
        tags.add(label);
      }
    });
    if (tags.size === 0) {
      tags.add(this.categoryName(this.post.category));
    }
    return Array.from(tags).slice(0, 4);
  }

  private load(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loading = true;
    this.posts.detail(id).pipe(
      timeout(6000),
      finalize(() => {
        this.loading = false;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: (response) => {
        this.post = response.data.post;
        this.isError = false;
      },
      error: (err: { error?: { message?: string } }) => {
        this.message = err.error?.message || '帖子加载失败';
        this.isError = true;
      },
    });
  }

  private heatScore(): number {
    if (!this.post) {
      return 0;
    }
    return this.post.reply_count * 6 + this.post.like_count * 4 + Math.floor(this.post.view_count / 8) + (this.post.is_pinned ? 30 : 0) + (this.post.is_featured ? 20 : 0);
  }
}
