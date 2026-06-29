import { Component, Input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { StudentFavoriteItem, StudentInteractionService } from '../services/student-interaction.service';

@Component({
  selector: 'app-my-favorites-page',
  imports: [RouterLink, RouterLinkActive],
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
            <span class="badge">SAVED LIBRARY</span>
            <h1>把重要机会先收好，再做选择</h1>
            <p>收藏的岗位、资源与校友会沉淀在这里。岗位可以直接转为投递，资料可以生成下载文件。</p>
            <div class="personal-hero-actions">
              <a class="primary" routerLink="/student/jobs">继续发现</a>
              <button type="button" (click)="downloadFavorites()">下载收藏清单</button>
            </div>
          </div>
          <div class="personal-kpis">
            <span><strong>{{ count('岗位') }}</strong>岗位</span>
            <span><strong>{{ count('资源') }}</strong>资源</span>
            <span><strong>{{ count('校友') }}</strong>校友</span>
          </div>
        </section>

        @if (message) {
          <div class="personal-toast">{{ message }}</div>
        }

        <section class="personal-card">
          <div class="personal-card-head">
            <div>
              <h2>收藏列表</h2>
              <small>保留你稍后要比较、下载或联系的内容</small>
            </div>
            <div class="personal-toolbar">
              @for (tab of filters; track tab) {
                <button type="button" [class.primary]="filter === tab" (click)="filter = tab">{{ tab }}</button>
              }
            </div>
          </div>

          <div class="personal-list">
            @for (item of filteredFavorites(); track item.id) {
              <article class="personal-row">
                <div>
                  <h3>{{ item.title }}</h3>
                  <p>{{ item.source }} · {{ item.meta }} · 收藏于 {{ item.savedAt }}</p>
                  <div class="personal-tags">
                    <span class="personal-pill" [class.green]="item.type === '岗位'" [class.orange]="item.type === '资源'">{{ item.type }}</span>
                    @for (tag of item.tags; track tag) {
                      <em>{{ tag }}</em>
                    }
                  </div>
                </div>
                <div class="personal-progress">
                  <strong>{{ item.fit }}%</strong>
                  <i><b [style.width.%]="item.fit"></b></i>
                  <small>匹配度</small>
                  <div class="personal-actions">
                    @if (item.type === '岗位') {
                      <button type="button" class="primary" (click)="apply(item)">立即投递</button>
                    } @else if (item.type === '资源') {
                      <button type="button" class="primary" (click)="download(item)">下载</button>
                    } @else {
                      <a class="primary" routerLink="/student/referrals">去联系</a>
                    }
                    <button type="button" (click)="remove(item)">取消收藏</button>
                  </div>
                </div>
              </article>
            } @empty {
              <article class="personal-row">
                <div>
                  <h3>当前没有收藏内容</h3>
                  <p>去岗位推荐、资源库或校友直推中收藏内容后，会自动出现在这里。</p>
                </div>
                <a class="primary" routerLink="/student/jobs">去收藏</a>
              </article>
            }
          </div>
        </section>
      </main>
    </section>
  `,
})
export class MyFavoritesPage {
  @Input() embedded = false;
  readonly filters = ['全部', '岗位', '资源', '校友'];
  filter = '全部';
  message = '';
  favorites: StudentFavoriteItem[] = [];

  constructor(private readonly interactions: StudentInteractionService) {
    this.favorites = this.interactions.favorites();
  }

  filteredFavorites(): StudentFavoriteItem[] {
    if (this.filter === '全部') {
      return this.favorites;
    }
    return this.favorites.filter((item) => item.type === this.filter);
  }

  count(type: StudentFavoriteItem['type']): number {
    return this.favorites.filter((item) => item.type === type).length;
  }

  apply(item: StudentFavoriteItem): void {
    const application = this.interactions.addApplicationFromFavorite(item);
    this.message = `已将「${application.company} · ${application.title}」加入我的投递`;
  }

  download(item: StudentFavoriteItem): void {
    const content = [
      'NeuOffer 收藏资源',
      `标题：${item.title}`,
      `来源：${item.source}`,
      `说明：${item.meta}`,
      `标签：${item.tags.join(' / ')}`,
      `生成时间：${new Date().toLocaleString()}`,
    ].join('\n');
    const fileName = this.interactions.downloadTextFile(item.title, content);
    this.message = `已下载 ${fileName}`;
  }

  remove(item: StudentFavoriteItem): void {
    this.favorites = this.favorites.filter((favorite) => favorite.id !== item.id);
    this.interactions.saveFavorites(this.favorites);
    this.message = `已取消收藏「${item.title}」`;
  }

  downloadFavorites(): void {
    const content = this.favorites.map((item, index) => `${index + 1}. [${item.type}] ${item.title} - ${item.source} - ${item.meta}`).join('\n');
    const fileName = this.interactions.downloadTextFile('我的收藏清单', content || '暂无收藏内容');
    this.message = `已生成并下载 ${fileName}`;
  }
}
