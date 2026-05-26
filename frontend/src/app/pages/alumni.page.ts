import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AlumniRecord } from '../models/alumni.model';
import { AuthService } from '../services/auth.service';
import { AlumniService } from '../services/alumni.service';

@Component({
  selector: 'app-alumni-page',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="page-head">
      <div>
        <h1 class="page-title">学长去向</h1>
        <p class="page-subtitle">查看校友就业去向，管理员可进入维护页面。</p>
      </div>
      @if (auth.hasRole('admin')) {
        <a class="btn btn-primary" routerLink="/alumni/manage">管理数据</a>
      }
    </section>

    <section class="card toolbar">
      <input class="control" [(ngModel)]="keyword" (ngModelChange)="load()" placeholder="搜索姓名、专业、公司、城市" />
    </section>

    @if (loading) {
      <div class="status">正在加载学长去向...</div>
    } @else if (records.length === 0) {
      <div class="status">暂无匹配记录</div>
    } @else {
      <section class="grid grid-3">
        @for (record of records; track record.id) {
          <article class="card alumni-card">
            <span class="badge">{{ record.graduation_year || '毕业年份未填' }}</span>
            <h2>{{ record.name }}</h2>
            <p class="muted">{{ record.major || '专业未填' }}</p>
            <strong>{{ record.company }}</strong>
            <p>{{ record.position || '职位未填' }} · {{ record.location || '地点未填' }}</p>
            <p class="salary">{{ record.salary_range || '薪资未填' }}</p>
            <p class="muted">{{ record.description || '暂无经验说明' }}</p>
          </article>
        }
      </section>
    }
  `,
  styles: `
    .alumni-card { display: grid; gap: 8px; }
    .alumni-card h2 { margin: 0; }
    .salary { color: var(--success); font-weight: 800; }
  `,
})
export class AlumniPage implements OnInit {
  records: AlumniRecord[] = [];
  keyword = '';
  loading = false;

  constructor(
    readonly auth: AuthService,
    private readonly alumni: AlumniService,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.alumni.list({ keyword: this.keyword }).subscribe({
      next: (response) => {
        this.records = response.data.alumni;
        this.loading = false;
      },
      error: () => {
        this.records = [];
        this.loading = false;
      },
    });
  }
}
