import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { Post } from '../models/post.model';
import { AuthService } from '../services/auth.service';
import { PostsService } from '../services/posts.service';

@Component({
  selector: 'app-post-detail-page',
  imports: [FormsModule, RouterLink],
  template: `
    <a class="btn btn-ghost back" routerLink="/posts">返回社区</a>
    @if (loading) {
      <div class="status">正在加载帖子...</div>
    } @else if (message && isError) {
      <div class="status error">{{ message }}</div>
    } @else if (post) {
      <article class="card detail-card">
        <div class="detail-top">
          <span class="badge">{{ post.category }}</span>
          <span class="muted">{{ post.created_at }}</span>
        </div>
        <h1>{{ post.title }}</h1>
        <p class="muted">{{ post.author }} · {{ post.view_count }} 浏览 · {{ post.like_count }} 点赞</p>
        <p class="content">{{ post.content }}</p>
        <div class="toolbar compact">
          <button class="btn btn-ghost" type="button" (click)="like()" [disabled]="!auth.isLoggedIn()">
            {{ post.liked ? '取消点赞' : '点赞' }}
          </button>
          @if (canDelete()) {
            <button class="btn btn-danger" type="button" (click)="deletePost()">删除帖子</button>
          }
        </div>
      </article>

      <section class="card">
        <h2>回复</h2>
        @if (auth.isLoggedIn()) {
          <label class="field"><span>发表评论</span><textarea class="control" [(ngModel)]="replyContent"></textarea></label>
          <button class="btn btn-primary" type="button" (click)="reply()">发表回复</button>
        } @else {
          <p class="muted">登录后可以回复。</p>
        }

        <div class="replies">
          @for (reply of post.replies || []; track reply.id) {
            <div class="reply">
              <strong>{{ reply.author }}</strong>
              <span class="muted">{{ reply.created_at }}</span>
              <p>{{ reply.content }}</p>
            </div>
          } @empty {
            <p class="muted">暂无回复</p>
          }
        </div>
      </section>

      @if (message && !isError) {
        <div class="status success">{{ message }}</div>
      }
    }
  `,
  styles: `
    .back { margin-bottom: 14px; }
    .detail-card { margin-bottom: 16px; }
    .detail-top, .compact { display: flex; justify-content: space-between; gap: 12px; }
    .content { white-space: pre-line; line-height: 1.85; }
    .replies { margin-top: 18px; display: grid; gap: 12px; }
    .reply { padding: 14px; border: 1px solid var(--line); border-radius: 8px; }
    .reply p { margin-bottom: 0; }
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
    this.posts.like(this.post.id).subscribe(() => this.load());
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

  private load(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loading = true;
    this.posts.detail(id).subscribe({
      next: (response) => {
        this.post = response.data.post;
        this.loading = false;
      },
      error: (err: { error?: { message?: string } }) => {
        this.message = err.error?.message || '帖子加载失败';
        this.isError = true;
        this.loading = false;
      },
    });
  }
}
