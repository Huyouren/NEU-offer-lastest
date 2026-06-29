import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, finalize, Subject, takeUntil, timeout } from 'rxjs';

import { Post } from '../models/post.model';
import { AuthService } from '../services/auth.service';
import { PostsService } from '../services/posts.service';

interface CategoryOption {
  value: string;
  label: string;
  hint: string;
}

interface FeedTab {
  value: 'recommend' | 'top' | 'all' | 'new' | 'explore';
  label: string;
  hint: string;
}

@Component({
  selector: 'app-posts-page',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="discuss-hero">
      <div class="hero-copy">
        <span class="section-eyebrow">NEUOFFER DISCUSS</span>
        <h1 class="page-title">解忧小铺</h1>
        <p class="page-subtitle">把面试复盘、简历修改、Offer 比较和求职心情放进一个可探索的社区。</p>
      </div>
      <div class="hero-actions">
        <label class="hero-search">
          <span>搜索讨论</span>
          <input
            class="control"
            [(ngModel)]="keyword"
            (ngModelChange)="onSearchChange($event)"
            placeholder="搜索公司、岗位、问题或标签"
          />
        </label>
        <a class="btn btn-primary" href="#composer">发帖</a>
      </div>
    </section>

    <section class="explore-strip" aria-label="社区探索数据">
      @for (tag of insightTags; track tag) {
        <button class="insight-card" type="button" (click)="useKeyword(tag)">
          <span># {{ tag }}</span>
          <strong>{{ topicStrength(tag) }}%</strong>
          <i><b [style.width.%]="topicStrength(tag)"></b></i>
        </button>
      }
    </section>

    <section class="discuss-shell">
      <aside class="discuss-rail">
        <div class="rail-panel">
          <h2>频道</h2>
          @for (item of categories; track item.value) {
            <button class="channel-button" type="button" [class.active]="category === item.value" (click)="selectCategory(item.value)">
              <span>{{ item.label }}</span>
              <small>{{ item.hint }}</small>
              <strong>{{ categoryCount(item.value) }}</strong>
            </button>
          }
        </div>

        <div class="rail-panel">
          <h2>快捷探索</h2>
          <div class="tag-cloud">
            @for (tag of quickTags; track tag) {
              <button class="tag-chip" type="button" [class.active]="keyword === tag" (click)="useKeyword(tag)"># {{ tag }}</button>
            }
          </div>
        </div>
      </aside>

      <main class="discuss-feed">
        <nav class="feed-tabs" aria-label="讨论排序">
          @for (tab of feedTabs; track tab.value) {
            <button type="button" [class.active]="activeTab === tab.value" (click)="selectTab(tab.value)">
              <strong>{{ tab.label }}</strong>
              <span>{{ tab.hint }}</span>
            </button>
          }
        </nav>

        @if (auth.isLoggedIn()) {
          <form class="composer" id="composer" (ngSubmit)="createPost()">
            <div class="composer-head">
              <div class="avatar">{{ userInitial() }}</div>
              <div>
                <strong>发起一个讨论</strong>
                <span>像 LeetCode Discuss 一样，把背景、阶段和疑问讲清楚。</span>
              </div>
            </div>
            <div class="composer-grid">
              <input class="control title-input" [(ngModel)]="draft.title" name="title" required placeholder="标题，例如：腾讯客户端一面复盘，项目怎么讲更稳？" />
              <select class="control" [(ngModel)]="draft.category" name="category">
                @for (item of categoriesWithoutAll; track item.value) {
                  <option [value]="item.value">{{ item.label }}</option>
                }
              </select>
            </div>
            <textarea class="control" [(ngModel)]="draft.content" name="content" required placeholder="补充公司、岗位、进度、你卡住的点，以及希望大家帮你判断什么..."></textarea>
            <div class="composer-actions">
              <label class="check"><input type="checkbox" [(ngModel)]="draft.is_anonymous" name="anonymous" /> 匿名发布</label>
              <button class="btn btn-primary" type="submit" [disabled]="submitting">{{ submitting ? '发布中...' : '发布讨论' }}</button>
            </div>
          </form>
        } @else {
          <div class="login-nudge" id="composer">
            <div>
              <strong>登录后加入讨论</strong>
              <span>发布话题、回复经验、点赞有用答案，让社区真正活起来。</span>
            </div>
            <a class="btn btn-primary" routerLink="/login">去登录</a>
          </div>
        }

        @if (message) {
          <div class="status" [class.error]="isError" [class.success]="!isError">{{ message }}</div>
        }

        <section class="feed-summary" aria-label="当前讨论概览">
          <span><strong>{{ visiblePosts().length }}</strong> 当前话题</span>
          <span><strong>{{ totalReplies() }}</strong> 回复</span>
          <span><strong>{{ totalLikes() }}</strong> 点赞</span>
          <span><strong>{{ activeTabLabel() }}</strong> 模式</span>
        </section>

        @if (loading) {
          <div class="feed-state">正在加载社区讨论...</div>
        } @else if (visiblePosts().length === 0) {
          <div class="feed-state">这个频道暂时没有内容，换个关键词或者来发第一帖。</div>
        } @else {
          <section class="discussion-list" aria-label="讨论列表">
            @for (post of visiblePosts(); track post.id) {
              <article class="discussion-row" [class.pinned]="post.is_pinned" [class.featured]="post.is_featured">
                <div class="score-column">
                  <button type="button" [class.active]="post.liked" (click)="likePost(post)" [disabled]="!auth.isLoggedIn()">
                    <strong>{{ post.like_count }}</strong>
                    <span>{{ post.liked ? '已赞' : '赞同' }}</span>
                  </button>
                  <em>{{ post.reply_count }} 回</em>
                  <em>{{ post.view_count }} 看</em>
                </div>

                <div class="discussion-main">
                  <div class="discussion-meta">
                    <span class="badge">{{ categoryName(post.category) }}</span>
                    @if (post.is_pinned) {
                      <span class="state-chip">置顶</span>
                    }
                    @if (post.is_featured) {
                      <span class="state-chip warm">精选</span>
                    }
                    <span>{{ post.author }}</span>
                    <span>{{ post.created_at }}</span>
                  </div>
                  <h2><a [routerLink]="['/posts', post.id]">{{ post.title }}</a></h2>
                  <p class="preview">{{ post.content }}</p>
                  <div class="post-tags">
                    @for (tag of postTags(post); track tag) {
                      <button type="button" (click)="useKeyword(tag)"># {{ tag }}</button>
                    }
                  </div>
                  <div class="heat-line" aria-label="讨论热度">
                    <span [style.width.%]="heatPercent(post)"></span>
                  </div>
                </div>

                <div class="row-actions">
                  <strong>{{ heatLabel(post) }}</strong>
                  <a [routerLink]="['/posts', post.id]">进入讨论</a>
                </div>
              </article>
            }
          </section>
        }
      </main>

      <aside class="discuss-aside">
        <div class="side-panel hot-panel">
          <div class="panel-title">
            <h2>热榜</h2>
            <span>Top {{ hotPosts().length }}</span>
          </div>
          @for (post of hotPosts(); track post.id; let index = $index) {
            <a class="hot-link" [routerLink]="['/posts', post.id]">
              <i>{{ index + 1 }}</i>
              <span>
                <strong>{{ post.title }}</strong>
                <small>{{ post.reply_count }} 回复 · {{ post.like_count }} 赞</small>
              </span>
            </a>
          } @empty {
            <p class="muted">暂无热门内容</p>
          }
        </div>

        <div class="side-panel">
          <div class="panel-title">
            <h2>分类热度</h2>
            <span>{{ posts.length }} 话题</span>
          </div>
          @for (item of categoriesWithoutAll; track item.value) {
            <button class="board-row" type="button" (click)="selectCategory(item.value)">
              <span>{{ item.label }}</span>
              <i><b [style.width.%]="categoryPercent(item.value)"></b></i>
              <strong>{{ categoryCount(item.value) }}</strong>
            </button>
          }
        </div>

        <div class="side-panel mission-panel">
          <h2>发帖模板</h2>
          <p>公司 / 岗位 / 阶段 / 已准备内容 / 当前纠结点。越具体，越容易收到能执行的建议。</p>
          <a class="btn btn-ghost" href="#composer">写一个问题</a>
        </div>
      </aside>
    </section>
  `,
  styles: `
    .discuss-hero { display: grid; grid-template-columns: minmax(0, 1fr) minmax(340px, 460px); gap: 18px; align-items: end; margin-bottom: 14px; padding: 24px; border: 1px solid var(--line); border-radius: 8px; background: #fff; box-shadow: var(--shadow-soft); }
    .section-eyebrow { display: inline-flex; margin-bottom: 8px; color: var(--primary); font-size: 12px; font-weight: 900; }
    .hero-actions { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; align-items: end; }
    .hero-search { display: grid; gap: 5px; color: var(--muted); font-size: 12px; font-weight: 800; }
    .explore-strip { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 16px; }
    .insight-card { display: grid; gap: 7px; min-height: 86px; padding: 12px; border: 1px solid var(--line); border-radius: 8px; background: #fff; box-shadow: var(--shadow-soft); text-align: left; cursor: pointer; transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease; }
    .insight-card:hover { transform: translateY(-1px); border-color: rgba(31, 94, 255, .28); box-shadow: var(--shadow); }
    .insight-card span, .insight-card strong { color: var(--text); }
    .insight-card i, .heat-line, .board-row i { overflow: hidden; height: 6px; border-radius: 999px; background: var(--line-soft); }
    .insight-card b, .heat-line span, .board-row b { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #1f4fd8, #16a085, #f2c94c); }
    .discuss-shell { display: grid; grid-template-columns: 190px minmax(0, 1fr) 286px; gap: 16px; align-items: start; }
    .discuss-rail, .discuss-aside { position: sticky; top: 82px; display: grid; gap: 14px; }
    .rail-panel, .side-panel, .composer, .feed-tabs, .login-nudge, .discussion-row, .feed-state, .feed-summary { border: 1px solid var(--line); border-radius: 8px; background: #fff; box-shadow: var(--shadow-soft); }
    .rail-panel, .side-panel { padding: 14px; }
    .rail-panel h2, .side-panel h2 { margin: 0; font-size: 15px; }
    .channel-button { position: relative; display: grid; gap: 3px; width: 100%; margin-top: 8px; padding: 10px 38px 10px 10px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--text); text-align: left; cursor: pointer; }
    .channel-button span { font-weight: 850; }
    .channel-button small { color: var(--muted); }
    .channel-button strong { position: absolute; top: 12px; right: 10px; color: var(--muted); }
    .channel-button:hover, .channel-button.active { border-color: rgba(31, 94, 255, .18); background: var(--primary-soft); color: var(--primary); }
    .tag-cloud { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .tag-chip, .post-tags button { padding: 6px 9px; border: 1px solid var(--line); border-radius: 999px; background: #fff; color: var(--muted); cursor: pointer; font-size: 12px; font-weight: 800; }
    .tag-chip:hover, .tag-chip.active, .post-tags button:hover { border-color: var(--primary); color: var(--primary); }
    .discuss-feed { display: grid; gap: 12px; min-width: 0; }
    .feed-tabs { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); padding: 6px; }
    .feed-tabs button { display: grid; gap: 2px; min-height: 52px; padding: 8px; border: 0; border-radius: 7px; background: transparent; color: var(--muted); cursor: pointer; text-align: left; }
    .feed-tabs button.active, .feed-tabs button:hover { background: var(--primary); color: #fff; }
    .feed-tabs strong { font-size: 14px; }
    .feed-tabs span { font-size: 12px; }
    .composer { display: grid; gap: 12px; padding: 14px; }
    .composer-head { display: flex; align-items: center; gap: 10px; }
    .composer-head strong { display: block; }
    .composer-head span, .login-nudge span { color: var(--muted); font-size: 13px; }
    .avatar { display: grid; width: 40px; height: 40px; place-items: center; border-radius: 50%; background: linear-gradient(135deg, #111827, var(--primary)); color: #fff; font-weight: 900; }
    .composer-grid { display: grid; grid-template-columns: minmax(0, 1fr) 160px; gap: 10px; }
    .composer textarea.control { min-height: 86px; }
    .composer-actions, .login-nudge { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .check { display: inline-flex; gap: 8px; align-items: center; color: var(--muted); font-weight: 750; }
    .login-nudge { padding: 14px; }
    .feed-summary { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1px; overflow: hidden; }
    .feed-summary span { padding: 11px 12px; color: var(--muted); background: var(--surface-soft); }
    .feed-summary strong { display: block; color: var(--text); font-size: 17px; }
    .discussion-list { display: grid; gap: 9px; }
    .discussion-row { display: grid; grid-template-columns: 74px minmax(0, 1fr) 96px; gap: 14px; padding: 14px; transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease; }
    .discussion-row:hover { transform: translateY(-2px); border-color: rgba(31, 94, 255, .24); box-shadow: var(--shadow); }
    .discussion-row.pinned { border-left: 4px solid var(--primary); }
    .discussion-row.featured { background: var(--warning-soft); }
    .score-column { display: grid; gap: 6px; align-content: start; color: var(--muted); text-align: center; font-size: 12px; font-weight: 800; }
    .score-column button { display: grid; gap: 2px; min-height: 58px; border: 1px solid var(--line); border-radius: 8px; background: #f8fafc; color: var(--muted); cursor: pointer; }
    .score-column button.active, .score-column button:hover:not(:disabled) { border-color: rgba(31, 94, 255, .3); background: var(--primary-soft); color: var(--primary); }
    .score-column strong { color: var(--text); font-size: 18px; }
    .score-column em { font-style: normal; }
    .discussion-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; color: var(--muted); font-size: 12px; }
    .state-chip { padding: 3px 7px; border-radius: 999px; background: var(--primary-soft); color: var(--primary); font-weight: 850; }
    .state-chip.warm { background: #fff7ed; color: #b45309; }
    .discussion-main h2 { margin: 8px 0 6px; font-size: 18px; line-height: 1.35; }
    .discussion-main h2 a:hover { color: var(--primary); }
    .preview { margin: 0; color: var(--muted); line-height: 1.65; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .post-tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0; }
    .row-actions { display: grid; align-content: center; gap: 10px; justify-items: end; color: var(--muted); font-size: 12px; font-weight: 850; }
    .row-actions a { padding: 7px 10px; border: 1px solid var(--line); border-radius: 999px; color: var(--text); }
    .row-actions a:hover { border-color: var(--primary); color: var(--primary); }
    .feed-state { padding: 30px; color: var(--muted); text-align: center; }
    .panel-title { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
    .panel-title span { color: var(--muted); font-size: 12px; font-weight: 850; }
    .hot-link { display: grid; grid-template-columns: 28px minmax(0, 1fr); gap: 8px; padding: 10px 0; border-bottom: 1px solid var(--line); }
    .hot-link:last-child { border-bottom: 0; }
    .hot-link i { display: grid; width: 24px; height: 24px; place-items: center; border-radius: 50%; background: linear-gradient(135deg, #111827, var(--primary)); color: #fff; font-style: normal; font-weight: 900; }
    .hot-link strong { display: block; line-height: 1.45; }
    .hot-link small { color: var(--muted); }
    .hot-link:hover strong { color: var(--primary); }
    .board-row { display: grid; grid-template-columns: 72px minmax(0, 1fr) 28px; gap: 8px; align-items: center; width: 100%; padding: 9px 0; border: 0; border-bottom: 1px solid var(--line); background: transparent; color: var(--muted); cursor: pointer; text-align: left; }
    .board-row strong { color: var(--text); text-align: right; }
    .mission-panel { display: grid; gap: 12px; }
    .mission-panel p { margin: 0; color: var(--muted); line-height: 1.7; }
    @media (max-width: 1120px) {
      .discuss-shell { grid-template-columns: 170px minmax(0, 1fr); }
      .discuss-aside { position: static; grid-column: 1 / -1; grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    @media (max-width: 860px) {
      .discuss-hero, .discuss-shell, .discussion-row, .composer-grid { grid-template-columns: 1fr; }
      .hero-actions, .explore-strip, .feed-tabs, .feed-summary { grid-template-columns: 1fr; }
      .discuss-rail, .discuss-aside { position: static; }
      .score-column { grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: center; }
      .score-column button { min-height: 44px; }
      .row-actions { justify-items: start; }
      .composer-actions, .login-nudge { align-items: start; flex-direction: column; }
    }
  `,
})
export class PostsPage implements OnInit, OnDestroy {
  posts: Post[] = [];
  category = 'all';
  keyword = '';
  activeTab: FeedTab['value'] = 'recommend';
  loading = false;
  submitting = false;
  message = '';
  isError = false;
  draft = { title: '', content: '', category: 'general', tags: '', is_anonymous: false };

  readonly categories: CategoryOption[] = [
    { value: 'all', label: '全部讨论', hint: '所有话题' },
    { value: 'interview', label: '面试经验', hint: '复盘与题目' },
    { value: 'resume', label: '简历求助', hint: '修改与建议' },
    { value: 'offer', label: 'Offer 比较', hint: '选择与谈薪' },
    { value: 'life', label: '求职心情', hint: '压力与陪伴' },
    { value: 'general', label: '综合', hint: '其他问题' },
  ];

  readonly feedTabs: FeedTab[] = [
    { value: 'recommend', label: '推荐', hint: '综合热度' },
    { value: 'top', label: '高赞', hint: '大家认同' },
    { value: 'all', label: '全部时间', hint: '完整浏览' },
    { value: 'new', label: '最新', hint: '刚刚发布' },
    { value: 'explore', label: '探索', hint: '发现话题' },
  ];

  readonly quickTags = ['暑期实习', '秋招', '一面复盘', '简历诊断', '薪资比较', '校友内推'];
  readonly insightTags = ['面试复盘', 'Offer 比较', '简历诊断', '求职压力'];

  private readonly searchChanges = new Subject<string>();
  private readonly destroy$ = new Subject<void>();

  constructor(
    readonly auth: AuthService,
    private readonly postsService: PostsService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  get categoriesWithoutAll(): CategoryOption[] {
    return this.categories.filter((item) => item.value !== 'all');
  }

  ngOnInit(): void {
    this.searchChanges.pipe(
      debounceTime(280),
      distinctUntilChanged(),
      takeUntil(this.destroy$),
    ).subscribe(() => this.load());
    this.load();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSearchChange(value: string): void {
    this.keyword = value;
    this.searchChanges.next(value);
  }

  load(): void {
    this.loading = true;
    this.postsService.list({ category: this.category, keyword: this.keyword }).pipe(
      timeout(6000),
      finalize(() => {
        this.loading = false;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: (response) => {
        this.posts = response.data?.posts || [];
        this.message = '';
        this.isError = false;
      },
      error: (err: { error?: { message?: string } }) => {
        this.message = err.error?.message || '帖子加载失败';
        this.isError = true;
      },
    });
  }

  selectCategory(value: string): void {
    this.category = value;
    this.load();
  }

  selectTab(value: FeedTab['value']): void {
    this.activeTab = value;
  }

  useKeyword(value: string): void {
    this.keyword = value;
    this.load();
  }

  createPost(): void {
    if (this.draft.title.trim().length < 5 || this.draft.content.trim().length < 10) {
      this.message = '标题至少 5 个字符，内容至少 10 个字符';
      this.isError = true;
      return;
    }
    this.submitting = true;
    this.postsService.create(this.draft).subscribe({
      next: () => {
        this.submitting = false;
        this.message = '发布成功';
        this.isError = false;
        this.draft = { title: '', content: '', category: 'general', tags: '', is_anonymous: false };
        this.load();
      },
      error: (err: { error?: { message?: string } }) => {
        this.submitting = false;
        this.message = err.error?.message || '发布失败';
        this.isError = true;
      },
    });
  }

  likePost(post: Post): void {
    if (!this.auth.isLoggedIn()) {
      this.message = '登录后可以点赞';
      this.isError = true;
      return;
    }
    this.postsService.like(post.id).subscribe({
      next: (response) => {
        post.liked = response.data.liked;
        post.like_count = response.data.like_count;
      },
      error: (err: { error?: { message?: string } }) => {
        this.message = err.error?.message || '点赞失败';
        this.isError = true;
      },
    });
  }

  visiblePosts(): Post[] {
    const posts = [...this.posts];
    if (this.activeTab === 'top') {
      return posts.sort((a, b) => b.like_count - a.like_count || this.heatScore(b) - this.heatScore(a));
    }
    if (this.activeTab === 'new') {
      return posts.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
    }
    if (this.activeTab === 'explore') {
      return posts.sort((a, b) => this.postTags(b).length - this.postTags(a).length || b.view_count - a.view_count);
    }
    if (this.activeTab === 'all') {
      return posts.sort((a, b) => b.id - a.id);
    }
    return posts.sort((a, b) => this.heatScore(b) - this.heatScore(a));
  }

  hotPosts(): Post[] {
    return [...this.posts].sort((a, b) => this.heatScore(b) - this.heatScore(a)).slice(0, 5);
  }

  totalReplies(): number {
    return this.posts.reduce((sum, post) => sum + post.reply_count, 0);
  }

  totalLikes(): number {
    return this.posts.reduce((sum, post) => sum + post.like_count, 0);
  }

  categoryCount(category: string): number {
    if (category === 'all') {
      return this.posts.length;
    }
    return this.posts.filter((post) => post.category === category).length;
  }

  categoryPercent(category: string): number {
    if (this.posts.length === 0) {
      return 0;
    }
    return Math.max(8, Math.round((this.categoryCount(category) / this.posts.length) * 100));
  }

  topicStrength(tag: string): number {
    if (this.posts.length === 0) {
      return 18;
    }
    const normalized = tag.toLowerCase();
    const matched = this.posts.filter((post) => `${post.title} ${post.content} ${this.categoryName(post.category)}`.toLowerCase().includes(normalized)).length;
    return Math.min(96, Math.max(18, Math.round((matched / this.posts.length) * 100) + 22));
  }

  heatLabel(post: Post): string {
    const score = this.heatScore(post);
    if (score >= 80) {
      return '高热讨论';
    }
    if (score >= 35) {
      return '正在升温';
    }
    return '新讨论';
  }

  heatPercent(post: Post): number {
    return Math.min(100, Math.max(8, this.heatScore(post)));
  }

  activeTabLabel(): string {
    return this.feedTabs.find((tab) => tab.value === this.activeTab)?.label || '推荐';
  }

  userInitial(): string {
    const username = this.auth.user()?.username || 'N';
    return username.slice(0, 1).toUpperCase();
  }

  categoryName(category: string): string {
    const found = this.categories.find((item) => item.value === category);
    return found?.label || category;
  }

  postTags(post: Post): string[] {
    const text = `${post.title} ${post.content} ${post.tags || ''}`;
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
      tags.add(this.categoryName(post.category));
    }
    return Array.from(tags).slice(0, 4);
  }

  private heatScore(post: Post): number {
    return post.reply_count * 6 + post.like_count * 4 + Math.floor(post.view_count / 8) + (post.is_pinned ? 30 : 0) + (post.is_featured ? 20 : 0);
  }
}
