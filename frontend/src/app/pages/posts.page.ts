import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Post } from '../models/post.model';
import { AuthService } from '../services/auth.service';
import { PostsService } from '../services/posts.service';

@Component({
  selector: 'app-posts-page',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="page-head">
      <div>
        <h1 class="page-title">解忧小铺</h1>
        <p class="page-subtitle">交流面试经验、简历修改和 Offer 选择。</p>
      </div>
    </section>

    <section class="card toolbar">
      <input class="control" [(ngModel)]="keyword" (ngModelChange)="load()" placeholder="搜索标题、内容或标签" />
      <select class="control" [(ngModel)]="category" (ngModelChange)="load()">
        <option value="all">全部分类</option>
        <option value="general">综合</option>
        <option value="interview">面试经验</option>
        <option value="resume">简历求助</option>
        <option value="offer">Offer 比较</option>
        <option value="life">求职心情</option>
      </select>
    </section>

    @if (auth.isLoggedIn()) {
      <form class="card post-form" (ngSubmit)="createPost()">
        <h2>发布话题</h2>
        <div class="grid grid-2">
          <label class="field"><span>标题</span><input class="control" [(ngModel)]="draft.title" name="title" required /></label>
          <label class="field">
            <span>分类</span>
            <select class="control" [(ngModel)]="draft.category" name="category">
              <option value="general">综合</option>
              <option value="interview">面试经验</option>
              <option value="resume">简历求助</option>
              <option value="offer">Offer 比较</option>
              <option value="life">求职心情</option>
            </select>
          </label>
        </div>
        <label class="field"><span>内容</span><textarea class="control" [(ngModel)]="draft.content" name="content" required></textarea></label>
        <div class="toolbar compact">
          <label class="check"><input type="checkbox" [(ngModel)]="draft.is_anonymous" name="anonymous" /> 匿名发布</label>
          <button class="btn btn-primary" type="submit" [disabled]="submitting">{{ submitting ? '发布中...' : '发布' }}</button>
        </div>
      </form>
    } @else {
      <div class="status">登录后可以发布话题、回复和点赞。</div>
    }

    @if (message) {
      <div class="status" [class.error]="isError" [class.success]="!isError">{{ message }}</div>
    }

    @if (loading) {
      <div class="status">正在加载帖子...</div>
    } @else if (posts.length === 0) {
      <div class="status">暂无话题，换个分类看看。</div>
    } @else {
      <section class="card topic-list">
        @for (post of posts; track post.id) {
          <article class="topic-row">
            <div class="topic-main">
              <div class="post-top">
                <span class="badge">{{ categoryName(post.category) }}</span>
                <span class="muted">{{ post.created_at }}</span>
              </div>
              <h2><a [routerLink]="['/posts', post.id]">{{ post.title }}</a></h2>
              <p class="preview">{{ post.content }}</p>
            </div>
            <div class="topic-stats">
              <strong>{{ post.reply_count }}</strong>
              <span>回复</span>
              <small>{{ post.view_count }} 浏览</small>
              <a class="btn btn-ghost" [routerLink]="['/posts', post.id]">查看</a>
            </div>
          </article>
        }
      </section>
    }
  `,
  styles: `
    .post-form { margin-bottom: 16px; }
    .compact { margin: 0; justify-content: space-between; }
    .check { display: inline-flex; gap: 8px; align-items: center; color: var(--muted); font-weight: 700; }
    .topic-list { padding: 0; overflow: hidden; }
    .topic-row { display: grid; grid-template-columns: minmax(0, 1fr) 110px; gap: 16px; padding: 15px 16px; border-bottom: 1px solid var(--line); }
    .topic-row:last-child { border-bottom: 0; }
    .post-top { display: flex; justify-content: space-between; gap: 12px; }
    .topic-row h2 { margin: 8px 0 6px; font-size: 18px; }
    .preview { margin: 0; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .topic-stats { display: grid; align-content: center; justify-items: end; gap: 4px; color: var(--muted); }
    .topic-stats strong { color: var(--text); font-size: 20px; }
    @media (max-width: 760px) {
      .topic-row { grid-template-columns: 1fr; }
      .topic-stats { justify-items: start; }
    }
  `,
})
export class PostsPage implements OnInit {
  posts: Post[] = [];
  category = 'all';
  keyword = '';
  loading = false;
  submitting = false;
  message = '';
  isError = false;
  draft = { title: '', content: '', category: 'general', tags: '', is_anonymous: false };

  constructor(
    readonly auth: AuthService,
    private readonly postsService: PostsService,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.postsService.list({ category: this.category, keyword: this.keyword }).subscribe({
      next: (response) => {
        this.posts = response.data.posts;
        this.loading = false;
      },
      error: (err: { error?: { message?: string } }) => {
        this.loading = false;
        this.message = err.error?.message || '帖子加载失败';
        this.isError = true;
      },
    });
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
}
