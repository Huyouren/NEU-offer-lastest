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
    <section class="alumni-hero">
      <div>
        <span class="badge">ALUMNI MAP</span>
        <h1 class="page-title">学长去向</h1>
        <p class="page-subtitle">把校友公司、城市、职位和经验沉淀成可搜索的就业路径库。</p>
      </div>
      <div class="alumni-stats">
        <span><strong>{{ records.length }}</strong> 条去向</span>
        <span><strong>{{ companyCount() }}</strong> 家公司</span>
      </div>
      @if (auth.hasRole('admin')) {
        <a class="btn btn-primary" routerLink="/alumni/manage">管理数据</a>
      }
    </section>

    <section class="card alumni-search">
      <label>
        <span>搜索校友路径</span>
        <input class="control" [(ngModel)]="keyword" (ngModelChange)="load()" placeholder="搜索姓名、专业、公司、城市" />
      </label>
    </section>

    @if (loading) {
      <div class="status">正在加载学长去向...</div>
    } @else if (records.length === 0) {
      <div class="status">暂无匹配记录</div>
    } @else {
      <section class="alumni-grid">
        @for (record of records; track record.id) {
          <article class="card alumni-card">
            <div class="alumni-top">
              <span class="alumni-avatar">{{ record.name.slice(0, 1) }}</span>
              <div>
                <span class="badge">{{ record.graduation_year || '毕业年份未填' }}</span>
                <h2>{{ record.name }}</h2>
                <p class="muted">{{ record.major || '专业未填' }}</p>
              </div>
            </div>
            <div class="destination">
              <strong>{{ record.company }}</strong>
              <span>{{ record.position || '职位未填' }} · {{ record.location || '地点未填' }}</span>
            </div>
            <p class="salary">{{ record.salary_range || '薪资未填' }}</p>
            <p class="muted story">{{ record.description || '暂无经验说明' }}</p>
          </article>
        }
      </section>
    }
  `,
  styles: `
    .alumni-hero { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 16px; align-items: end; margin-bottom: 18px; padding: 24px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); box-shadow: var(--shadow-soft); }
    .alumni-stats { display: flex; gap: 10px; }
    .alumni-stats span { display: grid; min-width: 96px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-soft); color: var(--muted); font-size: 12px; }
    .alumni-stats strong { color: var(--text); font-size: 20px; }
    .alumni-search { margin-bottom: 16px; }
    .alumni-search label { display: grid; gap: 7px; color: var(--muted); font-size: 12px; font-weight: 850; }
    .alumni-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
    .alumni-card { display: grid; gap: 14px; overflow: hidden; transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease; }
    .alumni-card:hover { transform: translateY(-2px); border-color: rgba(31, 94, 255, .24); box-shadow: var(--shadow); }
    .alumni-top { display: flex; gap: 12px; align-items: start; }
    .alumni-avatar { display: grid; width: 48px; height: 48px; flex: 0 0 auto; place-items: center; border-radius: 8px; background: linear-gradient(135deg, #111827, var(--primary)); color: #fff; font-weight: 900; }
    .alumni-card h2 { margin: 8px 0 2px; }
    .destination { display: grid; gap: 4px; padding: 14px; border: 1px solid var(--line-soft); border-radius: 8px; background: var(--surface-soft); }
    .destination strong { font-size: 17px; }
    .destination span { color: var(--muted); }
    .salary { color: var(--success); font-weight: 850; }
    .story { margin: 0; line-height: 1.75; }
    @media (max-width: 980px) { .alumni-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 720px) { .alumni-hero, .alumni-grid { grid-template-columns: 1fr; } .alumni-stats { flex-wrap: wrap; } }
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

  companyCount(): number {
    return new Set(this.records.map((record) => record.company).filter(Boolean)).size;
  }
}
