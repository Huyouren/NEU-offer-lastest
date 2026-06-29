import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { Job } from '../models/job.model';
import { JobsService } from '../services/jobs.service';
import { AiService } from '../services/ai.service';
import { MyFavoritesPage } from './my-favorites.page';
import { MyResumePage } from './my-resume.page';
import { MyWorkPage } from './my-work.page';
import { StudentSettingsPage } from './student-settings.page';

type StudentView = 'home' | 'jobs' | 'assistant' | 'resources' | 'referrals' | 'community' | 'growth';
type StudentModuleView = Exclude<StudentView, 'home'>;
type StudentNavIcon = 'home' | 'jobs' | 'assistant' | 'resources' | 'referrals' | 'community' | 'growth';
type PersonalPanel = 'profile' | 'work' | 'favorites' | 'resume' | 'settings';
type Tone = 'blue' | 'purple' | 'green' | 'orange' | 'cyan';
type JobFilterKey = 'city' | 'industry' | 'jobType' | 'recruitment' | 'salary' | 'degree';
type ApplyDrawerStage = 'confirm' | 'submitting' | 'success' | 'resume-incomplete';
type ApplyCheckTone = 'ok' | 'info' | 'warn';

interface JobFilterConfig {
  key: JobFilterKey;
  label: string;
  options: string[];
}

interface ApplyCheckItem {
  tone: ApplyCheckTone;
  label: string;
  value: string;
}

interface ApplyMaterialItem {
  key: string;
  label: string;
  hint: string;
}

interface ApplyProgressItem {
  label: string;
  text: string;
}

interface ResumeSummary {
  fileName: string;
  updatedAt: string;
  completeness: number;
}

interface StudentNavItem {
  label: string;
  link: string;
  icon: StudentNavIcon;
  description: string;
}

interface TopNavItem {
  label: string;
  link: string;
}

interface StudentMetric {
  label: string;
  value: string;
  hint: string;
  tone: Tone;
  icon: string;
  link: string;
}

interface StudentAction {
  title: string;
  detail: string;
  link: string;
  cta: string;
  done?: boolean;
  progress?: string;
}

interface RecommendedOpportunity {
  id?: number;
  title: string;
  company: string;
  location: string;
  salary: string;
  tags: string[];
  logo: string;
  logoPath?: string;
  coverPath?: string;
  fit: number;
  publish: string;
  companyType: string;
  jobType?: string;
  degree?: string;
  description?: string;
  requirements?: string;
  responsibilities?: string[];
  benefits?: string[];
  applied?: boolean;
  applicationStatus?: string;
  coverLetter?: string;
}

interface ResourceItem {
  title: string;
  type: 'PDF' | 'DOC' | 'PPT' | 'XLS' | 'NEW';
}

interface ResourceCard extends ResourceItem {
  detail: string;
  date: string;
  downloads: string;
  tags: string[];
  image?: string;
  action: string;
}

interface AlumniCard {
  id?: number;
  name: string;
  company: string;
  role: string;
  location: string;
  year: string;
  major?: string;
  city?: string;
  experience?: string;
  status?: string;
  direction?: string;
  reason?: string;
  education?: string;
  workHistory?: string[];
  projects?: string[];
  strengths?: string[];
  helpTypes?: string[];
  jobs?: AlumniReferralJob[];
  communication?: AlumniCommunicationRecord;
  tags: string[];
  openJobs: number;
  avatar?: string;
  active?: boolean;
  referralApplied?: boolean;
  communicationScheduled?: boolean;
  favorite?: boolean;
}

interface AlumniReferralJob {
  title: string;
  company: string;
  city: string;
  type: string;
  match: number;
}

interface AlumniCommunicationRecord {
  status: string;
  time: string;
  note: string;
}

interface ReferralFilterState {
  industry: string;
  company: string;
  city: string;
  year: string;
  availability: string;
}

interface ReferralProgressRecord {
  id: number;
  job: string;
  alumni: string;
  company: string;
  status: string;
  updatedAt: string;
  note: string;
}

interface ReferralApplyDraft {
  jobTitle: string;
  resume: string;
  note: string;
  allowContact: boolean;
}

interface CommunicationDraft {
  topic: string;
  method: string;
  date: string;
  time: string;
  questions: string;
  remind: boolean;
}

interface ReferralEvent {
  title: string;
  time: string;
  detail: string;
  status: string;
  signed?: boolean;
}

interface CommunityPost {
  title: string;
  excerpt: string;
  author: string;
  meta: string;
  tags: string[];
  heat: number;
  replies: number;
  helpful: number;
  body?: string;
  type?: 'question' | 'experience';
  category?: string;
  replyList?: CommunityReply[];
  isNew?: boolean;
}

interface CommunityReply {
  id: number;
  avatar: string;
  name: string;
  identity: string;
  content: string;
  likes: number;
  featured?: boolean;
  liked?: boolean;
}

interface ModuleStat {
  label: string;
  value: string;
  hint: string;
  tone: 'blue' | 'purple' | 'green' | 'orange';
}

interface ModuleListItem {
  title: string;
  subtitle: string;
  detail: string;
  meta: string;
  tags: string[];
  score?: string;
  action: string;
}

interface ModuleSideItem {
  title: string;
  detail: string;
  value: string;
}

interface StudentModule {
  view: StudentModuleView;
  step: string;
  label: string;
  title: string;
  subtitle: string;
  queryPlaceholder: string;
  visualTitle: string;
  visualText: string;
  tabs: string[];
  stats: ModuleStat[];
  listTitle: string;
  listCta: string;
  items: ModuleListItem[];
  sideTitle: string;
  sideItems: ModuleSideItem[];
  accentTitle: string;
  accentText: string;
  accentCta: string;
  accentLink: string;
}

interface AssistantChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
}

@Component({
  selector: 'app-student-home-page',
  imports: [FormsModule, RouterLink, RouterLinkActive, MyWorkPage, MyFavoritesPage, MyResumePage, StudentSettingsPage],
  template: `
    <section class="student-console">
      <aside class="console-sidebar">
        <a class="console-brand" routerLink="/student" aria-label="NeuOffer 学生端首页">
          <span class="brand-mark">N</span>
          <span>
            <strong>NeuOffer</strong>
            <small>东北大学就业服务平台</small>
          </span>
        </a>

        <nav class="console-nav" aria-label="学生端导航">
          @for (item of navItems; track item.link) {
            <a
              [routerLink]="item.link"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: item.link === '/student' }"
            >
              <span class="nav-icon" [class]="item.icon"></span>
              <span class="nav-copy">
                <strong>{{ item.label }}</strong>
                <small>{{ item.description }}</small>
              </span>
            </a>
          }
        </nav>

        <div class="sidebar-divider"></div>

        <nav class="mini-nav" aria-label="个人快捷入口">
          <button type="button" [class.active]="personalPanel === 'work'" (click)="openPersonalPanel('work')"><span class="mini-icon bookmark"></span>我的投递</button>
          <button type="button" [class.active]="personalPanel === 'favorites'" (click)="openPersonalPanel('favorites')"><span class="mini-icon star"></span>我的收藏</button>
          <button type="button" [class.active]="personalPanel === 'resume'" (click)="openPersonalPanel('resume')"><span class="mini-icon file"></span>我的简历</button>
          <button type="button" [class.active]="personalPanel === 'settings'" (click)="openPersonalPanel('settings')"><span class="mini-icon gear"></span>设置中心</button>
        </nav>

        <section class="resume-widget">
          <div>
            <strong>AI 简历优化</strong>
            <span>一键提升简历竞争力</span>
          </div>
          <button type="button" (click)="pushActivity('已打开 AI 简历优化体验')">立即体验</button>
          <img src="/student-assets/ai-career-cockpit.svg" alt="AI 简历优化素材" />
        </section>
      </aside>

      <main class="console-main">
        <header class="console-topbar">
          <nav class="top-tabs" aria-label="学生端顶部导航">
            @for (item of topNavItems; track item.link) {
              <a
                [routerLink]="item.link"
                routerLinkActive="active"
                [routerLinkActiveOptions]="{ exact: item.link === '/student' }"
              >
                {{ item.label }}
              </a>
            }
          </nav>

          <form class="search-box" (ngSubmit)="searchJobs()">
            <span aria-hidden="true"></span>
            <input name="keyword" [(ngModel)]="keyword" [placeholder]="searchPlaceholder()" />
          </form>

          <button class="notify-button" type="button" aria-label="消息通知" (click)="pushActivity('你有 8 条求职消息待查看')">
            <span>8</span>
          </button>

          <div class="user-menu-zone" (mouseenter)="openUserMenu()" (mouseleave)="queueCloseUserMenu()">
            <button
              class="profile-menu"
              type="button"
              aria-haspopup="menu"
              [attr.aria-expanded]="isUserMenuOpen"
              aria-label="用户中心菜单"
              (click)="toggleUserMenu($event)"
            >
              <i><img src="/student-assets/avatar-zhang.png" alt="" /></i>
              <span>
                <strong>{{ displayName() }}</strong>
                <small>{{ studentMeta() }}</small>
              </span>
            </button>

            <div class="user-menu-card" [class.open]="isUserMenuOpen" role="menu" aria-label="用户中心快捷菜单">
              <section class="user-menu-head">
                <i><img src="/student-assets/avatar-zhang.png" alt="" /></i>
                <div>
                  <strong>{{ displayName() }}</strong>
                  <small>{{ studentMeta() }}</small>
                  <em>账号状态：学生端</em>
                </div>
              </section>

              <nav class="user-menu-actions">
                <a routerLink="/student/profile" role="menuitem" (click)="closeUserMenu()"><span class="menu-icon user"></span>个人中心</a>
                <a routerLink="/student/settings" role="menuitem" (click)="closeUserMenu()"><span class="menu-icon settings"></span>设置中心</a>
                <a routerLink="/student/applications" role="menuitem" (click)="closeUserMenu()"><span class="menu-icon applications"></span>我的投递</a>
                <a routerLink="/student/resume" role="menuitem" (click)="closeUserMenu()"><span class="menu-icon resume"></span>我的简历</a>
              </nav>

              <div class="user-menu-divider"></div>

              <button class="user-menu-logout" type="button" role="menuitem" (click)="askLogout($event)">
                <span class="menu-icon logout"></span>退出登录
              </button>
            </div>
          </div>
        </header>

        @if (showLogoutConfirm) {
          <div class="logout-confirm-backdrop" (click)="cancelLogout()">
            <section class="logout-confirm" role="dialog" aria-modal="true" aria-labelledby="logout-title" (click)="$event.stopPropagation()">
              <div class="logout-confirm-icon">
                <span class="menu-icon logout"></span>
              </div>
              <h2 id="logout-title">确认退出登录？</h2>
              <p>退出后需要重新登录才能继续使用 NeuOffer。</p>
              <footer>
                <button type="button" (click)="cancelLogout()">取消</button>
                <button class="danger" type="button" (click)="confirmLogout()">确认退出</button>
              </footer>
            </section>
          </div>
        }

        @if (personalPanel) {
          <section class="student-personal-stage">
            <div class="personal-stage-head">
              <button type="button" (click)="closePersonalPanel()">返回学生首页</button>
              <strong>{{ personalPanelTitle() }}</strong>
              <small>中间区域显示</small>
            </div>
            @switch (personalPanel) {
              @case ('profile') {
                <section class="profile-overview-panel">
                  <div class="profile-overview-head">
                    <i><img src="/student-assets/avatar-zhang.png" alt="" /></i>
                    <div>
                      <strong>{{ displayName() }}</strong>
                      <small>{{ studentMeta() }}</small>
                      <em>账号状态：学生端</em>
                    </div>
                  </div>
                  <div class="profile-overview-grid">
                    <article>
                      <span>求职画像</span>
                      <strong>72%</strong>
                      <small>建议继续补齐项目经历</small>
                    </article>
                    <article>
                      <span>简历完整度</span>
                      <strong>83%</strong>
                      <small>已同步到我的简历</small>
                    </article>
                    <article>
                      <span>投递进度</span>
                      <strong>28</strong>
                      <small>含 {{ pendingApplyCount }} 个待跟进</small>
                    </article>
                  </div>
                </section>
              }
              @case ('work') {
                <app-my-work-page [embedded]="true" />
              }
              @case ('favorites') {
                <app-my-favorites-page [embedded]="true" />
              }
              @case ('resume') {
                <app-my-resume-page [embedded]="true" />
              }
              @case ('settings') {
                <app-student-settings-page [embedded]="true" />
              }
            }
          </section>
        } @else {
        @switch (activeView()) {
          @case ('home') {
            <section class="student-dashboard">
              <div class="main-lane">
                <section class="photo-hero home-hero">
                  <div class="hero-content">
                    <h1>{{ displayName() }}，上午好！👋<br />今天继续推进你的 Offer 之路</h1>
                    <p>学生端聚焦岗位机会、能力提升与资源支持，帮助你高效拿到心仪 Offer。</p>
                    <div class="hero-actions">
                      <a routerLink="/student/jobs">继续探索机会</a>
                      <button class="resume-progress-cta" type="button" (click)="pushActivity('已打开简历完善流程')">
                        <strong>完善简历</strong><small>简历完整度</small><span>83%</span><i><b style="width: 83%"></b></i>
                      </button>
                    </div>
                  </div>
                </section>

                <section class="metric-row home-metrics" aria-label="学生首页数据">
                  @for (metric of metrics; track metric.label) {
                    <a class="metric-card" [class]="metric.tone" [routerLink]="metric.link">
                      <span>{{ metric.icon }}</span>
                      <div>
                        <small>{{ metric.label }}</small>
                        <strong>{{ metric.value }}</strong>
                        <em>{{ metric.hint }}</em>
                      </div>
                    </a>
                  }
                </section>

                <section class="panel-card">
                  <div class="panel-head">
                    <h2>高匹配岗位推荐</h2>
                    <a routerLink="/student/jobs">查看更多</a>
                  </div>
                  <div class="opportunity-strip">
                    @for (job of opportunities; track job.title) {
                      <article class="opportunity-card">
                        <div class="opportunity-cover">
                          <img [src]="job.coverPath || '/student-assets/job-covers/backend-cloud.png'" alt="" />
                          <span class="logo-box">
                            @if (job.logoPath) {
                              <img [src]="job.logoPath" [alt]="job.company + '商标'" />
                            } @else {
                              {{ job.logo }}
                            }
                          </span>
                        </div>
                        <strong>{{ job.company }}</strong>
                        <span>{{ job.title }}</span>
                        <div class="tag-line">
                          @for (tag of job.tags.slice(0, 3); track tag) {
                            <em>{{ tag }}</em>
                          }
                        </div>
                        <small>{{ job.fit }}% 匹配</small>
                      </article>
                    }
                  </div>
                </section>

                <section class="lower-grid">
                  <section class="panel-card task-card">
                    <div class="panel-head">
                      <h2>成长任务</h2>
                      <button type="button" (click)="selectWeekFilter()">查看全部</button>
                    </div>
                    <div class="task-list">
                      @for (action of actions; track action.title) {
                        <a [routerLink]="action.link" class="task-item">
                          <span [class.done]="action.done"></span>
                          <div>
                            <strong>{{ action.title }}</strong>
                            <small>{{ action.detail }}</small>
                          </div>
                          <em>{{ action.progress || action.cta }}</em>
                        </a>
                      }
                    </div>
                  </section>

                  <section class="consult-card">
                    <img src="/student-assets/job-covers/product-interview.png" alt="职业咨询素材" />
                    <div>
                      <h2>预约职业咨询</h2>
                      <p>1V1 与专家或校友深度交流，获取个性化建议。</p>
                      <a routerLink="/student/resources">立即预约</a>
                    </div>
                  </section>
                </section>
              </div>

              <aside class="right-lane">
                <section class="panel-card readiness-card">
                  <div class="panel-head">
                    <h2>求职准备度</h2>
                    <button type="button" (click)="pushActivity('已查看准备度提升建议')">查看提升建议</button>
                  </div>
                  <div class="score-layout">
                    <div class="score-ring">
                      <strong>82</strong>
                      <span>优秀</span>
                      <small>超过 80% 的同学</small>
                    </div>
                    <div class="score-bars">
                      @for (bar of readinessBars; track bar.label) {
                        <label>
                          <span>{{ bar.label }}</span>
                          <i><b [style.width.%]="bar.value"></b></i>
                          <em>{{ bar.text }}</em>
                        </label>
                      }
                    </div>
                  </div>
                  <p>建议：补充 1 个核心项目，完善技术栈描述。</p>
                </section>

                <section class="assistant-banner">
                  <div>
                    <span>AI</span>
                    <h2>小优助手</h2>
                    <p>你的专属求职助手，随时为你提供帮助。</p>
                    <a routerLink="/student/assistant">开始咨询</a>
                  </div>
                  <img src="/student-assets/robot-cutout.png" alt="小优助手素材" />
                </section>

                <section class="panel-card quick-resource">
                  <div class="panel-head">
                    <h2>资源库</h2>
                    <a routerLink="/student/resources">进入资源库</a>
                  </div>
                  <div class="resource-mini-grid">
                    @for (resource of resourceShortcuts; track resource.title) {
                      <button type="button" (click)="downloadResource(resource)">
                        <span [class]="resource.type.toLowerCase()"></span>
                        <strong>{{ resource.title }}</strong>
                        <small>{{ resource.detail }}</small>
                      </button>
                    }
                  </div>
                </section>

                <section class="panel-card alumni-mini">
                  <div class="panel-head">
                    <h2>校友直推</h2>
                    <a routerLink="/student/referrals">查看更多</a>
                  </div>
                  <article>
                    <span class="avatar"><img src="/student-assets/avatar-li.png" alt="" /></span>
                    <div>
                      <strong>李学长</strong>
                      <small>腾讯 · 产品经理</small>
                      <em>可内推岗位 3 个</em>
                    </div>
                    <button type="button" (click)="pushActivity('已向李学长发送联系请求')">去联系</button>
                  </article>
                </section>

                <section class="panel-card community-mini">
                  <div class="panel-head">
                    <h2>解忧小铺</h2>
                    <a routerLink="/student/community">进入社区</a>
                  </div>
                  <div>
                    <span><strong>1245</strong><small>总问题数</small></span>
                    <span><strong>896</strong><small>回复总数</small></span>
                    <span><strong>8</strong><small>活跃回答者</small></span>
                  </div>
                </section>
              </aside>
            </section>
          }

          @case ('jobs') {
            <section class="page-layout jobs-layout">
              <div class="main-lane">
                <section class="photo-hero jobs-hero">
                  <div class="hero-content">
                    <h1>为你推荐<span class="hero-blue">更合适</span>的岗位</h1>
                    <p>基于你的求职意向、简历与行为数据，智能匹配优质机会。</p>
                    <form class="hero-search" (ngSubmit)="searchJobs()">
                      <span aria-hidden="true"></span>
                      <input name="jobsKeyword" [(ngModel)]="keyword" placeholder="搜索职位、公司或关键词，如：产品经理、字节跳动" />
                      <button type="submit">搜索</button>
                    </form>
                  </div>
                  <div class="filter-row">
                    @for (filter of jobFilterConfigs; track filter.key) {
                      <button type="button" [class.active]="activeJobFilterKey === filter.key" (click)="toggleJobFilter(filter.key)">
                        <small>{{ filter.label }}</small>
                        <strong>{{ jobFilterValue(filter.key) }}</strong>
                      </button>
                    }
                    <button type="button" class="more-filter" [class.active]="showAdvancedJobFilters" (click)="toggleAdvancedJobFilters()">更多筛选</button>
                  </div>
                </section>

                @if (activeJobFilterKey || showAdvancedJobFilters) {
                  <section class="job-filter-panel">
                    @if (activeFilterConfig(); as filter) {
                      <div class="filter-option-group">
                        <strong>{{ filter.label }}</strong>
                        <div>
                          @for (option of filter.options; track option) {
                            <button type="button" [class.active]="jobFiltersState[filter.key] === option" (click)="setJobFilter(filter.key, option)">
                              {{ option }}
                            </button>
                          }
                        </div>
                      </div>
                    }

                    @if (showAdvancedJobFilters) {
                      <div class="advanced-filter-grid">
                        @for (filter of jobFilterConfigs; track filter.key) {
                          <label>
                            <span>{{ filter.label }}</span>
                            <select [name]="filter.key" [ngModel]="jobFiltersState[filter.key]" (ngModelChange)="setJobFilter(filter.key, $event)">
                              @for (option of filter.options; track option) {
                                <option [value]="option">{{ option }}</option>
                              }
                            </select>
                          </label>
                        }
                      </div>
                    }

                    <footer>
                      <span>已筛出 {{ visibleJobs().length }} 个岗位</span>
                      <button type="button" (click)="resetJobFilters()">重置筛选</button>
                    </footer>
                  </section>
                }

                <section class="metric-row">
                  @for (stat of jobStats; track stat.label) {
                    <article class="metric-card" [class]="stat.tone">
                      <span>{{ jobStatIcon(stat) }}</span>
                      <div>
                        <small>{{ stat.label }}</small>
                        <strong>{{ jobStatValue(stat) }}</strong>
                        <em>{{ stat.hint }}</em>
                      </div>
                    </article>
                  }
                </section>

                <section class="panel-card job-board">
                  <div class="panel-head tab-head">
                    <div class="tab-list">
                      @for (tab of modules.jobs.tabs.slice(0, 4); track tab) {
                        <button type="button" [class.active]="isTabActive(modules.jobs, tab)" (click)="selectModuleTab(modules.jobs, tab)">
                          {{ tab }}
                        </button>
                      }
                    </div>
                    <div class="sort-box">共 {{ visibleJobs().length }} 个职位 <button type="button" (click)="cycleJobSort()">{{ jobSort }}</button></div>
                  </div>

                  <div class="job-list">
                    @for (job of visibleJobs(); track job.title) {
                      <article class="job-row">
                        <span class="company-logo">
                          @if (job.logoPath) {
                            <img [src]="job.logoPath" [alt]="job.company + '商标'" />
                          } @else {
                            {{ job.logo }}
                          }
                        </span>
                        <div class="job-company">
                          <strong>{{ job.company }}</strong>
                          <small>{{ job.companyType }}</small>
                          <em>{{ job.location }}</em>
                        </div>
                        <div class="job-info">
                          <strong>{{ job.title }}</strong>
                          <small>{{ job.location }} · 本科及以上 · {{ job.publish }}</small>
                          <div>
                            @for (tag of job.tags; track tag) {
                              <em>{{ tag }}</em>
                            }
                          </div>
                        </div>
                        <div class="job-pay">
                          <strong>{{ job.salary }}</strong>
                          <span>{{ job.fit }}% <small>匹配度</small></span>
                        </div>
                        <div class="job-actions">
                          <button type="button" (click)="openJobDetail(job)">查看详情</button>
                          <button
                            type="button"
                            class="primary"
                            [class.applied]="job.applied"
                            [class.loading]="isJobApplyLoading(job)"
                            [disabled]="isJobApplyLoading(job)"
                            (click)="openJobApply(job)"
                          >
                            @if (isJobApplyLoading(job)) {
                              <span class="button-spinner" aria-hidden="true"></span>
                            }
                            {{ jobApplyButtonText(job) }}
                          </button>
                          <button
                            type="button"
                            class="save-button"
                            [class.saved]="isSavedJob(job.title)"
                            [attr.aria-label]="isSavedJob(job.title) ? '取消收藏岗位' : '收藏岗位'"
                            (click)="toggleSavedJob(job.title)"
                          ></button>
                        </div>
                      </article>
                    } @empty {
                      <article class="job-empty">
                        <strong>没有匹配的岗位</strong>
                        <span>试试放宽城市、薪资或岗位类型条件。</span>
                        <button type="button" (click)="resetJobFilters()">清空筛选</button>
                      </article>
                    }
                  </div>
                </section>

                @if (selectedJob) {
                  <section class="job-detail-panel">
                    <button type="button" class="detail-close" aria-label="关闭岗位详情" (click)="closeJobDetail()">×</button>
                    <div class="job-detail-main">
                      <span class="company-logo large">
                        @if (selectedJob.logoPath) {
                          <img [src]="selectedJob.logoPath" [alt]="selectedJob.company + '商标'" />
                        } @else {
                          {{ selectedJob.logo }}
                        }
                      </span>
                      <div>
                        <small>{{ selectedJob.company }} · {{ selectedJob.location }}</small>
                        <h2>{{ selectedJob.title }}</h2>
                        <p>{{ selectedJob.salary }} · {{ selectedJob.degree || '本科及以上' }} · {{ selectedJob.publish }}</p>
                        <div class="tag-line">
                          @for (tag of selectedJob.tags; track tag) {
                            <em>{{ tag }}</em>
                          }
                        </div>
                      </div>
                      <div class="detail-actions">
                        <strong>{{ selectedJob.fit }}%<small>匹配度</small></strong>
                        <button type="button" [disabled]="isJobApplyLoading(selectedJob)" (click)="openJobApply(selectedJob)">
                          @if (isJobApplyLoading(selectedJob)) {
                            <span class="button-spinner" aria-hidden="true"></span>
                          }
                          {{ jobApplyButtonText(selectedJob) }}
                        </button>
                      </div>
                    </div>

                    <div class="job-detail-grid">
                      <article>
                        <h3>岗位描述</h3>
                        <p>{{ selectedJob.description || '负责业务系统设计、功能研发、数据分析和跨团队协作，参与从需求到上线的完整交付流程。' }}</p>
                      </article>
                      <article>
                        <h3>岗位要求</h3>
                        <p>{{ selectedJob.requirements || '熟悉至少一门主流编程语言，具备良好的问题拆解能力、沟通能力和项目复盘意识。' }}</p>
                      </article>
                      <article>
                        <h3>核心职责</h3>
                        <ul>
                          @for (item of selectedJob.responsibilities || defaultResponsibilities(selectedJob); track item) {
                            <li>{{ item }}</li>
                          }
                        </ul>
                      </article>
                      <article>
                        <h3>岗位亮点</h3>
                        <ul>
                          @for (item of selectedJob.benefits || defaultBenefits(selectedJob); track item) {
                            <li>{{ item }}</li>
                          }
                        </ul>
                      </article>
                    </div>
                  </section>
                }

              </div>

              <aside class="right-lane">
                <section class="panel-card match-card">
                  <div class="panel-head">
                    <h2>岗位匹配分析</h2>
                    <small>更新于 1 小时前</small>
                  </div>
                  <div class="score-layout compact">
                    <div class="score-ring"><strong>82</strong><span>匹配度</span></div>
                    <div class="score-bars">
                      @for (bar of jobMatchBars; track bar.label) {
                        <label>
                          <span>{{ bar.label }}</span>
                          <i><b [style.width.%]="bar.value"></b></i>
                          <em>{{ bar.value }}%</em>
                        </label>
                      }
                    </div>
                  </div>
                  <button type="button" (click)="pushActivity('已跳转到画像完善建议')">去完善</button>
                </section>

                <section class="panel-card suggestion-card">
                  <div class="panel-head">
                    <h2>今日投递建议</h2>
                    <small>基于你的匹配度和竞争情况</small>
                  </div>
                  @for (item of applySuggestions; track item.title) {
                    <article>
                      <span [class]="item.level">{{ item.levelText }}</span>
                      <div>
                        <strong>{{ item.title }}</strong>
                        <small>{{ item.detail }}</small>
                      </div>
                      <button type="button" (click)="pushActivity('已设置「' + item.title + '」为投递优先级')">{{ item.action }}</button>
                    </article>
                  }
                </section>

                <section class="panel-card interview-card">
                  <div class="panel-head">
                    <h2>面试提醒</h2>
                    <a routerLink="/student/growth">日历视图</a>
                  </div>
                  @for (item of interviews; track item.company) {
                    <article>
                      <time>{{ item.day }}<small>{{ item.week }}</small></time>
                      <div>
                        <strong>{{ item.company }}</strong>
                        <small>{{ item.role }} · {{ item.time }}</small>
                      </div>
                      <button type="button" (click)="pushActivity('已打开「' + item.company + '」面试准备')">准备</button>
                    </article>
                  }
                </section>
              </aside>
            </section>

            @if (applyingJob) {
              <div class="apply-drawer-shell" [class.dimmed]="applyDrawerStage !== 'success'" (click)="closeJobApply()">
                <aside class="apply-drawer" role="dialog" aria-modal="true" aria-label="确认投递" (click)="$event.stopPropagation()">
                  <button type="button" class="drawer-close" aria-label="关闭投递抽屉" (click)="closeJobApply()">×</button>

                  @if (applyDrawerStage === 'confirm') {
                    <header class="drawer-head">
                      <span>Apply Flow</span>
                      <h2>确认投递</h2>
                      <p>请确认简历与材料，确认后系统会生成岗位匹配报告并同步给企业 HR。</p>
                    </header>

                    <section class="drawer-job-summary">
                      <div>
                        <small>{{ applyingJob.company }} · {{ applyingJob.location }} · {{ applyingJob.companyType }}</small>
                        <h3>{{ applyingJob.title }}</h3>
                      </div>
                      <strong>{{ applyingJob.fit }}%<small>匹配度</small></strong>
                    </section>

                    <section class="drawer-section">
                      <div class="drawer-section-title">
                        <span>01</span>
                        <h3>选择投递简历</h3>
                      </div>
                      <article class="resume-card">
                        <div class="resume-file-icon">PDF</div>
                        <div>
                          <strong>{{ resumeSummary.fileName }}</strong>
                          <small>更新时间：{{ resumeSummary.updatedAt }}</small>
                          <em>完整度：{{ resumeSummary.completeness }}%</em>
                        </div>
                      </article>
                      <div class="resume-actions">
                        <button type="button" (click)="pushActivity('已打开更换简历面板')">更换简历</button>
                        <button type="button" (click)="pushActivity('正在预览默认简历')">预览简历</button>
                      </div>
                    </section>

                    <section class="drawer-section">
                      <div class="drawer-section-title">
                        <span>02</span>
                        <h3>投递前检查</h3>
                      </div>
                      <div class="apply-check-list">
                        @for (item of applyCheckItems(applyingJob); track item.label) {
                          <article [class]="item.tone">
                            <i aria-hidden="true"></i>
                            <div>
                              <strong>{{ item.label }}</strong>
                              <small>{{ item.value }}</small>
                            </div>
                          </article>
                        }
                      </div>
                    </section>

                    <section class="drawer-section">
                      <div class="drawer-section-title">
                        <span>03</span>
                        <h3>补充材料</h3>
                      </div>
                      <div class="material-grid">
                        @for (material of applyMaterials; track material.key) {
                          <button type="button" [class.uploaded]="isMaterialUploaded(material.key)" (click)="toggleApplyMaterial(material.key)">
                            <strong>{{ material.label }}</strong>
                            <small>{{ isMaterialUploaded(material.key) ? '已选择材料' : material.hint }}</small>
                          </button>
                        }
                      </div>
                    </section>
                  } @else if (applyDrawerStage === 'submitting') {
                    <section class="drawer-progress-state">
                      <span class="pulse-orbit" aria-hidden="true"></span>
                      <h2>正在处理投递</h2>
                      <p>{{ applyProgressItems[applyProgressStep]?.text || '正在同步投递状态' }}</p>
                      <div class="apply-progress-track">
                        @for (step of applyProgressItems; track step.label; let index = $index) {
                          <article [class.active]="index <= applyProgressStep">
                            <span>{{ index + 1 }}</span>
                            <strong>{{ step.label }}</strong>
                          </article>
                        }
                      </div>
                    </section>
                  } @else if (applyDrawerStage === 'success') {
                    <section class="drawer-success-state">
                      <span class="success-mark" aria-hidden="true"></span>
                      <h2>投递成功！</h2>
                      <p>你的简历已投递至：{{ applyingJob.company }}</p>
                      <div class="success-result">
                        <span><strong>岗位</strong><em>{{ applyingJob.title }}</em></span>
                        <span><strong>当前状态</strong><em>{{ applyingJob.applicationStatus || '企业待查看' }}</em></span>
                        <span><strong>预计反馈</strong><em>3–7 个工作日</em></span>
                      </div>
                    </section>
                  } @else {
                    <section class="drawer-resume-warning">
                      <span class="warning-mark" aria-hidden="true">!</span>
                      <h2>简历完整度不足，建议完善后再投递</h2>
                      <p>你仍然可以继续投递，但补齐关键经历会明显提高通过筛选的概率。</p>
                      <div>
                        @for (item of missingResumeItems; track item) {
                          <span>{{ item }}</span>
                        }
                      </div>
                    </section>
                  }

                  <footer class="drawer-actions">
                    @if (applyDrawerStage === 'confirm') {
                      <button type="button" (click)="closeJobApply()">取消</button>
                      <button type="button" class="primary" [disabled]="applySubmitting" (click)="confirmJobApplication()">确认投递</button>
                    } @else if (applyDrawerStage === 'success') {
                      <button type="button" (click)="viewApplicationRecords()">查看投递记录</button>
                      <button type="button" class="primary" (click)="continueBrowsingJobs()">继续浏览岗位</button>
                    } @else if (applyDrawerStage === 'resume-incomplete') {
                      <button type="button" (click)="continueApplyWithIncompleteResume()">继续投递</button>
                      <button type="button" class="primary" (click)="goImproveResume()">去完善简历</button>
                    }
                  </footer>
                </aside>
              </div>
            }
          }

          @case ('assistant') {
            <section class="page-layout assistant-layout">
              <div class="main-lane">
                <section class="photo-hero assistant-hero">
                  <div class="hero-content">
                    <h1>{{ displayName() }}，早上好！👋<br />AI 求职陪伴，懂你所想，助你拿下心仪 Offer</h1>
                    <p>我是小优，你的专属 AI 求职助手，随时为你提供专业建议和全程陪伴。</p>
                    <div class="hero-actions">
                      <button type="button" (click)="clearAssistantChat()">开启新对话</button>
                      <button type="button" class="ghost" (click)="sendPromptToAssistant('请根据我的当前求职画像，换一个新的求职准备话题，并给我 3 个行动建议。')">换个话题</button>
                    </div>
                  </div>
                  <img class="assistant-robot" src="/student-assets/robot-cutout.png" alt="小优助手素材" />
                </section>

                <section class="assistant-tools">
                  @for (tool of assistantTools; track tool.title) {
                    <button type="button" (click)="askAssistantTool(tool.title)">
                      <span [class]="tool.tone"></span>
                      <strong>{{ tool.title }}</strong>
                      <small>{{ tool.detail }}</small>
                    </button>
                  }
                </section>

                <section class="panel-card chat-panel">
                  <div class="panel-head">
                    <h2>与小优对话</h2>
                    <button type="button" (click)="clearAssistantChat()">清空对话</button>
                  </div>
                  <div class="chat-body">
                    @for (message of assistantMessages; track message.id) {
                      @if (message.role === 'user') {
                        <p class="bubble user">{{ message.content }}</p>
                      } @else {
                        <div class="assistant-answer">
                          <span class="bot-avatar"><img src="/student-assets/xiaoyou-assistant-generated.png" alt="" /></span>
                          <article>
                            <strong>小优助手</strong>
                            <p>{{ message.content }}</p>
                          </article>
                        </div>
                      }
                    }
                    @if (assistantLoading) {
                      <div class="assistant-answer loading">
                        <span class="bot-avatar"><img src="/student-assets/xiaoyou-assistant-generated.png" alt="" /></span>
                        <article>
                          <strong>小优助手</strong>
                          <p>正在调用大模型生成回答...</p>
                        </article>
                      </div>
                    }
                    <div class="prompt-row">
                      @for (prompt of assistantPrompts; track prompt) {
                        <button type="button" (click)="sendPromptToAssistant(prompt)">{{ prompt }}</button>
                      }
                    </div>
                  </div>
                  <form class="chat-input" (ngSubmit)="sendAssistantMessage()">
                    <input name="assistantKeyword" [(ngModel)]="assistantInput" placeholder="输入你的问题，Enter 发送，Shift + Enter 换行" />
                    <button type="submit" [disabled]="assistantLoading">{{ assistantLoading ? '生成中' : '发送' }}</button>
                  </form>
                </section>

                <section class="three-panel-row">
                  @for (item of assistantBottomCards; track item.title) {
                    <section class="panel-card list-panel">
                      <div class="panel-head">
                        <h2>{{ item.title }}</h2>
                        <a routerLink="/student/growth">{{ item.link }}</a>
                      </div>
                      @for (row of item.rows; track row.title) {
                        <article>
                          <span [class]="row.tone"></span>
                          <div>
                            <strong>{{ row.title }}</strong>
                            <small>{{ row.detail }}</small>
                          </div>
                          <button type="button" (click)="pushActivity('已处理：' + row.title)">去完成</button>
                        </article>
                      }
                    </section>
                  }
                </section>
              </div>

              <aside class="right-lane">
                <section class="panel-card advice-card">
                  <div class="panel-head"><h2>今日建议</h2></div>
                  <article>
                    <strong>你的简历竞争力有提升空间</strong>
                    <p>建议完成简历优化，可提升通过率。</p>
                    <div><i style="width: 62%"></i><span>62%</span></div>
                    <button type="button" (click)="handleAccentAction(modules.assistant)">立即优化</button>
                  </article>
                  <ul>
                    <li><span class="checked"></span>投递 5 个匹配职位 <em>2/5</em></li>
                    <li><span></span>完成 1 场模拟面试 <em>0/1</em></li>
                    <li><span></span>完善 1 个项目经历 <em>0/1</em></li>
                  </ul>
                </section>

                <section class="panel-card recent-card">
                  <div class="panel-head"><h2>最近使用</h2><a routerLink="/student/growth">查看全部</a></div>
                  @for (item of recentTools; track item.title) {
                    <article>
                      <span [class]="item.tone"></span>
                      <strong>{{ item.title }}</strong>
                      <small>{{ item.time }}</small>
                    </article>
                  }
                </section>

                <section class="panel-card reminder-card">
                  <div class="panel-head"><h2>待办提醒</h2><a routerLink="/student/growth">查看全部</a></div>
                  @for (item of reminders; track item.title) {
                    <article>
                      <span></span>
                      <div>
                        <strong>{{ item.title }}</strong>
                        <small>{{ item.time }}</small>
                      </div>
                    </article>
                  }
                </section>
              </aside>
            </section>
          }

          @case ('resources') {
            <section class="page-layout resources-layout">
              <div class="main-lane">
                <section class="photo-hero resources-hero">
                  <div class="hero-content">
                    <h1>汇聚优质资源，赋能职业成长 ✨</h1>
                    <p>覆盖求职全流程的资料、课程与工具，助你从校园走向理想职场。</p>
                    <form class="hero-search" (ngSubmit)="searchJobs()">
                      <button type="button" [class.active]="resourceScope === '全部'" (click)="setResourceScope('全部')">{{ resourceScope }}</button>
                      <input name="resourceKeyword" [(ngModel)]="keyword" placeholder="搜索资料、课程、工具，如：简历模板、面试技巧、Python课程" />
                      <button type="submit">搜索</button>
                    </form>
                  </div>
                </section>

                <section class="module-tabs wide-tabs">
                  @for (tab of modules.resources.tabs; track tab) {
                    <button type="button" [class.active]="isTabActive(modules.resources, tab)" (click)="selectModuleTab(modules.resources, tab)">
                      {{ tab }}
                    </button>
                  }
                </section>

                <section class="resource-filter">
                  <button type="button" (click)="cycleResourceFormat()">{{ resourceFormat }}</button>
                  <button type="button" (click)="cycleResourceIndustry()">{{ resourceIndustry }}</button>
                  <button type="button" (click)="cycleResourceOrder()">{{ resourceOrder }}</button>
                  <label><input type="checkbox" [checked]="onlySavedResources" (change)="toggleSavedResources()" /> 仅看收藏</label>
                  <span>共 1,258 个资源</span>
                </section>

                <section class="resource-grid" id="student-resource-list">
                  @for (resource of visibleResourceCards(); track resource.title) {
                    <article class="resource-card">
                      <div class="resource-copy">
                        <span [class]="resource.type.toLowerCase()">{{ resource.type }}</span>
                        <div>
                          <h2>{{ resource.title }}</h2>
                          <p>{{ resource.detail }}</p>
                          <div class="tag-line">
                            @for (tag of resource.tags; track tag) {
                              <em>{{ tag }}</em>
                            }
                          </div>
                        </div>
                      </div>
                      @if (resource.image) {
                        <img [src]="resource.image" [alt]="resource.title" />
                      }
                      <footer>
                        <small>{{ resource.date }}</small>
                        <small>{{ resource.downloads }}</small>
                        <button type="button" (click)="downloadResource(resource)">{{ resource.action }}</button>
                      </footer>
                    </article>
                  }
                </section>

                <section class="panel-card course-pack" id="student-course-pack">
                  <div class="panel-head">
                    <h2>精选课程与工具包</h2>
                    <a routerLink="/student/resources">查看更多</a>
                  </div>
                  <div>
                    @for (course of courses; track course.title) {
                      <article>
                        <img [src]="course.image" [alt]="course.title" />
                        <div>
                          <span>{{ course.type }}</span>
                          <strong>{{ course.title }}</strong>
                          <small>{{ course.detail }}</small>
                          <button type="button" (click)="pushActivity('已打开课程：' + course.title)">{{ course.action }}</button>
                        </div>
                      </article>
                    }
                  </div>
                </section>
              </div>

              <aside class="right-lane">
                <section class="panel-card topic-card">
                  <div class="panel-head"><h2>热门专题</h2><a routerLink="/student/resources">查看更多</a></div>
                  @for (topic of topics; track topic.title) {
                    <article>
                      <img [src]="topic.image" alt="" />
                      <div>
                        <strong>{{ topic.title }}</strong>
                        <small>{{ topic.detail }}</small>
                      </div>
                    </article>
                  }
                </section>

                <section class="panel-card rank-card">
                  <div class="panel-head"><h2>本周推荐</h2><button type="button" (click)="pushActivity('已换一批资源推荐')">换一换</button></div>
                  @for (rank of weeklyRanks; track rank.title; let index = $index) {
                    <article>
                      <span>{{ index + 1 }}</span>
                      <div>
                        <strong>{{ rank.title }}</strong>
                        <small>{{ rank.meta }}</small>
                      </div>
                      <button type="button" (click)="downloadResource({ title: rank.title, type: rank.type })">下载</button>
                    </article>
                  }
                </section>

                <section class="panel-card rank-card">
                  <div class="panel-head"><h2>下载排行</h2><a routerLink="/student/resources">查看更多</a></div>
                  @for (rank of downloadRanks; track rank.title; let index = $index) {
                    <article>
                      <span>{{ index + 1 }}</span>
                      <div>
                        <strong>{{ rank.title }}</strong>
                        <small>{{ rank.meta }}</small>
                      </div>
                    </article>
                  }
                </section>
              </aside>
            </section>
          }

          @case ('referrals') {
            <section class="page-layout referrals-layout">
              <div class="main-lane">
                <section class="photo-hero dark-hero referral-hero">
                  <div class="hero-content">
                    <h1>校友直推 · 连接更近的机会</h1>
                    <p>汇聚东大校友力量，获取真实内推机会，让优秀的你被看见。</p>
                    <div class="hero-numbers">
                      <span><strong>2,346+</strong><small>活跃校友</small></span>
                      <span><strong>1,897+</strong><small>可内推岗位</small></span>
                      <span><strong>568</strong><small>本月新增机会</small></span>
                    </div>
                    <form class="hero-search referral-hero-search" (ngSubmit)="searchAlumni()">
                      <input name="referralKeyword" [(ngModel)]="referralSearchKeyword" placeholder="搜索校友姓名、公司或岗位，例如：腾讯、产品经理、后端开发" />
                      <button type="submit" [disabled]="referralActionLoading === 'search'">{{ referralActionLoading === 'search' ? '搜索中...' : '搜索' }}</button>
                    </form>
                    <div class="hero-actions referral-hero-actions">
                      <button type="button" (click)="showAllAlumni()">查看全部校友</button>
                      <button type="button" class="ghost" (click)="goImproveResume()">完善简历</button>
                    </div>
                  </div>
                </section>

                <section class="referral-filter">
                  @for (filter of referralFilterConfigs; track filter.key) {
                    <label>
                      <small>{{ filter.label }}</small>
                      <select [(ngModel)]="referralFiltersState[filter.key]" [name]="'referral-' + filter.key" (ngModelChange)="filterAlumni()">
                        @for (option of filter.options; track option) {
                          <option [value]="option">{{ option }}</option>
                        }
                      </select>
                    </label>
                  }
                  <button type="button" (click)="resetReferralFilters()">重置</button>
                </section>

                <section class="panel-card alumni-list-card">
                  <div class="panel-head">
                    <h2>校友推荐 <small>已找到 {{ filteredAlumni().length }} 位校友</small></h2>
                    <div>
                      <button type="button" [class.active]="referralSort === '默认排序'" (click)="setReferralSort('默认排序')">默认排序</button>
                      <button type="button" [class.active]="referralSort === '活跃优先'" (click)="setReferralSort('活跃优先')">活跃优先</button>
                    </div>
                  </div>
                  <div class="referral-result-bar">
                    <span>已找到 {{ filteredAlumni().length }} 位校友</span>
                    @for (tag of referralAppliedTags(); track tag) {
                      <button type="button" (click)="removeReferralFilterTag(tag)">{{ tag }} ×</button>
                    }
                  </div>
                  @if (filteredAlumni().length) {
                    @for (alumni of filteredAlumni(); track alumni.name) {
                      <article class="alumni-row referral-alumni-card" [class.selected]="selectedReferralAlumni?.name === alumni.name" (click)="openAlumniProfile(alumni)">
                        <button class="avatar alumni-avatar-button" type="button" (click)="openAlumniProfile(alumni); $event.stopPropagation()" [attr.aria-label]="'查看' + alumni.name + '画像'">
                          @if (alumni.avatar) {
                            <img [src]="alumni.avatar" [alt]="alumni.name + '头像'" />
                          } @else {
                            {{ alumni.name.slice(0, 1) }}
                          }
                        </button>
                        <div>
                          <h3>{{ alumni.name }} <em>{{ alumni.status || (alumni.active ? '活跃' : '可沟通') }}</em></h3>
                          <strong>{{ alumni.company }} · {{ alumni.role }}</strong>
                          <small>{{ alumni.major || '计算机科学与技术' }} · {{ alumni.year }} 届</small>
                        </div>
                        <div class="alumni-meta">
                          <span>{{ alumni.city || alumni.location }} · {{ alumni.experience || '3 年工作经验' }}</span>
                          <p>{{ alumni.reason }}</p>
                          <div class="tag-line">
                            @for (tag of visibleAlumniTags(alumni); track tag) {
                              <em>{{ tag }}</em>
                            }
                            @if (alumni.tags.length > 3) {
                              <em>+{{ alumni.tags.length - 3 }}</em>
                            }
                          </div>
                        </div>
                        <div class="alumni-actions">
                          <span>可内推 {{ alumni.openJobs }} 个岗位</span>
                          <button type="button" [disabled]="alumni.referralApplied || referralActionLoading === 'apply-' + alumni.name" (click)="openReferralApply(alumni); $event.stopPropagation()">
                            {{ alumni.referralApplied ? '已申请' : '申请内推' }}
                          </button>
                          <button type="button" class="ghost" [disabled]="alumni.communicationScheduled || referralActionLoading === 'chat-' + alumni.name" (click)="openCommunicationSchedule(alumni); $event.stopPropagation()">
                            {{ alumni.communicationScheduled ? '已预约' : '预约沟通' }}
                          </button>
                          <button type="button" class="more-link" (click)="openAlumniProfile(alumni); $event.stopPropagation()">查看详情</button>
                        </div>
                      </article>
                    }
                  } @else {
                    <section class="empty-state referral-empty">
                      <strong>暂无符合条件的校友</strong>
                      <button type="button" (click)="resetReferralFilters()">重置筛选</button>
                    </section>
                  }
                  <button class="panel-more" type="button" (click)="pushActivity('已加载更多校友')">查看全部校友</button>
                </section>

                <section class="panel-card opportunity-strip-card">
                  <div class="panel-head"><h2>推荐内推机会</h2><a routerLink="/student/jobs">更多机会</a></div>
                  <div class="opportunity-strip compact-strip">
                    @for (job of opportunities.slice(0, 3); track job.title) {
                      <article class="opportunity-card">
                        <span class="logo-box">
                          @if (job.logoPath) {
                            <img [src]="job.logoPath" [alt]="job.company + '商标'" />
                          } @else {
                            {{ job.logo }}
                          }
                        </span>
                        <strong>{{ job.company }}</strong>
                        <span>{{ job.title }}（校友直推）</span>
                        <small>{{ job.salary }}</small>
                      </article>
                    }
                  </div>
                </section>
              </div>

              <aside class="right-lane">
                <section class="panel-card active-alumni">
                  <div class="panel-head"><h2>本周活跃校友</h2><button type="button" (click)="showAllAlumni()">查看更多</button></div>
                  <div>
                    @for (alumni of activeAlumni; track alumni.name) {
                      <article tabindex="0" [title]="alumni.name + ' · ' + alumni.company + ' · ' + alumni.role" (click)="openActiveAlumni(alumni.name)" (keydown.enter)="openActiveAlumni(alumni.name)">
                        <span class="avatar">
                          @if (alumni.avatar) {
                            <img [src]="alumni.avatar" [alt]="alumni.name + '头像'" />
                          } @else {
                            {{ alumni.name.slice(0, 1) }}
                          }
                        </span>
                        <strong>{{ alumni.name }}</strong>
                        <small>{{ alumni.company }} · {{ alumni.role }}</small>
                      </article>
                    }
                  </div>
                </section>

                <section class="panel-card referral-data">
                  <div class="panel-head"><h2>内推成功数据</h2><button type="button" (click)="cycleReferralPeriod()">{{ referralPeriod }}</button></div>
                  <div class="stat-box-row">
                    <span><strong>328</strong><small>内推申请</small><em>+18%</em></span>
                    <span><strong>126</strong><small>进入面试</small><em>+22%</em></span>
                    <span><strong>48</strong><small>成功入职</small><em>+20%</em></span>
                  </div>
                  <h3>近 30 天内推趋势</h3>
                  <svg class="referral-line-chart" viewBox="0 0 360 150" role="img" aria-label="内推数据趋势图">
                    <path class="chart-grid" d="M20 30H340M20 70H340M20 110H340" />
                    <path class="chart-area" d="M20 124L52 102L84 108L116 84L148 62L180 92L212 66L244 80L276 75L308 54L340 32V132H20Z" />
                    <path class="chart-line" d="M20 124L52 102L84 108L116 84L148 62L180 92L212 66L244 80L276 75L308 54L340 32" />
                    <g class="chart-dots">
                      @for (point of referralTrendPoints; track point.label) {
                        <circle [attr.cx]="point.x" [attr.cy]="point.y" r="4">
                          <title>{{ point.label }}</title>
                        </circle>
                      }
                    </g>
                    <g class="chart-labels">
                      <text x="18" y="145">5.01</text>
                      <text x="128" y="145">5.15</text>
                      <text x="252" y="145">5.22</text>
                      <text x="316" y="145">5.29</text>
                    </g>
                  </svg>
                </section>

                <section class="panel-card communication-card">
                  <div class="panel-head"><h2>沟通建议</h2><button type="button" (click)="openCommunicationGuide()">查看更多</button></div>
                  @for (item of communicationTips; track item.title) {
                    <article>
                      <span></span>
                      <div>
                        <strong>{{ item.title }}</strong>
                        <small>{{ item.detail }}</small>
                      </div>
                      <button type="button" (click)="handleCommunicationTip(item.title)">{{ item.action }}</button>
                    </article>
                  }
                </section>

                <section class="panel-card referral-progress-card">
                  <div class="panel-head"><h2>我的内推进度</h2><button type="button" (click)="pushActivity('已刷新内推进度')">刷新</button></div>
                  @for (record of referralProgressRecords; track record.id) {
                    <article>
                      <div>
                        <strong>{{ record.job }}</strong>
                        <small>{{ record.alumni }} · {{ record.company }}</small>
                      </div>
                      <em>{{ record.status }}</em>
                      <span>{{ record.updatedAt }}</span>
                      <button type="button" (click)="openReferralProgress(record)">查看详情</button>
                    </article>
                  }
                </section>

                <section class="panel-card referral-events-card">
                  <div class="panel-head"><h2>校友活动</h2><a routerLink="/student/referrals">查看更多</a></div>
                  @for (event of referralEvents; track event.title) {
                    <article tabindex="0" (click)="openReferralEvent(event)" (keydown.enter)="openReferralEvent(event)">
                      <span></span>
                      <div>
                        <strong>{{ event.title }}</strong>
                        <small>{{ event.time }}</small>
                        <em>{{ event.detail }}</em>
                      </div>
                      <button type="button" (click)="signReferralEvent(event); $event.stopPropagation()">{{ event.signed ? '已报名' : event.status }}</button>
                    </article>
                  }
                </section>
              </aside>
            </section>

            @if (showAlumniProfileSheet && selectedReferralAlumni) {
              <div class="student-drawer-backdrop" (click)="closeReferralSheets()">
                <aside class="student-drawer alumni-profile-sheet" role="dialog" aria-modal="true" aria-labelledby="alumni-profile-title" (click)="$event.stopPropagation()">
                  <header>
                    <div>
                      <small>校友画像</small>
                      <h2 id="alumni-profile-title">{{ selectedReferralAlumni.name }}</h2>
                    </div>
                    <button type="button" (click)="closeReferralSheets()" aria-label="关闭">×</button>
                  </header>
                  <section class="alumni-profile-head">
                    <span class="avatar xl">
                      @if (selectedReferralAlumni.avatar) {
                        <img [src]="selectedReferralAlumni.avatar" [alt]="selectedReferralAlumni.name + '头像'" />
                      } @else {
                        {{ selectedReferralAlumni.name.slice(0, 1) }}
                      }
                    </span>
                    <div>
                      <h3>{{ selectedReferralAlumni.name }} <em>{{ selectedReferralAlumni.status || '活跃' }}</em></h3>
                      <p>{{ selectedReferralAlumni.company }} · {{ selectedReferralAlumni.role }}</p>
                      <small>{{ selectedReferralAlumni.year }} 届 · {{ selectedReferralAlumni.major }} · {{ selectedReferralAlumni.city }}</small>
                      <b>可内推 {{ selectedReferralAlumni.openJobs }} 个岗位</b>
                    </div>
                  </section>
                  <section class="profile-section-grid">
                    <article>
                      <h3>校友经历</h3>
                      <p>{{ selectedReferralAlumni.education }}</p>
                      @for (work of selectedReferralAlumni.workHistory || []; track work) {
                        <span>{{ work }}</span>
                      }
                    </article>
                    <article>
                      <h3>项目经历</h3>
                      @for (project of selectedReferralAlumni.projects || []; track project) {
                        <span>{{ project }}</span>
                      }
                    </article>
                    <article>
                      <h3>擅长方向</h3>
                      <div class="tag-line">
                        @for (tag of selectedReferralAlumni.strengths || []; track tag) {
                          <em>{{ tag }}</em>
                        }
                      </div>
                    </article>
                    <article>
                      <h3>可提供帮助</h3>
                      <div class="tag-line">
                        @for (help of selectedReferralAlumni.helpTypes || []; track help) {
                          <em>{{ help }}</em>
                        }
                      </div>
                    </article>
                  </section>
                  <section class="drawer-job-list">
                    <h3>可内推岗位</h3>
                    @for (job of getMatchedReferralJobs(selectedReferralAlumni); track job.title) {
                      <article>
                        <div>
                          <strong>{{ job.title }}</strong>
                          <small>{{ job.company }} · {{ job.city }} · {{ job.type }}</small>
                        </div>
                        <em>{{ job.match }}% 匹配</em>
                        <button type="button" (click)="openReferralApply(selectedReferralAlumni, job.title)">申请内推</button>
                      </article>
                    }
                  </section>
                  <section class="match-reason-card">
                    <h3>匹配理由</h3>
                    <p>{{ selectedReferralAlumni.reason }}</p>
                  </section>
                  <section class="match-reason-card">
                    <h3>沟通记录</h3>
                    <p>{{ selectedReferralAlumni.communication?.status }} · {{ selectedReferralAlumni.communication?.time }} · {{ selectedReferralAlumni.communication?.note }}</p>
                  </section>
                  <footer>
                    <button type="button" class="primary" (click)="openReferralApply(selectedReferralAlumni)">申请内推</button>
                    <button type="button" (click)="openCommunicationSchedule(selectedReferralAlumni)">预约沟通</button>
                    <button type="button" [class.active]="selectedReferralAlumni.favorite" (click)="toggleFavoriteAlumni(selectedReferralAlumni)">{{ selectedReferralAlumni.favorite ? '已收藏' : '收藏校友' }}</button>
                    <button type="button" (click)="closeReferralSheets()">关闭</button>
                  </footer>
                </aside>
              </div>
            }

            @if (showReferralApplyDialog && selectedReferralAlumni) {
              <div class="modal-backdrop" (click)="closeReferralSheets()">
                <section class="student-modal referral-apply-dialog" role="dialog" aria-modal="true" aria-labelledby="referral-apply-title" (click)="$event.stopPropagation()">
                  <header>
                    <h2 id="referral-apply-title">确认申请内推</h2>
                    <button type="button" (click)="closeReferralSheets()" aria-label="关闭">×</button>
                  </header>
                  <div class="apply-summary">
                    <span>校友：<strong>{{ selectedReferralAlumni.name }}</strong></span>
                    <span>公司：<strong>{{ selectedReferralAlumni.company }}</strong></span>
                    <span>你的简历完整度：<strong>{{ profileCompleteness }}%</strong></span>
                    <span>推荐材料：<strong>默认简历</strong></span>
                  </div>
                  <label><span>选择内推岗位</span><select [(ngModel)]="referralApplyDraft.jobTitle" name="referralJob">
                    <option value="">请选择内推岗位</option>
                    @for (job of getMatchedReferralJobs(selectedReferralAlumni); track job.title) {
                      <option [value]="job.title">{{ job.title }}</option>
                    }
                  </select></label>
                  <label><span>选择简历</span><select [(ngModel)]="referralApplyDraft.resume" name="referralResume"><option>默认简历</option><option>产品岗简历</option><option>技术岗简历</option></select></label>
                  <label><span>内推留言</span><textarea [(ngModel)]="referralApplyDraft.note" name="referralNote" placeholder="简单介绍你的背景、目标岗位和希望获得的帮助。"></textarea></label>
                  <label class="inline-check"><input type="checkbox" [(ngModel)]="referralApplyDraft.allowContact" name="allowContact" />允许校友查看联系方式</label>
                  @if (referralLowResumeWarning) {
                    <div class="status warning">当前简历完整度较低，建议完善后再申请内推。</div>
                  }
                  <footer>
                    <button type="button" (click)="closeReferralSheets()">取消</button>
                    @if (referralLowResumeWarning) {
                      <button type="button" (click)="goImproveResume()">去完善简历</button>
                    }
                    <button type="button" class="primary" [disabled]="referralActionLoading === 'apply-submit'" (click)="applyReferral()">{{ referralActionLoading === 'apply-submit' ? '提交中...' : '确认申请' }}</button>
                  </footer>
                </section>
              </div>
            }

            @if (showCommunicationSheet && selectedReferralAlumni) {
              <div class="student-drawer-backdrop" (click)="closeReferralSheets()">
                <aside class="student-drawer communication-sheet" role="dialog" aria-modal="true" aria-labelledby="communication-title" (click)="$event.stopPropagation()">
                  <header>
                    <div>
                      <small>预约校友沟通</small>
                      <h2 id="communication-title">{{ selectedReferralAlumni.name }}</h2>
                    </div>
                    <button type="button" (click)="closeReferralSheets()" aria-label="关闭">×</button>
                  </header>
                  <div class="schedule-form">
                    <label><span>沟通对象</span><input [value]="selectedReferralAlumni.name + ' · ' + selectedReferralAlumni.company" readonly /></label>
                    <label><span>沟通主题</span><select [(ngModel)]="communicationDraft.topic" name="communicationTopic"><option value="">请选择主题</option><option>岗位了解</option><option>简历建议</option><option>面试经验</option><option>公司文化</option><option>职业规划</option><option>内推流程</option></select></label>
                    <label><span>沟通方式</span><select [(ngModel)]="communicationDraft.method" name="communicationMethod"><option value="">请选择方式</option><option>线上会议</option><option>电话</option><option>微信</option><option>线下</option></select></label>
                    <label><span>预约日期</span><input type="date" [(ngModel)]="communicationDraft.date" name="communicationDate" /></label>
                    <label><span>预约时间</span><input type="time" [(ngModel)]="communicationDraft.time" name="communicationTime" /></label>
                    <label class="full"><span>希望咨询的问题</span><textarea [(ngModel)]="communicationDraft.questions" name="communicationQuestions" placeholder="例如：想了解岗位日常、项目怎么讲、内推材料如何准备。"></textarea></label>
                    <label class="inline-check full"><input type="checkbox" [(ngModel)]="communicationDraft.remind" name="communicationRemind" />发送提醒</label>
                  </div>
                  <footer>
                    <button type="button" (click)="closeReferralSheets()">取消</button>
                    <button type="button" class="primary" [disabled]="referralActionLoading === 'schedule-submit'" (click)="scheduleCommunication()">{{ referralActionLoading === 'schedule-submit' ? '预约中...' : '确认预约' }}</button>
                  </footer>
                </aside>
              </div>
            }

            @if (showCommunicationGuideSheet) {
              <div class="student-drawer-backdrop" (click)="closeReferralSheets()">
                <aside class="student-drawer" role="dialog" aria-modal="true" aria-labelledby="communication-guide-title" (click)="$event.stopPropagation()">
                  <header>
                    <div>
                      <small>沟通指南</small>
                      <h2 id="communication-guide-title">校友沟通准备清单</h2>
                    </div>
                    <button type="button" (click)="closeReferralSheets()" aria-label="关闭">×</button>
                  </header>
                  <section class="guide-list">
                    @for (item of communicationGuideItems(); track item.title) {
                      <article>
                        <strong>{{ item.title }}</strong>
                        <p>{{ item.detail }}</p>
                      </article>
                    }
                  </section>
                </aside>
              </div>
            }

            @if (showReferralProgressSheet && selectedReferralProgress) {
              <div class="modal-backdrop" (click)="closeReferralSheets()">
                <section class="student-modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
                  <header><h2>内推进度详情</h2><button type="button" (click)="closeReferralSheets()" aria-label="关闭">×</button></header>
                  <p>{{ selectedReferralProgress.job }} · {{ selectedReferralProgress.company }}</p>
                  <div class="progress-steps">
                    @for (step of referralProgressSteps(); track step) {
                      <span [class.done]="isReferralStepDone(selectedReferralProgress.status, step)">{{ step }}</span>
                    }
                  </div>
                  <p>{{ selectedReferralProgress.note }}</p>
                  <button type="button" class="primary" (click)="closeReferralSheets()">我知道了</button>
                </section>
              </div>
            }

            @if (showReferralEventDialog && selectedReferralEvent) {
              <div class="modal-backdrop" (click)="closeReferralSheets()">
                <section class="student-modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
                  <header><h2>{{ selectedReferralEvent.title }}</h2><button type="button" (click)="closeReferralSheets()" aria-label="关闭">×</button></header>
                  <p>{{ selectedReferralEvent.time }}</p>
                  <p>{{ selectedReferralEvent.detail }}</p>
                  <footer>
                    <button type="button" (click)="closeReferralSheets()">关闭</button>
                    <button type="button" class="primary" (click)="signReferralEvent(selectedReferralEvent)">{{ selectedReferralEvent.signed ? '已报名' : '报名' }}</button>
                  </footer>
                </section>
              </div>
            }
          }

          @case ('community') {
            <section class="page-layout community-layout">
              <div class="main-lane">
                <section class="photo-hero warm-hero community-hero">
                  <div class="hero-content">
                    <h1>求职路上，你并不孤单 🧡</h1>
                    <p>在这里提问、分享、倾诉与互助。每一次真诚交流，都会让你离理想更近一步。</p>
                    <div class="hero-actions">
                      <button type="button" (click)="handleAccentAction(modules.community)">发起提问</button>
                      <button type="button" class="ghost" (click)="openWriteExperienceSheet()">写经验贴</button>
                    </div>
                  </div>
                </section>

                <section class="module-tabs wide-tabs">
                  @for (tab of modules.community.tabs; track tab) {
                    <button type="button" [class.active]="isTabActive(modules.community, tab)" (click)="selectModuleTab(modules.community, tab)">
                      {{ tab }}
                    </button>
                  }
                </section>

                <section class="panel-card discussion-list">
                  @if (activeHotTopic) {
                    <div class="community-filter-bar">
                      <span>正在查看：{{ activeHotTopic }}</span>
                      <button type="button" (click)="clearHotDiscussionFilter()">清除筛选</button>
                    </div>
                  }
                  <div class="community-list-fade" [class.refreshing]="communityListRefreshing">
                    @for (post of visibleCommunityPosts(); track post.title) {
                    <article
                      class="community-topic-card"
                      [class.new-item]="post.isNew"
                      tabindex="0"
                      (click)="openTopicDetail(post)"
                      (keydown.enter)="openTopicDetail(post)"
                    >
                      <span class="heat-box"><strong>{{ post.heat }}</strong></span>
                      <div>
                        <h2>{{ post.title }}</h2>
                        <p>{{ post.excerpt }}</p>
                        <div class="post-meta">
                          <span>{{ post.author }}</span>
                          <span>{{ post.meta }}</span>
                          @for (tag of post.tags; track tag) {
                            <em>{{ tag }}</em>
                          }
                        </div>
                      </div>
                      <aside>
                        <span>{{ post.replies }}</span>
                        <small>回复</small>
                        <button type="button" (click)="markCommunityHelpful(post, $event)">{{ post.helpful }} 人觉得有帮助</button>
                      </aside>
                    </article>
                  }
                  </div>
                  <button class="panel-more" type="button" (click)="pushActivity('已加载更多讨论')">查看更多讨论</button>
                </section>
              </div>

              <aside class="right-lane">
                <section class="panel-card hot-topic-card">
                  <div class="panel-head"><h2>热门话题</h2><a routerLink="/student/community">查看更多</a></div>
                  @for (topic of hotDiscussions; track topic.title; let index = $index) {
                    <article
                      [class.active]="activeHotTopic === topic.title"
                      tabindex="0"
                      (click)="selectHotDiscussion(topic.title)"
                      (keydown.enter)="selectHotDiscussion(topic.title)"
                    >
                      <span>{{ index + 1 }}</span>
                      <strong>{{ topic.title }}</strong>
                      <small>{{ topic.count }}</small>
                    </article>
                  }
                </section>

                <section class="panel-card mood-card">
                  <div class="panel-head"><h2>情绪温度计</h2><a routerLink="/student/assistant">更多工具</a></div>
                  <p>记录心情，关注自己的情绪状态。</p>
                  <div class="mood-line">
                    @for (mood of moods; track mood; let index = $index) {
                      <button
                        type="button"
                        [class.active]="mood === selectedMood"
                        [style.--mood-index]="index"
                        (click)="selectMood(mood)"
                      >{{ mood }}</button>
                    }
                  </div>
                  <small class="mood-note">最近记录：{{ selectedMood }} · {{ moodRecordedAt }}</small>
                  <button class="outline-wide" type="button" (click)="openMoodDialog()">记录心情</button>
                  @if (moodSuggestion) {
                    <div class="mood-suggestion">{{ moodSuggestion }}</div>
                  }
                  <div class="mood-trend" aria-label="近 7 天情绪趋势">
                    <strong>近 7 天情绪趋势</strong>
                    <div>
                      @for (mood of moodHistory; track $index) {
                        <span [class.current]="mood === selectedMood" [title]="mood"></span>
                      }
                    </div>
                  </div>
                </section>

                <section class="tip-card">
                  <strong>今日小贴士</strong>
                  <p>{{ currentTip() }}</p>
                  <small>来自 NeuOffer 小优</small>
                  <div class="tip-actions">
                    <button type="button" (click)="nextTip()">换一条</button>
                    <button type="button" [class.active]="tipSaved" (click)="toggleTipSaved()">{{ tipSaved ? '已收藏' : '收藏小贴士' }}</button>
                  </div>
                </section>

                <section class="assistant-banner compact-assistant">
                  <div>
                    <h2>小优陪伴你成长</h2>
                    <p>有问题，找小优聊聊吧。</p>
                    <a routerLink="/student/assistant">去和小优聊聊</a>
                  </div>
                  <img src="/student-assets/robot-cutout.png" alt="小优助手素材" />
                </section>
              </aside>
            </section>
          }

          @case ('growth') {
            <section class="page-layout growth-layout">
              <div class="main-lane">
                <section class="photo-hero growth-hero">
                  <div class="hero-content">
                    <h1>成长每一步，都是通往理想 Offer 的阶梯 🚀</h1>
                    <p>清晰认知自我，持续提升能力，系统规划路径，让成长看得见。</p>
                    <div class="stage-card">
                      <small>当前阶段</small>
                      <strong>能力提升期</strong>
                      <i><b style="width: 65%"></b></i>
                      <em>距离目标 65%</em>
                    </div>
                  </div>
                </section>

                <section class="metric-row growth-metrics">
                  @for (metric of growthMetrics; track metric.label) {
                    <article class="metric-card" [class]="metric.tone">
                      <span>{{ metric.icon }}</span>
                      <div>
                        <small>{{ metric.label }}</small>
                        <strong>{{ metric.value }}</strong>
                        <em>{{ metric.hint }}</em>
                      </div>
                    </article>
                  }
                </section>

                <section class="growth-workbench">
                  <section class="panel-card task-card">
                    <div class="panel-head">
                      <h2>本周成长任务</h2>
                      <button type="button" (click)="selectWeekFilter()">查看全部</button>
                    </div>
                    <div class="task-list detailed growth-task-list">
                      @for (action of growthTasks; track action.title) {
                        <a [routerLink]="action.link" class="task-item">
                          <span [attr.data-kind]="action.kind" [class.done]="action.done"></span>
                          <div>
                            <strong><em class="task-badge">{{ action.tag }}</em>{{ action.title }}</strong>
                            <small>{{ action.detail }}</small>
                          </div>
                          <aside>
                            <time>{{ action.date }}</time>
                            <em class="task-status" [class.done]="action.done">{{ action.status }}</em>
                          </aside>
                        </a>
                      }
                    </div>
                    <button class="growth-add-task" type="button" (click)="pushActivity('已打开自定义成长任务编辑')">+ 添加自定义任务</button>
                  </section>

                  <section class="panel-card growth-insight-card">
                    <div class="panel-head tab-head">
                      <div class="insight-tabs">
                        <button type="button" class="active">能力画像</button>
                        <button type="button" (click)="pushActivity('已切换到求职路径视图')">求职路径</button>
                      </div>
                    </div>
                    <div class="growth-insight-body">
                      <div class="radar-card">
                        <div class="radar-visual">
                          <svg viewBox="0 0 220 220" aria-hidden="true">
                            <g class="radar-grid">
                              <polygon points="110,20 188,65 188,155 110,200 32,155 32,65" />
                              <polygon points="110,48 164,79 164,141 110,172 56,141 56,79" />
                              <polygon points="110,76 139,93 139,127 110,144 81,127 81,93" />
                              <line x1="110" y1="20" x2="110" y2="200" />
                              <line x1="32" y1="65" x2="188" y2="155" />
                              <line x1="188" y1="65" x2="32" y2="155" />
                            </g>
                            <polygon class="radar-fill" points="110,42 156,84 166,145 110,168 52,143 62,82" />
                            <polyline class="radar-stroke" points="110,42 156,84 166,145 110,168 52,143 62,82 110,42" />
                            <g class="radar-dots">
                              <circle cx="110" cy="42" r="4" />
                              <circle cx="156" cy="84" r="4" />
                              <circle cx="166" cy="145" r="4" />
                              <circle cx="110" cy="168" r="4" />
                              <circle cx="52" cy="143" r="4" />
                              <circle cx="62" cy="82" r="4" />
                            </g>
                          </svg>
                          <span><strong>76</strong><small>综合能力</small></span>
                          @for (axis of radarAxis; track axis.label) {
                            <em [style.left.%]="axis.x" [style.top.%]="axis.y">{{ axis.label }}<strong>{{ axis.value }}</strong></em>
                          }
                        </div>
                        <div class="radar-legend"><span>我的水平</span><span>同专业平均</span></div>
                      </div>

                      <div class="path-list">
                        @for (step of growthPath; track step.title) {
                          <article [class.done]="step.done" [class.current]="step.current">
                            <span></span>
                            <div>
                              <strong>{{ step.title }}</strong>
                              <small>{{ step.detail }}</small>
                            </div>
                            <em>{{ step.date }}</em>
                          </article>
                        }
                      </div>
                    </div>
                  </section>
                </section>

                <section class="panel-card improvement-card">
                  <div class="panel-head"><h2>能力提升建议</h2><button type="button" (click)="pushActivity('已换一批提升建议')">换一批建议</button></div>
                  <div>
                    @for (item of improvementCards; track item.title) {
                      <article [class]="item.tone">
                        <strong>{{ item.title }}</strong>
                        <p>{{ item.detail }}</p>
                        <button type="button" (click)="pushActivity('已查看建议：' + item.title)">查看建议</button>
                      </article>
                    }
                  </div>
                </section>
              </div>

              <aside class="right-lane">
                <section class="panel-card goal-card">
                  <div class="panel-head"><h2>下一阶段目标</h2><button type="button" (click)="editGoal()">编辑</button></div>
                  <article>
                    <strong>斩获心仪 Offer</strong>
                    <span>65%</span>
                    <p>持续优化求职能力，拿到心仪岗位 Offer。</p>
                  </article>
                  @for (goal of goals; track goal.title) {
                    <label>
                      <span [class.done]="goal.done"></span>
                      <strong>{{ goal.title }}</strong>
                      <i><b [style.width.%]="goal.progress"></b></i>
                      <em>{{ goal.meta }}</em>
                    </label>
                  }
                  <button class="outline-wide" type="button" (click)="pushActivity('已打开目标详情')">查看目标详情</button>
                </section>

                <section class="panel-card badge-card">
                  <div class="panel-head"><h2>成就徽章</h2><a routerLink="/student/growth">查看全部</a></div>
                  <div>
                    @for (badge of badges; track badge.title) {
                      <article>
                        <span></span>
                        <strong>{{ badge.title }}</strong>
                        <small>{{ badge.detail }}</small>
                      </article>
                    }
                  </div>
                </section>

                <section class="panel-card learning-card">
                  <div class="panel-head"><h2>推荐学习动作</h2><button type="button" (click)="rotateLearningActions()">换一批</button></div>
                  @for (course of visibleLearningActions(); track course.title) {
                    <article>
                      <img [src]="course.image" [alt]="course.title" />
                      <div>
                        <strong>{{ course.title }}</strong>
                        <small>{{ course.detail }}</small>
                      </div>
                      <button type="button" (click)="pushActivity('已开始学习：' + course.title)">去学习</button>
                    </article>
                  }
                </section>
              </aside>
            </section>
          }
        }
        }

        @if (activityLog.length) {
          <section class="interaction-dock" aria-label="最近动作">
            <strong>最近动作</strong>
            <div>
              @for (item of activityLog.slice(0, 3); track item) {
                <span>{{ item }}</span>
              }
            </div>
          </section>
        }
      </main>

      @if (selectedCommunityPost; as post) {
        <div class="sheet-backdrop" (click)="closeTopicDetail()"></div>
        <aside class="community-sheet topic-detail-sheet" role="dialog" aria-modal="true" aria-label="话题详情">
          <header class="sheet-header">
            <div>
              <span class="sheet-kicker">{{ post.type === 'experience' ? '经验分享' : '互助问答' }}</span>
              <h2>{{ post.title }}</h2>
              <p>{{ post.author }} · {{ post.meta }}</p>
            </div>
            <button type="button" class="sheet-close" aria-label="关闭话题详情" (click)="closeTopicDetail()">×</button>
          </header>
          <div class="sheet-body topic-detail-body">
            <div class="detail-tags">
              @for (tag of post.tags; track tag) {
                <span>{{ tag }}</span>
              }
            </div>
            <p class="topic-full-text">{{ communityPostBody(post) }}</p>
            <div class="topic-actions">
              <button type="button" [class.active]="isTopicLiked(post)" (click)="toggleTopicLike(post)">{{ isTopicLiked(post) ? '已点赞' : '点赞' }} · {{ post.helpful }}</button>
              <button type="button" [class.active]="isTopicSaved(post)" (click)="toggleTopicFavorite(post)">{{ isTopicSaved(post) ? '已收藏' : '收藏' }}</button>
              <button type="button" (click)="shareTopic(post)">分享</button>
              <button type="button" [class.active]="isTopicEncountered(post)" (click)="toggleTopicEncountered(post)">我也遇到过</button>
            </div>

            <section class="reply-section">
              <div class="sheet-section-title">
                <h3>回复列表</h3>
                <span>{{ topicReplies(post).length }} 条回复</span>
              </div>
              @for (reply of topicReplies(post); track reply.id) {
                <article class="reply-card" [class.featured]="reply.featured">
                  <div class="reply-avatar">{{ reply.avatar }}</div>
                  <div>
                    <header>
                      <strong>{{ reply.name }}</strong>
                      <span>{{ reply.identity }}</span>
                      @if (reply.featured) {
                        <em>高赞回复</em>
                      }
                    </header>
                    <p>{{ reply.content }}</p>
                    <footer>
                      <button type="button" [class.active]="reply.liked" (click)="likeReply(reply)">赞 {{ reply.likes }}</button>
                      <button type="button" (click)="replyTo(reply)">回复</button>
                    </footer>
                  </div>
                </article>
              }
            </section>
          </div>
          <footer class="sheet-footer reply-composer">
            <input name="topicReplyText" [(ngModel)]="topicReplyText" placeholder="写下你的建议或经历..." />
            <button type="button" (click)="submitTopicReply()">回复</button>
          </footer>
        </aside>
      }

      @if (showAskSheet) {
        <div class="sheet-backdrop" (click)="closeAskQuestionSheet()"></div>
        <aside class="community-sheet ask-sheet" role="dialog" aria-modal="true" aria-label="发起提问">
          <form (ngSubmit)="publishQuestion()">
            <header class="sheet-header">
              <div>
                <span class="sheet-kicker">NeuOffer Community</span>
                <h2>发起提问</h2>
              </div>
              <button type="button" class="sheet-close" aria-label="关闭提问抽屉" (click)="closeAskQuestionSheet()">×</button>
            </header>
            <div class="sheet-body sheet-form">
              <label>
                <span>问题标题</span>
                <input name="askTitle" [(ngModel)]="askDraft.title" maxlength="60" placeholder="一句话说明你的求职困惑，例如“投了很多简历没有回复怎么办？”" />
                <small>{{ askDraft.title.length }}/60</small>
              </label>
              <label>
                <span>问题描述</span>
                <textarea name="askDescription" [(ngModel)]="askDraft.description" placeholder="可以补充背景、经历、目前困惑，以及你希望大家帮你解答什么。"></textarea>
              </label>
              <label>
                <span>问题分类</span>
                <select name="askCategory" [(ngModel)]="askDraft.category">
                  @for (category of questionCategories; track category) {
                    <option [value]="category">{{ category }}</option>
                  }
                </select>
              </label>
              <div class="form-block">
                <span>标签</span>
                <div class="tag-picker">
                  @for (tag of questionTags; track tag) {
                    <button type="button" [class.active]="askDraft.tags.includes(tag)" (click)="toggleAskTag(tag)">{{ tag }}</button>
                  }
                </div>
                <div class="inline-add">
                  <input name="askCustomTag" [(ngModel)]="askDraft.customTag" placeholder="手动输入标签" (keydown.enter)="addAskCustomTag($event)" />
                  <button type="button" (click)="addAskCustomTag()">添加</button>
                </div>
              </div>
              <label class="switch-row">
                <span>是否匿名发布</span>
                <button type="button" class="ui-switch" [class.on]="askDraft.anonymous" (click)="askDraft.anonymous = !askDraft.anonymous"><i></i></button>
              </label>
              <label class="switch-row">
                <span>是否需要小优助手先帮我整理问题</span>
                <button type="button" class="ui-switch" [class.on]="askDraft.assist" (click)="askDraft.assist = !askDraft.assist"><i></i></button>
              </label>
            </div>
            <footer class="sheet-footer">
              <button type="button" class="ghost-action" (click)="closeAskQuestionSheet()">取消</button>
              <button type="submit" class="primary-action" [disabled]="askSubmitting">{{ askSubmitting ? '发布中...' : '发布问题' }}</button>
            </footer>
          </form>
        </aside>
      }

      @if (showExperienceSheet) {
        <div class="sheet-backdrop" (click)="closeWriteExperienceSheet()"></div>
        <aside class="community-sheet experience-sheet" role="dialog" aria-modal="true" aria-label="写经验贴">
          <header class="sheet-header">
            <div>
              <span class="sheet-kicker">写经验贴</span>
              <h2>写经验贴</h2>
              <p>把你的真实经历写下来，也许能帮到下一个正在迷茫的同学。</p>
            </div>
            <button type="button" class="sheet-close" aria-label="关闭经验贴抽屉" (click)="closeWriteExperienceSheet()">×</button>
          </header>

          @if (experienceMode === 'success') {
            <div class="sheet-body success-panel">
              <strong>经验贴发布成功！</strong>
              <p>你的复盘已经加入解忧小铺，正在被需要经验的同学看到。</p>
              <div>
                <button type="button" class="primary-action" (click)="viewMyExperience()">查看我的经验贴</button>
                <button type="button" class="ghost-action" (click)="closeWriteExperienceSheet()">返回解忧小铺</button>
              </div>
            </div>
          } @else if (experienceMode === 'preview') {
            <div class="sheet-body preview-panel">
              <span class="sheet-kicker">{{ experienceDraft.type }}</span>
              <h2>{{ experienceDraft.title || '未填写标题' }}</h2>
              <p class="preview-meta">{{ experienceDraft.company || '未填写公司' }} · {{ experienceDraft.role || '未填写岗位' }}</p>
              <div class="detail-tags">
                @for (tag of experienceDraft.tags; track tag) {
                  <span>{{ tag }}</span>
                }
              </div>
              <p class="topic-full-text">{{ experienceDraft.content || '正文内容将在这里预览。' }}</p>
            </div>
            <footer class="sheet-footer">
              <button type="button" class="ghost-action" (click)="experienceMode = 'edit'">返回编辑</button>
              <button type="button" class="primary-action" [disabled]="experienceSubmitting" (click)="publishExperience()">{{ experienceSubmitting ? '发布中...' : '发布经验贴' }}</button>
            </footer>
          } @else {
            <div class="sheet-body sheet-form">
              <label>
                <span>经验贴标题</span>
                <input name="experienceTitle" [(ngModel)]="experienceDraft.title" placeholder="例如“字节跳动产品实习一面复盘：我踩过的 5 个坑”。" />
              </label>
              <label>
                <span>经验类型</span>
                <select name="experienceType" [(ngModel)]="experienceDraft.type">
                  @for (type of experienceTypes; track type) {
                    <option [value]="type">{{ type }}</option>
                  }
                </select>
              </label>
              <div class="sheet-grid-two">
                <label>
                  <span>关联公司</span>
                  <input name="experienceCompany" [(ngModel)]="experienceDraft.company" placeholder="例如 腾讯、字节跳动、美团、比亚迪。" />
                </label>
                <label>
                  <span>关联岗位</span>
                  <input name="experienceRole" [(ngModel)]="experienceDraft.role" placeholder="例如 产品经理、算法工程师、后端开发。" />
                </label>
              </div>
              <label>
                <span>正文编辑区</span>
                <textarea class="experience-editor" name="experienceContent" [(ngModel)]="experienceDraft.content" placeholder="写下你的经历、过程、踩坑点、建议和复盘。"></textarea>
              </label>
              <div class="form-block">
                <span>标签</span>
                <div class="tag-picker">
                  @for (tag of experienceTags; track tag) {
                    <button type="button" [class.active]="experienceDraft.tags.includes(tag)" (click)="toggleExperienceTag(tag)">{{ tag }}</button>
                  }
                </div>
              </div>
              <label class="switch-row">
                <span>是否匿名发布</span>
                <button type="button" class="ui-switch" [class.on]="experienceDraft.anonymous" (click)="experienceDraft.anonymous = !experienceDraft.anonymous"><i></i></button>
              </label>
            </div>
            <footer class="sheet-footer">
              <button type="button" class="ghost-action" (click)="saveExperienceDraft()">保存草稿</button>
              <button type="button" class="ghost-action" (click)="previewExperience()">预览</button>
              <button type="button" class="primary-action" [disabled]="experienceSubmitting" (click)="publishExperience()">{{ experienceSubmitting ? '发布中...' : '发布经验贴' }}</button>
            </footer>
          }
        </aside>
      }

      @if (showMoodDialog) {
        <div class="dialog-backdrop" (click)="closeMoodDialog()"></div>
        <section class="mood-dialog" role="dialog" aria-modal="true" aria-label="记录心情">
          <header>
            <div>
              <span class="sheet-kicker">Mood Check</span>
              <h2>记录心情</h2>
            </div>
            <button type="button" class="sheet-close" aria-label="关闭记录心情弹窗" (click)="closeMoodDialog()">×</button>
          </header>
          <div class="dialog-body">
            <div class="mood-dialog-options">
              @for (mood of moods; track mood) {
                <button type="button" [class.active]="moodDraft.mood === mood" (click)="moodDraft.mood = mood">{{ mood }}</button>
              }
            </div>
            <label>
              <span>一句话记录</span>
              <input name="moodNote" [(ngModel)]="moodDraft.note" placeholder="今天发生了什么，让你有这样的感受？" />
            </label>
            <label class="switch-row">
              <span>是否需要小优建议</span>
              <button type="button" class="ui-switch" [class.on]="moodDraft.assist" (click)="moodDraft.assist = !moodDraft.assist"><i></i></button>
            </label>
          </div>
          <footer>
            <button type="button" class="ghost-action" (click)="closeMoodDialog()">取消</button>
            <button type="button" class="primary-action" (click)="saveMoodRecord()">保存</button>
          </footer>
        </section>
      }

      @if (toastMessage) {
        <div class="action-toast" role="status">{{ toastMessage }}</div>
      }
    </section>
  `,
  styles: `
    :host { display: block; min-height: 100vh; background: #f7f9fd; color: #111827; font-family: Inter, "Microsoft YaHei", "PingFang SC", Arial, sans-serif; }
    a { color: inherit; text-decoration: none; }
    button, input, textarea, select { font: inherit; }
    button { cursor: pointer; }
    .student-console { display: grid; grid-template-columns: 220px minmax(0, 1fr); min-height: 100vh; }
    .console-sidebar { position: sticky; top: 0; display: grid; grid-template-rows: auto auto auto 1fr auto; gap: 16px; height: 100vh; padding: 20px 16px; background: rgba(255, 255, 255, .97); border-right: 1px solid #e8edf7; box-shadow: 14px 0 40px rgba(30, 54, 95, .04); }
    .console-brand { display: flex; align-items: center; gap: 10px; min-height: 42px; }
    .brand-mark { display: grid; width: 38px; height: 38px; place-items: center; border-radius: 9px; background: linear-gradient(145deg, #1264ff, #2f78ff); color: #fff; font-size: 18px; font-weight: 950; box-shadow: 0 14px 26px rgba(22, 99, 255, .25); }
    .console-brand strong { display: block; color: #101828; font-size: 18px; line-height: 1.1; }
    .console-brand small { display: block; margin-top: 2px; color: #71809b; font-size: 12px; font-weight: 700; }
    .console-nav, .mini-nav { display: grid; gap: 8px; }
    .console-nav a { display: grid; grid-template-columns: 26px minmax(0, 1fr) auto; gap: 9px; align-items: center; min-height: 44px; padding: 0 12px; border-radius: 9px; color: #53627d; font-size: 14px; font-weight: 850; transition: .18s ease; }
    .console-nav a:hover, .console-nav a.active { background: #eef4ff; color: #145dff; }
    .console-nav a em { display: grid; min-width: 24px; height: 24px; place-items: center; padding: 0 7px; border-radius: 999px; background: #e8efff; color: #185bff; font-size: 12px; font-style: normal; font-weight: 950; }
    .nav-copy strong { display: block; font-size: 14px; line-height: 1.1; }
    .nav-copy small { display: none; }
    .nav-icon, .mini-icon { position: relative; display: block; width: 21px; height: 21px; color: currentColor; }
    .nav-icon::before, .nav-icon::after, .mini-icon::before, .mini-icon::after { position: absolute; box-sizing: border-box; content: ""; }
    .nav-icon.home::before { left: 3px; top: 8px; width: 15px; height: 11px; border: 2px solid currentColor; border-top: 0; border-radius: 2px; }
    .nav-icon.home::after { left: 3px; top: 3px; width: 15px; height: 15px; border-left: 2px solid currentColor; border-top: 2px solid currentColor; transform: rotate(45deg); border-radius: 2px; }
    .nav-icon.jobs::before { left: 2px; top: 6px; width: 17px; height: 13px; border: 2px solid currentColor; border-radius: 4px; }
    .nav-icon.jobs::after { left: 7px; top: 3px; width: 7px; height: 5px; border: 2px solid currentColor; border-bottom: 0; border-radius: 4px 4px 0 0; }
    .nav-icon.assistant::before { left: 2px; top: 5px; width: 17px; height: 12px; border: 2px solid currentColor; border-radius: 6px; }
    .nav-icon.assistant::after { right: 2px; bottom: 1px; width: 6px; height: 6px; border-left: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: skew(-20deg); }
    .nav-icon.resources::before, .mini-icon.file::before { left: 4px; top: 2px; width: 13px; height: 17px; border: 2px solid currentColor; border-radius: 3px; }
    .nav-icon.resources::after, .mini-icon.file::after { left: 7px; top: 8px; width: 7px; height: 2px; background: currentColor; box-shadow: 0 4px currentColor; }
    .nav-icon.referrals::before { left: 2px; top: 3px; width: 6px; height: 6px; border: 2px solid currentColor; border-radius: 999px; box-shadow: 11px 11px 0 -1px currentColor; }
    .nav-icon.referrals::after { left: 8px; top: 9px; width: 9px; height: 2px; background: currentColor; transform: rotate(45deg); }
    .nav-icon.community::before { left: 2px; top: 5px; width: 17px; height: 12px; border: 2px solid currentColor; border-radius: 4px; }
    .nav-icon.community::after { left: 7px; bottom: 1px; width: 6px; height: 6px; border-left: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: skew(-20deg); }
    .nav-icon.growth::before { left: 3px; bottom: 3px; width: 16px; height: 14px; border-left: 2px solid currentColor; border-bottom: 2px solid currentColor; }
    .nav-icon.growth::after { left: 6px; top: 7px; width: 12px; height: 8px; border-top: 2px solid currentColor; border-right: 2px solid currentColor; transform: rotate(-35deg); }
    .sidebar-divider { height: 1px; background: #e8edf7; }
    .mini-nav button { display: flex; align-items: center; gap: 12px; min-height: 36px; padding: 0 12px; border: 0; border-radius: 9px; background: transparent; color: #53627d; font-weight: 800; text-align: left; }
    .mini-nav button:hover, .mini-nav button.active { background: #eef4ff; color: #145dff; }
    .mini-icon.bookmark::before { left: 5px; top: 3px; width: 11px; height: 16px; border: 2px solid currentColor; border-radius: 3px; }
    .mini-icon.bookmark::after { left: 8px; bottom: 2px; width: 5px; height: 5px; border-left: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: rotate(-45deg); }
    .mini-icon.star::before { left: 3px; top: 4px; width: 15px; height: 15px; border: 2px solid currentColor; clip-path: polygon(50% 0, 62% 35%, 98% 35%, 68% 55%, 80% 92%, 50% 70%, 20% 92%, 32% 55%, 2% 35%, 38% 35%); background: currentColor; }
    .mini-icon.gear::before { left: 4px; top: 4px; width: 13px; height: 13px; border: 2px solid currentColor; border-radius: 999px; box-shadow: 0 -5px 0 -2px currentColor, 0 5px 0 -2px currentColor, 5px 0 0 -2px currentColor, -5px 0 0 -2px currentColor; }
    .resume-widget { position: relative; overflow: hidden; align-self: end; min-height: 194px; padding: 20px; border-radius: 12px; background: linear-gradient(145deg, #5078ff, #78a0ff); color: #fff; box-shadow: 0 24px 38px rgba(56, 101, 255, .26); }
    .resume-widget strong { display: block; font-size: 20px; }
    .resume-widget span { display: block; margin-top: 6px; color: rgba(255, 255, 255, .82); font-size: 14px; }
    .resume-widget button { position: relative; z-index: 1; min-height: 34px; margin-top: 18px; padding: 0 18px; border: 0; border-radius: 999px; background: #fff; color: #3765f7; font-size: 13px; font-weight: 900; }
    .resume-widget img { position: absolute; right: -34px; bottom: -14px; width: 168px; opacity: .98; filter: drop-shadow(0 18px 22px rgba(24, 45, 125, .18)); }
    .console-main { min-width: 0; padding: 0 24px 30px; }
    .console-topbar { position: sticky; top: 0; z-index: 20; display: grid; grid-template-columns: minmax(540px, 1fr) minmax(250px, 360px) 42px auto; gap: 18px; align-items: center; min-height: 76px; background: rgba(247, 249, 253, .9); backdrop-filter: blur(18px); }
    .top-tabs { display: flex; align-items: center; gap: 34px; height: 76px; overflow-x: auto; }
    .top-tabs a { display: inline-flex; position: relative; height: 76px; align-items: center; color: #111827; font-size: 15px; font-weight: 900; white-space: nowrap; }
    .top-tabs a.active { color: #145dff; }
    .top-tabs a.active::after { position: absolute; left: 0; right: 0; bottom: 16px; height: 3px; border-radius: 999px; background: #145dff; content: ""; }
    .search-box, .hero-search, .chat-input { display: flex; align-items: center; gap: 10px; min-height: 42px; padding: 0 12px; border: 1px solid #dfe6f2; border-radius: 8px; background: rgba(255, 255, 255, .86); box-shadow: 0 8px 20px rgba(34, 56, 110, .04); }
    .search-box span, .hero-search span { position: relative; width: 14px; height: 14px; border: 2px solid #7f8da8; border-radius: 999px; }
    .search-box span::after, .hero-search span::after { position: absolute; right: -5px; bottom: -4px; width: 7px; height: 2px; background: #7f8da8; content: ""; transform: rotate(45deg); }
    .search-box input, .hero-search input, .chat-input input { min-width: 0; flex: 1; border: 0; outline: 0; background: transparent; color: #1d2939; font-size: 14px; }
    .notify-button { position: relative; width: 42px; height: 42px; border: 0; border-radius: 999px; background: transparent; }
    .notify-button::before { position: absolute; left: 12px; top: 10px; width: 15px; height: 18px; border: 2px solid #53627d; border-radius: 9px 9px 5px 5px; content: ""; }
    .notify-button::after { position: absolute; left: 17px; bottom: 8px; width: 6px; height: 2px; border-radius: 999px; background: #53627d; content: ""; }
    .notify-button span { position: absolute; right: 2px; top: 3px; display: grid; width: 20px; height: 20px; place-items: center; border-radius: 999px; background: #ff3f55; color: #fff; font-size: 11px; font-weight: 950; }
    .profile-menu { display: flex; align-items: center; gap: 12px; border: 0; background: transparent; text-align: left; }
    .profile-menu i, .avatar { display: grid; width: 44px; height: 44px; place-items: center; overflow: hidden; border-radius: 999px; background: linear-gradient(145deg, #1d4ed8, #111827); color: #fff; font-style: normal; font-weight: 950; }
    .profile-menu i img { width: 100%; height: 100%; object-fit: cover; }
    .avatar img { width: 100%; height: 100%; border-radius: inherit; object-fit: cover; }
    .profile-menu strong, .profile-menu small { display: block; }
    .profile-menu strong { color: #111827; font-size: 15px; }
    .profile-menu small { color: #667085; font-size: 12px; }
    .student-dashboard, .page-layout { display: grid; grid-template-columns: minmax(0, 1fr) 420px; gap: 22px; align-items: start; }
    .student-dashboard { grid-template-columns: minmax(0, 1fr) 560px; }
    .main-lane, .right-lane { display: grid; gap: 16px; min-width: 0; }
    .right-lane { position: sticky; top: 96px; }
    .photo-hero { position: relative; overflow: hidden; min-height: 246px; border: 1px solid #dde6f5; border-radius: 10px; background-image: linear-gradient(90deg, rgba(245, 249, 255, .98) 0%, rgba(239, 245, 255, .86) 42%, rgba(239, 245, 255, .22) 66%, rgba(239, 245, 255, .02) 100%), url("/student-assets/meeting-hero.png"); background-size: cover; background-position: right center; box-shadow: 0 16px 32px rgba(38, 58, 107, .08); }
    .photo-hero::after { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(255, 255, 255, .02), rgba(255, 255, 255, .08)); content: ""; }
    .home-hero { min-height: 244px; background-image: linear-gradient(90deg, rgba(245, 249, 255, .98) 0%, rgba(239, 245, 255, .92) 38%, rgba(239, 245, 255, .36) 58%, rgba(239, 245, 255, .04) 100%), url("/student-assets/student-home-banner.png"); background-position: center 48%; }
    .jobs-hero { min-height: 250px; background-image: linear-gradient(90deg, rgba(248, 251, 255, .98) 0%, rgba(248, 251, 255, .93) 39%, rgba(248, 251, 255, .42) 62%, rgba(248, 251, 255, .08) 100%); background-position: right 42%; }
    .resources-hero { min-height: 250px; background-image: linear-gradient(90deg, rgba(244, 249, 255, .99) 0%, rgba(239, 246, 255, .94) 41%, rgba(239, 246, 255, .36) 64%, rgba(239, 246, 255, .04) 100%); background-position: right 52%; }
    .growth-hero { min-height: 250px; background-image: linear-gradient(90deg, rgba(248, 251, 255, .99) 0%, rgba(248, 251, 255, .92) 39%, rgba(248, 251, 255, .34) 64%, rgba(248, 251, 255, .04) 100%); background-position: right 42%; }
    .jobs-hero::before, .resources-hero::before, .growth-hero::before, .community-hero::before { position: absolute; top: 0; right: 0; bottom: 0; z-index: 0; width: 74%; background: var(--hero-art, url("/student-assets/meeting-hero.png")) center / cover no-repeat; content: ""; opacity: .74; -webkit-mask-image: linear-gradient(90deg, transparent 0 21%, rgba(0,0,0,.38) 39%, #000 100%); mask-image: linear-gradient(90deg, transparent 0 21%, rgba(0,0,0,.38) 39%, #000 100%); }
    .jobs-hero { --hero-art: url("/student-assets/job-covers/ai-engineer.png"); }
    .jobs-hero::before { left: 0; width: 100%; opacity: .78; background-position: center; -webkit-mask-image: linear-gradient(90deg, transparent 0 28%, #000 72%); mask-image: linear-gradient(90deg, transparent 0 28%, #000 72%); }
    .resources-hero { --hero-art: url("/student-assets/reference-crops/ref-resources-photo.png"); }
    .resources-hero::before { width: 66%; opacity: .78; background-position: right center; background-size: cover; background-repeat: no-repeat; }
    .growth-hero { --hero-art: url("/student-assets/reference-crops/ref-growth-photo.png"); background-image: linear-gradient(90deg, rgba(248, 251, 255, .99) 0%, rgba(248, 251, 255, .96) 48%, rgba(248, 251, 255, .68) 68%, rgba(248, 251, 255, .04) 100%); }
    .growth-hero::before { width: 64%; opacity: .72; background-position: right center; }
    .growth-hero .hero-content { max-width: 650px; }
    .assistant-hero { display: grid; grid-template-columns: minmax(0, 1fr) 300px; align-items: center; min-height: 244px; background-image: linear-gradient(90deg, rgba(245, 249, 255, .98) 0%, rgba(239, 245, 255, .88) 62%, rgba(239, 245, 255, .45) 100%), url("/student-assets/ai-assistant-panel.png"); background-position: right center; }
    .referral-hero { min-height: 250px; background-position: right center; }
    .community-hero { --hero-art: url("/student-assets/reference-crops/ref-community-photo.png"); min-height: 250px; background-image: linear-gradient(90deg, rgba(255, 249, 241, .99) 0%, rgba(255, 245, 231, .92) 40%, rgba(255, 245, 231, .34) 64%, rgba(255, 245, 231, .04) 100%); background-position: right 45%; }
    .community-hero::before { width: 66%; opacity: .76; background-position: right center; }
    .dark-hero { background-image: linear-gradient(90deg, rgba(13, 24, 43, .9) 0%, rgba(13, 24, 43, .66) 45%, rgba(13, 24, 43, .18) 100%), url("/student-assets/reference-crops/ref-referrals-clean.png"); color: #fff; }
    .hero-content { position: relative; z-index: 1; max-width: 720px; padding: 32px 38px; }
    .hero-content h1 { margin: 0; color: #101828; font-size: 32px; line-height: 1.32; letter-spacing: 0; }
    .hero-blue { color: #145dff; }
    .dark-hero .hero-content h1, .dark-hero .hero-content p { color: #fff; }
    .hero-content p { max-width: 650px; margin: 14px 0 0; color: #667085; font-size: 15px; line-height: 1.8; }
    .hero-actions { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 26px; }
    .hero-actions a, .hero-actions button, .hero-search button, .chat-input button { display: inline-flex; min-height: 44px; align-items: center; justify-content: center; padding: 0 28px; border: 0; border-radius: 999px; background: linear-gradient(145deg, #145dff, #2f74ff); color: #fff; font-size: 14px; font-weight: 950; box-shadow: 0 14px 26px rgba(20, 93, 255, .2); }
    .hero-actions button.ghost, .hero-search button:first-child { border: 1px solid #dbe5f5; background: rgba(255, 255, 255, .9); color: #344054; box-shadow: none; }
    .hero-actions button span { display: inline-flex; align-items: center; margin-left: 14px; color: #6b7a98; font-size: 12px; }
    .hero-actions .resume-progress-cta { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-rows: auto auto 5px; align-content: center; column-gap: 10px; row-gap: 4px; min-width: 174px; padding: 7px 16px; border: 1px solid rgba(219, 229, 245, .92); border-radius: 8px; background: rgba(255, 255, 255, .92); color: #111827; box-shadow: 0 12px 24px rgba(31, 48, 90, .08); }
    .hero-actions .resume-progress-cta strong { grid-column: 1 / -1; color: #111827; font-size: 13px; line-height: 1; }
    .hero-actions .resume-progress-cta small { grid-column: 1; color: #667085; font-size: 11px; font-weight: 750; line-height: 1; }
    .hero-actions .resume-progress-cta span { grid-column: 2; margin-left: 0; color: #145dff; font-size: 12px; font-weight: 950; line-height: 1; }
    .hero-actions .resume-progress-cta i { grid-column: 1 / -1; display: block; height: 5px; overflow: hidden; border-radius: 999px; background: #e6edf8; }
    .hero-actions .resume-progress-cta b { display: block; height: 100%; border-radius: inherit; background: #2f74ff; }
    .filter-row { position: absolute; left: 38px; right: 38px; bottom: 18px; z-index: 2; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)) 140px; gap: 12px; }
    .filter-row button, .referral-filter button, .resource-filter button { min-height: 64px; border: 1px solid #e2e9f5; border-radius: 8px; background: rgba(255, 255, 255, .94); color: #344054; text-align: left; padding: 0 16px; font-weight: 800; }
    .filter-row button.active { border-color: #a9c2ff; background: rgba(232, 240, 255, .96); color: #145dff; box-shadow: 0 12px 28px rgba(20, 93, 255, .1); }
    .filter-row button small, .filter-row button strong, .referral-filter button small, .referral-filter button strong { display: block; }
    .filter-row button small, .referral-filter button small { color: #667085; font-size: 12px; }
    .filter-row button strong, .referral-filter button strong { margin-top: 6px; font-size: 14px; }
    .filter-row .more-filter { display: flex; align-items: center; justify-content: center; text-align: center; }
    .job-filter-panel { display: grid; gap: 14px; padding: 16px; border: 1px solid #dfe7f4; border-radius: 10px; background: #fff; box-shadow: 0 16px 34px rgba(31, 48, 90, .06); }
    .filter-option-group { display: grid; gap: 10px; }
    .filter-option-group strong { color: #111827; font-size: 15px; }
    .filter-option-group div, .job-filter-panel footer { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    .filter-option-group button, .job-filter-panel footer button { min-height: 34px; padding: 0 14px; border: 1px solid #dbe5f5; border-radius: 999px; background: #f8fbff; color: #344054; font-weight: 850; }
    .filter-option-group button.active { border-color: #145dff; background: #145dff; color: #fff; box-shadow: 0 10px 20px rgba(20, 93, 255, .18); }
    .advanced-filter-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; padding-top: 4px; }
    .advanced-filter-grid label { display: grid; gap: 7px; color: #344054; font-size: 12px; font-weight: 850; }
    .advanced-filter-grid select { width: 100%; min-height: 38px; padding: 0 10px; border: 1px solid #dfe7f4; border-radius: 8px; background: #fff; color: #111827; font-weight: 800; outline: 0; }
    .job-filter-panel footer { justify-content: space-between; padding-top: 2px; color: #667085; font-size: 13px; font-weight: 800; }
    .hero-search { width: min(650px, 100%); min-height: 54px; margin-top: 24px; padding-left: 16px; border-radius: 8px; background: rgba(255, 255, 255, .94); }
    .hero-search button { min-height: 46px; border-radius: 8px; }
    .hero-numbers { display: flex; gap: 34px; margin-top: 28px; }
    .hero-numbers strong, .hero-numbers small { display: block; }
    .hero-numbers strong { font-size: 22px; }
    .hero-numbers small { color: rgba(255, 255, 255, .8); font-size: 13px; }
    .assistant-robot { position: relative; z-index: 1; width: min(220px, 86%); height: 218px; justify-self: center; object-fit: contain; object-position: center; filter: drop-shadow(0 18px 28px rgba(42, 91, 200, .18)); }
    .metric-row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
    .growth-metrics { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .metric-card, .panel-card { border: 1px solid #e0e7f2; border-radius: 10px; background: rgba(255, 255, 255, .96); box-shadow: 0 14px 30px rgba(31, 48, 90, .05); }
    .metric-card { display: grid; grid-template-columns: 54px minmax(0, 1fr); gap: 14px; align-items: center; min-height: 104px; padding: 18px; }
    .metric-card > span { display: grid; width: 48px; height: 48px; place-items: center; border-radius: 999px; background: #eef4ff; color: #145dff; font-size: 15px; font-weight: 950; }
    .metric-card.blue > span { background: #edf4ff; color: #145dff; }
    .metric-card.purple > span { background: #f2edff; color: #6d4aff; }
    .metric-card.green > span, .metric-card.cyan > span { background: #e9faf5; color: #12a982; }
    .metric-card.orange > span { background: #fff4e3; color: #f59e0b; }
    .metric-card small, .metric-card em { display: block; color: #667085; font-size: 13px; font-style: normal; }
    .metric-card small { white-space: nowrap; }
    .metric-card strong { display: block; margin: 4px 0; color: #111827; font-size: 29px; line-height: 1; }
    .home-metrics .metric-card { position: relative; grid-template-columns: minmax(0, 1fr) 58px; overflow: hidden; }
    .home-metrics .metric-card > span { position: relative; z-index: 1; grid-column: 2; grid-row: 1; width: 54px; height: 54px; color: #145dff; font-size: 0; }
    .home-metrics .metric-card > span::before, .home-metrics .metric-card > span::after { position: absolute; box-sizing: border-box; content: ""; }
    .home-metrics .metric-card:nth-child(1) > span::before { left: 15px; top: 18px; width: 24px; height: 18px; border: 3px solid currentColor; border-radius: 4px; }
    .home-metrics .metric-card:nth-child(1) > span::after { left: 21px; top: 13px; width: 12px; height: 8px; border: 3px solid currentColor; border-bottom: 0; border-radius: 5px 5px 0 0; }
    .home-metrics .metric-card:nth-child(2) > span::before, .home-metrics .metric-card:nth-child(3) > span::before { left: 15px; top: 13px; width: 22px; height: 26px; border: 3px solid currentColor; border-radius: 5px; }
    .home-metrics .metric-card:nth-child(2) > span::after, .home-metrics .metric-card:nth-child(3) > span::after { left: 20px; top: 23px; width: 12px; height: 3px; background: currentColor; box-shadow: 0 7px currentColor; }
    .home-metrics .metric-card:nth-child(4) > span::before { left: 16px; top: 13px; width: 15px; height: 15px; border: 3px solid currentColor; border-radius: 999px; box-shadow: 10px 17px 0 -3px currentColor; }
    .home-metrics .metric-card:nth-child(4) > span::after { left: 25px; top: 26px; width: 14px; height: 3px; border-radius: 999px; background: currentColor; transform: rotate(37deg); }
    .home-metrics .metric-card > div { z-index: 1; grid-column: 1; grid-row: 1; }
    .home-metrics .metric-card::after { position: absolute; right: 18px; top: 50%; width: 72px; height: 72px; border-radius: 999px; background: linear-gradient(145deg, rgba(20, 93, 255, .07), rgba(20, 93, 255, 0)); content: ""; transform: translateY(-50%); }
    .panel-card { overflow: hidden; }
    .panel-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 58px; padding: 0 20px; border-bottom: 1px solid #edf1f8; }
    .panel-head h2 { margin: 0; color: #111827; font-size: 18px; }
    .panel-head h2 small { margin-left: 10px; color: #667085; font-size: 13px; font-weight: 700; }
    .panel-head a, .panel-head button, .panel-head small { border: 0; background: transparent; color: #145dff; font-size: 13px; font-weight: 900; }
    .opportunity-strip { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; padding: 16px; }
    .opportunity-card { display: grid; gap: 8px; min-width: 0; padding: 6px; border-radius: 10px; transition: transform .18s ease, background .18s ease, box-shadow .18s ease; }
    .opportunity-card:hover { transform: translateY(-3px); background: #f8fbff; box-shadow: 0 14px 28px rgba(31, 48, 90, .08); }
    .opportunity-cover { position: relative; overflow: hidden; height: 86px; border-radius: 8px; background: #eef4ff; box-shadow: inset 0 0 0 1px rgba(216, 228, 245, .72); }
    .opportunity-cover::after { position: absolute; inset: auto 0 0; height: 52%; background: linear-gradient(180deg, transparent, rgba(7, 24, 58, .18)); content: ""; pointer-events: none; }
    .opportunity-cover img { width: 100%; height: 100%; object-fit: cover; object-position: center 48%; transition: transform .26s ease; }
    .opportunity-card:hover .opportunity-cover img { transform: scale(1.04); }
    .logo-box { display: grid; width: 48px; height: 48px; place-items: center; border: 1px solid #e2e9f5; border-radius: 10px; background: #fff; color: #145dff; font-size: 18px; font-weight: 950; box-shadow: 0 12px 20px rgba(27, 49, 95, .12); }
    .opportunity-cover .logo-box { position: absolute; left: 12px; bottom: 8px; z-index: 1; width: 42px; height: 42px; border-color: rgba(226, 233, 245, .92); background: rgba(255, 255, 255, .94); backdrop-filter: blur(6px); }
    .logo-box img, .company-logo img { max-width: 74%; max-height: 74%; object-fit: contain; filter: saturate(.95); }
    .opportunity-card strong { margin-top: 2px; color: #111827; font-size: 15px; }
    .opportunity-card span, .opportunity-card small { color: #53627d; font-size: 13px; }
    .opportunity-card small { justify-self: end; color: #145dff; font-weight: 950; }
    .tag-line { display: flex; flex-wrap: wrap; gap: 6px; }
    .tag-line em { display: inline-flex; min-height: 22px; align-items: center; padding: 0 8px; border-radius: 5px; background: #f1f5fb; color: #667085; font-size: 12px; font-style: normal; font-weight: 800; }
    .lower-grid { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(360px, .8fr); gap: 18px; }
    .task-list { display: grid; padding: 12px 18px 18px; }
    .task-item { display: grid; grid-template-columns: 26px minmax(0, 1fr) auto; gap: 12px; align-items: center; min-height: 58px; border-bottom: 1px solid #edf1f8; }
    .task-item:last-child { border-bottom: 0; }
    .task-item > span { display: block; width: 16px; height: 16px; border: 2px solid #c1c9d8; border-radius: 999px; }
    .task-item > span.done { border-color: #15b981; background: radial-gradient(circle, #15b981 0 45%, transparent 47%); }
    .task-item strong, .task-item small { display: block; }
    .task-item strong { color: #1d2939; font-size: 14px; }
    .task-item small { margin-top: 4px; color: #667085; font-size: 12px; }
    .task-item em { padding: 5px 10px; border-radius: 6px; background: #edf4ff; color: #145dff; font-size: 12px; font-style: normal; font-weight: 900; }
    .consult-card { position: relative; overflow: hidden; min-height: 214px; border-radius: 10px; color: #fff; background: #142036; box-shadow: 0 16px 32px rgba(31, 48, 90, .08); }
    .consult-card img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: .65; }
    .consult-card::after { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(16, 24, 40, .82), rgba(16, 24, 40, .2)); content: ""; }
    .consult-card div { position: relative; z-index: 1; max-width: 330px; padding: 32px; }
    .consult-card h2 { margin: 0 0 10px; font-size: 25px; }
    .consult-card p { margin: 0 0 18px; color: rgba(255, 255, 255, .82); line-height: 1.7; }
    .consult-card a { display: inline-flex; min-height: 38px; align-items: center; padding: 0 18px; border-radius: 8px; background: #fff; color: #145dff; font-weight: 950; }
    .score-layout { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 20px; align-items: center; padding: 22px 20px 10px; }
    .score-layout.compact { grid-template-columns: 140px minmax(0, 1fr); padding-bottom: 18px; }
    .score-ring { display: grid; width: 138px; height: 138px; place-items: center; align-content: center; border-radius: 999px; background: radial-gradient(circle at center, #fff 0 55%, transparent 57%), conic-gradient(#2f74ff 0 82%, #e8edf7 82%); box-shadow: inset 0 0 0 10px #f6f8fc; }
    .score-ring strong { color: #111827; font-size: 43px; line-height: 1; }
    .score-ring span { color: #145dff; font-size: 14px; font-weight: 900; }
    .score-ring small { color: #8a96aa; font-size: 10px; font-weight: 850; }
    .score-bars { display: grid; gap: 13px; }
    .score-bars label { display: grid; grid-template-columns: 90px minmax(0, 1fr) 42px; gap: 10px; align-items: center; color: #53627d; font-size: 12px; font-weight: 800; }
    .score-bars i, .stage-card i, .goal-card label i { display: block; height: 6px; overflow: hidden; border-radius: 999px; background: #e8edf7; }
    .score-bars b, .stage-card b, .goal-card label b { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #145dff, #4d8cff); }
    .score-bars em { color: #667085; font-style: normal; text-align: right; }
    .readiness-card p { margin: 8px 20px 18px; padding: 12px 14px; border-radius: 8px; background: #f7f9fe; color: #667085; font-size: 13px; }
    .assistant-banner { position: relative; overflow: hidden; display: grid; grid-template-columns: minmax(0, 1fr) 170px; min-height: 148px; padding: 22px; border: 1px solid #dfe7f8; border-radius: 10px; background: linear-gradient(135deg, #eef4ff, #f7f9ff); box-shadow: 0 14px 30px rgba(31, 48, 90, .05); }
    .assistant-banner h2 { margin: 8px 0 6px; font-size: 18px; }
    .assistant-banner p { margin: 0 0 14px; color: #667085; font-size: 13px; line-height: 1.6; }
    .assistant-banner a { display: inline-flex; min-height: 36px; align-items: center; padding: 0 18px; border-radius: 999px; background: #145dff; color: #fff; font-size: 13px; font-weight: 950; }
    .assistant-banner img { align-self: end; width: 170px; max-width: 100%; height: 138px; object-fit: contain; object-position: center; filter: drop-shadow(0 18px 24px rgba(49, 101, 255, .18)); }
    .quick-resource .resource-mini-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; padding: 16px; }
    .resource-mini-grid button { display: grid; grid-template-columns: 42px minmax(0, 1fr); gap: 10px; align-items: center; min-height: 66px; border: 1px solid #e4eaf4; border-radius: 8px; background: #fff; text-align: left; padding: 10px; }
    .resource-mini-grid span, .resource-card span, .recent-card span, .assistant-tools span, .list-panel span, .reminder-card span { display: grid; width: 36px; height: 36px; place-items: center; border-radius: 9px; background: #edf4ff; color: #145dff; }
    .resource-mini-grid span::before, .resource-card span::before { content: ""; width: 14px; height: 16px; border: 2px solid currentColor; border-radius: 3px; }
    .resource-mini-grid strong, .resource-mini-grid small { display: block; min-width: 0; }
    .resource-mini-grid strong { color: #1d2939; font-size: 13px; }
    .resource-mini-grid small { color: #667085; font-size: 11px; }
    .alumni-mini article { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 16px; }
    .alumni-mini strong, .alumni-mini small, .alumni-mini em { display: block; }
    .alumni-mini small { color: #667085; }
    .alumni-mini em { width: max-content; margin-top: 6px; padding: 5px 10px; border-radius: 6px; background: #eaf9f3; color: #0f9f73; font-size: 12px; font-style: normal; font-weight: 900; }
    .alumni-mini button, .outline-wide { min-height: 36px; padding: 0 16px; border: 1px solid #bfd0ff; border-radius: 8px; background: #fff; color: #145dff; font-weight: 900; }
    .community-mini div { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; padding: 18px; }
    .community-mini span { display: grid; gap: 5px; justify-items: center; padding: 14px 8px; border-radius: 8px; background: #f7f9fd; }
    .community-mini strong { color: #111827; font-size: 18px; }
    .community-mini small { color: #667085; font-size: 12px; }
    .tab-head { align-items: stretch; }
    .tab-list { display: flex; align-items: center; gap: 24px; }
    .tab-list button, .module-tabs button { position: relative; min-height: 58px; border: 0; background: transparent; color: #344054; font-weight: 900; }
    .tab-list button.active, .module-tabs button.active { color: #145dff; }
    .tab-list button.active::after, .module-tabs button.active::after { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; border-radius: 999px; background: #145dff; content: ""; }
    .sort-box { display: flex; align-items: center; gap: 16px; color: #667085; font-size: 13px; font-weight: 800; }
    .sort-box button { min-height: 36px; padding: 0 16px; border: 1px solid #dfe6f2; border-radius: 7px; background: #f7f9fd; color: #344054; font-weight: 900; }
    .job-list { display: grid; }
    .job-row { display: grid; grid-template-columns: 60px 150px minmax(0, 1fr) 142px 238px; gap: 16px; align-items: center; min-height: 122px; padding: 15px 18px; border-top: 1px solid #edf1f8; }
    .job-row:first-child { border-top: 0; }
    .company-logo { display: grid; width: 52px; height: 52px; place-items: center; border: 1px solid #e1e8f4; border-radius: 999px; background: #fff; color: #145dff; font-size: 20px; font-weight: 950; }
    .job-company strong, .job-company small, .job-company em, .job-info strong, .job-info small { display: block; }
    .job-company strong, .job-info strong { color: #111827; font-size: 17px; }
    .job-company small, .job-company em, .job-info small { margin-top: 6px; color: #667085; font-size: 13px; font-style: normal; }
    .job-info div { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .job-info em { padding: 4px 8px; border-radius: 5px; background: #eef4ff; color: #3367d6; font-size: 12px; font-style: normal; font-weight: 800; }
    .job-pay strong { display: block; color: #f05a24; font-size: 17px; }
    .job-pay span { display: block; margin-top: 10px; color: #145dff; font-size: 24px; font-weight: 950; }
    .job-pay small { color: #667085; font-size: 12px; }
    .job-actions { display: grid; grid-template-columns: 1fr 1fr 34px; gap: 10px; align-items: center; }
    .job-actions button, .detail-actions button { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 40px; border: 1px solid #c8d7ff; border-radius: 8px; background: #fff; color: #145dff; font-weight: 900; transition: transform .18s ease-out, box-shadow .18s ease-out, background .18s ease-out, border-color .18s ease-out; }
    .job-actions button:hover:not(:disabled), .detail-actions button:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 12px 24px rgba(20, 93, 255, .14); }
    .job-actions button.primary { border-color: #145dff; background: #145dff; color: #fff; box-shadow: 0 12px 22px rgba(20, 93, 255, .18); }
    .job-actions button.primary.loading { border-color: #2f78ff; background: linear-gradient(135deg, #145dff, #2f78ff); cursor: wait; }
    .job-actions button.applied { border-color: #d5dfef; background: #eef3fb; color: #667085; box-shadow: none; }
    .button-spinner { width: 13px; height: 13px; border: 2px solid rgba(255, 255, 255, .45); border-top-color: #fff; border-radius: 999px; animation: applySpin .68s linear infinite; }
    .save-button { position: relative; width: 34px; min-height: 34px !important; padding: 0; border: 0 !important; background: transparent !important; }
    .save-button::before { color: #9aa7bd; content: "☆"; font-size: 24px; }
    .save-button.saved::before { color: #f5a400; content: "★"; }
    .job-empty { display: grid; gap: 8px; justify-items: center; padding: 34px 18px; border-top: 1px solid #edf1f8; color: #667085; text-align: center; }
    .job-empty strong { color: #111827; font-size: 18px; }
    .job-empty button { min-height: 36px; padding: 0 16px; border: 1px solid #c8d7ff; border-radius: 8px; background: #fff; color: #145dff; font-weight: 900; }
    .job-detail-panel, .job-apply-panel { position: relative; display: grid; gap: 18px; padding: 20px; border: 1px solid #dfe7f4; border-radius: 10px; background: #fff; box-shadow: 0 16px 34px rgba(31, 48, 90, .06); }
    .detail-close { position: absolute; right: 14px; top: 14px; display: grid; width: 34px; height: 34px; place-items: center; border: 1px solid #dfe7f4; border-radius: 999px; background: #fff; color: #667085; font-size: 22px; line-height: 1; }
    .job-detail-main { display: grid; grid-template-columns: 70px minmax(0, 1fr) auto; gap: 16px; align-items: center; padding-right: 42px; }
    .company-logo.large { width: 64px; height: 64px; font-size: 24px; }
    .job-detail-main small, .job-detail-main p { color: #667085; font-weight: 800; }
    .job-detail-main h2 { margin: 4px 0 6px; color: #111827; font-size: 24px; letter-spacing: 0; }
    .detail-actions { display: grid; gap: 10px; justify-items: end; }
    .detail-actions strong { color: #145dff; font-size: 30px; line-height: 1; }
    .detail-actions strong small { display: block; margin-top: 4px; color: #667085; font-size: 12px; text-align: right; }
    .detail-actions button, .job-apply-panel form button { min-height: 38px; padding: 0 18px; border: 1px solid #145dff; border-radius: 8px; background: #145dff; color: #fff; font-weight: 900; }
    .job-detail-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    .job-detail-grid article { padding: 16px; border: 1px solid #edf1f8; border-radius: 9px; background: #fbfdff; }
    .job-detail-grid h3 { margin: 0 0 10px; color: #111827; font-size: 16px; }
    .job-detail-grid p, .job-detail-grid li { color: #53627d; line-height: 1.75; }
    .job-detail-grid ul { display: grid; gap: 6px; margin: 0; padding-left: 18px; }
    .job-apply-panel { grid-template-columns: minmax(220px, .8fr) minmax(0, 1.2fr); align-items: start; }
    .job-apply-panel h2 { margin: 4px 0 8px; color: #111827; font-size: 22px; }
    .job-apply-panel p, .job-apply-panel small { color: #667085; font-weight: 800; }
    .job-apply-panel form { display: grid; gap: 12px; }
    .job-apply-panel label { display: grid; gap: 8px; color: #344054; font-size: 13px; font-weight: 850; }
    .job-apply-panel textarea { width: 100%; min-height: 118px; padding: 12px; border: 1px solid #dfe7f4; border-radius: 8px; background: #fff; color: #111827; resize: vertical; outline: 0; }
    .job-apply-panel form div { display: flex; justify-content: flex-end; gap: 10px; }
    .job-apply-panel form button:not(.primary) { border-color: #dfe7f4; background: #fff; color: #53627d; }
    .job-apply-panel form button:disabled { opacity: .7; cursor: wait; }
    .apply-drawer-shell { position: fixed; inset: 0; z-index: 120; display: flex; justify-content: flex-end; background: rgba(15, 23, 42, .16); backdrop-filter: blur(2px); animation: drawerFade .22s ease-out; }
    .apply-drawer-shell.dimmed { background: rgba(15, 23, 42, .18); }
    .apply-drawer { position: relative; display: grid; grid-template-rows: auto 1fr auto; gap: 18px; width: min(500px, calc(100vw - 28px)); height: calc(100vh - 28px); margin: 14px; padding: 24px; overflow-y: auto; border: 1px solid rgba(199, 213, 234, .96); border-radius: 24px; background: linear-gradient(180deg, #fff 0%, #f9fbff 100%); box-shadow: -18px 24px 60px rgba(15, 23, 42, .18), inset 0 1px 0 rgba(255, 255, 255, .8); animation: drawerSlideIn .36s cubic-bezier(.16, 1, .3, 1); }
    .drawer-close { position: absolute; right: 18px; top: 18px; display: grid; width: 34px; height: 34px; place-items: center; border: 1px solid #e0e8f4; border-radius: 999px; background: #fff; color: #667085; font-size: 22px; line-height: 1; transition: .18s ease-out; }
    .drawer-close:hover { color: #145dff; transform: translateY(-2px); box-shadow: 0 10px 20px rgba(20, 93, 255, .1); }
    .drawer-head { padding-right: 38px; }
    .drawer-head > span { display: inline-flex; align-items: center; height: 24px; padding: 0 10px; border-radius: 999px; background: #edf4ff; color: #145dff; font-size: 12px; font-weight: 950; letter-spacing: .04em; text-transform: uppercase; }
    .drawer-head h2, .drawer-progress-state h2, .drawer-success-state h2, .drawer-resume-warning h2 { margin: 12px 0 8px; color: #101828; font-size: 26px; letter-spacing: -.02em; }
    .drawer-head p, .drawer-progress-state p, .drawer-success-state p, .drawer-resume-warning p { margin: 0; color: #667085; font-size: 14px; line-height: 1.7; }
    .drawer-job-summary { display: grid; grid-template-columns: minmax(0, 1fr) 82px; gap: 16px; align-items: center; padding: 18px; border: 1px solid #dfe7f4; border-radius: 18px; background: linear-gradient(135deg, #f5f9ff, #fff); box-shadow: 0 14px 28px rgba(20, 93, 255, .06); }
    .drawer-job-summary small, .drawer-job-summary strong small { color: #667085; font-weight: 800; }
    .drawer-job-summary h3 { margin: 7px 0 0; color: #111827; font-size: 20px; line-height: 1.25; }
    .drawer-job-summary > strong { display: grid; place-items: center; width: 76px; height: 76px; border-radius: 20px; background: #145dff; color: #fff; font-size: 24px; line-height: 1; box-shadow: 0 18px 28px rgba(20, 93, 255, .22); }
    .drawer-job-summary > strong small { display: block; margin-top: 4px; color: rgba(255, 255, 255, .78); font-size: 12px; }
    .drawer-section { display: grid; gap: 12px; }
    .drawer-section-title { display: flex; align-items: center; gap: 10px; }
    .drawer-section-title span { display: grid; width: 28px; height: 28px; place-items: center; border-radius: 9px; background: #eef4ff; color: #145dff; font-size: 12px; font-weight: 950; }
    .drawer-section-title h3 { margin: 0; color: #111827; font-size: 16px; }
    .resume-card { display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 12px; align-items: center; padding: 14px; border: 1px solid #dfe7f4; border-radius: 16px; background: #fff; }
    .resume-file-icon { display: grid; width: 48px; height: 48px; place-items: center; border-radius: 14px; background: #eaf2ff; color: #145dff; font-size: 12px; font-weight: 950; }
    .resume-card strong, .resume-card small, .resume-card em { display: block; min-width: 0; }
    .resume-card strong { color: #111827; font-size: 15px; }
    .resume-card small, .resume-card em { margin-top: 4px; color: #667085; font-size: 12px; font-style: normal; font-weight: 800; }
    .resume-actions { display: flex; gap: 10px; }
    .resume-actions button, .drawer-actions button { min-height: 40px; padding: 0 16px; border: 1px solid #d7e2f2; border-radius: 12px; background: #fff; color: #344054; font-weight: 900; transition: transform .18s ease-out, box-shadow .18s ease-out, border-color .18s ease-out, background .18s ease-out; }
    .resume-actions button:hover, .drawer-actions button:hover:not(:disabled) { transform: translateY(-2px); border-color: #b8ccff; box-shadow: 0 12px 24px rgba(20, 93, 255, .12); }
    .apply-check-list { display: grid; gap: 10px; }
    .apply-check-list article { display: grid; grid-template-columns: 30px minmax(0, 1fr); gap: 10px; align-items: center; padding: 11px 12px; border: 1px solid #e4ebf6; border-radius: 14px; background: #fff; }
    .apply-check-list i { display: grid; width: 28px; height: 28px; place-items: center; border-radius: 999px; font-style: normal; }
    .apply-check-list i::before { font-size: 14px; font-weight: 950; content: "✓"; }
    .apply-check-list .ok i { background: #e9faf5; color: #0f9f73; }
    .apply-check-list .info i { background: #edf4ff; color: #145dff; }
    .apply-check-list .info i::before { content: "i"; }
    .apply-check-list .warn i { background: #fff6e7; color: #f59e0b; }
    .apply-check-list .warn i::before { content: "!"; }
    .apply-check-list strong, .apply-check-list small { display: block; }
    .apply-check-list strong { color: #111827; font-size: 14px; }
    .apply-check-list small { margin-top: 2px; color: #667085; font-size: 12px; font-weight: 800; }
    .material-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .material-grid button { display: grid; gap: 4px; min-height: 76px; padding: 12px; border: 1px dashed #b9c8df; border-radius: 16px; background: #fbfdff; color: #344054; text-align: left; transition: .18s ease-out; }
    .material-grid button:hover, .material-grid button.uploaded { transform: translateY(-2px); border-style: solid; border-color: #145dff; background: #f1f6ff; box-shadow: 0 12px 24px rgba(20, 93, 255, .1); }
    .material-grid strong { color: #111827; font-size: 14px; }
    .material-grid small { color: #667085; font-size: 12px; font-weight: 800; }
    .drawer-progress-state, .drawer-success-state, .drawer-resume-warning { align-self: center; display: grid; gap: 14px; justify-items: center; padding: 42px 6px; text-align: center; }
    .pulse-orbit { position: relative; display: grid; width: 88px; height: 88px; place-items: center; border-radius: 999px; background: #edf4ff; }
    .pulse-orbit::before { width: 42px; height: 42px; border: 4px solid #c7d8ff; border-top-color: #145dff; border-radius: 999px; content: ""; animation: applySpin .72s linear infinite; }
    .pulse-orbit::after { position: absolute; inset: -8px; border: 1px solid rgba(20, 93, 255, .16); border-radius: inherit; content: ""; animation: applyPulse 1s ease-out infinite; }
    .apply-progress-track { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; width: 100%; margin-top: 16px; }
    .apply-progress-track article { position: relative; display: grid; gap: 8px; justify-items: center; color: #98a2b3; font-size: 12px; font-weight: 900; }
    .apply-progress-track article::before { position: absolute; top: 15px; left: -50%; width: 100%; height: 3px; border-radius: 999px; background: #e4ebf6; content: ""; }
    .apply-progress-track article:first-child::before { display: none; }
    .apply-progress-track article.active { color: #145dff; }
    .apply-progress-track article.active::before { background: #145dff; }
    .apply-progress-track span { position: relative; z-index: 1; display: grid; width: 32px; height: 32px; place-items: center; border-radius: 999px; background: #edf1f8; color: #98a2b3; transition: .28s ease-out; }
    .apply-progress-track article.active span { background: #145dff; color: #fff; box-shadow: 0 10px 20px rgba(20, 93, 255, .2); }
    .success-mark { position: relative; display: grid; width: 86px; height: 86px; place-items: center; border-radius: 999px; background: linear-gradient(145deg, #16c784, #0f9f73); box-shadow: 0 22px 36px rgba(15, 159, 115, .24); }
    .success-mark::before { width: 28px; height: 15px; border-left: 5px solid #fff; border-bottom: 5px solid #fff; content: ""; transform: rotate(-45deg) translate(2px, -2px); }
    .success-result { display: grid; gap: 10px; width: 100%; margin-top: 8px; padding: 14px; border: 1px solid #dfe7f4; border-radius: 16px; background: #fff; text-align: left; }
    .success-result span { display: flex; justify-content: space-between; gap: 14px; color: #667085; font-size: 13px; font-weight: 850; }
    .success-result em { color: #111827; font-style: normal; text-align: right; }
    .warning-mark { display: grid; width: 78px; height: 78px; place-items: center; border-radius: 22px; background: #fff6e7; color: #f59e0b; font-size: 36px; font-weight: 950; box-shadow: 0 18px 32px rgba(245, 158, 11, .16); }
    .drawer-resume-warning div { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
    .drawer-resume-warning div span { padding: 7px 10px; border-radius: 999px; background: #f8fafc; color: #53627d; font-size: 12px; font-weight: 850; }
    .drawer-actions { position: sticky; bottom: -24px; display: flex; justify-content: flex-end; gap: 10px; margin: 0 -24px -24px; padding: 16px 24px; border-top: 1px solid #e7edf7; background: rgba(255, 255, 255, .94); backdrop-filter: blur(16px); }
    .drawer-actions .primary { border-color: #145dff; background: #145dff; color: #fff; box-shadow: 0 14px 26px rgba(20, 93, 255, .2); }
    .drawer-actions .primary:hover:not(:disabled) { background: #0f52e8; box-shadow: 0 18px 34px rgba(20, 93, 255, .26); }
    .drawer-actions button:disabled { opacity: .68; cursor: wait; }
    @keyframes applySpin { to { transform: rotate(360deg); } }
    @keyframes applyPulse { from { opacity: .75; transform: scale(.9); } to { opacity: 0; transform: scale(1.18); } }
    @keyframes drawerSlideIn { from { opacity: .2; transform: translateX(34px); } to { opacity: 1; transform: translateX(0); } }
    @keyframes drawerFade { from { opacity: 0; } to { opacity: 1; } }
    .match-card > button { margin: 0 20px 20px; min-height: 36px; border: 1px solid #c8d7ff; border-radius: 8px; background: #fff; color: #145dff; font-weight: 900; }
    .suggestion-card article, .interview-card article, .recent-card article, .reminder-card article, .communication-card article, .topic-card article, .rank-card article, .learning-card article { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 14px 18px; border-top: 1px solid #edf1f8; }
    .suggestion-card article:first-of-type, .interview-card article:first-of-type, .recent-card article:first-of-type, .reminder-card article:first-of-type, .communication-card article:first-of-type, .topic-card article:first-of-type, .rank-card article:first-of-type, .learning-card article:first-of-type { border-top: 0; }
    .suggestion-card article > span { display: grid; width: 30px; height: 30px; place-items: center; border-radius: 8px; font-size: 13px; font-weight: 950; }
    .suggestion-card .high { background: #eaf9f3; color: #0f9f73; }
    .suggestion-card .mid { background: #fff4e3; color: #f59e0b; }
    .suggestion-card strong, .suggestion-card small, .interview-card strong, .interview-card small { display: block; }
    .suggestion-card small, .interview-card small { margin-top: 4px; color: #667085; }
    .suggestion-card button, .interview-card button, .communication-card button, .rank-card button, .learning-card button { min-height: 34px; padding: 0 14px; border: 1px solid #c8d7ff; border-radius: 8px; background: #fff; color: #145dff; font-weight: 900; }
    .interview-card time { display: grid; width: 58px; height: 58px; place-items: center; align-content: center; border-radius: 8px; background: #f1f5fb; color: #111827; font-size: 22px; font-weight: 950; }
    .interview-card time small { margin: 0; font-size: 12px; }
    .assistant-tools { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
    .assistant-tools button { display: grid; grid-template-columns: 54px minmax(0, 1fr); gap: 12px; align-items: center; min-height: 92px; padding: 18px; border: 1px solid #e0e7f2; border-radius: 10px; background: #fff; text-align: left; box-shadow: 0 14px 30px rgba(31, 48, 90, .05); }
    .assistant-tools strong, .assistant-tools small { display: block; }
    .assistant-tools small { margin-top: 4px; color: #667085; }
    .assistant-tools .purple { background: #f0edff; }
    .assistant-tools .cyan { background: #e9faf5; }
    .assistant-tools .orange { background: #fff4e3; }
    .assistant-tools span { position: relative; overflow: hidden; color: #145dff; box-shadow: inset 0 0 0 1px rgba(20, 93, 255, .04); }
    .assistant-tools span::before, .assistant-tools span::after { position: absolute; box-sizing: border-box; content: ""; }
    .assistant-tools .purple::before { left: 10px; top: 8px; width: 14px; height: 18px; border: 2px solid currentColor; border-radius: 3px; }
    .assistant-tools .purple::after { left: 14px; top: 14px; width: 8px; height: 2px; background: currentColor; box-shadow: 0 5px currentColor; }
    .assistant-tools .blue::before { left: 9px; top: 9px; width: 16px; height: 12px; border: 2px solid currentColor; border-radius: 7px; }
    .assistant-tools .blue::after { left: 14px; top: 5px; width: 6px; height: 4px; border-left: 2px solid currentColor; border-right: 2px solid currentColor; }
    .assistant-tools .cyan::before { left: 8px; top: 9px; width: 12px; height: 16px; border: 2px solid currentColor; border-radius: 3px; box-shadow: 8px 5px 0 -2px currentColor; }
    .assistant-tools .cyan::after { right: 8px; bottom: 8px; width: 8px; height: 2px; background: currentColor; transform: rotate(-25deg); }
    .assistant-tools .orange::before { left: 9px; top: 8px; width: 14px; height: 14px; border: 2px solid currentColor; border-radius: 999px; }
    .assistant-tools .orange::after { right: 8px; bottom: 8px; width: 9px; height: 2px; border-radius: 999px; background: currentColor; transform: rotate(45deg); }
    .chat-panel { display: grid; grid-template-rows: auto minmax(260px, 52vh) auto auto; min-height: 0; }
    .chat-body { display: grid; align-content: start; gap: 16px; min-height: 0; padding: 22px; overflow-y: auto; overscroll-behavior: contain; scrollbar-gutter: stable; }
    .bubble.user { justify-self: end; max-width: 65%; margin: 0; padding: 14px 18px; border-radius: 16px 16px 4px 16px; background: #e8f0ff; color: #344054; line-height: 1.7; }
    .assistant-answer { display: grid; grid-template-columns: 46px minmax(0, 1fr); gap: 14px; }
    .bot-avatar { overflow: hidden; width: 42px; height: 42px; border-radius: 999px; background: #eef4ff; }
    .bot-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .assistant-answer article { padding: 16px 18px; border: 1px solid #dfe7f4; border-radius: 12px; color: #344054; line-height: 1.75; }
    .assistant-answer strong { color: #111827; }
    .assistant-answer p { margin: 8px 0; white-space: pre-wrap; }
    .assistant-answer ol { margin: 0; padding-left: 20px; }
    .assistant-answer.loading article { background: #f8fbff; color: #667085; }
    .prompt-row { display: flex; flex-wrap: wrap; gap: 10px; padding-left: 60px; }
    .prompt-row button { min-height: 32px; padding: 0 16px; border: 1px solid #dfe6f2; border-radius: 8px; background: #fff; color: #53627d; font-size: 13px; font-weight: 800; }
    .chat-input { margin: 0 22px 20px; }
    .chat-input button { min-height: 34px; padding: 0 16px; border-radius: 999px; }
    .three-panel-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
    .list-panel article { display: grid; grid-template-columns: 30px minmax(0, 1fr) auto; gap: 10px; align-items: center; min-height: 58px; padding: 10px 16px; border-top: 1px solid #edf1f8; }
    .list-panel strong, .list-panel small { display: block; }
    .list-panel small { color: #667085; font-size: 12px; }
    .list-panel button { min-height: 30px; padding: 0 12px; border: 1px solid #c8d7ff; border-radius: 7px; background: #fff; color: #145dff; font-size: 12px; font-weight: 900; }
    .advice-card article { margin: 18px; padding: 18px; border-radius: 10px; background: linear-gradient(135deg, #f9fbff, #eef4ff); }
    .advice-card article strong { font-size: 16px; }
    .advice-card article p { color: #667085; }
    .advice-card article div { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; align-items: center; }
    .advice-card article i { height: 6px; overflow: hidden; border-radius: 999px; background: #dfe6f2; }
    .advice-card article i::before { display: block; width: 62%; height: 100%; border-radius: inherit; background: #145dff; content: ""; }
    .advice-card article button { margin-top: 14px; min-height: 36px; border: 0; border-radius: 8px; background: #145dff; color: #fff; font-weight: 950; }
    .advice-card ul { display: grid; gap: 14px; margin: 0; padding: 0 22px 22px; list-style: none; }
    .advice-card li { display: grid; grid-template-columns: 18px minmax(0, 1fr) auto; gap: 10px; color: #344054; font-size: 14px; }
    .advice-card li span { width: 14px; height: 14px; border: 2px solid #c1c9d8; border-radius: 999px; }
    .advice-card li span.checked { border-color: #15b981; background: #15b981; }
    .advice-card li em { color: #667085; font-style: normal; }
    .recent-card strong, .recent-card small { display: block; }
    .recent-card small { color: #667085; }
    .module-tabs { display: flex; gap: 34px; min-height: 64px; padding: 0 28px; border: 1px solid #e0e7f2; border-radius: 10px; background: #fff; overflow-x: auto; }
    .wide-tabs button { min-width: max-content; }
    .resource-filter, .referral-filter { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; padding: 12px 0; }
    .resource-filter button, .resource-filter label { min-height: 40px; padding: 0 16px; border: 1px solid #e0e7f2; border-radius: 8px; background: #fff; color: #53627d; font-weight: 800; }
    .resource-filter label { display: inline-flex; align-items: center; gap: 8px; }
    .resource-filter span { margin-left: auto; color: #667085; font-weight: 800; }
    .resource-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
    .resource-card { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 14px; min-height: 176px; padding: 20px; border: 1px solid #e0e7f2; border-radius: 10px; background: #fff; box-shadow: 0 14px 30px rgba(31, 48, 90, .05); }
    .resource-card h2 { margin: 0 0 8px; color: #111827; font-size: 16px; }
    .resource-card p { margin: 0 0 12px; color: #667085; font-size: 13px; line-height: 1.55; }
    .resource-card > img { width: 92px; height: 72px; align-self: center; border-radius: 8px; object-fit: cover; }
    .resource-card footer { grid-column: 1 / -1; display: flex; align-items: center; gap: 16px; color: #667085; }
    .resource-card footer button { margin-left: auto; min-height: 34px; padding: 0 18px; border: 1px solid #c8d7ff; border-radius: 8px; background: #fff; color: #145dff; font-weight: 900; }
    .course-pack > div:last-child { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; padding: 18px; }
    .course-pack article { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 12px; padding: 12px; border: 1px solid #e8edf7; border-radius: 10px; }
    .course-pack img, .learning-card img, .topic-card img { width: 92px; height: 70px; border-radius: 8px; object-fit: cover; }
    .course-pack span, .course-pack strong, .course-pack small { display: block; }
    .course-pack span { color: #145dff; font-size: 12px; font-weight: 900; }
    .course-pack small { margin: 5px 0 8px; color: #667085; font-size: 12px; }
    .course-pack button { min-height: 30px; padding: 0 12px; border: 1px solid #c8d7ff; border-radius: 7px; background: #fff; color: #145dff; font-weight: 900; }
    .topic-card article { grid-template-columns: 92px minmax(0, 1fr); }
    .rank-card article { grid-template-columns: 28px minmax(0, 1fr) auto; }
    .rank-card article > span { display: grid; width: 22px; height: 22px; place-items: center; border-radius: 999px; background: #ffbd21; color: #fff; font-size: 12px; font-weight: 950; }
    .rank-card strong, .rank-card small, .topic-card strong, .topic-card small { display: block; }
    .rank-card small, .topic-card small { margin-top: 4px; color: #667085; }
    .referral-filter { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)) 80px; padding: 0; }
    .alumni-list-card .panel-head div { display: flex; gap: 8px; }
    .alumni-list-card .panel-head div button { min-height: 30px; padding: 0 12px; border-radius: 999px; background: #f5f7fb; color: #667085; }
    .alumni-list-card .panel-head div button.active { background: #eef4ff; color: #145dff; }
    .alumni-row { display: grid; grid-template-columns: 64px 220px minmax(0, 1fr) 210px; gap: 16px; align-items: center; min-height: 104px; padding: 13px 18px; border-top: 1px solid #edf1f8; }
    .alumni-row .avatar, .active-alumni .avatar { position: relative; overflow: hidden; border: 1px solid #e4eaf4; color: transparent; background: linear-gradient(145deg, #dbeafe, #1e3a8a); box-shadow: 0 12px 22px rgba(30, 64, 175, .12); }
    .alumni-row:nth-of-type(2) .avatar, .active-alumni article:nth-child(2) .avatar { background: linear-gradient(145deg, #fee2e2, #0f766e); }
    .alumni-row:nth-of-type(3) .avatar, .active-alumni article:nth-child(3) .avatar { background: linear-gradient(145deg, #e0f2fe, #111827); }
    .active-alumni article:nth-child(4) .avatar { background: linear-gradient(145deg, #fce7f3, #7c2d12); }
    .active-alumni article:nth-child(5) .avatar { background: linear-gradient(145deg, #eff6ff, #1e40af); }
    .alumni-row h3 { margin: 0; color: #111827; font-size: 18px; }
    .alumni-row h3 em { margin-left: 8px; padding: 3px 8px; border-radius: 999px; background: #e8f0ff; color: #145dff; font-size: 12px; font-style: normal; }
    .alumni-row strong, .alumni-row small { display: block; margin-top: 5px; }
    .alumni-row small, .alumni-meta span { color: #667085; }
    .alumni-actions { display: grid; gap: 8px; }
    .alumni-actions span { justify-self: start; padding: 6px 12px; border-radius: 6px; background: #eaf9f3; color: #0f9f73; font-size: 13px; font-weight: 900; }
    .alumni-actions button { min-height: 36px; border: 1px solid #145dff; border-radius: 7px; background: #145dff; color: #fff; font-weight: 950; }
    .alumni-actions button.ghost { background: #fff; color: #145dff; }
    .panel-more { justify-self: center; min-height: 42px; margin: 0 auto 16px; padding: 0 22px; border: 0; background: transparent; color: #145dff; font-weight: 950; }
    .compact-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); padding-top: 14px; }
    .compact-strip .opportunity-card { padding: 14px; border: 1px solid #e8edf7; border-radius: 10px; background: #fff; box-shadow: 0 10px 18px rgba(31, 48, 90, .04); }
    .compact-strip .logo-box { width: 52px; height: 52px; margin-bottom: 4px; }
    .compact-strip .opportunity-card strong { margin-top: 0; }
    .active-alumni > div:last-child { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; padding: 18px; text-align: center; }
    .active-alumni article { display: grid; justify-items: center; gap: 7px; }
    .active-alumni .avatar { width: 54px; height: 54px; }
    .active-alumni strong { font-size: 13px; }
    .active-alumni small { color: #667085; font-size: 12px; }
    .stat-box-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; padding: 18px; }
    .stat-box-row span { display: grid; justify-items: center; gap: 5px; padding: 18px 8px; border: 1px solid #e8edf7; border-radius: 10px; }
    .stat-box-row strong { font-size: 25px; }
    .stat-box-row small { color: #667085; }
    .stat-box-row em { color: #0f9f73; font-style: normal; font-weight: 900; }
    .referral-line-chart { display: block; width: calc(100% - 40px); height: 174px; margin: 0 20px 22px; padding: 8px 0; border-radius: 12px; background: linear-gradient(180deg, #fff, #f5f8ff); }
    .chart-grid { fill: none; stroke: #e7edf8; stroke-width: 1; stroke-dasharray: 4 6; }
    .chart-area { fill: rgba(20, 93, 255, .12); }
    .chart-line { fill: none; stroke: #2468ff; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
    .chart-dots circle { fill: #fff; stroke: #2468ff; stroke-width: 3; }
    .chart-labels text { fill: #7a879c; font-size: 11px; font-weight: 800; }
    .communication-card article { grid-template-columns: 36px minmax(0, 1fr) auto; }
    .communication-card article > span { width: 36px; height: 36px; border-radius: 999px; background: #edf4ff; }
    .referral-events-card article { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 15px 18px; border-top: 1px solid #edf1f8; }
    .referral-events-card article:first-of-type { border-top: 0; }
    .referral-events-card article > span { width: 38px; height: 38px; border-radius: 10px; background: #edf4ff; }
    .referral-events-card strong, .referral-events-card small, .referral-events-card em { display: block; }
    .referral-events-card small, .referral-events-card em { color: #667085; font-size: 12px; font-style: normal; }
    .referral-events-card button { min-height: 32px; padding: 0 12px; border: 1px solid #c8d7ff; border-radius: 7px; background: #fff; color: #145dff; font-weight: 900; }
    .referrals-layout .referral-hero { min-height: 300px; border-radius: 8px; background-image: linear-gradient(90deg, rgba(10, 20, 40, .94), rgba(15, 35, 72, .76) 48%, rgba(15, 35, 72, .3)), url("/student-assets/reference-crops/ref-referrals-clean.png"); }
    .referrals-layout .hero-content h1 { font-size: 34px; font-weight: 950; }
    .referrals-layout .hero-numbers span { min-width: 132px; padding: 12px 14px; border: 1px solid rgba(255,255,255,.24); border-radius: 8px; background: rgba(255,255,255,.12); }
    .referrals-layout .hero-numbers strong { font-size: 24px; }
    .referral-hero-search { width: min(760px, 100%); min-height: 58px; background: rgba(255,255,255,.97); }
    .referral-hero-search:focus-within, .referral-filter label:focus-within { border-color: #8bb3ff; box-shadow: 0 0 0 4px rgba(20, 93, 255, .14); }
    .referral-hero-search button:disabled, .alumni-actions button:disabled, .student-modal button:disabled, .student-drawer button:disabled { cursor: not-allowed; opacity: .62; transform: none; box-shadow: none; }
    .referral-hero-actions button.ghost { border-color: rgba(255,255,255,.54); background: rgba(255,255,255,.16); color: #fff; }
    .referrals-layout .referral-filter { gap: 12px; padding-top: 2px; }
    .referral-filter label { display: grid; gap: 6px; min-height: 64px; padding: 10px 12px; border: 1px solid #dfe7f4; border-radius: 8px; background: #fff; color: #344054; }
    .referral-filter label:hover, .referrals-layout .referral-filter > button:hover { transform: translateY(-1px); border-color: #145dff; background: #eef4ff; }
    .referral-filter label small { color: #667085; font-size: 12px; font-weight: 850; }
    .referral-filter select { width: 100%; height: 30px; border: 0; outline: 0; background: transparent; color: #111827; font-weight: 900; }
    .referrals-layout .referral-filter > button { display: inline-flex; min-height: 64px; align-items: center; justify-content: center; border-color: #dbe5f5; background: #f8fbff; color: #145dff; text-align: center; }
    .referral-result-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 12px 18px; border-bottom: 1px solid #edf1f8; background: #f8fbff; }
    .referral-result-bar span { margin-right: 4px; color: #344054; font-size: 13px; font-weight: 950; }
    .referral-result-bar button { min-height: 28px; padding: 0 10px; border: 1px solid #c8d7ff; border-radius: 999px; background: #fff; color: #145dff; font-size: 12px; font-weight: 900; }
    .referral-empty { display: grid; justify-items: center; gap: 12px; margin: 18px; padding: 32px 20px; border: 1px dashed #cbd8ea; border-radius: 8px; background: #f8fbff; color: #667085; }
    .referral-alumni-card { cursor: pointer; border-top: 0; border-bottom: 1px solid #edf1f8; transition: transform .18s ease, box-shadow .18s ease, background .18s ease; }
    .referral-alumni-card:hover, .referral-alumni-card.selected { transform: translateY(-2px); background: #fbfdff; box-shadow: 0 16px 30px rgba(31,48,90,.08); }
    .referral-alumni-card.selected { background: #f3f7ff; }
    .referral-alumni-card .alumni-avatar-button { width: 54px; height: 54px; border: 1px solid #d8e4f5; border-radius: 999px; color: #fff; font-weight: 950; }
    .referral-alumni-card h3 { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .referral-alumni-card h3 em { margin-left: 0; }
    .alumni-meta p { margin: 7px 0 8px; color: #344054; font-size: 13px; line-height: 1.55; }
    .tag-line { display: flex; flex-wrap: wrap; gap: 6px; }
    .tag-line em { padding: 4px 8px; border-radius: 999px; background: #eef4ff; color: #46617f; font-size: 12px; font-style: normal; font-weight: 850; }
    .alumni-actions .more-link { border: 0; background: transparent; color: #667085; box-shadow: none; }
    .active-alumni article { position: relative; min-width: 0; padding: 10px 6px; border-radius: 8px; cursor: pointer; outline: 0; }
    .active-alumni article:hover, .active-alumni article:focus-visible { transform: translateY(-2px); background: #f3f7ff; }
    .active-alumni article::after { position: absolute; right: 12px; top: 12px; width: 8px; height: 8px; border: 2px solid #fff; border-radius: 999px; background: #17b26a; content: ""; }
    .active-alumni small { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .referral-data h3 { margin: 0 20px 8px; color: #344054; font-size: 14px; }
    .referral-progress-card article { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 10px; align-items: center; padding: 14px 18px; border-top: 1px solid #edf1f8; }
    .referral-progress-card small, .referral-progress-card span { color: #667085; font-size: 12px; }
    .referral-progress-card em { padding: 5px 9px; border-radius: 999px; background: #eef4ff; color: #145dff; font-size: 12px; font-style: normal; font-weight: 950; }
    .referral-progress-card button { grid-column: 1 / -1; justify-self: start; min-height: 30px; padding: 0 12px; border: 1px solid #c8d7ff; border-radius: 7px; background: #fff; color: #145dff; font-size: 12px; font-weight: 900; }
    .student-drawer-backdrop, .modal-backdrop { position: fixed; inset: 0; z-index: 70; background: rgba(15,23,42,.28); backdrop-filter: blur(2px); animation: overlayFade .22s ease both; }
    .student-drawer-backdrop { display: flex; justify-content: flex-end; }
    .student-drawer { display: block; width: min(680px, calc(100vw - 28px)); height: 100%; overflow-y: auto; background: #fff; box-shadow: -24px 0 56px rgba(15,23,42,.22); animation: sheetIn .24s ease both; }
    .alumni-profile-sheet { width: min(760px, calc(100vw - 28px)); }
    .communication-sheet { width: min(620px, calc(100vw - 28px)); }
    .student-drawer > header, .student-modal > header { position: sticky; top: 0; z-index: 1; display: flex; justify-content: space-between; gap: 16px; padding: 22px 26px 18px; border-bottom: 1px solid #edf1f8; background: linear-gradient(180deg, #f8fbff, #fff); }
    .student-drawer > header small { color: #145dff; font-size: 12px; font-weight: 950; }
    .student-drawer h2, .student-modal h2 { margin: 4px 0 0; color: #111827; font-size: 24px; line-height: 1.28; }
    .student-drawer > header button, .student-modal > header button { width: 36px; height: 36px; border: 1px solid #dfe7f4; border-radius: 8px; background: #fff; color: #53627d; font-size: 24px; line-height: 1; }
    .alumni-profile-head, .profile-section-grid, .drawer-job-list, .match-reason-card, .guide-list, .schedule-form { margin: 18px 26px 0; }
    .alumni-profile-head { display: grid; grid-template-columns: 76px minmax(0, 1fr); gap: 16px; align-items: center; padding: 16px; border: 1px solid #dfe7f4; border-radius: 8px; background: #f8fbff; }
    .alumni-profile-head .xl { width: 70px; height: 70px; color: #fff; }
    .alumni-profile-head h3 { margin: 0; color: #111827; font-size: 22px; }
    .alumni-profile-head h3 em { margin-left: 8px; padding: 4px 9px; border-radius: 999px; background: #eaf9f3; color: #0f9f73; font-size: 12px; font-style: normal; }
    .alumni-profile-head p, .alumni-profile-head small, .alumni-profile-head b { display: block; margin: 5px 0 0; color: #667085; }
    .alumni-profile-head b, .drawer-job-list em { color: #145dff; font-style: normal; font-weight: 950; }
    .profile-section-grid, .schedule-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    .profile-section-grid article, .match-reason-card, .drawer-job-list article, .guide-list article { padding: 14px; border: 1px solid #e5ecf7; border-radius: 8px; background: #fff; }
    .profile-section-grid h3, .drawer-job-list h3, .match-reason-card h3 { margin: 0 0 10px; color: #111827; font-size: 16px; }
    .profile-section-grid p, .profile-section-grid span, .match-reason-card p, .guide-list p { display: block; margin: 0 0 7px; color: #53627d; font-size: 13px; line-height: 1.65; }
    .drawer-job-list { display: grid; gap: 10px; }
    .drawer-job-list article { grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; }
    .drawer-job-list strong, .drawer-job-list small { display: block; }
    .drawer-job-list small { margin-top: 4px; color: #667085; }
    .drawer-job-list button, .student-drawer footer button, .student-modal footer button, .student-modal > button.primary { min-height: 38px; padding: 0 14px; border: 1px solid #c8d7ff; border-radius: 8px; background: #fff; color: #145dff; font-weight: 950; }
    .student-drawer > footer { position: sticky; bottom: 0; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; margin-top: 20px; padding: 16px 26px; border-top: 1px solid #edf1f8; background: #fff; }
    .student-drawer footer .primary, .student-modal .primary, .student-modal > button.primary { border-color: #145dff; background: #145dff; color: #fff; box-shadow: 0 12px 22px rgba(20,93,255,.18); }
    .modal-backdrop { display: grid; place-items: center; padding: 24px; }
    .student-modal { width: min(560px, calc(100vw - 32px)); max-height: calc(100vh - 48px); overflow: auto; border-radius: 8px; background: #fff; box-shadow: 0 24px 70px rgba(15,23,42,.26); }
    .student-modal > p, .referral-apply-dialog label, .apply-summary, .status.warning { margin-inline: 24px; }
    .student-modal label, .schedule-form label { display: grid; gap: 8px; color: #344054; font-size: 13px; font-weight: 900; }
    .referral-apply-dialog { display: grid; gap: 14px; padding-bottom: 20px; }
    .apply-summary { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; padding: 14px; border: 1px solid #dfe7f4; border-radius: 8px; background: #f8fbff; }
    .student-modal input, .student-modal select, .student-modal textarea, .schedule-form input, .schedule-form select, .schedule-form textarea { width: 100%; min-height: 42px; padding: 0 12px; border: 1px solid #dfe7f4; border-radius: 8px; background: #fff; color: #111827; outline: 0; }
    .student-modal textarea, .schedule-form textarea { min-height: 108px; padding: 12px; resize: vertical; line-height: 1.7; }
    .inline-check { display: flex !important; align-items: center; gap: 8px; }
    .inline-check input { width: 16px !important; min-height: 16px !important; padding: 0; }
    .status.warning { padding: 10px 12px; border: 1px solid #fed7aa; border-radius: 8px; background: #fff7ed; color: #b45309; font-weight: 900; }
    .schedule-form .full { grid-column: 1 / -1; }
    .guide-list, .progress-steps { display: grid; gap: 12px; padding-bottom: 24px; }
    .progress-steps { margin: 18px 24px; }
    .progress-steps span { padding: 10px 12px; border: 1px solid #e3eaf6; border-radius: 8px; background: #f8fbff; color: #667085; font-weight: 900; }
    .progress-steps span.done { border-color: #b7dcff; background: #eef6ff; color: #145dff; }
    .student-modal footer { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; padding: 16px 24px 0; border-top: 1px solid #edf1f8; }
    .warm-hero .hero-content h1 { color: #111827; }
    .community-filter-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 18px; border-bottom: 1px solid #edf1f8; background: #f8fbff; color: #344054; font-weight: 900; }
    .community-filter-bar button { min-height: 30px; padding: 0 12px; border: 1px solid #c8d7ff; border-radius: 8px; background: #fff; color: #145dff; font-size: 12px; font-weight: 950; }
    .community-list-fade { animation: communityFade .22s ease both; }
    .community-list-fade.refreshing { opacity: .35; transform: translateY(4px); }
    .discussion-list article { display: grid; grid-template-columns: 76px minmax(0, 1fr) 130px; gap: 20px; min-height: 128px; padding: 22px; border-top: 1px solid #edf1f8; }
    .discussion-list article:first-child, .community-filter-bar + .community-list-fade article:first-child { border-top: 0; }
    .community-topic-card { cursor: pointer; outline: 0; transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease, background .18s ease; }
    .community-topic-card:hover, .community-topic-card:focus-visible { transform: translateY(-3px); background: #fbfdff; box-shadow: 0 16px 28px rgba(31, 48, 90, .07); }
    .community-topic-card.new-item { animation: newTopicFade .46s ease both; }
    .heat-box { display: grid; width: 62px; height: 72px; place-items: center; align-content: center; border-radius: 9px; background: #f5f7fb; color: #ef6c22; }
    .discussion-list h2 { margin: 0 0 8px; color: #111827; font-size: 20px; }
    .discussion-list p { margin: 0 0 12px; color: #667085; line-height: 1.55; }
    .post-meta { display: flex; flex-wrap: wrap; gap: 10px; color: #667085; font-size: 13px; }
    .post-meta em { padding: 4px 9px; border-radius: 5px; background: #f1f5fb; color: #667085; font-style: normal; font-weight: 800; }
    .discussion-list aside { display: grid; justify-items: end; align-content: center; gap: 8px; color: #667085; }
    .discussion-list aside span { color: #667085; font-size: 18px; font-weight: 950; }
    .discussion-list aside button { border: 0; background: transparent; color: #ef8a18; font-weight: 900; }
    .hot-topic-card article { display: grid; grid-template-columns: 30px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 14px 20px; border-top: 1px solid #edf1f8; cursor: pointer; transition: background .18s ease, transform .18s ease; outline: 0; }
    .hot-topic-card article:hover, .hot-topic-card article:focus-visible, .hot-topic-card article.active { background: #f4f8ff; transform: translateY(-2px); }
    .hot-topic-card article span { display: grid; width: 24px; height: 24px; place-items: center; border-radius: 6px; background: #ff7f32; color: #fff; font-size: 12px; font-weight: 950; }
    .hot-topic-card article.active span { background: #145dff; }
    .hot-topic-card article strong { color: #111827; }
    .hot-topic-card article small { color: #667085; }
    .mood-card { padding-bottom: 18px; }
    .mood-card p { margin: 16px 20px; color: #667085; }
    .mood-line { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; padding: 0 20px 18px; }
    .mood-line button { min-height: 54px; border: 1px solid #e0e7f2; border-radius: 999px; background: #fff; color: #667085; font-weight: 900; transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease, background .18s ease; }
    .mood-line button.active { border-color: #145dff; background: #145dff; color: #fff; transform: scale(1.08); box-shadow: 0 0 0 6px rgba(20, 93, 255, .12), 0 12px 22px rgba(20, 93, 255, .18); }
    .mood-note { display: block; margin: -4px 20px 14px; color: #667085; font-weight: 850; }
    .outline-wide { width: calc(100% - 40px); margin: 0 20px; }
    .mood-suggestion { margin: 14px 20px 0; padding: 12px; border: 1px solid #dbe7ff; border-radius: 8px; background: #f5f9ff; color: #344054; font-size: 13px; line-height: 1.65; font-weight: 800; }
    .mood-trend { display: grid; gap: 10px; margin: 16px 20px 0; }
    .mood-trend strong { color: #344054; font-size: 13px; }
    .mood-trend div { display: flex; align-items: center; gap: 8px; }
    .mood-trend span { width: 12px; height: 12px; border-radius: 999px; background: #d8e2f3; box-shadow: 0 0 0 3px rgba(216, 226, 243, .4); }
    .mood-trend span.current { background: #145dff; box-shadow: 0 0 0 4px rgba(20, 93, 255, .12); }
    .tip-card { padding: 24px; border: 1px solid #f2dfc8; border-radius: 10px; background: linear-gradient(145deg, #fff8ed, #fff); box-shadow: 0 14px 30px rgba(31, 48, 90, .05); }
    .tip-card strong { color: #111827; font-size: 18px; }
    .tip-card p { color: #344054; line-height: 1.8; }
    .tip-card small { color: #667085; }
    .tip-actions { display: flex; gap: 10px; margin-top: 16px; }
    .tip-actions button { min-height: 34px; padding: 0 13px; border: 1px solid #f0d7b9; border-radius: 8px; background: #fff; color: #9a5b13; font-weight: 900; }
    .tip-actions button.active { border-color: #145dff; background: #eef4ff; color: #145dff; }
    .sheet-backdrop, .dialog-backdrop { position: fixed; inset: 0; z-index: 70; background: rgba(15, 23, 42, .26); backdrop-filter: blur(2px); animation: overlayFade .22s ease both; }
    .community-sheet { position: fixed; top: 0; right: 0; bottom: 0; z-index: 80; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; width: min(740px, calc(100vw - 28px)); background: #fff; box-shadow: -24px 0 56px rgba(15, 23, 42, .22); animation: sheetIn .24s ease both; }
    .community-sheet form { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; min-height: 100%; }
    .ask-sheet { width: min(560px, calc(100vw - 28px)); }
    .experience-sheet { width: min(840px, calc(100vw - 28px)); }
    .sheet-header { display: flex; justify-content: space-between; gap: 18px; padding: 24px 26px 18px; border-bottom: 1px solid #edf1f8; background: linear-gradient(180deg, #f8fbff, #fff); }
    .sheet-header h2 { margin: 4px 0 0; color: #111827; font-size: 24px; line-height: 1.28; }
    .sheet-header p { margin: 8px 0 0; color: #667085; line-height: 1.6; font-weight: 750; }
    .sheet-kicker { display: inline-flex; color: #145dff; font-size: 12px; font-weight: 950; letter-spacing: .04em; text-transform: uppercase; }
    .sheet-close { flex: 0 0 auto; width: 36px; height: 36px; border: 1px solid #dfe7f4; border-radius: 8px; background: #fff; color: #53627d; font-size: 24px; line-height: 1; }
    .sheet-close:hover { border-color: #145dff; color: #145dff; }
    .sheet-body { min-height: 0; overflow: auto; padding: 22px 26px; }
    .sheet-footer { display: flex; justify-content: flex-end; gap: 10px; padding: 16px 26px; border-top: 1px solid #edf1f8; background: #fff; }
    .sheet-section-title { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 24px 0 12px; }
    .sheet-section-title h3 { margin: 0; color: #111827; font-size: 17px; }
    .sheet-section-title span { color: #667085; font-size: 13px; font-weight: 850; }
    .detail-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
    .detail-tags span { padding: 5px 10px; border-radius: 6px; background: #f1f5fb; color: #53627d; font-size: 12px; font-weight: 900; }
    .topic-full-text { margin: 0; color: #344054; font-size: 15px; line-height: 1.9; white-space: pre-wrap; }
    .topic-actions { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-top: 20px; }
    .topic-actions button, .tag-picker button, .ghost-action, .primary-action { min-height: 38px; padding: 0 14px; border-radius: 8px; font-weight: 950; }
    .topic-actions button { border: 1px solid #dbe5f5; background: #fff; color: #53627d; }
    .topic-actions button:hover, .topic-actions button.active { border-color: #145dff; background: #eef4ff; color: #145dff; }
    .reply-section { padding-bottom: 8px; }
    .reply-card { display: grid; grid-template-columns: 42px minmax(0, 1fr); gap: 12px; padding: 16px 0; border-top: 1px solid #edf1f8; }
    .reply-card.featured { margin: 0 -10px; padding-inline: 10px; border-radius: 8px; background: #f8fbff; }
    .reply-avatar { display: grid; width: 42px; height: 42px; place-items: center; border-radius: 999px; background: linear-gradient(145deg, #145dff, #111827); color: #fff; font-weight: 950; }
    .reply-card header { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .reply-card header strong { color: #111827; }
    .reply-card header span, .reply-card footer button { color: #667085; font-size: 12px; font-weight: 850; }
    .reply-card header em { padding: 3px 7px; border-radius: 999px; background: #fff4e3; color: #b45309; font-size: 11px; font-style: normal; font-weight: 950; }
    .reply-card p { margin: 8px 0 10px; color: #344054; line-height: 1.75; }
    .reply-card footer { display: flex; gap: 12px; }
    .reply-card footer button { border: 0; background: transparent; }
    .reply-card footer button.active { color: #145dff; }
    .reply-composer { display: grid; grid-template-columns: minmax(0, 1fr) auto; }
    .reply-composer input, .sheet-form input, .sheet-form textarea, .sheet-form select, .inline-add input, .dialog-body input { width: 100%; min-height: 42px; padding: 0 12px; border: 1px solid #dfe7f4; border-radius: 8px; background: #fff; color: #111827; outline: 0; }
    .reply-composer input:focus, .sheet-form input:focus, .sheet-form textarea:focus, .sheet-form select:focus, .inline-add input:focus, .dialog-body input:focus { border-color: #145dff; box-shadow: 0 0 0 3px rgba(20, 93, 255, .1); }
    .reply-composer button, .primary-action { border: 0; background: #145dff; color: #fff; box-shadow: 0 12px 22px rgba(20, 93, 255, .18); }
    .sheet-form { display: grid; gap: 16px; }
    .sheet-form label, .form-block, .dialog-body label { display: grid; gap: 8px; color: #344054; font-size: 13px; font-weight: 900; }
    .sheet-form label small { justify-self: end; color: #98a2b3; font-size: 12px; }
    .sheet-form textarea { min-height: 122px; padding: 12px; resize: vertical; line-height: 1.7; }
    .sheet-form .experience-editor { min-height: 230px; }
    .sheet-grid-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    .tag-picker { display: flex; flex-wrap: wrap; gap: 8px; }
    .tag-picker button { min-height: 32px; border: 1px solid #dfe7f4; background: #fff; color: #53627d; font-size: 12px; }
    .tag-picker button.active { border-color: #145dff; background: #eef4ff; color: #145dff; }
    .inline-add { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; }
    .inline-add button { min-height: 42px; padding: 0 14px; border: 1px solid #c8d7ff; border-radius: 8px; background: #fff; color: #145dff; font-weight: 950; }
    .switch-row { grid-template-columns: minmax(0, 1fr) auto; align-items: center; padding: 12px; border: 1px solid #edf1f8; border-radius: 8px; background: #f8fbff; }
    .ui-switch { position: relative; width: 46px; height: 26px; border: 0; border-radius: 999px; background: #cbd5e1; transition: background .18s ease; }
    .ui-switch i { position: absolute; left: 3px; top: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; box-shadow: 0 2px 6px rgba(15, 23, 42, .18); transition: transform .18s ease; }
    .ui-switch.on { background: #145dff; }
    .ui-switch.on i { transform: translateX(20px); }
    .ghost-action { border: 1px solid #dfe7f4; background: #fff; color: #53627d; }
    .primary-action:disabled { opacity: .7; cursor: wait; }
    .preview-panel h2 { margin: 8px 0; color: #111827; }
    .preview-meta { margin: 0 0 14px; color: #667085; font-weight: 850; }
    .success-panel { display: grid; align-content: center; justify-items: center; gap: 14px; text-align: center; }
    .success-panel strong { color: #145dff; font-size: 26px; }
    .success-panel p { max-width: 420px; margin: 0; color: #667085; line-height: 1.7; }
    .success-panel div { display: flex; gap: 10px; margin-top: 8px; }
    .mood-dialog { position: fixed; left: 50%; top: 50%; z-index: 90; width: min(460px, calc(100vw - 32px)); overflow: hidden; border: 1px solid #dfe7f4; border-radius: 10px; background: #fff; box-shadow: 0 24px 60px rgba(15, 23, 42, .22); transform: translate(-50%, -50%); animation: dialogIn .22s ease both; }
    .mood-dialog header, .mood-dialog footer { display: flex; justify-content: space-between; gap: 12px; padding: 18px 20px; border-bottom: 1px solid #edf1f8; }
    .mood-dialog footer { justify-content: flex-end; border-top: 1px solid #edf1f8; border-bottom: 0; }
    .mood-dialog h2 { margin: 4px 0 0; color: #111827; }
    .dialog-body { display: grid; gap: 16px; padding: 18px 20px; }
    .mood-dialog-options { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
    .mood-dialog-options button { min-height: 42px; border: 1px solid #dfe7f4; border-radius: 999px; background: #fff; color: #667085; font-size: 12px; font-weight: 950; }
    .mood-dialog-options button.active { border-color: #145dff; background: #145dff; color: #fff; box-shadow: 0 0 0 5px rgba(20, 93, 255, .12); }
    @keyframes sheetIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
    @keyframes overlayFade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes dialogIn { from { opacity: 0; transform: translate(-50%, -48%) scale(.98); } to { opacity: 1; transform: translate(-50%, -50%) scale(1); } }
    @keyframes newTopicFade { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes communityFade { from { opacity: .45; } to { opacity: 1; } }
    .compact-assistant { grid-template-columns: minmax(0, 1fr) 130px; }
    .compact-assistant img { width: 130px; }
    .stage-card { display: grid; grid-template-columns: 100px minmax(0, 220px) 54px; gap: 12px; align-items: center; width: min(500px, 100%); margin-top: 26px; }
    .stage-card small, .stage-card strong, .stage-card em { display: block; }
    .stage-card small { grid-column: 1 / -1; color: #53627d; font-weight: 800; }
    .stage-card strong { color: #111827; font-size: 22px; }
    .stage-card em { color: #667085; font-style: normal; }
    .growth-workbench { display: grid; grid-template-columns: .88fr 1.42fr; gap: 12px; align-items: stretch; }
    .growth-task-list { padding: 0 14px 8px; }
    .task-list.detailed .task-item { min-height: 66px; border-bottom: 1px solid #edf1f8; }
    .task-list.detailed .task-item:last-child { border-bottom: 0; }
    .growth-task-list .task-item > span { width: 16px; height: 16px; border: 2px solid #c7d2e4; border-radius: 999px; background: #fff; }
    .growth-task-list .task-item > span.done, .path-list article.done span { border-color: #15b981; background: #15b981; }
    .growth-task-list .task-item strong { display: block; color: #111827; font-size: 14px; }
    .growth-task-list .task-item small { color: #667085; font-size: 12px; }
    .growth-task-list aside { display: grid; gap: 6px; justify-items: end; }
    .growth-task-list time { color: #667085; font-size: 11px; font-weight: 800; }
    .task-status { min-width: 54px; padding: 4px 8px; border-radius: 6px; background: #fff4e3; color: #d97706; font-size: 11px; font-style: normal; font-weight: 900; text-align: center; }
    .task-status.done { background: #e8f8ef; color: #12a26b; }
    .growth-add-task { min-height: 40px; margin: 0 16px 14px; border: 0; border-top: 1px solid #edf1f8; background: #fff; color: #6b7b95; font-weight: 900; }
    .growth-insight-card { overflow: hidden; }
    .insight-tabs { display: flex; gap: 28px; align-items: center; height: 100%; }
    .insight-tabs button { position: relative; min-height: 48px; border: 0; background: transparent; color: #344054; font-weight: 950; }
    .insight-tabs button.active { color: #145dff; }
    .insight-tabs button.active::after { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; border-radius: 999px; background: #145dff; content: ""; }
    .growth-insight-body { display: grid; grid-template-columns: minmax(230px, .9fr) minmax(0, 1.1fr); gap: 16px; padding: 10px 18px 16px; }
    .radar-card { min-height: auto; }
    .radar-visual { position: relative; width: 230px; height: 230px; margin: 6px auto 12px; }
    .radar-visual svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    .radar-grid polygon, .radar-grid line { fill: none; stroke: rgba(20, 93, 255, .18); stroke-width: 1.5; }
    .radar-fill { fill: rgba(49, 111, 255, .2); }
    .radar-stroke { fill: none; stroke: #145dff; stroke-width: 3.2; stroke-linecap: round; stroke-linejoin: round; }
    .radar-dots circle { fill: #145dff; stroke: #fff; stroke-width: 2; }
    .radar-visual > span { position: absolute; left: 50%; top: 50%; z-index: 1; display: grid; width: 68px; height: 68px; place-items: center; align-content: center; border-radius: 999px; background: #fff; color: #145dff; font-weight: 950; box-shadow: 0 12px 24px rgba(20, 93, 255, .12); transform: translate(-50%, -50%); }
    .radar-visual > span strong { font-size: 32px; line-height: 1; }
    .radar-visual > span small { color: #667085; font-size: 11px; font-weight: 850; }
    .radar-visual em { position: absolute; z-index: 2; color: #53627d; font-size: 12px; font-style: normal; font-weight: 850; transform: translate(-50%, -50%); white-space: nowrap; }
    .radar-visual em strong { display: block; color: #111827; text-align: center; }
    .path-list { display: grid; align-content: center; }
    .path-list article { display: grid; grid-template-columns: 22px minmax(0, 1fr) auto; gap: 10px; align-items: center; min-height: 56px; border-bottom: 1px solid #edf1f8; }
    .path-list article:last-child { border-bottom: 0; }
    .path-list article span { position: relative; width: 16px; height: 16px; border: 2px solid #d0d8e8; border-radius: 999px; }
    .path-list article.current span { border-color: #145dff; background: #145dff; box-shadow: 0 0 0 4px rgba(20, 93, 255, .12); }
    .path-list strong, .path-list small { display: block; }
    .path-list strong { color: #111827; font-size: 13px; }
    .path-list small, .path-list em { color: #667085; font-size: 11px; font-style: normal; }
    .improvement-card > div:last-child { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; padding: 18px; }
    .improvement-card article { min-height: 150px; padding: 20px; border-radius: 10px; background: #f3f7ff; }
    .improvement-card article.green { background: #edf9f5; }
    .improvement-card article.purple { background: #f4f0ff; }
    .improvement-card article.orange { background: #fff5e8; }
    .improvement-card strong { color: #145dff; font-size: 17px; }
    .improvement-card p { color: #53627d; line-height: 1.65; }
    .improvement-card button { min-height: 32px; border: 1px solid #c8d7ff; border-radius: 999px; background: #fff; color: #145dff; font-weight: 900; }
    .goal-card { padding-bottom: 18px; }
    .goal-card article { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; margin: 18px; padding: 18px; border-radius: 10px; background: #f4f8ff; }
    .goal-card article strong { font-size: 17px; }
    .goal-card article span { color: #145dff; font-size: 24px; font-weight: 950; }
    .goal-card article p { grid-column: 1 / -1; margin: 0; color: #667085; }
    .goal-card label { display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 10px; align-items: center; margin: 0 20px 14px; color: #344054; }
    .goal-card label span { width: 16px; height: 16px; border: 2px solid #aab5c6; border-radius: 999px; }
    .goal-card label span.done { border-color: #145dff; background: #145dff; }
    .goal-card label i, .goal-card label em { grid-column: 2; }
    .goal-card label em { color: #667085; font-style: normal; font-size: 12px; }
    .badge-card > div:last-child { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; padding: 18px; }
    .badge-card article { display: grid; justify-items: center; gap: 8px; text-align: center; }
    .badge-card article span { width: 56px; height: 56px; border-radius: 18px; background: linear-gradient(145deg, #f7b955, #dc7a21); box-shadow: inset 0 0 0 6px rgba(255, 255, 255, .35); }
    .badge-card strong { font-size: 13px; }
    .badge-card small { color: #667085; font-size: 11px; }
    .learning-card article { grid-template-columns: 84px minmax(0, 1fr) auto; }
    .learning-card img { width: 84px; height: 58px; }
    :host { background: #f9fbff; }
    .console-main { padding: 0 20px 24px; }
    .console-topbar { min-height: 72px; grid-template-columns: minmax(540px, 1fr) minmax(250px, 330px) 40px auto; gap: 16px; background: rgba(249, 251, 255, .92); }
    .top-tabs { height: 72px; gap: 32px; }
    .top-tabs a { height: 72px; font-size: 14px; }
    .top-tabs a.active::after { bottom: 12px; }
    .search-box { min-height: 38px; }
    .profile-menu i, .avatar { width: 40px; height: 40px; }
    .student-dashboard, .page-layout { grid-template-columns: minmax(0, 1fr) 410px; gap: 18px; }
    .student-dashboard { grid-template-columns: minmax(0, 1fr) 550px; }
    .main-lane, .right-lane { gap: 14px; }
    .right-lane { top: 86px; }
    .photo-hero { min-height: 224px; border-color: #dfe7f4; border-radius: 8px; box-shadow: 0 10px 24px rgba(38, 58, 107, .055); }
    .home-hero { min-height: 230px; }
    .jobs-hero, .referral-hero { min-height: 246px; }
    .resources-hero, .growth-hero, .assistant-hero, .community-hero { min-height: 220px; }
    .assistant-hero { grid-template-columns: minmax(0, 1fr) 270px; }
    .hero-content { padding: 28px 34px; }
    .hero-content h1 { font-size: 30px; line-height: 1.28; }
    .hero-content p { margin-top: 12px; font-size: 14px; line-height: 1.65; }
    .hero-actions { gap: 12px; margin-top: 22px; }
    .hero-actions a, .hero-actions button, .hero-search button, .chat-input button { min-height: 40px; padding: 0 24px; }
    .hero-search { min-height: 48px; margin-top: 20px; }
    .hero-search button { min-height: 40px; }
    .filter-row { left: 34px; right: 34px; bottom: 14px; gap: 10px; }
    .filter-row button, .referral-filter button, .resource-filter button { min-height: 56px; padding: 0 14px; }
    .hero-numbers { gap: 30px; margin-top: 22px; }
    .assistant-robot { width: min(205px, 86%); height: 198px; }
    .metric-row { gap: 12px; }
    .metric-card, .panel-card { border-color: #dfe7f4; border-radius: 8px; box-shadow: 0 10px 24px rgba(31, 48, 90, .04); }
    .metric-card { grid-template-columns: 46px minmax(0, 1fr); gap: 12px; min-height: 88px; padding: 14px; }
    .metric-card > span { width: 42px; height: 42px; }
    .metric-card small, .metric-card em { font-size: 12px; }
    .metric-card strong { margin: 3px 0; font-size: 26px; }
    .panel-head { min-height: 52px; padding: 0 18px; }
    .panel-head h2 { font-size: 17px; }
    .opportunity-strip { gap: 12px; padding: 12px 14px 14px; }
    .opportunity-card { gap: 6px; }
    .opportunity-cover { height: 68px; }
    .opportunity-cover .logo-box { bottom: 8px; }
    .logo-box { width: 42px; height: 42px; border-radius: 8px; }
    .opportunity-card strong { margin-top: 6px; font-size: 14px; }
    .opportunity-card span, .opportunity-card small { font-size: 12px; }
    .tag-line { gap: 5px; }
    .tag-line em { min-height: 20px; padding: 0 7px; font-size: 11px; }
    .lower-grid { gap: 14px; grid-template-columns: minmax(0, 1.15fr) minmax(320px, .85fr); }
    .task-list { padding: 8px 16px 12px; }
    .task-item { min-height: 48px; gap: 10px; }
    .task-item strong { font-size: 13px; }
    .task-item small { margin-top: 3px; font-size: 11px; }
    .task-item em { padding: 4px 9px; font-size: 11px; }
    .consult-card { min-height: 168px; border-radius: 8px; }
    .consult-card div { padding: 24px 26px; }
    .consult-card h2 { font-size: 22px; }
    .consult-card p { margin-bottom: 14px; line-height: 1.55; }
    .score-layout { grid-template-columns: 132px minmax(0, 1fr); gap: 16px; padding: 18px 18px 8px; }
    .score-layout.compact { grid-template-columns: 126px minmax(0, 1fr); padding: 16px 18px 14px; }
    .score-ring { width: 124px; height: 124px; box-shadow: inset 0 0 0 8px #f6f8fc; }
    .score-ring strong { font-size: 38px; }
    .score-bars { gap: 10px; }
    .score-bars label { grid-template-columns: 82px minmax(0, 1fr) 38px; gap: 8px; }
    .readiness-card p { margin: 6px 18px 14px; padding: 10px 12px; font-size: 12px; }
    .assistant-banner { grid-template-columns: minmax(0, 1fr) 148px; min-height: 126px; padding: 18px; border-radius: 8px; }
    .assistant-banner h2 { margin: 6px 0 4px; font-size: 17px; }
    .assistant-banner p { margin-bottom: 10px; font-size: 12px; line-height: 1.5; }
    .assistant-banner a { min-height: 32px; padding: 0 16px; font-size: 12px; }
    .assistant-banner img { width: 146px; height: 116px; }
    .quick-resource .resource-mini-grid { gap: 8px; padding: 12px; }
    .resource-mini-grid button { grid-template-columns: 34px minmax(0, 1fr); gap: 8px; min-height: 54px; padding: 8px; }
    .resource-mini-grid span, .resource-card span, .recent-card span, .assistant-tools span, .list-panel span, .reminder-card span { width: 32px; height: 32px; border-radius: 8px; }
    .resource-mini-grid strong { font-size: 12px; }
    .resource-mini-grid small { font-size: 10px; }
    .alumni-mini article { grid-template-columns: 40px minmax(0, 1fr) auto; padding: 13px 14px; }
    .alumni-mini em { padding: 4px 9px; font-size: 11px; }
    .alumni-mini button, .outline-wide { min-height: 32px; padding: 0 14px; }
    .community-mini div { gap: 8px; padding: 14px; }
    .community-mini span { padding: 10px 6px; }
    .community-mini strong { font-size: 16px; }
    .tab-list button, .module-tabs button { min-height: 52px; }
    .sort-box button { min-height: 32px; }
    .job-row { grid-template-columns: 54px 138px minmax(0, 1fr) 126px 220px; gap: 14px; min-height: 106px; padding: 12px 16px; }
    .company-logo { width: 48px; height: 48px; }
    .job-company strong, .job-info strong { font-size: 16px; }
    .job-company small, .job-company em, .job-info small { margin-top: 4px; font-size: 12px; }
    .job-info div { gap: 6px; margin-top: 8px; }
    .job-info em { padding: 3px 7px; font-size: 11px; }
    .job-pay strong { font-size: 16px; }
    .job-pay span { margin-top: 7px; font-size: 22px; }
    .job-actions { gap: 8px; }
    .job-actions button { min-height: 36px; }
    .suggestion-card article, .interview-card article, .recent-card article, .reminder-card article, .communication-card article, .topic-card article, .rank-card article, .learning-card article { padding: 12px 16px; }
    .interview-card time { width: 50px; height: 50px; font-size: 20px; }
    .match-card > button { min-height: 32px; margin: 0 18px 18px; }
    .assistant-tools { gap: 12px; }
    .assistant-tools button { grid-template-columns: 46px minmax(0, 1fr); gap: 10px; min-height: 76px; padding: 14px; border-radius: 8px; box-shadow: 0 10px 24px rgba(31, 48, 90, .04); }
    .chat-body { gap: 12px; padding: 18px; }
    .bubble.user { padding: 12px 16px; line-height: 1.55; }
    .assistant-answer { grid-template-columns: 42px minmax(0, 1fr); gap: 12px; }
    .assistant-answer article { padding: 14px 16px; line-height: 1.58; }
    .prompt-row { gap: 8px; padding-left: 54px; }
    .chat-input { margin: 0 18px 16px; }
    .three-panel-row { gap: 12px; }
    .list-panel article { min-height: 50px; padding: 8px 14px; }
    .advice-card article { margin: 14px; padding: 14px; }
    .advice-card article p { margin: 8px 0 10px; }
    .advice-card article button { min-height: 32px; margin-top: 10px; }
    .advice-card ul { gap: 10px; padding: 0 18px 18px; }
    .module-tabs { min-height: 56px; padding: 0 24px; border-radius: 8px; }
    .resource-filter, .referral-filter { gap: 12px; padding: 10px 0; }
    .resource-filter button, .resource-filter label { min-height: 36px; }
    .resource-grid { gap: 14px; }
    .resource-card { gap: 12px; min-height: 150px; padding: 16px; border-radius: 8px; box-shadow: 0 10px 24px rgba(31, 48, 90, .04); }
    .resource-card h2 { margin-bottom: 6px; font-size: 15px; }
    .resource-card p { margin-bottom: 10px; font-size: 12px; line-height: 1.48; }
    .resource-card > img { width: 80px; height: 60px; }
    .resource-card footer { gap: 12px; font-size: 12px; }
    .resource-card footer button { min-height: 30px; padding: 0 14px; }
    .course-pack > div:last-child { gap: 12px; padding: 14px; }
    .course-pack article { grid-template-columns: 78px minmax(0, 1fr); gap: 10px; padding: 10px; border-radius: 8px; }
    .course-pack img, .learning-card img, .topic-card img { width: 78px; height: 58px; }
    .course-pack small { margin: 4px 0 6px; font-size: 11px; }
    .referral-filter { grid-template-columns: repeat(5, minmax(0, 1fr)) 78px; }
    .alumni-row { grid-template-columns: 58px 210px minmax(0, 1fr) 196px; gap: 14px; min-height: 94px; padding: 11px 16px; }
    .alumni-row h3 { font-size: 17px; }
    .alumni-actions { gap: 7px; }
    .alumni-actions span { padding: 5px 10px; font-size: 12px; }
    .alumni-actions button { min-height: 32px; }
    .panel-more { min-height: 36px; margin-bottom: 12px; }
    .compact-strip { padding-top: 12px; }
    .active-alumni > div:last-child { gap: 10px; padding: 14px; }
    .active-alumni .avatar { width: 48px; height: 48px; }
    .stat-box-row { gap: 10px; padding: 14px; }
    .stat-box-row span { padding: 14px 8px; }
    .stat-box-row strong { font-size: 23px; }
    .referral-line-chart { height: 150px; margin: 0 18px 18px; }
    .referral-events-card article { grid-template-columns: 36px minmax(0, 1fr) auto; padding: 12px 16px; }
    .discussion-list article { grid-template-columns: 66px minmax(0, 1fr) 118px; gap: 16px; min-height: 112px; padding: 18px; }
    .heat-box { width: 56px; height: 62px; }
    .discussion-list h2 { margin-bottom: 6px; font-size: 18px; }
    .discussion-list p { margin-bottom: 10px; line-height: 1.45; }
    .hot-topic-card article { padding: 12px 18px; }
    .mood-card { padding-bottom: 14px; }
    .mood-card p { margin: 14px 18px; }
    .mood-line { padding: 0 18px 14px; }
    .mood-line button { min-height: 46px; }
    .tip-card { padding: 20px; }
    .compact-assistant { grid-template-columns: minmax(0, 1fr) 118px; }
    .compact-assistant img { width: 118px; }
    .stage-card { grid-template-columns: 94px minmax(0, 210px) 52px; margin-top: 22px; }
    .task-list.detailed .task-item { min-height: 56px; }
    .radar-card { min-height: 302px; }
    .radar-visual { width: 224px; height: 224px; margin: 24px auto 28px; }
    .radar-visual > span { width: 74px; height: 74px; }
    .radar-visual > span strong { font-size: 30px; }
    .path-card article { min-height: 62px; padding: 0 16px; }
    .improvement-card > div:last-child { gap: 12px; padding: 14px; }
    .improvement-card article { min-height: 130px; padding: 16px; border-radius: 8px; }
    .improvement-card strong { font-size: 16px; }
    .improvement-card p { line-height: 1.52; }
    .goal-card { padding-bottom: 14px; }
    .goal-card article { margin: 14px; padding: 14px; }
    .goal-card label { margin: 0 18px 12px; }
    .badge-card > div:last-child { gap: 10px; padding: 14px; }
    .badge-card article span { width: 50px; height: 50px; border-radius: 14px; }
    .learning-card article { grid-template-columns: 76px minmax(0, 1fr) auto; }
    .learning-card img { width: 76px; height: 52px; }
    .student-dashboard .right-lane { gap: 12px; }
    .student-dashboard .readiness-card .score-layout { grid-template-columns: 116px minmax(0, 1fr); gap: 12px; padding: 14px 16px 4px; }
    .student-dashboard .readiness-card .score-ring { width: 108px; height: 108px; }
    .student-dashboard .readiness-card .score-ring strong { font-size: 34px; }
    .student-dashboard .readiness-card .score-bars { gap: 8px; }
    .student-dashboard .readiness-card p { margin: 4px 16px 12px; padding: 8px 10px; }
    .student-dashboard .assistant-banner { min-height: 112px; grid-template-columns: minmax(0, 1fr) 122px; padding: 14px 16px; }
    .student-dashboard .assistant-banner img { width: 122px; height: 96px; }
    .student-dashboard .quick-resource .panel-head,
    .student-dashboard .alumni-mini .panel-head,
    .student-dashboard .community-mini .panel-head { min-height: 46px; }
    .student-dashboard .quick-resource .resource-mini-grid { gap: 6px; padding: 10px; }
    .student-dashboard .resource-mini-grid button { grid-template-columns: 30px minmax(0, 1fr); min-height: 46px; padding: 6px; }
    .student-dashboard .resource-mini-grid span { width: 28px; height: 28px; }
    .student-dashboard .resource-mini-grid strong { font-size: 11px; line-height: 1.2; }
    .student-dashboard .resource-mini-grid small { font-size: 10px; line-height: 1.15; }
    .student-dashboard .alumni-mini article { min-height: 62px; padding: 10px 14px; }
    .student-dashboard .alumni-mini em { margin-top: 4px; }
    .student-dashboard .community-mini div { padding: 10px 12px; }
    .student-dashboard .community-mini span { padding: 8px 4px; }
    .student-dashboard .community-mini strong { font-size: 15px; }
    .assistant-layout .assistant-hero { min-height: 210px; }
    .assistant-layout .hero-content h1 { font-size: 28px; }
    .assistant-layout .assistant-robot { width: 188px; height: 182px; }
    .assistant-layout .assistant-tools button { grid-template-columns: 42px minmax(0, 1fr); min-height: 72px; padding: 12px 14px; }
    .assistant-tools button > span { grid-row: 1 / 3; }
    .assistant-tools small { grid-column: 2; margin-top: 2px; font-size: 12px; line-height: 1.3; }
    .assistant-layout .chat-body { gap: 10px; padding: 14px 18px; }
    .assistant-layout .bubble.user { max-width: 62%; padding: 10px 14px; font-size: 13px; line-height: 1.45; }
    .assistant-layout .assistant-answer article { padding: 12px 14px; font-size: 13px; line-height: 1.48; }
    .assistant-layout .assistant-answer p { margin: 6px 0; }
    .assistant-layout .assistant-answer ol { padding-left: 18px; }
    .assistant-layout .prompt-row { gap: 7px; padding-left: 52px; }
    .assistant-layout .prompt-row button { min-height: 28px; padding: 0 12px; font-size: 12px; }
    .assistant-layout .chat-input { min-height: 36px; margin: 0 18px 14px; }
    .assistant-layout .list-panel .panel-head { min-height: 44px; }
    .assistant-layout .list-panel article { grid-template-columns: 28px minmax(0, 1fr) auto; min-height: 42px; padding: 7px 12px; }
    .assistant-layout .list-panel button { min-height: 28px; }
    .assistant-layout .advice-card article { margin: 12px; padding: 12px; }
    .assistant-layout .advice-card ul { gap: 8px; padding: 0 16px 14px; }
    .assistant-layout .recent-card article,
    .assistant-layout .reminder-card article { padding: 10px 14px; }
    .resources-layout .photo-hero { min-height: 206px; }
    .resources-layout .module-tabs { min-height: 50px; }
    .resources-layout .resource-filter { padding: 8px 0; }
    .resources-layout .resource-card { min-height: 122px; padding: 13px 15px; gap: 10px; }
    .resources-layout .resource-card h2 { font-size: 14px; line-height: 1.28; }
    .resources-layout .resource-card p {
      display: -webkit-box;
      overflow: hidden;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      font-size: 12px;
      line-height: 1.42;
    }
    .resources-layout .resource-card > img { width: 70px; height: 52px; }
    .resources-layout .resource-card footer { font-size: 11px; }
    .resources-layout .course-pack .panel-head { min-height: 46px; }
    .resources-layout .course-pack > div:last-child { gap: 10px; padding: 12px; }
    .resources-layout .course-pack article { grid-template-columns: 68px minmax(0, 1fr); padding: 8px; }
    .resources-layout .course-pack img { width: 68px; height: 50px; }
    .resources-layout .course-pack strong { font-size: 13px; line-height: 1.25; }
    .resources-layout .course-pack small { font-size: 10px; line-height: 1.25; }
    .resources-layout .course-pack button { min-height: 26px; }
    .resources-layout .topic-card article { grid-template-columns: 70px minmax(0, 1fr); padding: 10px 14px; }
    .resources-layout .topic-card img { width: 70px; height: 52px; }
    .resources-layout .rank-card article { min-height: 48px; padding: 10px 14px; }
    .resources-layout .rank-card small { font-size: 11px; }
    .referrals-layout .referral-hero { min-height: 224px; }
    .referrals-layout .hero-numbers { margin-top: 18px; }
    .referrals-layout .hero-search { margin-top: 18px; }
    .referrals-layout .referral-filter button { min-height: 48px; }
    .referrals-layout .alumni-row { grid-template-columns: 52px 200px minmax(0, 1fr) 184px; min-height: 82px; padding: 9px 14px; }
    .referrals-layout .alumni-row .avatar { width: 44px; height: 44px; }
    .referrals-layout .alumni-row h3 { font-size: 16px; }
    .referrals-layout .alumni-row strong,
    .referrals-layout .alumni-row small { margin-top: 3px; }
    .referrals-layout .alumni-actions button { min-height: 30px; }
    .referrals-layout .compact-strip .opportunity-card { padding: 10px 12px; }
    .referrals-layout .compact-strip .logo-box { width: 44px; height: 44px; }
    .referrals-layout .active-alumni .panel-head,
    .referrals-layout .referral-data .panel-head,
    .referrals-layout .communication-card .panel-head,
    .referrals-layout .referral-events-card .panel-head { min-height: 46px; }
    .referrals-layout .active-alumni > div:last-child { padding: 12px; }
    .referrals-layout .active-alumni .avatar { width: 44px; height: 44px; }
    .referrals-layout .stat-box-row { padding: 12px; }
    .referrals-layout .stat-box-row span { padding: 12px 8px; }
    .referrals-layout .referral-line-chart { height: 132px; margin: 0 16px 16px; }
    .referrals-layout .communication-card article,
    .referrals-layout .referral-events-card article { padding: 10px 14px; }
    .referrals-layout .referral-events-card article { grid-template-columns: 32px minmax(0, 1fr) auto; }
    .growth-layout .growth-hero { min-height: 210px; }
    .growth-layout .stage-card { margin-top: 18px; }
    .growth-layout .metric-card { min-height: 78px; }
    .growth-layout .growth-workbench { grid-template-columns: .82fr 1.45fr; gap: 12px; }
    .growth-layout .task-list.detailed .task-item { min-height: 48px; }
    .growth-layout .growth-insight-body { grid-template-columns: 210px minmax(0, 1fr); gap: 14px; padding: 8px 16px 12px; }
    .growth-layout .radar-visual { width: 198px; height: 198px; margin: 0 auto 8px; }
    .growth-layout .radar-visual > span { width: 66px; height: 66px; }
    .growth-layout .radar-visual > span strong { font-size: 28px; }
    .growth-layout .path-list article { min-height: 48px; }
    .growth-layout .improvement-card > div:last-child { gap: 10px; padding: 12px; }
    .growth-layout .improvement-card article { min-height: 112px; padding: 14px; }
    .growth-layout .improvement-card strong { font-size: 15px; }
    .growth-layout .improvement-card p { font-size: 12px; line-height: 1.42; }
    .growth-layout .goal-card article { margin: 12px; padding: 12px; }
    .growth-layout .goal-card label { margin: 0 16px 10px; }
    .growth-layout .badge-card > div:last-child { padding: 12px; }
    .growth-layout .badge-card article { gap: 6px; }
    .growth-layout .badge-card article span { width: 44px; height: 44px; }
    .growth-layout .learning-card article { padding: 10px 14px; }
    @media (min-width: 1221px) {
      .console-main { padding: 0 18px 0; }
      .console-topbar { min-height: 72px; }
      .top-tabs { height: 72px; }
      .top-tabs a { height: 72px; }
      .top-tabs a.active::after { bottom: 12px; }
      .student-dashboard, .page-layout { gap: 14px; }
      .student-dashboard { grid-template-columns: minmax(0, 1fr) 552px; }
      .main-lane, .right-lane { gap: 10px; }
      .photo-hero { min-height: 204px; }
      .home-hero { min-height: 222px; }
      .jobs-hero { min-height: 218px; }
      .referral-hero { min-height: 190px; }
      .resources-hero, .community-hero { min-height: 190px; }
      .growth-hero, .assistant-hero { min-height: 184px; }
      .hero-content { padding: 22px 30px; }
      .hero-content h1 { font-size: 28px; line-height: 1.25; }
      .hero-content p { margin-top: 8px; line-height: 1.48; }
      .hero-actions { margin-top: 16px; }
      .hero-search { min-height: 42px; margin-top: 14px; }
      .filter-row { bottom: 12px; }
      .filter-row button, .referral-filter button { min-height: 42px; }
      .metric-card { min-height: 72px; padding: 10px 12px; }
      .metric-card > span { width: 38px; height: 38px; }
      .metric-card strong { font-size: 23px; }
      .panel-head { min-height: 44px; }
      .opportunity-strip { padding: 10px 12px; }
      .opportunity-cover { height: 52px; }
      .opportunity-card strong { font-size: 13px; }
      .opportunity-card span, .opportunity-card small { font-size: 11px; }
      .tag-line em { min-height: 18px; font-size: 10px; }
      .lower-grid { gap: 12px; }
      .task-item { min-height: 40px; }
      .consult-card { min-height: 134px; }
      .consult-card div { padding: 18px 22px; }
      .consult-card h2 { font-size: 20px; }
      .student-dashboard .readiness-card .score-layout { grid-template-columns: 98px minmax(0, 1fr); padding: 10px 12px 0; }
      .student-dashboard .readiness-card .score-ring { width: 88px; height: 88px; }
      .student-dashboard .readiness-card .score-ring strong { font-size: 29px; }
      .student-dashboard .readiness-card .score-bars { gap: 5px; }
      .student-dashboard .readiness-card p { margin-bottom: 8px; }
      .student-dashboard .home-hero { min-height: 244px; }
      .student-dashboard .home-metrics .metric-card { min-height: 86px; padding: 12px 14px; }
      .student-dashboard .home-metrics .metric-card > span { width: 52px; height: 52px; }
      .student-dashboard .home-metrics .metric-card strong { font-size: 27px; }
      .student-dashboard .readiness-card .panel-head { min-height: 48px; }
      .student-dashboard .readiness-card .score-layout { grid-template-columns: 132px minmax(0, 1fr); gap: 14px; padding: 12px 16px 6px; }
      .student-dashboard .readiness-card .score-ring { width: 120px; height: 120px; box-shadow: inset 0 0 0 8px #f6f8fc; }
      .student-dashboard .readiness-card .score-ring strong { font-size: 35px; }
      .student-dashboard .readiness-card .score-ring span { font-size: 13px; }
      .student-dashboard .readiness-card .score-ring small { font-size: 9px; }
      .student-dashboard .readiness-card .score-bars { gap: 6px; }
      .student-dashboard .readiness-card p { margin: 0 16px 8px; padding: 7px 10px; }
      .student-dashboard .assistant-banner { min-height: 82px; padding: 10px 12px; }
      .student-dashboard .assistant-banner img { width: 92px; height: 70px; }
      .student-dashboard .resource-mini-grid button { min-height: 36px; }
      .student-dashboard .quick-resource .resource-mini-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 8px; gap: 6px; }
      .student-dashboard .quick-resource .resource-mini-grid button { min-height: 34px; padding: 4px 6px; }
      .student-dashboard .quick-resource .resource-mini-grid small { display: none; }
      .student-dashboard .alumni-mini article { min-height: 40px; padding: 4px 12px; }
      .student-dashboard .community-mini .panel-head,
      .student-dashboard .alumni-mini .panel-head,
      .student-dashboard .quick-resource .panel-head { min-height: 40px; }
      .student-dashboard .community-mini div { padding: 5px 8px; gap: 6px; }
      .student-dashboard .community-mini span { padding-block: 3px; }
      .student-dashboard .community-mini small { display: none; }
      .assistant-layout .assistant-hero { min-height: 178px; }
      .assistant-layout .assistant-robot { width: 158px; height: 154px; }
      .assistant-layout .assistant-tools button { min-height: 56px; padding: 8px 10px; }
      .assistant-layout .chat-body { padding: 10px 14px; }
      .assistant-layout .assistant-answer article { max-height: none; overflow: visible; }
      .assistant-layout .chat-input { margin-bottom: 10px; }
      .assistant-layout .list-panel article { min-height: 34px; padding-block: 5px; }
      .assistant-layout .right-lane .panel-head { min-height: 42px; }
      .assistant-layout .recent-card article,
      .assistant-layout .reminder-card article { min-height: 40px; padding-block: 7px; }
      .resources-layout .photo-hero { min-height: 184px; }
      .resources-layout .module-tabs { min-height: 46px; }
      .resources-layout .resource-filter { padding: 6px 0; }
      .resources-layout .resource-card { height: 104px; min-height: 0; padding: 10px 12px; overflow: hidden; }
      .resources-layout .resource-card span { width: 28px; height: 28px; font-size: 10px; }
      .resources-layout .resource-card h2 { margin-bottom: 4px; font-size: 13px; }
      .resources-layout .resource-card p { margin-bottom: 8px; -webkit-line-clamp: 2; }
      .resources-layout .resource-card > img { width: 62px; height: 46px; }
      .resources-layout .course-pack > div:last-child { padding: 10px; }
      .resources-layout .course-pack article { height: 88px; grid-template-columns: 62px minmax(0, 1fr); gap: 8px; overflow: hidden; }
      .resources-layout .course-pack img { width: 62px; height: 46px; }
      .resources-layout .course-pack button { min-height: 24px; }
      .resources-layout .topic-card article,
      .resources-layout .rank-card article { min-height: 42px; padding-block: 8px; }
      .referrals-layout .referral-hero { min-height: 170px; }
      .referrals-layout .hero-numbers { margin-top: 12px; }
      .referrals-layout .hero-search { margin-top: 12px; }
      .referrals-layout .hero-content { padding-block: 18px; }
      .referrals-layout .hero-search { min-height: 38px; }
      .referrals-layout .referral-filter { padding: 0; }
      .referrals-layout .referral-filter button { min-height: 38px; }
      .referrals-layout .alumni-row { min-height: 58px; padding: 5px 10px; }
      .referrals-layout .alumni-row .avatar { width: 34px; height: 34px; }
      .referrals-layout .alumni-row h3 { font-size: 15px; }
      .referrals-layout .alumni-actions { gap: 5px; }
      .referrals-layout .alumni-actions button { min-height: 25px; }
      .referrals-layout .panel-more { min-height: 28px; margin-bottom: 6px; }
      .referrals-layout .opportunity-strip-card .panel-head { min-height: 42px; }
      .referrals-layout .compact-strip .opportunity-card { min-height: 74px; padding: 5px 8px; overflow: hidden; }
      .referrals-layout .compact-strip .logo-box { width: 32px; height: 32px; }
      .referrals-layout .active-alumni > div:last-child { padding: 8px; }
      .referrals-layout .active-alumni .avatar { width: 36px; height: 36px; }
      .referrals-layout .stat-box-row { padding: 8px; }
      .referrals-layout .stat-box-row span { padding: 7px 6px; }
      .referrals-layout .stat-box-row strong { font-size: 21px; }
      .referrals-layout .referral-line-chart { height: 88px; margin: 0 12px 12px; }
      .referrals-layout .communication-card article,
      .referrals-layout .referral-events-card article { min-height: 42px; padding: 7px 10px; }
      .referrals-layout .communication-card small,
      .referrals-layout .referral-events-card em {
        display: -webkit-box;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 1;
      }
      .referrals-layout .referral-events-card article:nth-of-type(n + 2) { display: none; }
      .growth-layout .growth-hero { min-height: 176px; }
      .growth-layout .stage-card { margin-top: 10px; }
      .growth-layout .metric-card { min-height: 64px; }
      .growth-layout .task-list.detailed .task-item { min-height: 38px; }
      .growth-layout .radar-card { min-height: 220px; }
      .growth-layout .radar-visual { width: 158px; height: 158px; margin: 16px auto 16px; }
      .growth-layout .radar-visual > span { width: 54px; height: 54px; }
      .growth-layout .radar-visual > span strong { font-size: 24px; }
      .growth-layout .radar-visual > span small { font-size: 9px; }
      .growth-layout .radar-visual em { font-size: 10px; }
      .growth-layout .improvement-card > div:last-child { padding: 8px; }
      .growth-layout .improvement-card article { min-height: 84px; padding: 10px; overflow: hidden; }
      .growth-layout .improvement-card p { margin: 8px 0; -webkit-line-clamp: 2; display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; }
      .growth-layout .goal-card article { margin: 8px; padding: 9px; }
      .growth-layout .goal-card label { margin: 0 12px 6px; }
      .growth-layout .badge-card > div:last-child { padding: 8px; }
      .growth-layout .badge-card article span { width: 34px; height: 34px; }
      .growth-layout .learning-card article { min-height: 42px; padding: 7px 10px; }
      .growth-layout .learning-card img { width: 58px; height: 40px; }
    }
    @media (min-width: 1221px) {
      .resources-layout .resources-hero::before { width: 72%; opacity: .86; background-position: center center; }
      .resources-layout .resource-filter { gap: 10px; }
      .resources-layout .resource-filter button,
      .resources-layout .resource-filter label { min-height: 34px; padding: 0 14px; font-size: 12px; }
      .resources-layout .resource-filter span { font-size: 12px; }
      .resources-layout .resource-grid { gap: 12px; }
      .resources-layout .resource-card { height: 148px; grid-template-columns: minmax(0, 1fr) auto; padding: 16px 16px 12px; overflow: visible; }
      .resources-layout .resource-card .resource-copy { display: grid; grid-template-columns: 32px minmax(0, 1fr); gap: 12px; align-items: start; min-width: 0; }
      .resources-layout .resource-card span { position: relative; width: 30px; height: 36px; border-radius: 5px; background: linear-gradient(145deg, #1e63ff, #4b83ff); color: #fff; font-size: 8px; font-weight: 950; line-height: 1; align-content: end; padding-bottom: 4px; box-shadow: 0 8px 14px rgba(30, 99, 255, .14); }
      .resources-layout .resource-card span::before { position: absolute; inset: 0; width: auto; height: auto; border: 0; border-radius: inherit; background: linear-gradient(135deg, transparent 0 72%, rgba(255,255,255,.72) 73% 100%); content: ""; }
      .resources-layout .resource-card span.pdf { background: linear-gradient(145deg, #ff4f45, #e73128); }
      .resources-layout .resource-card span.ppt { background: linear-gradient(145deg, #ff8a22, #f26522); }
      .resources-layout .resource-card span.xls { background: linear-gradient(145deg, #19bd7e, #08a05f); }
      .resources-layout .resource-card span.new { background: linear-gradient(145deg, #645bff, #8b5cf6); }
      .resources-layout .resource-card h2 { margin: 1px 0 6px; font-size: 14px; line-height: 1.24; }
      .resources-layout .resource-card p { margin-bottom: 9px; font-size: 11px; line-height: 1.45; -webkit-line-clamp: 2; }
      .resources-layout .resource-card .tag-line em { min-height: 18px; padding: 0 6px; font-size: 10px; }
      .resources-layout .resource-card > img { width: 72px; height: 54px; align-self: center; }
      .resources-layout .resource-card footer { gap: 10px; align-self: end; font-size: 11px; }
      .resources-layout .resource-card footer button { min-height: 28px; padding: 0 14px; }
      .resources-layout .course-pack article { height: 76px; grid-template-columns: 58px minmax(0, 1fr); align-items: center; overflow: hidden; }
      .resources-layout .course-pack img { width: 58px; height: 42px; }
      .resources-layout .course-pack strong,
      .resources-layout .course-pack small { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 1; }
      .resources-layout .course-pack span { font-size: 11px; line-height: 1.1; }
      .resources-layout .course-pack small { margin: 2px 0 4px; font-size: 10px; line-height: 1.1; }
      .resources-layout .course-pack button { min-height: 22px; padding: 0 12px; font-size: 11px; }
      .resources-layout .right-lane { gap: 10px; }
      .resources-layout .topic-card article,
      .resources-layout .rank-card article { min-height: 44px; }
      .community-layout .community-hero::before { width: 70%; opacity: .84; background-position: center center; }
      .community-layout .module-tabs { min-height: 46px; }
      .community-layout .discussion-list article { grid-template-columns: 58px minmax(0, 1fr) 106px; gap: 14px; min-height: 92px; padding: 14px 18px; }
      .community-layout .heat-box { width: 46px; height: 50px; }
      .community-layout .discussion-list h2 { margin-bottom: 5px; font-size: 16px; line-height: 1.25; }
      .community-layout .discussion-list p { display: -webkit-box; overflow: hidden; margin-bottom: 8px; -webkit-box-orient: vertical; -webkit-line-clamp: 1; font-size: 12px; line-height: 1.35; }
      .community-layout .post-meta { gap: 6px; font-size: 11px; }
      .community-layout .post-meta em { padding: 3px 7px; }
      .community-layout .discussion-list aside { gap: 4px; }
      .community-layout .discussion-list aside button { font-size: 11px; line-height: 1.25; }
      .community-layout .hot-topic-card article { min-height: 42px; padding: 8px 14px; }
      .community-layout .mood-card { padding-bottom: 14px; }
      .community-layout .mood-card p { margin: 12px 16px 18px; font-size: 12px; }
      .community-layout .mood-line { position: relative; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; padding: 12px 16px 18px; }
      .community-layout .mood-line::before { position: absolute; left: 32px; right: 32px; top: 30px; height: 4px; border-radius: 999px; background: linear-gradient(90deg, #f4b0a8, #f7d7a5 32%, #dfe5ef 50%, #3c6dff 68%, #9be4c6); content: ""; }
      .community-layout .mood-line button { position: relative; z-index: 1; display: grid; justify-items: center; gap: 36px; min-height: 72px; border: 0; border-radius: 0; background: transparent; color: #344054; font-size: 12px; font-weight: 850; }
      .community-layout .mood-line button::before { display: grid; width: 28px; height: 28px; place-items: center; border: 2px solid #f2b6ad; border-radius: 999px; background: #fff; color: #f28b7c; content: ":("; font-size: 13px; line-height: 1; }
      .community-layout .mood-line button:nth-child(2)::before { border-color: #f5d19c; color: #f1aa43; content: ":|"; }
      .community-layout .mood-line button:nth-child(3)::before { border-color: #e0e6ef; color: #b6c1d2; content: ":."; }
      .community-layout .mood-line button:nth-child(5)::before { border-color: #a7e5cc; color: #44c38c; content: ":)"; }
      .community-layout .mood-line button.active { background: transparent; color: #111827; }
      .community-layout .mood-line button.active::before { width: 34px; height: 34px; border-color: #2967ff; background: #2967ff; color: #fff; content: ":)"; box-shadow: 0 10px 18px rgba(41, 103, 255, .22); }
      .community-layout .mood-note { display: block; margin: -4px 16px 12px; color: #71809b; font-size: 12px; font-weight: 800; }
      .community-layout .tip-card { padding: 18px 20px; background: linear-gradient(145deg, #fff8ed, #fffdf9); }
      .community-layout .compact-assistant { min-height: 92px; padding: 12px 14px; }
      .community-layout .compact-assistant img { width: 100px; height: 80px; }
      .growth-layout .growth-hero::before { width: 68%; opacity: .88; background-position: right center; -webkit-mask-image: linear-gradient(90deg, transparent 0 28%, rgba(0,0,0,.42) 46%, #000 82%); mask-image: linear-gradient(90deg, transparent 0 28%, rgba(0,0,0,.42) 46%, #000 82%); }
      .growth-layout .growth-metrics { gap: 10px; }
      .growth-layout .stage-card { grid-template-columns: 94px 230px 54px; }
      .growth-layout .radar-card { min-height: 238px; }
      .growth-layout .radar-visual { width: 176px; height: 176px; margin: 10px auto 6px; border-radius: 0; background: transparent; }
      .growth-layout .radar-visual > span { width: 58px; height: 58px; }
      .growth-layout .radar-visual > span strong { font-size: 24px; }
      .growth-layout .radar-visual > span small { font-size: 9px; }
      .growth-layout .radar-legend { display: flex; justify-content: center; gap: 32px; padding-bottom: 12px; color: #667085; font-size: 11px; font-weight: 850; }
      .growth-layout .radar-legend span { position: relative; padding-left: 22px; }
      .growth-layout .radar-legend span::before { position: absolute; left: 0; top: 50%; width: 16px; height: 3px; border-radius: 999px; background: #145dff; content: ""; transform: translateY(-50%); }
      .growth-layout .radar-legend span:nth-child(2)::before { background: repeating-linear-gradient(90deg, #b7c6e6 0 5px, transparent 5px 8px); }
      .growth-layout .goal-card article { background: #f3f7ff; }
      .growth-layout .badge-card article span { position: relative; width: 44px; height: 44px; border-radius: 12px 12px 16px 16px; background: linear-gradient(145deg, #ffbd42, #f08a24); box-shadow: inset 0 0 0 4px rgba(255, 255, 255, .36), 0 8px 14px rgba(240, 138, 36, .14); clip-path: polygon(50% 0, 92% 16%, 84% 82%, 50% 100%, 16% 82%, 8% 16%); }
      .growth-layout .badge-card article span::after { position: absolute; inset: 13px; border-radius: 999px; background: rgba(255,255,255,.72); content: ""; clip-path: polygon(50% 0, 62% 35%, 98% 35%, 68% 55%, 80% 92%, 50% 70%, 20% 92%, 32% 55%, 2% 35%, 38% 35%); }
      .growth-layout .badge-card article:nth-child(2) span { background: linear-gradient(145deg, #5b8cff, #2f6bff); }
      .growth-layout .badge-card article:nth-child(3) span { background: linear-gradient(145deg, #ffa444, #f47b20); }
      .growth-layout .badge-card article:nth-child(4) span { background: linear-gradient(145deg, #8aa1c5, #526987); }
      .growth-layout .learning-card article { min-height: 54px; }
    }
    @media (min-width: 1221px) {
      .home-hero {
        background-image:
          linear-gradient(90deg, rgba(245, 249, 255, .98) 0%, rgba(239, 245, 255, .91) 36%, rgba(239, 245, 255, .24) 62%, rgba(239, 245, 255, .03) 100%),
          url("/student-assets/reference-crops/ref-home-clean.png");
        background-position: center, right center;
        background-repeat: no-repeat;
        background-size: auto, auto 100%;
      }

      .jobs-hero {
        min-height: 252px;
        background-image:
          linear-gradient(90deg, rgba(249, 252, 255, .99) 0%, rgba(249, 252, 255, .96) 37%, rgba(249, 252, 255, .5) 58%, rgba(249, 252, 255, .08) 100%),
          url("/student-assets/reference-crops/ref-jobs-scene-clean.png");
        background-position: center, right center;
        background-repeat: no-repeat;
        background-size: auto, auto 100%;
      }

      .jobs-hero::before {
        display: block;
        left: 0;
        width: 100%;
        opacity: .86;
        background-image: url("/student-assets/reference-crops/ref-jobs-scene-clean.png") !important;
        background-position: center;
        background-size: cover;
        -webkit-mask-image: linear-gradient(90deg, transparent 0 24%, #000 76%);
        mask-image: linear-gradient(90deg, transparent 0 24%, #000 76%);
      }

      .resources-hero::before,
      .growth-hero::before,
      .community-hero::before {
        opacity: .9;
        -webkit-mask-image: linear-gradient(90deg, transparent 0 6%, rgba(0,0,0,.6) 22%, #000 100%);
        mask-image: linear-gradient(90deg, transparent 0 6%, rgba(0,0,0,.6) 22%, #000 100%);
      }

      .resources-layout .resources-hero,
      .assistant-layout .assistant-hero,
      .community-layout .community-hero { min-height: 220px; }
      .growth-layout .growth-hero { min-height: 224px; }
      .referrals-layout .referral-hero { min-height: 218px; }

      .assistant-layout .assistant-hero {
        grid-template-columns: minmax(0, 1fr) 292px;
        background-image:
          linear-gradient(90deg, rgba(245, 249, 255, .98) 0%, rgba(239, 245, 255, .88) 58%, rgba(239, 245, 255, .22) 100%),
          url("/student-assets/ai-assistant-panel.png");
        background-size: cover;
        background-position: right center;
      }

      .assistant-layout .assistant-robot {
        width: 238px;
        height: 214px;
        transform: translateX(-12px);
      }

      .student-dashboard .assistant-banner {
        min-height: 116px;
        grid-template-columns: minmax(0, 1fr) 158px;
        padding: 16px 18px;
      }

      .student-dashboard .assistant-banner img {
        width: 158px;
        height: 120px;
        object-position: center bottom;
      }

      .resume-widget {
        min-height: 204px;
        isolation: isolate;
        background:
          radial-gradient(circle at 82% 84%, rgba(255,255,255,.24), transparent 34%),
          linear-gradient(145deg, #5767ff 0%, #7ca5ff 100%);
      }

      .resume-widget::before,
      .resume-widget::after {
        position: absolute;
        z-index: 0;
        content: "";
        pointer-events: none;
      }

      .resume-widget::before {
        right: -46px;
        bottom: -38px;
        width: 178px;
        height: 124px;
        border-radius: 28px;
        background: rgba(255, 255, 255, .22);
        box-shadow: inset 0 0 0 1px rgba(255,255,255,.22), 0 18px 36px rgba(28, 55, 150, .18);
        transform: rotate(-8deg);
      }

      .resume-widget::after {
        right: 22px;
        bottom: 30px;
        width: 104px;
        height: 86px;
        background:
          linear-gradient(135deg, rgba(255,255,255,.96), rgba(216,229,255,.78));
        clip-path: polygon(0 66%, 100% 8%, 72% 88%, 55% 61%, 31% 94%);
        filter: drop-shadow(0 18px 16px rgba(45, 75, 170, .24));
      }

      .resume-widget > div,
      .resume-widget button {
        position: relative;
        z-index: 2;
      }

      .resume-widget img {
        right: -30px;
        bottom: -28px;
        z-index: 1;
        width: 170px;
        opacity: .38;
        mix-blend-mode: screen;
      }

      .resource-mini-grid span,
      .recent-card span,
      .list-panel span,
      .reminder-card span {
        position: relative;
        overflow: hidden;
        background: linear-gradient(145deg, #1c63ff, #4f7dff);
        color: #fff;
      }

      .resource-mini-grid span::before,
      .recent-card span::before,
      .list-panel span::before,
      .reminder-card span::before {
        position: absolute;
        inset: 8px;
        width: auto;
        height: auto;
        border: 2px solid currentColor;
        border-radius: 4px;
        background: transparent;
        box-shadow: none;
        content: "";
      }

      .resource-mini-grid span::after,
      .recent-card span::after,
      .list-panel span::after,
      .reminder-card span::after {
        position: absolute;
        left: 11px;
        right: 11px;
        top: 15px;
        height: 2px;
        border-radius: 999px;
        background: currentColor;
        box-shadow: 0 5px 0 currentColor;
        content: "";
      }

      .recent-card span.cyan,
      .list-panel span.green { background: linear-gradient(145deg, #14b8a6, #28c7a0); }
      .recent-card span.purple,
      .list-panel span.purple { background: linear-gradient(145deg, #6b5cff, #8d6aff); }
      .recent-card span.orange,
      .list-panel span.orange,
      .reminder-card span { background: linear-gradient(145deg, #ff982b, #ff7a1a); }

      .referrals-layout .alumni-row {
        grid-template-columns: 74px 220px minmax(0, 1fr) 196px;
        min-height: 84px;
        padding: 8px 16px;
      }

      .referrals-layout .alumni-row .avatar {
        width: 50px;
        height: 50px;
      }

      .referrals-layout .referral-line-chart {
        height: 136px;
      }

      .community-layout .community-hero {
        min-height: 222px;
      }

      .community-layout .discussion-list article {
        min-height: 106px;
      }
    }
    .interaction-dock { display: flex; align-items: center; gap: 12px; margin-top: 18px; padding: 12px 16px; border: 1px solid #dfe6f2; border-radius: 10px; background: rgba(255, 255, 255, .92); box-shadow: 0 12px 26px rgba(31, 48, 90, .05); }
    .interaction-dock strong { color: #111827; font-size: 13px; white-space: nowrap; }
    .interaction-dock div { display: flex; flex-wrap: wrap; gap: 8px; }
    .interaction-dock span { padding: 5px 10px; border-radius: 999px; background: #eef4ff; color: #145dff; font-size: 12px; font-weight: 850; }
    .action-toast { position: fixed; right: 30px; bottom: 30px; z-index: 50; max-width: min(420px, calc(100vw - 40px)); padding: 14px 18px; border-radius: 10px; background: rgba(15, 23, 42, .94); color: #fff; box-shadow: 0 18px 40px rgba(15, 23, 42, .24); font-size: 14px; font-weight: 850; }
    @media (max-width: 1480px) {
      .student-dashboard, .page-layout { grid-template-columns: minmax(0, 1fr) 360px; }
      .job-row { grid-template-columns: 56px 120px minmax(0, 1fr) 130px; }
      .job-actions { grid-column: 3 / -1; grid-template-columns: 130px 130px 34px; }
      .growth-workbench, .growth-insight-body { grid-template-columns: 1fr; }
    }
    @media (max-width: 1220px) {
      .student-console { grid-template-columns: 88px minmax(0, 1fr); }
      .console-sidebar { padding-inline: 14px; }
      .console-brand span:not(.brand-mark), .nav-copy, .console-nav a em, .mini-nav, .sidebar-divider, .resume-widget strong, .resume-widget span, .resume-widget button { display: none; }
      .console-nav a { grid-template-columns: 1fr; justify-items: center; padding: 0; }
      .resume-widget { min-height: 86px; padding: 0; }
      .resume-widget img { inset: 10px auto auto 50%; width: 86px; transform: translateX(-50%); }
      .console-topbar { grid-template-columns: 1fr 320px 42px auto; }
      .student-dashboard, .page-layout { grid-template-columns: 1fr; }
      .right-lane { position: static; grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .filter-row, .referral-filter { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .opportunity-strip, .resource-grid, .course-pack > div:last-child { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 880px) {
      .student-console { grid-template-columns: 1fr; }
      .console-sidebar { position: static; height: auto; grid-template-rows: auto auto; }
      .console-nav { display: flex; overflow-x: auto; }
      .console-nav a { min-width: 52px; }
      .resume-widget { display: none; }
      .console-main { padding: 0 16px 28px; }
      .console-topbar { grid-template-columns: 1fr 42px auto; min-height: auto; padding: 12px 0; }
      .top-tabs { grid-column: 1 / -1; height: 46px; gap: 22px; }
      .top-tabs a { height: 46px; }
      .top-tabs a.active::after { bottom: 4px; }
      .search-box { grid-column: 1 / -1; }
      .photo-hero, .assistant-hero { grid-template-columns: 1fr; min-height: auto; }
      .hero-content { padding: 28px; }
      .hero-content h1 { font-size: 26px; }
      .assistant-robot { width: 210px; }
      .metric-row, .growth-metrics, .assistant-tools, .lower-grid, .three-panel-row, .right-lane, .improvement-card > div:last-child, .badge-card > div:last-child { grid-template-columns: 1fr; }
      .filter-row { position: static; padding: 0 28px 22px; }
      .job-row, .alumni-row, .discussion-list article { grid-template-columns: 1fr; }
      .job-actions { grid-column: auto; }
      .topic-actions, .sheet-grid-two { grid-template-columns: 1fr; }
      .community-sheet { width: min(100vw, 760px); }
      .mood-dialog-options { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    @media (max-width: 620px) {
      .opportunity-strip, .resource-grid, .course-pack > div:last-child, .quick-resource .resource-mini-grid, .active-alumni > div:last-child { grid-template-columns: 1fr; }
      .profile-menu span { display: none; }
      .score-layout { grid-template-columns: 1fr; justify-items: center; }
      .filter-row, .referral-filter { grid-template-columns: 1fr; }
      .sheet-header, .sheet-body, .sheet-footer { padding-inline: 18px; }
      .topic-actions, .reply-composer, .inline-add, .mood-dialog-options { grid-template-columns: 1fr; }
      .success-panel div, .tip-actions { flex-direction: column; }
    }
  `,
})
export class StudentHomePage implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly jobsService = inject(JobsService);
  private readonly aiService = inject(AiService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly routeSubscription = this.router.events.subscribe((event) => {
    if (event instanceof NavigationEnd) {
      this.syncPersonalPanelWithRoute();
      this.closeUserMenu();
    }
  });
  keyword = '';
  assistantInput = '';
  assistantLoading = false;
  assistantMessages: AssistantChatMessage[] = [
    {
      id: 2,
      role: 'assistant',
      content: '你好，我是小优。现在所有咨询都会通过后台大模型接口生成，请直接输入你的简历、岗位、面试或校友内推问题。',
    },
  ];
  toastMessage = '';
  jobTotal = 0;
  pendingApplyCount = 6;
  personalPanel: PersonalPanel | null = null;
  isUserMenuOpen = false;
  showLogoutConfirm = false;
  private userMenuCloseTimer = 0;
  jobSort = '默认排序';
  activeJobFilterKey: JobFilterKey | null = null;
  showAdvancedJobFilters = false;
  selectedJob: RecommendedOpportunity | null = null;
  applyingJob: RecommendedOpportunity | null = null;
  coverLetter = '';
  applySubmitting = false;
  applyDrawerStage: ApplyDrawerStage = 'confirm';
  applyProgressStep = 0;
  applyLoadingJobTitle = '';
  readonly resumeSummary: ResumeSummary = {
    fileName: '张三_前端开发简历.pdf',
    updatedAt: '2026-06-20',
    completeness: 92,
  };
  readonly missingResumeItems = ['缺少项目经历', '缺少成绩排名', '缺少技能证明', '缺少实习经历'];
  readonly applyMaterials: ApplyMaterialItem[] = [
    { key: 'transcript', label: '成绩单', hint: '可选上传' },
    { key: 'portfolio', label: '作品集', hint: '可选上传' },
    { key: 'certificate', label: '证书材料', hint: '可选上传' },
    { key: 'recommendation', label: '推荐信', hint: '可选上传' },
  ];
  readonly applyProgressItems: ApplyProgressItem[] = [
    { label: '简历提交', text: '正在提交简历' },
    { label: 'AI匹配', text: '正在生成岗位匹配报告' },
    { label: '企业接收', text: '正在同步给企业 HR' },
  ];
  readonly selectedApplyMaterials = new Set<string>();
  readonly jobFiltersState: Record<JobFilterKey, string> = {
    city: '不限',
    industry: '不限',
    jobType: '不限',
    recruitment: '不限',
    salary: '不限',
    degree: '不限',
  };
  resourceScope = '全部';
  resourceFormat = '全部格式';
  resourceIndustry = '全部行业';
  resourceOrder = '最新发布';
  referralSort = '活跃优先';
  referralPeriod = '本月';
  referralSearchKeyword = '';
  referralFiltersState: ReferralFilterState = this.emptyReferralFilters();
  selectedReferralAlumni: AlumniCard | null = null;
  selectedReferralJobTitle = '';
  referralApplyDraft: ReferralApplyDraft = this.emptyReferralApplyDraft();
  communicationDraft: CommunicationDraft = this.emptyCommunicationDraft();
  showAlumniProfileSheet = false;
  showReferralApplyDialog = false;
  showCommunicationSheet = false;
  showCommunicationGuideSheet = false;
  showReferralProgressSheet = false;
  showReferralEventDialog = false;
  selectedReferralProgress: ReferralProgressRecord | null = null;
  selectedReferralEvent: ReferralEvent | null = null;
  referralActionLoading = '';
  referralLowResumeWarning = false;
  profileCompleteness = 72;
  radarPeriod = '本月';
  onlySavedResources = false;
  learningOffset = 0;
  readonly selectedTabs: Partial<Record<StudentModuleView, string>> = {};
  readonly savedJobs = new Set<string>();
  readonly savedResources = new Set<string>();
  readonly activityLog: string[] = [];
  selectedCommunityPost: CommunityPost | null = null;
  topicReplyText = '';
  showAskSheet = false;
  askSubmitting = false;
  askDraft = this.emptyAskDraft();
  showExperienceSheet = false;
  experienceMode: 'edit' | 'preview' | 'success' = 'edit';
  experienceSubmitting = false;
  experienceDraft = this.emptyExperienceDraft();
  activeHotTopic = '';
  communityListRefreshing = false;
  selectedMood = '平静';
  moodRecordedAt = '10:30';
  showMoodDialog = false;
  moodDraft = { mood: '平静', note: '', assist: true };
  moodSuggestion = '';
  readonly moodHistory = ['一般', '平静', '低落', '一般', '平静', '很好', '平静'];
  tipIndex = 0;
  tipSaved = false;
  readonly likedTopics = new Set<string>();
  readonly savedTopics = new Set<string>();
  readonly encounteredTopics = new Set<string>();

  readonly questionCategories = ['简历投递', '面试准备', 'Offer 选择', '实习经历', '职业规划', '情绪支持', '考研/保研', '其他'];
  readonly questionTags = ['春招', '秋招', '简历优化', '群面', 'HR 面', '技术面', '心态调整', '薪资比较'];
  readonly experienceTypes = ['面试复盘', '简历经验', '实习经历', 'Offer 比较', '职业规划', '心态调整'];
  readonly experienceTags = ['一面', '二面', '群面', '校招', '实习', '转正', '技术面', 'HR 面'];
  readonly careerTips = [
    '面试前做一次深呼吸，告诉自己：我已充分准备，尽力发挥即可。',
    '投递前先把岗位 JD 里的 3 个关键词写进简历对应经历里，命中率会更稳定。',
    '今天只完成一件很小的事也算前进，比如复盘一道面试题或更新一段项目经历。',
    '比较 Offer 时别只看薪资，也把直属团队、成长速度、城市成本一起放进表格。',
  ];

  readonly navItems: StudentNavItem[] = [
    { label: '学生首页', link: '/student', icon: 'home', description: '总览进度与机会' },
    { label: '岗位推荐', link: '/student/jobs', icon: 'jobs', description: '高匹配校招/实习' },
    { label: '小优助手', link: '/student/assistant', icon: 'assistant', description: '简历诊断与面试陪练' },
    { label: '资源库', link: '/student/resources', icon: 'resources', description: '政策/考证/课程/咨询' },
    { label: '校友直推', link: '/student/referrals', icon: 'referrals', description: '校友网络与内推申请' },
    { label: '解忧小铺', link: '/student/community', icon: 'community', description: '求职问答与互助社区' },
    { label: '成长中心', link: '/student/growth', icon: 'growth', description: '投递追踪与任务清单' },
  ];

  readonly topNavItems: TopNavItem[] = [
    { label: '学生首页', link: '/student' },
    { label: '岗位推荐', link: '/student/jobs' },
    { label: '小优助手', link: '/student/assistant' },
    { label: '资源库', link: '/student/resources' },
    { label: '校友直推', link: '/student/referrals' },
    { label: '解忧小铺', link: '/student/community' },
    { label: '成长中心', link: '/student/growth' },
  ];

  readonly metrics: StudentMetric[] = [
    { label: '推荐岗位', value: '12', hint: '含 4 个高匹配岗位', tone: 'blue', icon: '12', link: '/student/jobs' },
    { label: '待处理投递', value: '3', hint: '建议今日处理', tone: 'cyan', icon: '3', link: '/student/growth' },
    { label: '成长任务', value: '5', hint: '本周待完成', tone: 'green', icon: '5', link: '/student/growth' },
    { label: '咨询权益', value: '2', hint: '专家/校友可预约', tone: 'purple', icon: '2', link: '/student/resources' },
  ];

  readonly jobStats: StudentMetric[] = [
    { label: '高匹配岗位', value: '28', hint: '匹配度 >= 80%', tone: 'green', icon: '28', link: '/student/jobs' },
    { label: '新发布', value: '156', hint: '24 小时内', tone: 'purple', icon: '156', link: '/student/jobs' },
    { label: '已收藏', value: '12', hint: '个岗位', tone: 'orange', icon: '12', link: '/student/jobs' },
    { label: '待投递', value: '6', hint: '个岗位', tone: 'blue', icon: '6', link: '/student/growth' },
  ];

  readonly growthMetrics: StudentMetric[] = [
    { label: '简历完成度', value: '82%', hint: '较上周 +8%', tone: 'blue', icon: 'CV', link: '/student/growth' },
    { label: '技能点数', value: '360', hint: '较上周 +45', tone: 'green', icon: 'SK', link: '/student/growth' },
    { label: '面试次数', value: '6', hint: '较上周 +2', tone: 'purple', icon: 'IN', link: '/student/growth' },
    { label: '学习时长', value: '18.6h', hint: '较上周 +3.2h', tone: 'orange', icon: 'HR', link: '/student/growth' },
  ];

  opportunities: RecommendedOpportunity[] = [
    { title: '机器人控制算法工程师', company: '比亚迪', location: '深圳', salary: '22k-40k', tags: ['Python', 'C++', '算法', '校招'], logo: '比', logoPath: undefined, coverPath: '/student-assets/job-covers/chip-engineer.png', fit: 88, publish: '6 天前发布', companyType: '校招全职 · 数据库岗位', jobType: '算法', degree: '本科及以上', description: '参与机器人控制、路径规划与运动算法研发，负责控制策略验证、参数调优和工程落地。', requirements: '熟悉 Python 或 C++，理解控制理论、运动规划或机器学习基础，有机器人、自动驾驶或嵌入式项目经验优先。' },
    { title: '云原生平台工程师', company: '阿里巴巴集团', location: '杭州', salary: '22k-40k', tags: ['Python', 'Java', '云计算', '校招'], logo: '阿', logoPath: '/company-logos/alibaba.svg', coverPath: '/student-assets/job-covers/backend-cloud.png', fit: 90, publish: '6 天前发布', companyType: '校招全职 · 数据库岗位', jobType: '开发', degree: '本科及以上', description: '参与云原生平台研发，建设容器调度、服务治理、稳定性保障和研发效能工具。', requirements: '熟悉 Java/Python/Go 任一语言，理解 Linux、网络、容器或微服务体系，有 Kubernetes 经验优先。' },
    { title: '新能源电池研发工程师', company: '比亚迪', location: '深圳', salary: '24k-42k', tags: ['数据分析', '网络安全', '校招'], logo: '比', logoPath: undefined, coverPath: '/student-assets/job-covers/battery-engineer.png', fit: 92, publish: '今日发布', companyType: '新能源 · 10000人以上', jobType: '开发', degree: '硕士优先', description: '参与电池系统测试、数据建模与可靠性分析，推动新能源核心部件性能优化。', requirements: '具备材料、电气、自动化或计算机相关背景，熟悉 Python 数据分析或实验数据处理流程优先。' },
    { title: 'SRE 稳定性工程师', company: '字节跳动', location: '北京', salary: '28-45K · 14薪', tags: ['云计算', '校招', 'Linux'], logo: '抖', logoPath: '/company-logos/bytedance.svg', coverPath: '/student-assets/job-covers/sre-cloud.png', fit: 88, publish: '2 小时前发布', companyType: '互联网 · 10000人以上', jobType: '开发', degree: '本科及以上', description: '负责核心系统稳定性建设、容量规划、故障演练和自动化运维平台研发。', requirements: '熟悉 Linux、网络、脚本开发和可观测性工具，有云原生或高并发服务经验优先。' },
    { title: '财务数据分析管培生', company: '京东', location: '北京', salary: '14-22K · 14薪', tags: ['数据分析', '校招'], logo: '京', logoPath: undefined, coverPath: '/student-assets/job-covers/data-analytics.png', fit: 96, publish: '3 小时前发布', companyType: '电商零售 · 已上市', jobType: '数据', degree: '本科及以上', description: '参与经营指标分析、预算跟踪、业务数据看板建设和财务决策支持。', requirements: '熟悉 Excel、SQL 或 BI 工具，具备良好的数据敏感度和业务理解能力。' },
    { title: '芯片验证工程师', company: '小米集团', location: '北京', salary: '20-35K · 14薪', tags: ['校招', 'C++', '算法'], logo: '小', logoPath: undefined, coverPath: '/student-assets/job-covers/chip-engineer.png', fit: 88, publish: '4 小时前发布', companyType: '智能硬件 · 已上市', jobType: '开发', degree: '本科及以上', description: '参与芯片模块验证、用例设计、仿真调试和覆盖率分析。', requirements: '熟悉 C/C++、数字电路或计算机体系结构，有 Verilog/SystemVerilog 项目经验优先。' },
    { title: '用户研究员', company: '美团', location: '北京', salary: '18-28K · 14薪', tags: ['产品', '校招'], logo: '美', logoPath: '/company-logos/meituan.svg', coverPath: '/student-assets/job-covers/product-interview.png', fit: 90, publish: '今日发布', companyType: '生活服务 · 10000人以上', jobType: '产品', degree: '本科及以上', description: '围绕本地生活业务开展用户访谈、问卷研究和产品体验洞察。', requirements: '具备用户研究、心理学、统计或产品实习经验，能独立完成研究方案和洞察输出。' },
    { title: '智能汽车软件工程师', company: '比亚迪', location: '深圳', salary: '22k-38k', tags: ['Python', 'Java', 'C++'], logo: '比', logoPath: undefined, coverPath: '/student-assets/job-covers/battery-engineer.png', fit: 92, publish: '1 天前发布', companyType: '新能源 · 10000人以上', jobType: '开发', degree: '本科及以上', description: '参与智能座舱、车联网或自动驾驶辅助系统的软件研发与测试。', requirements: '熟悉 Java/C++/Python 任一语言，了解车载系统、嵌入式或实时通信优先。' },
    { title: '国际化内容运营', company: '字节跳动', location: '上海', salary: '18-30K · 14薪', tags: ['数据分析', '运营', '校招'], logo: '抖', logoPath: '/company-logos/bytedance.svg', coverPath: '/student-assets/job-covers/supply-chain-analytics.png', fit: 94, publish: '1 天前发布', companyType: '互联网 · 10000人以上', jobType: '运营', degree: '本科及以上', description: '负责海外内容生态分析、运营策略设计和跨团队项目推进。', requirements: '具备英语沟通、数据分析和内容判断能力，有海外产品或内容运营经历优先。' },
    { title: '自动驾驶感知算法工程师', company: '小米集团', location: '北京', salary: '30-50K · 14薪', tags: ['Python', 'C++', '算法'], logo: '小', logoPath: undefined, coverPath: '/student-assets/job-covers/ai-engineer.png', fit: 96, publish: '2 天前发布', companyType: '智能汽车 · 已上市', jobType: '算法', degree: '硕士优先', description: '负责自动驾驶感知模型训练、数据闭环和部署优化。', requirements: '熟悉深度学习、计算机视觉或多传感器融合，有 PyTorch 项目经验优先。' },
    { title: 'AI Agent 开发工程师', company: '百度', location: '北京', salary: '28-45K · 14薪', tags: ['大模型', 'AI', 'Python'], logo: '百', logoPath: undefined, coverPath: '/student-assets/job-covers/ai-engineer.png', fit: 88, publish: '3 天前发布', companyType: '人工智能 · 已上市', jobType: '开发', degree: '本科及以上', description: '参与智能体应用、工具调用、检索增强和对话流程编排。', requirements: '熟悉 Python、LLM 应用开发或 RAG 流程，有 Agent 项目实践优先。' },
    { title: '供应链计划分析师', company: '京东', location: '北京', salary: '16-26K · 14薪', tags: ['Python', '数据分析', '产品'], logo: '京', logoPath: undefined, coverPath: '/student-assets/job-covers/supply-chain-analytics.png', fit: 84, publish: '3 天前发布', companyType: '供应链科技 · 已上市', jobType: '数据', degree: '本科及以上', description: '负责供应链计划、库存预测、履约效率和业务指标分析。', requirements: '熟悉 SQL/Python 或数据看板工具，具备供应链、物流或商业分析项目经验优先。' },
  ];

  readonly actions: StudentAction[] = [
    { title: '完成一份高质量简历', detail: '完善教育经历与项目经验描述', link: '/student/assistant', cta: '去完善', done: true, progress: '0/1' },
    { title: '投递 3 个高匹配岗位', detail: '提升获得面试机会的概率', link: '/student/jobs', cta: '去投递', progress: '1/3' },
    { title: '完成模拟面试', detail: 'AI 模拟面试，提升面试表现', link: '/student/assistant', cta: '去模拟', progress: '0/1' },
  ];

  readonly growthTasks = [
    { title: '完善腾讯产品经理投递材料', detail: '补充项目数据与岗位关键词，提升简历匹配度', link: '/student/assistant', kind: 'resume', tag: '简历', date: '今天', status: '进行中' },
    { title: '练习 3 道算法题', detail: '提升代码与逻辑能力', link: '/student/resources', kind: 'study', tag: '算法', date: '明天', status: '待处理' },
    { title: '预约校友一对一咨询', detail: '向学长/学姐请教方向与经验', link: '/student/referrals', kind: 'referral', tag: '校友', date: '周五', status: '已完成', done: true },
  ];

  readonly resources: ResourceItem[] = [
    { title: '2025 秋招全流程攻略', type: 'PDF' },
    { title: '算法面试高频题合集', type: 'PDF' },
    { title: '互联网行业洞察报告', type: 'NEW' },
  ];

  readonly resourceShortcuts: ResourceCard[] = [
    { title: '求职攻略', type: 'PDF', detail: '面试技巧/简历优化', date: '2025-05-12', downloads: '1.2w', tags: ['求职攻略'], action: '下载' },
    { title: '行业薪资', type: 'DOC', detail: '行业分析/趋势报告', date: '2025-05-10', downloads: '9.7k', tags: ['薪资'], action: '下载' },
    { title: '课程中心', type: 'NEW', detail: '职业技能提升', date: '2025-05-08', downloads: '3.2k', tags: ['课程'], action: '去学习' },
    { title: '工具箱', type: 'PPT', detail: '简历/测评/模板', date: '2025-05-06', downloads: '1.8k', tags: ['工具'], action: '下载' },
  ];

  readonly resourceCards: ResourceCard[] = [
    { title: '2025 校招全流程攻略（应届生版）', type: 'PDF', detail: '从网申到入职的全流程指南，包含时间线、材料清单与注意事项。', date: '2025-05-12', downloads: '1.2w', tags: ['求职攻略', '入门必读'], action: '下载' },
    { title: '简历优化指南与优秀案例解析', type: 'PPT', detail: '10+ 真实优秀简历拆解，掌握简历撰写技巧与排版逻辑。', date: '2025-05-10', downloads: '9.7k', tags: ['求职攻略', '简历优化'], action: '下载' },
    { title: '校招时间表（2025 秋招）', type: 'XLS', detail: '汇总各行业校招时间节点，助你合理规划投递节奏。', date: '2025-05-09', downloads: '6.4k', tags: ['求职攻略', '时间规划'], action: '下载' },
    { title: '结构化面试通关训练营', type: 'NEW', detail: '系统讲解结构化面试方法与高频题型，附实战演练。', date: '2025-05-08', downloads: '3.2k', tags: ['面试技巧', '课程'], image: '/student-assets/meeting-hero.png', action: '去学习' },
    { title: '互联网行业洞察报告（2025）', type: 'PDF', detail: '热门赛道趋势、薪酬水平、岗位能力模型深度分析。', date: '2025-05-07', downloads: '2.1k', tags: ['行业洞察', '互联网'], image: '/student-assets/career-dashboard-generated.png', action: '下载' },
    { title: '无领导小组讨论高分指南', type: 'PPT', detail: '案例复盘、角色定位、话术框架与高分策略。', date: '2025-05-06', downloads: '1.8k', tags: ['面试技巧', '无领导小组'], image: '/student-assets/consult-referral-generated.png', action: '下载' },
  ];

  readonly modules: Record<StudentModuleView, StudentModule> = {
    jobs: {
      view: 'jobs',
      step: '1',
      label: '岗位推荐 · 精准匹配 · 优质机会',
      title: '发现与你高度匹配的优质岗位',
      subtitle: '根据画像、技能栈、城市偏好和投递记录，为你筛出可冲刺、稳妥和保底岗位。',
      queryPlaceholder: '搜索职位、公司、行业...',
      visualTitle: 'Offer Radar',
      visualText: '今日新增 28 个机会',
      tabs: ['推荐职位', '高匹配优先', '最新发布', '薪资优先', '互联网', '人工智能', '产品', '开发'],
      stats: [
        { label: '推荐岗位', value: '128', hint: '本周新增', tone: 'blue' },
        { label: '匹配度高', value: '95%', hint: '画像命中', tone: 'green' },
        { label: '可内推', value: '18', hint: '校友资源', tone: 'purple' },
        { label: '待投递', value: '5', hint: '建议今天处理', tone: 'orange' },
      ],
      listTitle: '为你推荐',
      listCta: '查看全部职位',
      items: [
        { title: '产品策略实习生', subtitle: '腾讯 · 深圳', detail: '适合产品分析、用户研究、数据敏感型同学。', meta: '6-8K/月', tags: ['实习', '产品', '校友直推'], score: '96% 匹配', action: '立即投递' },
        { title: '后端开发工程师', subtitle: '字节跳动 · 北京', detail: 'Java / Go / 分布式方向，支持校招提前批。', meta: '25-40K · 16薪', tags: ['校招', '开发', '应届生'], score: '92% 匹配', action: '加入清单' },
        { title: '数据分析实习生', subtitle: '华为 · 深圳', detail: '适合有 SQL、Python、BI 可视化经验的学生。', meta: '6-8K/月', tags: ['数据', '实习'], score: '90% 匹配', action: '查看详情' },
      ],
      sideTitle: '推荐理由',
      sideItems: [
        { title: '技能命中', detail: '你的 Python / SQL 与岗位要求高度一致', value: '95%' },
        { title: '城市匹配', detail: '深圳、北京均在你的意向城市内', value: 'A' },
        { title: '投递窗口', detail: '3 个岗位将在 5 天后截止', value: '5天' },
      ],
      accentTitle: '岗位雷达',
      accentText: '保存岗位后，小优会自动拆解投递材料、面试题和跟进节点。',
      accentCta: '生成投递计划',
      accentLink: '/student/growth',
    },
    assistant: {
      view: 'assistant',
      step: '2',
      label: '小优助手 · AI 助手 · 智能求职',
      title: '嗨，张三，让小优陪你完成关键决策',
      subtitle: '从简历诊断、岗位分析、模拟面试到 Offer 对比，小优会把复杂选择拆成可执行动作。',
      queryPlaceholder: '搜索职位、公司、内容...',
      visualTitle: 'AI Coach',
      visualText: '已生成 4 条建议',
      tabs: ['简历优化', '模拟面试', 'Offer 对比', '岗位分析', '周计划'],
      stats: [
        { label: '简历建议', value: '12', hint: '待优化点', tone: 'blue' },
        { label: '模拟面试', value: '3', hint: '本周可练', tone: 'purple' },
        { label: 'Offer 分析', value: '2', hint: '可对比', tone: 'green' },
        { label: '风险提醒', value: '4', hint: '需关注', tone: 'orange' },
      ],
      listTitle: '小优待办',
      listCta: '打开对话',
      items: [
        { title: '简历项目经历弱化', subtitle: '小优建议 · 高优先级', detail: '建议补充量化结果、技术栈和业务影响，提升筛选通过率。', meta: '约 8 分钟', tags: ['简历', 'STAR', '量化'], score: '优先', action: '开始优化' },
        { title: '后端一面准备', subtitle: '模拟面试 · 技术方向', detail: '覆盖缓存、数据库索引、并发控制和项目追问。', meta: '30 分钟', tags: ['技术面', '后端'], score: '推荐', action: '开始模拟' },
        { title: '腾讯 vs 华为 Offer 对比', subtitle: '决策分析 · 城市/薪资/成长', detail: '结合城市、导师、薪酬、成长曲线生成决策矩阵。', meta: '2 个 Offer', tags: ['Offer', '决策'], score: '可分析', action: '开始对比' },
      ],
      sideTitle: '最近使用',
      sideItems: [
        { title: '岗位匹配分析', detail: '字节后端开发工程师', value: '94%' },
        { title: '简历诊断报告', detail: '项目经历建议已更新', value: '新' },
        { title: '面试题清单', detail: '高频算法 20 题', value: '20' },
      ],
      accentTitle: '小优建议',
      accentText: '先修简历，再投递高匹配岗位，最后预约一次专家复盘。',
      accentCta: '生成今日计划',
      accentLink: '/student/growth',
    },
    resources: {
      view: 'resources',
      step: '3',
      label: '资源库 · 政策资讯 · 考证资料 · 专家工具',
      title: '丰富的求职资源库',
      subtitle: '整合人才引进政策、考证指南、行业资料、课程内容和一对一专家咨询。',
      queryPlaceholder: '搜索资料、课程、工具...',
      visualTitle: 'Resource Hub',
      visualText: '32 份资源可用',
      tabs: ['全部资源', '求职攻略', '行业洞察', '课程中心', '模板工具', '校招真题'],
      stats: [
        { label: '政策资料', value: '24', hint: '城市人才引进', tone: 'blue' },
        { label: '考证指南', value: '18', hint: '计算机/金融/语言', tone: 'purple' },
        { label: '精品课程', value: '9', hint: '可上架售卖', tone: 'green' },
        { label: '专家咨询', value: '6', hint: '本周可预约', tone: 'orange' },
      ],
      listTitle: '政策精选',
      listCta: '进入资源市场',
      items: [
        { title: '2024 届校招薪资报告', subtitle: 'PDF · 热门下载', detail: '覆盖互联网、制造、金融科技等主流行业薪资区间。', meta: '2024-06-10', tags: ['薪资', '校招'], score: 'HOT', action: '下载' },
        { title: '数据分析师考证路径', subtitle: '指南 · 适合零基础', detail: '从 SQL、统计、BI 工具到项目作品集的学习路线。', meta: '12 周计划', tags: ['考证', '数据'], score: '推荐', action: '查看' },
        { title: '一对一专家咨询', subtitle: '专家 · 简历/面试/Offer', detail: '预约行业专家针对简历、职业方向和 Offer 决策复盘。', meta: '本周 6 个名额', tags: ['专家咨询', '1V1'], score: '可约', action: '预约' },
      ],
      sideTitle: '热门分类',
      sideItems: [
        { title: '人才引进政策', detail: '北京、上海、深圳、杭州', value: '24' },
        { title: '考证指南', detail: '软考、CFA、雅思、CPA', value: '18' },
        { title: '课程售卖', detail: '简历课、面试课、AI 求职课', value: '9' },
      ],
      accentTitle: '专家咨询入口',
      accentText: '你可以在资源库预约一对一专家咨询，也可以把课程作为付费内容上架。',
      accentCta: '预约专家咨询',
      accentLink: '/student/resources',
    },
    referrals: {
      view: 'referrals',
      step: '4',
      label: '校友直推 · 连接校友 · 内推机会',
      title: '连接优秀校友，获取内推机会',
      subtitle: '根据目标公司和岗位方向匹配学长学姐，提交亮点说明后发起直推申请。',
      queryPlaceholder: '搜索职位、公司、内容...',
      visualTitle: 'Alumni Link',
      visualText: '3 位校友在线',
      tabs: ['全部校友', '技术', '产品', '运营', '设计', '咨询', '本周可约'],
      stats: [
        { label: '可联系校友', value: '48', hint: '覆盖 20 家企业', tone: 'blue' },
        { label: '可内推岗位', value: '16', hint: '正在开放', tone: 'purple' },
        { label: '平均回复', value: '8h', hint: '近 7 日', tone: 'green' },
        { label: '申请中', value: '3', hint: '待跟进', tone: 'orange' },
      ],
      listTitle: '推荐校友',
      listCta: '查看校友网络',
      items: [
        { title: '李学长', subtitle: '腾讯 · 后台开发', detail: '东北大学 2019 届，熟悉后端、云服务和校招面试。', meta: '今日可约', tags: ['后端', '腾讯', 'Java'], score: '强匹配', action: '发起咨询' },
        { title: '王学姐', subtitle: '字节跳动 · 产品经理', detail: '擅长产品实习转正、简历包装和群面复盘。', meta: '本周三', tags: ['产品', '实习'], score: '推荐', action: '申请直推' },
        { title: '赵学长', subtitle: '华为 · 数据分析', detail: '可提供数据分析岗位内推和项目作品集建议。', meta: '2 天内回复', tags: ['数据', '华为'], score: '可直推', action: '联系' },
      ],
      sideTitle: '直推流程',
      sideItems: [
        { title: '准备亮点', detail: '上传简历和岗位链接', value: '1' },
        { title: '校友确认', detail: '校友查看并给出建议', value: '2' },
        { title: '内推跟进', detail: '进入成长中心追踪', value: '3' },
      ],
      accentTitle: '直推材料助手',
      accentText: '小优可以把你的经历整理成适合校友转发的 120 字亮点说明。',
      accentCta: '生成亮点说明',
      accentLink: '/student/assistant',
    },
    community: {
      view: 'community',
      step: '5',
      label: '解忧小铺 · 互助问答 · 情感支持 · 风险建议',
      title: '解忧小铺',
      subtitle: '把求职焦虑、选择困难、面试受挫和 Offer 纠结放在这里，获得同伴与校友建议。',
      queryPlaceholder: '搜索职位、公司、内容...',
      visualTitle: 'Warm Talk',
      visualText: '今日 87 条讨论',
      tabs: ['热门讨论', '经验分享', '面试复盘', 'Offer 选择', '情绪支持'],
      stats: [
        { label: '今日讨论', value: '87', hint: '新增帖子', tone: 'blue' },
        { label: '已解决', value: '70%', hint: '有效回复', tone: 'green' },
        { label: '校友答疑', value: '18', hint: '本周参与', tone: 'purple' },
        { label: '风险提示', value: '6', hint: '避坑提醒', tone: 'orange' },
      ],
      listTitle: '热门讨论',
      listCta: '进入社区',
      items: [
        { title: '面试 100 问：被追问项目细节怎么办？', subtitle: '热帖 · 技术面', detail: '整理高频追问和回答结构，适合面试前快速复盘。', meta: '1.2k 浏览', tags: ['面试', '技术'], score: 'HOT', action: '查看' },
        { title: '拿到两个 Offer，但城市和成长方向纠结', subtitle: '求助 · Offer 决策', detail: '大家从薪资、成长、城市和团队稳定性四个维度给建议。', meta: '86 回复', tags: ['Offer', '选择'], score: '热议', action: '参与' },
        { title: '秋招压力很大，怎么恢复节奏？', subtitle: '互助 · 情绪支持', detail: '同学和学长分享了任务拆解、休息和复盘方法。', meta: '34 回复', tags: ['压力', '陪伴'], score: '温暖', action: '回复' },
      ],
      sideTitle: '社区看板',
      sideItems: [
        { title: '高赞回答', detail: '项目经历如何讲清业务价值', value: '1.2k' },
        { title: '避坑提醒', detail: '实习转正口头承诺要留证据', value: '6' },
        { title: '校友在线', detail: '今晚 20:00 直播答疑', value: '20:00' },
      ],
      accentTitle: '匿名提问',
      accentText: '你可以匿名发布问题，也可以邀请小优先帮你整理表达。',
      accentCta: '发布问题',
      accentLink: '/student/community',
    },
    growth: {
      view: 'growth',
      step: '6',
      label: '成长中心 · 成长轨迹 · 任务管理 · 能力提升',
      title: '成长中心',
      subtitle: '把岗位收藏、投递、面试、复盘和能力提升全部放进一条可跟踪路线。',
      queryPlaceholder: '搜索职位、公司、内容...',
      visualTitle: 'Level 6',
      visualText: '距离下一级 300 XP',
      tabs: ['今日任务', '投递追踪', '面试准备', '能力雷达', '积分成长'],
      stats: [
        { label: '求职准备度', value: '85%', hint: '持续提升', tone: 'green' },
        { label: '投递中', value: '28', hint: '含 3 个面试', tone: 'blue' },
        { label: '待复盘', value: '8', hint: '面试/笔试', tone: 'purple' },
        { label: '学习时长', value: '36h', hint: '本月累计', tone: 'orange' },
      ],
      listTitle: '今日任务',
      listCta: '查看任务日历',
      items: [
        { title: '完成个人画像复查', subtitle: '画像 · 5 分钟', detail: '补齐技能标签和城市偏好，提升岗位推荐准确度。', meta: '+100 XP', tags: ['画像', '推荐'], score: '待完成', action: '去完成' },
        { title: '跟进腾讯产品实习', subtitle: '投递 · 需要动作', detail: '补充作品集链接并发送给校友确认。', meta: '+80 XP', tags: ['投递', '直推'], score: '紧急', action: '处理' },
        { title: '完成后端模拟面试', subtitle: '面试 · 小优陪练', detail: '复盘缓存、数据库和项目追问三类题。', meta: '+120 XP', tags: ['面试', '后端'], score: '推荐', action: '开始' },
      ],
      sideTitle: '能力雷达',
      sideItems: [
        { title: '技术表达', detail: '项目讲述更清晰', value: '82' },
        { title: '岗位理解', detail: '产品/开发方向明确', value: '76' },
        { title: '面试稳定性', detail: '近两次表现提升', value: '68' },
      ],
      accentTitle: '成长报告',
      accentText: '系统会把你的求职动作沉淀成成长报告，方便复盘和向老师展示进展。',
      accentCta: '生成成长报告',
      accentLink: '/student/growth',
    },
  };

  readonly readinessBars = [
    { label: '简历匹配度', value: 88, text: '优秀' },
    { label: '实习经历', value: 76, text: '良好' },
    { label: '项目经验', value: 68, text: '良好' },
    { label: '面试能力', value: 62, text: '待提升' },
  ];

  readonly jobMatchBars = [
    { label: '求职意向匹配', value: 90 },
    { label: '技能匹配', value: 78 },
    { label: '经验匹配', value: 70 },
    { label: '学历匹配', value: 80 },
  ];

  readonly jobFilterConfigs: JobFilterConfig[] = [
    { key: 'city', label: '城市', options: ['不限', '北京', '上海', '深圳', '杭州', '广州', '成都'] },
    { key: 'industry', label: '行业', options: ['不限', '互联网', '人工智能', '通信设备', '生活服务', '金融科技'] },
    { key: 'jobType', label: '岗位类型', options: ['不限', '开发', '算法', '产品', '数据', '运营'] },
    { key: 'recruitment', label: '校招/实习', options: ['不限', '校招全职', '实习'] },
    { key: 'salary', label: '薪资范围', options: ['不限', '6k-10k', '10k-20k', '20k-30k', '30k以上'] },
    { key: 'degree', label: '学历要求', options: ['不限', '本科及以上', '硕士优先'] },
  ];
  readonly referralFilters = ['行业', '公司', '城市', '毕业年份', '是否可内推'];
  readonly referralFilterConfigs: Array<{ key: keyof ReferralFilterState; label: string; options: string[] }> = [
    { key: 'industry', label: '行业', options: ['全部行业', '互联网', '通信设备', '人工智能', '咨询服务'] },
    { key: 'company', label: '公司', options: ['全部公司', '腾讯科技', '华为技术有限公司', '字节跳动', '阿里巴巴', '微软', '美团'] },
    { key: 'city', label: '城市', options: ['全部城市', '北京', '上海', '深圳', '杭州'] },
    { key: 'year', label: '毕业年份', options: ['全部年份', '2018', '2019', '2020', '2021'] },
    { key: 'availability', label: '是否可内推', options: ['全部状态', '可内推', '可沟通', '已申请'] },
  ];

  readonly applySuggestions = [
    { level: 'high', levelText: '高', title: '字节跳动 · 算法工程师', detail: '匹配度 92% · 竞争度 适中', action: '优先投递' },
    { level: 'mid', levelText: '中', title: '腾讯 · 产品经理（校招）', detail: '匹配度 88% · 竞争度 较低', action: '尽快投递' },
    { level: 'mid', levelText: '中', title: '美团 · 后端开发工程师', detail: '匹配度 75% · 竞争度 较高', action: '谨慎投递' },
  ];

  readonly interviews = [
    { day: '20', week: '周二', company: '腾讯科技', role: '产品经理（校招）一面', time: '明天 10:00-11:00' },
    { day: '22', week: '周四', company: '字节跳动', role: '算法工程师 二面', time: '05-22 14:30-15:30' },
  ];

  readonly assistantTools = [
    { title: '简历优化', detail: 'AI 诊断简历问题', tone: 'purple' },
    { title: '模拟面试', detail: '真实场景演练', tone: 'blue' },
    { title: 'Offer 对比', detail: '多维对比分析', tone: 'cyan' },
    { title: '岗位分析', detail: '深度解读岗位', tone: 'orange' },
  ];

  readonly assistantPrompts = ['如何准备字节的面试？', '产品经理需要哪些证书？', '帮我优化这段项目经历'];

  readonly assistantBottomCards = [
    {
      title: '求职清单',
      link: '全部 6',
      rows: [
        { title: '简历优化', detail: '已完成', tone: 'green' },
        { title: '投递目标岗位 20 个', detail: '8/20', tone: 'blue' },
        { title: '参加 3 场模拟面试', detail: '1/3', tone: 'purple' },
      ],
    },
    {
      title: '风险提醒',
      link: '查看详情',
      rows: [
        { title: '简历关键词匹配偏低', detail: '建议优化关键词', tone: 'orange' },
        { title: '项目经历描述不足', detail: '补充量化结果', tone: 'orange' },
        { title: '面试准备不足', detail: '建议模拟面试练习', tone: 'orange' },
      ],
    },
    {
      title: '推荐动作',
      link: '换一批',
      rows: [
        { title: '完成 AI 简历优化', detail: '预计提升通过率 30%+', tone: 'blue' },
        { title: '进行模拟面试', detail: '针对目标岗位定制训练', tone: 'green' },
        { title: '分析目标岗位', detail: '明确能力差距', tone: 'purple' },
      ],
    },
  ];

  readonly recentTools = [
    { title: '简历优化（研发工程师）', time: '今天 09:21', tone: 'purple' },
    { title: '模拟面试（产品经理）', time: '昨天 16:40', tone: 'cyan' },
    { title: 'Offer 对比（2 个 Offer）', time: '05-20 11:15', tone: 'blue' },
    { title: '岗位分析（产品经理）', time: '05-19 14:05', tone: 'orange' },
  ];

  readonly reminders = [
    { title: '美团-产品经理 笔试', time: '05-25 18:00 截止' },
    { title: '字节跳动-产品经理 面试', time: '05-28 10:00' },
    { title: '更新简历', time: '建议 2 天内完成' },
  ];

  readonly topics = [
    { title: '2025 秋招专题', detail: '时间线、攻略、资料汇总', image: '/student-assets/reference-crops/ref-resources-photo.png' },
    { title: '高频面试题合集', detail: '按岗位/行业分类整理', image: '/student-assets/reference-crops/ref-assistant-photo.png' },
    { title: '简历模板精选', detail: '中英双语，不同行业适用', image: '/student-assets/reference-crops/ref-growth-photo.png' },
    { title: '实习与内推专区', detail: '实习经验、内推渠道汇总', image: '/student-assets/reference-crops/ref-referrals-photo.png' },
  ];

  readonly weeklyRanks = [
    { title: '产品经理岗位能力模型.pdf', meta: 'PDF · 1.6M', type: 'PDF' as const },
    { title: '计算机基础笔试题库（含答案）', meta: 'PDF · 4.3M', type: 'PDF' as const },
    { title: '四大会计师事务所面试经验分享', meta: 'PPT · 2.1M', type: 'PPT' as const },
  ];

  readonly downloadRanks = [
    { title: '2025 校招时间表（汇总版）', meta: 'XLS · 8.7k 次下载' },
    { title: '简历优化指南与优秀案例解析', meta: 'PPT · 7.2k 次下载' },
    { title: '无领导小组讨论高分指南', meta: 'PPT · 6.1k 次下载' },
    { title: '互联网行业洞察报告（2025）', meta: 'PDF · 5.4k 次下载' },
  ];

  readonly courses = [
    { title: 'Python 数据分析实战入门', type: '课程', detail: '共 24 课时 · 3,456 人学习', action: '去学习', image: '/student-assets/reference-crops/ref-resources-photo.png' },
    { title: '求职必备模板工具包', type: '工具包', detail: '含 20+ 模板 · 19,872 次下载', action: '下载', image: '/student-assets/module-resources-generated.png' },
    { title: '秋招冲刺：笔试高分技巧', type: '课程', detail: '共 18 课时 · 2,891 人学习', action: '去学习', image: '/student-assets/reference-crops/ref-jobs-photo.png' },
    { title: '实习证明与推荐信模板库', type: '工具包', detail: '含 12+ 模板 · 8,326 次下载', action: '下载', image: '/student-assets/module-resources-generated.png' },
  ];

  alumniCards: AlumniCard[] = [
    {
      id: 1,
      name: '李明远',
      company: '腾讯科技',
      role: '产品经理',
      location: '深圳',
      city: '深圳',
      year: '2019',
      major: '计算机科学与技术',
      experience: '5 年工作经验',
      status: '活跃',
      direction: '互联网',
      reason: '与你的产品和增长方向高度匹配，曾多次帮助东大学弟学妹完成产品岗内推。',
      education: '东北大学 · 计算机科学与技术 · 2019 届',
      workHistory: ['腾讯科技 · 产品经理 · 2021 至今', '快手 · 产品实习生 · 2020'],
      projects: ['负责内容推荐策略实验平台，推动核心指标提升 12%', '搭建校招生产品面试题库与复盘模板'],
      strengths: ['产品设计', '用户研究', '增长分析'],
      helpTypes: ['内推', '经验交流', '简历建议', '面试建议'],
      jobs: [
        { title: '产品经理（校招）', company: '腾讯科技', city: '深圳', type: '校招全职', match: 92 },
        { title: '用户研究实习生', company: '腾讯科技', city: '深圳', type: '实习', match: 84 },
        { title: '增长产品助理', company: '腾讯科技', city: '深圳', type: '校招全职', match: 88 },
      ],
      communication: { status: '最近在线', time: '今天 10:20', note: '建议提前准备 2 个产品项目案例。' },
      tags: ['产品设计', '用户研究', '增长', '校招面试'],
      openJobs: 12,
      avatar: '/student-assets/avatar-li.png',
      active: true,
    },
    {
      id: 2,
      name: '王思雨',
      company: '华为技术有限公司',
      role: '软件工程师',
      location: '上海',
      city: '上海',
      year: '2018',
      major: '软件工程',
      experience: '6 年工作经验',
      status: '可沟通',
      direction: '通信设备',
      reason: '与你关注的后端开发方向高度匹配，可提供 Java、分布式和华为校招流程建议。',
      education: '东北大学 · 软件工程 · 2018 届',
      workHistory: ['华为技术有限公司 · 软件工程师 · 2020 至今', '东软集团 · 后端开发 · 2018-2020'],
      projects: ['参与云服务计费平台改造，支撑千万级账单处理', '负责分布式任务调度模块设计与性能优化'],
      strengths: ['后端开发', '分布式系统', 'Java'],
      helpTypes: ['内推', '简历建议', '面试建议'],
      jobs: [
        { title: '后端开发工程师', company: '华为技术有限公司', city: '上海', type: '校招全职', match: 94 },
        { title: '云平台开发实习生', company: '华为技术有限公司', city: '上海', type: '实习', match: 87 },
      ],
      communication: { status: '已回复', time: '昨天 19:30', note: '可约本周五晚上沟通后端项目。' },
      tags: ['后端开发', '分布式系统', 'Java', '云平台'],
      openJobs: 8,
      avatar: '/student-assets/avatar-wang.png',
      active: true,
    },
    {
      id: 3,
      name: '张子豪',
      company: '字节跳动',
      role: '数据分析师',
      location: '北京',
      city: '北京',
      year: '2020',
      major: '信息管理与信息系统',
      experience: '4 年工作经验',
      status: '最近在线',
      direction: '人工智能',
      reason: '你关注后端开发和数据方向，该校友具备数据分析与业务建模经验，可提供投递建议和岗位信息。',
      education: '东北大学 · 信息管理与信息系统 · 2020 届',
      workHistory: ['字节跳动 · 数据分析师 · 2021 至今', '美团 · 商业分析实习生 · 2020'],
      projects: ['搭建内容增长指标体系，支撑策略迭代', '参与 A/B 实验平台数据治理'],
      strengths: ['数据分析', 'SQL', 'Python'],
      helpTypes: ['内推', '经验交流', '简历建议'],
      jobs: [
        { title: '数据分析师（校招）', company: '字节跳动', city: '北京', type: '校招全职', match: 91 },
        { title: '后端开发工程师', company: '字节跳动', city: '北京', type: '校招全职', match: 82 },
        { title: '商业分析实习生', company: '字节跳动', city: '北京', type: '实习', match: 89 },
      ],
      communication: { status: '待沟通', time: '可约本周三', note: '适合咨询数据岗位和业务分析案例。' },
      tags: ['数据分析', 'SQL', 'Python', 'A/B实验'],
      openJobs: 5,
      avatar: '/student-assets/avatar-zhang.png',
      active: true,
    },
  ];

  readonly activeAlumni = [
    { name: '陈昊', company: '阿里巴巴', role: 'Java 工程师', avatar: '/student-assets/avatar-chen.png' },
    { name: '刘畅', company: '微软', role: '云平台工程师', avatar: '/student-assets/avatar-li.png' },
    { name: '周子健', company: '美团', role: '后端开发', avatar: '/student-assets/avatar-zhang.png' },
    { name: '吴欣怡', company: '德勤', role: '咨询顾问', avatar: '/student-assets/avatar-wang.png' },
    { name: '赵天宇', company: '字节跳动', role: '运营策略', avatar: '/student-assets/avatar-chen.png' },
  ];

  readonly referralBars = [18, 42, 36, 52, 66, 48, 70, 58, 62, 78, 92];
  readonly referralTrendPoints = [
    { x: 20, y: 124, label: '06-01：18' },
    { x: 52, y: 102, label: '06-04：32' },
    { x: 84, y: 108, label: '06-07：29' },
    { x: 116, y: 84, label: '06-10：45' },
    { x: 148, y: 62, label: '06-13：61' },
    { x: 180, y: 92, label: '06-16：39' },
    { x: 212, y: 66, label: '06-19：58' },
    { x: 244, y: 80, label: '06-22：47' },
    { x: 276, y: 75, label: '06-24：51' },
    { x: 308, y: 54, label: '06-26：68' },
    { x: 340, y: 32, label: '06-30：86' },
  ];

  readonly communicationTips = [
    { title: '完善个人资料', detail: '完善教育经历与项目经验，校友更愿意为你推荐', action: '去完善' },
    { title: '提前了解校友', detail: '查看校友背景与经历，沟通更高效', action: '去了解' },
    { title: '真诚表达意向', detail: '清晰说明求职方向与优势，提升内推成功率', action: '去沟通' },
  ];

  referralProgressRecords: ReferralProgressRecord[] = [
    { id: 1, job: '后端开发工程师', alumni: '王思雨', company: '华为技术有限公司', status: '校友已查看', updatedAt: '今天 10:20', note: '校友正在确认岗位 HC 和内推入口。' },
    { id: 2, job: '数据分析师（校招）', alumni: '张子豪', company: '字节跳动', status: '企业已接收', updatedAt: '昨天 18:40', note: '已进入企业内推系统，等待 HR 初筛。' },
  ];

  referralEvents: ReferralEvent[] = [
    { title: '东大校友线上分享会', time: '06-01（周日）14:00', detail: '技术趋势与职业发展分享', status: '报名' },
    { title: '校友企业开放日', time: '06-15（周日）09:30', detail: '走进字节跳动，了解团队与岗位', status: '查看详情' },
  ];

  readonly communityPosts: CommunityPost[] = [
    { title: '春招投了100+份简历，几乎都没下文，怎么办？', excerpt: '感觉自己简历也改了很多版，岗位匹配度也还可以，但就是没消息，有点焦虑了，大家有类似经历吗...', author: '匿名用户', meta: '大三 · 计算机 · 2 小时前', tags: ['简历投递', '春招', '心态调整'], heat: 128, replies: 42, helpful: 36 },
    { title: '如何判断一个岗位是否值得去？纠结中...', excerpt: '收到两个 Offer，薪资差不多，但一个大厂边缘业务，一个是成长型公司核心业务，长期发展怎么选？', author: '小鹿要上岸', meta: '研二 · 电子信息 · 5 小时前', tags: ['Offer 选择', '职业发展'], heat: 96, replies: 57, helpful: 48 },
    { title: '单面挂了，面试官说“基础不错，但项目深度不够”，如何提升？', excerpt: '秋招第一场技术面就挂了，想请教大家，项目深度具体指什么？平时该怎么准备才能打动面试官？', author: 'CatChase', meta: '大三 · 软件工程 · 1 天前', tags: ['Java', '项目经验', '技术面'], heat: 74, replies: 33, helpful: 29 },
    { title: '实习留用没成功，心态崩了怎么办？', excerpt: '和团队相处得不错，也很努力，最后还是没留用，感觉自己不够好，怎么调整心态啊...', author: '晴天会更好', meta: '大四 · 工商管理 · 1 天前', tags: ['情绪管理', '自我怀疑', '心理调适'], heat: 62, replies: 28, helpful: 22 },
  ];

  readonly hotDiscussions = [
    { title: '春招投递进度打卡', count: '3.2k 讨论' },
    { title: '大厂面试真题分享', count: '2.7k 讨论' },
    { title: 'Offer选择纠结中', count: '1.9k 讨论' },
    { title: '简历优化求建议', count: '1.6k 讨论' },
    { title: '实习转正经验', count: '1.3k 讨论' },
  ];

  readonly moods = ['很低落', '低落', '一般', '平静', '很好'];

  readonly radarAxis = [
    { label: '专业能力', value: 78, x: 50, y: 4 },
    { label: '沟通表达', value: 64, x: 94, y: 31 },
    { label: '学习能力', value: 82, x: 82, y: 84 },
    { label: '项目经验', value: 72, x: 50, y: 102 },
    { label: '问题解决', value: 80, x: 17, y: 84 },
    { label: '求职准备', value: 70, x: 5, y: 31 },
  ];

  readonly growthPath = [
    { title: '明确方向', detail: '已完成职业测评，明确目标方向', date: '04-10 完成', done: true },
    { title: '提升能力', detail: '已学习 8 门课程，掌握核心技能', date: '05-05 完成', done: true },
    { title: '投递求职', detail: '优化简历，积极投递，争取面试机会', date: '当前阶段', current: true },
    { title: '面试突破', detail: '提升面试表现，争取更多 Offer', date: '未开始' },
    { title: '收获 Offer', detail: '对比选择，确定最优 Offer', date: '未开始' },
  ];

  readonly improvementCards = [
    { title: '加强项目深度', detail: '你的项目经历略显单薄，建议增加 1-2 个深度项目并突出成果。', tone: 'blue' },
    { title: '提升算法能力', detail: '算法是技术岗位的核心竞争力，建议每周至少练习 3 道题。', tone: 'green' },
    { title: '强化表达能力', detail: '面试中表达清晰度有提升空间，建议多进行模拟面试练习。', tone: 'purple' },
    { title: '拓展行业认知', detail: '多关注行业动态与公司信息，提升对行业的理解深度。', tone: 'orange' },
  ];

  readonly goals = [
    { title: '简历竞争力达到优秀水平', progress: 82, meta: '82%', done: true },
    { title: '至少获得 3 次面试机会', progress: 66, meta: '2/3', done: true },
    { title: '掌握 2 个核心技能', progress: 50, meta: '1/2' },
    { title: '拿到 2 个 Offer', progress: 50, meta: '1/2' },
  ];

  readonly badges = [
    { title: '初露锋芒', detail: '投递 > 10 次' },
    { title: '学习达人', detail: '学习时长 > 10h' },
    { title: '面试先锋', detail: '面试 > 5 次' },
    { title: 'Offer 收割机', detail: '获得 Offer > 1' },
  ];

  readonly learningActions = [
    { title: '结构化面试全攻略', detail: '面试技巧 · 45 分钟', image: '/student-assets/reference-crops/ref-resources-photo.png' },
    { title: '简历项目经历深度优化', detail: '简历优化 · 32 分钟', image: '/student-assets/reference-crops/ref-growth-photo.png' },
    { title: '系统设计入门实战', detail: '专业技能 · 60 分钟', image: '/student-assets/module-growth-generated.png' },
  ];

  constructor(readonly auth: AuthService) {}

  ngOnInit(): void {
    this.syncPersonalPanelWithRoute();
    this.loadStudentJobs();
  }

  ngOnDestroy(): void {
    window.clearTimeout(this.userMenuCloseTimer);
    window.clearTimeout(this.toastTimer);
    this.routeSubscription.unsubscribe();
  }

  @HostListener('document:click', ['$event'])
  closeMenusOnDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (!target?.closest('.user-menu-zone') && !target?.closest('.logout-confirm')) {
      this.closeUserMenu();
    }
  }

  activeView(): StudentView {
    const path = this.router.url.split('?')[0];
    if (path.startsWith('/student/jobs')) return 'jobs';
    if (path.startsWith('/student/assistant')) return 'assistant';
    if (path.startsWith('/student/resources')) return 'resources';
    if (path.startsWith('/student/referrals')) return 'referrals';
    if (path.startsWith('/student/community')) return 'community';
    if (path.startsWith('/student/growth')) return 'growth';
    return 'home';
  }

  openPersonalPanel(panel: PersonalPanel): void {
    this.personalPanel = panel;
    this.pushActivity(`已在学生端中间区域打开「${this.personalPanelTitle()}」`);
    window.setTimeout(() => document.querySelector('.console-main')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  closePersonalPanel(): void {
    this.personalPanel = null;
    if (this.isPersonalRoute(this.router.url.split('?')[0])) {
      void this.router.navigateByUrl('/student');
    }
    this.pushActivity('已返回学生首页内容区');
  }

  personalPanelTitle(): string {
    if (this.personalPanel === 'profile') return '个人中心';
    if (this.personalPanel === 'work') return '我的投递';
    if (this.personalPanel === 'favorites') return '我的收藏';
    if (this.personalPanel === 'resume') return '我的简历';
    if (this.personalPanel === 'settings') return '设置中心';
    return '个人中心';
  }

  openUserMenu(): void {
    window.clearTimeout(this.userMenuCloseTimer);
    this.isUserMenuOpen = true;
  }

  queueCloseUserMenu(): void {
    window.clearTimeout(this.userMenuCloseTimer);
    this.userMenuCloseTimer = window.setTimeout(() => {
      this.isUserMenuOpen = false;
    }, 150);
  }

  closeUserMenu(): void {
    window.clearTimeout(this.userMenuCloseTimer);
    this.isUserMenuOpen = false;
  }

  toggleUserMenu(event: MouseEvent): void {
    event.stopPropagation();
    window.clearTimeout(this.userMenuCloseTimer);
    this.isUserMenuOpen = !this.isUserMenuOpen;
  }

  askLogout(event: MouseEvent): void {
    event.stopPropagation();
    this.closeUserMenu();
    this.showLogoutConfirm = true;
  }

  cancelLogout(): void {
    this.showLogoutConfirm = false;
  }

  confirmLogout(): void {
    this.showLogoutConfirm = false;
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }

  studentMeta(): string {
    return '大二 · 信息管理与信息系统';
  }

  private syncPersonalPanelWithRoute(): void {
    const path = this.router.url.split('?')[0];
    if (path.startsWith('/student/profile')) {
      this.personalPanel = 'profile';
      return;
    }
    if (path.startsWith('/student/settings')) {
      this.personalPanel = 'settings';
      return;
    }
    if (path.startsWith('/student/applications')) {
      this.personalPanel = 'work';
      return;
    }
    if (path.startsWith('/student/resume')) {
      this.personalPanel = 'resume';
      return;
    }
    if (!this.isPersonalRoute(path)) {
      this.personalPanel = null;
    }
  }

  private isPersonalRoute(path: string): boolean {
    return path.startsWith('/student/profile')
      || path.startsWith('/student/settings')
      || path.startsWith('/student/applications')
      || path.startsWith('/student/resume');
  }

  activeModule(): StudentModule | null {
    const view = this.activeView();
    return view === 'home' ? null : this.modules[view];
  }

  activeModuleLink(): string {
    return this.navItems.find((item) => item.icon === this.activeView())?.link || '/student';
  }

  moduleVisualImage(module: StudentModule): string {
    if (module.view === 'jobs' || module.view === 'referrals') {
      return '/student-assets/module-jobs-generated.png';
    }
    if (module.view === 'resources' || module.view === 'community') {
      return '/student-assets/module-resources-generated.png';
    }
    if (module.view === 'growth') {
      return '/student-assets/module-growth-generated.png';
    }
    return '/student-assets/xiaoyou-assistant-generated.png';
  }

  searchPlaceholder(): string {
    return this.activeModule()?.queryPlaceholder || '搜索职位、公司、内容...';
  }

  isTabActive(module: StudentModule, tab: string): boolean {
    return (this.selectedTabs[module.view] || module.tabs[0]) === tab;
  }

  selectModuleTab(module: StudentModule, tab: string): void {
    this.selectedTabs[module.view] = tab;
    this.pushActivity(`${module.title} 已切换到「${tab}」`);
    if (module.view === 'resources') {
      this.scrollToResourceTab(tab);
    }
    if (module.view === 'community') {
      this.flashCommunityList();
    }
  }

  visibleCommunityPosts(): CommunityPost[] {
    let posts = [...this.communityPosts];
    const activeTab = this.selectedTabs.community || this.modules.community.tabs[0];
    if (activeTab === '经验分享') {
      posts = posts.filter((post) => post.type === 'experience' || this.matchesCommunityKeywords(post, ['经验', '复盘', '实习', '分享']));
    } else if (activeTab === '面试复盘') {
      posts = posts.filter((post) => this.matchesCommunityKeywords(post, ['面试', '技术面', 'HR 面', '群面', '复盘']));
    } else if (activeTab === 'Offer 选择') {
      posts = posts.filter((post) => this.matchesCommunityKeywords(post, ['Offer', '选择', '薪资', '职业发展']));
    } else if (activeTab === '情绪支持') {
      posts = posts.filter((post) => this.matchesCommunityKeywords(post, ['情绪', '心态', '压力', '自我怀疑', '心理调适']));
    }

    if (this.activeHotTopic) {
      const keywords = this.hotDiscussionKeywords(this.activeHotTopic);
      posts = posts.filter((post) => this.matchesCommunityKeywords(post, keywords));
    }

    return posts.length ? posts : this.communityPosts;
  }

  openTopicDetail(post: CommunityPost): void {
    this.selectedCommunityPost = post;
    this.topicReplyText = '';
    this.pushActivity(`已打开话题：${post.title}`);
  }

  closeTopicDetail(): void {
    this.selectedCommunityPost = null;
    this.topicReplyText = '';
  }

  communityPostBody(post: CommunityPost): string {
    return post.body || `${post.excerpt} 我希望听到更多同学、学长学姐从准备节奏、简历表达、面试复盘和心态调整等角度给出建议。也欢迎分享自己踩过的坑和后来有效的做法。`;
  }

  topicReplies(post: CommunityPost): CommunityReply[] {
    if (!post.replyList) {
      post.replyList = this.defaultRepliesFor(post);
    }
    return post.replyList;
  }

  isTopicLiked(post: CommunityPost): boolean {
    return this.likedTopics.has(post.title);
  }

  toggleTopicLike(post: CommunityPost): void {
    if (this.likedTopics.has(post.title)) {
      return;
    }
    this.likedTopics.add(post.title);
    post.helpful += 1;
    this.pushActivity('已点赞');
  }

  isTopicSaved(post: CommunityPost): boolean {
    return this.savedTopics.has(post.title);
  }

  toggleTopicFavorite(post: CommunityPost): void {
    if (this.savedTopics.has(post.title)) {
      this.savedTopics.delete(post.title);
      this.pushActivity('已取消收藏');
      return;
    }
    this.savedTopics.add(post.title);
    this.pushActivity('已收藏，稍后可在我的收藏查看');
  }

  isTopicEncountered(post: CommunityPost): boolean {
    return this.encounteredTopics.has(post.title);
  }

  toggleTopicEncountered(post: CommunityPost): void {
    if (this.encounteredTopics.has(post.title)) {
      return;
    }
    this.encounteredTopics.add(post.title);
    post.heat += 3;
    this.pushActivity('已标记“我也遇到过”');
  }

  shareTopic(post: CommunityPost): void {
    this.pushActivity(`已复制「${post.title}」分享文案`);
  }

  submitTopicReply(): void {
    const text = this.topicReplyText.trim();
    if (!text) {
      this.pushActivity('请先输入回复内容');
      return;
    }
    if (!this.selectedCommunityPost) {
      return;
    }
    const reply: CommunityReply = {
      id: Date.now(),
      avatar: this.avatarInitial(),
      name: this.displayName(),
      identity: '东北大学 · 求职中',
      content: text,
      likes: 0,
    };
    this.topicReplies(this.selectedCommunityPost).unshift(reply);
    this.selectedCommunityPost.replies += 1;
    this.topicReplyText = '';
    this.pushActivity('回复成功');
  }

  likeReply(reply: CommunityReply): void {
    if (reply.liked) {
      return;
    }
    reply.liked = true;
    reply.likes += 1;
  }

  replyTo(reply: CommunityReply): void {
    this.topicReplyText = `回复 @${reply.name}：`;
  }

  markCommunityHelpful(post: CommunityPost, event: MouseEvent): void {
    event.stopPropagation();
    this.toggleTopicLike(post);
  }

  openAskQuestionSheet(): void {
    this.askDraft = this.emptyAskDraft();
    this.askSubmitting = false;
    this.showAskSheet = true;
  }

  closeAskQuestionSheet(): void {
    if (this.askSubmitting) {
      return;
    }
    this.showAskSheet = false;
  }

  toggleAskTag(tag: string): void {
    this.toggleTag(this.askDraft.tags, tag);
  }

  addAskCustomTag(event?: Event): void {
    event?.preventDefault();
    const tag = this.askDraft.customTag.trim();
    if (!tag) {
      return;
    }
    if (!this.askDraft.tags.includes(tag)) {
      this.askDraft.tags.push(tag);
    }
    this.askDraft.customTag = '';
  }

  publishQuestion(): void {
    const title = this.askDraft.title.trim();
    const description = this.askDraft.description.trim();
    if (!title) {
      this.pushActivity('请先填写问题标题');
      return;
    }
    if (description.length < 20) {
      this.pushActivity('问题描述再具体一些，大家会更容易帮助你');
      return;
    }
    this.askSubmitting = true;
    window.setTimeout(() => {
      const tags = this.askDraft.tags.length ? [...this.askDraft.tags] : [this.askDraft.category];
      this.communityPosts.unshift({
        title,
        excerpt: description.length > 72 ? `${description.slice(0, 72)}...` : description,
        body: description,
        author: this.askDraft.anonymous ? '匿名用户' : this.displayName(),
        meta: `刚刚 · ${this.askDraft.category}`,
        tags,
        heat: 18,
        replies: 0,
        helpful: 0,
        type: 'question',
        category: this.askDraft.category,
        replyList: [],
        isNew: true,
      });
      this.askSubmitting = false;
      this.showAskSheet = false;
      this.askDraft = this.emptyAskDraft();
      this.activeHotTopic = '';
      this.selectedTabs.community = this.modules.community.tabs[0];
      this.flashCommunityList();
      this.pushActivity('问题发布成功，正在等待同学们的建议。');
    }, 650);
  }

  openWriteExperienceSheet(): void {
    this.experienceDraft = this.emptyExperienceDraft();
    this.experienceMode = 'edit';
    this.experienceSubmitting = false;
    this.showExperienceSheet = true;
  }

  closeWriteExperienceSheet(): void {
    if (this.experienceSubmitting) {
      return;
    }
    this.showExperienceSheet = false;
    this.experienceMode = 'edit';
  }

  toggleExperienceTag(tag: string): void {
    this.toggleTag(this.experienceDraft.tags, tag);
  }

  saveExperienceDraft(): void {
    this.pushActivity('草稿已保存');
  }

  previewExperience(): void {
    this.experienceMode = 'preview';
  }

  publishExperience(): void {
    const title = this.experienceDraft.title.trim();
    const content = this.experienceDraft.content.trim();
    if (!title || !this.experienceDraft.type) {
      this.pushActivity('请先填写经验贴标题和分类');
      return;
    }
    if (content.length < 40) {
      this.pushActivity('经验贴内容再丰富一些，会更有参考价值');
      return;
    }
    this.experienceSubmitting = true;
    window.setTimeout(() => {
      const tags = ['经验分享', ...this.experienceDraft.tags];
      this.communityPosts.unshift({
        title,
        excerpt: content.length > 78 ? `${content.slice(0, 78)}...` : content,
        body: content,
        author: this.experienceDraft.anonymous ? '匿名同学' : this.displayName(),
        meta: `刚刚 · ${this.experienceDraft.type}`,
        tags,
        heat: 32,
        replies: 0,
        helpful: 0,
        type: 'experience',
        category: this.experienceDraft.type,
        replyList: [],
        isNew: true,
      });
      this.experienceSubmitting = false;
      this.experienceMode = 'success';
      this.activeHotTopic = '';
      this.selectedTabs.community = '经验分享';
      this.flashCommunityList();
      this.pushActivity('经验贴发布成功');
    }, 700);
  }

  viewMyExperience(): void {
    this.closeWriteExperienceSheet();
    this.selectedTabs.community = '经验分享';
    this.pushActivity('已切换到我的经验贴视图');
  }

  selectMood(mood: string): void {
    this.selectedMood = mood;
    this.moodRecordedAt = this.currentTimeText();
  }

  openMoodDialog(): void {
    this.moodDraft = { mood: this.selectedMood, note: '', assist: Boolean(this.moodSuggestion) };
    this.showMoodDialog = true;
  }

  closeMoodDialog(): void {
    this.showMoodDialog = false;
  }

  saveMoodRecord(): void {
    this.selectedMood = this.moodDraft.mood;
    this.moodRecordedAt = this.currentTimeText();
    this.moodSuggestion = this.moodDraft.assist
      ? `你今天的状态是${this.selectedMood}，可以先完成一件很小的事情，比如整理一段项目经历或投递 1 个高匹配岗位。`
      : '';
    this.showMoodDialog = false;
    this.pushActivity('心情已记录，愿你今天也被温柔对待');
  }

  selectHotDiscussion(title: string): void {
    this.activeHotTopic = title;
    this.flashCommunityList();
    this.pushActivity(`正在查看：${title}`);
  }

  clearHotDiscussionFilter(): void {
    this.activeHotTopic = '';
    this.flashCommunityList();
    this.pushActivity('已恢复原始热门讨论列表');
  }

  currentTip(): string {
    return this.careerTips[this.tipIndex] || this.careerTips[0];
  }

  nextTip(): void {
    this.tipIndex = (this.tipIndex + 1) % this.careerTips.length;
    this.tipSaved = false;
  }

  toggleTipSaved(): void {
    this.tipSaved = true;
    this.pushActivity('已收藏今日小贴士');
  }

  private emptyAskDraft(): { title: string; description: string; category: string; tags: string[]; customTag: string; anonymous: boolean; assist: boolean } {
    return {
      title: '',
      description: '',
      category: '简历投递',
      tags: [],
      customTag: '',
      anonymous: true,
      assist: true,
    };
  }

  private emptyExperienceDraft(): { title: string; type: string; company: string; role: string; content: string; tags: string[]; anonymous: boolean } {
    return {
      title: '',
      type: '面试复盘',
      company: '',
      role: '',
      content: '',
      tags: [],
      anonymous: false,
    };
  }

  private toggleTag(tags: string[], tag: string): void {
    const index = tags.indexOf(tag);
    if (index >= 0) {
      tags.splice(index, 1);
      return;
    }
    tags.push(tag);
  }

  private matchesCommunityKeywords(post: CommunityPost, keywords: string[]): boolean {
    const text = [post.title, post.excerpt, post.body || '', post.author, post.meta, post.category || '', ...post.tags].join(' ').toLowerCase();
    return keywords.some((keyword) => text.includes(keyword.toLowerCase()));
  }

  private hotDiscussionKeywords(title: string): string[] {
    const map: Record<string, string[]> = {
      春招投递进度打卡: ['春招', '投递', '简历'],
      大厂面试真题分享: ['面试', '技术面', 'HR 面', '群面', '复盘'],
      Offer选择纠结中: ['Offer', '选择', '薪资', '职业发展'],
      简历优化求建议: ['简历', '优化', '投递'],
      实习转正经验: ['实习', '转正', '经验', '留用'],
    };
    return map[title] || [title];
  }

  private defaultRepliesFor(post: CommunityPost): CommunityReply[] {
    return [
      {
        id: this.replyIdFor(post, 1),
        avatar: '李',
        name: '李学长',
        identity: '腾讯 · 后端开发 · 2019 级校友',
        content: '先把岗位分成高匹配、可冲刺和了解型三类，再看每一类的投递转化。简历不是越满越好，重点是让 HR 在 10 秒内看到岗位关键词、项目结果和你的角色。',
        likes: 128,
        featured: true,
      },
      {
        id: this.replyIdFor(post, 2),
        avatar: '王',
        name: '王思雨',
        identity: '字节跳动 · 产品经理',
        content: '我会建议你把困惑拆成一个可验证的问题：现在卡在简历、岗位选择、面试表达还是心态节奏？拆清楚后，每天只优化一个环节，会比泛泛焦虑有效很多。',
        likes: 76,
      },
      {
        id: this.replyIdFor(post, 3),
        avatar: '周',
        name: '周同学',
        identity: '研二 · 正在秋招',
        content: '我也经历过类似阶段。后来把每次投递、笔试、面试结果都记下来，发现有些岗位其实匹配度不高。记录之后会更有掌控感。',
        likes: 34,
      },
    ];
  }

  private replyIdFor(post: CommunityPost, offset: number): number {
    return Math.abs(post.title.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)) + offset;
  }

  private currentTimeText(): string {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  private flashCommunityList(): void {
    this.communityListRefreshing = true;
    window.setTimeout(() => {
      this.communityListRefreshing = false;
      this.cdr.detectChanges();
    }, 180);
  }

  filteredModuleItems(module: StudentModule): ModuleListItem[] {
    const activeTab = this.selectedTabs[module.view] || module.tabs[0];
    if (['推荐', '推荐职位', '全部资源', '全部校友', '热门讨论', '今日任务', '简历优化'].includes(activeTab)) {
      return module.items;
    }
    const matched = module.items.filter((item) =>
      [item.title, item.subtitle, item.detail, ...item.tags].some((value) => value.includes(activeTab)),
    );
    return matched.length ? matched : module.items;
  }

  visibleResourceCards(): ResourceCard[] {
    const activeTab = this.selectedTabs.resources || this.modules.resources.tabs[0];
    let source = this.resourceCards;
    if (activeTab !== '全部资源') {
      const matched = source.filter((resource) =>
        [resource.title, resource.detail, ...resource.tags].some((value) => value.includes(activeTab)),
      );
      source = matched.length ? matched : source;
    }
    if (this.resourceFormat !== '全部格式') {
      source = source.filter((resource) => resource.type === this.resourceFormat);
    }
    if (this.resourceIndustry !== '全部行业') {
      source = source.filter((resource) => [resource.title, resource.detail, ...resource.tags].some((value) => value.includes(this.resourceIndustry)));
    }
    if (this.onlySavedResources) {
      source = source.filter((resource) => this.savedResources.has(resource.title));
    }
    return source.length ? source : this.resourceCards;
  }

  activeFilterConfig(): JobFilterConfig | undefined {
    return this.jobFilterConfigs.find((filter) => filter.key === this.activeJobFilterKey);
  }

  jobFilterValue(key: JobFilterKey): string {
    return this.jobFiltersState[key] || '不限';
  }

  toggleJobFilter(key: JobFilterKey): void {
    this.activeJobFilterKey = this.activeJobFilterKey === key ? null : key;
  }

  toggleAdvancedJobFilters(): void {
    this.showAdvancedJobFilters = !this.showAdvancedJobFilters;
    if (this.showAdvancedJobFilters && !this.activeJobFilterKey) {
      this.activeJobFilterKey = 'city';
    }
  }

  setJobFilter(key: JobFilterKey, value: string): void {
    this.jobFiltersState[key] = value;
    this.applyJobFilters();
  }

  applyJobFilters(): void {
    const summary = this.jobFilterConfigs
      .filter((filter) => this.jobFiltersState[filter.key] !== '不限')
      .map((filter) => `${filter.label}:${this.jobFiltersState[filter.key]}`)
      .join('，');
    this.pushActivity(summary ? `岗位筛选已更新：${summary}` : '岗位筛选已恢复为不限');
  }

  resetJobFilters(): void {
    this.jobFilterConfigs.forEach((filter) => {
      this.jobFiltersState[filter.key] = '不限';
    });
    this.keyword = '';
    this.activeJobFilterKey = null;
    this.showAdvancedJobFilters = false;
    this.pushActivity('已清空岗位筛选');
  }

  visibleJobs(): RecommendedOpportunity[] {
    const keyword = this.keyword.trim().toLowerCase();
    let jobs = this.opportunities.filter((job) => this.matchesJobFilters(job, keyword));
    if (this.jobSort === '匹配度优先') {
      jobs = [...jobs].sort((a, b) => b.fit - a.fit);
    } else if (this.jobSort === '薪资优先') {
      jobs = [...jobs].sort((a, b) => this.salaryRank(b.salary) - this.salaryRank(a.salary));
    } else if (this.jobSort === '最新发布') {
      jobs = [...jobs].sort((a, b) => this.publishRank(a.publish) - this.publishRank(b.publish));
    }
    return jobs;
  }

  jobStatValue(stat: StudentMetric): string {
    return stat.label === '待投递' ? String(this.pendingApplyCount) : stat.value;
  }

  jobStatIcon(stat: StudentMetric): string {
    return stat.label === '待投递' ? String(this.pendingApplyCount) : stat.icon;
  }

  private matchesJobFilters(job: RecommendedOpportunity, keyword: string): boolean {
    const searchable = [
      job.title,
      job.company,
      job.location,
      job.salary,
      job.companyType,
      job.jobType || '',
      job.degree || '',
      job.description || '',
      job.requirements || '',
      ...job.tags,
    ].join(' ').toLowerCase();
    if (keyword && !searchable.includes(keyword)) {
      return false;
    }

    const filters = this.jobFiltersState;
    if (filters.city !== '不限' && !job.location.includes(filters.city)) {
      return false;
    }
    if (filters.industry !== '不限') {
      const industryText = `${job.companyType} ${job.company} ${job.tags.join(' ')}`;
      if (!industryText.includes(filters.industry)) {
        return false;
      }
    }
    if (filters.jobType !== '不限') {
      const jobTypeText = `${job.jobType || ''} ${job.title} ${job.tags.join(' ')}`;
      if (!jobTypeText.includes(filters.jobType)) {
        return false;
      }
    }
    if (filters.recruitment !== '不限') {
      const recruitmentText = `${job.companyType} ${job.tags.join(' ')}`;
      if (!recruitmentText.includes(filters.recruitment)) {
        return false;
      }
    }
    if (filters.salary !== '不限' && !this.salaryMatchesFilter(job.salary, filters.salary)) {
      return false;
    }
    if (filters.degree !== '不限' && (job.degree || '').trim() !== filters.degree) {
      return false;
    }
    return true;
  }

  private salaryRank(salary: string): number {
    const numbers = salary.match(/\d+(?:\.\d+)?/g)?.map(Number) || [];
    if (numbers.length === 0) {
      return 0;
    }
    const base = numbers.length > 1 ? Math.max(...numbers) : numbers[0];
    return /月|k|K/.test(salary) ? base : base / 12;
  }

  private salaryMatchesFilter(salary: string, filter: string): boolean {
    const rank = this.salaryRank(salary);
    if (filter === '6k-10k') {
      return rank >= 6 && rank <= 10;
    }
    if (filter === '10k-20k') {
      return rank >= 10 && rank <= 20;
    }
    if (filter === '20k-30k') {
      return rank >= 20 && rank <= 30;
    }
    if (filter === '30k以上') {
      return rank >= 30;
    }
    return true;
  }

  private publishRank(publish: string): number {
    if (/小时/.test(publish)) {
      return 0;
    }
    if (/今日/.test(publish)) {
      return 1;
    }
    const day = publish.match(/(\d+)\s*天/);
    if (day) {
      return Number(day[1]);
    }
    return 99;
  }

  openJobDetail(job: RecommendedOpportunity): void {
    this.selectedJob = job;
    this.applyingJob = null;
    this.pushActivity(`已打开「${job.title}」详情`);
    window.setTimeout(() => document.querySelector('.job-detail-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  closeJobDetail(): void {
    this.selectedJob = null;
  }

  openJobApply(job: RecommendedOpportunity): void {
    this.selectedJob = job;
    if (job.applied) {
      this.pushActivity('你已投递过该岗位，可在「投递管理」中查看进度。');
      return;
    }
    if (this.applyLoadingJobTitle || this.applySubmitting) {
      return;
    }
    this.applyLoadingJobTitle = job.title;
    window.setTimeout(() => {
      this.applyLoadingJobTitle = '';
      this.applyingJob = job;
      this.coverLetter = this.defaultCoverLetter(job);
      this.applyDrawerStage = this.hasCompleteResume() ? 'confirm' : 'resume-incomplete';
      this.applyProgressStep = 0;
      this.applySubmitting = false;
      this.selectedApplyMaterials.clear();
      this.pushActivity(this.applyDrawerStage === 'confirm' ? `请确认「${job.title}」投递材料` : '简历完整度不足，建议完善后再投递');
      this.cdr.detectChanges();
    }, 460);
  }

  isJobApplyLoading(job: RecommendedOpportunity): boolean {
    return this.applyLoadingJobTitle === job.title;
  }

  jobApplyButtonText(job: RecommendedOpportunity): string {
    if (this.isJobApplyLoading(job)) {
      return '投递中...';
    }
    return job.applied ? '已投递' : '立即投递';
  }

  closeJobApply(): void {
    this.applyingJob = null;
    this.coverLetter = '';
    this.applySubmitting = false;
    this.applyDrawerStage = 'confirm';
    this.applyProgressStep = 0;
    this.applyLoadingJobTitle = '';
    this.selectedApplyMaterials.clear();
  }

  applyCheckItems(job: RecommendedOpportunity): ApplyCheckItem[] {
    const skills = job.tags.filter((tag) => ['Python', 'C++', 'C/C++', 'Java', '算法', '云计算', '产品设计'].some((skill) => tag.includes(skill) || skill.includes(tag)));
    return [
      { tone: 'ok', label: '学历要求', value: `${job.degree || '本科及以上'}：符合` },
      { tone: 'info', label: '专业方向', value: job.jobType === '产品' ? '产品与数据方向较匹配' : '计算机 / 软件工程方向较匹配' },
      { tone: 'ok', label: '技能要求', value: `${skills.length ? skills.join(' / ') : job.tags.slice(0, 3).join(' / ')} 已覆盖` },
      { tone: 'warn', label: '缺少内容', value: '项目经历可进一步完善' },
    ];
  }

  isMaterialUploaded(key: string): boolean {
    return this.selectedApplyMaterials.has(key);
  }

  toggleApplyMaterial(key: string): void {
    if (this.selectedApplyMaterials.has(key)) {
      this.selectedApplyMaterials.delete(key);
      this.pushActivity('已移除一份投递补充材料');
      return;
    }
    this.selectedApplyMaterials.add(key);
    this.pushActivity('已选择一份投递补充材料');
  }

  confirmJobApplication(): void {
    if (!this.applyingJob) {
      return;
    }
    const job = this.applyingJob;
    this.applySubmitting = true;
    this.applyDrawerStage = 'submitting';
    this.applyProgressStep = 0;
    this.applyLoadingJobTitle = job.title;
    this.runApplyProgress();
  }

  viewApplicationRecords(): void {
    this.closeJobApply();
    this.openPersonalPanel('work');
    this.pushActivity('已前往「投递管理」查看进度');
  }

  continueBrowsingJobs(): void {
    this.closeJobApply();
    window.setTimeout(() => document.querySelector('.job-board')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    this.pushActivity('继续浏览岗位推荐');
  }

  continueApplyWithIncompleteResume(): void {
    this.applyDrawerStage = 'confirm';
    this.pushActivity('已继续投递，请确认当前简历与补充材料');
  }

  goImproveResume(): void {
    this.pushActivity('已打开简历完善入口，建议先补齐项目经历和技能证明');
    this.closeJobApply();
    this.closeReferralSheets();
    void this.router.navigateByUrl('/student/resume');
    this.openPersonalPanel('resume');
  }

  private runApplyProgress(): void {
    [0, 1, 2].forEach((step, index) => {
      window.setTimeout(() => {
        this.applyProgressStep = step;
        this.cdr.detectChanges();
        if (index === 2) {
          window.setTimeout(() => this.submitJobApplication(), 300);
        }
      }, index * 330);
    });
  }

  private submitJobApplication(): void {
    if (!this.applyingJob) {
      return;
    }
    const job = this.applyingJob;
    const coverLetter = this.coverLetter.trim() || this.defaultCoverLetter(job);
    this.applySubmitting = true;
    if (job.id && this.auth.isLoggedIn()) {
      this.jobsService.apply(job.id, coverLetter).subscribe({
        next: () => this.finishJobApplication(job, coverLetter),
        error: (err) => {
          const message = err?.error?.message || '';
          if (!message.includes('已经投递') && !message.includes('已投递')) {
            this.pushActivity('接口暂时不可用，已为演示保留本地投递结果');
          }
          this.finishJobApplication(job, coverLetter);
        },
      });
      return;
    }
    window.setTimeout(() => this.finishJobApplication(job, coverLetter), 120);
  }

  private defaultCoverLetter(job: RecommendedOpportunity): string {
    return [
      `您好，我希望投递${job.company}的${job.title}岗位。`,
      `我关注到该岗位需要${job.tags.slice(0, 3).join('、')}等能力，与我的专业学习、项目实践和求职方向比较匹配。`,
      '期待有机会进一步沟通，我也会持续补充简历材料并根据岗位要求完善作品说明。',
    ].join('\n');
  }

  private finishJobApplication(job: RecommendedOpportunity, coverLetter: string): void {
    const wasApplied = Boolean(job.applied);
    job.applied = true;
    job.applicationStatus = '企业待查看';
    job.coverLetter = coverLetter;
    this.coverLetter = coverLetter;
    this.applySubmitting = false;
    this.applyDrawerStage = 'success';
    this.applyProgressStep = this.applyProgressItems.length - 1;
    this.applyLoadingJobTitle = '';
    if (!wasApplied) {
      this.pendingApplyCount = Math.max(0, this.pendingApplyCount - 1);
    }
    this.savedJobs.add(job.title);
    this.pushActivity(`已成功投递「${job.title}」`);
    this.cdr.detectChanges();
  }

  private hasCompleteResume(): boolean {
    return this.resumeSummary.completeness >= 80;
  }

  defaultResponsibilities(job: RecommendedOpportunity): string[] {
    return [
      `参与${job.company} ${job.title}相关需求分析、方案设计和研发交付。`,
      '与产品、设计、测试或算法团队协作，推动功能上线并持续优化。',
      '沉淀项目经验和技术文档，参与复盘与质量改进。',
    ];
  }

  defaultBenefits(job: RecommendedOpportunity): string[] {
    return [
      `${job.salary} 薪资区间，岗位匹配度 ${job.fit}%。`,
      `${job.location}核心团队，适合东北大学相关专业同学冲刺。`,
      '投递后会自动加入成长中心跟踪，便于后续复盘。',
    ];
  }

  isSavedJob(title: string): boolean {
    return this.savedJobs.has(title);
  }

  toggleSavedJob(title: string): void {
    if (this.savedJobs.has(title)) {
      this.savedJobs.delete(title);
      this.pushActivity(`已取消收藏「${title}」`);
      return;
    }
    this.savedJobs.add(title);
    this.pushActivity(`已收藏「${title}」，同步到成长中心`);
  }

  selectWeekFilter(): void {
    this.pushActivity('成长任务已切换为本周视图');
  }

  cycleJobSort(): void {
    const options = ['默认排序', '匹配度优先', '最新发布', '薪资优先'];
    this.jobSort = this.nextOption(options, this.jobSort);
    this.pushActivity(`岗位列表已按「${this.jobSort}」排序`);
  }

  setResourceScope(scope: string): void {
    this.resourceScope = scope === '全部' ? '已选全部' : '全部';
    this.pushActivity('资源搜索范围已切换为全部资源');
  }

  cycleResourceFormat(): void {
    const options = ['全部格式', 'PDF', 'PPT', 'XLS', 'NEW'];
    this.resourceFormat = this.nextOption(options, this.resourceFormat);
    this.pushActivity(`资源格式已筛选为「${this.resourceFormat}」`);
  }

  cycleResourceIndustry(): void {
    const options = ['全部行业', '互联网', '算法', '产品', '面试', '简历'];
    this.resourceIndustry = this.nextOption(options, this.resourceIndustry);
    this.pushActivity(`资源行业已筛选为「${this.resourceIndustry}」`);
  }

  cycleResourceOrder(): void {
    const options = ['最新发布', '下载最多', '收藏最多', '匹配优先'];
    this.resourceOrder = this.nextOption(options, this.resourceOrder);
    this.pushActivity(`资源列表已切换为「${this.resourceOrder}」`);
  }

  toggleSavedResources(): void {
    this.onlySavedResources = !this.onlySavedResources;
    if (this.savedResources.size === 0 && this.onlySavedResources) {
      this.resourceCards.slice(0, 2).forEach((resource) => this.savedResources.add(resource.title));
    }
    this.pushActivity(this.onlySavedResources ? '已开启仅看收藏资源' : '已关闭仅看收藏资源');
  }

  setReferralSort(sort: string): void {
    this.referralSort = sort;
    this.pushActivity(`校友推荐已按「${sort}」排序`);
  }

  cycleReferralPeriod(): void {
    const options = ['本周', '本月', '本学期'];
    this.referralPeriod = this.nextOption(options, this.referralPeriod);
    this.pushActivity(`内推数据已切换为「${this.referralPeriod}」`);
  }

  searchAlumni(): void {
    this.referralActionLoading = 'search';
    window.setTimeout(() => {
      this.referralActionLoading = '';
      this.pushActivity(this.referralSearchKeyword.trim() ? `已搜索：${this.referralSearchKeyword.trim()}` : '已展示全部校友');
      this.cdr.detectChanges();
    }, 260);
  }

  filterAlumni(): void {
    this.pushActivity(`已找到 ${this.filteredAlumni().length} 位校友`);
  }

  filteredAlumni(): AlumniCard[] {
    const keyword = this.referralSearchKeyword.trim().toLowerCase();
    const filtered = this.alumniCards.filter((alumni) => {
      const industryMatch = this.referralFiltersState.industry === '全部行业' || alumni.direction === this.referralFiltersState.industry;
      const companyMatch = this.referralFiltersState.company === '全部公司' || alumni.company === this.referralFiltersState.company;
      const cityMatch = this.referralFiltersState.city === '全部城市' || (alumni.city || alumni.location) === this.referralFiltersState.city;
      const yearMatch = this.referralFiltersState.year === '全部年份' || alumni.year === this.referralFiltersState.year;
      const availabilityMatch =
        this.referralFiltersState.availability === '全部状态' ||
        (this.referralFiltersState.availability === '可内推' && alumni.openJobs > 0 && !alumni.referralApplied) ||
        (this.referralFiltersState.availability === '可沟通' && !alumni.communicationScheduled) ||
        (this.referralFiltersState.availability === '已申请' && alumni.referralApplied);
      const text = `${alumni.name} ${alumni.company} ${alumni.role} ${alumni.location} ${alumni.tags.join(' ')} ${alumni.jobs?.map((job) => job.title).join(' ')}`.toLowerCase();
      return industryMatch && companyMatch && cityMatch && yearMatch && availabilityMatch && (!keyword || text.includes(keyword));
    });
    return this.referralSort === '活跃优先'
      ? [...filtered].sort((a, b) => Number(Boolean(b.active)) - Number(Boolean(a.active)))
      : filtered;
  }

  referralAppliedTags(): string[] {
    return [
      this.referralSearchKeyword.trim() ? `关键词：${this.referralSearchKeyword.trim()}` : '',
      this.referralFiltersState.industry !== '全部行业' ? this.referralFiltersState.industry : '',
      this.referralFiltersState.company !== '全部公司' ? this.referralFiltersState.company : '',
      this.referralFiltersState.city !== '全部城市' ? this.referralFiltersState.city : '',
      this.referralFiltersState.year !== '全部年份' ? `${this.referralFiltersState.year} 届` : '',
      this.referralFiltersState.availability !== '全部状态' ? this.referralFiltersState.availability : '',
    ].filter(Boolean);
  }

  removeReferralFilterTag(tag: string): void {
    if (tag.startsWith('关键词：')) {
      this.referralSearchKeyword = '';
    } else if (tag === this.referralFiltersState.industry) {
      this.referralFiltersState.industry = '全部行业';
    } else if (tag === this.referralFiltersState.company) {
      this.referralFiltersState.company = '全部公司';
    } else if (tag === this.referralFiltersState.city) {
      this.referralFiltersState.city = '全部城市';
    } else if (tag === `${this.referralFiltersState.year} 届`) {
      this.referralFiltersState.year = '全部年份';
    } else if (tag === this.referralFiltersState.availability) {
      this.referralFiltersState.availability = '全部状态';
    }
    this.pushActivity('已移除筛选条件');
  }

  resetReferralFilters(): void {
    this.referralSearchKeyword = '';
    this.referralFiltersState = this.emptyReferralFilters();
    this.pushActivity('校友筛选已重置');
  }

  showAllAlumni(): void {
    this.resetReferralFilters();
    this.pushActivity('已展开完整活跃校友列表');
  }

  visibleAlumniTags(alumni: AlumniCard): string[] {
    return alumni.tags.slice(0, 3);
  }

  openAlumniProfile(alumni: AlumniCard): void {
    this.selectedReferralAlumni = alumni;
    this.showAlumniProfileSheet = true;
    this.showReferralApplyDialog = false;
    this.showCommunicationSheet = false;
  }

  openActiveAlumni(name: string): void {
    const alumni = this.alumniCards.find((item) => item.name === name) || this.alumniCards.find((item) => item.company === this.activeAlumni.find((active) => active.name === name)?.company) || this.alumniCards[0];
    this.openAlumniProfile(alumni);
  }

  openReferralApply(alumni: AlumniCard, jobTitle = ''): void {
    if (alumni.referralApplied) {
      this.pushActivity('你已申请该校友内推，可在“我的内推进度”查看');
      return;
    }
    this.selectedReferralAlumni = alumni;
    this.selectedReferralJobTitle = jobTitle;
    this.referralApplyDraft = { ...this.emptyReferralApplyDraft(), jobTitle: jobTitle || alumni.jobs?.[0]?.title || '' };
    this.referralLowResumeWarning = false;
    this.showReferralApplyDialog = true;
    this.showAlumniProfileSheet = false;
  }

  applyReferral(): void {
    if (!this.selectedReferralAlumni) {
      return;
    }
    if (!this.referralApplyDraft.jobTitle) {
      this.pushActivity('请先选择内推岗位');
      return;
    }
    if (this.profileCompleteness < 70 && !this.referralLowResumeWarning) {
      this.referralLowResumeWarning = true;
      return;
    }
    this.referralActionLoading = 'apply-submit';
    window.setTimeout(() => {
      const alumniName = this.selectedReferralAlumni?.name || '';
      const jobTitle = this.referralApplyDraft.jobTitle;
      this.alumniCards = this.alumniCards.map((alumni) =>
        alumni.name === alumniName ? { ...alumni, referralApplied: true, status: '已申请内推' } : alumni,
      );
      this.referralProgressRecords = [
        {
          id: Date.now(),
          job: jobTitle,
          alumni: alumniName,
          company: this.selectedReferralAlumni?.company || '',
          status: '待校友确认',
          updatedAt: '刚刚',
          note: '内推申请已发送，等待校友确认是否推荐。',
        },
        ...this.referralProgressRecords,
      ];
      this.referralActionLoading = '';
      this.showReferralApplyDialog = false;
      this.referralLowResumeWarning = false;
      this.pushActivity('内推申请已发送，校友确认后你会收到通知');
      this.cdr.detectChanges();
    }, 650);
  }

  openCommunicationSchedule(alumni: AlumniCard): void {
    if (alumni.communicationScheduled) {
      this.pushActivity('你已预约该校友沟通，请等待确认');
      return;
    }
    this.selectedReferralAlumni = alumni;
    this.communicationDraft = this.emptyCommunicationDraft();
    this.showCommunicationSheet = true;
    this.showAlumniProfileSheet = false;
  }

  scheduleCommunication(): void {
    if (!this.selectedReferralAlumni) {
      return;
    }
    if (!this.communicationDraft.topic || !this.communicationDraft.method || !this.communicationDraft.date || !this.communicationDraft.time) {
      this.pushActivity('请完善沟通主题、日期、时间和方式');
      return;
    }
    this.referralActionLoading = 'schedule-submit';
    window.setTimeout(() => {
      const alumniName = this.selectedReferralAlumni?.name || '';
      this.alumniCards = this.alumniCards.map((alumni) =>
        alumni.name === alumniName
          ? {
              ...alumni,
              communicationScheduled: true,
              status: '已预约沟通',
              communication: {
                status: '预约待确认',
                time: `${this.communicationDraft.date} ${this.communicationDraft.time}`,
                note: this.communicationDraft.questions || '已发送沟通预约。',
              },
            }
          : alumni,
      );
      this.referralActionLoading = '';
      this.showCommunicationSheet = false;
      this.pushActivity('沟通预约已发送，请等待校友确认');
      this.cdr.detectChanges();
    }, 650);
  }

  toggleFavoriteAlumni(alumni: AlumniCard): void {
    alumni.favorite = !alumni.favorite;
    this.pushActivity(alumni.favorite ? `已收藏 ${alumni.name}` : `已取消收藏 ${alumni.name}`);
  }

  calculateProfileCompleteness(): number {
    return this.profileCompleteness;
  }

  getMatchedReferralJobs(alumni: AlumniCard): AlumniReferralJob[] {
    return alumni.jobs || [];
  }

  getReferralStatus(alumni: AlumniCard): string {
    return alumni.referralApplied ? '已申请内推' : alumni.communicationScheduled ? '已预约沟通' : alumni.status || '可沟通';
  }

  updateReferralProgress(record: ReferralProgressRecord, status: string): void {
    record.status = status;
    record.updatedAt = '刚刚';
    this.pushActivity(`内推进度已更新为：${status}`);
  }

  handleCommunicationTip(title: string): void {
    if (title.includes('完善')) {
      this.goImproveResume();
    } else if (title.includes('了解')) {
      this.openAlumniProfile(this.selectedReferralAlumni || this.filteredAlumni()[0] || this.alumniCards[0]);
    } else {
      this.openCommunicationSchedule(this.selectedReferralAlumni || this.filteredAlumni()[0] || this.alumniCards[0]);
    }
  }

  openCommunicationGuide(): void {
    this.showCommunicationGuideSheet = true;
  }

  communicationGuideItems(): Array<{ title: string; detail: string }> {
    return [
      { title: '沟通前准备', detail: '提前查看校友公司、岗位和经历，准备 2-3 个具体问题。' },
      { title: '如何介绍自己', detail: '用 30 秒说明专业背景、目标岗位、项目亮点和当前困惑。' },
      { title: '如何说明岗位意向', detail: '结合岗位 JD 说明你为什么匹配，不要只说“想了解一下”。' },
      { title: '如何礼貌表达内推请求', detail: '先请求建议，再说明希望获得内推帮助，并尊重校友判断。' },
      { title: '沟通后如何感谢和跟进', detail: '24 小时内表达感谢，补充材料时说明更新点和下一步期待。' },
    ];
  }

  openReferralProgress(record: ReferralProgressRecord): void {
    this.selectedReferralProgress = record;
    this.showReferralProgressSheet = true;
  }

  referralProgressSteps(): string[] {
    return ['已申请', '校友已查看', '已推荐', '企业已接收', '进入面试'];
  }

  isReferralStepDone(status: string, step: string): boolean {
    const order = this.referralProgressSteps();
    const current = order.findIndex((item) => status.includes(item) || item.includes(status));
    return current >= order.indexOf(step) || (status === '待校友确认' && step === '已申请');
  }

  openReferralEvent(event: ReferralEvent): void {
    this.selectedReferralEvent = event;
    this.showReferralEventDialog = true;
  }

  signReferralEvent(event: ReferralEvent): void {
    event.signed = true;
    event.status = '已报名';
    this.pushActivity('报名成功，请留意活动提醒');
  }

  closeReferralSheets(): void {
    this.showAlumniProfileSheet = false;
    this.showReferralApplyDialog = false;
    this.showCommunicationSheet = false;
    this.showCommunicationGuideSheet = false;
    this.showReferralProgressSheet = false;
    this.showReferralEventDialog = false;
    this.referralLowResumeWarning = false;
  }

  private emptyReferralFilters(): ReferralFilterState {
    return {
      industry: '全部行业',
      company: '全部公司',
      city: '全部城市',
      year: '全部年份',
      availability: '全部状态',
    };
  }

  private emptyReferralApplyDraft(): ReferralApplyDraft {
    return { jobTitle: '', resume: '默认简历', note: '', allowContact: true };
  }

  private emptyCommunicationDraft(): CommunicationDraft {
    return { topic: '', method: '', date: '', time: '', questions: '', remind: true };
  }

  cycleRadarPeriod(): void {
    const options = ['本月', '近三月', '本学期', '全年'];
    this.radarPeriod = this.nextOption(options, this.radarPeriod);
    this.pushActivity(`能力雷达图已切换为「${this.radarPeriod}」`);
  }

  editGoal(): void {
    this.pushActivity('已打开下一阶段目标编辑状态，可调整 Offer、面试和技能目标');
  }

  rotateLearningActions(): void {
    this.learningOffset = (this.learningOffset + 1) % this.learningActions.length;
    this.pushActivity('已换一批推荐学习动作');
  }

  visibleLearningActions(): typeof this.learningActions {
    return [...this.learningActions.slice(this.learningOffset), ...this.learningActions.slice(0, this.learningOffset)];
  }

  showProfileSummary(): void {
    this.pushActivity(`${this.displayName()} 的求职画像完成度 72%，建议继续补齐项目经历`);
  }

  handleModuleAction(module: StudentModule, item: ModuleListItem): void {
    if (item.action.includes('下载')) {
      this.downloadGeneratedFile(`${item.title}资料包`, this.buildDownloadText(module, item));
      return;
    }
    if (item.action.includes('预约') || item.action.includes('发起咨询')) {
      this.pushActivity(`已发起「${item.title}」预约，等待确认`);
      return;
    }
    if (item.action.includes('投递')) {
      this.pushActivity(`已提交「${item.title}」投递，并加入成长中心追踪`);
      return;
    }
    if (item.action.includes('申请直推')) {
      void this.router.navigateByUrl('/student/assistant');
      this.sendPromptToAssistant(`请帮我生成一段给校友的内推申请说明，目标是「${item.title}」。请突出我的计算机背景、项目经历、求职诚意，并给出可直接发送的中文话术。`);
      return;
    }
    if (item.action.includes('联系')) {
      void this.router.navigateByUrl('/student/assistant');
      this.sendPromptToAssistant(`请帮我写一段联系「${item.title}」校友的沟通开场白，语气真诚、简洁，并附上 3 个适合向校友请教的问题。`);
      return;
    }
    if (item.action.includes('清单')) {
      this.savedJobs.add(item.title);
      this.pushActivity(`已将「${item.title}」加入岗位清单`);
      return;
    }
    if (item.action.includes('开始') || item.action.includes('优化') || item.action.includes('模拟') || item.action.includes('对比')) {
      void this.router.navigateByUrl('/student/assistant');
      this.sendPromptToAssistant(`请围绕「${item.title}」为我生成一份可执行方案，结合当前模块「${module.title}」和条目说明：${item.detail}`);
      return;
    }
    this.pushActivity(`已打开「${item.title}」详情`);
  }

  handleAccentAction(module: StudentModule): void {
    if (module.view === 'growth') {
      this.downloadGeneratedFile('NeuOffer成长报告', this.buildGrowthReport());
      return;
    }
    if (module.view === 'resources') {
      this.pushActivity('已提交一对一专家咨询预约意向');
      return;
    }
    if (module.view === 'assistant') {
      this.sendPromptToAssistant('请根据我的当前求职画像，生成今日求职计划，包含岗位投递、简历优化、面试准备三个部分。');
      return;
    }
    if (module.view === 'jobs') {
      this.pushActivity('小优已生成投递计划，并同步到成长中心');
      void this.router.navigateByUrl(module.accentLink);
      return;
    }
    if (module.view === 'referrals') {
      void this.router.navigateByUrl('/student/assistant');
      this.sendPromptToAssistant('请帮我生成一段校友直推亮点说明，要求可直接发给校友，突出东北大学计算机背景、后端开发、数据分析和项目落地经验。');
      return;
    }
    if (module.view === 'community') {
      this.openAskQuestionSheet();
      return;
    }
    void this.router.navigateByUrl(module.accentLink);
  }

  downloadResource(resource: ResourceItem): void {
    this.savedResources.add(resource.title);
    const text = [
      'NeuOffer 资源库',
      `资源名称：${resource.title}`,
      `资源类型：${resource.type}`,
      '适用对象：东北大学学生',
      '说明：这是演示环境生成的资源下载文件，可替换为后端真实文件流。',
      `生成时间：${new Date().toLocaleString()}`,
    ].join('\n');
    this.downloadGeneratedFile(resource.title, text);
  }

  displayName(): string {
    const user = this.auth.user();
    return user?.real_name || user?.username || '张三';
  }

  avatarInitial(): string {
    return this.displayName().slice(0, 1).toUpperCase();
  }

  searchJobs(): void {
    const keyword = this.keyword.trim();
    this.pushActivity(keyword ? `正在搜索「${keyword}」相关岗位` : '已打开岗位推荐搜索');
    void this.router.navigate(['/student/jobs'], {
      queryParams: keyword ? { keyword } : undefined,
    });
    this.loadStudentJobs(keyword);
  }

  clearAssistantChat(): void {
    this.assistantMessages = [
      {
        id: Date.now(),
        role: 'assistant',
        content: '新对话已开启。请直接告诉我你的目标岗位、简历问题、面试准备或校友内推需求，我会调用大模型给出具体建议。',
      },
    ];
    this.assistantInput = '';
    this.pushActivity('小优已开启新对话');
  }

  sendAssistantMessage(): void {
    this.sendPromptToAssistant(this.assistantInput);
  }

  sendPromptToAssistant(prompt: string): void {
    const question = prompt.trim();
    if (!question) {
      this.pushActivity('请输入想咨询的问题');
      return;
    }
    this.assistantInput = '';
    this.assistantMessages = [...this.assistantMessages, { id: Date.now(), role: 'user', content: question }];
    this.assistantLoading = true;
    this.scrollAssistantChatToBottom();
    this.pushActivity('小优正在调用大模型生成回答');
    this.aiService.chat({
      scene: this.activeView() === 'referrals' ? 'alumni_referral' : 'student_assistant',
      prompt: question,
      context: this.assistantContext(),
    }).subscribe({
      next: (response) => {
        this.assistantMessages = [
          ...this.assistantMessages,
          { id: Date.now() + 1, role: 'assistant', content: response.data.answer },
        ];
        this.assistantLoading = false;
        this.cdr.detectChanges();
        this.scrollAssistantChatToBottom();
      },
      error: (err) => {
        const detail = err?.error?.message || '请先在管理员端配置可用的大模型 API Key';
        this.assistantMessages = [
          ...this.assistantMessages,
          { id: Date.now() + 1, role: 'assistant', content: `大模型暂时没有返回：${detail}` },
        ];
        this.assistantLoading = false;
        this.cdr.detectChanges();
        this.scrollAssistantChatToBottom();
      },
    });
  }

  private scrollAssistantChatToBottom(): void {
    window.setTimeout(() => {
      const chatBody = document.querySelector<HTMLElement>('.assistant-layout .chat-body');
      if (chatBody) {
        chatBody.scrollTop = chatBody.scrollHeight;
      }
    }, 0);
  }

  askAssistantTool(title: string): void {
    const prompts: Record<string, string> = {
      简历优化: '请作为求职简历顾问，帮我列出当前简历最需要优化的 5 个点，并给出改写示例。',
      模拟面试: '请围绕我的目标岗位设计一轮模拟面试，包含 6 个问题、答题要点和追问。',
      'Offer 对比': '请给我一个 Offer 对比框架，维度包含薪资、成长、团队、城市、风险，并说明如何打分。',
      岗位分析: '请分析我适合投递的热门岗位方向，并说明每个方向需要补足的技能。',
    };
    this.sendPromptToAssistant(prompts[title] || `请帮我处理「${title}」相关求职问题。`);
  }

  askAlumniAssistant(alumni: AlumniCard, mode: 'referral' | 'chat'): void {
    void this.router.navigateByUrl('/student/assistant');
    const prompt = mode === 'referral'
      ? `请帮我生成给${alumni.name}校友的内推申请话术。校友信息：${alumni.company} ${alumni.role}，可内推 ${alumni.openJobs} 个岗位。要求突出我的专业背景、项目优势和求职诚意。`
      : `请帮我生成预约${alumni.name}校友沟通的开场白，并列出 3 个适合请教的问题。校友背景：${alumni.company} ${alumni.role}。`;
    this.sendPromptToAssistant(prompt);
  }

  pushActivity(message: string): void {
    this.toastMessage = message;
    this.activityLog.unshift(message);
    this.activityLog.splice(5);
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastMessage = '';
    }, 2600);
  }

  private toastTimer = 0;

  private assistantContext(): string {
    const user = this.auth.user();
    const topJobs = this.opportunities
      .slice(0, 3)
      .map((job) => `${job.company}-${job.title}-${job.location}-${job.salary}`)
      .join('；');
    return [
      `学生：${this.displayName()}`,
      '专业：信息管理与信息系统',
      '年级：大二',
      `当前页面：${this.activeView()}`,
      `推荐岗位：${topJobs || '暂无'}`,
      '简历概况：东北大学信息管理与信息系统背景，具备数据分析、产品理解、系统设计和项目落地经验。',
      '回答要求：基于大模型推理给出具体、可执行、适合学生端的中文建议，不要说自己无法访问页面。',
    ].join('\n');
  }

  private loadStudentJobs(keyword = ''): void {
    this.jobsService.list({ keyword, page: 1, per_page: 12 }).subscribe({
      next: (response) => {
        this.jobTotal = response.data.pagination.total;
        const jobs = response.data.jobs.map((job, index) => this.mapApiJob(job, index));
        if (jobs.length > 0) {
          this.opportunities = jobs;
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.pushActivity('岗位接口暂时不可用，已保留本地推荐岗位');
      },
    });
  }

  private mapApiJob(job: Job, index: number): RecommendedOpportunity {
    const tags = this.extractJobTags(job);
    return {
      title: job.title,
      company: job.company_name,
      location: job.location || '地点待定',
      salary: job.salary_range || '薪资面议',
      tags,
      logo: this.companyInitial(job.company_name),
      logoPath: this.logoPathFor(job.company_name),
      coverPath: this.coverPathFor(job.title, job.company_name, tags, index),
      fit: this.fitScoreFor(job, index),
      publish: this.publishText(job.created_at),
      companyType: `${this.labelJobType(job.job_type)} · 数据库岗位`,
    };
  }

  private extractJobTags(job: Job): string[] {
    const text = `${job.title} ${job.description || ''} ${job.requirements || ''}`.toLowerCase();
    const candidates = [
      ['大模型', ['大模型', 'llm', 'rag', 'agent']],
      ['AI', ['ai', 'aigc', '人工智能', '智能体']],
      ['Python', ['python', 'pytorch']],
      ['Java', ['java', 'spring']],
      ['C++', ['c++', 'c/c++']],
      ['TypeScript', ['typescript', '前端', 'angular', 'react', 'vue']],
      ['数据分析', ['数据分析', 'sql', 'bi', '指标']],
      ['算法', ['算法', '机器学习', '深度学习', '推荐', '搜索']],
      ['云计算', ['云', 'kubernetes', 'k8s', '容器', 'sre']],
      ['网络安全', ['安全', '漏洞', '攻防']],
      ['产品', ['产品经理', '用户研究', '需求']],
      ['运营', ['运营', '增长', '内容']],
      ['智能汽车', ['汽车', '自动驾驶', '车联网']],
      ['校招', ['fulltime']],
      ['实习', ['internship']],
    ];
    const tags = candidates
      .filter(([, keys]) => (keys as string[]).some((key) => text.includes(key) || job.job_type === key))
      .map(([label]) => label as string);
    return Array.from(new Set(tags)).slice(0, 5);
  }

  private logoPathFor(company: string): string | undefined {
    if (company.includes('华为')) return '/company-logos/huawei.svg';
    if (company.includes('腾讯')) return '/company-logos/qq.svg';
    if (company.includes('美团')) return '/company-logos/meituan.svg';
    if (company.includes('字节')) return '/company-logos/bytedance.svg';
    return undefined;
  }

  private coverPathFor(title: string, company: string, tags: string[], index: number): string {
    const text = `${title} ${company} ${tags.join(' ')}`;
    if (/电池|新能源|智能汽车|车联网|自动驾驶/.test(text)) {
      return '/student-assets/job-covers/battery-engineer.png';
    }
    if (/芯片|半导体|验证|嵌入式|硬件/.test(text)) {
      return '/student-assets/job-covers/chip-engineer.png';
    }
    if (/AI|大模型|Agent|算法|机器学习|深度学习|推荐|搜索/.test(text)) {
      return '/student-assets/job-covers/ai-engineer.png';
    }
    if (/云|SRE|稳定性|容器|Kubernetes|后端|Java|Spring|服务端|分布式/.test(text)) {
      return '/student-assets/job-covers/backend-cloud.png';
    }
    if (/数据|BI|分析|财务|指标|SQL|经营/.test(text)) {
      return '/student-assets/job-covers/data-analytics.png';
    }
    if (/产品|用户研究|需求|体验|交互/.test(text)) {
      return '/student-assets/job-covers/product-interview.png';
    }
    if (/运营|内容|供应链|物流|计划|国际化/.test(text)) {
      return '/student-assets/job-covers/supply-chain-analytics.png';
    }
    const covers = [
      '/student-assets/job-covers/ai-engineer.png',
      '/student-assets/job-covers/backend-cloud.png',
      '/student-assets/job-covers/data-analytics.png',
      '/student-assets/job-covers/product-interview.png',
      '/student-assets/job-covers/sre-cloud.png',
      '/student-assets/job-covers/supply-chain-analytics.png',
    ];
    return covers[index % covers.length];
  }

  private fitScoreFor(job: Job, index: number): number {
    const hotWords = ['大模型', 'AI', '算法', '数据', '云', '安全', '智能', '产品'];
    const text = `${job.title}${job.description || ''}`;
    const boost = hotWords.some((word) => text.includes(word)) ? 6 : 0;
    return Math.min(96, 82 + boost + (index % 5) * 2);
  }

  private publishText(createdAt?: string | null): string {
    if (!createdAt) return '最新发布';
    const created = new Date(createdAt.replace(' ', 'T'));
    const diffMs = Date.now() - created.getTime();
    if (!Number.isFinite(diffMs) || diffMs < 0) return '最新发布';
    const hours = Math.floor(diffMs / 36e5);
    if (hours < 1) return '刚刚发布';
    if (hours < 24) return `${hours} 小时前发布`;
    return `${Math.min(30, Math.floor(hours / 24))} 天前发布`;
  }

  private labelJobType(type: string): string {
    return { fulltime: '校招全职', internship: '实习', parttime: '兼职' }[type] || '岗位';
  }

  private companyInitial(name: string): string {
    return (name || '企').slice(0, 1).toUpperCase();
  }

  private scrollToResourceTab(tab: string): void {
    const targetId = tab === '课程中心' || tab === '模板工具' ? 'student-course-pack' : 'student-resource-list';
    window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }

  private downloadGeneratedFile(title: string, content: string): void {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${this.fileSafeName(title)}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
    this.pushActivity(`已下载「${title}」`);
  }

  private buildDownloadText(module: StudentModule, item: ModuleListItem): string {
    return [
      `NeuOffer ${module.title}`,
      `条目：${item.title}`,
      `摘要：${item.subtitle}`,
      `详情：${item.detail}`,
      `标签：${item.tags.join('、')}`,
      `状态：${item.score || item.action}`,
      `生成时间：${new Date().toLocaleString()}`,
    ].join('\n');
  }

  private buildGrowthReport(): string {
    return [
      'NeuOffer 成长报告',
      `学生：${this.displayName()}`,
      '求职准备度：85%',
      '投递中：28',
      '待复盘：8',
      '学习时长：36h',
      '建议：优先完成画像复查、腾讯产品实习跟进和后端模拟面试。',
      `生成时间：${new Date().toLocaleString()}`,
    ].join('\n');
  }

  private fileSafeName(value: string): string {
    return value.replace(/[\\/:*?"<>|]/g, '-');
  }

  private nextOption<T>(options: T[], current: T): T {
    const index = options.indexOf(current);
    return options[(index + 1) % options.length];
  }
}
