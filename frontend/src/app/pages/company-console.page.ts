import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';

import { ApplicationsWorkbenchComponent } from '../components/applications-workbench.component';
import { CadreWorkbenchComponent } from '../components/cadre-workbench.component';
import { CompanyOverview } from '../models/company.model';
import { Application, Job } from '../models/job.model';
import { AiService } from '../services/ai.service';
import { AuthService } from '../services/auth.service';
import { CompanyService } from '../services/company.service';
import { JobsService } from '../services/jobs.service';
import { MembershipService, MembershipState } from '../services/membership.service';

type CandidateStatus = 'all' | 'submitted' | 'pending' | 'viewed' | 'interview' | 'accepted' | 'rejected';
type CompanyView =
  | 'home'
  | 'publish'
  | 'applications'
  | 'talent'
  | 'cadres'
  | 'hunt'
  | 'referral'
  | 'roadshow'
  | 'analytics'
  | 'settings';
type TopView = '' | 'home' | 'campus' | 'jobs' | 'talent' | 'data' | 'collab';

interface NavItem {
  view: CompanyView;
  label: string;
  icon: string;
}

interface TopItem {
  key: TopView;
  label: string;
  view: CompanyView;
}

interface MetricCard {
  label: string;
  value: string;
  trend: string;
  icon: string;
}

type UpgradePlanId = 'free' | 'pro';
type UpgradeStep = 'plans' | 'wechat' | 'success';

interface UpgradePlanOption {
  id: UpgradePlanId;
  name: string;
  price: string;
  amount: number;
  description: string;
  benefits: string[];
  recommended?: boolean;
}

interface TalentCard {
  name: string;
  gender: string;
  age: number;
  school: string;
  major: string;
  degree: string;
  grade: string;
  role: string;
  tags: string[];
  score: number;
  status?: string;
  internship: string;
  project: string;
}

type TalentFilterKey = 'school' | 'major' | 'grade' | 'degree' | 'targetRole' | 'skill' | 'studentLeader' | 'competition';
type TalentTab = '推荐人才' | '收藏人才' | '已加入人才池';
type TalentSortOption =
  | '综合排序'
  | '匹配度优先'
  | '最近活跃'
  | '学历优先'
  | '可约优先';

interface TalentFilters {
  school: string;
  major: string;
  grade: string;
  degree: string;
  targetRole: string;
  skill: string;
  studentLeader: string;
  competition: string;
}

interface TalentFilterConfig {
  key: TalentFilterKey;
  label: string;
  options: string[];
}

interface TalentFilterTag {
  key: TalentFilterKey | 'keyword';
  label: string;
  value: string;
}

interface TalentCandidate extends TalentCard {
  id: number;
  avatar: string;
  targetRole: string;
  skills: string[];
  studentLeader: string;
  competition: string;
  projects: string[];
  matchScore: number;
  isCollected: boolean;
  isInTalentPool: boolean;
  isAvailable: boolean;
  aiReason: string;
  educationBackground: string;
  jobIntentions: string[];
  projectExperiences: string[];
  internshipExperiences: string[];
  competitionExperiences: string[];
  studentLeaderExperiences: string[];
  recommendedReason: string;
  riskTips: string[];
  lastActiveDays: number;
  availableTime: string;
}

interface TalentInviteDraft {
  role: string;
  method: string;
  time: string;
  note: string;
  sendMessage: boolean;
  syncEmail: boolean;
}

interface TalentSearcherDraft {
  name: string;
  frequency: string;
  pushNewMatches: boolean;
  autoJoinPool: boolean;
  remark: string;
}

interface TalentStrategyItem {
  icon: string;
  title: string;
  text: string;
}

interface TalentAiScore {
  label: string;
  value: number;
}

interface ReferralItem {
  name: string;
  year: string;
  major: string;
  company: string;
  role: string;
  tags: string[];
}

type RoadshowStatus = '报名进行中' | '即将开始' | '已结束' | '已取消' | '场地待确认';
type RoadTab = '全部活动' | '即将开始' | '报名进行中' | '已结束' | '已取消';
type RoadshowDrawer = '' | 'create' | 'venue' | 'registration' | 'analytics' | 'detail' | 'checkin';

interface RoadshowItem {
  id: number;
  title: string;
  school: string;
  type: string;
  audience: string[];
  majors: string;
  date: string;
  weekday: string;
  time?: string;
  timeRange: string;
  duration: string;
  place: string;
  speaker: string;
  capacity: number;
  registered: number;
  signup?: string;
  attended: number;
  applications: number;
  resumePassed: number;
  offers: number;
  deadline: string;
  status: RoadshowStatus;
  description: string;
  relatedJobs: string[];
  noticeLog: string[];
  venueStatus?: string;
}

interface RoadshowFilters {
  type: string;
  status: string;
  startDate: string;
  endDate: string;
  keyword: string;
}

interface RoadshowDraft {
  title: string;
  school: string;
  type: string;
  audience: string[];
  majors: string;
  date: string;
  duration: string;
  place: string;
  speaker: string;
  capacity: number | null;
  deadline: string;
  description: string;
  resumeRequired: boolean;
  qrEnabled: boolean;
  syncJobs: boolean;
}

interface VenueBookingDraft {
  school: string;
  date: string;
  timeRange: string;
  type: string;
  expected: number | null;
  devices: string[];
  remark: string;
}

interface VenueOption {
  id: number;
  name: string;
  capacity: number;
  status: '可预约' | '已占用' | '待确认';
  equipment: string;
}

interface RegistrationStudent {
  id: number;
  name: string;
  school: string;
  major: string;
  grade: string;
  resume: number;
  target: string;
  time: string;
  status: string;
  selected: boolean;
}

interface ConversionMetric {
  icon: string;
  label: string;
  value: string;
  trend: string;
  bars: number[];
}

interface RoadTodo {
  title: string;
  detail: string;
  drawer: RoadshowDrawer;
  targetId?: number;
}

interface InviteRecord {
  name: string;
  avatar: string;
  gender: string;
  age: number;
  school: string;
  major: string;
  degree: string;
  position: string;
  team: string;
  time: string;
  status: string;
  reply: string;
  actions: string[];
}

interface DetailPanel {
  title: string;
  text: string;
}

type PublishFieldType = 'text' | 'textarea' | 'select' | 'number' | 'tags' | 'toggle' | 'date' | 'url' | 'upload';

type PublishFieldKey =
  | 'title'
  | 'category'
  | 'department'
  | 'city'
  | 'address'
  | 'workMode'
  | 'headcount'
  | 'employmentType'
  | 'graduationYear'
  | 'intro'
  | 'responsibilities'
  | 'dailyWork'
  | 'collaboration'
  | 'reportingTo'
  | 'workScene'
  | 'travelRequired'
  | 'businessDirection'
  | 'education'
  | 'majors'
  | 'skills'
  | 'experience'
  | 'certificates'
  | 'languages'
  | 'qualities'
  | 'bonusItems'
  | 'exclusionNote'
  | 'salaryMin'
  | 'salaryMax'
  | 'bonus'
  | 'benefits'
  | 'training'
  | 'mentor'
  | 'promotionPath'
  | 'conversion'
  | 'growthResources'
  | 'companyIntro'
  | 'businessAdvantage'
  | 'teamHighlights'
  | 'officeEnvironment'
  | 'culture'
  | 'alumniCase'
  | 'projectResults'
  | 'mediaAssets'
  | 'validUntil'
  | 'publicVisible'
  | 'allowMultipleApply'
  | 'aiScreening'
  | 'autoMatch'
  | 'syncRoadshow'
  | 'externalLink'
  | 'channelConfirm';

type PublishFieldValue = string | number | boolean | string[] | null;
type PublishDraft = Record<PublishFieldKey, PublishFieldValue>;
type StepStatus = 'todo' | 'active' | 'completed';
type DraftSaveStatus = 'saved' | 'saving' | 'dirty' | 'error';

interface PublishField {
  key: PublishFieldKey;
  label: string;
  type: PublishFieldType;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  minChars?: number;
  suffix?: string;
  rows?: number;
  colSpan?: 'full';
}

interface SectionConfig {
  id: string;
  no: number;
  title: string;
  desc: string;
  weight: number;
  fields: PublishField[];
  requiredFields: PublishFieldKey[];
}

interface PublishTip {
  title: string;
  text: string;
  boost: number;
  target: PublishFieldKey;
  sectionId?: string;
}

interface PublishMetric {
  label: string;
  value: number;
  tip: string;
}

interface AttractionScore {
  score: number;
  status: string;
  weightedCompletion: number;
  qualityBonus: number;
  penalty: number;
  projectedScore: number;
}

interface PublishValidationResult {
  valid: boolean;
  missing: Array<{ section: SectionConfig; field: PublishField }>;
  salaryInvalid: boolean;
  firstTarget?: PublishFieldKey;
}

type AnalyticsRange = '近7天' | '近30天' | '本季度' | '自定义';
type AnalyticsFilterKey = 'batch' | 'category' | 'city' | 'school' | 'source' | 'status';
type AnalyticsPriority = '高' | '中' | '低';
type AnalyticsRisk = '优秀' | '正常' | '关注' | '预警';

interface AnalyticsFilterConfig {
  key: AnalyticsFilterKey;
  label: string;
  options: string[];
}

interface AnalyticsFilters {
  batch: string;
  category: string;
  city: string;
  school: string;
  source: string;
  status: string;
}

interface AnalyticsKpi {
  key: string;
  label: string;
  value: string;
  delta: string;
  deltaType: 'up' | 'down';
  icon: string;
  accent: string;
  spark: number[];
  insight: string;
}

interface AnalyticsFunnelStage {
  stage: string;
  count: string;
  rate: string;
  lost: string;
  cumulative: string;
  width: number;
}

interface AnalyticsCity {
  name: string;
  value: number;
  jobs: number;
  applications: string;
  conversion: string;
}

interface AnalyticsSchool {
  rank: number;
  name: string;
  count: number;
  passRate: string;
  interviewRate: string;
  percent: number;
  tag?: string;
}

interface AnalyticsSource {
  name: string;
  percent: number;
  count: string;
  interviewRate: string;
  offerRate: string;
}

interface AnalyticsFunctionDemand {
  name: string;
  count: number;
  conversion: string;
  percent: number;
  hot?: boolean;
}

interface AnalyticsQualityMetric {
  label: string;
  value: string;
  note: string;
  warn?: boolean;
}

interface AnalyticsSkillTag {
  name: string;
  heat: number;
}

interface AnalyticsSuggestion {
  id: string;
  icon: string;
  title: string;
  reason: string;
  metric: string;
  priority: AnalyticsPriority;
  action: string;
  issue: string;
  jobs: string;
  candidates: string;
  steps: string[];
  expected: string;
}

interface AnalyticsRoadshowMetric {
  label: string;
  value: string;
  trend: string;
}

interface AnalyticsRoadshowSchool {
  name: string;
  applications: number;
  percent: number;
}

interface JobConversionRow {
  name: string;
  city: string;
  applications: number;
  resumeRate: string;
  interviewRate: string;
  offerRate: string;
  onboardRate: string;
  risk: AnalyticsRisk;
}

interface AnalyticsDrawer {
  eyebrow: string;
  title: string;
  summary: string;
  stats: Array<{ label: string; value: string }>;
  actions: string[];
}

@Component({
  selector: 'app-company-console-page',
  imports: [FormsModule, ApplicationsWorkbenchComponent, CadreWorkbenchComponent],
  template: `
    <section class="enterprise-shell" [class.sidebar-collapsed]="sidebarCollapsed">
      <aside class="enterprise-sidebar">
        <div class="brand-row">
          <span class="brand-mark">N</span>
          <div>
            <strong>NeuOffer</strong>
            <small>企业人才智能中台</small>
          </div>
          <button class="collapse-btn" type="button" aria-label="收起侧边栏" (click)="toggleSidebar()">
            {{ sidebarCollapsed ? '›' : '‹' }}
          </button>
        </div>

        <nav class="side-nav" aria-label="企业端功能导航">
          @for (item of sideNav; track item.view) {
            <button type="button" [class.active]="activeView === item.view" (click)="switchView(item.view)">
              <span class="nav-icon">{{ item.icon }}</span>
              <span>{{ item.label }}</span>
            </button>
          }
        </nav>

        <section class="upgrade-card" [class.pro]="isProMember()">
          <span class="upgrade-icon">{{ isProMember() ? 'Pro' : '◆' }}</span>
          <strong>{{ isProMember() ? '当前：专业版' : '升级企业会员' }}</strong>
          <p>{{ isProMember() ? 'AI筛选、简历下载、宣讲权益已开启' : '解锁更多招聘权益，提升转化效率' }}</p>
          @if (!isProMember()) {
            <ul class="upgrade-benefits">
              <li>更多简历下载</li>
              <li>AI 精准筛选</li>
              <li>专属宣讲权益</li>
            </ul>
            <small class="upgrade-price">低至 ¥299 / 月</small>
          }
          <button type="button" (click)="openUpgradePlan()">
            {{ isProMember() ? '续费会员' : '立即升级' }}
            <span>→</span>
          </button>
        </section>
      </aside>

      <main class="enterprise-main">
        <header class="enterprise-top">
          <nav class="top-tabs" aria-label="企业端顶部导航">
            @for (item of topNav; track item.key) {
              <button type="button" [class.active]="activeTop === item.key" (click)="switchTop(item)">
                {{ item.label }}
              </button>
            }
          </nav>

          <div class="top-tools">
            <label class="search-box">
              <span>⌕</span>
              <input [(ngModel)]="keyword" (keyup.enter)="runGlobalSearch()" placeholder="搜索职位、候选人、学校等" />
            </label>
            <button class="notify-btn" type="button" aria-label="通知" (click)="openNotifications()">
              <span>12</span>
            </button>
            <div class="company-user-menu-zone user-menu-zone" (mouseenter)="openCompanyUserMenu()" (mouseleave)="queueCloseCompanyUserMenu()">
              <button
                class="profile-btn"
                type="button"
                aria-haspopup="menu"
                [attr.aria-expanded]="isCompanyUserMenuOpen"
                aria-label="企业用户菜单"
                (click)="toggleCompanyUserMenu($event)"
              >
                <i></i>
                <span>
                  <strong>{{ companyShortName() }}</strong>
                  <small>{{ recruiterRole() }}</small>
                </span>
                <b>⌄</b>
              </button>

              <div class="user-menu-card company-user-menu-card" [class.open]="isCompanyUserMenuOpen" role="menu" aria-label="企业用户快捷菜单">
                <section class="user-menu-head company-user-menu-head">
                  <i class="company-menu-mark" aria-hidden="true"></i>
                  <div>
                    <strong>{{ companyShortName() }}</strong>
                    <small>{{ recruiterRole() }}</small>
                    <em>账号状态：企业端</em>
                  </div>
                </section>

                <nav class="user-menu-actions">
                  <button type="button" role="menuitem" (click)="openCompanySettings($event)">
                    <span class="menu-icon settings"></span>设置中心
                  </button>
                </nav>

                <div class="user-menu-divider"></div>

                <button class="user-menu-logout" type="button" role="menuitem" (click)="askCompanyLogout($event)">
                  <span class="menu-icon logout"></span>退出登录
                </button>
              </div>
            </div>
          </div>
        </header>

        @if (showCompanyLogoutConfirm) {
          <div class="logout-confirm-backdrop" (click)="cancelCompanyLogout()">
            <section class="logout-confirm" role="dialog" aria-modal="true" aria-labelledby="company-logout-title" (click)="$event.stopPropagation()">
              <div class="logout-confirm-icon">
                <span class="menu-icon logout"></span>
              </div>
              <h2 id="company-logout-title">确认退出登录？</h2>
              <p>退出后需要重新登录才能继续使用 NeuOffer。</p>
              <footer>
                <button type="button" (click)="cancelCompanyLogout()">取消</button>
                <button class="danger" type="button" (click)="confirmCompanyLogout()">确认退出</button>
              </footer>
            </section>
          </div>
        }

        @if (loadingOverview) {
          <div class="status-line">正在加载企业人才中台数据...</div>
        } @else {
          @if (message) {
            <div class="toast-line">{{ message }}</div>
          }
          @if (detailPanel) {
            <section class="interaction-detail" id="interaction-detail">
              <div>
                <strong>{{ detailPanel.title }}</strong>
                <p>{{ detailPanel.text }}</p>
              </div>
              <button type="button" (click)="closeDetailPanel()" aria-label="关闭">×</button>
            </section>
          }

          @switch (activeView) {
            @case ('home') {
              <section class="home-view">
                <div class="home-primary">
                  <section class="hero-panel meeting-hero">
                    <div class="hero-copy">
                      <h1>欢迎回来，<br />{{ companyShortName() }}招聘团队</h1>
                      <p>持续推进 NEU 校招计划，吸引优秀人才，成就业务增长。</p>
                      <div class="hero-actions">
                        <button type="button" class="primary-btn" (click)="switchViewAndFocus('publish', '.form-panel')">发布新职位 <span>→</span></button>
                        <button type="button" class="ghost-btn" (click)="switchViewAndFocus('roadshow', '.road-actions')">校招计划</button>
                      </div>
                    </div>
                  </section>

                  <section class="metric-row">
                    @for (card of homeMetrics(); track card.label) {
                      <article class="metric-card">
                        <i>{{ card.icon }}</i>
                        <span>{{ card.label }}</span>
                        <strong>{{ card.value }}</strong>
                        <small>{{ card.trend }}</small>
                      </article>
                    }
                  </section>

                  <section class="panel-card">
                    <div class="panel-head">
                      <h2>高匹配人才推荐</h2>
                      <button type="button" (click)="switchViewAndFocus('talent', '.talent-results')">查看更多 <span>›</span></button>
                    </div>
                    <div class="talent-mini-grid">
                      @for (talent of recommendedTalents.slice(0, 4); track talent.name) {
                        <article class="talent-mini-card">
                          <button
                            class="bookmark"
                            type="button"
                            [class.active]="isFavorite(talent.name)"
                            aria-label="收藏候选人"
                            (click)="toggleFavorite(talent.name)"
                          ></button>
                          <div class="avatar photo candidate-photo">{{ initial(talent.name) }}</div>
                          <strong>{{ talent.name }}</strong>
                          <p>{{ talent.school }} · {{ talent.grade }} · {{ talent.degree }}</p>
                          <b>{{ talent.role }}</b>
                          <div class="tag-list">
                            @for (tag of talent.tags.slice(0, 3); track tag) {
                              <span>{{ tag }}</span>
                            }
                          </div>
                          <div class="line-progress"><i [style.width.%]="talent.score"></i></div>
                          <small>匹配度 {{ talent.score }}%</small>
                          <button type="button" (click)="openTalentResume(talent)">查看简历</button>
                        </article>
                      }
                    </div>
                  </section>

                  <div class="home-bottom">
                    <section class="panel-card">
                      <div class="panel-head">
                        <h2>招聘待办 <em>10</em></h2>
                        <button type="button" (click)="switchViewAndFocus('applications', '.candidate-table')">查看全部待办 <span>›</span></button>
                      </div>
                      @for (todo of todos; track todo.title) {
                        <button class="todo-row" type="button" (click)="handleTodo(todo.title)">
                          <i>{{ todo.count }}</i>
                          <span>{{ todo.title }}</span>
                          <strong>{{ todo.time }}</strong>
                        </button>
                      }
                    </section>

                    <section class="panel-card">
                      <div class="panel-head">
                        <h2>近期校招动态</h2>
                        <button type="button" (click)="switchViewAndFocus('roadshow', '.road-table')">查看全部 <span>›</span></button>
                      </div>
                      @for (event of campusNews; track event.title) {
                        <article class="news-row">
                          <i>{{ event.icon }}</i>
                          <div>
                            <strong>{{ event.title }}</strong>
                            <p>{{ event.detail }}</p>
                          </div>
                          <small>{{ event.time }}</small>
                        </article>
                      }
                    </section>
                  </div>
                </div>

                <aside class="right-stack">
                  <section class="panel-card progress-card">
                    <div class="panel-head">
                      <h2>招聘进度总览</h2>
                      <small>较上周 +6</small>
                    </div>
                    <div class="donut large" [style.background]="donut(78)">
                      <strong>78</strong>
                      <span>综合进度<br />良好</span>
                    </div>
                    @for (item of progressItems; track item.label) {
                      <div class="progress-row">
                        <span>{{ item.label }}</span>
                        <i><b [style.width.%]="item.value"></b></i>
                        <strong>{{ item.value }}%</strong>
                      </div>
                    }
                    <button class="link-btn" type="button" (click)="switchViewAndFocus('analytics', '.analytics-grid')">查看详情 <span>→</span></button>
                  </section>

                  <section class="assistant-card">
                    <div class="assistant-copy">
                      <span>AI</span>
                      <h2>招聘助手</h2>
                      <p>智能助力招聘全流程，提升效率与质量。</p>
                    </div>
                    <div class="robot-art" aria-hidden="true"></div>
                    <ul>
                      <li><i>✓</i>智能职位描述生成</li>
                      <li><i>✓</i>简历智能筛选</li>
                      <li><i>✓</i>面试评估建议</li>
                    </ul>
                    <button type="button" (click)="openRecruitAssistant('home')">立即使用 <span>→</span></button>
                  </section>
                </aside>
              </section>
            }

            @case ('publish') {
              <section class="publish-view requirement-publish">
                <section class="banner-panel publish-banner">
                  <div class="publish-banner-copy">
                    <span>企业端岗位发布</span>
                    <h1>发布岗位</h1>
                    <p>精准触达优质人才，提升岗位曝光与投递转化。</p>
                    <div class="publish-banner-meta">
                      <em [class.saving]="draftSaveStatus === 'saving'" [class.error]="draftSaveStatus === 'error'">{{ draftSaveLabel() }}</em>
                      <em>当前进度 {{ completedSectionCount() }} / {{ sectionConfig.length }}</em>
                    </div>
                  </div>
                  <div class="publish-hero-art" aria-hidden="true"></div>
                </section>

                <section class="stepper-card publish-stepper" aria-label="岗位发布步骤">
                  @for (step of sectionConfig; track step.id) {
                    <button
                      type="button"
                      [class.completed]="getStepStatus(step) === 'completed'"
                      [class.active]="getStepStatus(step) === 'active'"
                      [class.todo]="getStepStatus(step) === 'todo'"
                      [class.has-error]="sectionMissingFields(step).length > 0"
                      [class.line-completed]="calculateSectionCompletion(step) >= 1"
                      [attr.title]="sectionMissingFields(step).length ? '当前步骤有未完成内容' : step.title"
                      (click)="scrollToSection(step.id)"
                    >
                      <strong>{{ getStepStatus(step) === 'completed' ? '✓' : step.no }}</strong>
                      <span>{{ step.title }}</span>
                      <small>{{ step.desc }}</small>
                    </button>
                  }
                </section>

                <section class="publish-layout requirement-layout">
                  <form class="form-panel requirement-form" (ngSubmit)="saveDraft()">
                    @for (section of sectionConfig; track section.id) {
                      <section
                        class="publish-section-card"
                        [id]="section.id"
                        [class.active]="activeSectionId === section.id"
                        [attr.data-publish-section]="section.id"
                      >
                        <header class="requirement-heading publish-section-heading">
                          <div>
                            <small>第 {{ section.no }} 步 / 共 {{ sectionConfig.length }} 步</small>
                            <h2>{{ section.title }}</h2>
                            <p>{{ section.desc }}，完成本节后会同步更新顶部步骤和右侧评分。</p>
                          </div>
                          <div class="section-progress-pill">
                            <span>{{ section.requiredFields.length ? '必填' : '可选' }}</span>
                            <strong>{{ sectionCompletionPercent(section) }}%</strong>
                          </div>
                        </header>

                        <div class="publish-field-grid">
                          @for (field of section.fields; track field.key) {
                            <label
                              class="field-block publish-field"
                              [class.required]="field.required"
                              [class.field-done]="isFieldFilled(field.key)"
                              [class.field-missing]="field.required && !isFieldFilled(field.key)"
                              [class.field-highlight]="highlightTarget === field.key"
                              [class.full]="field.colSpan === 'full'"
                              [attr.data-publish-target]="field.key"
                            >
                              <span>
                                {{ field.label }}
                                @if (!field.required) {
                                  <small>可选</small>
                                }
                              </span>

                              @switch (field.type) {
                                @case ('textarea') {
                                  <textarea
                                    [ngModel]="fieldText(field.key)"
                                    (ngModelChange)="updateField(field.key, $event)"
                                    [name]="field.key"
                                    [rows]="field.rows || 3"
                                    [attr.placeholder]="field.placeholder || ''"
                                  ></textarea>
                                  <small class="char-counter">
                                    {{ fieldText(field.key).length }}{{ field.minChars ? ' / 建议不少于 ' + field.minChars + ' 字' : ' 字' }}
                                  </small>
                                }
                                @case ('select') {
                                  <select [ngModel]="fieldText(field.key)" (ngModelChange)="updateField(field.key, $event)" [name]="field.key">
                                    <option value="">请选择</option>
                                    @for (option of field.options || []; track option) {
                                      <option [value]="option">{{ option }}</option>
                                    }
                                  </select>
                                }
                                @case ('number') {
                                  <div class="input-with-suffix">
                                    <input
                                      type="number"
                                      min="0"
                                      [ngModel]="fieldNumber(field.key)"
                                      (ngModelChange)="updateNumberField(field.key, $event)"
                                      [name]="field.key"
                                      [attr.placeholder]="field.placeholder || ''"
                                    />
                                    @if (field.suffix) {
                                      <em>{{ field.suffix }}</em>
                                    }
                                  </div>
                                }
                                @case ('tags') {
                                  <div class="selected-tags">
                                    @for (tag of fieldTags(field.key); track tag) {
                                      <button type="button" class="tag-chip selected" (click)="removePublishTag(field.key, tag)">
                                        {{ tag }} <b>×</b>
                                      </button>
                                    }
                                  </div>
                                  <div class="tag-picker">
                                    @for (option of field.options || []; track option) {
                                      <button
                                        type="button"
                                        [class.selected]="isPublishTagSelected(field.key, option)"
                                        (click)="togglePublishTag(field.key, option)"
                                      >
                                        {{ option }}
                                      </button>
                                    }
                                  </div>
                                  <input
                                    [ngModel]="customTagDraft[field.key] || ''"
                                    (ngModelChange)="setCustomTagDraft(field.key, $event)"
                                    [name]="field.key + 'Custom'"
                                    [placeholder]="'添加' + field.label"
                                    (keydown.enter)="addCustomPublishTag(field.key, $event)"
                                  />
                                  @if (field.key === 'responsibilities') {
                                    <small class="field-hint">建议至少填写 3 条核心职责</small>
                                  }
                                  @if (field.key === 'skills') {
                                    <small class="field-hint">建议至少选择或填写 3 个技能</small>
                                  }
                                }
                                @case ('toggle') {
                                  <button
                                    type="button"
                                    class="toggle-control"
                                    [class.on]="fieldBoolean(field.key)"
                                    (click)="toggleBooleanField(field.key)"
                                  >
                                    <i></i>
                                    <span>{{ fieldBoolean(field.key) ? '已开启' : '未开启' }}</span>
                                  </button>
                                }
                                @case ('date') {
                                  <input
                                    type="date"
                                    [ngModel]="fieldText(field.key)"
                                    (ngModelChange)="updateField(field.key, $event)"
                                    [name]="field.key"
                                  />
                                }
                                @case ('url') {
                                  <input
                                    type="url"
                                    [ngModel]="fieldText(field.key)"
                                    (ngModelChange)="updateField(field.key, $event)"
                                    [name]="field.key"
                                    [attr.placeholder]="field.placeholder || ''"
                                  />
                                }
                                @case ('upload') {
                                  <div class="upload-picker">
                                    @for (option of field.options || []; track option) {
                                      <button
                                        type="button"
                                        [class.selected]="isPublishTagSelected(field.key, option)"
                                        (click)="togglePublishTag(field.key, option)"
                                      >
                                        <i></i>
                                        {{ option }}
                                      </button>
                                    }
                                  </div>
                                  <small class="field-hint">可选，补充素材后会提升岗位吸引力评分</small>
                                }
                                @default {
                                  <input
                                    [ngModel]="fieldText(field.key)"
                                    (ngModelChange)="updateField(field.key, $event)"
                                    [name]="field.key"
                                    [attr.placeholder]="field.placeholder || ''"
                                  />
                                }
                              }

                              @if (isFieldFilled(field.key)) {
                                <b class="field-check">✓</b>
                              }
                              @if (field.required && !isFieldFilled(field.key)) {
                                <small class="field-error">请完善{{ field.label }}</small>
                              }
                            </label>
                          }
                        </div>

                        @if (section.id === 'growth' && salaryInvalid()) {
                          <p class="section-warning">最低薪资不能高于最高薪资，请调整薪资范围。</p>
                        }

                        <footer class="section-actions">
                          <button type="button" class="ghost-btn compact" (click)="saveDraft()">保存本节</button>
                          <button type="button" class="ghost-btn compact" (click)="showSectionSuggestions(section)">查看优化建议</button>
                          <button type="button" class="primary-btn compact" (click)="goNextFromSection(section)">
                            {{ section.no === sectionConfig.length ? '发布岗位' : '下一步' }}
                          </button>
                        </footer>
                      </section>
                    }

                    <div class="publish-action-bar">
                      <button type="button" class="text-btn" (click)="prevPublishStep()">上一步</button>
                      <span>{{ draftSaveLabel() }}</span>
                      <button type="submit" class="ghost-btn">保存草稿</button>
                      <button type="button" class="ghost-btn" (click)="openJobPreview()">预览岗位</button>
                      <button type="button" class="primary-btn" [disabled]="publishing" (click)="nextPublishStep()">
                        {{ publishing ? '发布中...' : publishPrimaryLabel() }}
                      </button>
                    </div>
                  </form>

                  <aside class="diagnosis-card attractiveness-panel">
                    <div class="diagnosis-watermark" aria-hidden="true"></div>
                    <div class="panel-head">
                      <h2>岗位吸引力诊断</h2>
                      <button type="button" (click)="showDiagnosisGuide()">评分说明</button>
                    </div>
                    @if (scoreDeltaText) {
                      <div class="score-delta-tip">{{ scoreDeltaText }}</div>
                    }
                    <div class="score-summary">
                      <div class="donut score-ring" [style.background]="scoreDonut()">
                        <strong>{{ hasAnyDraftContent() ? attraction.score : '—' }}</strong>
                        <span>吸引力得分<br />{{ attraction.status }}</span>
                      </div>
                      <div class="score-facts">
                        <span>已完成 <b>{{ completedSectionCount() }}</b> 步</span>
                        <span>待优化 <b>{{ getOptimizationSuggestions().length }}</b> 项</span>
                        <p>预计完善后可提升至 {{ attraction.projectedScore }} 分</p>
                      </div>
                    </div>
                    <div class="diagnosis-metrics">
                      @for (item of diagnosisMetrics(); track item.label) {
                        <div class="progress-row" [attr.title]="item.tip">
                          <span>{{ item.label }}</span>
                          <i><b [style.width.%]="item.value"></b></i>
                          <strong>{{ item.value }}%</strong>
                        </div>
                      }
                    </div>
                    <h3>优化建议</h3>
                    @for (tip of getOptimizationSuggestions(); track tip.title) {
                      <button class="advice-row" type="button" (click)="applyPublishTip(tip)">
                        <i aria-hidden="true"></i>
                        <span>
                          <strong>{{ tip.title }}</strong>
                          <small>{{ tip.text }}</small>
                          <b>预计提升 +{{ tip.boost }} 分</b>
                        </span>
                        <em>去完善</em>
                      </button>
                    }
                    @if (!getOptimizationSuggestions().length) {
                      <p class="hint-box success">岗位信息完整，预计更容易获得高质量投递。</p>
                    }
                    <p class="hint-box">系统会根据字段完整度、技能清晰度和人才匹配度实时更新诊断结果。</p>
                  </aside>
                </section>

                @if (showScoreGuide) {
                  <div class="publish-modal-backdrop" (click)="closeScoreGuide()">
                    <section class="publish-modal" role="dialog" aria-modal="true" aria-labelledby="score-guide-title" (click)="$event.stopPropagation()">
                      <header>
                        <h2 id="score-guide-title">岗位吸引力评分说明</h2>
                        <button type="button" (click)="closeScoreGuide()" aria-label="关闭">×</button>
                      </header>
                      <p>岗位吸引力由信息完整度、岗位职责清晰度、任职要求匹配度、薪酬与成长吸引力、企业亮点展示和发布规范度综合计算。</p>
                      <p>分数不是固定值，会随着岗位信息完善而动态变化。基础字段用于判断岗位是否可发布，职责、任职要求、薪酬成长和企业亮点会进一步提高岗位对学生的吸引力。</p>
                      <div class="score-weight-grid">
                        @for (section of sectionConfig; track section.id) {
                          <span>{{ section.title }} <b>{{ sectionWeightPercent(section) }}%</b></span>
                        }
                      </div>
                      <button type="button" class="primary-btn" (click)="closeScoreGuide()">我知道了</button>
                    </section>
                  </div>
                }

                @if (showPreviewDrawer) {
                  <div class="preview-drawer-backdrop" (click)="closeJobPreview()">
                    <aside class="preview-drawer" role="dialog" aria-modal="true" aria-labelledby="job-preview-title" (click)="$event.stopPropagation()">
                      <header>
                        <div>
                          <small>学生端预览</small>
                          <h2 id="job-preview-title">{{ fieldText('title') || '未命名岗位' }}</h2>
                          <p>{{ companyName() }} · {{ fieldText('city') || '城市待填写' }} · {{ salaryPreview() }}</p>
                        </div>
                        <button type="button" (click)="closeJobPreview()" aria-label="关闭">×</button>
                      </header>
                      <section class="student-job-card">
                        <span>{{ fieldText('employmentType') || '岗位类型' }}</span>
                        <h3>{{ fieldText('title') || '岗位名称待填写' }}</h3>
                        <p>{{ fieldText('intro') || '岗位简介将在这里展示，帮助学生快速理解岗位价值。' }}</p>
                        <div>
                          @for (tag of previewTags(); track tag) {
                            <em>{{ tag }}</em>
                          }
                        </div>
                        <button type="button">立即投递</button>
                      </section>
                      <section class="preview-detail">
                        <h3>岗位职责</h3>
                        <p>{{ previewListText('responsibilities') || fieldText('dailyWork') || '职责内容待补充。' }}</p>
                        <h3>任职要求</h3>
                        <p>{{ previewListText('skills') || '技能和专业要求待补充。' }}</p>
                        <h3>福利成长</h3>
                        <p>{{ previewListText('benefits') || fieldText('promotionPath') || '薪酬福利和成长路径待补充。' }}</p>
                        <h3>企业亮点</h3>
                        <p>{{ fieldText('companyIntro') || previewListText('teamHighlights') || '企业亮点待补充。' }}</p>
                      </section>
                    </aside>
                  </div>
                }

                @if (publishBlockerMessage) {
                  <div class="publish-modal-backdrop" (click)="publishBlockerMessage = ''">
                    <section class="publish-modal compact-modal" role="alertdialog" aria-modal="true" (click)="$event.stopPropagation()">
                      <h2>发布前校验</h2>
                      <p>{{ publishBlockerMessage }}</p>
                      <div class="modal-actions">
                        <button type="button" class="ghost-btn" (click)="publishBlockerMessage = ''">稍后处理</button>
                        <button type="button" class="primary-btn" (click)="focusFirstValidationIssue()">去完善</button>
                      </div>
                    </section>
                  </div>
                }

                @if (showLowScoreConfirm) {
                  <div class="publish-modal-backdrop" (click)="showLowScoreConfirm = false">
                    <section class="publish-modal compact-modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
                      <h2>岗位吸引力仍可提升</h2>
                      <p>{{ lowScoreMessage }}</p>
                      <div class="modal-actions">
                        <button type="button" class="ghost-btn" (click)="showLowScoreConfirm = false; focusSuggestionList()">去优化</button>
                        <button type="button" class="primary-btn" (click)="confirmPublishAnyway()">继续发布</button>
                      </div>
                    </section>
                  </div>
                }

                @if (publishSuccessMessage) {
                  <div class="publish-modal-backdrop" (click)="publishSuccessMessage = ''">
                    <section class="publish-modal compact-modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
                      <h2>发布成功</h2>
                      <p>{{ publishSuccessMessage }}</p>
                      <button type="button" class="primary-btn" (click)="publishSuccessMessage = ''">我知道了</button>
                    </section>
                  </div>
                }
              </section>
            }

            @case ('applications') {
              @defer {
                <app-applications-workbench />
              }
            }

            @case ('talent') {
              <section class="talent-view">
                <section class="search-panel talent-radar">
                  <h1>人才发现</h1>
                  <p>AI 人才雷达已筛出高匹配候选人，支持按学校、技能与意向继续收窄。</p>
                  <div class="mega-search">
                    <input [(ngModel)]="keyword" (keyup.enter)="searchTalents()" placeholder="搜索筛选人姓名、学校、专业、技能等" />
                    <button type="button" [disabled]="talentFilterLoading" (click)="searchTalents()">{{ talentFilterLoading ? '筛选中...' : '搜索' }}</button>
                    <button type="button" class="save-search" (click)="saveTalentSearch()">保存搜索器</button>
                  </div>
                  <div class="metric-row talent-overview">
                    <article class="metric-card"><span>推荐人才</span><strong>{{ talentStats().total }}</strong><small>当前筛选</small></article>
                    <article class="metric-card"><span>高匹配</span><strong>{{ talentStats().high }}</strong><small>85%+</small></article>
                    <article class="metric-card"><span>可邀约</span><strong>{{ talentStats().available }}</strong><small>活跃</small></article>
                    <article class="metric-card"><span>收藏人才</span><strong>{{ talentStats().collected }}</strong><small>已收藏</small></article>
                    <article class="metric-card"><span>已加入人才池</span><strong>{{ talentStats().pool }}</strong><small>跟进</small></article>
                  </div>
                  <div class="filter-matrix">
                    @for (filter of talentFilterConfigs; track filter.key) {
                      <label>
                        <span>{{ filter.label }}</span>
                        <select [ngModel]="talentDraftFilters[filter.key]" (ngModelChange)="updateTalentFilter(filter.key, $event)">
                          @for (option of filter.options; track option) {
                            <option [value]="option">{{ option }}</option>
                          }
                        </select>
                      </label>
                    }
                    <button type="button" [disabled]="talentFilterLoading" (click)="searchTalents()">{{ talentFilterLoading ? '筛选中...' : '筛选' }}</button>
                    <button type="button" class="ghost-filter-btn" (click)="resetTalentFilters()">清空筛选</button>
                  </div>
                </section>

                <section class="content-layout">
                  <main class="talent-results">
                    @if (activeTalentFilterTags().length) {
                      <section class="active-filter-bar">
                        <strong>已筛选：</strong>
                        @for (tag of activeTalentFilterTags(); track tag.key + tag.value) {
                          <button type="button" (click)="removeTalentFilterTag(tag.key)">{{ tag.value }} <span>×</span></button>
                        }
                        <button type="button" class="clear-all" (click)="clearTalentFilterTags()">清空全部</button>
                      </section>
                    }
                    <div class="result-tabs talent-tabs">
                      <div class="talent-tab-group" role="tablist" aria-label="人才列表分类">
                        <button [class.active]="talentTab === '推荐人才'" type="button" role="tab" (click)="setTalentTab('推荐人才')">推荐人才 <span>{{ talentStats().total }}</span></button>
                        <button [class.active]="talentTab === '收藏人才'" type="button" role="tab" (click)="setTalentTab('收藏人才')">收藏人才 <span>{{ talentStats().collected }}</span></button>
                        <button [class.active]="talentTab === '已加入人才池'" type="button" role="tab" (click)="setTalentTab('已加入人才池')">已加入人才池 <span>{{ talentStats().pool }}</span></button>
                      </div>
                      <label class="talent-sort-control">
                        <span>排序</span>
                        <select [ngModel]="talentSort" (ngModelChange)="setTalentSort($event)">
                          @for (option of talentSortOptions; track option) {
                            <option [value]="option">{{ option }}</option>
                          }
                        </select>
                      </label>
                    </div>

                    <section class="talent-batch-bar" [class.has-selection]="selectedTalentCount()">
                      <div class="batch-copy">
                        <label>
                          <input type="checkbox" [checked]="allFilteredTalentsSelected()" (change)="toggleSelectAllTalents($event)" />
                          全选
                        </label>
                        @if (selectedTalentCount()) {
                          <span>已选择 <strong>{{ selectedTalentCount() }}</strong> 位候选人</span>
                        } @else {
                          <span>请选择候选人后进行批量操作</span>
                        }
                      </div>
                      <div class="batch-actions">
                        <button type="button" [disabled]="!selectedTalentCount()" (click)="batchAddTalentsToPool()">批量加入人才池</button>
                        <button type="button" [disabled]="!selectedTalentCount()" (click)="batchCollectTalents()">批量收藏</button>
                        <button type="button" [disabled]="!selectedTalentCount()" (click)="batchInviteTalents()">批量发起邀约</button>
                        <button type="button" [disabled]="!selectedTalentCount()" (click)="exportTalentCandidates()">导出候选人名单</button>
                      </div>
                    </section>

                    @if (talentFilterLoading || talentListLoading) {
                      @for (item of [1, 2, 3]; track item) {
                        <article class="talent-row talent-skeleton" aria-label="人才列表加载中">
                          <div class="talent-card-left">
                            <span class="skeleton check-skeleton"></span>
                            <div class="skeleton avatar-skeleton"></div>
                            <div class="skeleton-block"><i></i><i></i><i></i></div>
                          </div>
                          <div class="skeleton-block wide"><i></i><i></i><i></i><i></i></div>
                          <div class="skeleton-block action-skeleton"><i></i><i></i><i></i></div>
                        </article>
                      }
                    } @else if (!filteredTalents().length) {
                      <section class="talent-empty">
                        <strong>暂无相关候选人</strong>
                        <p>可返回推荐人才，或放宽学校、专业、技能标签与学历条件。</p>
                        <div>
                          <button type="button" class="primary-btn compact" (click)="returnToRecommendedTalents()">返回推荐人才</button>
                          <button type="button" class="ghost-btn" (click)="resetTalentFilters()">清空筛选</button>
                          <button type="button" class="ghost-btn" (click)="saveTalentSearch()">保存为人才搜索器</button>
                        </div>
                      </section>
                    } @else {
                      <div class="talent-list" [attr.data-tab]="talentTab">
                        @for (talent of filteredTalents(); track talent.id) {
                          <article class="talent-row" [class.selected]="isTalentChecked(talent)" [class.focused]="isTalentSelected(talent)" (click)="selectTalent(talent)">
                            <div class="talent-card-left">
                              <label class="talent-select" (click)="$event.stopPropagation()">
                                <input type="checkbox" [checked]="isTalentChecked(talent)" (change)="toggleTalentSelection(talent, $event)" aria-label="选择候选人" />
                              </label>
                              <div class="avatar large talent-avatar">
                                <img [src]="talent.avatar" [alt]="talent.name + '头像'" />
                              </div>
                              <div class="identity">
                                <div class="talent-name-line">
                                  <h3>{{ talent.name }}</h3>
                                  <button type="button" class="talent-favorite" [class.active]="talent.isCollected" (click)="toggleCollectTalent(talent); $event.stopPropagation()" [attr.aria-label]="talent.isCollected ? '取消收藏候选人' : '收藏候选人'">
                                    {{ talent.isCollected ? '★ 已收藏' : '☆ 收藏' }}
                                  </button>
                                </div>
                                <div class="talent-status-chips">
                                  <span [class.available]="talent.isAvailable">{{ talent.isAvailable ? '可约' : '待确认' }}</span>
                                  @if (talent.isInTalentPool) {
                                    <span>已加入人才池</span>
                                  }
                                </div>
                                <p>{{ talent.school }} · {{ talent.major }}</p>
                                <small>{{ talent.grade }} · {{ talent.degree }}</small>
                              </div>
                            </div>

                            <div class="talent-card-main">
                              <div class="talent-role-line">
                                <strong>{{ talent.targetRole }}</strong>
                                <span>{{ talent.availableTime }}</span>
                              </div>
                              <div class="tag-list talent-tag-list">
                                @for (tag of talent.skills.slice(0, 4); track tag) {
                                  <span>{{ tag }}</span>
                                }
                                @if (talent.skills.length > 4) {
                                  <span class="more-tag">+{{ talent.skills.length - 4 }}</span>
                                }
                              </div>
                              <p><b>实习经历：</b>{{ talent.internship }}</p>
                              <p><b>项目经历：</b>{{ talent.project }}</p>
                              <p class="talent-reason"><b>推荐理由：</b>{{ talent.recommendedReason || talent.aiReason }}</p>
                            </div>

                            <div class="talent-card-side">
                              <div class="match-score-block">
                                <span>匹配度</span>
                                <strong>{{ talent.matchScore }}%</strong>
                                <em>{{ talentMatchLabel(talent) }}</em>
                              </div>
                              <div class="match-progress" aria-hidden="true"><i [style.width.%]="talent.matchScore"></i></div>
                              <span class="target-role-pill">{{ talent.targetRole }}</span>
                              <div class="talent-actions">
                                <button type="button" class="primary-action" (click)="openTalentProfile(talent); $event.stopPropagation()">查看画像</button>
                                <button type="button" class="secondary-action" [class.active]="talent.isInTalentPool" [disabled]="isTalentPoolLoading(talent)" (click)="toggleTalentPool(talent); $event.stopPropagation()">
                                  {{ isTalentPoolLoading(talent) ? '加入中...' : talent.isInTalentPool ? '已加入' : '加入人才池' }}
                                </button>
                                <button type="button" class="text-action" (click)="openInviteDialog(talent); $event.stopPropagation()">发起邀约</button>
                              </div>
                            </div>
                          </article>
                        }
                      </div>
                    }
                  </main>

                  <aside class="right-stack">
                    <section class="panel-card compact">
                      <h2>推荐策略</h2>
                      @for (strategy of dynamicTalentStrategies(); track strategy.title) {
                        <article class="strategy-row">
                          <i>{{ strategy.icon }}</i>
                          <div>
                            <strong>{{ strategy.title }}</strong>
                            <p>{{ strategy.text }}</p>
                          </div>
                        </article>
                      }
                      <button class="link-btn" type="button" (click)="showStrategyGuide()">查看完整策略 <span>→</span></button>
                    </section>
                    <section class="panel-card compact">
                      <h2>AI 推荐解释</h2>
                      @if (selectedTalent()) {
                        <p class="ai-selected">当前候选人：<strong>{{ selectedTalent()?.name }}</strong> · {{ selectedTalent()?.targetRole }} · 匹配度 {{ selectedTalent()?.matchScore }}%</p>
                      }
                      @for (item of talentAiScores(); track item.label) {
                        <div class="progress-row">
                          <span>{{ item.label }}</span>
                          <i><b [style.width.%]="item.value"></b></i>
                          <strong>{{ item.value }}%</strong>
                        </div>
                      }
                      <p class="footnote">{{ selectedTalent()?.aiReason || '选择候选人后，AI 将同步解释推荐依据。' }}</p>
                    </section>
                  </aside>
                </section>

                @if (profileTalent) {
                  <div class="road-drawer-backdrop" (click)="closeTalentProfile()">
                    <aside class="road-drawer wide talent-profile-drawer" role="dialog" aria-modal="true" aria-labelledby="talent-profile-title" (click)="$event.stopPropagation()">
                      <header>
                        <div>
                          <small>人才画像</small>
                          <h2 id="talent-profile-title">{{ profileTalent.name }}</h2>
                          <p>{{ profileTalent.school }} · {{ profileTalent.major }} · {{ profileTalent.degree }} · {{ profileTalent.grade }}</p>
                        </div>
                        <button type="button" (click)="closeTalentProfile()" aria-label="关闭">×</button>
                      </header>
                      <section class="talent-profile-body">
                        <div class="talent-profile-hero">
                          <div class="avatar large">{{ initial(profileTalent.name) }}</div>
                          <div>
                            <strong>{{ profileTalent.name }} <em>{{ profileTalent.gender }} · {{ profileTalent.age }} 岁</em></strong>
                            <p>{{ profileTalent.targetRole }} · 匹配度 {{ profileTalent.matchScore }}%</p>
                            <div class="tag-list">
                              @for (tag of profileTalent.skills; track tag) {
                                <span>{{ tag }}</span>
                              }
                            </div>
                          </div>
                        </div>
                        <article><h3>基本信息</h3><p>{{ profileTalent.school }} · {{ profileTalent.major }} · {{ profileTalent.degree }} · {{ profileTalent.grade }}</p></article>
                        <article><h3>教育背景</h3><p>{{ profileTalent.educationBackground }}</p></article>
                        <article><h3>求职意向</h3><p>{{ profileTalent.jobIntentions.join('、') }}</p></article>
                        <article><h3>项目经历</h3>@for (item of profileTalent.projectExperiences; track item) { <p>{{ item }}</p> }</article>
                        <article><h3>实习经历</h3>@for (item of profileTalent.internshipExperiences; track item) { <p>{{ item }}</p> }</article>
                        <article><h3>竞赛经历</h3>@for (item of profileTalent.competitionExperiences; track item) { <p>{{ item }}</p> }</article>
                        <article><h3>学生干部经历</h3>@for (item of profileTalent.studentLeaderExperiences; track item) { <p>{{ item }}</p> }</article>
                        <article><h3>AI 匹配解释</h3><p>{{ profileTalent.aiReason }}</p></article>
                        <article><h3>推荐理由</h3><p>{{ profileTalent.recommendedReason }}</p></article>
                        <article>
                          <h3>企业备注</h3>
                          <textarea [ngModel]="talentProfileNote(profileTalent)" (ngModelChange)="updateTalentProfileNote(profileTalent, $event)" placeholder="记录面试关注点、团队偏好或后续跟进事项。"></textarea>
                        </article>
                        <article>
                          <h3>操作记录</h3>
                          <div class="talent-records">
                            @for (record of talentActionRecords(profileTalent); track record) {
                              <span>{{ record }}</span>
                            }
                          </div>
                        </article>
                        <article><h3>风险提示</h3>@for (tip of profileTalent.riskTips; track tip) { <p>{{ tip }}</p> }</article>
                      </section>
                    </aside>
                  </div>
                }

                @if (inviteTalentTarget) {
                  <div class="publish-modal-backdrop" (click)="closeInviteDialog()">
                    <section class="publish-modal talent-modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
                      <h2>发起邀约</h2>
                      <p>{{ inviteTalentTarget.school }} · {{ inviteTalentTarget.major }} · {{ inviteTalentTarget.targetRole }}</p>
                      <label>候选人姓名<input [value]="inviteTalentTarget.name" disabled /></label>
                      <label>邀约岗位<input [(ngModel)]="inviteDraft.role" placeholder="请输入邀约岗位" /></label>
                      <label>面试方式<select [(ngModel)]="inviteDraft.method">@for (method of inviteMethodOptions; track method) { <option [value]="method">{{ method }}</option> }</select></label>
                      <label>邀约时间<input type="datetime-local" [(ngModel)]="inviteDraft.time" /></label>
                      <label>邀约文案<textarea [(ngModel)]="inviteDraft.note" placeholder="说明团队方向、岗位亮点和沟通安排。"></textarea></label>
                      <label class="check-line"><input type="checkbox" [(ngModel)]="inviteDraft.sendMessage" /> 是否发送站内通知</label>
                      <label class="check-line"><input type="checkbox" [(ngModel)]="inviteDraft.syncEmail" /> 是否同步邮件</label>
                      <div class="modal-actions">
                        <button type="button" class="ghost-btn" (click)="closeInviteDialog()">取消</button>
                        <button type="button" class="primary-btn" [disabled]="inviteSending" (click)="sendTalentInvite()">{{ inviteSending ? '发送中...' : '发送邀约' }}</button>
                      </div>
                    </section>
                  </div>
                }

                @if (searcherDialogOpen) {
                  <div class="publish-modal-backdrop" (click)="closeTalentSearcherDialog()">
                    <section class="publish-modal talent-modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
                      <h2>保存人才搜索器</h2>
                      <label>搜索器名称<input [(ngModel)]="talentSearcherDraft.name" placeholder="例如：算法工程师-清华硕士" /></label>
                      <label>提醒频率<select [(ngModel)]="talentSearcherDraft.frequency">@for (item of searcherFrequencyOptions; track item) { <option [value]="item">{{ item }}</option> }</select></label>
                      <label class="check-line"><input type="checkbox" [(ngModel)]="talentSearcherDraft.pushNewMatches" /> 是否推送新增匹配人才</label>
                      <label class="check-line"><input type="checkbox" [(ngModel)]="talentSearcherDraft.autoJoinPool" /> 是否自动加入候选池</label>
                      <label>备注<textarea [(ngModel)]="talentSearcherDraft.remark" placeholder="记录岗位、团队或筛选说明。"></textarea></label>
                      <div class="modal-actions">
                        <button type="button" class="ghost-btn" (click)="closeTalentSearcherDialog()">取消</button>
                        <button type="button" class="primary-btn" [disabled]="savingTalentSearcher" (click)="submitTalentSearcher()">{{ savingTalentSearcher ? '保存中...' : '保存' }}</button>
                      </div>
                    </section>
                  </div>
                }

                @if (pendingRemovePoolTalent) {
                  <div class="publish-modal-backdrop" (click)="cancelRemoveTalentPool()">
                    <section class="publish-modal compact-modal" role="alertdialog" aria-modal="true" (click)="$event.stopPropagation()">
                      <h2>移出人才池</h2>
                      <p>该候选人已在人才池中，是否移出？</p>
                      <div class="modal-actions">
                        <button type="button" class="ghost-btn" (click)="cancelRemoveTalentPool()">取消</button>
                        <button type="button" class="primary-btn" (click)="confirmRemoveTalentPool()">确认移出</button>
                      </div>
                    </section>
                  </div>
                }
              </section>
            }

            @case ('cadres') {
              @defer {
                <app-cadre-workbench />
              }
            }

            @case ('hunt') {
              <section class="hunt-view">
                <section class="hunt-grid">
                  <main>
                    <section class="hunt-title">
                      <div>
                        <h1>猎头直聘</h1>
                        <p>主动出击，精准邀约优秀人才</p>
                      </div>
                      <div class="chip-tabs inline">
                        @for (tab of huntTabs; track tab) {
                      <button type="button" [class.active]="activeHuntTab === tab" (click)="setHuntTab(tab)">{{ tab }}</button>
                        }
                      </div>
                    </section>

                    <section class="spotlight-card reference-compact">
                      <span class="quality-badge">★ 优质推荐</span>
                      <div class="avatar xl">李</div>
                      <div class="spotlight-copy">
                        <h2>李思雨 <span>应届生</span></h2>
                        <p>北京大学 · 计算机科学与技术 · 2025 届硕士</p>
                        <div class="candidate-meta"><span>女</span><span>24岁</span><span>北京</span></div>
                        <div class="tag-list">
                          <span>Python</span><span>机器学习</span><span>推荐系统</span><span>SQL</span><span>算法</span>
                        </div>
                        <p>在推荐系统算法优化和工程化落地方面有丰富经验，参与过千万级用户推荐平台核心模块开发。</p>
                        <div class="spotlight-panels">
                          <article>
                            <strong>推荐理由</strong>
                            <ul class="reason-list">
                              <li>推荐系统相关实习经历，与目标岗位高度匹配</li>
                              <li>热衷大规模数据处理与算法优化，有项目落地能力</li>
                              <li>校内成员优秀，多次获得奖学金</li>
                            </ul>
                          </article>
                          <article>
                            <strong>意向岗位</strong>
                            <p>推荐算法工程师（校招）</p>
                            <small>技术中台 · 推荐算法团队 · 北京</small>
                          </article>
                        </div>
                      </div>
                      <div class="spotlight-side">
                        <div class="donut" [style.background]="donut(92)">
                          <strong>92%</strong>
                          <span>匹配度<br />极高匹配</span>
                        </div>
                        <button class="primary-btn" type="button" (click)="inviteTalent('李思雨')">一键邀约</button>
                        <button class="ghost-btn" type="button" (click)="openNamedResume('李思雨')">查看简历</button>
                      </div>
                    </section>
                  </main>

                  <aside class="right-stack">
                    <section class="panel-card compact">
                      <div class="panel-head">
                        <h2>邀约话术建议</h2>
                        <button type="button" (click)="showInviteAdvice()">AI 优化建议</button>
                      </div>
                      <select (change)="handleSelectChange('邀约岗位', $event, '.message-box')">
                        <option>推荐算法工程师（校招）</option>
                        <option>后端开发工程师（校招）</option>
                        <option>产品经理（实习）</option>
                      </select>
                      <div class="message-box">
                        <p>Hi 李思雨同学，</p>
                        <p>我在{{ companyShortName() }}负责推荐算法团队的校招工作，我们正在寻找对推荐系统有热情、具备算法工程能力的同学加入，一起打造全球领先的推荐体验。</p>
                        <p>你的项目经历和技术背景与我们团队的方向非常契合，期待与你进一步交流，看看是否有机会一起做更有挑战的事情！</p>
                        <p>期待你的回复～</p>
                        <p>- {{ companyShortName() }}招聘团队</p>
                      </div>
                      <button class="ghost-btn full" type="button" (click)="refreshInviteText()">换一换</button>
                    </section>
                    <section class="panel-card compact">
                      <div class="panel-head">
                        <h2>邀约转化数据</h2>
                          <select (change)="handleSelectChange('邀约转化周期', $event, '.hunt-view .right-stack')">
                            <option>近7天</option>
                            <option>近30天</option>
                            <option>本学期</option>
                          </select>
                      </div>
                      <div class="five-stats">
                        <span><b>邀约人数</b><strong>128</strong><small>较上期 +18</small></span>
                        <span><b>回复人数</b><strong>56</strong><small>较上期 +8</small></span>
                        <span><b>接受邀约</b><strong>22</strong><small>较上期 +5</small></span>
                        <span><b>进入面试</b><strong>15</strong><small>较上期 +3</small></span>
                        <span><b>回复率</b><strong>43.8%</strong><small>较上期 +6.2%</small></span>
                      </div>
                    </section>
                  </aside>
                </section>

                <section class="panel-card invite-progress-card">
                  <h2>邀约进展</h2>
                  <div class="invite-table">
                    <header><span>候选人</span><span>学校 / 专业</span><span>推荐岗位</span><span>邀约时间</span><span>当前状态</span><span>回复内容</span><span>操作</span></header>
                    @for (record of inviteRecords; track record.name) {
                      <article>
                        <div class="invite-person">
                          <img [src]="record.avatar" [alt]="record.name" />
                          <span>
                            <strong>{{ record.name }}</strong>
                            <small>{{ record.gender }} · {{ record.age }}岁</small>
                          </span>
                        </div>
                        <span class="invite-school">
                          <strong>{{ record.school }}</strong>
                          <small>{{ record.major }} · {{ record.degree }}</small>
                        </span>
                        <span class="invite-position">
                          <strong>{{ record.position }}</strong>
                          <small>{{ record.team }}</small>
                        </span>
                        <span>{{ record.time }}</span>
                        <em>{{ record.status }}</em>
                        <p>{{ record.reply }}</p>
                        <div class="invite-actions">
                          @for (action of record.actions; track action) {
                            <button type="button" (click)="handleInviteRecordAction(record, action)">{{ action }}</button>
                          }
                        </div>
                      </article>
                    }
                  </div>
                </section>
              </section>
            }

            @case ('referral') {
              <section class="referral-view">
                <section class="campus-banner referral-banner">
                  <div>
                    <h1>校友内推</h1>
                    <span>东北大学 Northeastern University</span>
                    <p>连接全球东大校友资源，让内推触手可及，更快找到志同道合的优秀人才。</p>
                  </div>
                </section>

                <section class="metric-row five">
                  @for (card of referralMetrics; track card.label) {
                    <article class="metric-card">
                      <i>{{ card.icon }}</i>
                      <span>{{ card.label }}</span>
                      <strong>{{ card.value }}</strong>
                      <small>{{ card.trend }}</small>
                    </article>
                  }
                </section>

                <section class="content-layout">
                  <main class="panel-card">
                    <div class="panel-head">
                      <h2>优质校友推荐</h2>
                      <button type="button" (click)="showAllReferrals()">查看全部 <span>→</span></button>
                    </div>
                    <div class="alumni-grid">
                      @for (item of referrals; track item.name) {
                        <article>
                          <button class="bookmark" type="button" [class.active]="isFavorite(item.name)" aria-label="收藏校友" (click)="toggleFavorite(item.name)"></button>
                          <div class="avatar">{{ initial(item.name) }}</div>
                          <strong>{{ item.name }}</strong>
                          <p>{{ item.year }} · {{ item.major }}</p>
                          <b>{{ item.role }} · {{ item.company }}</b>
                          <div class="tag-list">
                            @for (tag of item.tags; track tag) {
                              <span>{{ tag }}</span>
                            }
                          </div>
                          <em>可预约沟通</em>
                        </article>
                      }
                    </div>

                    <div class="two-col-panels">
                      <section>
                        <h3>可预约的沟通</h3>
                        @for (item of referrals.slice(0, 5); track item.name) {
                          <button type="button" (click)="bookReferralChat(item.name)">
                            <span>{{ item.name }}</span>
                            <small>{{ item.company }} · {{ item.role }}</small>
                            <strong>预约沟通</strong>
                          </button>
                        }
                      </section>
                      <section>
                        <h3>内推职位</h3>
                        @for (job of referralJobs; track job.title) {
                          <article>
                            <strong>{{ job.title }}</strong>
                            <p>{{ job.company }}</p>
                            <span>{{ job.people }} 内推人数</span>
                            <em>{{ job.done }} 已内推</em>
                          </article>
                        }
                      </section>
                    </div>
                  </main>

                  <aside class="right-stack">
                    <section class="panel-card compact">
                      <div class="panel-head">
                        <h2>内推成功数据</h2>
                        <small>最近 90 天</small>
                      </div>
                      <div class="donut small" [style.background]="donut(63)">
                        <strong>63</strong>
                        <span>成功内推</span>
                      </div>
                      <div class="insight-list">
                        <p><b>入职人数</b><strong>41</strong></p>
                        <p><b>Offer 数</b><strong>63</strong></p>
                        <p><b>Offer 接受率</b><strong>65.1%</strong></p>
                        <p><b>平均入职周期</b><strong>28 天</strong></p>
                      </div>
                    </section>
                    <section class="panel-card compact">
                      <h2>沟通建议</h2>
                      @for (tip of referralTips; track tip.title) {
                        <article class="strategy-row">
                          <i>{{ tip.icon }}</i>
                          <div>
                            <strong>{{ tip.title }}</strong>
                            <p>{{ tip.text }}</p>
                          </div>
                        </article>
                      }
                      <button class="link-btn" type="button" (click)="showReferralGuide()">查看完整沟通指南 <span>→</span></button>
                    </section>
                    <section class="panel-card compact">
                      <h2>校友专属活动</h2>
                      @for (item of alumniEvents; track item.title) {
                        <button class="event-card" type="button" (click)="bookAlumniEvent(item.title)">
                          <span>{{ item.date }}</span>
                          <strong>{{ item.title }}</strong>
                          <small>{{ item.detail }}</small>
                          <em>报名中</em>
                        </button>
                      }
                    </section>
                  </aside>
                </section>
              </section>
            }

            @case ('roadshow') {
              <section class="roadshow-view">
                <section class="content-layout">
                  <main class="panel-card roadshow-main">
                    <div class="view-title">
                      <h1>宣讲预约</h1>
                      <p>高效管理校园宣讲活动，触达更多优秀人才。</p>
                    </div>

                    <div class="road-actions">
                      @for (item of roadActions; track item.title) {
                        <button type="button" (click)="handleRoadAction(item.title)" [class.loading]="roadActionLoading === item.title">
                          <i>{{ item.icon }}</i>
                          <strong>{{ item.title }}</strong>
                          <span>{{ item.text }}</span>
                          <em>→</em>
                        </button>
                      }
                    </div>

                    <div class="status-tabs">
                      @for (tab of roadTabs; track tab) {
                        <button type="button" [class.active]="activeRoadTab === tab" (click)="setRoadTab(tab)">
                          {{ tab }} <span>{{ roadTabCount(tab) }}</span>
                        </button>
                      }
                    </div>

                    <div class="filter-row">
                      <select [(ngModel)]="roadFiltersDraft.type" name="roadTypeFilter">
                        <option>全部类型</option>
                        <option>线下宣讲</option>
                        <option>线上宣讲</option>
                        <option>双选会</option>
                        <option>专场宣讲</option>
                      </select>
                      <select [(ngModel)]="roadFiltersDraft.status" name="roadStatusFilter">
                        <option>全部状态</option>
                        <option>报名进行中</option>
                        <option>即将开始</option>
                        <option>已结束</option>
                        <option>已取消</option>
                        <option>场地待确认</option>
                      </select>
                      <label class="date-range">
                        <input type="date" [(ngModel)]="roadFiltersDraft.startDate" name="roadStartDate" aria-label="开始日期" />
                        <span>→</span>
                        <input type="date" [(ngModel)]="roadFiltersDraft.endDate" name="roadEndDate" aria-label="结束日期" />
                      </label>
                      <input [(ngModel)]="roadFiltersDraft.keyword" name="roadKeyword" placeholder="搜索活动名称或学校" />
                      <button type="button" (click)="filterRoadshows()">筛选</button>
                      <button type="button" class="ghost-mini" (click)="resetRoadFilters()">重置</button>
                    </div>

                    <div class="road-filter-summary">
                      <span>已筛选出 {{ filteredRoadshows().length }} 场宣讲活动</span>
                      @if (selectedSchoolFilter) {
                        <b>正在查看：{{ selectedSchoolFilter }}相关宣讲活动</b>
                        <button type="button" (click)="clearSchoolFilter()">清除筛选</button>
                      }
                      @for (tag of roadAppliedTags(); track tag) {
                        <button type="button" (click)="removeRoadFilterTag(tag)">{{ tag }} ×</button>
                      }
                    </div>

                    <div class="road-table road-card-list">
                      <header><span>活动信息</span><span>时间</span><span>地点/形式</span><span>报名进度</span><span>状态与操作</span></header>
                      @if (filteredRoadshows().length) {
                        @for (item of filteredRoadshows(); track item.id) {
                          <article class="road-card-row" [attr.data-road-id]="item.id">
                            <div class="road-event-info">
                              <button type="button" class="road-title-btn" (click)="openRoadshow(item)">{{ item.title }}</button>
                              <p>
                                <span class="school-pill">{{ item.school }}</span>
                                <span class="type-pill">{{ item.type }}</span>
                              </p>
                            </div>
                            <div class="road-time-cell">
                              <strong>{{ item.date }} {{ item.weekday }}</strong>
                              <span>{{ item.timeRange }}</span>
                            </div>
                            <div class="road-place-cell">
                              <span>{{ item.place }}</span>
                              <small>{{ item.speaker }}</small>
                            </div>
                            <div class="road-progress-cell">
                              <strong>{{ item.registered }} / {{ item.capacity }}</strong>
                              <i [class]="registrationProgressClass(item)"><b [style.width.%]="registrationRate(item)"></b></i>
                              <em>{{ registrationRate(item) }}%</em>
                            </div>
                            <div class="road-status-cell">
                              <small [class]="roadStatusClass(item.status)">{{ item.status }}</small>
                              <div class="road-ops">
                                <button type="button" class="primary-mini" (click)="handleRoadPrimary(item)">{{ primaryRoadAction(item) }}</button>
                                <button type="button" aria-label="更多操作" (click)="openRoadshowMore(item)">⋮</button>
                                @if (roadMoreMenuId === item.id) {
                                  <div class="road-more-menu">
                                    <button type="button" (click)="editRoadshow(item)">编辑活动</button>
                                    <button type="button" (click)="copyRoadshow(item)">复制活动</button>
                                    <button type="button" (click)="exportRoadshow(item)">导出报名表</button>
                                    <button type="button" (click)="sendRoadNotice(item)">发送通知</button>
                                    <button type="button" class="danger" (click)="requestCancelRoadshow(item)">取消活动</button>
                                  </div>
                                }
                              </div>
                            </div>
                          </article>
                        }
                      } @else {
                        <section class="empty-state road-empty">
                          <strong>暂无相关宣讲活动</strong>
                          <button type="button" class="primary-btn" (click)="openCreateSeminar()">创建宣讲活动</button>
                        </section>
                      }
                    </div>
                    <footer class="table-pagination road-pagination">
                      <span>共 {{ filteredRoadshows().length }} 条</span>
                      <div class="pager">
                        <button type="button" aria-label="上一页" (click)="setRoadPage(roadPage - 1)">‹</button>
                        <button type="button" [class.active]="roadPage === 1" (click)="setRoadPage(1)">1</button>
                        <button type="button" [class.active]="roadPage === 2" (click)="setRoadPage(2)">2</button>
                        <button type="button" [class.active]="roadPage === 3" (click)="setRoadPage(3)">3</button>
                        <button type="button" aria-label="下一页" (click)="setRoadPage(roadPage + 1)">›</button>
                      </div>
                      <label>
                        <select (change)="handleSelectChange('宣讲分页条数', $event, '.road-table')">
                          <option>10 条/页</option>
                          <option>20 条/页</option>
                        </select>
                      </label>
                    </footer>
                  </main>

                  <aside class="right-stack">
                    <section class="panel-card compact">
                      <div class="panel-head">
                        <h2>宣讲转化概览</h2>
                        <select (change)="handleSelectChange('宣讲转化周期', $event, '.quad-stats')">
                          <option>本周</option>
                          <option selected>本月</option>
                          <option>本学期</option>
                          <option>自定义</option>
                        </select>
                      </div>
                      <div class="quad-stats">
                        @for (metric of conversionMetrics; track metric.label) {
                          <span>
                            <i>{{ metric.icon }}</i>
                            <strong>{{ metric.value }}</strong>
                            <b>{{ metric.label }}</b>
                            <em>↗ {{ metric.trend }}</em>
                            <small class="spark-bars">
                              @for (bar of metric.bars; track $index) {
                                <u [style.height.%]="bar"></u>
                              }
                            </small>
                          </span>
                        }
                      </div>
                    </section>
                    <section class="panel-card compact">
                      <div class="panel-head">
                        <h2>热门高校</h2>
                        <button type="button" (click)="showMoreHotSchools()">更多</button>
                      </div>
                      @for (school of hotSchools; track school.name) {
                        <button type="button" class="rank-line school-rank" (click)="filterBySchool(school.name)">
                          <span>{{ school.rank }}</span>
                          <strong>{{ school.name }}<small>{{ school.count }} 人参与 · {{ school.activities }} 场活动</small></strong>
                          <i><b [style.width.%]="school.percent"></b></i>
                          <em>{{ school.trend }}</em>
                        </button>
                      }
                    </section>
                    <section class="panel-card compact">
                      <div class="panel-head">
                        <h2>宣讲待办</h2>
                      </div>
                      @for (todo of roadTodos; track todo.title) {
                        <button class="todo-road-row" type="button" (click)="handleRoadTodo(todo)">
                          <strong>{{ todo.title }}</strong>
                          <span>{{ todo.detail }} ›</span>
                        </button>
                      }
                    </section>
                    <section class="panel-card compact">
                      <div class="panel-head">
                        <h2>宣讲运营助手</h2>
                        <button type="button" (click)="showHelpCenter()">更多</button>
                      </div>
                      @for (help of helpLinks; track help.title) {
                        <button class="help-row" type="button" (click)="openHelpTopic(help.title)">
                          <i>{{ help.icon }}</i>
                          {{ help.title }}
                          <span>›</span>
                        </button>
                      }
                      <button class="service-btn" type="button" (click)="openCustomerService()">联系就业服务老师</button>
                    </section>
                  </aside>
                </section>

                @if (activeRoadDrawer === 'create') {
                  <div class="road-drawer-backdrop" (click)="closeRoadDrawer()">
                    <aside class="road-drawer wide" role="dialog" aria-modal="true" aria-labelledby="create-seminar-title" (click)="$event.stopPropagation()">
                      <header>
                        <div>
                          <small>宣讲活动工作台</small>
                          <h2 id="create-seminar-title">创建宣讲活动</h2>
                        </div>
                        <button type="button" (click)="closeRoadDrawer()" aria-label="关闭">×</button>
                      </header>
                      <div class="road-form-grid">
                        <label><span>活动名称</span><input [(ngModel)]="createSeminarDraft.title" name="seminarTitle" placeholder="例如：字节跳动2026春季校园宣讲会" /></label>
                        <label><span>目标高校</span><input [(ngModel)]="createSeminarDraft.school" name="seminarSchool" placeholder="例如：东北大学" /></label>
                        <label><span>宣讲类型</span><select [(ngModel)]="createSeminarDraft.type" name="seminarType"><option>线下宣讲</option><option>线上宣讲</option><option>双选会</option><option>专场宣讲</option></select></label>
                        <label><span>面向专业</span><input [(ngModel)]="createSeminarDraft.majors" name="seminarMajors" placeholder="计算机、软件工程、数据科学" /></label>
                        <label><span>活动时间</span><input type="datetime-local" [(ngModel)]="createSeminarDraft.date" name="seminarDate" /></label>
                        <label><span>活动时长</span><select [(ngModel)]="createSeminarDraft.duration" name="seminarDuration"><option>1 小时</option><option>1.5 小时</option><option>2 小时</option><option>3 小时</option></select></label>
                        <label><span>活动地点或线上会议链接</span><input [(ngModel)]="createSeminarDraft.place" name="seminarPlace" placeholder="报告厅 / 腾讯会议链接" /></label>
                        <label><span>主讲人</span><input [(ngModel)]="createSeminarDraft.speaker" name="seminarSpeaker" placeholder="校园招聘负责人" /></label>
                        <label><span>活动容量</span><input type="number" [(ngModel)]="createSeminarDraft.capacity" name="seminarCapacity" placeholder="300" /></label>
                        <label><span>报名截止时间</span><input type="datetime-local" [(ngModel)]="createSeminarDraft.deadline" name="seminarDeadline" /></label>
                        <label class="full"><span>面向对象</span><div class="tag-picker compact-tags">
                          @for (audience of seminarAudienceOptions; track audience) {
                            <button type="button" [class.selected]="createSeminarDraft.audience.includes(audience)" (click)="toggleCreateAudience(audience)">{{ audience }}</button>
                          }
                        </div></label>
                        <label class="full"><span>活动简介</span><textarea [(ngModel)]="createSeminarDraft.description" name="seminarDescription" placeholder="说明宣讲亮点、岗位方向和学生能获得的信息。"></textarea></label>
                      </div>
                      <div class="road-switches">
                        <button type="button" [class.on]="createSeminarDraft.resumeRequired" (click)="createSeminarDraft.resumeRequired = !createSeminarDraft.resumeRequired">学生上传简历</button>
                        <button type="button" [class.on]="createSeminarDraft.qrEnabled" (click)="createSeminarDraft.qrEnabled = !createSeminarDraft.qrEnabled">签到二维码</button>
                        <button type="button" [class.on]="createSeminarDraft.syncJobs" (click)="createSeminarDraft.syncJobs = !createSeminarDraft.syncJobs">同步岗位推荐</button>
                      </div>
                      <footer>
                        <button type="button" class="ghost-btn" (click)="closeRoadDrawer()">取消</button>
                        <button type="button" class="ghost-btn" (click)="saveSeminarDraft()">保存草稿</button>
                        <button type="button" class="primary-btn" [disabled]="roadActionLoading === 'create'" (click)="createSeminar()">{{ roadActionLoading === 'create' ? '发布中...' : '发布活动' }}</button>
                      </footer>
                    </aside>
                  </div>
                }

                @if (activeRoadDrawer === 'venue') {
                  <div class="road-drawer-backdrop" (click)="closeRoadDrawer()">
                    <aside class="road-drawer wide" role="dialog" aria-modal="true" aria-labelledby="venue-title" (click)="$event.stopPropagation()">
                      <header>
                        <div>
                          <small>场地预约</small>
                          <h2 id="venue-title">预约宣讲场地</h2>
                        </div>
                        <button type="button" (click)="closeRoadDrawer()" aria-label="关闭">×</button>
                      </header>
                      <section class="venue-layout">
                        <div class="road-form-grid single">
                          <label><span>目标高校</span><input [(ngModel)]="venueBookingDraft.school" name="venueSchool" placeholder="例如：清华大学" /></label>
                          <label><span>预约日期</span><input type="date" [(ngModel)]="venueBookingDraft.date" name="venueDate" /></label>
                          <label><span>时间段</span><select [(ngModel)]="venueBookingDraft.timeRange" name="venueTime"><option>09:00-11:00</option><option>14:00-16:00</option><option>18:30-20:30</option></select></label>
                          <label><span>场地类型</span><select [(ngModel)]="venueBookingDraft.type" name="venueType"><option>报告厅</option><option>教室</option><option>会议室</option><option>线上会议</option></select></label>
                          <label><span>预计人数</span><input type="number" [(ngModel)]="venueBookingDraft.expected" name="venueExpected" placeholder="200" /></label>
                          <label><span>备注</span><textarea [(ngModel)]="venueBookingDraft.remark" name="venueRemark"></textarea></label>
                        </div>
                        <div class="venue-options">
                          <h3>可用场地</h3>
                          @for (venue of venueOptions; track venue.id) {
                            <button type="button" [class.selected]="selectedVenueId === venue.id" [disabled]="venue.status === '已占用'" (click)="selectVenue(venue)">
                              <strong>{{ venue.name }}</strong>
                              <span>{{ venue.capacity }} 人 · {{ venue.equipment }}</span>
                              <em [class.unavailable]="venue.status === '已占用'">{{ venue.status }}</em>
                            </button>
                          }
                          <div class="tag-picker compact-tags">
                            @for (device of venueDeviceOptions; track device) {
                              <button type="button" [class.selected]="venueBookingDraft.devices.includes(device)" (click)="toggleVenueDevice(device)">{{ device }}</button>
                            }
                          </div>
                        </div>
                      </section>
                      <footer>
                        <button type="button" class="ghost-btn" (click)="closeRoadDrawer()">取消</button>
                        <button type="button" class="primary-btn" [disabled]="roadActionLoading === 'venue'" (click)="confirmVenueBooking()">{{ roadActionLoading === 'venue' ? '提交中...' : '确认预约' }}</button>
                      </footer>
                    </aside>
                  </div>
                }

                @if (activeRoadDrawer === 'registration') {
                  <div class="road-drawer-backdrop" (click)="closeRoadDrawer()">
                    <aside class="road-drawer wide" role="dialog" aria-modal="true" aria-labelledby="registration-title" (click)="$event.stopPropagation()">
                      <header>
                        <div>
                          <small>{{ selectedRoadshow?.title || '全部活动' }}</small>
                          <h2 id="registration-title">报名管理</h2>
                        </div>
                        <button type="button" (click)="closeRoadDrawer()" aria-label="关闭">×</button>
                      </header>
                      <div class="registration-stats">
                        <span><strong>{{ selectedRoadshow?.registered || 0 }}</strong>报名人数</span>
                        <span><strong>{{ viewedResumeCount() }}</strong>已查看简历</span>
                        <span><strong>{{ passedStudentCount() }}</strong>已通过筛选</span>
                        <span><strong>{{ notifiedStudentCount() }}</strong>已发送通知</span>
                      </div>
                      <div class="registration-toolbar">
                        <select [(ngModel)]="registrationFilters.school" name="regSchool"><option>全部学校</option><option>清华大学</option><option>北京大学</option><option>浙江大学</option></select>
                        <select [(ngModel)]="registrationFilters.major" name="regMajor"><option>全部专业</option><option>计算机科学与技术</option><option>软件工程</option><option>数据科学</option><option>人工智能</option></select>
                        <select [(ngModel)]="registrationFilters.grade" name="regGrade"><option>全部年级</option><option>2026 届</option><option>2027 届</option></select>
                        <select [(ngModel)]="registrationFilters.status" name="regStatus"><option>全部状态</option><option>待查看</option><option>待筛选</option><option>已通过</option><option>已通知</option></select>
                        <button type="button" (click)="exportRegistrationList()">导出名单</button>
                        <button type="button" (click)="sendReminderConfirm = true">批量发送提醒</button>
                      </div>
                      <div class="registration-table">
                        @for (student of filteredRegistrationStudents(); track student.id) {
                          <article>
                            <label><input type="checkbox" [checked]="student.selected" (change)="toggleRegistrationStudent(student.id, $event)" /><span>{{ student.name }}</span></label>
                            <span>{{ student.school }} · {{ student.major }}</span>
                            <span>{{ student.grade }}</span>
                            <span><b>{{ student.resume }}%</b> 简历完整度</span>
                            <span>{{ student.target }}</span>
                            <small>{{ student.status }}</small>
                            <button type="button" (click)="viewStudentResume(student)">查看简历</button>
                            <button type="button" (click)="passRegistrationStudent(student)">通过筛选</button>
                            <button type="button" (click)="notifyRegistrationStudent(student)">发送通知</button>
                          </article>
                        }
                      </div>
                    </aside>
                  </div>
                }

                @if (activeRoadDrawer === 'analytics') {
                  <div class="road-drawer-backdrop" (click)="closeRoadDrawer()">
                    <aside class="road-drawer wide" role="dialog" aria-modal="true" aria-labelledby="analytics-title" (click)="$event.stopPropagation()">
                      <header>
                        <div>
                          <small>{{ selectedRoadshow?.title || '全部宣讲活动' }}</small>
                          <h2 id="analytics-title">宣讲活动分析</h2>
                        </div>
                        <button type="button" (click)="closeRoadDrawer()" aria-label="关闭">×</button>
                      </header>
                      <div class="analysis-metrics">
                        <span><strong>{{ selectedRoadshow?.registered || totalRoadRegistered() }}</strong>报名人数</span>
                        <span><strong>{{ selectedRoadshow?.attended || totalRoadAttended() }}</strong>到场人数</span>
                        <span><strong>{{ selectedRoadshow ? attendanceRate(selectedRoadshow) : totalAttendanceRate() }}%</strong>到场率</span>
                        <span><strong>{{ selectedRoadshow?.applications || totalRoadApplications() }}</strong>投递人数</span>
                        <span><strong>{{ selectedRoadshow ? deliveryRate(selectedRoadshow) : totalDeliveryRate() }}%</strong>投递转化率</span>
                        <span><strong>{{ selectedRoadshow?.resumePassed || 156 }}</strong>简历通过数</span>
                        <span><strong>{{ selectedRoadshow?.offers || 22 }}</strong>Offer 转化数</span>
                      </div>
                      <section class="analysis-board">
                        <article>
                          <h3>报名趋势</h3>
                          <div class="trend-bars large">
                            @for (bar of [28, 42, 48, 62, 74, 86, 78]; track $index) {
                              <i [style.height.%]="bar"></i>
                            }
                          </div>
                        </article>
                        <article>
                          <h3>高校来源排行</h3>
                          @for (school of hotSchools; track school.name) {
                            <div class="progress-row"><span>{{ school.name }}</span><i><b [style.width.%]="school.percent"></b></i><strong>{{ school.count }}</strong></div>
                          }
                        </article>
                        <article>
                          <h3>岗位投递转化漏斗</h3>
                          @for (row of conversionFunnel(); track row.label) {
                            <div class="progress-row"><span>{{ row.label }}</span><i><b [style.width.%]="row.value"></b></i><strong>{{ row.value }}%</strong></div>
                          }
                        </article>
                      </section>
                    </aside>
                  </div>
                }

                @if (activeRoadDrawer === 'detail' && selectedRoadshow) {
                  <div class="road-drawer-backdrop" (click)="closeRoadDrawer()">
                    <aside class="road-drawer" role="dialog" aria-modal="true" aria-labelledby="road-detail-title" (click)="$event.stopPropagation()">
                      <header>
                        <div>
                          <small>宣讲活动详情</small>
                          <h2 id="road-detail-title">{{ selectedRoadshow.title }}</h2>
                        </div>
                        <button type="button" (click)="closeRoadDrawer()" aria-label="关闭">×</button>
                      </header>
                      <section class="detail-stack">
                        <p>{{ selectedRoadshow.school }} · {{ selectedRoadshow.type }} · {{ selectedRoadshow.date }} {{ selectedRoadshow.timeRange }}</p>
                        <p>{{ selectedRoadshow.place }} · {{ selectedRoadshow.speaker }}</p>
                        <div class="detail-kpis">
                          <span><strong>{{ selectedRoadshow.capacity }}</strong>活动容量</span>
                          <span><strong>{{ selectedRoadshow.registered }}</strong>报名人数</span>
                          <span><strong>{{ selectedRoadshow.attended }}</strong>到场人数</span>
                          <span><strong>{{ selectedRoadshow.applications }}</strong>投递人数</span>
                        </div>
                        <p>{{ selectedRoadshow.description }}</p>
                        <div class="detail-tags">
                          @for (job of selectedRoadshow.relatedJobs; track job) {
                            <em>{{ job }}</em>
                          }
                        </div>
                        <div class="notice-log">
                          <h3>通知记录</h3>
                          @for (log of selectedRoadshow.noticeLog; track log) {
                            <span>{{ log }}</span>
                          }
                        </div>
                      </section>
                      <footer>
                        <button type="button" class="ghost-btn" (click)="editRoadshow(selectedRoadshow)">编辑活动</button>
                        <button type="button" class="ghost-btn" (click)="openRegistrationManage(selectedRoadshow)">报名管理</button>
                        <button type="button" class="ghost-btn" (click)="openAnalytics(selectedRoadshow)">查看数据</button>
                        <button type="button" class="danger-btn" (click)="requestCancelRoadshow(selectedRoadshow)">取消活动</button>
                      </footer>
                    </aside>
                  </div>
                }

                @if (activeRoadDrawer === 'checkin' && selectedRoadshow) {
                  <div class="road-drawer-backdrop" (click)="closeRoadDrawer()">
                    <aside class="road-drawer" role="dialog" aria-modal="true" aria-labelledby="checkin-title" (click)="$event.stopPropagation()">
                      <header>
                        <div>
                          <small>{{ selectedRoadshow.title }}</small>
                          <h2 id="checkin-title">签到管理</h2>
                        </div>
                        <button type="button" (click)="closeRoadDrawer()" aria-label="关闭">×</button>
                      </header>
                      <section class="checkin-panel">
                        <div class="qr-preview">QR</div>
                        <p>签到二维码已生成，可投屏到现场或发送给学校就业老师。</p>
                        <div class="detail-kpis">
                          <span><strong>{{ selectedRoadshow.registered }}</strong>报名</span>
                          <span><strong>{{ selectedRoadshow.attended }}</strong>已签到</span>
                          <span><strong>{{ attendanceRate(selectedRoadshow) }}%</strong>到场率</span>
                        </div>
                        <button type="button" class="primary-btn" (click)="notify('签到二维码已复制，可发送给现场工作人员。')">复制签到入口</button>
                      </section>
                    </aside>
                  </div>
                }

                @if (cancelRoadshowTarget) {
                  <div class="publish-modal-backdrop" (click)="cancelRoadshowTarget = null">
                    <section class="publish-modal compact-modal" role="alertdialog" aria-modal="true" (click)="$event.stopPropagation()">
                      <h2>确认取消该宣讲活动？</h2>
                      <p>取消后学生将无法继续报名，已报名学生会收到通知。</p>
                      <div class="modal-actions">
                        <button type="button" class="ghost-btn" (click)="cancelRoadshowTarget = null">返回</button>
                        <button type="button" class="danger-btn" (click)="confirmCancelRoadshow()">确认取消</button>
                      </div>
                    </section>
                  </div>
                }

                @if (sendReminderConfirm) {
                  <div class="publish-modal-backdrop" (click)="sendReminderConfirm = false">
                    <section class="publish-modal compact-modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
                      <h2>发送报名提醒</h2>
                      <p>将向已勾选的 {{ registrationSelectedCount() }} 位学生发送宣讲提醒。</p>
                      <div class="modal-actions">
                        <button type="button" class="ghost-btn" (click)="sendReminderConfirm = false">取消</button>
                        <button type="button" class="primary-btn" (click)="confirmSendReminder()">确认发送</button>
                      </div>
                    </section>
                  </div>
                }
              </section>
            }

            @case ('analytics') {
              <section class="analytics-view">
                <div class="analytics-title-row">
                  <div class="view-title">
                    <h1>招聘数据</h1>
                    <p>全局洞察招聘进展，智能定位转化瓶颈，驱动科学招聘决策。</p>
                  </div>
                  <div class="analytics-toolbar" aria-label="招聘数据工具栏">
                    <div class="range-tabs">
                      @for (range of analyticsRanges; track range) {
                        <button type="button" [class.active]="analyticsRange === range" (click)="setAnalyticsRange(range)">{{ range }}</button>
                      }
                    </div>
                    <button class="compare-toggle" type="button" [class.active]="analyticsCompare" (click)="toggleAnalyticsCompare()">
                      <span></span>
                      与上周期对比
                    </button>
                    <button class="ghost-btn" type="button" (click)="openAnalyticsExport()">导出报告</button>
                    <button class="primary-btn" type="button" (click)="refreshAnalyticsDashboard()">刷新数据</button>
                  </div>
                </div>

                <section class="analytics-filter-bar" aria-label="招聘数据筛选">
                  <div class="analytics-filter-grid">
                    @for (filter of analyticsFilterConfigs; track filter.key) {
                      <label class="analytics-filter">
                        <span>{{ filter.label }}</span>
                        <select [ngModel]="analyticsFilters[filter.key]" (ngModelChange)="updateAnalyticsFilter(filter.key, $event)">
                          @for (option of filter.options; track option) {
                            <option [value]="option">{{ option }}</option>
                          }
                        </select>
                      </label>
                    }
                  </div>
                  <div class="analytics-filter-tags">
                    @for (tag of analyticsFilterTags(); track tag.key) {
                      <button type="button" (click)="removeAnalyticsFilterTag(tag.key)">
                        {{ tag.label }}：{{ tag.value }}
                        <span>×</span>
                      </button>
                    }
                    <button class="reset-filter" type="button" (click)="resetAnalyticsFilters()">重置筛选</button>
                    <em>更新：{{ analyticsLastUpdated }}</em>
                  </div>
                </section>

                <section class="analytics-kpi-grid">
                  @for (kpi of analyticsKpis; track kpi.key) {
                    <button class="analytics-kpi-card" type="button" [class.active]="selectedAnalyticsKpi === kpi.key" (click)="selectAnalyticsKpi(kpi)">
                      <span class="kpi-icon" [style.color]="kpi.accent">{{ kpi.icon }}</span>
                      <span class="kpi-label">{{ kpi.label }}</span>
                      <strong>{{ kpi.value }}</strong>
                      <em [class]="analyticsDeltaClass(kpi)">{{ kpi.delta }}</em>
                      <svg viewBox="0 0 96 38" preserveAspectRatio="none" aria-hidden="true">
                        <polyline fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="3" [attr.stroke]="kpi.accent" [attr.points]="sparklinePoints(kpi.spark)"></polyline>
                      </svg>
                    </button>
                  }
                </section>

                <section class="analytics-context-strip">
                  <div>
                    <small>当前分析视角</small>
                    <strong>{{ activeAnalyticsKpi().label }}</strong>
                    <p>{{ activeAnalyticsKpi().insight }}</p>
                  </div>
                  <div>
                    <small>筛选范围</small>
                    <strong>{{ analyticsFilters.batch }} · {{ analyticsRange }}</strong>
                    <p>{{ analyticsFilters.city }} / {{ analyticsFilters.school }} / {{ analyticsFilters.source }}</p>
                  </div>
                  <div>
                    <small>系统判断</small>
                    <strong>健康度 78 · 良好</strong>
                    <p>整体健康度较上周期提升 6 分，但 Offer 接受率略有下滑。</p>
                  </div>
                </section>

                <section class="analytics-grid">
                  <article class="panel-card analytics-card funnel-card span-2">
                    <div class="panel-head">
                      <div>
                        <h2>招聘漏斗</h2>
                        <p>从投递到到岗的阶段转化与流失定位。</p>
                      </div>
                      <button type="button" (click)="selectFunnelStage(analyticsFunnel[4])">查看 Offer 阶段</button>
                    </div>
                    <div class="funnel-layout">
                      <iframe src="/widgets/recruitment_funnel.html" class="widget-frame funnel-widget" title="招聘漏斗"></iframe>
                      <div class="funnel-side">
                        <div class="donut large" [style.background]="donut(78)">
                          <strong>78</strong>
                          <span>良好</span>
                        </div>
                        <p>整体健康度较上周期提升 6 分，但 Offer 接受率略有下降。</p>
                        @for (stage of analyticsFunnel; track stage.stage) {
                          <button class="funnel-stage" type="button" (click)="selectFunnelStage(stage)">
                            <span>{{ stage.stage }}</span>
                            <i><b [style.width.%]="stage.width"></b></i>
                            <strong>{{ stage.count }}</strong>
                            <em>{{ stage.rate }}</em>
                          </button>
                        }
                      </div>
                    </div>
                  </article>

                  <article class="panel-card analytics-card trend-card span-2">
                    <div class="panel-head">
                      <div>
                        <h2>招聘趋势（近30天）</h2>
                        <p>投递量、面试量、Offer 数与到岗数的连续变化。</p>
                      </div>
                      <button type="button" (click)="openAnalyticsExport()">导出图表</button>
                    </div>
                    <iframe src="/widgets/recruitment_trend.html" class="widget-frame trend-widget" title="招聘趋势"></iframe>
                    <div class="trend-insights">
                      <span>投递峰值出现在 05-14，主要来自宣讲会渠道。</span>
                      <span>面试量增长滞后投递量约 3 天。</span>
                      <span>Offer 接受率在 05-18 后轻微下滑。</span>
                    </div>
                  </article>

                  <article class="panel-card analytics-card city-card">
                    <div class="panel-head">
                      <div>
                        <h2>岗位地区分布</h2>
                        <p>城市岗位热度、投递量与平均转化。</p>
                      </div>
                    </div>
                    <iframe src="/widgets/city_heatmap.html" class="widget-frame city-widget" title="城市热力图"></iframe>
                    <div class="city-rank">
                      @for (city of analyticsCities; track city.name) {
                        <button type="button" [class.active]="analyticsFilters.city === city.name" (click)="selectAnalyticsCity(city)">
                          <span>{{ city.name }}</span>
                          <i><b [style.width.%]="city.value"></b></i>
                          <strong>{{ city.value }}%</strong>
                        </button>
                      }
                    </div>
                  </article>

                  <article class="panel-card analytics-card analytics-school-card">
                    <div class="panel-head">
                      <div>
                        <h2>热门学校 TOP 6</h2>
                        <p>高校投递、通过率与面试率排行。</p>
                      </div>
                    </div>
                    <iframe src="/widgets/school_rank.html" class="widget-frame compact-widget" title="热门学校排行"></iframe>
                    @for (school of analyticsSchools; track school.name) {
                      <button class="school-rank-row" type="button" [class.active]="analyticsFilters.school === school.name" (click)="selectAnalyticsSchool(school)">
                        <span>{{ school.rank }}</span>
                        <div>
                          <strong>{{ school.name }}</strong>
                          <small>通过 {{ school.passRate }} · 面试 {{ school.interviewRate }}</small>
                        </div>
                        <i><b [style.width.%]="school.percent"></b></i>
                        <em>{{ school.count }}</em>
                        @if (school.tag) {
                          <mark>{{ school.tag }}</mark>
                        }
                      </button>
                    }
                  </article>

                  <article class="panel-card analytics-card source-card">
                    <div class="panel-head">
                      <div>
                        <h2>投递来源分析</h2>
                        <p>渠道占比与转化效率对比。</p>
                      </div>
                    </div>
                    <div class="source-layout">
                      <iframe src="/widgets/source_donut.html" class="widget-frame compact-widget" title="投递来源"></iframe>
                      <div class="source-list">
                        @for (source of analyticsSources; track source.name) {
                          <button type="button" [class.active]="analyticsFilters.source === source.name" (click)="selectAnalyticsSource(source)">
                            <span>{{ source.name }}</span>
                            <strong>{{ source.percent }}%</strong>
                            <small>面试 {{ source.interviewRate }} · Offer {{ source.offerRate }}</small>
                          </button>
                        }
                      </div>
                    </div>
                    <p class="card-conclusion">宣讲会贡献最大，但内推候选人质量和 Offer 率更高。</p>
                  </article>

                  <article class="panel-card analytics-card function-card">
                    <div class="panel-head">
                      <div>
                        <h2>职能需求分布</h2>
                        <p>不同职能的岗位需求与转化表现。</p>
                      </div>
                    </div>
                    <div class="function-bars">
                      @for (item of analyticsFunctions; track item.name) {
                        <button type="button" [class.active]="analyticsFilters.category === item.name" (click)="selectAnalyticsFunction(item)">
                          <span>{{ item.name }}</span>
                          <i><b [style.width.%]="item.percent"></b></i>
                          <strong>{{ item.count }}</strong>
                          @if (item.hot) {
                            <em>热门</em>
                          }
                        </button>
                      }
                    </div>
                  </article>

                  <article class="panel-card analytics-card quality-card span-2">
                    <div class="panel-head">
                      <div>
                        <h2>候选人质量分析</h2>
                        <p>人才画像、专业匹配与技能热度。</p>
                      </div>
                    </div>
                    <div class="quality-layout">
                      <iframe src="/widgets/candidate_quality_table.html" class="widget-frame quality-widget" title="候选人质量表"></iframe>
                      <div class="quality-metrics">
                        @for (metric of analyticsQualityMetrics; track metric.label) {
                          <div [class.warn]="metric.warn">
                            <span>{{ metric.label }}</span>
                            <strong>{{ metric.value }}</strong>
                            <small>{{ metric.note }}</small>
                          </div>
                        }
                      </div>
                    </div>
                    <div class="skill-tags">
                      @for (tag of analyticsSkillTags; track tag.name) {
                        <button type="button" [style.opacity]="0.55 + tag.heat / 220" (click)="selectAnalyticsSkill(tag)">{{ tag.name }}</button>
                      }
                    </div>
                  </article>

                  <article class="panel-card analytics-card analytics-suggestion-card span-2">
                    <div class="panel-head">
                      <div>
                        <h2>AI 智能建议</h2>
                        <p>围绕转化瓶颈生成可执行动作。</p>
                      </div>
                      <button type="button" (click)="exportAnalyticsReport('AI 建议报告')">导出建议</button>
                    </div>
                    <div class="suggestion-grid">
                      @for (suggestion of analyticsSuggestions; track suggestion.id) {
                        <button class="suggestion-card" type="button" [class.active]="highlightedAnalyticsSuggestionId === suggestion.id" (click)="openAnalyticsSuggestionDrawer(suggestion)">
                          <span class="suggestion-icon">{{ suggestion.icon }}</span>
                          <strong>{{ suggestion.title }}</strong>
                          <p>{{ suggestion.reason }}</p>
                          <small>影响指标：{{ suggestion.metric }}</small>
                          <em [class]="analyticsPriorityClass(suggestion.priority)">{{ suggestion.priority }}优先级</em>
                          <b>{{ suggestion.action }}</b>
                        </button>
                      }
                    </div>
                  </article>

                  <article class="panel-card analytics-card roadshow-effect-card">
                    <div class="panel-head">
                      <div>
                        <h2>宣讲活动效果</h2>
                        <p>活动完成、到场与投递转化。</p>
                      </div>
                      <button type="button" (click)="switchViewAndFocus('roadshow', '.analysis-board')">查看宣讲详情</button>
                    </div>
                    <div class="roadshow-metrics">
                      @for (metric of analyticsRoadshowMetrics; track metric.label) {
                        <div>
                          <span>{{ metric.label }}</span>
                          <strong>{{ metric.value }}</strong>
                          <em>{{ metric.trend }}</em>
                        </div>
                      }
                    </div>
                    <div class="roadshow-schools">
                      @for (school of analyticsRoadshowSchools; track school.name) {
                        <button type="button" (click)="updateAnalyticsFilter('school', school.name)">
                          <span>{{ school.name }}</span>
                          <i><b [style.width.%]="school.percent"></b></i>
                          <strong>{{ school.applications }}</strong>
                        </button>
                      }
                    </div>
                  </article>

                  <article class="panel-card analytics-card job-conversion-card span-3">
                    <div class="panel-head">
                      <div>
                        <h2>岗位转化排行榜</h2>
                        <p>按岗位追踪简历通过、面试、Offer 和到岗风险。</p>
                      </div>
                      <button type="button" (click)="exportAnalyticsReport('Excel')">导出 Excel</button>
                    </div>
                    <iframe src="/widgets/job_conversion_matrix.html" class="widget-frame matrix-widget" title="岗位转化矩阵"></iframe>
                    <div class="table-tools">
                      <input type="search" placeholder="搜索岗位 / 城市 / 风险" [(ngModel)]="jobConversionSearch" />
                      <select [ngModel]="jobConversionRisk" (ngModelChange)="setJobRiskFilter($event)">
                        <option value="全部">全部风险</option>
                        <option value="优秀">优秀</option>
                        <option value="正常">正常</option>
                        <option value="关注">关注</option>
                        <option value="预警">预警</option>
                      </select>
                    </div>
                    <div class="conversion-table" role="table" aria-label="岗位转化排行">
                      <div class="conversion-row conversion-head" role="row">
                        <span>岗位名称</span>
                        <span>城市</span>
                        <span>投递量</span>
                        <span>简历通过率</span>
                        <span>面试转化率</span>
                        <span>Offer 接受率</span>
                        <span>到岗率</span>
                        <span>风险状态</span>
                        <span>操作</span>
                      </div>
                      @for (row of filteredJobConversionRows(); track row.name) {
                        <div class="conversion-row" role="row">
                          <button type="button" (click)="openJobConversionDetail(row)">{{ row.name }}</button>
                          <span>{{ row.city }}</span>
                          <strong>{{ row.applications }}</strong>
                          <span>{{ row.resumeRate }}</span>
                          <span>{{ row.interviewRate }}</span>
                          <span>{{ row.offerRate }}</span>
                          <span>{{ row.onboardRate }}</span>
                          <em [class]="analyticsRiskClass(row.risk)">{{ row.risk }}</em>
                          <button type="button" (click)="openJobConversionDetail(row)">详情</button>
                        </div>
                      }
                    </div>
                  </article>
                </section>

                @if (analyticsDrawer) {
                  <div class="analytics-drawer-backdrop" (click)="closeAnalyticsDrawer()">
                    <aside class="analytics-drawer" role="dialog" aria-modal="true" aria-labelledby="analytics-drawer-title" (click)="$event.stopPropagation()">
                      <header>
                        <div>
                          <small>{{ analyticsDrawer.eyebrow }}</small>
                          <h2 id="analytics-drawer-title">{{ analyticsDrawer.title }}</h2>
                        </div>
                        <button type="button" (click)="closeAnalyticsDrawer()" aria-label="关闭">×</button>
                      </header>
                      <p>{{ analyticsDrawer.summary }}</p>
                      <div class="drawer-stats">
                        @for (stat of analyticsDrawer.stats; track stat.label) {
                          <span><strong>{{ stat.value }}</strong>{{ stat.label }}</span>
                        }
                      </div>
                      <div class="drawer-actions">
                        @for (action of analyticsDrawer.actions; track action) {
                          <button type="button" (click)="notify(action + '已加入招聘数据待办。')">{{ action }}</button>
                        }
                      </div>
                    </aside>
                  </div>
                }

                @if (analyticsExportOpen) {
                  <div class="analytics-modal-backdrop" (click)="closeAnalyticsExport()">
                    <section class="analytics-export-modal" role="dialog" aria-modal="true" aria-labelledby="analytics-export-title" (click)="$event.stopPropagation()">
                      <header>
                        <h2 id="analytics-export-title">导出报告</h2>
                        <button type="button" (click)="closeAnalyticsExport()" aria-label="关闭">×</button>
                      </header>
                      <button type="button" (click)="exportAnalyticsReport('PDF')">导出 PDF</button>
                      <button type="button" (click)="exportAnalyticsReport('Excel')">导出 Excel</button>
                      <button type="button" (click)="exportAnalyticsReport('当前筛选数据')">导出当前筛选数据</button>
                      <button type="button" (click)="exportAnalyticsReport('AI 建议报告')">导出 AI 建议报告</button>
                    </section>
                  </div>
                }
              </section>
            }

            @default {
              <section class="settings-view">
                <div class="view-title">
                  <h1>设置中心</h1>
                  <p>维护企业资料、权限与通知。</p>
                </div>
                <section class="settings-grid">
                  <button type="button" (click)="openSettingsPanel('企业认证')">企业认证 · 96%</button>
                  <button type="button" (click)="openSettingsPanel('团队成员')">团队成员 · 8 人</button>
                  <button type="button" (click)="openSettingsPanel('通知偏好')">通知偏好</button>
                  <button type="button" (click)="openSettingsPanel('数据权限')">数据权限</button>
                </section>
                <section class="content-layout">
                  <main class="table-panel">
                    <div class="panel-head">
                      <h2>企业资料与权限</h2>
                      <button type="button" (click)="saveSettings()">保存配置</button>
                    </div>
                    <div class="two-col-panels">
                      <section>
                        <h3>认证资料</h3>
                        <article><span>企业名称</span><strong>字节跳动</strong><em>已认证</em></article>
                        <article><span>信用代码</span><strong>91********82</strong><em>已核验</em></article>
                        <article><span>招聘主体</span><strong>校园招聘中心</strong><em>启用中</em></article>
                      </section>
                      <section>
                        <h3>团队成员</h3>
                        <article><span>校园负责人</span><strong>HRBP</strong><em>管理员</em></article>
                        <article><span>面试官组</span><strong>5 人</strong><em>可排期</em></article>
                        <article><span>数据成员</span><strong>2 人</strong><em>只读</em></article>
                      </section>
                    </div>
                    <div class="two-col-panels">
                      <section>
                        <h3>消息通知</h3>
                        <button type="button" (click)="toggleSetting('高匹配提醒')"><span>高匹配提醒</span><strong>站内信 + 邮件</strong><em>{{ settingEnabled('高匹配提醒') ? '开启' : '关闭' }}</em></button>
                        <button type="button" (click)="toggleSetting('面试提醒')"><span>面试提醒</span><strong>提前 24 小时</strong><em>{{ settingEnabled('面试提醒') ? '开启' : '关闭' }}</em></button>
                        <button type="button" (click)="toggleSetting('宣讲日报')"><span>宣讲日报</span><strong>每日 18:00</strong><em>{{ settingEnabled('宣讲日报') ? '开启' : '关闭' }}</em></button>
                      </section>
                      <section>
                        <h3>权限策略</h3>
                        <button type="button" (click)="openSettingsPanel('简历导出')"><span>简历导出</span><strong>管理员审批</strong><em>严格</em></button>
                        <button type="button" (click)="openSettingsPanel('联系方式')"><span>联系方式</span><strong>邀约后可见</strong><em>安全</em></button>
                        <button type="button" (click)="openSettingsPanel('数据报表')"><span>数据报表</span><strong>负责人导出</strong><em>审计</em></button>
                      </section>
                    </div>
                  </main>
                  <aside class="right-stack">
                    <section class="panel-card progress-card membership-card">
                      <div class="panel-head">
                        <h2>企业会员</h2>
                        <small>当前版本：{{ membership().membership.planName }}</small>
                      </div>
                      <div class="donut small" [style.background]="donut(membershipDonutScore())">
                        <strong>{{ membershipDonutScore() }}</strong>
                        <span>权益使用</span>
                      </div>
                      <div class="progress-row">
                        <span>AI 筛选</span>
                        <i><b [style.width.%]="membershipUsagePercent('ai')"></b></i>
                        <strong>{{ membershipUsagePercent('ai') }}%</strong>
                      </div>
                      <small class="membership-quota-line">AI筛选 {{ quotaText('ai') }}</small>
                      <div class="progress-row">
                        <span>简历下载</span>
                        <i><b [style.width.%]="membershipUsagePercent('resume')"></b></i>
                        <strong>{{ membershipUsagePercent('resume') }}%</strong>
                      </div>
                      <small class="membership-quota-line">简历下载 {{ quotaText('resume') }}</small>
                      <div class="progress-row">
                        <span>宣讲权益</span>
                        <i><b [style.width.%]="membershipUsagePercent('campus')"></b></i>
                        <strong>{{ membershipUsagePercent('campus') }}%</strong>
                      </div>
                      <small class="membership-quota-line">宣讲席位 {{ quotaText('campus') }}</small>
                      <p class="membership-note">
                        {{ isProMember() ? '专业版权益已生效，有效期至 ' + membership().membership.expireAt + '。' : '升级后解锁更多 AI 筛选、简历下载和宣讲曝光权益。' }}
                      </p>
                      <button class="service-btn" type="button" (click)="openUpgradePlan()">{{ isProMember() ? '续费会员' : '立即升级' }}</button>
                    </section>
                    <section class="panel-card">
                      <div class="panel-head">
                        <h2>安全审计</h2>
                        <button type="button" (click)="exportAuditLog()">查看全部</button>
                      </div>
                      <button class="help-row" type="button" (click)="showAuditDetail('导出 24 份简历')"><span>导出 24 份简历</span><em>今天 10:20</em></button>
                      <button class="help-row" type="button" (click)="showAuditDetail('新增面试官')"><span>新增面试官</span><em>昨天 16:45</em></button>
                      <button class="help-row" type="button" (click)="showAuditDetail('修改可见字段')"><span>修改可见字段</span><em>06-08</em></button>
                    </section>
                  </aside>
                </section>
              </section>
            }
          }

          @if (upgradeModalOpen) {
            <div class="publish-modal-backdrop upgrade-modal-backdrop" (click)="closeUpgradeModal()">
              <section class="publish-modal upgrade-modal" role="dialog" aria-modal="true" aria-labelledby="upgrade-modal-title" (click)="$event.stopPropagation()">
                @if (upgradeStep !== 'success') {
                  <header>
                    <div>
                      <h2 id="upgrade-modal-title">{{ upgradeStep === 'wechat' ? '微信支付' : '升级企业会员' }}</h2>
                      <p>{{ upgradeStep === 'wechat' ? '请使用微信扫码完成支付' : '选择适合当前招聘节奏的企业会员套餐' }}</p>
                    </div>
                    <button type="button" aria-label="关闭升级弹窗" [disabled]="confirmingWechatPay" (click)="closeUpgradeModal()">×</button>
                  </header>
                }

                @if (upgradeStep === 'plans') {
                  <div class="upgrade-modal-layout">
                    <div class="upgrade-plan-list" aria-label="套餐选择">
                      @for (plan of upgradePlans; track plan.id) {
                        <button
                          type="button"
                          class="upgrade-plan-card"
                          [class.selected]="selectedUpgradePlanId === plan.id"
                          [class.recommended]="plan.recommended"
                          (click)="selectUpgradePlan(plan.id)"
                        >
                          <span>{{ plan.name }}</span>
                          @if (plan.recommended) {
                            <em>推荐升级</em>
                          }
                          <strong>{{ plan.price }}</strong>
                          <small>{{ plan.description }}</small>
                        </button>
                      }
                    </div>

                    <aside class="upgrade-plan-detail">
                      <span class="detail-badge">{{ selectedUpgradePlan().name }}</span>
                      <h3>{{ selectedUpgradePlan().description }}</h3>
                      <ul>
                        @for (benefit of selectedUpgradePlan().benefits; track benefit) {
                          <li>{{ benefit }}</li>
                        }
                      </ul>
                      <div class="pay-summary">
                        <span>应付金额</span>
                        <strong>¥{{ selectedUpgradePlan().amount }}</strong>
                      </div>
                      <button type="button" class="wechat-pay-btn" [disabled]="selectedUpgradePlanId !== 'pro'" (click)="startWechatPay()">
                        微信支付
                      </button>
                    </aside>
                  </div>
                } @else if (upgradeStep === 'wechat') {
                  <div class="wechat-panel">
                    <div class="wechat-summary">
                      <span>应付金额</span>
                      <strong>¥299</strong>
                      <em>支付方式：微信支付</em>
                    </div>
                    <div class="mock-qr" aria-label="模拟微信支付二维码">
                      <i>✓</i>
                    </div>
                    <p>请使用微信扫码完成支付</p>
                    <div class="modal-actions">
                      <button type="button" class="ghost-btn" [disabled]="confirmingWechatPay" (click)="returnUpgradePlans()">返回选择套餐</button>
                      <button type="button" class="wechat-pay-btn confirm" [disabled]="confirmingWechatPay" (click)="confirmWechatPaid()">
                        {{ confirmingWechatPay ? '正在确认支付...' : '我已完成支付' }}
                      </button>
                    </div>
                  </div>
                } @else {
                  <div class="upgrade-success-state">
                    <span>✓</span>
                    <h2>支付成功</h2>
                    <p>企业会员已升级为专业版</p>
                  </div>
                }
              </section>
            </div>
          }
        }
      </main>
    </section>
  `,
  styles: `
    :host {
      display: block;
      min-height: 100vh;
      background: #f6f9ff;
      color: #13213a;
    }

    button,
    input,
    select,
    textarea {
      font: inherit;
      letter-spacing: 0;
    }

    button {
      cursor: pointer;
    }

    h1,
    h2,
    h3,
    p {
      margin-top: 0;
      letter-spacing: 0;
    }

    .enterprise-shell {
      display: grid;
      grid-template-columns: 262px minmax(0, 1fr);
      min-height: 100vh;
      background:
        radial-gradient(circle at 54% -10%, rgba(59, 130, 246, 0.1), transparent 34%),
        #f7faff;
    }

    .enterprise-shell.sidebar-collapsed {
      grid-template-columns: 78px minmax(0, 1fr);
    }

    .enterprise-shell.sidebar-collapsed .enterprise-sidebar small,
    .enterprise-shell.sidebar-collapsed .enterprise-sidebar .side-nav span:not(.nav-icon),
    .enterprise-shell.sidebar-collapsed .upgrade-card strong,
    .enterprise-shell.sidebar-collapsed .upgrade-card p,
    .enterprise-shell.sidebar-collapsed .upgrade-card .upgrade-benefits,
    .enterprise-shell.sidebar-collapsed .upgrade-card .upgrade-price,
    .enterprise-shell.sidebar-collapsed .upgrade-card button {
      display: none;
    }

    .enterprise-shell.sidebar-collapsed .brand-row,
    .enterprise-shell.sidebar-collapsed .side-nav button {
      justify-content: center;
    }

    .enterprise-sidebar {
      position: sticky;
      top: 0;
      display: grid;
      grid-template-rows: auto 1fr auto;
      gap: 24px;
      height: 100vh;
      padding: 20px 14px;
      border-right: 1px solid #e1e9f6;
      background: linear-gradient(180deg, #ffffff 0%, #f7fbff 100%);
    }

    .brand-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 8px;
    }

    .brand-mark,
    .nav-icon,
    .metric-card i,
    .todo-row i,
    .news-row i,
    .strategy-row i,
    .road-actions i {
      display: grid;
      place-items: center;
      font-style: normal;
    }

    .brand-mark {
      width: 42px;
      height: 42px;
      border-radius: 9px;
      background: linear-gradient(135deg, #0f5eff, #3d8bff);
      color: #fff;
      font-size: 22px;
      font-weight: 950;
      box-shadow: 0 16px 28px rgba(31, 94, 255, 0.2);
    }

    .brand-row strong {
      display: block;
      color: #0f172a;
      font-size: 20px;
      line-height: 1.1;
      font-weight: 950;
    }

    .brand-row small {
      color: #667891;
      font-size: 12px;
      font-weight: 700;
    }

    .collapse-btn {
      margin-left: auto;
      width: 26px;
      height: 26px;
      border: 1px solid #d7e2f2;
      border-radius: 8px;
      background: #fff;
      color: #50627e;
      font-size: 20px;
      line-height: 1;
    }

    .side-nav {
      display: grid;
      align-content: start;
      gap: 7px;
    }

    .side-nav button {
      display: grid;
      grid-template-columns: 34px 1fr;
      align-items: center;
      min-height: 46px;
      padding: 0 12px;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: #273a5b;
      text-align: left;
      font-weight: 850;
      transition: background .18s ease, color .18s ease, transform .18s ease;
    }

    .side-nav button:hover,
    .side-nav button.active {
      background: #eaf2ff;
      color: #0f5eff;
      transform: translateX(1px);
    }

    .nav-icon {
      position: relative;
      width: 25px;
      height: 25px;
      border-radius: 8px;
      color: #40516f;
      font-size: 0;
      font-weight: 950;
    }

    .nav-icon::before {
      width: 18px;
      height: 18px;
      content: "";
      background: currentColor;
      -webkit-mask: var(--nav-mask) center / contain no-repeat;
      mask: var(--nav-mask) center / contain no-repeat;
    }

    .side-nav button:nth-child(1) .nav-icon {
      --nav-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M3 11.5 12 4l9 7.5v8a1.5 1.5 0 0 1-1.5 1.5h-5v-6h-5v6h-5A1.5 1.5 0 0 1 3 19.5v-8Z'/%3E%3C/svg%3E");
    }

    .side-nav button:nth-child(2) .nav-icon {
      --nav-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M7 2h2v3h6V2h2v3h2.5A2.5 2.5 0 0 1 22 7.5v11A2.5 2.5 0 0 1 19.5 21h-15A2.5 2.5 0 0 1 2 18.5v-11A2.5 2.5 0 0 1 4.5 5H7V2Zm12 9H5v7.5c0 .28.22.5.5.5h13c.28 0 .5-.22.5-.5V11ZM5.5 7c-.28 0-.5.22-.5.5V9h14V7.5c0-.28-.22-.5-.5-.5h-13Z'/%3E%3C/svg%3E");
    }

    .side-nav button:nth-child(3) .nav-icon {
      --nav-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18.5v-13Zm3 1.25v2h10v-2H7Zm0 5.25v1.75h10V12H7Zm0 5v1.25h6V17H7Z'/%3E%3C/svg%3E");
    }

    .side-nav button:nth-child(4) .nav-icon {
      --nav-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm8.6 17L14 15.4l1.4-1.4 4.6 4.6-1.4 1.4Z'/%3E%3C/svg%3E");
    }

    .side-nav button:nth-child(5) .nav-icon {
      --nav-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M12 2 3 6.5 12 11l9-4.5L12 2Zm-6 8v4.5C6 17.5 8.7 20 12 20s6-2.5 6-5.5V10l-6 3-6-3Zm14 1.2v5.3h2v-6.3l-2 1Z'/%3E%3C/svg%3E");
    }

    .side-nav button:nth-child(6) .nav-icon {
      --nav-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M8 6a4 4 0 1 1 8 0 4 4 0 0 1-8 0ZM3 21c0-4 3.5-7 8-7h2c4.5 0 8 3 8 7H3Zm14-11h5v2h-5v-2Z'/%3E%3C/svg%3E");
    }

    .side-nav button:nth-child(7) .nav-icon {
      --nav-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M7 6a4 4 0 1 1 8 0 4 4 0 0 1-8 0ZM3 21c0-4 3.5-7 8-7h2c4.5 0 8 3 8 7H3Zm15-10a3 3 0 1 0 0-6v6Z'/%3E%3C/svg%3E");
    }

    .side-nav button:nth-child(8) .nav-icon {
      --nav-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M12 3a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm0 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm1 1.5v5.1l3.2 1.9-1 1.7L11 12.7V6.5h2ZM6 20h12v2H6v-2Z'/%3E%3C/svg%3E");
    }

    .side-nav button:nth-child(9) .nav-icon {
      --nav-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M4 19h16v2H4v-2Zm1-9h3v7H5v-7Zm5-5h3v12h-3V5Zm5 8h3v4h-3v-4Zm4-10h3v14h-3V3Z'/%3E%3C/svg%3E");
    }

    .side-nav button:nth-child(10) .nav-icon {
      --nav-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M10 2h4l1 3 3-1 2 4-2 2v4l2 2-2 4-3-1-1 3h-4l-1-3-3 1-2-4 2-2v-4L4 8l2-4 3 1 1-3Zm2 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z'/%3E%3C/svg%3E");
    }

    .side-nav button.active .nav-icon {
      background: #0f5eff;
      color: #fff;
    }

    .upgrade-card {
      margin: 0 4px;
      padding: 24px 18px;
      border: 1px solid #dce8ff;
      border-radius: 10px;
      background:
        radial-gradient(circle at 88% 8%, rgba(88, 151, 255, 0.25), transparent 34%),
        linear-gradient(135deg, #eaf3ff, #f6f9ff);
      box-shadow: 0 18px 36px rgba(31, 94, 255, 0.08);
    }

    .upgrade-card.pro {
      border-color: #bfdbfe;
      background:
        radial-gradient(circle at 88% 8%, rgba(14, 165, 233, 0.2), transparent 34%),
        linear-gradient(135deg, #eff6ff, #f8fbff);
    }

    .upgrade-icon {
      display: grid;
      width: 36px;
      height: 36px;
      place-items: center;
      border-radius: 12px;
      background: linear-gradient(135deg, #0f5eff, #8fb6ff);
      color: #fff;
      font-weight: 950;
    }

    .upgrade-card strong {
      display: block;
      margin-top: 14px;
      color: #0f5eff;
      font-size: 17px;
      font-weight: 950;
    }

    .upgrade-card p {
      margin: 7px 0 12px;
      color: #64748b;
      line-height: 1.75;
    }

    .upgrade-benefits {
      display: grid;
      gap: 7px;
      margin: 0 0 12px;
      padding: 0;
      list-style: none;
      color: #40516f;
      font-size: 12px;
      font-weight: 850;
    }

    .upgrade-benefits li {
      display: flex;
      align-items: center;
      gap: 7px;
    }

    .upgrade-benefits li::before {
      display: grid;
      width: 16px;
      height: 16px;
      place-items: center;
      border-radius: 50%;
      background: #dbeafe;
      color: #0f5eff;
      content: "✓";
      font-size: 10px;
      font-weight: 950;
    }

    .upgrade-price {
      display: block;
      margin: 0 0 14px;
      color: #0f5eff;
      font-size: 13px;
      font-weight: 950;
    }

    .upgrade-card button,
    .primary-btn,
    .mega-search button,
    .filter-matrix > button,
    .assistant-card button,
    .assistant-mini button,
    .service-btn {
      min-height: 40px;
      border: 1px solid #0f5eff;
      border-radius: 8px;
      background: #0f5eff;
      color: #fff;
      font-weight: 900;
      box-shadow: 0 12px 24px rgba(31, 94, 255, 0.18);
    }

    .upgrade-card button {
      width: 100%;
    }

    .upgrade-card button:hover,
    .service-btn:hover {
      border-color: #0747c9;
      background: #0747c9;
      color: #fff;
      transform: translateY(-1px);
      box-shadow: 0 14px 26px rgba(31, 94, 255, 0.2);
    }

    .enterprise-main {
      min-width: 0;
      overflow-x: hidden;
      padding: 0 clamp(12px, 1.6vw, 24px) 28px;
    }

    .enterprise-top {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      min-height: 76px;
      padding-bottom: 8px;
      background: rgba(247, 250, 255, 0.92);
      backdrop-filter: blur(18px);
    }

    .top-tabs {
      display: flex;
      align-items: stretch;
      gap: 30px;
      min-width: 0;
      height: 72px;
      overflow-x: auto;
    }

    .top-tabs button {
      position: relative;
      flex: 0 0 auto;
      border: 0;
      background: transparent;
      color: #1f2a44;
      font-size: 15px;
      font-weight: 950;
      white-space: nowrap;
    }

    .top-tabs button.active {
      color: #0f5eff;
    }

    .top-tabs button.active::after {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 8px;
      height: 3px;
      content: "";
      border-radius: 99px;
      background: #0f5eff;
    }

    .top-tools {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

    .search-box {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 310px;
      min-height: 44px;
      padding: 0 14px;
      border: 1px solid #dbe5f4;
      border-radius: 8px;
      background: #fff;
      color: #73829a;
    }

    .search-box input {
      width: 100%;
      min-width: 0;
      border: 0;
      outline: 0;
      color: #13213a;
    }

    .notify-btn {
      position: relative;
      width: 38px;
      height: 38px;
      border: 0;
      background: transparent;
    }

    .notify-btn::before {
      position: absolute;
      left: 8px;
      top: 7px;
      width: 17px;
      height: 19px;
      content: "";
      border: 2px solid #34435f;
      border-bottom: 0;
      border-radius: 11px 11px 6px 6px;
      font-size: 0;
    }

    .notify-btn::after {
      position: absolute;
      left: 13px;
      bottom: 7px;
      width: 11px;
      height: 6px;
      content: "";
      border-bottom: 2px solid #34435f;
      border-radius: 0 0 10px 10px;
    }

    .notify-btn span {
      position: absolute;
      top: 1px;
      right: 1px;
      min-width: 17px;
      height: 17px;
      border-radius: 99px;
      background: #f10f2f;
      color: #fff;
      font-size: 10px;
      font-weight: 950;
    }

    .profile-btn {
      display: flex;
      align-items: center;
      gap: 11px;
      min-height: 48px;
      border: 0;
      background: transparent;
      color: #13213a;
      text-align: left;
    }

    .profile-btn i {
      position: relative;
      display: grid;
      width: 46px;
      height: 46px;
      place-items: center;
      border-radius: 50%;
      background: #fff;
    }

    .profile-btn i::before {
      width: 28px;
      height: 28px;
      content: "";
      border-radius: 50%;
      background:
        linear-gradient(90deg, #0f5eff 0 18%, transparent 18% 28%, #29c1ff 28% 45%, transparent 45% 56%, #0f5eff 56% 78%, transparent 78%),
        #edf4ff;
      box-shadow: 0 0 0 1px #dbe7ff;
    }

    .profile-btn strong {
      display: block;
      max-width: 130px;
      overflow: hidden;
      color: #101828;
      font-weight: 950;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .profile-btn small {
      color: #5f718c;
      font-size: 12px;
      font-weight: 750;
    }

    .search-box span {
      position: relative;
      width: 18px;
      height: 18px;
      color: transparent;
    }

    .search-box span::before,
    .search-box span::after {
      position: absolute;
      content: "";
    }

    .search-box span::before {
      left: 2px;
      top: 2px;
      width: 9px;
      height: 9px;
      border: 2px solid #53657f;
      border-radius: 50%;
    }

    .search-box span::after {
      right: 2px;
      bottom: 2px;
      width: 7px;
      height: 2px;
      border-radius: 99px;
      background: #53657f;
      transform: rotate(45deg);
    }

    .profile-btn b {
      width: 9px;
      height: 9px;
      border-right: 2px solid #0f1f3d;
      border-bottom: 2px solid #0f1f3d;
      color: transparent;
      transform: rotate(45deg) translateY(-2px);
    }

    .status-line,
    .toast-line {
      margin: 8px 0 14px;
      padding: 12px 14px;
      border: 1px solid #dbe5f4;
      border-radius: 8px;
      background: #fff;
      color: #64748b;
    }

    .toast-line {
      border-color: #bbe7d2;
      background: #effdf6;
      color: #05744f;
      font-weight: 800;
    }

    .interaction-detail {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 18px;
      margin: 8px 0 16px;
      padding: 16px 18px;
      border: 1px solid rgba(31, 94, 255, 0.18);
      border-radius: 8px;
      background: #fff;
      box-shadow: 0 16px 36px rgba(15, 23, 42, 0.08);
    }

    .interaction-detail strong {
      display: block;
      margin-bottom: 6px;
      color: #101828;
      font-size: 15px;
    }

    .interaction-detail p {
      margin: 0;
      color: #667085;
      line-height: 1.7;
    }

    .interaction-detail button {
      width: 32px;
      height: 32px;
      border: 0;
      border-radius: 999px;
      background: #f2f4f7;
      color: #344054;
      cursor: pointer;
    }

    .home-view,
    .content-layout,
    .hunt-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(360px, 408px);
      gap: 18px;
      align-items: start;
    }

    .home-primary,
    .right-stack,
    .talent-results,
    .spotlight-copy {
      display: grid;
      gap: 16px;
    }

    .hero-panel,
    .panel-card,
    .metric-card,
    .banner-panel,
    .stepper-card,
    .form-panel,
    .diagnosis-card,
    .search-panel,
    .table-panel,
    .campus-banner,
    .hunt-title {
      border: 1px solid #dbe5f4;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.96);
      box-shadow: 0 10px 30px rgba(31, 94, 255, 0.05);
    }

    .meeting-hero {
      min-height: 274px;
      overflow: hidden;
      background:
        linear-gradient(90deg, rgba(247, 251, 255, 0.98) 0 35%, rgba(247, 251, 255, 0.66) 52%, rgba(247, 251, 255, 0.04) 74%),
        url('/company-assets/ref-home-hero-clean.png') center right / cover no-repeat;
    }

    .hero-copy {
      width: min(520px, 58%);
      padding: 40px 32px;
    }

    .hero-copy h1,
    .view-title h1,
    .search-panel h1,
    .campus-banner h1,
    .hunt-title h1,
    .banner-panel h1,
    .settings-view h1 {
      margin-bottom: 10px;
      color: #101828;
      font-size: 30px;
      line-height: 1.26;
      font-weight: 950;
    }

    .hero-copy p,
    .view-title p,
    .campus-banner p,
    .banner-panel p,
    .hunt-title p,
    .settings-view p {
      margin-bottom: 0;
      color: #60718c;
      line-height: 1.8;
    }

    .hero-actions,
    .form-actions {
      display: flex;
      gap: 12px;
      margin-top: 24px;
      flex-wrap: wrap;
    }

    .primary-btn,
    .ghost-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 40px;
      padding: 0 18px;
    }

    .ghost-btn {
      border: 1px solid #dbe5f4;
      border-radius: 8px;
      background: #fff;
      color: #0f5eff;
      font-weight: 900;
      box-shadow: none;
    }

    .metric-row {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 12px;
    }

    .metric-row.five {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }

    .metric-card {
      min-height: 102px;
      padding: 16px;
    }

    .metric-card i {
      position: relative;
      display: grid;
      place-items: center;
      float: right;
      width: 36px;
      height: 36px;
      border-radius: 12px;
      background: #eef4ff;
      color: #0f5eff;
      font-size: 0;
      font-style: normal;
      font-weight: 950;
    }

    .metric-card i::before {
      width: 22px;
      height: 22px;
      content: "";
      background: currentColor;
      -webkit-mask: var(--metric-mask) center / contain no-repeat;
      mask: var(--metric-mask) center / contain no-repeat;
    }

    .metric-card:nth-child(1) i {
      --metric-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M7 3h10a2 2 0 0 1 2 2v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h1V5a2 2 0 0 1 2-2Zm0 5h10V5H7v3Zm-3 4v6h16v-6h-5v2H9v-2H4Z'/%3E%3C/svg%3E");
    }

    .metric-card:nth-child(2) i {
      --metric-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-4 3v-3H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm2 4v2h8V8H6Zm0 4v2h6v-2H6Zm11-3 1.4 1.4-2.9 2.9-1.6-1.6-1.4 1.4 3 3L20 10.4 17 7.4Z'/%3E%3C/svg%3E");
    }

    .metric-card:nth-child(3) i {
      --metric-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M12 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10ZM3 21c.6-4.5 4.2-7 9-7s8.4 2.5 9 7H3Zm16.5-16.2 1.7 1-1 1.8 1.8 1-1 1.7-1.8-1-1 1.8-1.7-1 1-1.8-1.8-1 1-1.7 1.8 1 1-1.8Z'/%3E%3C/svg%3E");
    }

    .metric-card:nth-child(4) i {
      --metric-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M7 2h2v3h6V2h2v3h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2V2Zm12 8H5v9h14v-9Zm-8 2h2v2h2v2h-2v2h-2v-2H9v-2h2v-2Z'/%3E%3C/svg%3E");
    }

    .metric-card:nth-child(5) i {
      --metric-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M12 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10ZM4 21c.45-4.2 3.7-7 8-7s7.55 2.8 8 7H4Zm13.7-10.8 1.4-1.4 2.9 2.9-2.9 2.9-1.4-1.4 1.5-1.5-1.5-1.5Z'/%3E%3C/svg%3E");
    }

    .metric-card:nth-child(6) i {
      --metric-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 4a3.5 3.5 0 0 0-1 6.85V17h2v-4.15A3.5 3.5 0 0 0 12 6Zm-5 9.2A7 7 0 0 0 17 17.3V16a3 3 0 0 0-3-3h-4a3 3 0 0 0-3 3v-.8Z'/%3E%3C/svg%3E");
    }

    .metric-card span {
      display: block;
      color: #62728b;
      font-size: 13px;
      font-weight: 800;
      line-height: 1.25;
    }

    .metric-card strong {
      display: block;
      margin-top: 8px;
      color: #101828;
      font-size: 27px;
      line-height: 1.05;
      font-weight: 950;
    }

    .metric-card small {
      color: #52637c;
      font-weight: 750;
    }

    .panel-card,
    .form-panel,
    .diagnosis-card,
    .table-panel {
      padding: 16px;
    }

    .panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 14px;
    }

    .panel-head h2,
    .panel-card h2,
    .form-panel h2,
    .diagnosis-card h2 {
      margin: 0;
      color: #101828;
      font-size: 18px;
      font-weight: 950;
    }

    .panel-head button,
    .link-btn {
      min-height: 32px;
      border: 0;
      background: transparent;
      color: #0f5eff;
      font-weight: 900;
    }

    .panel-head em {
      display: inline-grid;
      min-width: 18px;
      height: 18px;
      place-items: center;
      border-radius: 99px;
      background: #f10f2f;
      color: #fff;
      font-size: 11px;
      font-style: normal;
    }

    .talent-mini-grid,
    .alumni-grid,
    .home-bottom,
    .two-col-panels,
    .analytics-grid,
    .settings-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
    }

    .talent-mini-card,
    .alumni-grid article {
      position: relative;
      display: grid;
      justify-items: center;
      gap: 6px;
      min-height: 196px;
      padding: 14px;
      border: 1px solid #dfe8f6;
      border-radius: 10px;
      background: #fff;
      text-align: center;
    }

    .bookmark {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 17px;
      height: 22px;
      border: 2px solid #b8c8e4;
      border-radius: 4px;
      background: transparent;
    }

    .bookmark.active,
    .talent-actions button.active,
    .identity button.active {
      border-color: rgba(31, 94, 255, 0.36);
      background: #eaf2ff;
      color: #0f5eff;
    }

    .avatar {
      display: grid;
      width: 48px;
      height: 48px;
      place-items: center;
      border-radius: 50%;
      background: linear-gradient(135deg, #e0ecff, #ffffff);
      color: #0f5eff;
      font-weight: 950;
      box-shadow: inset 0 0 0 1px #dbe7ff;
    }

    .candidate-cell .avatar,
    .talent-row .avatar.large,
    .student-cell .avatar,
    .alumni-grid .avatar {
      background: #dfeaff center / cover no-repeat;
      color: transparent;
    }

    .candidate-table article:nth-child(4n + 2) .avatar,
    .talent-row:nth-child(4n + 1) .avatar.large,
    .cadre-table article:nth-child(4n + 2) .student-cell .avatar,
    .alumni-grid article:nth-child(5n + 1) .avatar {
      background-image: url('/company-assets/avatar-zhang.png');
    }

    .candidate-table article:nth-child(4n + 3) .avatar,
    .talent-row:nth-child(4n + 2) .avatar.large,
    .cadre-table article:nth-child(4n + 3) .student-cell .avatar,
    .alumni-grid article:nth-child(5n + 2) .avatar {
      background-image: url('/company-assets/avatar-li.png');
    }

    .candidate-table article:nth-child(4n + 4) .avatar,
    .talent-row:nth-child(4n + 3) .avatar.large,
    .cadre-table article:nth-child(4n + 4) .student-cell .avatar,
    .alumni-grid article:nth-child(5n + 3) .avatar {
      background-image: url('/company-assets/avatar-wang.png');
    }

    .candidate-table article:nth-child(4n + 5) .avatar,
    .talent-row:nth-child(4n + 4) .avatar.large,
    .cadre-table article:nth-child(4n + 5) .student-cell .avatar,
    .alumni-grid article:nth-child(5n + 4) .avatar,
    .alumni-grid article:nth-child(5n + 5) .avatar {
      background-image: url('/company-assets/avatar-chen.png');
    }

    .avatar.photo {
      width: 58px;
      height: 58px;
      background: #dfeaff center / cover no-repeat;
      color: transparent;
    }

    .talent-mini-card:nth-child(1) .candidate-photo {
      background-image: url('/company-assets/avatar-zhang.png');
    }

    .talent-mini-card:nth-child(2) .candidate-photo {
      background-image: url('/company-assets/avatar-li.png');
    }

    .talent-mini-card:nth-child(3) .candidate-photo {
      background-image: url('/company-assets/avatar-wang.png');
    }

    .talent-mini-card:nth-child(4) .candidate-photo {
      background-image: url('/company-assets/avatar-chen.png');
    }

    .avatar.large {
      width: 76px;
      height: 76px;
      font-size: 24px;
    }

    .avatar.xl {
      width: 118px;
      height: 118px;
      font-size: 36px;
    }

    .talent-mini-card strong,
    .alumni-grid strong,
    .candidate-table strong,
    .talent-row h3,
    .spotlight-copy h2 {
      color: #101828;
      font-weight: 950;
    }

    .talent-mini-card p,
    .alumni-grid p,
    .candidate-table p,
    .talent-row p,
    .strategy-row p,
    .panel-card p,
    .message-box p {
      margin: 0;
      color: #687994;
      line-height: 1.55;
    }

    .talent-mini-card b,
    .alumni-grid b {
      color: #0f5eff;
    }

    .talent-mini-card button:not(.bookmark) {
      width: 100%;
      min-height: 34px;
      border: 1px solid #dbe5f4;
      border-radius: 8px;
      background: #fff;
      color: #0f5eff;
      font-weight: 900;
    }

    .tag-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .tag-list span {
      padding: 3px 8px;
      border-radius: 6px;
      background: #f0f5ff;
      color: #42526e;
      font-size: 12px;
      font-weight: 800;
      white-space: nowrap;
    }

    .line-progress,
    .progress-row i,
    .rank-line i {
      overflow: hidden;
      width: 100%;
      height: 5px;
      border-radius: 99px;
      background: #e8edf6;
    }

    .line-progress i,
    .progress-row b,
    .rank-line b {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, #0f5eff, #75a6ff);
    }

    .home-bottom,
    .two-col-panels {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .todo-row,
    .news-row,
    .advice-row,
    .strategy-row,
    .help-row,
    .event-card {
      display: grid;
      width: 100%;
      gap: 5px;
      padding: 12px;
      border: 0;
      border-bottom: 1px solid #edf2f8;
      background: transparent;
      text-align: left;
    }

    .todo-row {
      grid-template-columns: 40px 1fr auto;
      align-items: center;
    }

    .todo-row i,
    .news-row i,
    .strategy-row i {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: #edf4ff;
      color: #0f5eff;
      font-weight: 950;
    }

    .todo-row span {
      color: #23344f;
      font-weight: 850;
    }

    .todo-row strong,
    .news-row small {
      color: #0f5eff;
      font-size: 12px;
    }

    .news-row {
      grid-template-columns: 34px 1fr auto;
      align-items: center;
    }

    .news-row strong {
      color: #1f2a44;
    }

    .donut {
      position: relative;
      display: grid;
      width: 140px;
      height: 140px;
      place-items: center;
      margin: 8px auto;
      border-radius: 50%;
    }

    .donut::after {
      position: absolute;
      inset: 13px;
      content: "";
      border-radius: inherit;
      background: #fff;
    }

    .donut strong,
    .donut span {
      position: relative;
      z-index: 1;
      grid-area: 1 / 1;
      text-align: center;
    }

    .donut strong {
      transform: translateY(-12px);
      color: #101828;
      font-size: 34px;
      font-weight: 950;
    }

    .donut span {
      transform: translateY(28px);
      color: #0f9f6e;
      font-size: 12px;
      font-weight: 900;
    }

    .donut.large {
      width: 174px;
      height: 174px;
    }

    .donut.small {
      width: 130px;
      height: 130px;
    }

    .progress-row {
      display: grid;
      grid-template-columns: 104px minmax(0, 1fr) 40px;
      align-items: center;
      gap: 10px;
      width: 100%;
      color: #50627d;
      font-size: 13px;
      font-weight: 800;
    }

    .progress-card {
      display: grid;
      grid-template-columns: 158px minmax(0, 1fr);
      gap: 10px 14px;
      align-items: center;
      padding: 20px 18px;
    }

    .progress-card .panel-head {
      grid-column: 1 / -1;
      margin-bottom: 2px;
    }

    .progress-card .progress-row {
      grid-template-columns: 68px minmax(0, 1fr) 36px;
      gap: 7px;
      font-size: 12px;
    }

    .progress-card .progress-row i {
      height: 6px;
    }

    .progress-card .progress-row strong {
      justify-self: end;
      min-width: 32px;
      color: #273a5b;
      font-variant-numeric: tabular-nums;
      text-align: right;
    }

    .home-view .metric-row {
      grid-template-columns: repeat(6, minmax(86px, 1fr));
      gap: 12px;
    }

    .progress-card .donut {
      grid-row: span 5;
      margin: 2px auto 8px;
    }

    .progress-card .link-btn {
      justify-self: start;
      margin-top: 2px;
    }

    .membership-card {
      align-items: start;
    }

    .membership-card .panel-head small {
      color: #0f5eff;
      font-weight: 950;
    }

    .membership-quota-line {
      display: block;
      margin-top: -4px;
      color: #7a8aa2;
      font-size: 11px;
      font-weight: 800;
    }

    .membership-note {
      grid-column: 1 / -1;
      margin: 2px 0 0;
      padding: 10px 12px;
      border: 1px solid #dbeafe;
      border-radius: 10px;
      background: #f8fbff;
      color: #52637c;
      font-size: 12px;
      line-height: 1.7;
      font-weight: 750;
    }

    .membership-card .service-btn {
      grid-column: 1 / -1;
      margin-top: 2px;
    }

    .assistant-card,
    .assistant-mini {
      position: relative;
      overflow: hidden;
      min-height: 292px;
      padding: 20px 18px;
      border: 1px solid #dbe5f4;
      border-radius: 12px;
      background:
        linear-gradient(90deg, rgba(237, 245, 255, 0.98) 0 56%, rgba(225, 237, 255, 0.8) 76%, rgba(214, 229, 255, 0.98) 100%),
        #eef5ff;
    }

    .assistant-copy span {
      display: inline-grid;
      width: 30px;
      height: 30px;
      place-items: center;
      border-radius: 8px;
      background: #0f5eff;
      color: #fff;
      font-weight: 950;
    }

    .robot-art {
      position: absolute;
      right: -8px;
      top: 58px;
      bottom: 42px;
      width: 170px;
      background: url('/company-assets/robot-only.png') center / contain no-repeat;
      opacity: 1;
      pointer-events: none;
    }

    .assistant-card ul {
      position: relative;
      z-index: 1;
      display: grid;
      gap: 10px;
      width: min(292px, 74%);
      margin: 18px 0;
      padding: 0;
      list-style: none;
    }

    .assistant-card li {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 42px;
      padding: 10px 12px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.9);
      color: #40516f;
      font-weight: 850;
      box-shadow: 0 8px 18px rgba(31, 94, 255, 0.06);
    }

    .assistant-card li i {
      display: grid;
      width: 22px;
      height: 22px;
      flex: 0 0 auto;
      place-items: center;
      border-radius: 6px;
      background: #0f5eff;
      color: #fff;
      font-size: 12px;
      font-style: normal;
    }

    .assistant-card button,
    .assistant-mini button {
      position: relative;
      z-index: 2;
      width: 100%;
    }

    .banner-panel,
    .campus-banner,
    .hunt-title,
    .search-panel {
      margin-bottom: 16px;
      padding: 24px;
    }

    .banner-panel {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 148px;
      background:
        radial-gradient(circle at 80% 20%, rgba(31, 94, 255, 0.2), transparent 22%),
        linear-gradient(100deg, #fff 0 52%, #eaf3ff);
    }

    .publish-banner {
      background:
        linear-gradient(90deg, rgba(255, 255, 255, 0.96) 0 45%, rgba(255, 255, 255, 0.48) 68%),
        url('/company-assets/ref-publish-banner.png') center right / cover no-repeat;
    }

    .publish-banner i {
      display: block;
      width: 250px;
      height: 120px;
      border-radius: 18px;
      background: transparent;
    }

    .requirement-publish {
      padding-bottom: 18px;
    }

    .requirement-publish .publish-banner {
      position: relative;
      min-height: 142px;
      overflow: hidden;
      padding: 22px 28px;
      border: 1px solid #dce8fb;
      border-radius: 16px;
      background:
        linear-gradient(92deg, rgba(255, 255, 255, 0.98) 0 47%, rgba(247, 251, 255, 0.68) 68%, rgba(237, 245, 255, 0.52)),
        radial-gradient(circle at 72% 28%, rgba(23, 105, 255, 0.14), transparent 26%),
        #f7fbff;
    }

    .publish-banner-copy {
      position: relative;
      z-index: 2;
      display: grid;
      gap: 8px;
      max-width: 560px;
    }

    .publish-banner-copy span {
      color: #1769ff;
      font-size: 13px;
      font-weight: 900;
    }

    .publish-banner-copy h1 {
      margin: 0;
      color: #101828;
      font-size: 32px;
      line-height: 1.15;
      font-weight: 950;
    }

    .publish-banner-copy p {
      margin: 0;
      color: #344054;
      font-size: 15px;
      font-weight: 650;
    }

    .publish-banner-meta {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-top: 4px;
    }

    .publish-banner-meta em {
      display: inline-flex;
      min-height: 26px;
      align-items: center;
      padding: 0 10px;
      border: 1px solid #d7e6ff;
      border-radius: 999px;
      background: #f5f9ff;
      color: #4b5f7c;
      font-size: 12px;
      font-style: normal;
      font-weight: 850;
    }

    .publish-hero-art {
      position: absolute;
      right: 20px;
      top: 50%;
      width: min(36%, 360px);
      height: 150px;
      background: url('/company-assets/publish-requirements-hero.png') center / contain no-repeat;
      opacity: 0.98;
      pointer-events: none;
      transform: translateY(-50%);
    }

    .requirement-publish .publish-stepper {
      position: sticky;
      top: 0;
      z-index: 4;
      gap: 0;
      padding: 14px 18px;
      border: 1px solid #dce5f2;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.96);
      box-shadow: 0 10px 28px rgba(31, 94, 255, 0.05);
    }

    .requirement-publish .publish-stepper button {
      position: relative;
      grid-template-columns: 34px minmax(0, 1fr);
      min-height: 62px;
      padding: 8px 10px;
      border-radius: 10px;
      cursor: pointer;
    }

    .requirement-publish .publish-stepper button::after {
      position: absolute;
      right: -2px;
      top: 24px;
      width: 18px;
      height: 1px;
      content: "";
      background: #d8e2f1;
    }

    .requirement-publish .publish-stepper button:last-child::after {
      display: none;
    }

    .requirement-publish .publish-stepper strong {
      position: relative;
      z-index: 1;
      width: 30px;
      height: 30px;
      background: #edf2f8;
      color: #8b98aa;
      font-size: 13px;
    }

    .requirement-publish .publish-stepper span {
      color: #344054;
      font-size: 14px;
      font-weight: 900;
    }

    .requirement-publish .publish-stepper small {
      color: #7b8ca6;
      font-size: 11px;
      font-weight: 760;
      line-height: 1.2;
    }

    .requirement-publish .publish-stepper button.completed strong {
      background: #1769ff;
      color: #fff;
    }

    .requirement-publish .publish-stepper button.line-completed::after {
      background: #1769ff;
    }

    .requirement-publish .publish-stepper button.active {
      background: #f6f9ff;
      box-shadow: 0 8px 20px rgba(23, 105, 255, 0.08);
    }

    .requirement-publish .publish-stepper button.active::before {
      position: absolute;
      left: 52px;
      bottom: 6px;
      width: 32px;
      height: 3px;
      border-radius: 99px;
      content: "";
      background: #1769ff;
    }

    .requirement-publish .publish-stepper button.active strong {
      background: #1769ff;
      color: #fff;
      box-shadow: 0 8px 18px rgba(23, 105, 255, 0.24);
    }

    .requirement-publish .publish-stepper button.active span {
      color: #1769ff;
    }

    .requirement-publish .publish-stepper button.todo strong {
      background: #f1f4f9;
      color: #98a2b3;
    }

    .requirement-publish .publish-stepper button.todo span,
    .requirement-publish .publish-stepper button.todo small {
      color: #98a2b3;
    }

    .requirement-publish .publish-stepper button.has-error strong::after {
      position: absolute;
      right: -1px;
      top: -1px;
      width: 8px;
      height: 8px;
      border: 2px solid #fff;
      border-radius: 50%;
      content: "";
      background: #f04438;
    }

    .requirement-publish .publish-stepper button.has-error:not(.completed) span {
      color: #d92d20;
    }

    .requirement-layout {
      grid-template-columns: minmax(0, 1fr) 360px;
      gap: 22px;
      align-items: start;
    }

    .requirement-form {
      display: grid;
      gap: 16px;
      padding: 0;
      border: 0;
      background: transparent;
      box-shadow: none;
    }

    .requirement-heading,
    .requirement-card,
    .attractiveness-panel {
      border: 1px solid #dce5f2;
      border-radius: 16px;
      background: rgba(255, 255, 255, 0.98);
      box-shadow: 0 10px 28px rgba(31, 94, 255, 0.05);
    }

    .requirement-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 20px 22px;
    }

    .requirement-heading small {
      color: #1769ff;
      font-weight: 900;
    }

    .requirement-heading h2 {
      margin: 5px 0 6px;
      color: #101828;
      font-size: 24px;
      font-weight: 950;
    }

    .requirement-heading p,
    .requirement-card header p {
      margin: 0;
      color: #667085;
      font-size: 13px;
      font-weight: 650;
    }

    .requirement-card {
      display: grid;
      gap: 18px;
      padding: 22px;
      transition:
        border-color 0.25s ease,
        background 0.25s ease,
        box-shadow 0.25s ease;
    }

    .requirement-card > header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 14px;
      padding-bottom: 14px;
      border-bottom: 1px solid #edf2f7;
    }

    .requirement-card h3 {
      margin: 0 0 6px;
      color: #111827;
      font-size: 18px;
      font-weight: 950;
    }

    .requirement-card > header > span {
      flex: 0 0 auto;
      padding: 4px 10px;
      border-radius: 999px;
      background: #eef4ff;
      color: #1769ff;
      font-size: 12px;
      font-weight: 900;
    }

    .field-block {
      position: relative;
      display: grid;
      gap: 10px;
      color: #253858;
      font-size: 14px;
      font-weight: 900;
    }

    .field-block > span {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .field-block.required > span::before {
      color: #f04438;
      content: "*";
      font-weight: 950;
    }

    .field-block.optional small {
      color: #8a98ad;
      font-size: 12px;
      font-weight: 760;
    }

    .segmented-options,
    .tag-picker,
    .selected-tags,
    .level-options {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .segmented-options button,
    .tag-picker button,
    .level-options button,
    .tag-chip {
      min-height: 34px;
      padding: 0 12px;
      border: 1px solid #dce5f2;
      border-radius: 999px;
      background: #fff;
      color: #4f627d;
      font-size: 13px;
      font-weight: 850;
      cursor: pointer;
      transition:
        border-color 0.18s ease,
        background 0.18s ease,
        color 0.18s ease,
        box-shadow 0.18s ease;
    }

    .segmented-options button.active,
    .tag-picker button.selected,
    .level-options button.active {
      border-color: #1769ff;
      background: #eef4ff;
      color: #1769ff;
      box-shadow: 0 6px 16px rgba(23, 105, 255, 0.12);
    }

    .tag-picker.bonus button.selected,
    .tag-chip.bonus-skill {
      border-color: #c8d3ff;
      background: #f2f4ff;
      color: #3444a3;
    }

    .tag-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      width: fit-content;
      border-color: #b9d4ff;
      background: #eef4ff;
      color: #1769ff;
    }

    .tag-chip b {
      color: inherit;
      font-size: 14px;
      line-height: 1;
    }

    .tag-chip.required-skill {
      border-color: #a7c7ff;
      background: #eef4ff;
      color: #1769ff;
    }

    .field-block input,
    .field-block textarea,
    .field-block select,
    .language-control select {
      border-radius: 10px;
      border-color: #dce5f2;
      color: #253858;
      font-weight: 650;
    }

    .skill-level-list {
      display: grid;
      gap: 10px;
    }

    .skill-row {
      display: grid;
      grid-template-columns: minmax(86px, 0.5fr) minmax(0, 1.8fr);
      gap: 12px;
      align-items: center;
      padding: 10px 12px;
      border: 1px solid #e6edf7;
      border-radius: 12px;
      background: #fbfdff;
    }

    .skill-row strong {
      color: #1d2b46;
      font-size: 13px;
      font-weight: 950;
    }

    .language-control {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr) auto;
      gap: 10px;
    }

    .char-counter {
      position: absolute;
      right: 12px;
      bottom: 9px;
      color: #8a98ad;
      font-size: 12px;
      font-weight: 760;
    }

    .field-highlight {
      border-color: #1769ff !important;
      background: #f7fbff !important;
      box-shadow: 0 0 0 4px rgba(23, 105, 255, 0.1) !important;
    }

    .publish-action-bar {
      position: sticky;
      bottom: 0;
      z-index: 3;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 12px;
      margin-top: 2px;
      padding: 14px 18px;
      border: 1px solid #dce5f2;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.96);
      box-shadow: 0 -10px 24px rgba(15, 23, 42, 0.05);
    }

    .publish-action-bar span {
      margin-right: auto;
      color: #667085;
      font-size: 13px;
      font-weight: 760;
    }

    .text-btn {
      border: 0;
      background: transparent;
      color: #4f627d;
      font-weight: 900;
      cursor: pointer;
    }

    .ghost-btn.compact {
      min-height: 34px;
      padding: 0 12px;
      font-size: 13px;
    }

    .attractiveness-panel {
      position: sticky;
      top: 94px;
      overflow: hidden;
      padding: 20px;
    }

    .diagnosis-watermark {
      position: absolute;
      right: -44px;
      top: -36px;
      width: 190px;
      height: 190px;
      background: url('/company-assets/requirements-ai-watermark.png') center / contain no-repeat;
      opacity: 0.12;
      pointer-events: none;
    }

    .attractiveness-panel > *:not(.diagnosis-watermark) {
      position: relative;
      z-index: 1;
    }

    .score-summary {
      display: grid;
      grid-template-columns: 136px minmax(0, 1fr);
      gap: 16px;
      align-items: center;
      margin: 16px 0;
    }

    .score-ring {
      width: 134px;
      height: 134px;
      margin: 0;
    }

    .score-ring strong {
      color: #1769ff;
      font-size: 34px;
    }

    .score-facts {
      display: grid;
      gap: 8px;
      color: #667085;
      font-size: 13px;
      font-weight: 760;
    }

    .score-facts span {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 10px;
      border-radius: 10px;
      background: #f7faff;
    }

    .score-facts b {
      color: #1769ff;
    }

    .score-facts p {
      margin: 2px 0 0;
      color: #12b76a;
      font-weight: 900;
    }

    .diagnosis-metrics {
      display: grid;
      gap: 10px;
      padding: 12px 0 4px;
    }

    .attractiveness-panel .progress-row {
      grid-template-columns: 82px minmax(0, 1fr) 42px;
      gap: 8px;
      color: #4b5f7c;
      font-size: 12px;
    }

    .attractiveness-panel .progress-row i {
      height: 6px;
      background: #eef2f7;
    }

    .attractiveness-panel h3 {
      margin: 18px 0 8px;
    }

    .attractiveness-panel .advice-row {
      display: grid;
      width: 100%;
      gap: 10px;
      padding: 12px;
      border: 1px solid #e5edf8;
      border-radius: 12px;
      background: #fbfdff;
      text-align: left;
      cursor: pointer;
    }

    .attractiveness-panel .advice-row span b {
      margin-top: 3px;
      color: #12b76a;
      font-size: 12px;
      font-weight: 950;
    }

    .publish-banner-meta em.saving {
      color: #1769ff;
    }

    .publish-banner-meta em.error {
      border-color: #ffd4ce;
      background: #fff5f3;
      color: #d92d20;
    }

    .publish-section-card {
      scroll-margin-top: 118px;
      border: 1px solid #dce5f2;
      border-radius: 16px;
      background: rgba(255, 255, 255, 0.98);
      box-shadow: 0 10px 28px rgba(31, 94, 255, 0.05);
      transition:
        border-color 0.24s ease,
        box-shadow 0.24s ease,
        background 0.24s ease;
    }

    .publish-section-card.active {
      border-color: #b8d2ff;
      background: #fbfdff;
      box-shadow: 0 14px 34px rgba(23, 105, 255, 0.09);
    }

    .publish-section-heading {
      border: 0;
      border-bottom: 1px solid #edf2f7;
      border-radius: 16px 16px 0 0;
      box-shadow: none;
    }

    .section-progress-pill {
      display: flex;
      min-width: 112px;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 999px;
      background: #eef4ff;
      color: #1769ff;
      font-size: 12px;
      font-weight: 900;
    }

    .section-progress-pill strong {
      color: #101828;
    }

    .publish-field-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 18px;
      padding: 22px;
    }

    .publish-field.full {
      grid-column: 1 / -1;
    }

    .publish-field {
      padding: 12px;
      border: 1px solid transparent;
      border-radius: 12px;
      background: #fff;
    }

    .publish-field.field-missing {
      background: #fffdfc;
    }

    .publish-field.field-done {
      border-color: #d9f3e6;
      background: #fbfffd;
    }

    .publish-field textarea {
      padding-bottom: 28px;
    }

    .field-check {
      position: absolute;
      right: 12px;
      top: 12px;
      display: grid;
      width: 20px;
      height: 20px;
      place-items: center;
      border-radius: 50%;
      background: #12b76a;
      color: #fff;
      font-size: 12px;
      line-height: 1;
    }

    .field-error,
    .field-hint {
      color: #98a2b3;
      font-size: 12px;
      font-weight: 760;
    }

    .field-error {
      color: #d92d20;
    }

    .input-with-suffix {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      border: 1px solid #dce5f2;
      border-radius: 10px;
      background: #fff;
    }

    .input-with-suffix:focus-within {
      border-color: #93b6ff;
      box-shadow: 0 0 0 4px rgba(31, 94, 255, 0.1);
    }

    .input-with-suffix input {
      border: 0;
      box-shadow: none !important;
    }

    .input-with-suffix em {
      padding-right: 12px;
      color: #667085;
      font-style: normal;
      font-weight: 850;
    }

    .toggle-control {
      display: inline-flex;
      width: fit-content;
      min-height: 38px;
      align-items: center;
      gap: 9px;
      padding: 0 12px;
      border: 1px solid #dce5f2;
      border-radius: 999px;
      background: #fff;
      color: #667085;
      font-weight: 900;
      cursor: pointer;
    }

    .toggle-control i {
      position: relative;
      width: 34px;
      height: 18px;
      border-radius: 999px;
      background: #d8e2f1;
      transition: background 0.22s ease;
    }

    .toggle-control i::after {
      position: absolute;
      left: 2px;
      top: 2px;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      content: "";
      background: #fff;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.16);
      transition: transform 0.22s ease;
    }

    .toggle-control.on {
      border-color: #b8d2ff;
      background: #f4f8ff;
      color: #1769ff;
    }

    .toggle-control.on i {
      background: #1769ff;
    }

    .toggle-control.on i::after {
      transform: translateX(16px);
    }

    .upload-picker {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }

    .upload-picker button {
      display: grid;
      min-height: 74px;
      place-items: center;
      gap: 6px;
      border: 1px dashed #bfd2f2;
      border-radius: 12px;
      background: #fbfdff;
      color: #52637c;
      font-weight: 900;
      cursor: pointer;
    }

    .upload-picker button.selected {
      border-style: solid;
      border-color: #1769ff;
      background: #eef4ff;
      color: #1769ff;
    }

    .upload-picker i {
      width: 20px;
      height: 20px;
      border-radius: 6px;
      background: currentColor;
      -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M5 20h14v-2H5v2ZM11 4h2v8l3-3 1.4 1.4L12 15.8l-5.4-5.4L8 9l3 3V4Z'/%3E%3C/svg%3E") center / contain no-repeat;
      mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M5 20h14v-2H5v2ZM11 4h2v8l3-3 1.4 1.4L12 15.8l-5.4-5.4L8 9l3 3V4Z'/%3E%3C/svg%3E") center / contain no-repeat;
    }

    .section-warning {
      margin: 0 22px 18px;
      padding: 10px 12px;
      border: 1px solid #ffd4ce;
      border-radius: 10px;
      background: #fff5f3;
      color: #d92d20;
      font-size: 13px;
      font-weight: 850;
    }

    .section-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding: 0 22px 22px;
    }

    .primary-btn.compact {
      min-height: 34px;
      padding: 0 14px;
      font-size: 13px;
    }

    .primary-btn:disabled {
      cursor: wait;
      opacity: 0.72;
    }

    .score-delta-tip {
      margin: 8px 0 2px;
      padding: 8px 10px;
      border: 1px solid #d9f3e6;
      border-radius: 10px;
      background: #f0fff7;
      color: #079455;
      font-size: 12px;
      font-weight: 900;
      animation: publishFade 0.24s ease;
    }

    @keyframes publishFade {
      from {
        opacity: 0;
        transform: translateY(-4px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .hint-box.success {
      border-color: #d9f3e6;
      background: #f0fff7;
      color: #079455;
      font-weight: 900;
    }

    .publish-modal-backdrop,
    .preview-drawer-backdrop {
      position: fixed;
      inset: 0;
      z-index: 50;
      display: grid;
      background: rgba(15, 23, 42, 0.34);
      backdrop-filter: blur(3px);
    }

    .publish-modal-backdrop {
      place-items: center;
      padding: 22px;
    }

    .publish-modal,
    .preview-drawer {
      border: 1px solid #dbe5f4;
      background: #fff;
      box-shadow: 0 24px 60px rgba(15, 23, 42, 0.22);
    }

    .publish-modal {
      display: grid;
      width: min(560px, 100%);
      gap: 14px;
      padding: 22px;
      border-radius: 16px;
    }

    .publish-modal.compact-modal {
      width: min(460px, 100%);
    }

    .upgrade-modal {
      width: min(860px, 100%);
      gap: 18px;
      padding: 24px;
      border-radius: 18px;
    }

    .upgrade-modal header p {
      margin-top: 4px;
    }

    .upgrade-modal header button:disabled {
      cursor: not-allowed;
      opacity: 0.55;
    }

    .upgrade-modal-layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(300px, 0.95fr);
      gap: 16px;
    }

    .upgrade-plan-list {
      display: grid;
      gap: 12px;
    }

    .upgrade-plan-card {
      position: relative;
      display: grid;
      gap: 8px;
      min-height: 146px;
      padding: 18px;
      border: 1px solid #dbe5f4;
      border-radius: 12px;
      background: #fff;
      color: #13213a;
      text-align: left;
      cursor: pointer;
      transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease, background .18s ease;
    }

    .upgrade-plan-card:hover,
    .upgrade-plan-card.selected {
      border-color: #7fb0ff;
      background: #f5f9ff;
      box-shadow: 0 18px 34px rgba(31, 94, 255, 0.12);
      transform: translateY(-2px);
    }

    .upgrade-plan-card span {
      color: #101828;
      font-size: 16px;
      font-weight: 950;
    }

    .upgrade-plan-card strong {
      color: #0f5eff;
      font-size: 26px;
      font-weight: 950;
      line-height: 1.1;
    }

    .upgrade-plan-card small {
      color: #667891;
      font-weight: 750;
    }

    .upgrade-plan-card em {
      position: absolute;
      top: 14px;
      right: 14px;
      padding: 4px 9px;
      border-radius: 999px;
      background: #0f5eff;
      color: #fff;
      font-size: 12px;
      font-style: normal;
      font-weight: 950;
    }

    .upgrade-plan-detail {
      display: grid;
      align-content: start;
      gap: 14px;
      padding: 20px;
      border: 1px solid #dbe8ff;
      border-radius: 14px;
      background: linear-gradient(180deg, #f8fbff, #fff);
    }

    .detail-badge {
      width: fit-content;
      padding: 5px 10px;
      border-radius: 999px;
      background: #dbeafe;
      color: #0f5eff;
      font-size: 12px;
      font-weight: 950;
    }

    .upgrade-plan-detail h3 {
      margin: 0;
      color: #101828;
      font-size: 18px;
      font-weight: 950;
    }

    .upgrade-plan-detail ul {
      display: grid;
      gap: 10px;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .upgrade-plan-detail li {
      display: flex;
      align-items: center;
      gap: 9px;
      color: #40516f;
      font-weight: 850;
    }

    .upgrade-plan-detail li::before {
      display: grid;
      width: 19px;
      height: 19px;
      place-items: center;
      border-radius: 50%;
      background: #eaf2ff;
      color: #0f5eff;
      content: "✓";
      font-size: 12px;
      font-weight: 950;
    }

    .pay-summary {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      margin-top: 6px;
      padding-top: 14px;
      border-top: 1px solid #e5edf8;
    }

    .pay-summary span,
    .wechat-summary span {
      color: #667891;
      font-weight: 850;
    }

    .pay-summary strong,
    .wechat-summary strong {
      color: #0f172a;
      font-size: 28px;
      font-weight: 950;
    }

    .wechat-pay-btn {
      min-height: 42px;
      border: 1px solid #16a34a;
      border-radius: 9px;
      background: #16a34a;
      color: #fff;
      font-weight: 950;
      cursor: pointer;
      box-shadow: 0 14px 28px rgba(22, 163, 74, 0.18);
      transition: transform .18s ease, background .18s ease, border-color .18s ease, box-shadow .18s ease, opacity .18s ease;
    }

    .wechat-pay-btn:hover:not(:disabled) {
      border-color: #11843b;
      background: #11843b;
      box-shadow: 0 16px 30px rgba(22, 163, 74, 0.24);
      transform: translateY(-1px);
    }

    .wechat-pay-btn:disabled {
      cursor: not-allowed;
      opacity: 0.6;
      box-shadow: none;
    }

    .wechat-panel {
      display: grid;
      justify-items: center;
      gap: 16px;
      padding: 8px 0 2px;
      text-align: center;
    }

    .wechat-summary {
      display: grid;
      justify-items: center;
      gap: 4px;
    }

    .wechat-summary em {
      color: #52637c;
      font-style: normal;
      font-weight: 850;
    }

    .mock-qr {
      position: relative;
      display: grid;
      width: 208px;
      height: 208px;
      place-items: center;
      border: 10px solid #fff;
      border-radius: 18px;
      background:
        linear-gradient(90deg, rgba(15, 23, 42, 0.9) 10px, transparent 10px) 0 0 / 26px 26px,
        linear-gradient(rgba(15, 23, 42, 0.9) 10px, transparent 10px) 0 0 / 26px 26px,
        linear-gradient(135deg, #ecfdf3, #dff8e8);
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.16);
    }

    .mock-qr::before,
    .mock-qr::after {
      position: absolute;
      width: 48px;
      height: 48px;
      border: 8px solid #0f172a;
      border-radius: 8px;
      content: "";
    }

    .mock-qr::before {
      top: 18px;
      left: 18px;
    }

    .mock-qr::after {
      right: 18px;
      bottom: 18px;
    }

    .mock-qr i {
      z-index: 1;
      display: grid;
      width: 56px;
      height: 56px;
      place-items: center;
      border-radius: 50%;
      background: #16a34a;
      color: #fff;
      font-size: 28px;
      font-style: normal;
      font-weight: 950;
      box-shadow: 0 10px 24px rgba(22, 163, 74, 0.28);
    }

    .wechat-panel .modal-actions {
      justify-content: center;
      width: 100%;
    }

    .wechat-panel .modal-actions button {
      min-width: 148px;
    }

    .upgrade-success-state {
      display: grid;
      justify-items: center;
      gap: 12px;
      padding: 28px 0 22px;
      text-align: center;
    }

    .upgrade-success-state span {
      display: grid;
      width: 64px;
      height: 64px;
      place-items: center;
      border-radius: 50%;
      background: #dcfce7;
      color: #16a34a;
      font-size: 34px;
      font-weight: 950;
    }

    .upgrade-success-state h2 {
      margin: 0;
      color: #101828;
      font-size: 24px;
      font-weight: 950;
    }

    .publish-modal header,
    .preview-drawer header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
    }

    .publish-modal h2,
    .preview-drawer h2 {
      margin: 0;
      color: #101828;
      font-size: 20px;
      font-weight: 950;
    }

    .publish-modal p,
    .preview-drawer p {
      margin: 0;
      color: #52637c;
      line-height: 1.8;
      font-weight: 650;
    }

    .publish-modal header button,
    .preview-drawer header button {
      width: 34px;
      height: 34px;
      border: 0;
      border-radius: 50%;
      background: #f2f5fa;
      color: #344054;
      font-size: 18px;
      cursor: pointer;
    }

    .score-weight-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .score-weight-grid span {
      display: flex;
      justify-content: space-between;
      padding: 10px 12px;
      border-radius: 10px;
      background: #f7faff;
      color: #40516f;
      font-weight: 850;
    }

    .score-weight-grid b {
      color: #1769ff;
    }

    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 4px;
    }

    .preview-drawer-backdrop {
      justify-items: end;
    }

    .preview-drawer {
      display: grid;
      width: min(480px, calc(100vw - 28px));
      max-height: 100vh;
      gap: 16px;
      overflow: auto;
      padding: 24px;
      border-radius: 16px 0 0 16px;
      animation: drawerIn 0.24s ease;
    }

    @keyframes drawerIn {
      from {
        transform: translateX(32px);
      }
      to {
        transform: translateX(0);
      }
    }

    .preview-drawer small {
      color: #1769ff;
      font-weight: 900;
    }

    .student-job-card {
      display: grid;
      gap: 10px;
      padding: 16px;
      border: 1px solid #dbe5f4;
      border-radius: 14px;
      background: #f8fbff;
    }

    .student-job-card span,
    .student-job-card em {
      width: fit-content;
      padding: 4px 8px;
      border-radius: 999px;
      background: #eef4ff;
      color: #1769ff;
      font-size: 12px;
      font-style: normal;
      font-weight: 900;
    }

    .student-job-card h3 {
      margin: 0;
      color: #101828;
      font-size: 22px;
      font-weight: 950;
    }

    .student-job-card div {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .student-job-card button {
      min-height: 40px;
      border: 0;
      border-radius: 10px;
      background: #1769ff;
      color: #fff;
      font-weight: 950;
    }

    .preview-detail {
      display: grid;
      gap: 8px;
    }

    .preview-detail h3 {
      margin: 8px 0 0;
      color: #101828;
      font-size: 15px;
      font-weight: 950;
    }

    .stepper-card {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 8px;
      margin-bottom: 16px;
      padding: 14px;
    }

    .stepper-card button {
      display: grid;
      grid-template-columns: 34px 1fr;
      gap: 5px 8px;
      align-items: center;
      border: 0;
      border-radius: 10px;
      background: transparent;
      color: #63748d;
      text-align: left;
    }

    .stepper-card strong {
      display: grid;
      width: 28px;
      height: 28px;
      place-items: center;
      border-radius: 50%;
      background: #e5eaf2;
      color: #6b7280;
    }

    .stepper-card small {
      grid-column: 2;
      color: #8491a6;
      font-size: 11px;
    }

    .stepper-card button.active strong {
      background: #0f5eff;
      color: #fff;
    }

    .stepper-card button.active span {
      color: #0f5eff;
      font-weight: 950;
    }

    .publish-layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 398px;
      gap: 16px;
      align-items: start;
    }

    .form-panel,
    .diagnosis-card {
      padding: 22px;
    }

    .form-grid,
    .filter-matrix {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }

    label {
      display: grid;
      gap: 7px;
      color: #1f2a44;
      font-weight: 850;
    }

    input,
    select,
    textarea {
      min-height: 42px;
      padding: 9px 12px;
      border: 1px solid #dbe5f4;
      border-radius: 8px;
      background: #fff;
      color: #13213a;
      outline: 0;
    }

    input:focus,
    select:focus,
    textarea:focus {
      border-color: #93b6ff;
      box-shadow: 0 0 0 4px rgba(31, 94, 255, 0.1);
    }

    textarea {
      min-height: 104px;
      resize: vertical;
    }

    .salary-control,
    .headcount-control {
      display: grid;
      align-items: center;
      gap: 8px;
    }

    .salary-control {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 92px;
    }

    .salary-control input,
    .salary-control select {
      min-width: 0;
    }

    .headcount-control {
      grid-template-columns: 40px minmax(54px, 72px) 40px auto;
      justify-content: start;
    }

    .headcount-control button {
      min-height: 42px;
      border: 1px solid #dbe5f4;
      border-radius: 8px;
      background: #f8fbff;
      color: #41526e;
      font-size: 18px;
      font-weight: 950;
    }

    .headcount-control input {
      padding-inline: 6px;
      text-align: center;
    }

    .headcount-control em {
      color: #1f2a44;
      font-style: normal;
      font-weight: 850;
    }

    .wide-field {
      position: relative;
      margin-top: 16px;
    }

    .wide-field small {
      position: absolute;
      right: 12px;
      bottom: 8px;
      color: #8491a6;
    }

    .tag-cloud {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 13px 0 18px;
    }

    .tag-cloud button {
      min-height: 28px;
      padding: 0 10px;
      border: 0;
      border-radius: 99px;
      background: #f0f5ff;
      color: #42526e;
      font-weight: 800;
    }

    .diagnosis-card h3 {
      color: #101828;
      font-size: 15px;
      font-weight: 950;
    }

    .advice-row {
      grid-template-columns: 36px 1fr auto;
      align-items: center;
      margin-top: 10px;
      border: 0;
      border-radius: 10px;
      background: #f7faff;
    }

    .advice-row span {
      display: grid;
      color: #253858;
      font-weight: 900;
    }

    .advice-row small {
      color: #71809a;
      font-weight: 750;
    }

    .advice-row em {
      color: #0f5eff;
      font-style: normal;
      font-weight: 900;
    }

    .diagnosis-card .advice-row {
      grid-template-columns: 42px 1fr auto;
      min-height: 52px;
    }

    .diagnosis-card .advice-row i {
      position: relative;
      display: grid;
      width: 32px;
      height: 32px;
      place-items: center;
      border-radius: 50%;
      background: #eaf2ff;
      color: #0f5eff;
      font-size: 0;
      font-style: normal;
    }

    .diagnosis-card .advice-row i::before {
      width: 18px;
      height: 18px;
      content: "";
      background: currentColor;
      -webkit-mask: var(--advice-icon) center / contain no-repeat;
      mask: var(--advice-icon) center / contain no-repeat;
    }

    .diagnosis-card .advice-row:nth-of-type(1) i {
      --advice-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3Zm-1 13.6-3.4-3.4L9 10.8l2 2 4.5-4.5 1.4 1.4-5.9 5.9Z'/%3E%3C/svg%3E");
    }

    .diagnosis-card .advice-row:nth-of-type(2) i {
      --advice-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M11 2h2v4h-2V2Zm0 16h2v4h-2v-4ZM2 11h4v2H2v-2Zm16 0h4v2h-4v-2ZM5.6 4.2 8.4 7 7 8.4 4.2 5.6l1.4-1.4Zm11 11.4 2.8 2.8-1.4 1.4-2.8-2.8 1.4-1.4Zm2.8-10-2.8 2.8L15.2 7 18 4.2l1.4 1.4ZM8.4 17 5.6 19.8l-1.4-1.4L7 15.6 8.4 17ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z'/%3E%3C/svg%3E");
    }

    .diagnosis-card .advice-row:nth-of-type(3) i {
      --advice-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M4 19h16v2H4v-2Zm2-8h3v6H6v-6Zm5 3h3v3h-3v-3Zm5-9h3v12h-3V5Zm-9 2 4 4 7-7 1.5 1.5L11 14 5.5 8.5 7 7Z'/%3E%3C/svg%3E");
    }

    .diagnosis-card .advice-row:nth-of-type(4) i {
      --advice-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='m12 2 2.8 6 6.2.8-4.6 4.5 1.2 6.4L12 16.5 6.4 19.7l1.2-6.4L3 8.8 9.2 8 12 2Z'/%3E%3C/svg%3E");
    }

    .hint-box {
      margin-top: 16px !important;
      padding: 14px;
      border: 1px solid #dbe5f4;
      border-radius: 10px;
      background: #fbfdff;
    }

    .view-title {
      margin-bottom: 16px;
    }

    .table-panel {
      overflow: auto;
      background: #fff;
    }

    .status-tabs,
    .result-tabs {
      display: flex;
      gap: 24px;
      margin-bottom: 14px;
      overflow-x: auto;
      border-bottom: 1px solid #e8eef7;
    }

    .status-tabs button,
    .result-tabs button {
      position: relative;
      min-height: 42px;
      flex: 0 0 auto;
      border: 0;
      background: transparent;
      color: #36465f;
      font-weight: 900;
    }

    .status-tabs button.active,
    .result-tabs .active {
      color: #0f5eff;
    }

    .status-tabs button.active::after,
    .result-tabs .active::after {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 3px;
      content: "";
      border-radius: 99px;
      background: #0f5eff;
    }

    .status-tabs em {
      margin-left: 4px;
      padding: 1px 6px;
      border-radius: 99px;
      background: #f10f2f;
      color: #fff;
      font-size: 11px;
      font-style: normal;
    }

    .filter-row {
      display: grid;
      grid-template-columns: 160px 160px minmax(220px, 1fr) auto;
      gap: 12px;
      margin-bottom: 16px;
    }

    .table-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin: 6px 0 10px;
      color: #273a5b;
      font-size: 13px;
      font-weight: 900;
    }

    .table-toolbar div {
      display: flex;
      gap: 10px;
    }

    .soft-btn {
      min-height: 34px;
      padding: 0 14px;
      border: 1px solid #dbe5f4;
      border-radius: 8px;
      background: #fff;
      color: #40516f;
      font-size: 13px;
      font-weight: 900;
      box-shadow: none;
    }

    .soft-btn.export {
      color: #0f5eff;
    }

    .filter-row button {
      min-height: 42px;
      padding: 0 16px;
      border: 1px solid #0f5eff;
      border-radius: 8px;
      background: #0f5eff;
      color: #fff;
      font-weight: 900;
    }

    .candidate-cell {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .candidate-cell .avatar {
      width: 46px;
      height: 46px;
      flex: 0 0 46px;
      box-shadow: 0 4px 12px rgba(31, 94, 255, 0.08), inset 0 0 0 1px #dbe7ff;
    }

    .candidate-cell strong {
      display: block;
    }

    .candidate-cell em {
      padding: 2px 6px;
      border-radius: 5px;
      background: #eaf2ff;
      color: #0f5eff;
      font-size: 12px;
      font-style: normal;
    }

    .talent-actions button,
    .invite-table button,
    .road-table button {
      min-height: 34px;
      border: 1px solid #dbe5f4;
      border-radius: 8px;
      background: #fff;
      color: #0f5eff;
      font-size: 10px;
      font-weight: 850;
      line-height: 1.15;
      word-break: keep-all;
    }

    .table-pagination {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 12px;
      padding-top: 14px;
      border-top: 1px solid #edf2f8;
      color: #667891;
      font-size: 13px;
      font-weight: 800;
    }

    .cadre-pagination {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      min-width: 900px;
      padding: 14px 16px;
      color: #667891;
      font-size: 13px;
      font-weight: 800;
    }

    .cadre-pagination > span {
      margin-right: auto;
    }

    .cadre-pagination label {
      display: flex;
      align-items: center;
    }

    .cadre-pagination select {
      width: 90px;
      min-height: 30px;
      padding: 4px 6px;
      border-radius: 8px;
      font-size: 12px;
    }

    .cadre-pagination .pager {
      gap: 4px;
    }

    .pager {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .pager button {
      min-width: 30px;
      height: 30px;
      border: 1px solid #dbe5f4;
      border-radius: 8px;
      background: #fff;
      color: #40516f;
      font-weight: 900;
    }

    .pager button.active {
      border-color: #0f5eff;
      background: #0f5eff;
      color: #fff;
    }

    .pager em {
      color: #8491a6;
      font-style: normal;
    }

    .table-pagination label {
      display: flex;
      grid-auto-flow: column;
      align-items: center;
      gap: 6px;
      color: #667891;
      font-size: 13px;
      font-weight: 800;
    }

    .table-pagination select {
      width: 102px;
      min-height: 30px;
      padding: 4px 8px;
      border-radius: 8px;
      font-size: 12px;
    }

    .jump-page input {
      width: 48px;
      min-height: 30px;
      padding: 4px 8px;
      text-align: center;
    }

    .compact {
      padding: 18px;
    }

    .insight-list {
      display: grid;
      gap: 10px;
      margin-top: 10px;
    }

    .insight-list p {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 0;
      border-bottom: 1px solid #edf2f8;
    }

    .insight-list strong {
      color: #101828;
      font-size: 16px;
    }

    .assistant-mini {
      min-height: 132px;
      padding: 18px 144px 18px 20px;
      background:
        radial-gradient(circle at 86% 66%, rgba(31, 94, 255, 0.16), transparent 25%),
        #fff;
    }

    .assistant-mini h2,
    .assistant-mini p,
    .assistant-mini button {
      position: relative;
      z-index: 1;
    }

    .assistant-mini button {
      width: min(150px, 100%);
      margin-top: 12px;
    }

    .mini-robot {
      position: absolute;
      right: 20px;
      bottom: 14px;
      width: 96px;
      height: 96px;
      background: url('/company-assets/robot-only.png') center / contain no-repeat;
      pointer-events: none;
    }

    .interview-entry h2 {
      margin: 0 0 14px;
      color: #101828;
      font-size: 18px;
      font-weight: 950;
    }

    .quick-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .quick-grid button {
      display: grid;
      grid-template-columns: 34px 1fr;
      gap: 2px 9px;
      min-height: 62px;
      padding: 10px;
      border: 1px solid #e0e8f5;
      border-radius: 10px;
      background: #fbfdff;
      color: #40516f;
      text-align: left;
    }

    .quick-grid i {
      grid-row: span 2;
      display: grid;
      width: 32px;
      height: 32px;
      place-items: center;
      border-radius: 9px;
      background: #eaf2ff;
      color: #0f5eff;
      font-style: normal;
      font-weight: 950;
    }

    .quick-grid strong {
      color: #1f2a44;
      font-size: 13px;
      font-weight: 950;
    }

    .quick-grid span {
      color: #71809a;
      font-size: 12px;
      font-weight: 750;
    }

    .search-panel {
      background: #fff;
      padding: 22px 24px;
    }

    .mega-search {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 92px 118px;
      overflow: hidden;
      border: 1px solid #93b6ff;
      border-radius: 8px;
      background: #fff;
    }

    .mega-search input {
      min-height: 48px;
      border: 0;
      box-shadow: none;
    }

    .mega-search .save-search {
      border-color: #dbe5f4;
      background: #fff;
      color: #0f5eff;
      box-shadow: none;
    }

    .filter-matrix {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px 18px;
      margin-top: 10px;
    }

    .filter-matrix label {
      gap: 6px;
      color: #1f2a44;
      font-size: 12px;
      font-weight: 950;
    }

    .filter-matrix select {
      min-height: 36px;
      font-size: 12px;
    }

    .filter-matrix > button {
      align-self: end;
      min-height: 36px;
    }

    .talent-radar {
      background: #fff;
      padding: 16px 22px 14px;
    }

    .talent-radar h1 {
      margin-bottom: 6px;
    }

    .talent-radar > p {
      display: none;
    }

    .talent-overview {
      display: none;
    }

    .result-tabs select {
      width: 140px;
      margin-left: auto;
      align-self: center;
    }

    .talent-row {
      display: grid;
      grid-template-columns: 76px 164px minmax(0, 1fr) 86px 138px;
      gap: 12px;
      align-items: center;
      padding: 11px 14px;
      border: 1px solid #dfe8f6;
      border-radius: 10px;
      background: #fff;
    }

    .identity h3 {
      margin: 0 0 2px;
      font-size: 17px;
    }

    .identity button {
      margin-top: 5px;
      border: 0;
      background: transparent;
      color: #0f5eff;
      font-weight: 900;
    }

    .talent-badges {
      display: flex;
      gap: 6px;
      margin-top: 5px;
      flex-wrap: wrap;
    }

    .talent-badges span {
      padding: 3px 8px;
      border-radius: 7px;
      background: #eff5ff;
      color: #0f5eff;
      font-size: 11px;
      font-weight: 900;
    }

    .talent-skill {
      display: grid;
      gap: 4px;
    }

    .talent-score strong {
      display: block;
      color: #0f5eff;
      font-size: 26px;
      font-weight: 950;
    }

    .talent-actions {
      display: grid;
      gap: 6px;
    }

    .talent-actions .primary-btn {
      font-size: 13px;
      box-shadow: none;
    }

    .strategy-row {
      grid-template-columns: 42px 1fr;
      margin-top: 10px;
      border: 0;
      border-radius: 10px;
      background: #f8fbff;
    }

    .strategy-row i {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: #edf4ff;
      color: #0f5eff;
    }

    .footnote {
      margin-top: 14px !important;
    }

    .campus-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background:
        linear-gradient(90deg, #fff 0 48%, rgba(219, 235, 255, 0.82)),
        linear-gradient(135deg, transparent 0 48%, rgba(31, 94, 255, 0.08) 48%);
    }

    .cadre-view .campus-banner {
      min-height: 152px;
      background:
        linear-gradient(90deg, rgba(255, 255, 255, 0.98) 0 46%, rgba(255, 255, 255, 0.34) 72%),
        url('/company-assets/ref-cadre-banner.png') center right / cover no-repeat;
    }

    .cadre-view,
    .referral-view {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(360px, 408px);
      gap: 16px;
      align-items: start;
    }

    .cadre-view > .campus-banner,
    .cadre-view > .table-search,
    .cadre-view > .chip-tabs,
    .referral-view > .campus-banner,
    .referral-view > .metric-row {
      grid-column: 1;
    }

    .cadre-view > .content-layout,
    .referral-view > .content-layout {
      display: contents;
    }

    .cadre-view .cadre-table,
    .referral-view .content-layout > .panel-card {
      grid-column: 1;
    }

    .cadre-view .right-stack,
    .referral-view .right-stack {
      grid-column: 2;
      grid-row: 1 / span 4;
    }

    .campus-banner span {
      display: inline-flex;
      width: max-content;
      padding: 6px 12px;
      border-radius: 99px;
      background: #eaf2ff;
      color: #0f5eff;
      font-weight: 950;
    }

    .table-search {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 54px;
      max-width: 620px;
      position: relative;
      z-index: 1;
      margin: -60px 0 12px 20px;
      overflow: hidden;
      border: 1px solid #dbe5f4;
      border-radius: 8px;
      background: #fff;
    }

    .table-search input {
      border: 0;
      box-shadow: none;
    }

    .table-search button {
      border: 0;
      background: #fff;
      color: #40516f;
      font-size: 22px;
    }

    .chip-tabs {
      display: flex;
      gap: 10px;
      margin: 12px 0 14px;
      overflow-x: auto;
    }

    .chip-tabs.inline {
      align-items: center;
      margin: 0;
    }

    .cadre-view > .chip-tabs {
      margin: -28px 0 0;
    }

    .cadre-view .cadre-table {
      margin-top: -14px;
    }

    .chip-tabs button {
      flex: 0 0 auto;
      min-height: 36px;
      padding: 0 15px;
      border: 1px solid #dbe5f4;
      border-radius: 8px;
      background: #fff;
      color: #40516f;
      font-weight: 900;
    }

    .chip-tabs button.active {
      border-color: #0f5eff;
      background: #0f5eff;
      color: #fff;
    }

    .cadre-table {
      overflow: visible;
      border: 1px solid #dbe5f4;
      border-radius: 12px;
      background: #f8fbff;
      padding: 12px;
    }

    .cadre-table header,
    .cadre-table article {
      display: grid;
      grid-template-columns: 28px minmax(190px, 1.18fr) minmax(130px, 0.72fr) minmax(220px, 1.32fr) minmax(106px, 0.66fr) 116px;
      gap: 10px;
      align-items: center;
      padding: 12px 14px;
    }

    .cadre-table article {
      min-height: 108px;
    }

    .cadre-table header {
      min-width: 940px;
      border-bottom: 0;
      background: transparent;
      color: #52637c;
      font-size: 12px;
      font-weight: 950;
    }

    .quad-stats,
    .five-stats {
      display: grid;
      gap: 10px;
      margin-top: 12px;
    }

    .quad-stats {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .five-stats {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }

    .quad-stats span,
    .five-stats span {
      position: relative;
      padding: 12px;
      border: 1px solid #edf2f8;
      border-radius: 9px;
      background: #fbfdff;
      color: #52637c;
      font-size: 13px;
      font-weight: 800;
    }

    .roadshow-view .quad-stats span {
      min-height: 88px;
      padding-left: 58px;
    }

    .quad-stats i {
      position: absolute;
      left: 14px;
      top: 14px;
      display: grid;
      width: 34px;
      height: 34px;
      place-items: center;
      border-radius: 10px;
      background: #eaf2ff;
      color: #0f5eff;
      font-style: normal;
      font-weight: 950;
    }

    .quad-stats span:first-child i {
      background: #e8f8ef;
      color: #0f9f6e;
    }

    .quad-stats span:nth-child(3) i {
      background: #f1e8ff;
      color: #7c3aed;
    }

    .quad-stats span:nth-child(4) i {
      background: #fff0df;
      color: #f97316;
    }

    .quad-stats strong,
    .five-stats strong {
      display: block;
      color: #0f5eff;
      font-size: 20px;
      font-weight: 950;
    }

    .roadshow-view .quad-stats strong {
      font-size: 22px;
    }

    .roadshow-view .quad-stats {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
    }

    .roadshow-view .quad-stats span {
      min-height: 112px;
      padding: 18px 10px 14px;
      text-align: center;
    }

    .roadshow-view .quad-stats i {
      position: static;
      margin: 0 auto 10px;
      width: 40px;
      height: 40px;
      border-radius: 10px;
    }

    .roadshow-view .quad-stats b {
      color: #52637c;
      font-size: 13px;
    }

    .roadshow-view .quad-stats em {
      margin-top: 8px;
    }

    .quad-stats b,
    .quad-stats em {
      display: block;
      font-style: normal;
    }

    .quad-stats em {
      margin-top: 5px;
      color: #0f9f6e;
      font-size: 12px;
      font-weight: 900;
    }

    .export-card button {
      min-height: 40px;
      padding: 0 16px;
      border: 1px solid #0f5eff;
      border-radius: 8px;
      background: #fff;
      color: #0f5eff;
      font-weight: 900;
    }

    .export-card {
      background:
        radial-gradient(circle at 90% 20%, rgba(31, 94, 255, 0.12), transparent 30%),
        #fff;
    }

    .hunt-title {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }

    .spotlight-card {
      display: grid;
      grid-template-columns: 128px minmax(0, 1fr) 190px;
      gap: 24px;
      align-items: center;
      margin-bottom: 14px;
      padding: 30px 28px;
      border: 1px solid #cfe0ff;
      border-radius: 12px;
      background:
        radial-gradient(circle at 82% 22%, rgba(31, 94, 255, 0.1), transparent 28%),
        linear-gradient(135deg, #fff, #f8fbff);
      box-shadow: 0 16px 40px rgba(31, 94, 255, 0.08);
    }

    .spotlight-card .avatar.xl {
      width: 118px;
      height: 118px;
      border-radius: 50%;
      background: #dfeaff url('/company-assets/avatar-li.png') center / cover no-repeat;
      color: transparent;
      box-shadow: 0 18px 36px rgba(31, 94, 255, 0.14), inset 0 0 0 1px #dbe7ff;
    }

    .spotlight-copy h2 {
      margin: 0;
      font-size: 30px;
    }

    .spotlight-copy h2 span {
      padding: 4px 8px;
      border-radius: 6px;
      background: #eaf2ff;
      color: #0f5eff;
      font-size: 13px;
    }

    .spotlight-panels {
      display: grid;
      grid-template-columns: 1fr 0.76fr;
      gap: 14px;
    }

    .spotlight-panels article {
      min-height: 112px;
      padding: 14px;
      border: 1px solid #dbe5f4;
      border-radius: 10px;
      background: #fff;
    }

    .spotlight-side {
      display: grid;
      gap: 10px;
    }

    .message-box {
      margin: 12px 0;
      padding: 16px;
      border: 1px solid #dbe5f4;
      border-radius: 10px;
      background: #fbfdff;
      line-height: 1.8;
    }

    .full {
      width: 100%;
    }

    .invite-table {
      display: grid;
      overflow: auto;
    }

    .invite-table header,
    .invite-table article {
      display: grid;
      grid-template-columns: 0.9fr 1fr 1.3fr 1fr 0.8fr 1.6fr 70px;
      gap: 12px;
      align-items: center;
      min-width: 980px;
      padding: 11px 0;
      border-top: 1px solid #edf2f8;
    }

    .invite-table header {
      color: #667891;
      font-size: 12px;
      font-weight: 950;
    }

    .invite-table em,
    .road-table small {
      padding: 4px 8px;
      border-radius: 99px;
      background: #fff6df;
      color: #b7791f;
      font-style: normal;
      font-weight: 900;
      text-align: center;
    }

    .referral-banner {
      min-height: 206px;
      background:
        linear-gradient(90deg, rgba(255, 255, 255, 0.98) 0 42%, rgba(255, 255, 255, 0.32) 72%),
        url('/company-assets/ref-referral-banner.png') center right / cover no-repeat;
    }

    .alumni-grid {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }

    .alumni-grid article {
      min-height: 258px;
      padding: 13px 12px;
      gap: 5px;
    }

    .alumni-grid .avatar {
      width: 48px;
      height: 48px;
    }

    .alumni-grid .tag-list {
      gap: 5px;
      justify-content: center;
    }

    .alumni-grid article em {
      color: #0f9f6e;
      font-style: normal;
      font-weight: 900;
    }

    .two-col-panels {
      margin-top: 14px;
    }

    .two-col-panels section {
      padding: 14px 16px;
      border: 1px solid #edf2f8;
      border-radius: 10px;
    }

    .two-col-panels h3 {
      margin: 0 0 8px;
      color: #101828;
      font-size: 16px;
    }

    .two-col-panels button,
    .two-col-panels article {
      display: grid;
      grid-template-columns: 0.8fr 1.2fr auto;
      align-items: center;
      gap: 10px;
      width: 100%;
      padding: 9px 0;
      border: 0;
      border-bottom: 1px solid #edf2f8;
      background: transparent;
      color: #253858;
      text-align: left;
    }

    .two-col-panels strong,
    .two-col-panels em {
      color: #0f5eff;
      font-style: normal;
    }

    .event-card {
      grid-template-columns: 72px 1fr auto;
      border: 0;
      border-radius: 10px;
      background: #f8fbff;
      margin-top: 10px;
    }

    .event-card small {
      grid-column: 2;
      color: #687994;
    }

    .event-card em {
      grid-column: 3;
      grid-row: 1 / span 2;
      align-self: center;
      padding: 4px 8px;
      border-radius: 7px;
      background: #eaf2ff;
      color: #0f5eff;
      font-style: normal;
      font-weight: 900;
    }

    .roadshow-main {
      padding: 22px;
    }

    .road-actions {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 14px;
      margin: 16px 0;
    }

    .road-actions button {
      display: grid;
      grid-template-columns: 52px minmax(0, 1fr) 18px;
      grid-template-rows: auto auto;
      gap: 4px 12px;
      align-items: center;
      min-height: 96px;
      padding: 18px;
      border: 1px solid #dbe5f4;
      border-radius: 10px;
      background: #fff;
      color: #101828;
      text-align: left;
    }

    .road-actions i {
      position: relative;
      grid-row: span 2;
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: #eaf2ff;
      color: #0f5eff;
      font-size: 0;
      font-weight: 950;
    }

    .road-actions button:nth-child(1) i { background: #eaf2ff; color: #0f5eff; }
    .road-actions button:nth-child(2) i { background: #e8f8f0; color: #10b981; }
    .road-actions button:nth-child(3) i { background: #f1e9ff; color: #7c3aed; }
    .road-actions button:nth-child(4) i { background: #fff1df; color: #f97316; }

    .road-actions i::before {
      width: 27px;
      height: 27px;
      content: "";
      background: currentColor;
      -webkit-mask: var(--road-icon) center / contain no-repeat;
      mask: var(--road-icon) center / contain no-repeat;
    }

    .road-actions button:nth-child(1) i {
      --road-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M7 2h2v3h6V2h2v3h2.5A2.5 2.5 0 0 1 22 7.5v11A2.5 2.5 0 0 1 19.5 21h-15A2.5 2.5 0 0 1 2 18.5v-11A2.5 2.5 0 0 1 4.5 5H7V2Zm12 9H5v7.5c0 .28.22.5.5.5h13c.28 0 .5-.22.5-.5V11ZM5 9h14V7.5c0-.28-.22-.5-.5-.5h-13c-.28 0-.5.22-.5.5V9Z'/%3E%3C/svg%3E");
    }

    .road-actions button:nth-child(2) i {
      --road-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M4 21V7l8-4 8 4v14h-6v-5h-4v5H4Zm3-2h2v-3h6v3h2V8.2l-5-2.5-5 2.5V19Zm2-8h2V9H9v2Zm4 0h2V9h-2v2Zm-4 4h2v-2H9v2Zm4 0h2v-2h-2v2Z'/%3E%3C/svg%3E");
    }

    .road-actions button:nth-child(3) i {
      --road-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm0 4v10h16V8H4Zm3 2h6v2H7v-2Zm0 4h4v2H7v-2Zm9-3a2 2 0 1 1 4 0 2 2 0 0 1-4 0Zm-1 6c.3-1.7 1.6-3 3-3s2.7 1.3 3 3h-6Z'/%3E%3C/svg%3E");
    }

    .road-actions button:nth-child(4) i {
      --road-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M4 19h16v2H4v-2Zm2-8h3v6H6v-6Zm5-6h3v12h-3V5Zm5 3h3v9h-3V8Z'/%3E%3C/svg%3E");
    }

    .road-actions strong {
      display: block;
      grid-column: 2;
      grid-row: 1;
      overflow: hidden;
      color: #101828;
      font-size: 15px;
      font-weight: 950;
      line-height: 1.2;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .road-actions span {
      display: block;
      grid-column: 2;
      grid-row: 2;
      overflow: hidden;
      color: #64748b;
      font-size: 13px;
      line-height: 1.45;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .road-actions em {
      grid-column: 3;
      grid-row: span 2;
      justify-self: end;
      color: #0f5eff;
      font-style: normal;
      font-weight: 950;
    }

    .roadshow-main .filter-row {
      grid-template-columns: 140px 140px 240px minmax(220px, 1fr) auto;
    }

    .date-range {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 8px;
    }

    .date-range input {
      min-width: 0;
    }

    .date-range span {
      color: #9aa8bc;
      font-weight: 900;
    }

    .road-table {
      display: grid;
      overflow: auto;
    }

    .road-table header,
    .road-table article {
      display: grid;
      grid-template-columns: 1.6fr 0.75fr 1.1fr 1.3fr 0.8fr 0.8fr 64px;
      gap: 12px;
      align-items: center;
      min-width: 900px;
      padding: 13px 0;
      border-top: 1px solid #edf2f8;
    }

    .road-table header {
      color: #667891;
      font-size: 12px;
      font-weight: 950;
    }

    .road-table strong small {
      display: block;
      color: #64748b;
      font-weight: 700;
    }

    .road-table article > strong {
      position: relative;
      padding-left: 38px;
    }

    .road-table article > strong::before {
      position: absolute;
      left: 0;
      top: 4px;
      width: 24px;
      height: 24px;
      content: "";
      border-radius: 4px;
      background:
        linear-gradient(90deg, #0f5eff 0 28%, transparent 28% 40%, #55a6ff 40% 68%, transparent 68% 78%, #0f5eff 78%),
        #eaf2ff;
    }

    .road-table em {
      width: max-content;
      padding: 4px 8px;
      border-radius: 7px;
      background: #eaf2ff;
      color: #0f5eff;
      font-style: normal;
      font-weight: 900;
    }

    .road-ops {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .road-ops button:last-child {
      width: 24px;
      padding: 0;
      border: 0;
      background: transparent;
      color: #6b7890;
      font-weight: 950;
    }

    .road-pagination > span {
      margin-right: auto;
    }

    .rank-line {
      display: grid;
      grid-template-columns: 28px 112px 1fr 44px;
      align-items: center;
      gap: 8px;
      padding: 9px 0;
      color: #40516f;
    }

    .rank-line span {
      display: grid;
      width: 20px;
      height: 20px;
      place-items: center;
      border-radius: 5px;
      background: #0f5eff;
      color: #fff;
      font-size: 12px;
      font-weight: 950;
    }

    .help-row {
      grid-template-columns: 1fr auto;
      align-items: center;
      color: #334155;
      font-weight: 850;
    }

    .service-btn {
      width: 100%;
      margin-top: 14px;
      border-color: #dbe5f4;
      background: #f8fbff;
      color: #0f5eff;
      box-shadow: none;
    }

    .road-actions button,
    .road-card-row,
    .school-rank,
    .todo-road-row,
    .help-row {
      transition: transform 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease, background 0.22s ease, color 0.22s ease;
    }

    .road-actions button:hover,
    .road-actions button.loading {
      border-color: #bcd2ff;
      box-shadow: 0 14px 30px rgba(31, 94, 255, 0.1);
      transform: translateY(-3px);
    }

    .road-actions button:hover em {
      color: #145dff;
      transform: translateX(2px);
    }

    .status-tabs button span {
      margin-left: 5px;
      color: inherit;
      font-size: 12px;
      font-weight: 850;
    }

    .ghost-mini {
      border-color: #dbe5f4 !important;
      background: #fff !important;
      color: #52637c !important;
    }

    .road-filter-summary {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      min-height: 36px;
      margin: 4px 0 10px;
      color: #52637c;
      font-size: 13px;
      font-weight: 800;
    }

    .road-filter-summary b,
    .road-filter-summary button {
      display: inline-flex;
      align-items: center;
      min-height: 28px;
      padding: 0 9px;
      border: 1px solid #cfe0ff;
      border-radius: 999px;
      background: #f2f7ff;
      color: #145dff;
      font-size: 12px;
      font-weight: 900;
    }

    .road-filter-summary button {
      cursor: pointer;
    }

    .road-card-list {
      gap: 0;
      overflow: visible;
    }

    .road-card-list header,
    .road-card-list .road-card-row {
      grid-template-columns: minmax(230px, 1.45fr) minmax(126px, 0.78fr) minmax(180px, 1.05fr) minmax(132px, 0.72fr) minmax(144px, 0.82fr);
      min-width: 940px;
    }

    .road-card-list header {
      padding: 11px 14px;
      border: 1px solid #edf2f8;
      border-radius: 10px 10px 0 0;
      background: #f8fbff;
    }

    .road-card-row {
      position: relative;
      min-height: 98px;
      margin-top: 8px;
      padding: 16px 14px;
      border: 1px solid #e5eaf3;
      border-radius: 10px;
      background: #fff;
      box-shadow: 0 8px 20px rgba(31, 48, 90, 0.04);
    }

    .road-card-row:hover {
      border-color: #bcd2ff;
      box-shadow: 0 16px 34px rgba(31, 94, 255, 0.09);
      transform: translateY(-2px);
    }

    .road-event-info,
    .road-time-cell,
    .road-place-cell,
    .road-progress-cell,
    .road-status-cell {
      display: grid;
      gap: 7px;
      min-width: 0;
    }

    .road-title-btn {
      justify-self: start;
      padding: 0;
      border: 0;
      background: transparent;
      color: #101828;
      font-size: 16px;
      font-weight: 950;
      line-height: 1.35;
      text-align: left;
      cursor: pointer;
    }

    .road-title-btn:hover {
      color: #145dff;
    }

    .road-event-info p,
    .road-place-cell span,
    .road-place-cell small,
    .road-time-cell span {
      margin: 0;
      padding: 0;
      border-radius: 0;
      background: transparent;
      color: #667891;
      font-size: 13px;
      font-weight: 800;
      line-height: 1.45;
      text-align: left;
    }

    .road-place-cell span {
      display: -webkit-box;
      overflow: hidden;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }

    .school-pill,
    .type-pill {
      display: inline-flex;
      align-items: center;
      min-height: 24px;
      margin-right: 6px;
      padding: 0 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 900;
    }

    .school-pill {
      background: #fff6df;
      color: #996515;
    }

    .type-pill {
      background: #eaf2ff;
      color: #145dff;
    }

    .road-time-cell strong,
    .road-progress-cell strong {
      color: #172033;
      font-size: 14px;
      font-weight: 950;
    }

    .progress-rail {
      display: block;
      width: 100%;
      height: 7px;
      overflow: hidden;
      border-radius: 999px;
      background: #e8eef8;
    }

    .progress-rail b {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: #8fb2ff;
    }

    .progress-rail.primary b {
      background: #145dff;
    }

    .progress-rail.strong b {
      background: #16a36b;
    }

    .progress-rail.muted b {
      background: #aeb8c8;
    }

    .road-progress-cell em {
      color: #52637c;
      font-size: 12px;
      font-style: normal;
      font-weight: 900;
    }

    .road-status {
      width: fit-content;
      padding: 5px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 950;
    }

    .status-open {
      background: #fff6df;
      color: #b7791f;
    }

    .status-soon {
      background: #eafaf0;
      color: #0f8f61;
    }

    .status-ended {
      background: #f1f5f9;
      color: #64748b;
    }

    .status-cancelled {
      background: #fff1f2;
      color: #d14343;
    }

    .status-pending {
      background: #eef4ff;
      color: #145dff;
    }

    .primary-mini,
    .danger-btn {
      min-height: 32px;
      padding: 0 12px;
      border: 1px solid #145dff;
      border-radius: 8px;
      background: #145dff;
      color: #fff;
      font-size: 12px;
      font-weight: 950;
    }

    .danger-btn {
      border-color: #ef4444;
      background: #ef4444;
    }

    .road-ops {
      position: relative;
    }

    .road-more-menu {
      position: absolute;
      top: 36px;
      right: 0;
      z-index: 20;
      display: grid;
      min-width: 136px;
      padding: 6px;
      border: 1px solid #dbe5f4;
      border-radius: 10px;
      background: #fff;
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.16);
    }

    .road-more-menu button {
      min-height: 32px;
      padding: 0 10px;
      border: 0;
      border-radius: 7px;
      background: transparent;
      color: #344054;
      text-align: left;
      font-size: 12px;
      font-weight: 850;
    }

    .road-more-menu button:hover {
      background: #f3f7ff;
      color: #145dff;
    }

    .road-more-menu .danger {
      color: #d14343;
    }

    .road-empty {
      display: grid;
      place-items: center;
      gap: 12px;
      margin-top: 8px;
      min-height: 150px;
    }

    .roadshow-view .quad-stats span {
      overflow: hidden;
      border-color: #e5eaf3;
      background:
        linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
      box-shadow: 0 10px 24px rgba(31, 48, 90, 0.05);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }

    .roadshow-view .quad-stats span:hover {
      transform: translateY(-2px);
      box-shadow: 0 16px 32px rgba(31, 94, 255, 0.08);
    }

    .spark-bars,
    .trend-bars {
      display: flex;
      align-items: end;
      justify-content: center;
      gap: 3px;
      height: 24px;
      margin-top: 8px;
    }

    .spark-bars u,
    .trend-bars i {
      display: block;
      width: 5px;
      min-height: 4px;
      border-radius: 999px;
      background: rgba(20, 93, 255, 0.3);
    }

    .trend-bars.large {
      height: 150px;
      justify-content: flex-start;
      gap: 10px;
    }

    .trend-bars.large i {
      width: 18px;
      background: linear-gradient(180deg, #145dff, #8eb0ff);
    }

    .school-rank {
      width: 100%;
      border: 0;
      border-bottom: 1px solid #edf2f8;
      background: transparent;
      cursor: pointer;
      text-align: left;
    }

    .school-rank:hover {
      background: #f8fbff;
      color: #145dff;
      transform: translateX(2px);
    }

    .school-rank strong small {
      display: block;
      margin-top: 2px;
      color: #667891;
      font-size: 11px;
      font-weight: 800;
    }

    .todo-road-row {
      display: grid;
      gap: 4px;
      width: 100%;
      padding: 11px 0;
      border: 0;
      border-bottom: 1px solid #edf2f8;
      background: transparent;
      color: #334155;
      text-align: left;
      cursor: pointer;
    }

    .todo-road-row:hover,
    .help-row:hover {
      background: #f3f7ff;
      color: #145dff;
      transform: translateX(2px);
    }

    .todo-road-row strong {
      color: inherit;
      font-size: 13px;
    }

    .todo-road-row span {
      color: #667891;
      font-size: 12px;
      font-weight: 800;
    }

    .help-row {
      grid-template-columns: 28px minmax(0, 1fr) auto;
      min-height: 44px;
      padding: 0 8px;
      border-radius: 8px;
    }

    .help-row i {
      display: grid;
      width: 24px;
      height: 24px;
      place-items: center;
      border-radius: 7px;
      background: #eaf2ff;
      color: #145dff;
      font-style: normal;
      font-size: 12px;
      font-weight: 950;
    }

    .road-drawer-backdrop {
      position: fixed;
      inset: 0;
      z-index: 60;
      display: grid;
      justify-items: end;
      background: rgba(15, 23, 42, 0.32);
      backdrop-filter: blur(3px);
    }

    .road-drawer {
      display: grid;
      grid-template-rows: auto minmax(0, 1fr) auto;
      gap: 16px;
      width: min(560px, calc(100vw - 24px));
      max-height: 100vh;
      overflow: auto;
      padding: 24px;
      border-left: 1px solid #dbe5f4;
      background: #fff;
      box-shadow: -20px 0 54px rgba(15, 23, 42, 0.18);
      animation: drawerIn 0.24s ease;
    }

    .road-drawer.wide {
      width: min(720px, calc(100vw - 24px));
    }

    .road-drawer header,
    .road-drawer footer {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }

    .road-drawer footer {
      align-items: center;
      justify-content: flex-end;
      padding-top: 12px;
      border-top: 1px solid #edf2f8;
    }

    .road-drawer header button {
      width: 34px;
      height: 34px;
      border: 0;
      border-radius: 50%;
      background: #f2f5fa;
      color: #344054;
      font-size: 18px;
      cursor: pointer;
    }

    .road-drawer h2,
    .road-drawer h3 {
      margin: 0;
      color: #101828;
    }

    .road-drawer small {
      color: #145dff;
      font-weight: 900;
    }

    .road-form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    .road-form-grid.single {
      grid-template-columns: 1fr;
    }

    .road-form-grid .full {
      grid-column: 1 / -1;
    }

    .compact-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .compact-tags button,
    .road-switches button {
      min-height: 34px;
      padding: 0 12px;
      border: 1px solid #dbe5f4;
      border-radius: 999px;
      background: #fff;
      color: #52637c;
      font-weight: 850;
    }

    .compact-tags button.selected,
    .road-switches button.on {
      border-color: #9bbcff;
      background: #eaf2ff;
      color: #145dff;
    }

    .road-switches,
    .registration-stats,
    .analysis-metrics,
    .detail-kpis {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }

    .registration-stats,
    .analysis-metrics,
    .detail-kpis {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    .registration-stats span,
    .analysis-metrics span,
    .detail-kpis span {
      display: grid;
      gap: 4px;
      padding: 12px;
      border: 1px solid #e5eaf3;
      border-radius: 10px;
      background: #f8fbff;
      color: #667891;
      font-size: 12px;
      font-weight: 800;
    }

    .registration-stats strong,
    .analysis-metrics strong,
    .detail-kpis strong {
      color: #145dff;
      font-size: 22px;
      line-height: 1;
    }

    .venue-layout {
      display: grid;
      grid-template-columns: minmax(0, 0.82fr) minmax(0, 1fr);
      gap: 16px;
    }

    .venue-options {
      display: grid;
      align-content: start;
      gap: 10px;
    }

    .venue-options > button {
      display: grid;
      gap: 5px;
      padding: 12px;
      border: 1px solid #dbe5f4;
      border-radius: 10px;
      background: #fff;
      color: #344054;
      text-align: left;
    }

    .venue-options > button.selected {
      border-color: #9bbcff;
      background: #f3f7ff;
    }

    .venue-options > button:disabled {
      cursor: not-allowed;
      opacity: 0.58;
    }

    .venue-options em {
      width: fit-content;
      padding: 3px 8px;
      border-radius: 999px;
      background: #eafaf0;
      color: #0f8f61;
      font-style: normal;
      font-size: 12px;
      font-weight: 900;
    }

    .venue-options em.unavailable {
      background: #fff1f2;
      color: #d14343;
    }

    .registration-toolbar {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr)) auto auto;
      gap: 8px;
    }

    .registration-toolbar button {
      min-height: 38px;
      padding: 0 12px;
      border: 1px solid #cfe0ff;
      border-radius: 8px;
      background: #fff;
      color: #145dff;
      font-weight: 900;
    }

    .registration-table {
      display: grid;
      gap: 8px;
      overflow-x: auto;
    }

    .registration-table article {
      display: grid;
      grid-template-columns: 120px 180px 70px 120px 120px 80px repeat(3, 82px);
      gap: 10px;
      align-items: center;
      min-width: 920px;
      padding: 10px;
      border: 1px solid #edf2f8;
      border-radius: 10px;
      background: #fff;
    }

    .registration-table article button {
      min-height: 30px;
      border: 1px solid #dbe5f4;
      border-radius: 7px;
      background: #fff;
      color: #145dff;
      font-size: 12px;
      font-weight: 900;
    }

    .analysis-board {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .analysis-board article {
      display: grid;
      gap: 12px;
      padding: 14px;
      border: 1px solid #e5eaf3;
      border-radius: 10px;
      background: #fff;
    }

    .analysis-board article:first-child {
      grid-row: span 2;
    }

    .detail-stack,
    .checkin-panel,
    .notice-log {
      display: grid;
      gap: 12px;
    }

    .detail-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .detail-tags em,
    .notice-log span {
      padding: 5px 9px;
      border-radius: 999px;
      background: #eef4ff;
      color: #145dff;
      font-style: normal;
      font-size: 12px;
      font-weight: 900;
    }

    .qr-preview {
      display: grid;
      width: 150px;
      height: 150px;
      place-items: center;
      border: 1px solid #cfe0ff;
      border-radius: 12px;
      background:
        linear-gradient(90deg, #145dff 12px, transparent 12px) 0 0 / 24px 24px,
        linear-gradient(#145dff 12px, transparent 12px) 0 0 / 24px 24px,
        #f8fbff;
      color: #fff;
      font-weight: 950;
    }

    .analytics-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .analytics-view {
      display: grid;
      gap: 18px;
      padding-bottom: 32px;
      color: #101828;
    }

    .analytics-title-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 20px;
    }

    .analytics-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
      max-width: 720px;
    }

    .range-tabs,
    .analytics-filter-tags {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }

    .range-tabs {
      padding: 4px;
      border: 1px solid #dbe8ff;
      border-radius: 999px;
      background: #fff;
    }

    .range-tabs button,
    .compare-toggle,
    .analytics-filter-tags button,
    .table-tools select,
    .table-tools input {
      border: 1px solid #dbe8ff;
      border-radius: 999px;
      background: #fff;
      color: #344054;
      font-weight: 850;
    }

    .range-tabs button {
      min-height: 30px;
      padding: 0 12px;
      border: 0;
      background: transparent;
    }

    .range-tabs button.active,
    .compare-toggle.active,
    .analytics-filter-tags button:not(.reset-filter) {
      background: #eaf2ff;
      color: #145dff;
    }

    .compare-toggle {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 38px;
      padding: 0 12px;
    }

    .compare-toggle span {
      position: relative;
      width: 32px;
      height: 18px;
      border-radius: 999px;
      background: #cbd5e1;
    }

    .compare-toggle span::after {
      content: '';
      position: absolute;
      top: 3px;
      left: 3px;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #fff;
      transition: transform 0.2s ease;
    }

    .compare-toggle.active span {
      background: #2563eb;
    }

    .compare-toggle.active span::after {
      transform: translateX(14px);
    }

    .analytics-filter-bar,
    .analytics-context-strip,
    .analytics-view .panel-card {
      border: 1px solid #dbe8ff;
      border-radius: 16px;
      background: rgba(255, 255, 255, 0.92);
      box-shadow: 0 12px 30px rgba(15, 94, 255, 0.07);
    }

    .analytics-filter-bar {
      display: grid;
      gap: 12px;
      padding: 16px;
    }

    .analytics-filter-grid {
      display: grid;
      grid-template-columns: repeat(6, minmax(120px, 1fr));
      gap: 10px;
    }

    .analytics-filter {
      display: grid;
      gap: 6px;
      min-width: 0;
    }

    .analytics-filter span,
    .analytics-context-strip small,
    .analytics-card .panel-head p,
    .quality-metrics small,
    .source-list small {
      color: #667085;
      font-size: 12px;
      line-height: 1.45;
    }

    .analytics-filter select {
      width: 100%;
      min-height: 38px;
      padding: 0 12px;
      border: 1px solid #dbe8ff;
      border-radius: 10px;
      background: #f8fbff;
      color: #101828;
      font-weight: 850;
    }

    .analytics-filter-tags em {
      margin-left: auto;
      color: #98a2b3;
      font-size: 12px;
      font-style: normal;
      font-weight: 800;
    }

    .analytics-filter-tags button {
      min-height: 30px;
      padding: 0 10px;
      font-size: 12px;
    }

    .analytics-filter-tags span {
      margin-left: 6px;
      color: #64748b;
    }

    .analytics-kpi-grid {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 14px;
    }

    .analytics-kpi-card {
      display: grid;
      grid-template-columns: 36px minmax(0, 1fr);
      gap: 6px 10px;
      min-height: 148px;
      padding: 16px;
      border: 1px solid #dbe8ff;
      border-radius: 16px;
      background: #fff;
      text-align: left;
      box-shadow: 0 12px 28px rgba(15, 94, 255, 0.07);
      transition:
        transform 0.18s ease,
        border-color 0.18s ease,
        box-shadow 0.18s ease;
    }

    .analytics-kpi-card:hover,
    .analytics-kpi-card.active {
      transform: translateY(-3px);
      border-color: #9bbcff;
      box-shadow: 0 18px 34px rgba(37, 99, 235, 0.14);
    }

    .kpi-icon {
      display: grid;
      width: 36px;
      height: 36px;
      place-items: center;
      border-radius: 12px;
      background: #eff6ff;
      font-weight: 950;
    }

    .kpi-label {
      align-self: center;
      color: #667085;
      font-size: 13px;
      font-weight: 900;
    }

    .analytics-kpi-card strong {
      grid-column: 1 / -1;
      color: #101828;
      font-size: 28px;
      line-height: 1;
    }

    .analytics-kpi-card em {
      grid-column: 1 / 2;
      align-self: center;
      font-style: normal;
      font-size: 12px;
      font-weight: 950;
    }

    .analytics-kpi-card em.is-up {
      color: #10b981;
    }

    .analytics-kpi-card em.is-down {
      color: #ef4444;
    }

    .analytics-kpi-card svg {
      grid-column: 2 / -1;
      width: 100%;
      height: 38px;
      overflow: visible;
    }

    .analytics-context-strip {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
      padding: 16px;
      background:
        linear-gradient(135deg, rgba(37, 99, 235, 0.08), rgba(16, 185, 129, 0.05)),
        #fff;
    }

    .analytics-context-strip div {
      display: grid;
      gap: 5px;
      min-width: 0;
      padding: 2px 12px;
      border-left: 3px solid #2563eb;
    }

    .analytics-context-strip strong {
      font-size: 17px;
      font-weight: 950;
    }

    .analytics-context-strip p,
    .analytics-card .panel-head p,
    .funnel-side p,
    .card-conclusion {
      margin: 0;
    }

    .analytics-view .analytics-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
    }

    .analytics-view .span-2 {
      grid-column: span 2;
    }

    .analytics-view .span-3 {
      grid-column: span 3;
    }

    .analytics-card {
      display: grid;
      gap: 14px;
      min-width: 0;
      padding: 18px;
      overflow: hidden;
    }

    .analytics-card .panel-head {
      margin-bottom: 0;
    }

    .analytics-card .panel-head > div {
      display: grid;
      gap: 4px;
    }

    .analytics-card .panel-head button,
    .analytics-card > button,
    .drawer-actions button,
    .analytics-export-modal > button {
      min-height: 34px;
      border: 1px solid #dbe8ff;
      border-radius: 999px;
      background: #f8fbff;
      color: #145dff;
      font-weight: 900;
    }

    .widget-frame {
      display: block;
      width: 100%;
      min-width: 0;
      border: 0;
      border-radius: 14px;
      background: #f8fbff;
    }

    .funnel-widget,
    .trend-widget {
      height: 300px;
    }

    .city-widget {
      height: 250px;
    }

    .compact-widget {
      height: 170px;
    }

    .quality-widget {
      height: 214px;
    }

    .matrix-widget {
      height: 180px;
    }

    .funnel-layout,
    .source-layout,
    .quality-layout {
      display: grid;
      grid-template-columns: minmax(0, 1.35fr) minmax(220px, 0.65fr);
      gap: 14px;
      align-items: stretch;
    }

    .funnel-side {
      display: grid;
      gap: 10px;
      align-content: start;
    }

    .funnel-side .donut.large {
      margin: 0 auto;
    }

    .funnel-stage,
    .city-rank button,
    .school-rank-row,
    .source-list button,
    .function-bars button,
    .roadshow-schools button {
      display: grid;
      align-items: center;
      gap: 8px;
      min-width: 0;
      border: 1px solid #e5edf8;
      border-radius: 12px;
      background: #fff;
      color: #344054;
      text-align: left;
      transition:
        background 0.18s ease,
        border-color 0.18s ease,
        transform 0.18s ease;
    }

    .funnel-stage {
      grid-template-columns: 64px minmax(0, 1fr) 64px 54px;
      min-height: 38px;
      padding: 8px;
    }

    .funnel-stage:hover,
    .city-rank button:hover,
    .school-rank-row:hover,
    .source-list button:hover,
    .function-bars button:hover,
    .roadshow-schools button:hover,
    .city-rank button.active,
    .school-rank-row.active,
    .source-list button.active,
    .function-bars button.active {
      transform: translateY(-1px);
      border-color: #a8c5ff;
      background: #f8fbff;
    }

    .funnel-stage i,
    .city-rank i,
    .school-rank-row i,
    .function-bars i,
    .roadshow-schools i {
      height: 8px;
      overflow: hidden;
      border-radius: 999px;
      background: #eaf1fb;
    }

    .funnel-stage b,
    .city-rank b,
    .school-rank-row b,
    .function-bars b,
    .roadshow-schools b {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, #2563eb, #10b981);
    }

    .funnel-stage em,
    .school-rank-row em,
    .function-bars em,
    .roadshow-metrics em {
      color: #10b981;
      font-size: 12px;
      font-style: normal;
      font-weight: 950;
    }

    .trend-insights,
    .skill-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .trend-insights span,
    .skill-tags button {
      padding: 7px 10px;
      border-radius: 999px;
      background: #eef6ff;
      color: #145dff;
      font-size: 12px;
      font-weight: 900;
    }

    .city-rank,
    .source-list,
    .function-bars,
    .roadshow-schools {
      display: grid;
      gap: 9px;
    }

    .city-rank button {
      grid-template-columns: 52px minmax(0, 1fr) 50px;
      min-height: 38px;
      padding: 8px 10px;
    }

    .school-rank-row {
      grid-template-columns: 28px minmax(0, 1fr) 64px 38px;
      min-height: 50px;
      padding: 8px 10px;
    }

    .school-rank-row > span {
      display: grid;
      width: 24px;
      height: 24px;
      place-items: center;
      border-radius: 50%;
      background: #eaf2ff;
      color: #145dff;
      font-weight: 950;
    }

    .school-rank-row div {
      display: grid;
      gap: 2px;
      min-width: 0;
    }

    .school-rank-row strong,
    .school-rank-row small {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .school-rank-row mark {
      grid-column: 2 / -1;
      justify-self: start;
      padding: 4px 7px;
      border-radius: 999px;
      background: #ecfdf3;
      color: #059669;
      font-size: 11px;
      font-weight: 950;
    }

    .source-layout {
      grid-template-columns: minmax(0, 0.9fr) minmax(180px, 1.1fr);
    }

    .source-list button {
      grid-template-columns: minmax(80px, 1fr) 60px;
      padding: 9px 10px;
    }

    .source-list small {
      grid-column: 1 / -1;
    }

    .card-conclusion {
      padding: 10px 12px;
      border: 1px solid #dbe8ff;
      border-radius: 12px;
      background: #f8fbff;
      color: #344054;
      font-size: 13px;
      font-weight: 850;
    }

    .function-bars button {
      grid-template-columns: 64px minmax(0, 1fr) 44px auto;
      min-height: 42px;
      padding: 9px 10px;
    }

    .quality-layout {
      grid-template-columns: minmax(0, 0.95fr) minmax(260px, 1.05fr);
    }

    .quality-metrics {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .quality-metrics div,
    .roadshow-metrics div {
      display: grid;
      gap: 5px;
      padding: 12px;
      border: 1px solid #e5edf8;
      border-radius: 12px;
      background: #fff;
    }

    .quality-metrics div.warn {
      border-color: #f8dca6;
      background: #fffbeb;
    }

    .quality-metrics strong,
    .roadshow-metrics strong {
      color: #101828;
      font-size: 22px;
      line-height: 1;
    }

    .skill-tags button {
      border: 0;
      background: #eaf2ff;
    }

    .suggestion-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }

    .suggestion-card {
      position: relative;
      display: grid;
      gap: 8px;
      min-height: 186px;
      padding: 14px;
      border: 1px solid #e5edf8;
      border-radius: 14px;
      background: #fff;
      color: #344054;
      text-align: left;
    }

    .suggestion-card.active,
    .suggestion-card:hover {
      border-color: #9bbcff;
      background: linear-gradient(180deg, #ffffff, #f8fbff);
      box-shadow: 0 12px 22px rgba(37, 99, 235, 0.1);
    }

    .suggestion-icon {
      display: grid;
      width: 34px;
      height: 34px;
      place-items: center;
      border-radius: 12px;
      background: #eaf2ff;
      color: #145dff;
      font-weight: 950;
    }

    .suggestion-card strong {
      color: #101828;
      font-size: 15px;
      font-weight: 950;
    }

    .suggestion-card p {
      margin: 0;
      color: #667085;
      font-size: 13px;
      line-height: 1.55;
    }

    .suggestion-card em,
    .conversion-row em {
      width: max-content;
      padding: 4px 8px;
      border-radius: 999px;
      font-size: 12px;
      font-style: normal;
      font-weight: 950;
    }

    .suggestion-card b {
      margin-top: auto;
      color: #145dff;
      font-size: 13px;
    }

    .priority-high {
      background: #fff3e6;
      color: #ea580c;
    }

    .priority-medium,
    .risk-normal {
      background: #eaf2ff;
      color: #145dff;
    }

    .priority-low {
      background: #eef2f7;
      color: #475467;
    }

    .roadshow-metrics {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .roadshow-metrics div:first-child {
      grid-column: span 2;
    }

    .roadshow-schools button {
      grid-template-columns: 86px minmax(0, 1fr) 44px;
      padding: 9px 10px;
    }

    .table-tools {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }

    .table-tools input,
    .table-tools select {
      min-height: 38px;
      padding: 0 12px;
      border-radius: 10px;
    }

    .table-tools input {
      flex: 1 1 260px;
    }

    .conversion-table {
      overflow-x: auto;
      border: 1px solid #e5edf8;
      border-radius: 14px;
    }

    .conversion-row {
      display: grid;
      grid-template-columns: minmax(210px, 2fr) 66px 76px 96px 96px 96px 76px 76px 64px;
      align-items: center;
      gap: 10px;
      min-width: 980px;
      min-height: 48px;
      padding: 0 12px;
      border-top: 1px solid #eef2f7;
      background: #fff;
      color: #344054;
      font-size: 13px;
    }

    .conversion-row:first-child {
      border-top: 0;
    }

    .conversion-head {
      background: #f8fbff;
      color: #667085;
      font-weight: 950;
    }

    .conversion-row button {
      border: 0;
      background: transparent;
      color: #145dff;
      text-align: left;
      font-weight: 950;
    }

    .conversion-row strong {
      color: #101828;
    }

    .risk-great {
      background: #ecfdf3;
      color: #059669;
    }

    .risk-watch {
      background: #fffbeb;
      color: #d97706;
    }

    .risk-warning {
      background: #fff1f2;
      color: #e11d48;
    }

    .analytics-drawer-backdrop,
    .analytics-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 60;
      display: flex;
      justify-content: flex-end;
      background: rgba(15, 23, 42, 0.28);
      backdrop-filter: blur(3px);
    }

    .analytics-drawer {
      display: grid;
      gap: 16px;
      width: min(460px, 92vw);
      height: 100%;
      padding: 24px;
      overflow-y: auto;
      background: #fff;
      box-shadow: -22px 0 44px rgba(15, 23, 42, 0.16);
    }

    .analytics-drawer header,
    .analytics-export-modal header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }

    .analytics-drawer h2,
    .analytics-export-modal h2 {
      margin: 4px 0 0;
      color: #101828;
      font-size: 22px;
      line-height: 1.2;
    }

    .analytics-drawer small {
      color: #145dff;
      font-weight: 950;
    }

    .analytics-drawer header button,
    .analytics-export-modal header button {
      width: 34px;
      height: 34px;
      border: 0;
      border-radius: 50%;
      background: #f2f4f7;
      color: #475467;
      font-size: 20px;
    }

    .analytics-drawer > p {
      margin: 0;
      color: #475467;
      line-height: 1.7;
    }

    .drawer-stats {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .drawer-stats span {
      display: grid;
      gap: 5px;
      padding: 12px;
      border: 1px solid #e5edf8;
      border-radius: 12px;
      background: #f8fbff;
      color: #667085;
      font-size: 12px;
      font-weight: 850;
    }

    .drawer-stats strong {
      color: #101828;
      font-size: 17px;
    }

    .drawer-actions {
      display: grid;
      gap: 10px;
    }

    .analytics-modal-backdrop {
      align-items: center;
      justify-content: center;
    }

    .analytics-export-modal {
      display: grid;
      gap: 12px;
      width: min(420px, 92vw);
      padding: 22px;
      border-radius: 16px;
      background: #fff;
      box-shadow: 0 26px 60px rgba(15, 23, 42, 0.2);
    }

    .analytics-export-modal > button {
      justify-content: flex-start;
      min-height: 44px;
      padding: 0 14px;
      text-align: left;
    }

    @media (max-width: 1320px) {
      .analytics-kpi-grid,
      .analytics-filter-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .analytics-view .analytics-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .analytics-view .span-3 {
        grid-column: span 2;
      }
    }

    @media (max-width: 900px) {
      .analytics-title-row,
      .analytics-toolbar {
        align-items: stretch;
        flex-direction: column;
      }

      .analytics-kpi-grid,
      .analytics-filter-grid,
      .analytics-context-strip,
      .analytics-view .analytics-grid,
      .funnel-layout,
      .source-layout,
      .quality-layout,
      .suggestion-grid {
        grid-template-columns: 1fr;
      }

      .analytics-view .span-2,
      .analytics-view .span-3 {
        grid-column: span 1;
      }

      .analytics-filter-tags em {
        width: 100%;
        margin-left: 0;
      }
    }

    .settings-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      margin-top: 16px;
    }

    .settings-grid button {
      min-height: 88px;
      border: 1px solid #dbe5f4;
      border-radius: 10px;
      background: #fff;
      color: #0f5eff;
      font-weight: 950;
    }

    .empty-state {
      padding: 24px;
      border: 1px dashed #dbe5f4;
      border-radius: 10px;
      color: #64748b;
      text-align: center;
    }

    /* Reference mockup density: keep the 1672x941 first viewport close to the supplied samples. */
    .enterprise-top {
      min-height: 72px;
      padding-bottom: 4px;
    }

    .top-tabs {
      height: 68px;
    }

    .home-primary,
    .right-stack,
    .talent-results,
    .spotlight-copy {
      gap: 14px;
    }

    .home-view,
    .content-layout,
    .hunt-grid {
      gap: 16px;
    }

    .meeting-hero {
      min-height: 260px;
    }

    .hero-copy {
      padding: 34px 32px;
    }

    .hero-copy h1,
    .view-title h1,
    .search-panel h1,
    .campus-banner h1,
    .hunt-title h1,
    .banner-panel h1,
    .settings-view h1 {
      margin-bottom: 8px;
      font-size: 29px;
      line-height: 1.22;
    }

    .hero-actions,
    .form-actions {
      margin-top: 18px;
    }

    .metric-card {
      min-height: 96px;
      padding: 14px 12px;
    }

    .metric-card i {
      width: 34px;
      height: 34px;
    }

    .metric-card strong {
      margin-top: 6px;
      font-size: 26px;
    }

    .metric-card span {
      font-size: 12px;
    }

    .panel-card,
    .form-panel,
    .diagnosis-card,
    .table-panel {
      padding: 14px;
    }

    .panel-head {
      margin-bottom: 10px;
    }

    .talent-mini-grid {
      gap: 10px;
    }

    .talent-mini-card {
      gap: 4px;
      min-height: 188px;
      padding: 10px;
    }

    .avatar.photo {
      width: 50px;
      height: 50px;
    }

    .talent-mini-card strong {
      font-size: 14px;
      line-height: 1.15;
    }

    .talent-mini-card p {
      display: -webkit-box;
      max-height: 34px;
      overflow: hidden;
      font-size: 12px;
      line-height: 1.4;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }

    .talent-mini-card b {
      font-size: 13px;
      line-height: 1.2;
    }

    .talent-mini-card .tag-list {
      gap: 4px;
      justify-content: center;
    }

    .talent-mini-card .tag-list span {
      padding: 2px 7px;
      font-size: 11px;
    }

    .talent-mini-card button:not(.bookmark) {
      min-height: 30px;
    }

    .line-progress {
      height: 4px;
    }

    .home-bottom,
    .two-col-panels {
      gap: 12px;
    }

    .todo-row,
    .news-row {
      padding: 9px 10px;
    }

    .progress-card {
      min-height: 264px;
      padding: 16px;
    }

    .donut.large {
      width: 148px;
      height: 148px;
    }

    .assistant-card {
      min-height: 272px;
      padding: 18px 16px;
    }

    .assistant-card ul {
      gap: 9px;
      margin: 14px 0;
    }

    .assistant-card li {
      min-height: 38px;
      padding: 8px 10px;
    }

    .robot-art {
      top: 50px;
      bottom: 38px;
      width: 158px;
    }

    .banner-panel,
    .campus-banner,
    .hunt-title,
    .search-panel {
      margin-bottom: 14px;
      padding: 20px 22px;
    }

    .banner-panel {
      min-height: 136px;
    }

    .publish-view .banner-panel {
      min-height: 126px;
      padding-block: 16px;
    }

    .stepper-card {
      margin-bottom: 14px;
      padding: 12px 14px;
    }

    .publish-view .stepper-card {
      padding-block: 9px;
    }

    .stepper-card button {
      grid-template-columns: 30px 1fr;
    }

    .publish-view .stepper-card button {
      gap: 3px 7px;
    }

    .stepper-card strong {
      width: 26px;
      height: 26px;
    }

    .publish-view .stepper-card small {
      font-size: 10px;
    }

    .publish-layout {
      gap: 14px;
    }

    .form-panel,
    .diagnosis-card {
      padding: 18px 20px;
    }

    .publish-view .form-panel,
    .publish-view .diagnosis-card {
      padding: 16px 18px;
    }

    .form-grid,
    .filter-matrix {
      gap: 13px 16px;
    }

    .publish-view .form-grid {
      gap: 11px 14px;
    }

    label {
      gap: 5px;
    }

    input,
    select,
    textarea {
      min-height: 39px;
      padding: 8px 12px;
    }

    textarea {
      min-height: 88px;
    }

    .publish-view textarea {
      min-height: 74px;
    }

    .wide-field {
      margin-top: 13px;
    }

    .publish-view .wide-field {
      margin-top: 10px;
    }

    .tag-cloud {
      gap: 7px;
      margin: 10px 0 14px;
    }

    .publish-view .tag-cloud {
      margin: 8px 0 10px;
    }

    .publish-view .form-actions {
      margin-top: 12px;
    }

    .advice-row {
      margin-top: 8px;
      padding: 9px 10px;
    }

    .diagnosis-card .advice-row {
      min-height: 48px;
      grid-template-columns: 38px 1fr auto;
    }

    .publish-view .diagnosis-card .advice-row {
      min-height: 44px;
      margin-top: 6px;
      padding: 7px 9px;
    }

    .hint-box {
      margin-top: 12px !important;
      padding: 12px;
    }

    .publish-view .hint-box {
      margin-top: 10px !important;
      padding: 10px 12px;
    }

    .view-title {
      margin-bottom: 12px;
    }

    .application-metrics {
      gap: 10px;
      margin-bottom: 12px;
    }

    .status-tabs,
    .result-tabs {
      gap: 20px;
      margin-bottom: 10px;
    }

    .status-tabs button,
    .result-tabs button {
      min-height: 36px;
    }

    .application-filter {
      margin-bottom: 8px;
    }

    .table-toolbar {
      margin: 4px 0 8px;
    }

    .candidate-table header,
    .candidate-table article {
      min-height: 60px;
      padding: 7px 0;
    }

    .candidate-table header {
      min-height: 34px;
    }

    .candidate-cell .avatar {
      width: 40px;
      height: 40px;
      flex-basis: 40px;
    }

    .candidate-cell,
    .candidate-table article {
      font-size: 13px;
    }

    .candidate-table p {
      line-height: 1.35;
    }

    .match-score strong {
      font-size: 17px;
    }

    .row-actions {
      grid-template-columns: repeat(4, 30px);
      gap: 5px;
    }

    .row-actions button {
      width: 30px;
      min-height: 30px;
      border-radius: 8px;
    }

    .table-pagination {
      padding-top: 10px;
    }

    .compact {
      padding: 14px;
    }

    .applications-view .compact {
      padding: 12px 14px;
    }

    .applications-view .donut.small {
      width: 116px;
      height: 116px;
      margin-block: 4px;
    }

    .insight-list {
      gap: 4px;
      margin-top: 6px;
    }

    .insight-list p {
      padding: 7px 0;
    }

    .quick-grid {
      gap: 8px;
    }

    .quick-grid button {
      min-height: 54px;
      padding: 8px;
    }

    .assistant-mini {
      min-height: 120px;
      padding-top: 14px;
      padding-bottom: 14px;
    }

    .search-panel {
      padding: 18px 22px;
    }

    .talent-view .search-panel {
      padding: 14px 22px;
    }

    .mega-search input {
      min-height: 42px;
    }

    .filter-matrix {
      gap: 10px 18px;
      margin-top: 10px;
    }

    .talent-view .filter-matrix {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 7px 16px;
      margin-top: 7px;
    }

    .filter-matrix select,
    .filter-matrix > button {
      min-height: 38px;
    }

    .talent-view .filter-matrix select,
    .talent-view .filter-matrix > button {
      min-height: 34px;
    }

    .talent-view .filter-matrix > button {
      grid-column: 4;
      width: 96px;
      justify-self: end;
    }

    .talent-row {
      grid-template-columns: 64px 160px minmax(0, 1fr) 76px 126px;
      gap: 11px;
      padding: 8px 14px;
    }

    .avatar.large {
      width: 58px;
      height: 58px;
    }

    .identity h3 {
      font-size: 16px;
      line-height: 1.2;
    }

    .identity button {
      margin-top: 5px;
    }

    .talent-badges {
      margin-top: 4px;
    }

    .talent-skill {
      gap: 3px;
      font-size: 13px;
    }

    .talent-score strong {
      font-size: 24px;
    }

    .talent-actions button {
      min-height: 30px;
    }

    .strategy-row {
      margin-top: 8px;
      padding: 10px;
    }

    .hunt-title {
      min-height: 124px;
    }

    .spotlight-card {
      grid-template-columns: 120px minmax(0, 1fr) 170px;
      gap: 18px;
      margin-bottom: 12px;
      padding: 22px 26px;
    }

    .spotlight-card.reference-compact {
      align-items: center;
    }

    .spotlight-card .avatar.xl {
      width: 110px;
      height: 110px;
    }

    .spotlight-copy h2 {
      font-size: 28px;
    }

    .spotlight-panels {
      gap: 12px;
    }

    .spotlight-panels article {
      min-height: 96px;
      padding: 12px;
    }

    .reason-list {
      display: grid;
      gap: 8px;
      margin: 8px 0 0;
      padding: 0;
      list-style: none;
      color: #263a59;
      line-height: 1.45;
      font-weight: 760;
    }

    .reason-list li {
      position: relative;
      padding-left: 22px;
    }

    .reason-list li::before {
      position: absolute;
      left: 0;
      top: 2px;
      content: "✓";
      color: #10b981;
      font-weight: 950;
    }

    .spotlight-side .donut {
      width: 134px;
      height: 134px;
    }

    .message-box {
      margin: 10px 0;
      padding: 12px;
      line-height: 1.65;
    }

    .five-stats {
      gap: 8px;
    }

    .five-stats span {
      padding: 10px 8px;
      text-align: center;
    }

    .invite-table header,
    .invite-table article {
      padding: 9px 0;
    }

    .hunt-view {
      display: grid;
      gap: 10px;
    }

    .hunt-view .hunt-grid {
      grid-template-columns: minmax(700px, 1fr) minmax(430px, 552px);
      gap: 14px;
    }

    .hunt-view .hunt-title {
      display: grid;
      align-content: start;
      gap: 12px;
      min-height: 108px;
      padding: 15px 20px 0;
    }

    .hunt-view .hunt-title > div:first-child {
      display: flex;
      align-items: center;
      gap: 24px;
    }

    .hunt-view .hunt-title h1 {
      margin: 0;
      font-size: 27px;
    }

    .hunt-view .hunt-title p {
      line-height: 1.4;
    }

    .hunt-view .chip-tabs.inline {
      gap: 30px;
      align-items: end;
      width: 100%;
      border-bottom: 1px solid #edf2f8;
    }

    .hunt-view .chip-tabs button {
      position: relative;
      min-height: 36px;
      padding: 0 0 2px;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: #273a5b;
      font-size: 14px;
    }

    .hunt-view .chip-tabs button.active {
      background: transparent;
      color: #0f5eff;
    }

    .hunt-view .chip-tabs button.active::after {
      position: absolute;
      right: 0;
      bottom: -1px;
      left: 0;
      height: 3px;
      border-radius: 99px 99px 0 0;
      background: #0f5eff;
      content: "";
    }

    .hunt-view .spotlight-card {
      position: relative;
      grid-template-columns: 116px minmax(0, 1fr) 166px;
      grid-template-rows: repeat(6, auto);
      gap: 6px 18px;
      align-items: start;
      min-height: 0;
      margin-bottom: 0;
      padding: 20px 20px 16px 28px;
    }

    .hunt-view .spotlight-card.reference-compact {
      align-items: start;
    }

    .hunt-view .spotlight-card .avatar.xl {
      width: 104px;
      height: 104px;
      align-self: start;
      grid-column: 1;
      grid-row: 1 / 5;
    }

    .quality-badge {
      position: absolute;
      top: 16px;
      right: 16px;
      display: inline-flex;
      align-items: center;
      min-height: 26px;
      padding: 0 10px;
      border-radius: 8px;
      background: #eaf2ff;
      color: #0f5eff;
      font-size: 12px;
      font-weight: 950;
    }

    .hunt-view .spotlight-copy {
      display: contents;
    }

    .hunt-view .spotlight-copy h2 {
      grid-column: 2;
      grid-row: 1;
      font-size: 26px;
      line-height: 1.12;
    }

    .hunt-view .spotlight-copy > p {
      margin: 0;
      color: #263a59;
      line-height: 1.45;
    }

    .hunt-view .spotlight-copy > p:first-of-type {
      grid-column: 2;
      grid-row: 2;
    }

    .hunt-view .spotlight-copy > p:nth-of-type(2) {
      grid-column: 1 / 3;
      grid-row: 5;
      margin-top: 4px;
    }

    .candidate-meta {
      display: flex;
      flex-wrap: wrap;
      grid-column: 2;
      grid-row: 3;
      gap: 7px;
      color: #60718c;
      font-size: 13px;
      font-weight: 850;
    }

    .candidate-meta span + span::before {
      margin-right: 7px;
      color: #b6c4d8;
      content: "·";
    }

    .hunt-view .tag-list {
      grid-column: 2;
      grid-row: 4;
      gap: 5px;
    }

    .hunt-view .tag-list span {
      padding: 3px 9px;
      background: #f5f8ff;
    }

    .hunt-view .spotlight-panels {
      grid-column: 1 / 3;
      grid-row: 6;
      grid-template-columns: 1fr 0.76fr;
      gap: 12px;
      margin-top: 6px;
    }

    .hunt-view .spotlight-panels article {
      min-height: 88px;
      padding: 10px 14px;
    }

    .hunt-view .spotlight-side {
      grid-column: 3;
      grid-row: 1 / 7;
      align-self: center;
      gap: 10px;
      padding-top: 10px;
    }

    .hunt-view .spotlight-side .donut {
      width: 124px;
      height: 124px;
      margin-bottom: 6px;
    }

    .hunt-view .spotlight-side .primary-btn,
    .hunt-view .spotlight-side .ghost-btn {
      width: 100%;
      min-height: 40px;
    }

    .hunt-view .right-stack {
      gap: 10px;
    }

    .hunt-view .panel-card.compact {
      padding: 16px 18px;
    }

    .hunt-view .panel-card.compact .panel-head {
      margin-bottom: 8px;
    }

    .hunt-view .panel-card.compact select {
      min-height: 34px;
      padding-block: 6px;
      font-size: 13px;
    }

    .hunt-view .message-box {
      min-height: 0;
      margin: 10px 0 8px;
      padding: 12px 16px;
      line-height: 1.6;
    }

    .hunt-view .message-box p {
      margin: 0 0 8px;
    }

    .hunt-view .message-box p:last-child {
      margin-bottom: 0;
    }

    .hunt-view .ghost-btn.full {
      min-height: 34px;
    }

    .hunt-view .five-stats {
      gap: 0;
      margin-top: 6px;
      overflow: hidden;
      border: 1px solid #edf2f8;
      border-radius: 10px;
    }

    .hunt-view .five-stats span {
      display: grid;
      align-content: center;
      min-height: 70px;
      padding: 8px 11px;
      border: 0;
      border-right: 1px solid #edf2f8;
      border-radius: 0;
      background: #fff;
      text-align: left;
    }

    .hunt-view .five-stats span:last-child {
      border-right: 0;
    }

    .hunt-view .five-stats b {
      color: #667891;
      font-size: 11px;
      font-weight: 850;
    }

    .hunt-view .five-stats small {
      color: #667891;
      font-size: 11px;
      font-weight: 780;
    }

    .hunt-view .five-stats span:last-child small {
      color: #10b981;
      font-weight: 950;
    }

    .invite-progress-card {
      padding: 12px 14px 10px;
    }

    .invite-progress-card h2 {
      margin-bottom: 10px;
      font-size: 18px;
    }

    .hunt-view .invite-table {
      overflow: visible;
      border: 1px solid #dbe5f4;
      border-radius: 10px;
    }

    .hunt-view .invite-table header,
    .hunt-view .invite-table article {
      grid-template-columns:
        minmax(132px, 0.75fr)
        minmax(150px, 0.9fr)
        minmax(190px, 1.16fr)
        128px
        104px
        minmax(180px, 1.15fr)
        minmax(148px, 0.82fr);
      gap: 12px;
      min-width: 0;
      padding: 8px 12px;
      border-top: 1px solid #edf2f8;
    }

    .hunt-view .invite-table header {
      border-top: 0;
      background: #f8fbff;
    }

    .hunt-view .invite-table article {
      min-height: 58px;
    }

    .invite-person {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
    }

    .invite-person img {
      width: 34px;
      height: 34px;
      flex: 0 0 auto;
      border-radius: 50%;
      object-fit: cover;
      box-shadow: inset 0 0 0 1px #dbe5f4;
    }

    .invite-person span,
    .invite-school,
    .invite-position {
      display: grid;
      gap: 2px;
      min-width: 0;
    }

    .invite-person strong,
    .invite-school strong,
    .invite-position strong {
      overflow: hidden;
      color: #17233b;
      font-weight: 950;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .invite-person small,
    .invite-school small,
    .invite-position small {
      overflow: hidden;
      color: #60718c;
      font-size: 12px;
      font-weight: 780;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .hunt-view .invite-table p {
      margin: 0;
      min-width: 0;
      color: #52637c;
      line-height: 1.45;
    }

    .invite-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 5px 12px;
      justify-content: flex-start;
    }

    .hunt-view .invite-actions button {
      min-height: 0;
      padding: 0;
      border: 0;
      background: transparent;
      color: #0f5eff;
      font-size: 12px;
      font-weight: 950;
      box-shadow: none;
    }

    .hunt-view .invite-table article:nth-of-type(2) em {
      background: #eaf2ff;
      color: #0f5eff;
    }

    .hunt-view .invite-table article:nth-of-type(3) em {
      background: #dcfce7;
      color: #059669;
    }

    .hunt-view .invite-table article:nth-of-type(4) em {
      background: #ede9fe;
      color: #7c3aed;
    }

    .roadshow-main {
      padding: 20px 22px;
    }

    .road-actions {
      gap: 12px;
      margin: 14px 0;
    }

    .road-actions button {
      min-height: 86px;
      padding: 14px;
    }

    .road-actions i {
      width: 42px;
      height: 42px;
    }

    .roadshow-main .filter-row {
      margin-bottom: 12px;
    }

    .road-table header,
    .road-table article {
      padding: 10px 0;
    }

    .rank-line {
      padding: 7px 0;
    }

    .help-row {
      padding: 10px 0;
    }

    .service-btn {
      margin-top: 10px;
    }

    .roadshow-view .content-layout {
      grid-template-columns: minmax(0, 1fr) minmax(360px, 408px);
      gap: 16px;
    }

    .roadshow-view .roadshow-main {
      padding: 18px 20px;
    }

    .roadshow-view .view-title {
      margin-bottom: 14px;
    }

    .roadshow-view .view-title h1 {
      margin-bottom: 7px;
      font-size: 28px;
    }

    .roadshow-view .view-title p {
      line-height: 1.45;
    }

    .roadshow-view .road-actions {
      gap: 12px;
      margin: 10px 0 16px;
    }

    .roadshow-view .road-actions button {
      grid-template-columns: 46px minmax(0, 1fr) 18px;
      min-height: 84px;
      padding: 13px 14px;
    }

    .roadshow-view .road-actions i {
      width: 42px;
      height: 42px;
      border-radius: 10px;
    }

    .roadshow-view .road-actions strong {
      font-size: 14px;
    }

    .roadshow-view .road-actions span {
      font-size: 12px;
      line-height: 1.35;
    }

    .roadshow-view .status-tabs {
      margin: 0 0 10px;
    }

    .roadshow-view .status-tabs button {
      min-height: 34px;
      padding-inline: 10px;
    }

    .roadshow-view .filter-row {
      margin-bottom: 9px;
    }

    .roadshow-view .filter-row select,
    .roadshow-view .filter-row input,
    .roadshow-view .filter-row button {
      min-height: 38px;
      font-size: 13px;
    }

    .roadshow-view .road-table {
      overflow: visible;
    }

    .roadshow-view .road-table header,
    .roadshow-view .road-table article {
      grid-template-columns: minmax(206px, 1.54fr) 0.72fr 1.08fr 1.24fr 0.72fr 0.72fr 60px;
      gap: 8px;
      min-width: 0;
      padding: 9px 0;
    }

    .roadshow-view .road-table article {
      min-height: 62px;
    }

    .roadshow-view .road-table article > strong {
      padding-left: 34px;
      line-height: 1.25;
    }

    .roadshow-view .road-table article > strong::before {
      top: 3px;
      width: 23px;
      height: 28px;
    }

    .roadshow-view .road-table strong small {
      margin-top: 3px;
      font-size: 12px;
    }

    .roadshow-view .road-table em {
      padding: 4px 8px;
      font-size: 12px;
    }

    .roadshow-view .road-table span,
    .roadshow-view .road-table b,
    .roadshow-view .road-table small {
      min-width: 0;
      line-height: 1.35;
    }

    .roadshow-view .road-table article > span:not(.road-ops) {
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .roadshow-view .road-ops {
      gap: 6px;
    }

    .roadshow-view .road-table button {
      min-height: 30px;
      padding-inline: 8px;
    }

    .roadshow-view .road-pagination {
      margin-top: 8px;
      padding-top: 8px;
    }

    .roadshow-view .right-stack {
      gap: 14px;
    }

    .roadshow-view .panel-card.compact {
      padding: 16px 18px;
    }

    .roadshow-view .quad-stats {
      gap: 10px;
      margin-top: 8px;
    }

    .roadshow-view .quad-stats span {
      min-height: 98px;
      padding: 14px 8px 12px;
    }

    .roadshow-view .quad-stats i {
      width: 38px;
      height: 38px;
      margin-bottom: 8px;
    }

    .roadshow-view .quad-stats strong {
      font-size: 21px;
    }

    .roadshow-view .quad-stats b {
      font-size: 12px;
    }

    .roadshow-view .quad-stats em {
      margin-top: 6px;
      font-size: 12px;
    }

    .roadshow-view .rank-line {
      min-height: 33px;
      padding: 6px 0;
    }

    .roadshow-view .help-row {
      min-height: 40px;
      padding: 9px 0;
    }

    .roadshow-view .service-btn {
      min-height: 40px;
      margin-top: 8px;
    }

    .talent-view .talent-overview {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      margin: 14px 0 6px;
    }

    .talent-view .filter-matrix {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    .talent-view .filter-matrix > button {
      width: auto;
      justify-self: stretch;
    }

    .ghost-filter-btn {
      border-color: #dbe5f4 !important;
      background: #fff !important;
      color: #0f5eff !important;
      box-shadow: none !important;
    }

    .active-filter-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      padding: 12px 14px;
      border: 1px solid #dbe8ff;
      border-radius: 10px;
      background: #f8fbff;
      color: #40516f;
      font-size: 13px;
      font-weight: 850;
    }

    .active-filter-bar button {
      min-height: 28px;
      padding: 0 10px;
      border: 1px solid #cfe0ff;
      border-radius: 999px;
      background: #fff;
      color: #0f5eff;
      font-weight: 900;
    }

    .active-filter-bar .clear-all {
      border-color: transparent;
      background: transparent;
      color: #64748b;
    }

    .talent-tabs {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 2px 0 4px;
    }

    .talent-tab-group {
      display: flex;
      align-items: center;
      gap: 18px;
      min-width: 0;
    }

    .talent-tab-group button {
      position: relative;
      min-height: 38px;
      padding: 0 2px 8px;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: #66758f;
      font-size: 14px;
      font-weight: 900;
    }

    .talent-tab-group button::after {
      position: absolute;
      right: 0;
      bottom: 0;
      left: 0;
      height: 3px;
      border-radius: 999px;
      background: transparent;
      content: '';
    }

    .talent-tab-group button.active {
      color: #0f5eff;
    }

    .talent-tab-group button.active::after {
      background: #0f5eff;
    }

    .talent-tab-group button span {
      margin-left: 4px;
      color: inherit;
      font-weight: 950;
    }

    .talent-sort-control {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: #5f6f89;
      font-size: 13px;
      font-weight: 850;
    }

    .talent-sort-control select {
      width: 132px;
      min-height: 36px;
      margin-left: 0;
      padding: 0 34px 0 12px;
      border: 1px solid #d7e2f2;
      border-radius: 10px;
      outline: 0;
      background: #fff;
      color: #1f2a44;
      font-weight: 850;
    }

    .talent-batch-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding: 12px 14px;
      border: 1px solid #dbe8ff;
      border-radius: 14px;
      background: #f8fbff;
      color: #40516f;
      font-size: 13px;
      font-weight: 850;
      transition: background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    }

    .talent-batch-bar.has-selection {
      border-color: #b8d0ff;
      background: #eef5ff;
      box-shadow: 0 12px 24px rgba(15, 94, 255, 0.07);
    }

    .batch-copy,
    .batch-actions,
    .talent-batch-bar label,
    .talent-select {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }

    .batch-copy {
      flex-wrap: wrap;
      min-width: 230px;
    }

    .batch-copy strong {
      color: #0f5eff;
      font-weight: 950;
    }

    .batch-actions {
      justify-content: flex-end;
      flex-wrap: wrap;
    }

    .talent-batch-bar button {
      min-height: 34px;
      padding: 0 13px;
      border: 1px solid #c9dbff;
      border-radius: 9px;
      background: #fff;
      color: #0f5eff;
      font-weight: 900;
      box-shadow: 0 1px 0 rgba(15, 94, 255, 0.05);
    }

    .talent-batch-bar button:first-child:not(:disabled) {
      border-color: #0f5eff;
      background: #0f5eff;
      color: #fff;
    }

    .talent-batch-bar button:disabled,
    .talent-view button:disabled {
      opacity: 0.45;
      cursor: not-allowed;
      box-shadow: none;
    }

    .talent-list {
      display: grid;
      gap: 14px;
      animation: talent-list-fade 0.22s ease both;
    }

    .talent-row {
      display: grid;
      grid-template-columns: minmax(230px, 270px) minmax(260px, 1fr) minmax(190px, 220px);
      gap: 16px;
      align-items: center;
      min-height: 148px;
      padding: 14px 18px;
      border: 1px solid #e5eaf3;
      border-radius: 16px;
      background: #fff;
      box-shadow: 0 1px 0 rgba(16, 24, 40, 0.02);
      transition: border-color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease, background 0.18s ease;
    }

    .talent-row:hover {
      border-color: #b8d0ff;
      box-shadow: 0 14px 30px rgba(31, 94, 255, 0.08);
      transform: translateY(-1px);
    }

    .talent-row.selected {
      border-color: #5b95ff;
      background: #f5f9ff;
      box-shadow: inset 3px 0 0 #0f5eff, 0 14px 30px rgba(31, 94, 255, 0.09);
    }

    .talent-row.focused:not(.selected) {
      border-color: #c9dbff;
    }

    .talent-card-left {
      display: grid;
      grid-template-columns: 22px 56px minmax(0, 1fr);
      align-items: center;
      gap: 14px;
      min-width: 0;
    }

    .talent-select {
      justify-content: center;
      color: #273a5b;
      font-weight: 900;
    }

    .talent-select input,
    .talent-batch-bar input {
      width: 16px;
      height: 16px;
      accent-color: #0f5eff;
    }

    .talent-avatar {
      width: 56px;
      height: 56px;
      overflow: hidden;
      border: 1px solid #dbe8ff;
      background: #f8fbff;
    }

    .talent-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .identity {
      min-width: 0;
    }

    .talent-name-line {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .identity h3 {
      min-width: 0;
      margin: 0;
      overflow: hidden;
      color: #101828;
      font-size: 16px;
      font-weight: 950;
      line-height: 1.25;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .talent-favorite {
      flex: 0 0 auto;
      min-height: 24px;
      padding: 0 8px;
      border: 1px solid #d8e5ff;
      border-radius: 999px;
      background: #f8fbff;
      color: #0f5eff;
      font-size: 12px;
      font-weight: 900;
    }

    .talent-favorite.active {
      border-color: #bfdbfe;
      background: #eaf2ff;
    }

    .talent-status-chips {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin: 7px 0 6px;
    }

    .talent-status-chips span {
      padding: 3px 8px;
      border-radius: 999px;
      background: #eef5ff;
      color: #0f5eff;
      font-size: 12px;
      font-weight: 900;
    }

    .talent-status-chips span.available {
      background: #ecfdf3;
      color: #05744f;
    }

    .identity p,
    .identity small,
    .talent-card-main p {
      margin: 0;
      color: #60708a;
      font-size: 13px;
      line-height: 1.55;
    }

    .identity p,
    .identity small {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .talent-card-main {
      display: grid;
      gap: 6px;
      min-width: 0;
    }

    .talent-role-line {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .talent-role-line strong {
      color: #101828;
      font-size: 14px;
      font-weight: 950;
    }

    .talent-role-line span {
      color: #64748b;
      font-size: 12px;
      font-weight: 800;
    }

    .talent-tag-list {
      gap: 4px;
      flex-wrap: nowrap;
      overflow: hidden;
    }

    .talent-tag-list span {
      flex: 0 0 auto;
      padding: 3px 7px;
      border-radius: 999px;
      background: #eef4fb;
      color: #315579;
      font-size: 12px;
      font-weight: 850;
      white-space: nowrap;
    }

    .talent-tag-list .more-tag {
      background: #e5eefb;
      color: #0f5eff;
    }

    .talent-card-main p {
      display: -webkit-box;
      overflow: hidden;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 1;
    }

    .talent-card-main p b {
      color: #34445f;
      font-weight: 900;
    }

    .talent-reason {
      color: #3b4d67 !important;
    }

    .talent-card-side {
      display: grid;
      align-content: center;
      gap: 6px;
      min-width: 0;
      padding-left: 12px;
      border-left: 1px solid #edf2f8;
    }

    .match-score-block {
      display: grid;
      grid-template-columns: 1fr auto;
      align-items: end;
      gap: 2px 8px;
    }

    .match-score-block span {
      color: #53657f;
      font-size: 12px;
      font-weight: 850;
    }

    .match-score-block strong {
      grid-row: span 2;
      color: #0f5eff;
      font-size: 24px;
      font-weight: 950;
      line-height: 1;
    }

    .match-score-block em {
      color: #0f7a55;
      font-size: 12px;
      font-style: normal;
      font-weight: 900;
    }

    .match-progress {
      height: 6px;
      overflow: hidden;
      border-radius: 999px;
      background: #e9eff8;
    }

    .match-progress i {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, #0f5eff, #48a3ff);
    }

    .target-role-pill {
      justify-self: start;
      padding: 3px 8px;
      border-radius: 999px;
      background: #f2f6fb;
      color: #334762;
      font-size: 12px;
      font-weight: 850;
      line-height: 1.2;
    }

    .talent-actions {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 5px;
    }

    .talent-actions button {
      min-height: 28px;
      padding: 0 8px;
      border-radius: 9px;
      font-size: 12px;
      font-weight: 900;
      white-space: nowrap;
    }

    .talent-actions .primary-action {
      grid-column: 1 / -1;
      border: 1px solid #0f5eff;
      background: #0f5eff;
      color: #fff;
    }

    .talent-actions .secondary-action {
      border: 1px solid #c9dbff;
      background: #fff;
      color: #0f5eff;
    }

    .talent-actions .secondary-action.active {
      border-color: #dbe5f4;
      background: #f5f8fc;
      color: #64748b;
    }

    .talent-actions .text-action {
      border: 1px solid transparent;
      background: transparent;
      color: #0f5eff;
    }

    .talent-actions button:hover,
    .talent-batch-bar button:not(:disabled):hover,
    .active-filter-bar button:hover,
    .ghost-filter-btn:hover,
    .talent-favorite:hover {
      border-color: #93b6ff;
      background: #eef5ff !important;
      color: #0f5eff !important;
    }

    .talent-actions .primary-action:hover,
    .talent-batch-bar button:first-child:not(:disabled):hover {
      border-color: #0d4fe0;
      background: #0d4fe0 !important;
      color: #fff !important;
    }

    .talent-empty {
      display: grid;
      justify-items: center;
      gap: 12px;
      padding: 42px 20px;
      border: 1px dashed #bdd1f8;
      border-radius: 14px;
      background: #fbfdff;
      text-align: center;
    }

    .talent-empty strong {
      color: #101828;
      font-size: 18px;
      font-weight: 950;
    }

    .talent-empty p {
      margin: 0;
      color: #66758f;
      font-size: 13px;
    }

    .talent-empty div {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      justify-content: center;
    }

    .talent-skeleton {
      pointer-events: none;
    }

    .skeleton,
    .skeleton-block i {
      display: block;
      border-radius: 8px;
      background: linear-gradient(90deg, #edf3ff 0%, #f8fbff 45%, #edf3ff 100%);
      background-size: 220% 100%;
      animation: talent-skeleton 1.1s ease-in-out infinite;
    }

    .check-skeleton {
      width: 16px;
      height: 16px;
      border-radius: 4px;
    }

    .avatar-skeleton {
      width: 56px;
      height: 56px;
      border-radius: 50%;
    }

    .skeleton-block {
      display: grid;
      gap: 8px;
    }

    .skeleton-block i {
      height: 12px;
    }

    .skeleton-block.wide i:nth-child(2) {
      width: 78%;
    }

    .action-skeleton i {
      height: 30px;
    }

    .talent-profile-body textarea {
      width: 100%;
      min-height: 86px;
      padding: 10px 12px;
      border: 1px solid #dbe5f4;
      border-radius: 10px;
      outline: 0;
      resize: vertical;
      color: #1f2a44;
    }

    .talent-records {
      display: grid;
      gap: 8px;
    }

    .talent-records span {
      padding: 8px 10px;
      border-radius: 9px;
      background: #f2f6fb;
      color: #465973;
      font-size: 13px;
      font-weight: 800;
    }

    @keyframes talent-skeleton {
      0% { background-position: 120% 0; }
      100% { background-position: -120% 0; }
    }

    @keyframes talent-list-fade {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .ai-selected {
      margin: 4px 0 14px !important;
      padding: 10px 12px;
      border: 1px solid #dbe8ff;
      border-radius: 10px;
      background: #f8fbff;
      color: #53657f;
      font-size: 13px;
      font-weight: 800;
    }

    .talent-profile-body {
      display: grid;
      gap: 12px;
      overflow: auto;
    }

    .talent-profile-body article,
    .talent-profile-hero {
      padding: 14px;
      border: 1px solid #e2eaf6;
      border-radius: 10px;
      background: #fbfdff;
    }

    .talent-profile-hero {
      display: flex;
      align-items: center;
      gap: 14px;
      background: linear-gradient(135deg, #f8fbff, #eef5ff);
    }

    .talent-profile-hero strong {
      display: block;
      color: #101828;
      font-size: 18px;
      font-weight: 950;
    }

    .talent-profile-hero em {
      color: #64748b;
      font-size: 13px;
      font-style: normal;
      font-weight: 800;
    }

    .talent-profile-body h3 {
      margin: 0 0 8px;
      color: #101828;
      font-size: 15px;
      font-weight: 950;
    }

    .talent-modal {
      max-height: calc(100vh - 48px);
      overflow: auto;
    }

    .talent-modal label {
      color: #1f2a44;
      font-size: 13px;
      font-weight: 900;
    }

    .talent-modal input,
    .talent-modal select,
    .talent-modal textarea {
      width: 100%;
      min-height: 40px;
      padding: 9px 11px;
      border: 1px solid #dbe5f4;
      border-radius: 8px;
      outline: 0;
      background: #fff;
      color: #13213a;
    }

    .talent-modal textarea {
      min-height: 88px;
      resize: vertical;
    }

    .talent-modal .check-line {
      display: flex;
      grid-auto-flow: column;
      align-items: center;
      justify-content: start;
      gap: 8px;
    }

    .talent-modal .check-line input {
      width: 16px;
      min-height: 16px;
      accent-color: #0f5eff;
    }

    @media (max-width: 1360px) {
      .enterprise-shell {
        grid-template-columns: 230px minmax(0, 1fr);
      }

      .home-view,
      .content-layout,
      .hunt-grid {
        grid-template-columns: minmax(0, 1fr) 320px;
      }

      .cadre-view,
      .referral-view {
        grid-template-columns: minmax(0, 1fr) 320px;
      }

      .publish-layout {
        grid-template-columns: minmax(0, 1fr) 350px;
      }

      .progress-card {
        grid-template-columns: 1fr;
      }

      .progress-card .donut {
        grid-row: auto;
      }

      .assistant-card ul {
        width: min(240px, 72%);
      }

      .talent-mini-grid,
      .alumni-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .metric-row,
      .metric-row.five {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .application-metrics {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }

    @media (max-width: 1280px) {
      .home-view,
      .content-layout,
      .hunt-grid,
      .cadre-view,
      .referral-view,
      .publish-layout {
        grid-template-columns: 1fr;
      }

      .cadre-view .right-stack,
      .referral-view .right-stack {
        grid-column: 1;
        grid-row: auto;
      }

      .right-stack {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .progress-card {
        grid-template-columns: 170px minmax(0, 1fr);
      }

      .progress-card .donut {
        grid-row: span 5;
      }
    }

    @media (max-width: 980px) {
      .enterprise-shell {
        grid-template-columns: 1fr;
      }

      .enterprise-sidebar {
        position: static;
        height: auto;
      }

      .side-nav {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .enterprise-top {
        flex-direction: column;
        align-items: stretch;
        padding-top: 12px;
      }

      .top-tools {
        flex-wrap: wrap;
      }

      .search-box {
        width: 100%;
      }

      .metric-row,
      .metric-row.five,
      .application-metrics {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .talent-mini-grid,
      .alumni-grid,
      .road-actions,
      .stepper-card,
      .form-grid,
      .filter-matrix,
      .analytics-grid,
      .settings-grid,
      .upgrade-modal-layout,
      .right-stack,
      .home-bottom,
      .two-col-panels {
        grid-template-columns: 1fr;
      }

      .hero-copy {
        width: auto;
        background: rgba(255, 255, 255, 0.74);
      }

      .mega-search,
      .filter-row,
      .spotlight-card,
      .talent-row,
      .hunt-title {
        grid-template-columns: 1fr;
      }

      .talent-card-side {
        padding-top: 14px;
        padding-left: 0;
        border-top: 1px solid #edf2f8;
        border-left: 0;
      }
    }

    @media (max-width: 640px) {
      .enterprise-main {
        padding-inline: 10px;
      }

      .metric-row,
      .metric-row.five,
      .application-metrics {
        grid-template-columns: 1fr;
      }

      .panel-card,
      .form-panel,
      .diagnosis-card,
      .table-panel,
      .metric-card {
        padding: 14px;
      }

      .hero-copy {
        padding: 28px 20px;
      }

      .upgrade-modal {
        padding: 18px;
      }

      .mock-qr {
        width: 178px;
        height: 178px;
      }

      .wechat-panel .modal-actions {
        flex-direction: column-reverse;
      }

      .wechat-panel .modal-actions button {
        width: 100%;
      }
    }

    @media (max-width: 1180px) {
      .requirement-layout {
        grid-template-columns: 1fr;
      }

      .attractiveness-panel {
        position: static;
      }

      .requirement-publish .publish-stepper {
        overflow-x: auto;
        grid-template-columns: repeat(6, minmax(160px, 1fr));
      }
    }

    @media (max-width: 720px) {
      .requirement-publish .publish-banner {
        min-height: 168px;
        padding: 20px;
      }

      .publish-hero-art {
        right: -62px;
        width: 250px;
        opacity: 0.32;
      }

      .publish-banner-copy {
        max-width: calc(100% - 18px);
      }

      .publish-banner-copy h1 {
        font-size: 28px;
      }

      .requirement-publish .publish-stepper {
        grid-template-columns: 1fr;
        overflow: visible;
      }

      .requirement-publish .publish-stepper button {
        display: none;
      }

      .requirement-publish .publish-stepper button.active {
        display: grid;
      }

      .requirement-publish .publish-stepper button.active::before,
      .requirement-publish .publish-stepper button::after {
        display: none;
      }

      .requirement-heading,
      .requirement-card {
        padding: 16px;
      }

      .requirement-heading {
        align-items: flex-start;
        flex-direction: column;
      }

      .skill-row,
      .language-control,
      .score-summary {
        grid-template-columns: 1fr;
      }

      .publish-field-grid,
      .upload-picker,
      .score-weight-grid {
        grid-template-columns: 1fr;
      }

      .publish-field-grid {
        padding: 16px;
      }

      .publish-section-heading {
        align-items: flex-start;
        flex-direction: column;
      }

      .section-actions,
      .modal-actions {
        align-items: stretch;
        flex-direction: column;
      }

      .section-actions button,
      .modal-actions button {
        width: 100%;
      }

      .publish-action-bar {
        align-items: stretch;
        flex-direction: column;
      }

      .publish-action-bar span {
        margin-right: 0;
      }

      .publish-action-bar .primary-btn,
      .publish-action-bar .ghost-btn,
      .publish-action-bar .text-btn {
        width: 100%;
      }
    }
  `,
})
export class CompanyConsolePage implements OnInit, OnDestroy {
  overview: CompanyOverview | null = null;
  applications: Application[] = [];
  activeView: CompanyView = 'home';
  activeTop: TopView = 'home';
  selectedStatus: CandidateStatus = 'all';
  selectedJobId: number | '' = '';
  loadingOverview = false;
  loadingApplications = false;
  error = '';
  message = '';
  updatingId: number | null = null;
  keyword = '';
  publishStep = 1;
  activeSectionId = 'basic-info';
  activeCadreTab = '全部';
  activeHuntTab = '推荐直聘';
  activeRoadTab: RoadTab = '全部活动';
  applicationPage = 1;
  roadPage = 1;
  selectedSchool = '全部学校';
  selectedSchoolFilter = '';
  talentTab: TalentTab = '推荐人才';
  sidebarCollapsed = false;
  detailPanel: DetailPanel | null = null;
  activeRoadDrawer: RoadshowDrawer = '';
  selectedRoadshow: RoadshowItem | null = null;
  editingRoadshowId: number | null = null;
  roadMoreMenuId: number | null = null;
  roadActionLoading = '';
  cancelRoadshowTarget: RoadshowItem | null = null;
  sendReminderConfirm = false;
  selectedVenueId: number | null = null;
  roadFiltersDraft: RoadshowFilters = this.emptyRoadFilters();
  roadFilters: RoadshowFilters = this.emptyRoadFilters();
  createSeminarDraft: RoadshowDraft = this.emptyRoadshowDraft();
  venueBookingDraft: VenueBookingDraft = this.emptyVenueBookingDraft();
  registrationFilters = { school: '全部学校', major: '全部专业', grade: '全部年级', status: '全部状态' };
  registrationStudents: RegistrationStudent[] = [
    { id: 1, name: '陈思语', school: '清华大学', major: '计算机科学与技术', grade: '2026 届', resume: 96, target: '算法工程师', time: '05-18 10:24', status: '待查看', selected: false },
    { id: 2, name: '李沐辰', school: '北京大学', major: '软件工程', grade: '2026 届', resume: 88, target: '后端开发工程师', time: '05-18 11:06', status: '已通过', selected: false },
    { id: 3, name: '周可欣', school: '浙江大学', major: '数据科学', grade: '2027 届', resume: 91, target: '数据分析师', time: '05-19 09:42', status: '已通知', selected: false },
    { id: 4, name: '王景行', school: '上海交通大学', major: '人工智能', grade: '2026 届', resume: 82, target: '产品经理', time: '05-19 15:18', status: '待查看', selected: false },
    { id: 5, name: '赵若琳', school: '复旦大学', major: '信息管理', grade: '2027 届', resume: 77, target: '运营管培生', time: '05-20 08:55', status: '待筛选', selected: false },
  ];
  selectedApplicationIds = new Set<number>();
  favoriteTalentNames = new Set<string>();
  talentPoolNames = new Set<string>();
  talentDraftFilters: TalentFilters = this.createEmptyTalentFilters();
  talentAppliedFilters: TalentFilters = this.createEmptyTalentFilters();
  talentFilterLoading = false;
  talentListLoading = false;
  talentSort: TalentSortOption = '综合排序';
  selectedTalentId: number | null = null;
  selectedTalentIds = new Set<number>();
  profileTalent: TalentCandidate | null = null;
  inviteTalentTarget: TalentCandidate | null = null;
  inviteDraft: TalentInviteDraft = this.emptyTalentInviteDraft();
  inviteSending = false;
  searcherDialogOpen = false;
  talentSearcherDraft: TalentSearcherDraft = this.emptyTalentSearcherDraft();
  savingTalentSearcher = false;
  pendingRemovePoolTalent: TalentCandidate | null = null;
  private talentFilterTimer: ReturnType<typeof setTimeout> | null = null;
  private talentListTimer: ReturnType<typeof setTimeout> | null = null;
  private talentPoolLoadingIds = new Set<number>();
  private talentProfileNotes = new Map<number, string>();
  private talentActionLog = new Map<number, string[]>();
  savedSearches: string[] = [];
  inviteToneIndex = 0;
  enabledSettings = new Set(['高匹配提醒', '面试提醒', '宣讲日报']);
  private fallbackTimer: ReturnType<typeof setTimeout> | null = null;
  private routeSub: Subscription | null = null;
  isCompanyUserMenuOpen = false;
  showCompanyLogoutConfirm = false;
  private companyUserMenuCloseTimer: ReturnType<typeof setTimeout> | null = null;
  analyticsRange: AnalyticsRange = '近30天';
  analyticsCompare = true;
  analyticsFilters: AnalyticsFilters = this.emptyAnalyticsFilters();
  selectedAnalyticsKpi = 'applications';
  selectedAnalyticsCity = '全部';
  selectedAnalyticsSchool = '全部';
  selectedAnalyticsSource = '全部';
  selectedAnalyticsFunction = '全部';
  highlightedAnalyticsSuggestionId = 'high-match';
  analyticsDrawer: AnalyticsDrawer | null = null;
  analyticsExportOpen = false;
  analyticsLastUpdated = '刚刚';
  jobConversionSearch = '';
  jobConversionRisk: AnalyticsRisk | '全部' = '全部';
  upgradeModalOpen = false;
  selectedUpgradePlanId: UpgradePlanId = 'pro';
  upgradeStep: UpgradeStep = 'plans';
  confirmingWechatPay = false;
  private upgradeAutoCloseTimer: ReturnType<typeof setTimeout> | null = null;

  readonly sideNav: NavItem[] = [
    { view: 'home', label: '企业首页', icon: '⌂' },
    { view: 'publish', label: '发布岗位', icon: '▣' },
    { view: 'applications', label: '投递管理', icon: '◈' },
    { view: 'talent', label: '人才发现', icon: '◎' },
    { view: 'cadres', label: '学生干部库', icon: '✦' },
    { view: 'hunt', label: '猎头直聘', icon: '◇' },
    { view: 'referral', label: '校友内推', icon: '↗' },
    { view: 'roadshow', label: '宣讲预约', icon: '□' },
    { view: 'analytics', label: '招聘数据', icon: '▥' },
    { view: 'settings', label: '设置中心', icon: '⚙' },
  ];

  readonly topNav: TopItem[] = [
    { key: 'home', label: '企业首页', view: 'home' },
    { key: 'campus', label: '校招计划', view: 'roadshow' },
    { key: 'jobs', label: '岗位管理', view: 'publish' },
    { key: 'talent', label: '人才库', view: 'talent' },
    { key: 'data', label: '数据洞察', view: 'analytics' },
    { key: 'collab', label: '协同管理', view: 'settings' },
  ];

  readonly upgradePlans: UpgradePlanOption[] = [
    {
      id: 'free',
      name: '基础版',
      price: '¥0',
      amount: 0,
      description: '适合体验基础招聘功能',
      benefits: ['AI筛选 100 次', '简历下载 20 份', '基础岗位曝光'],
    },
    {
      id: 'pro',
      name: '专业版',
      price: '¥299 / 月',
      amount: 299,
      description: '适合企业高效招聘',
      benefits: ['AI筛选 10000 次', '简历下载 2000 份', '宣讲席位 50 个', '岗位曝光增强'],
      recommended: true,
    },
  ];

  readonly statusSteps: Array<{ value: Exclude<CandidateStatus, 'all'>; label: string; short: string }> = [
    { value: 'submitted', label: '已提交', short: '待筛选' },
    { value: 'pending', label: '待处理', short: '待处理' },
    { value: 'viewed', label: '已查看', short: '筛选通过' },
    { value: 'interview', label: '面试中', short: '面试中' },
    { value: 'accepted', label: '已录用', short: '已录用' },
    { value: 'rejected', label: '已拒绝', short: '不合适' },
  ];

  readonly sectionConfig: SectionConfig[] = [
    {
      id: 'basic-info',
      no: 1,
      title: '基础信息',
      desc: '填写岗位属性',
      weight: 0.15,
      requiredFields: ['title', 'category', 'department', 'city', 'workMode', 'headcount', 'employmentType', 'graduationYear'],
      fields: [
        { key: 'title', label: '岗位名称', type: 'text', required: true, placeholder: '例如：推荐算法工程师（校招）' },
        { key: 'category', label: '岗位类别', type: 'select', required: true, options: ['技术研发', '产品', '运营', '设计', '市场', '数据分析', '职能支持', '管培生'] },
        { key: 'department', label: '所属部门', type: 'text', required: true, placeholder: '例如：推荐算法团队' },
        { key: 'city', label: '工作城市', type: 'text', required: true, placeholder: '例如：北京 / 上海 / 沈阳' },
        { key: 'address', label: '详细地址', type: 'text', placeholder: '园区、楼宇或校招办公点' },
        { key: 'workMode', label: '办公方式', type: 'select', required: true, options: ['现场办公', '混合办公', '远程协作'] },
        { key: 'headcount', label: '招聘人数', type: 'number', required: true, suffix: '人' },
        { key: 'employmentType', label: '用工类型', type: 'select', required: true, options: ['全职', '实习', '兼职', '校招管培'] },
        { key: 'graduationYear', label: '目标毕业年份', type: 'select', required: true, options: ['2026 届', '2027 届', '2028 届', '不限毕业年份'] },
      ],
    },
    {
      id: 'job-duty',
      no: 2,
      title: '岗位职责',
      desc: '描述工作内容',
      weight: 0.18,
      requiredFields: ['intro', 'responsibilities', 'dailyWork', 'businessDirection'],
      fields: [
        { key: 'intro', label: '岗位简介', type: 'textarea', required: true, minChars: 80, rows: 4, colSpan: 'full', placeholder: '用学生能理解的语言说明岗位使命、团队方向和工作价值。' },
        { key: 'responsibilities', label: '核心职责', type: 'tags', required: true, colSpan: 'full', options: ['参与核心系统研发', '负责数据分析建模', '推进产品需求落地', '支持业务增长实验', '沉淀技术文档', '跨团队项目协作'] },
        { key: 'dailyWork', label: '日常工作内容', type: 'textarea', required: true, minChars: 60, rows: 3, colSpan: 'full', placeholder: '补充候选人入职后每天会接触的任务、工具和协作节奏。' },
        { key: 'collaboration', label: '协作部门', type: 'tags', options: ['产品', '研发', '运营', '设计', '数据', '市场', '销售', 'HRBP'] },
        { key: 'reportingTo', label: '汇报对象', type: 'text', placeholder: '例如：算法负责人 / 项目经理' },
        { key: 'workScene', label: '工作场景', type: 'select', options: ['真实业务项目', '创新孵化项目', '客户现场支持', '校招生训练营', '轮岗实践'] },
        { key: 'travelRequired', label: '是否需要出差', type: 'toggle' },
        { key: 'businessDirection', label: '项目/业务方向', type: 'text', required: true, placeholder: '例如：内容推荐、智能制造、企业服务' },
      ],
    },
    {
      id: 'requirements',
      no: 3,
      title: '任职要求',
      desc: '设置人才条件',
      weight: 0.2,
      requiredFields: ['education', 'majors', 'skills', 'experience'],
      fields: [
        { key: 'education', label: '学历要求', type: 'select', required: true, options: ['不限', '大专', '本科', '硕士', '博士'] },
        { key: 'majors', label: '专业要求', type: 'tags', required: true, options: ['不限专业', '计算机科学与技术', '软件工程', '人工智能', '数据科学', '统计学', '信息管理'] },
        { key: 'skills', label: '技能要求', type: 'tags', required: true, colSpan: 'full', options: ['Python', 'Java', 'SQL', '数据分析', '机器学习', '产品分析', '用户研究', 'AIGC 应用'] },
        { key: 'experience', label: '经验要求', type: 'select', required: true, options: ['不限', '应届毕业生', '有相关实习', '1年以内', '1至3年', '3年以上'] },
        { key: 'certificates', label: '证书要求', type: 'tags', options: ['大学英语六级', '计算机等级考试', '软考证书', 'PMP', '数据分析师证书'] },
        { key: 'languages', label: '语言要求', type: 'tags', options: ['英语四级', '英语六级', '可英文沟通', '日语 N2', '双语工作'] },
        { key: 'qualities', label: '性格特质', type: 'tags', options: ['逻辑分析', '主动学习', '沟通协作', '责任心', '创新意识', '抗压能力', '结果导向'] },
        { key: 'bonusItems', label: '加分项', type: 'tags', options: ['竞赛经历', '科研项目', '开源贡献', '实习经历', '论文或专利', '学生干部经历'] },
        { key: 'exclusionNote', label: '不符合项说明', type: 'textarea', rows: 3, colSpan: 'full', placeholder: '可说明暂不匹配的背景，减少无效投递。' },
      ],
    },
    {
      id: 'growth',
      no: 4,
      title: '薪酬与成长',
      desc: '展示发展空间',
      weight: 0.15,
      requiredFields: ['salaryMin', 'salaryMax', 'benefits', 'promotionPath'],
      fields: [
        { key: 'salaryMin', label: '最低薪资', type: 'number', required: true, suffix: 'k/月' },
        { key: 'salaryMax', label: '最高薪资', type: 'number', required: true, suffix: 'k/月' },
        { key: 'bonus', label: '奖金绩效', type: 'text', placeholder: '例如：年终奖、项目奖金、季度绩效' },
        { key: 'benefits', label: '福利待遇', type: 'tags', required: true, options: ['五险一金', '补充医疗', '住房补贴', '餐补', '弹性工作', '年度体检', '节日福利'] },
        { key: 'training', label: '培训机制', type: 'textarea', rows: 3, placeholder: '说明入职培训、专业课程和训练营安排。' },
        { key: 'mentor', label: '导师制度', type: 'textarea', rows: 3, placeholder: '说明导师、Buddy 或业务教练支持。' },
        { key: 'promotionPath', label: '晋升路径', type: 'textarea', required: true, rows: 3, colSpan: 'full', minChars: 50, placeholder: '说明校招生从入职到独立负责项目的成长路径。' },
        { key: 'conversion', label: '转正机会', type: 'select', options: ['可转正', '优秀者优先转正', '项目制评估', '暂无转正'] },
        { key: 'growthResources', label: '成长资源', type: 'tags', options: ['技术分享', '内训课程', '外部认证', '轮岗机会', '管理培训', '创新项目'] },
      ],
    },
    {
      id: 'highlights',
      no: 5,
      title: '企业亮点',
      desc: '呈现文化福利',
      weight: 0.17,
      requiredFields: ['companyIntro', 'teamHighlights'],
      fields: [
        { key: 'companyIntro', label: '企业简介', type: 'textarea', required: true, rows: 4, minChars: 80, colSpan: 'full', placeholder: '介绍公司业务、规模、行业位置和校招承诺。' },
        { key: 'businessAdvantage', label: '业务优势', type: 'textarea', rows: 3, placeholder: '例如：核心产品、行业客户、技术壁垒。' },
        { key: 'teamHighlights', label: '团队亮点', type: 'tags', required: true, options: ['年轻团队', '技术氛围强', '业务增长快', '导师资源丰富', '跨部门协作', '大厂背景成员'] },
        { key: 'officeEnvironment', label: '办公环境', type: 'textarea', rows: 3, placeholder: '描述办公空间、设施和工作氛围。' },
        { key: 'culture', label: '企业文化', type: 'tags', options: ['开放透明', '长期主义', '鼓励创新', '结果导向', '重视人才培养', '协作友好'] },
        { key: 'alumniCase', label: '校友案例', type: 'textarea', rows: 3, placeholder: '可补充东北大学校友成长案例。' },
        { key: 'projectResults', label: '项目成果', type: 'textarea', rows: 3, placeholder: '展示团队项目、业务成果或技术影响力。' },
        { key: 'mediaAssets', label: '图片/视频素材', type: 'upload', options: ['企业环境图', '团队合照', '产品截图', '宣讲视频', '项目展示图'] },
      ],
    },
    {
      id: 'publish-settings',
      no: 6,
      title: '发布设置',
      desc: '确认投放渠道',
      weight: 0.15,
      requiredFields: ['validUntil', 'publicVisible', 'channelConfirm'],
      fields: [
        { key: 'validUntil', label: '岗位有效期', type: 'date', required: true },
        { key: 'publicVisible', label: '是否公开', type: 'toggle', required: true },
        { key: 'allowMultipleApply', label: '是否允许多岗位投递', type: 'toggle' },
        { key: 'aiScreening', label: '是否启用 AI 初筛', type: 'toggle' },
        { key: 'autoMatch', label: '是否开启简历自动匹配', type: 'toggle' },
        { key: 'syncRoadshow', label: '是否同步到宣讲会', type: 'toggle' },
        { key: 'externalLink', label: '外部投递链接', type: 'url', colSpan: 'full', placeholder: 'https://careers.example.com/job/123' },
        { key: 'channelConfirm', label: '发布渠道确认', type: 'tags', required: true, colSpan: 'full', options: ['NeuOffer 学生端', '东北大学校招专区', '企业官网', '宣讲会页面', '内推渠道'] },
      ],
    },
  ];
  readonly publishSteps = this.sectionConfig;
  readonly publishDraftStorageKey = 'neuoffer.company.publishDraft.v2';
  publishDraft: PublishDraft = this.createEmptyPublishDraft();
  customTagDraft: Partial<Record<PublishFieldKey, string>> = {};
  highlightTarget: PublishFieldKey | '' = '';
  lastSavedAt = '刚刚';
  draftSaveStatus: DraftSaveStatus = 'saved';
  hasUnsavedDraft = false;
  showScoreGuide = false;
  showPreviewDrawer = false;
  publishBlockerMessage = '';
  showLowScoreConfirm = false;
  lowScoreMessage = '';
  publishSuccessMessage = '';
  publishing = false;
  scoreDeltaText = '';
  private autosaveTimer: ReturnType<typeof setTimeout> | null = null;
  private scoreDeltaTimer: ReturnType<typeof setTimeout> | null = null;
  private publishTimer: ReturnType<typeof setTimeout> | null = null;
  private lastAttractionScore = 12;
  readonly progressItems = [
    { label: '职位发布', value: 85 },
    { label: '简历筛选', value: 72 },
    { label: '面试安排', value: 68 },
    { label: 'Offer 发放', value: 56 },
  ];

  recommendedTalents: TalentCandidate[] = [
    {
      id: 1001,
      name: '张一鸣',
      avatar: '/company-assets/avatar-zhang.png',
      gender: '男',
      age: 24,
      school: '清华大学',
      major: '计算机科学与技术',
      degree: '硕士',
      grade: '2026届',
      role: '算法工程师',
      targetRole: '算法工程师',
      tags: ['Python', '机器学习', 'NLP', '深度学习'],
      skills: ['Python', '机器学习', 'NLP', '深度学习'],
      studentLeader: '学生会干部',
      competition: 'ACM',
      score: 94,
      matchScore: 94,
      isCollected: true,
      isInTalentPool: true,
      isAvailable: true,
      internship: '字节跳动 · 推荐算法实习生',
      project: '大规模推荐排序模型优化项目',
      projects: ['大规模推荐排序模型优化项目', '多任务学习 CTR/CVR 联合建模'],
      aiReason: '算法关键词、推荐项目和大厂实习高度贴合当前算法岗位。',
      educationBackground: '清华大学计算机科学与技术硕士，研究方向为推荐系统与自然语言处理。',
      jobIntentions: ['算法工程师', '推荐算法', 'NLP 算法'],
      projectExperiences: ['负责特征工程与离线评估体系，AUC 提升 3.6%。', '参与大模型文本召回实验，完成数据清洗与指标看板。'],
      internshipExperiences: ['字节跳动推荐算法实习 5 个月，参与短视频推荐链路优化。'],
      competitionExperiences: ['ACM 区域赛银奖', '大创项目国家级结题'],
      studentLeaderExperiences: ['研究生会技术部负责人，组织算法分享会 8 场。'],
      recommendedReason: '技术栈、实习经历和项目复杂度均匹配算法团队的高潜要求。',
      riskTips: ['偏算法研究方向，需确认对业务落地节奏的适应度。'],
      lastActiveDays: 1,
      availableTime: '本周三 15:00 后可约',
    },
    {
      id: 1002,
      name: '李思雨',
      avatar: '/company-assets/avatar-li.png',
      gender: '女',
      age: 23,
      school: '北京大学',
      major: '软件工程',
      degree: '硕士',
      grade: '2026届',
      role: '后端开发工程师',
      targetRole: '后端开发工程师',
      tags: ['Java', '数据库', '分布式系统', '项目管理'],
      skills: ['Java', '数据库', '分布式系统', '项目管理'],
      studentLeader: '班委',
      competition: '挑战杯',
      score: 91,
      matchScore: 91,
      isCollected: false,
      isInTalentPool: true,
      isAvailable: true,
      internship: '腾讯科技 · 后端开发实习生',
      project: '高并发订单服务拆分与压测项目',
      projects: ['高并发订单服务拆分与压测项目', '校园二手交易平台后端架构'],
      aiReason: 'Java、数据库和分布式项目经历与后端开发 JD 强相关。',
      educationBackground: '北京大学软件工程硕士，主修分布式系统与数据库课程。',
      jobIntentions: ['后端开发工程师', '平台研发', 'Java 研发'],
      projectExperiences: ['完成订单服务接口拆分、缓存策略和压测方案。', '设计 MySQL 表结构与权限模型，支撑 1 万+ 校园用户。'],
      internshipExperiences: ['腾讯后端实习 4 个月，参与业务中台接口开发。'],
      competitionExperiences: ['挑战杯校级一等奖'],
      studentLeaderExperiences: ['班级学习委员，组织工程实践小组复盘。'],
      recommendedReason: '工程实践扎实，适合基础架构或业务后端校招岗位。',
      riskTips: ['需补充更完整的线上故障处理经历。'],
      lastActiveDays: 2,
      availableTime: '明天 10:30 可约',
    },
    {
      id: 1003,
      name: '王浩然',
      avatar: '/company-assets/avatar-wang.png',
      gender: '男',
      age: 22,
      school: '浙江大学',
      major: '人工智能',
      degree: '硕士',
      grade: '2025届',
      role: '算法工程师',
      targetRole: '算法工程师',
      tags: ['Python', '机器学习', '计算机视觉', '深度学习'],
      skills: ['Python', '机器学习', '计算机视觉', '深度学习'],
      studentLeader: '否',
      competition: '数学建模',
      score: 89,
      matchScore: 89,
      isCollected: true,
      isInTalentPool: false,
      isAvailable: true,
      internship: '商汤科技 · 计算机视觉实习生',
      project: '多模态图像识别模型优化',
      projects: ['多模态图像识别模型优化', '工业缺陷检测轻量化模型'],
      aiReason: '视觉算法、深度学习和实习方向与算法岗位高度一致。',
      educationBackground: '浙江大学人工智能硕士，研究方向为多模态视觉理解。',
      jobIntentions: ['算法工程师', '计算机视觉算法'],
      projectExperiences: ['将检测模型推理耗时降低 18%。', '构建 12 万张图像标注数据处理流程。'],
      internshipExperiences: ['商汤科技视觉算法实习 6 个月，负责模型评估与实验对比。'],
      competitionExperiences: ['数学建模国家二等奖'],
      studentLeaderExperiences: ['无学生干部经历，长期参与实验室项目协作。'],
      recommendedReason: '项目深度突出，适合视觉智能与内容理解团队。',
      riskTips: ['学生干部经历较少，需在面试中确认沟通协作风格。'],
      lastActiveDays: 3,
      availableTime: '本周五 14:00 可约',
    },
    {
      id: 1004,
      name: '陈思雨',
      avatar: '/company-assets/avatar-chen.png',
      gender: '女',
      age: 22,
      school: '上海交通大学',
      major: '数据科学与大数据技术',
      degree: '本科',
      grade: '2025届',
      role: '数据分析师',
      targetRole: '数据分析师',
      tags: ['Python', '数据分析', '数据库', '项目管理'],
      skills: ['Python', '数据分析', '数据库', '项目管理'],
      studentLeader: '社团负责人',
      competition: '互联网+',
      score: 86,
      matchScore: 86,
      isCollected: false,
      isInTalentPool: false,
      isAvailable: true,
      internship: '阿里巴巴 · 数据分析实习生',
      project: '用户增长归因分析看板',
      projects: ['用户增长归因分析看板', '校园消费行为数据挖掘'],
      aiReason: '数据分析技能、增长项目和业务洞察经验匹配数据分析岗位。',
      educationBackground: '上海交通大学数据科学与大数据技术本科。',
      jobIntentions: ['数据分析师', '商业分析'],
      projectExperiences: ['搭建留存、转化和渠道归因看板。', '用聚类方法识别校园消费人群。'],
      internshipExperiences: ['阿里巴巴数据分析实习，负责周报自动化与异常归因。'],
      competitionExperiences: ['互联网+ 省级银奖'],
      studentLeaderExperiences: ['数据分析社团负责人，组织 SQL 训练营。'],
      recommendedReason: '数据工具熟练，业务表达能力较强，可快速进入分析岗位。',
      riskTips: ['偏增长分析，需确认对财务或供应链场景的兴趣。'],
      lastActiveDays: 1,
      availableTime: '今天 18:00 后可约',
    },
    {
      id: 1005,
      name: '周子涵',
      avatar: '/company-assets/avatar-zhou.png',
      gender: '男',
      age: 23,
      school: '东北大学',
      major: '自动化',
      degree: '硕士',
      grade: '研二',
      role: '后端开发工程师',
      targetRole: '后端开发工程师',
      tags: ['Java', '数据库', '分布式系统', 'Python'],
      skills: ['Java', '数据库', '分布式系统', 'Python'],
      studentLeader: '团支书',
      competition: '蓝桥杯',
      score: 84,
      matchScore: 84,
      isCollected: false,
      isInTalentPool: false,
      isAvailable: false,
      internship: '京东科技 · 测试开发实习生',
      project: '自动化回归测试与质量平台建设',
      projects: ['自动化回归测试与质量平台建设', 'IoT 设备数据采集服务'],
      aiReason: '工程质量、自动化和服务端开发经历适合后端研发培养。',
      educationBackground: '东北大学自动化硕士，具备控制系统与软件工程交叉背景。',
      jobIntentions: ['后端开发工程师', '测试开发工程师'],
      projectExperiences: ['搭建接口自动化回归流程，覆盖 120+ 接口。', '实现 IoT 设备消息入库和告警服务。'],
      internshipExperiences: ['京东科技测试开发实习，参与质量平台需求迭代。'],
      competitionExperiences: ['蓝桥杯省级一等奖'],
      studentLeaderExperiences: ['团支书，负责团日活动和班级就业信息同步。'],
      recommendedReason: '稳定性较好，适合质量工程、后端工程化方向。',
      riskTips: ['当前可预约时间较少，需要提前沟通档期。'],
      lastActiveDays: 6,
      availableTime: '下周一 16:00 可约',
    },
    {
      id: 1006,
      name: '林若溪',
      avatar: '/company-assets/avatar-lin.png',
      gender: '女',
      age: 21,
      school: '南京大学',
      major: '信息管理与信息系统',
      degree: '本科',
      grade: '2027届',
      role: '产品经理',
      targetRole: '产品经理',
      tags: ['数据分析', '项目管理', '数据库'],
      skills: ['数据分析', '项目管理', '数据库'],
      studentLeader: '学生会干部',
      competition: '大创项目',
      score: 82,
      matchScore: 82,
      isCollected: false,
      isInTalentPool: false,
      isAvailable: true,
      internship: '美团 · 产品运营实习生',
      project: '校园服务小程序需求调研与迭代',
      projects: ['校园服务小程序需求调研与迭代', '用户分层运营实验'],
      aiReason: '产品调研、数据分析和学生组织经历匹配产品经理岗位。',
      educationBackground: '南京大学信息管理与信息系统本科。',
      jobIntentions: ['产品经理', '产品运营'],
      projectExperiences: ['完成 300 份用户访谈和需求优先级排序。', '推动小程序留存提升 9%。'],
      internshipExperiences: ['美团产品运营实习，参与商家工具需求梳理。'],
      competitionExperiences: ['大创项目省级立项'],
      studentLeaderExperiences: ['校学生会权益部负责人，推动校园服务反馈机制。'],
      recommendedReason: '具备用户理解和跨部门协调经验，适合校招产品岗位。',
      riskTips: ['技术背景较轻，需确认复杂技术产品理解能力。'],
      lastActiveDays: 2,
      availableTime: '本周四 19:00 可约',
    },
    {
      id: 1007,
      name: '赵宇航',
      avatar: '/company-assets/avatar-zhao.png',
      gender: '男',
      age: 24,
      school: '西安交通大学',
      major: '电子信息工程',
      degree: '硕士',
      grade: '研三',
      role: '前端开发工程师',
      targetRole: '前端开发工程师',
      tags: ['Java', '数据库', '项目管理'],
      skills: ['Java', '数据库', '项目管理'],
      studentLeader: '班委',
      competition: '互联网+',
      score: 81,
      matchScore: 81,
      isCollected: true,
      isInTalentPool: false,
      isAvailable: true,
      internship: '小米 · 前端开发实习生',
      project: '低代码数据看板搭建平台',
      projects: ['低代码数据看板搭建平台', '设备管理后台前端重构'],
      aiReason: '前端工程项目、后台系统和沟通经验适合企业端前端岗位。',
      educationBackground: '西安交通大学电子信息工程硕士。',
      jobIntentions: ['前端开发工程师', '全栈开发'],
      projectExperiences: ['设计可拖拽图表配置面板。', '完成 20+ 页面组件化重构。'],
      internshipExperiences: ['小米前端实习 5 个月，参与设备管理后台迭代。'],
      competitionExperiences: ['互联网+ 校级金奖'],
      studentLeaderExperiences: ['班级组织委员，负责就业与活动通知。'],
      recommendedReason: '有后台产品经验，适合 B 端前端研发团队。',
      riskTips: ['核心筛选技能未覆盖 JavaScript 标签，可进一步核实技术栈。'],
      lastActiveDays: 4,
      availableTime: '本周六 10:00 可约',
    },
    {
      id: 1008,
      name: '吴嘉宁',
      avatar: '/company-assets/avatar-wu.png',
      gender: '女',
      age: 23,
      school: '哈尔滨工业大学',
      major: '人工智能',
      degree: '博士',
      grade: '研三',
      role: '算法工程师',
      targetRole: '算法工程师',
      tags: ['Python', '深度学习', 'NLP', '机器学习'],
      skills: ['Python', '深度学习', 'NLP', '机器学习'],
      studentLeader: '否',
      competition: '挑战杯',
      score: 90,
      matchScore: 90,
      isCollected: false,
      isInTalentPool: true,
      isAvailable: true,
      internship: '科大讯飞 · NLP 算法研究实习',
      project: '中文长文本摘要与问答模型',
      projects: ['中文长文本摘要与问答模型', '领域知识增强检索实验'],
      aiReason: '博士背景、NLP 项目和论文经历对算法岗位有明显优势。',
      educationBackground: '哈尔滨工业大学人工智能博士，研究方向为自然语言处理。',
      jobIntentions: ['算法工程师', 'NLP 算法'],
      projectExperiences: ['完成 RAG 检索增强实验，答案准确率提升 7%。', '发表中文信息处理方向论文 2 篇。'],
      internshipExperiences: ['科大讯飞 NLP 算法研究实习，参与模型评测。'],
      competitionExperiences: ['挑战杯省级特等奖'],
      studentLeaderExperiences: ['无学生干部经历，长期担任课题组论文分享主持。'],
      recommendedReason: '科研能力强，适合 NLP、搜索和大模型应用团队。',
      riskTips: ['博士候选人期望较高，需要确认岗位成长路径与薪酬区间。'],
      lastActiveDays: 1,
      availableTime: '今天 20:00 可约',
    },
    {
      id: 1009,
      name: '孙亦辰',
      avatar: '/company-assets/avatar-sun.png',
      gender: '男',
      age: 22,
      school: '北京航空航天大学',
      major: '软件工程',
      degree: '本科',
      grade: '2024级',
      role: '后端开发工程师',
      targetRole: '后端开发工程师',
      tags: ['Java', '数据库', '分布式系统'],
      skills: ['Java', '数据库', '分布式系统'],
      studentLeader: '社团负责人',
      competition: 'ACM',
      score: 83,
      matchScore: 83,
      isCollected: false,
      isInTalentPool: false,
      isAvailable: true,
      internship: '百度 · 后端研发实习生',
      project: '知识库权限与检索服务',
      projects: ['知识库权限与检索服务', '校园社团活动报名系统'],
      aiReason: '后端实习、数据库和 ACM 经历对研发岗有较强支撑。',
      educationBackground: '北京航空航天大学软件工程本科。',
      jobIntentions: ['后端开发工程师', '平台研发'],
      projectExperiences: ['实现 RBAC 权限模型和全文检索接口。', '负责社团系统后端接口与部署。'],
      internshipExperiences: ['百度后端研发实习，参与知识库服务开发。'],
      competitionExperiences: ['ACM 校赛一等奖'],
      studentLeaderExperiences: ['开源社团负责人，组织技术工作坊。'],
      recommendedReason: '工程能力稳定，适合后端基础研发储备。',
      riskTips: ['毕业时间较早，需确认当前可入职周期。'],
      lastActiveDays: 5,
      availableTime: '明天 17:00 可约',
    },
    {
      id: 1010,
      name: '郑雅琪',
      avatar: '/company-assets/avatar-zheng.png',
      gender: '女',
      age: 22,
      school: '同济大学',
      major: '会计学',
      degree: '本科',
      grade: '2026届',
      role: '财务管培生',
      targetRole: '财务管培生',
      tags: ['财务建模', '数据分析', '项目管理'],
      skills: ['财务建模', '数据分析', '项目管理'],
      studentLeader: '班委',
      competition: '正大杯',
      score: 87,
      matchScore: 87,
      isCollected: true,
      isInTalentPool: false,
      isAvailable: true,
      internship: '普华永道 · 审计实习生',
      project: '上市公司财务分析与估值模型',
      projects: ['上市公司财务分析与估值模型', '企业预算滚动预测模型'],
      aiReason: '会计背景、财务建模和审计实习匹配财务管培生岗位。',
      educationBackground: '同济大学会计学本科，辅修数据分析。',
      jobIntentions: ['财务管培生', '财务分析'],
      projectExperiences: ['搭建三张表联动估值模型。', '完成预算差异分析和成本结构拆解。'],
      internshipExperiences: ['普华永道审计实习，参与制造业年审底稿整理。'],
      competitionExperiences: ['正大杯市场调查省赛二等奖'],
      studentLeaderExperiences: ['班级生活委员，负责班级费用和活动预算。'],
      recommendedReason: '专业、证书准备和实习经历完整，适合财务储备岗位。',
      riskTips: ['需确认是否接受轮岗和异地培养安排。'],
      lastActiveDays: 2,
      availableTime: '本周五 11:00 可约',
    },
    {
      id: 1011,
      name: '何景言',
      avatar: '/company-assets/avatar-he.png',
      gender: '男',
      age: 23,
      school: '东北大学',
      major: '工商管理',
      degree: '硕士',
      grade: '研二',
      role: '市场运营',
      targetRole: '市场运营',
      tags: ['数据分析', '项目管理', 'Python'],
      skills: ['数据分析', '项目管理', 'Python'],
      studentLeader: '学生会干部',
      competition: '商业精英挑战赛',
      score: 79,
      matchScore: 79,
      isCollected: false,
      isInTalentPool: false,
      isAvailable: true,
      internship: '快手 · 用户运营实习生',
      project: '校园品牌增长活动策划',
      projects: ['校园品牌增长活动策划', '社群裂变增长实验'],
      aiReason: '运营活动、数据复盘和学生会经历匹配市场运营岗位。',
      educationBackground: '东北大学工商管理硕士。',
      jobIntentions: ['市场运营', '用户运营'],
      projectExperiences: ['策划校园品牌活动，新增线索 1800+。', '搭建社群活跃度指标体系。'],
      internshipExperiences: ['快手用户运营实习，负责活动复盘和内容排期。'],
      competitionExperiences: ['商业精英挑战赛全国三等奖'],
      studentLeaderExperiences: ['校学生会外联部部长，统筹企业合作活动。'],
      recommendedReason: '适合需要校园触达、社群运营和项目推进的岗位。',
      riskTips: ['技术能力不是核心优势，避免推荐纯数据开发岗位。'],
      lastActiveDays: 3,
      availableTime: '明天 19:30 可约',
    },
    {
      id: 1012,
      name: '马知远',
      avatar: '/company-assets/avatar-ma.png',
      gender: '男',
      age: 24,
      school: '南京大学',
      major: '金融学',
      degree: '硕士',
      grade: '2025届',
      role: '财务管培生',
      targetRole: '财务管培生',
      tags: ['财务建模', '数据分析', 'Python'],
      skills: ['财务建模', '数据分析', 'Python'],
      studentLeader: '团支书',
      competition: '正大杯',
      score: 85,
      matchScore: 85,
      isCollected: false,
      isInTalentPool: true,
      isAvailable: false,
      internship: '招商银行 · 公司金融实习生',
      project: '新能源企业授信分析模型',
      projects: ['新能源企业授信分析模型', '行业景气度指标跟踪'],
      aiReason: '金融背景、建模能力和银行实习适合财务管理培养方向。',
      educationBackground: '南京大学金融学硕士。',
      jobIntentions: ['财务管培生', '金融分析'],
      projectExperiences: ['完成企业现金流压力测试。', '跟踪新能源行业 12 个核心指标。'],
      internshipExperiences: ['招商银行公司金融实习，参与授信材料整理。'],
      competitionExperiences: ['正大杯全国优秀奖'],
      studentLeaderExperiences: ['团支书，组织职业规划主题班会。'],
      recommendedReason: '金融分析与财务建模兼具，适合财务轮岗培养。',
      riskTips: ['当前预约窗口较窄，需提前锁定沟通时间。'],
      lastActiveDays: 8,
      availableTime: '下周二 14:30 可约',
    },
    {
      id: 1013,
      name: '唐予安',
      avatar: '/company-assets/avatar-tang.png',
      gender: '女',
      age: 22,
      school: '西安交通大学',
      major: '数据科学与大数据技术',
      degree: '本科',
      grade: '2026届',
      role: '数据分析师',
      targetRole: '数据分析师',
      tags: ['Python', '数据分析', '机器学习', '数据库'],
      skills: ['Python', '数据分析', '机器学习', '数据库'],
      studentLeader: '否',
      competition: '数学建模',
      score: 84,
      matchScore: 84,
      isCollected: false,
      isInTalentPool: false,
      isAvailable: true,
      internship: '网易 · 商业分析实习生',
      project: '游戏用户生命周期分析',
      projects: ['游戏用户生命周期分析', 'A/B 实验指标分析'],
      aiReason: '数据分析、机器学习和实验分析能力匹配业务分析岗位。',
      educationBackground: '西安交通大学数据科学与大数据技术本科。',
      jobIntentions: ['数据分析师', '商业分析'],
      projectExperiences: ['建立用户生命周期分层，识别流失风险用户。', '分析活动 A/B 实验并给出优化方案。'],
      internshipExperiences: ['网易商业分析实习，参与游戏运营数据复盘。'],
      competitionExperiences: ['数学建模省级一等奖'],
      studentLeaderExperiences: ['无学生干部经历，担任课程项目组长。'],
      recommendedReason: '分析链路完整，适合数据驱动型业务团队。',
      riskTips: ['缺少正式组织管理经历，需关注跨团队推动力。'],
      lastActiveDays: 1,
      availableTime: '今天 16:00 可约',
    },
    {
      id: 1014,
      name: '许明澈',
      avatar: '/company-assets/avatar-xu.png',
      gender: '男',
      age: 23,
      school: '哈尔滨工业大学',
      major: '自动化',
      degree: '硕士',
      grade: '研一',
      role: '供应链管理',
      targetRole: '供应链管理',
      tags: ['数据分析', '项目管理', 'Python'],
      skills: ['数据分析', '项目管理', 'Python'],
      studentLeader: '班委',
      competition: '大创项目',
      score: 78,
      matchScore: 78,
      isCollected: false,
      isInTalentPool: false,
      isAvailable: true,
      internship: '京东方 · 供应链计划实习生',
      project: '生产排程优化与库存预警',
      projects: ['生产排程优化与库存预警', '设备维护数据分析'],
      aiReason: '自动化背景、计划实习和数据分析能力适合供应链管理岗位。',
      educationBackground: '哈尔滨工业大学自动化硕士。',
      jobIntentions: ['供应链管理', '运营管理'],
      projectExperiences: ['基于历史需求构建库存预警规则。', '梳理生产排程瓶颈并提出优化建议。'],
      internshipExperiences: ['京东方供应链计划实习，跟进物料到货与排产。'],
      competitionExperiences: ['大创项目校级优秀结题'],
      studentLeaderExperiences: ['班级组织委员，负责竞赛报名和实践活动。'],
      recommendedReason: '适合制造、供应链计划和运营管理培养方向。',
      riskTips: ['匹配度中高，建议结合岗位地区偏好进一步确认。'],
      lastActiveDays: 4,
      availableTime: '本周四 13:30 可约',
    },
    {
      id: 1015,
      name: '钱婧怡',
      avatar: '/company-assets/avatar-qian.png',
      gender: '女',
      age: 22,
      school: '北京航空航天大学',
      major: '信息管理与信息系统',
      degree: '本科',
      grade: '2027届',
      role: '产品经理',
      targetRole: '产品经理',
      tags: ['数据分析', '项目管理', '数据库'],
      skills: ['数据分析', '项目管理', '数据库'],
      studentLeader: '学生会干部',
      competition: '挑战杯',
      score: 80,
      matchScore: 80,
      isCollected: false,
      isInTalentPool: false,
      isAvailable: true,
      internship: '滴滴 · 产品实习生',
      project: '出行优惠券策略后台',
      projects: ['出行优惠券策略后台', '校园导航产品原型'],
      aiReason: '产品实习和数据分析能力可支撑产品经理岗位筛选。',
      educationBackground: '北京航空航天大学信息管理与信息系统本科。',
      jobIntentions: ['产品经理', '策略产品'],
      projectExperiences: ['梳理优惠券配置流程并输出 PRD。', '完成校园导航原型和可用性测试。'],
      internshipExperiences: ['滴滴产品实习，参与策略后台需求迭代。'],
      competitionExperiences: ['挑战杯校级一等奖'],
      studentLeaderExperiences: ['学生会学习发展部副部长。'],
      recommendedReason: '适合策略后台、运营工具和数据产品方向。',
      riskTips: ['项目技术深度一般，技术面需关注逻辑拆解。'],
      lastActiveDays: 2,
      availableTime: '本周三 20:00 可约',
    },
    {
      id: 1016,
      name: '韩泽宇',
      avatar: '/company-assets/avatar-han.png',
      gender: '男',
      age: 25,
      school: '同济大学',
      major: '电子信息工程',
      degree: '硕士',
      grade: '研三',
      role: '前端开发工程师',
      targetRole: '前端开发工程师',
      tags: ['Java', '数据库', '分布式系统'],
      skills: ['Java', '数据库', '分布式系统'],
      studentLeader: '否',
      competition: '蓝桥杯',
      score: 76,
      matchScore: 76,
      isCollected: false,
      isInTalentPool: false,
      isAvailable: false,
      internship: '蔚来 · 工具平台开发实习生',
      project: '测试数据可视化平台',
      projects: ['测试数据可视化平台', '车端日志检索工具'],
      aiReason: '有平台开发经验，但前端专属技能标签需要进一步核实。',
      educationBackground: '同济大学电子信息工程硕士。',
      jobIntentions: ['前端开发工程师', '工具平台开发'],
      projectExperiences: ['实现数据图表配置、筛选和导出功能。', '接入日志检索 API 并优化查询体验。'],
      internshipExperiences: ['蔚来工具平台开发实习，参与研发效能工具。'],
      competitionExperiences: ['蓝桥杯省级二等奖'],
      studentLeaderExperiences: ['无学生干部经历。'],
      recommendedReason: '平台开发经验可迁移到企业端前端工具场景。',
      riskTips: ['前端框架经验未明确，建议邀约前查看作品集。'],
      lastActiveDays: 9,
      availableTime: '下周三 18:00 可约',
    },
    {
      id: 1017,
      name: '罗欣然',
      avatar: '/company-assets/avatar-luo.png',
      gender: '女',
      age: 22,
      school: '东北大学',
      major: '会计学',
      degree: '本科',
      grade: '2025届',
      role: '财务管培生',
      targetRole: '财务管培生',
      tags: ['财务建模', '数据分析', '数据库'],
      skills: ['财务建模', '数据分析', '数据库'],
      studentLeader: '团支书',
      competition: '商业精英挑战赛',
      score: 82,
      matchScore: 82,
      isCollected: false,
      isInTalentPool: false,
      isAvailable: true,
      internship: '德勤 · 税务实习生',
      project: '企业税务风险指标库',
      projects: ['企业税务风险指标库', '财务共享流程优化调研'],
      aiReason: '会计专业、税务实习和财务建模能力匹配财务管培方向。',
      educationBackground: '东北大学会计学本科。',
      jobIntentions: ['财务管培生', '税务专员'],
      projectExperiences: ['梳理税务风险指标并建立评分表。', '调研财务共享中心流程瓶颈。'],
      internshipExperiences: ['德勤税务实习，参与企业税务申报材料整理。'],
      competitionExperiences: ['商业精英挑战赛省级一等奖'],
      studentLeaderExperiences: ['团支书，负责团务和就业信息同步。'],
      recommendedReason: '财务基础扎实，适合财务、税务和共享中心轮岗。',
      riskTips: ['需确认是否具备长期财务职业规划意愿。'],
      lastActiveDays: 3,
      availableTime: '明天 15:00 可约',
    },
    {
      id: 1018,
      name: '冯睿哲',
      avatar: '/company-assets/avatar-feng.png',
      gender: '男',
      age: 22,
      school: '清华大学',
      major: '数据科学与大数据技术',
      degree: '本科',
      grade: '2026届',
      role: '算法工程师',
      targetRole: '算法工程师',
      tags: ['Python', '机器学习', '数据库', '数据分析'],
      skills: ['Python', '机器学习', '数据库', '数据分析'],
      studentLeader: '是',
      competition: '互联网+',
      score: 88,
      matchScore: 88,
      isCollected: false,
      isInTalentPool: true,
      isAvailable: true,
      internship: '字节跳动 · 数据挖掘实习生',
      project: '内容质量识别模型',
      projects: ['内容质量识别模型', '图特征异常检测实验'],
      aiReason: '数据挖掘实习与机器学习项目适合算法岗位初筛。',
      educationBackground: '清华大学数据科学与大数据技术本科。',
      jobIntentions: ['算法工程师', '数据挖掘'],
      projectExperiences: ['训练内容质量分类模型，召回率提升 5%。', '完成图特征异常检测实验。'],
      internshipExperiences: ['字节跳动数据挖掘实习，参与内容安全相关建模。'],
      competitionExperiences: ['互联网+ 国家级铜奖'],
      studentLeaderExperiences: ['班级科创委员，组织竞赛组队。'],
      recommendedReason: '实习与算法项目同向，适合数据挖掘和风控算法团队。',
      riskTips: ['本科候选人项目深度需通过技术面进一步确认。'],
      lastActiveDays: 1,
      availableTime: '今天 21:00 可约',
    },
    {
      id: 1019,
      name: '姜南星',
      avatar: '/company-assets/avatar-jiang.png',
      gender: '女',
      age: 24,
      school: '北京大学',
      major: '金融学',
      degree: '硕士',
      grade: '研二',
      role: '市场运营',
      targetRole: '市场运营',
      tags: ['数据分析', '项目管理', '财务建模'],
      skills: ['数据分析', '项目管理', '财务建模'],
      studentLeader: '社团负责人',
      competition: '正大杯',
      score: 77,
      matchScore: 77,
      isCollected: false,
      isInTalentPool: false,
      isAvailable: true,
      internship: '小红书 · 商业化运营实习生',
      project: '内容商业化行业分析',
      projects: ['内容商业化行业分析', '校园品牌投放复盘'],
      aiReason: '金融分析、商业化运营和社团经验适合市场运营岗位。',
      educationBackground: '北京大学金融学硕士。',
      jobIntentions: ['市场运营', '商业分析'],
      projectExperiences: ['分析 6 个行业广告投放 ROI。', '复盘校园品牌投放并输出策略建议。'],
      internshipExperiences: ['小红书商业化运营实习，负责客户数据复盘。'],
      competitionExperiences: ['正大杯省级一等奖'],
      studentLeaderExperiences: ['投资研究社负责人，组织行业分享。'],
      recommendedReason: '商业敏感度和数据表达能力较好，可用于运营策略岗位。',
      riskTips: ['目标岗位在市场与分析之间，需要明确优先方向。'],
      lastActiveDays: 5,
      availableTime: '本周六 15:00 可约',
    },
    {
      id: 1020,
      name: '潘奕辰',
      avatar: '/company-assets/avatar-pan.png',
      gender: '男',
      age: 23,
      school: '上海交通大学',
      major: '计算机科学与技术',
      degree: '硕士',
      grade: '研一',
      role: '后端开发工程师',
      targetRole: '后端开发工程师',
      tags: ['Java', '数据库', '分布式系统', '机器学习'],
      skills: ['Java', '数据库', '分布式系统', '机器学习'],
      studentLeader: '否',
      competition: 'ACM',
      score: 86,
      matchScore: 86,
      isCollected: false,
      isInTalentPool: false,
      isAvailable: true,
      internship: '美团 · 到店后端研发实习生',
      project: '优惠券核销链路性能优化',
      projects: ['优惠券核销链路性能优化', '服务注册与灰度发布实验'],
      aiReason: 'Java 后端、性能优化和 ACM 经历支撑后端开发岗位。',
      educationBackground: '上海交通大学计算机科学与技术硕士。',
      jobIntentions: ['后端开发工程师', '服务端研发'],
      projectExperiences: ['优化核销接口平均响应时间 23%。', '实现灰度发布配置和回滚脚本。'],
      internshipExperiences: ['美团到店后端实习，参与优惠券链路开发。'],
      competitionExperiences: ['ACM 区域赛铜奖'],
      studentLeaderExperiences: ['无学生干部经历。'],
      recommendedReason: '项目复杂度和后端实践较好，适合业务后端团队。',
      riskTips: ['学生组织经历较少，需通过行为面验证协作稳定性。'],
      lastActiveDays: 2,
      availableTime: '明天 11:00 可约',
    },
    {
      id: 1021,
      name: '姚思远',
      avatar: '/company-assets/avatar-yao.png',
      gender: '男',
      age: 22,
      school: '浙江大学',
      major: '工商管理',
      degree: '本科',
      grade: '2027届',
      role: '供应链管理',
      targetRole: '供应链管理',
      tags: ['项目管理', '数据分析', '数据库'],
      skills: ['项目管理', '数据分析', '数据库'],
      studentLeader: '学生会干部',
      competition: '商业精英挑战赛',
      score: 75,
      matchScore: 75,
      isCollected: false,
      isInTalentPool: false,
      isAvailable: true,
      internship: '顺丰科技 · 供应链运营实习生',
      project: '城市仓配效率诊断',
      projects: ['城市仓配效率诊断', '校企物流调研报告'],
      aiReason: '工商管理背景、仓配实习和项目管理经验适合供应链岗位。',
      educationBackground: '浙江大学工商管理本科。',
      jobIntentions: ['供应链管理', '运营管理'],
      projectExperiences: ['分析城市仓配时效与成本结构。', '输出校企物流优化调研报告。'],
      internshipExperiences: ['顺丰科技供应链运营实习，跟进仓配数据。'],
      competitionExperiences: ['商业精英挑战赛全国二等奖'],
      studentLeaderExperiences: ['学生会实践部负责人，组织企业参访。'],
      recommendedReason: '适合供应链运营和管培轮岗方向。',
      riskTips: ['匹配度略低于高优先级，建议作为备选人才持续观察。'],
      lastActiveDays: 7,
      availableTime: '下周一 10:00 可约',
    },
    {
      id: 1022,
      name: '宋可心',
      avatar: '/company-assets/avatar-song.png',
      gender: '女',
      age: 23,
      school: '南京大学',
      major: '电子信息工程',
      degree: '硕士',
      grade: '2026届',
      role: '前端开发工程师',
      targetRole: '前端开发工程师',
      tags: ['Python', '数据分析', '项目管理'],
      skills: ['Python', '数据分析', '项目管理'],
      studentLeader: '班委',
      competition: '蓝桥杯',
      score: 73,
      matchScore: 73,
      isCollected: false,
      isInTalentPool: false,
      isAvailable: true,
      internship: '携程 · 前端开发实习生',
      project: '酒店商家运营后台重构',
      projects: ['酒店商家运营后台重构', '数据埋点可视化配置工具'],
      aiReason: '前端实习和 B 端后台项目有参考价值，但技能标签需进一步补充。',
      educationBackground: '南京大学电子信息工程硕士。',
      jobIntentions: ['前端开发工程师', 'B 端研发'],
      projectExperiences: ['完成商家后台列表页和配置页重构。', '实现埋点配置可视化组件。'],
      internshipExperiences: ['携程前端开发实习，参与酒店商家后台。'],
      competitionExperiences: ['蓝桥杯省级二等奖'],
      studentLeaderExperiences: ['班级宣传委员，负责活动物料和信息发布。'],
      recommendedReason: '适合企业后台前端方向，可结合技术面判断深度。',
      riskTips: ['筛选技能标签与岗位核心栈不完全一致。'],
      lastActiveDays: 4,
      availableTime: '本周五 19:00 可约',
    },
  ];

  readonly todos = [
    { count: '58', title: '有 58 份新投递待处理', time: '刚刚' },
    { count: '15', title: '15 场面试待安排', time: '2 小时前' },
    { count: '7', title: '7 位候选人进入面试评估', time: '3 小时前' },
    { count: '3', title: '3 个 Offer 待发放', time: '昨天 18:30' },
  ];

  readonly campusNews = [
    { icon: '讯', title: '清华大学线下宣讲会报名已开启', detail: '活动时间：5 月 20 日 14:00', time: '今天 10:30' },
    { icon: '校', title: '新增合作高校：浙江大学', detail: '近一年的大优人才触达项目', time: '昨天 16:45' },
    { icon: '人', title: '暑期实习计划启动', detail: '面向 2026 届，投递截止 6 月 15 日', time: '05-12' },
  ];

  readonly talentFilterConfigs: TalentFilterConfig[] = [
    { key: 'school', label: '学校', options: ['不限', '东北大学', '清华大学', '北京大学', '上海交通大学', '浙江大学', '南京大学', '西安交通大学', '哈尔滨工业大学', '北京航空航天大学', '同济大学'] },
    { key: 'major', label: '专业', options: ['不限', '计算机科学与技术', '软件工程', '人工智能', '数据科学与大数据技术', '信息管理与信息系统', '自动化', '电子信息工程', '会计学', '工商管理', '金融学'] },
    { key: 'grade', label: '年级', options: ['不限', '2024级', '2025届', '2026届', '2027届', '研一', '研二', '研三'] },
    { key: 'degree', label: '学历', options: ['不限', '本科', '硕士', '博士'] },
    { key: 'targetRole', label: '求职意向', options: ['不限', '算法工程师', '后端开发工程师', '前端开发工程师', '产品经理', '数据分析师', '财务管培生', '市场运营', '供应链管理'] },
    { key: 'skill', label: '技能标签', options: ['不限', 'Python', 'Java', '机器学习', '深度学习', 'NLP', '计算机视觉', '数据库', '分布式系统', '数据分析', '财务建模', '项目管理'] },
    { key: 'studentLeader', label: '学生干部', options: ['不限', '是', '否', '班委', '学生会干部', '社团负责人', '团支书'] },
    { key: 'competition', label: '竞赛经历', options: ['不限', '数学建模', '挑战杯', '互联网+', 'ACM', '蓝桥杯', '大创项目', '商业精英挑战赛', '正大杯'] },
  ];
  readonly talentFilters = this.talentFilterConfigs.map((filter) => filter.label);
  readonly talentSortOptions: TalentSortOption[] = ['综合排序', '匹配度优先', '最近活跃', '学历优先', '可约优先'];
  readonly inviteMethodOptions = ['线上面试', '线下面试', '宣讲会沟通', '电话沟通'];
  readonly searcherFrequencyOptions = ['不提醒', '每日', '每周'];
  readonly strategies: TalentStrategyItem[] = [
    { icon: '岗', title: '岗位匹配度', text: '岗位 JD 与学生技能、项目方向和意向岗位匹配。' },
    { icon: '校', title: '学校与专业匹配', text: '结合目标院校、专业背景和学历层次评估稳定度。' },
    { icon: '项', title: '项目经历匹配', text: '重点识别可迁移的项目复杂度、协作方式和成果产出。' },
    { icon: '历', title: '实习与工作经验', text: '相关实习经历与岗位匹配度评估。' },
    { icon: '综', title: '综合素质评估', text: '综合能力、潜力与发展空间评估。' },
  ];
  readonly explainScores: TalentAiScore[] = [
    { label: '技能匹配度', value: 92 },
    { label: '项目经验匹配', value: 88 },
    { label: '实习经历匹配', value: 85 },
    { label: '教育背景匹配', value: 80 },
    { label: '综合素质评估', value: 78 },
  ];


  readonly huntTabs = ['推荐直聘', '已关注人才', '已发送邀约', '待学生回复', '已接受邀约', '已进入面试'];
  readonly inviteRecords: InviteRecord[] = [
    {
      name: '张一鸣',
      avatar: '/company-assets/avatar-zhang.png',
      gender: '男',
      age: 24,
      school: '清华大学',
      major: '计算机科学与技术',
      degree: '硕士',
      position: '推荐算法工程师（校招）',
      team: '技术中台 · 推荐算法团队',
      time: '2026-05-11 14:30',
      status: '待学生回复',
      reply: '-',
      actions: ['查看', '催一催', '备注'],
    },
    {
      name: '王若曦',
      avatar: '/company-assets/avatar-wang.png',
      gender: '女',
      age: 23,
      school: '上海交通大学',
      major: '计算机科学与技术',
      degree: '硕士',
      position: '后端开发工程师（校招）',
      team: '基础架构 · 后端研发团队',
      time: '2026-05-10 10:20',
      status: '已回复',
      reply: '非常感谢邀请！对贵团队很感兴趣，想了解更多岗位信息～',
      actions: ['查看', '备注'],
    },
    {
      name: '陈星宇',
      avatar: '/company-assets/avatar-chen.png',
      gender: '男',
      age: 24,
      school: '浙江大学',
      major: '软件工程',
      degree: '硕士',
      position: '数据工程师（校招）',
      team: '数据平台 · 数据研发团队',
      time: '2026-05-09 16:45',
      status: '已接受邀约',
      reply: '期待进一步交流！',
      actions: ['查看', '安排面试', '备注'],
    },
    {
      name: '刘雨桐',
      avatar: '/company-assets/avatar-li.png',
      gender: '女',
      age: 23,
      school: '北京大学',
      major: '人工智能',
      degree: '硕士',
      position: '算法工程师（校招）',
      team: '智能创作 · 算法团队',
      time: '2026-05-08 11:05',
      status: '已进入面试',
      reply: '-',
      actions: ['查看', '面试日程', '备注'],
    },
  ];

  readonly referrals: ReferralItem[] = [
    { name: '张宇航', year: '2018 届', major: '计算机科学与技术', company: '字节跳动', role: '后端开发工程师', tags: ['Java', 'Go', '分布式系统'] },
    { name: '李思同', year: '2019 届', major: '软件工程', company: '美团', role: '产品经理', tags: ['产品设计', '用户研究', '增长'] },
    { name: '王浩然', year: '2017 届', major: '计算机科学与技术', company: '腾讯', role: '算法工程师', tags: ['机器学习', '推荐系统', 'NLP'] },
    { name: '陈晨', year: '2016 届', major: '数学与应用数学', company: '拼多多', role: '数据分析师', tags: ['数据分析', 'SQL', '业务洞察'] },
    { name: '刘子墨', year: '2016 届', major: '自动化', company: '华为', role: '测试开发工程师', tags: ['Python', '自动化测试', 'CI/CD'] },
  ];
  readonly referralMetrics: MetricCard[] = [
    { label: '可内推校友', value: '2,356', trend: '较上月 +128', icon: '友' },
    { label: '可预约沟通', value: '412', trend: '较上月 +36', icon: '约' },
    { label: '内推职位数', value: '186', trend: '较上月 +18', icon: '岗' },
    { label: '成功内推数', value: '63', trend: '较上月 +9', icon: '成' },
    { label: 'Offer 转化率', value: '24.3%', trend: '较上月 +3.1%', icon: '率' },
  ];
  readonly referralJobs = [
    { title: '后端开发工程师（校招）', company: '字节跳动 · 北京', people: 32, done: 8 },
    { title: '算法工程师（校招）', company: '字节跳动 · 北京', people: 28, done: 6 },
    { title: '产品经理（校招）', company: '字节跳动 · 北京', people: 24, done: 5 },
  ];
  readonly referralTips = [
    { icon: '前', title: '提前了解岗位与团队', text: '了解岗位要求、团队业务和技术栈，沟通更有针对性。' },
    { icon: '配', title: '突出个人与岗位匹配点', text: '结合校友经历，说明候选人如何匹配岗位需求。' },
    { icon: '礼', title: '表达诚意与尊重', text: '礼貌沟通，说明来意与目的，尊重校友时间。' },
  ];
  readonly alumniEvents = [
    { title: '东大校友线上分享会', date: '06-01', detail: '技术趋势与职业发展分享' },
    { title: '校友企业开放日', date: '06-15', detail: '走进字节跳动，了解团队与岗位' },
  ];

  readonly seminarAudienceOptions = ['本科生', '研究生', '2026 届', '2027 届'];
  readonly venueDeviceOptions = ['投影', '麦克风', '录播', '签到台'];
  readonly roadActions = [
    { icon: '建', title: '创建宣讲活动', text: '创建新的宣讲活动' },
    { icon: '场', title: '预约场地', text: '预约校园宣讲场地' },
    { icon: '名', title: '报名管理', text: '管理学生报名信息' },
    { icon: '析', title: '活动分析', text: '查看宣讲活动数据' },
  ];
  readonly roadTabs: RoadTab[] = ['全部活动', '即将开始', '报名进行中', '已结束', '已取消'];
  seminarList: RoadshowItem[] = [
    {
      id: 101,
      title: '字节跳动2026春季校园宣讲会',
      school: '清华大学',
      type: '线下宣讲',
      audience: ['本科生', '研究生', '2026 届'],
      majors: '计算机、软件工程、数据科学',
      date: '2026-05-28',
      weekday: '周三',
      timeRange: '14:00-16:00',
      duration: '2 小时',
      place: '清华大学 职业发展中心报告厅',
      speaker: '校园招聘负责人 刘悦',
      capacity: 300,
      registered: 256,
      attended: 184,
      applications: 92,
      resumePassed: 36,
      offers: 8,
      deadline: '2026-05-27 18:00',
      status: '报名进行中',
      description: '面向技术研发、产品和数据方向介绍校招岗位、成长路径与面试流程。',
      relatedJobs: ['推荐算法工程师', '后端开发工程师', '数据分析师'],
      noticeLog: ['05-18 已发布活动', '05-20 已发送报名提醒'],
    },
    {
      id: 102,
      title: '字节跳动技术专场宣讲会',
      school: '北京大学',
      type: '线下宣讲',
      audience: ['研究生', '2026 届'],
      majors: '软件工程、人工智能、信息管理',
      date: '2026-05-30',
      weekday: '周五',
      timeRange: '18:30-20:30',
      duration: '2 小时',
      place: '北京大学 英杰交流中心阳光厅',
      speaker: '技术中台负责人 王泽',
      capacity: 250,
      registered: 198,
      attended: 156,
      applications: 74,
      resumePassed: 31,
      offers: 6,
      deadline: '2026-05-29 20:00',
      status: '报名进行中',
      description: '技术团队分享真实业务项目、研发文化与校招生培养机制。',
      relatedJobs: ['算法工程师', '基础架构工程师'],
      noticeLog: ['05-19 已发布活动', '05-21 场地已确认'],
    },
    {
      id: 103,
      title: '字节跳动校招线上宣讲会',
      school: '浙江大学',
      type: '线上宣讲',
      audience: ['本科生', '研究生', '2027 届'],
      majors: '不限专业，技术和产品方向优先',
      date: '2026-06-03',
      weekday: '周二',
      timeRange: '19:00-20:30',
      duration: '1.5 小时',
      place: '腾讯会议 ID: 123 456 789',
      speaker: '校招项目经理 陈宁',
      capacity: 1000,
      registered: 692,
      attended: 0,
      applications: 128,
      resumePassed: 42,
      offers: 0,
      deadline: '2026-06-02 18:00',
      status: '即将开始',
      description: '线上介绍校招流程、岗位地图、简历投递和面试准备。',
      relatedJobs: ['产品经理', '运营管培生', '数据分析师'],
      noticeLog: ['05-24 已发布线上链接', '06-01 将发送会前提醒'],
    },
    {
      id: 104,
      title: '字节跳动产品专场宣讲会',
      school: '上海交通大学',
      type: '线下宣讲',
      audience: ['本科生', '研究生'],
      majors: '产品、设计、数据与商科相关专业',
      date: '2026-05-20',
      weekday: '周二',
      timeRange: '14:00-16:00',
      duration: '2 小时',
      place: '上海交通大学 学生中心 A100',
      speaker: '产品负责人 林予',
      capacity: 200,
      registered: 186,
      attended: 162,
      applications: 68,
      resumePassed: 28,
      offers: 5,
      deadline: '2026-05-19 18:00',
      status: '已结束',
      description: '产品经理成长路径、校招面试建议和真实产品案例分享。',
      relatedJobs: ['产品经理', '用户研究实习生'],
      noticeLog: ['05-21 已完成活动复盘', '05-22 已导出报名名单'],
    },
    {
      id: 105,
      title: '字节跳动校园宣讲会-复旦大学',
      school: '复旦大学',
      type: '线下宣讲',
      audience: ['2026 届', '2027 届'],
      majors: '计算机、数学、经济管理',
      date: '2026-05-16',
      weekday: '周五',
      timeRange: '14:00-16:00',
      duration: '2 小时',
      place: '复旦大学 光华楼东辅楼 202',
      speaker: 'HRBP 赵岩',
      capacity: 180,
      registered: 162,
      attended: 139,
      applications: 51,
      resumePassed: 19,
      offers: 3,
      deadline: '2026-05-15 18:00',
      status: '已结束',
      description: '综合校招政策介绍、岗位答疑和现场简历诊断。',
      relatedJobs: ['管培生', '运营专员'],
      noticeLog: ['05-16 签到完成', '05-17 已发送感谢通知'],
    },
    {
      id: 106,
      title: '字节跳动校园宣讲会-南京大学',
      school: '南京大学',
      type: '线下宣讲',
      audience: ['本科生'],
      majors: '不限专业',
      date: '2026-04-28',
      weekday: '周一',
      timeRange: '14:00-16:00',
      duration: '2 小时',
      place: '南京大学 鼓楼校区就业中心',
      speaker: '校园负责人 李航',
      capacity: 200,
      registered: 0,
      attended: 0,
      applications: 0,
      resumePassed: 0,
      offers: 0,
      deadline: '2026-04-27 18:00',
      status: '已取消',
      description: '该活动因场地调整取消，后续将重新预约宣讲时间。',
      relatedJobs: ['校招综合岗位'],
      noticeLog: ['04-26 已取消并通知学生'],
    },
  ];
  readonly venueOptions: VenueOption[] = [
    { id: 1, name: '就业中心报告厅', capacity: 320, status: '可预约', equipment: '投影、麦克风、签到台' },
    { id: 2, name: '创新楼 A210 教室', capacity: 140, status: '待确认', equipment: '投影、录播' },
    { id: 3, name: '学生活动中心 101', capacity: 220, status: '已占用', equipment: '投影、麦克风' },
  ];
  readonly conversionMetrics: ConversionMetric[] = [
    { icon: '人', label: '报名人数', value: '1,294', trend: '较上月 +18%', bars: [34, 42, 48, 58, 66, 78] },
    { icon: '到', label: '到场人数', value: '856', trend: '较上月 +22%', bars: [26, 31, 46, 48, 55, 68] },
    { icon: '%', label: '到场率', value: '66.2%', trend: '较上月 +3.6%', bars: [42, 38, 52, 56, 61, 66] },
    { icon: '投', label: '投递人数', value: '328', trend: '较上月 +16%', bars: [18, 24, 26, 34, 39, 48] },
  ];
  readonly hotSchools = [
    { rank: 1, name: '清华大学', count: 256, activities: 3, percent: 100, trend: '↑' },
    { rank: 2, name: '浙江大学', count: 198, activities: 2, percent: 78, trend: '↑' },
    { rank: 3, name: '北京大学', count: 186, activities: 2, percent: 72, trend: '→' },
    { rank: 4, name: '上海交通大学', count: 162, activities: 1, percent: 62, trend: '↑' },
    { rank: 5, name: '复旦大学', count: 128, activities: 1, percent: 48, trend: '→' },
  ];
  readonly roadTodos: RoadTodo[] = [
    { title: '今天 14:00 有 1 场宣讲开始', detail: '进入签到管理', drawer: 'checkin', targetId: 103 },
    { title: '3 场活动报名即将截止', detail: '查看报名进度', drawer: 'registration', targetId: 101 },
    { title: '2 个场地预约待学校确认', detail: '打开场地预约', drawer: 'venue', targetId: 102 },
    { title: '5 份学生简历待查看', detail: '进入报名管理', drawer: 'registration', targetId: 101 },
  ];
  readonly helpLinks = [
    { icon: '建', title: '如何创建宣讲活动？' },
    { icon: '率', title: '如何提高到场率？' },
    { icon: '名', title: '如何管理报名信息？' },
    { icon: '析', title: '如何查看活动数据分析？' },
  ];
  readonly locationStats = [
    { name: '北京', value: 42 },
    { name: '上海', value: 28 },
    { name: '深圳', value: 22 },
    { name: '沈阳', value: 18 },
  ];
  readonly funnelStats = [
    { label: '简历质量', value: 86 },
    { label: '面试转化', value: 72 },
    { label: 'Offer 接受', value: 63 },
    { label: '到岗稳定', value: 58 },
  ];
  readonly analyticsRanges: AnalyticsRange[] = ['近7天', '近30天', '本季度', '自定义'];
  readonly analyticsFilterConfigs: AnalyticsFilterConfig[] = [
    { key: 'batch', label: '招聘批次', options: ['2026春招', '2026秋招', '实习生招聘'] },
    { key: 'category', label: '岗位类别', options: ['全部', '算法', '后端', '产品', '运营', '数据分析', '供应链'] },
    { key: 'city', label: '城市', options: ['全部', '北京', '上海', '深圳', '杭州', '沈阳'] },
    { key: 'school', label: '学校', options: ['全部', '东北大学', '清华大学', '浙江大学', '上海交通大学'] },
    { key: 'source', label: '渠道', options: ['全部', '宣讲会', '校招计划', '内推', '官网投递', '猎头直聘'] },
    { key: 'status', label: '岗位状态', options: ['招聘中', '已暂停', '已结束'] },
  ];
  readonly analyticsKpis: AnalyticsKpi[] = [
    { key: 'published', label: '发布岗位', value: '186', delta: '+12.5%', deltaType: 'up', icon: '岗', accent: '#2563EB', spark: [34, 48, 42, 58, 64, 76], insight: '新开岗位集中在算法、云原生与数据方向。' },
    { key: 'applications', label: '总投递量', value: '12,846', delta: '+18.7%', deltaType: 'up', icon: '投', accent: '#10B981', spark: [28, 42, 55, 48, 68, 86], insight: '宣讲会后 48 小时内投递增长最明显。' },
    { key: 'screening', label: '简历筛选通过率', value: '42.3%', delta: '+6.2pp', deltaType: 'up', icon: '筛', accent: '#8B5CF6', spark: [42, 46, 44, 51, 57, 62], insight: '低转化 JD 与候选人画像偏差仍需修正。' },
    { key: 'interview', label: '面试转化率', value: '28.6%', delta: '+4.1pp', deltaType: 'up', icon: '面', accent: '#F59E0B', spark: [18, 24, 29, 26, 32, 38], insight: '初试排期滞后约 3 天，需要压缩反馈周期。' },
    { key: 'offer', label: 'Offer 接受率', value: '63.2%', delta: '-2.3pp', deltaType: 'down', icon: '函', accent: '#06B6D4', spark: [72, 70, 68, 66, 64, 63], insight: '成长路径和面试反馈体验影响接受率。' },
    { key: 'onboard', label: '到岗率', value: '86.7%', delta: '+5.6pp', deltaType: 'up', icon: '到', accent: '#2563EB', spark: [58, 64, 69, 74, 82, 87], insight: '上海与深圳岗位需重点观察到岗风险。' },
  ];
  readonly analyticsFunnel: AnalyticsFunnelStage[] = [
    { stage: '投递', count: '12,846', rate: '基准', lost: '-', cumulative: '100%', width: 100 },
    { stage: '筛选通过', count: '5,438', rate: '42.3%', lost: '7,408', cumulative: '42.3%', width: 78 },
    { stage: '初试', count: '3,126', rate: '57.5%', lost: '2,312', cumulative: '24.3%', width: 61 },
    { stage: '复试', count: '1,786', rate: '57.1%', lost: '1,340', cumulative: '13.9%', width: 48 },
    { stage: 'Offer', count: '1,131', rate: '63.3%', lost: '655', cumulative: '8.8%', width: 38 },
    { stage: '到岗', count: '980', rate: '86.7%', lost: '151', cumulative: '7.6%', width: 32 },
  ];
  readonly analyticsCities: AnalyticsCity[] = [
    { name: '北京', value: 42, jobs: 78, applications: '5,386', conversion: '31.8%' },
    { name: '上海', value: 28, jobs: 52, applications: '3,596', conversion: '27.4%' },
    { name: '深圳', value: 22, jobs: 41, applications: '2,826', conversion: '22.1%' },
    { name: '杭州', value: 18, jobs: 34, applications: '2,112', conversion: '35.9%' },
    { name: '广州', value: 15, jobs: 28, applications: '1,642', conversion: '26.8%' },
    { name: '沈阳', value: 12, jobs: 23, applications: '1,086', conversion: '25.6%' },
  ];
  readonly analyticsSchools: AnalyticsSchool[] = [
    { rank: 1, name: '清华大学', count: 256, passRate: '48.6%', interviewRate: '34.2%', percent: 100 },
    { rank: 2, name: '浙江大学', count: 198, passRate: '45.1%', interviewRate: '32.8%', percent: 77 },
    { rank: 3, name: '北京大学', count: 186, passRate: '43.7%', interviewRate: '30.4%', percent: 73 },
    { rank: 4, name: '上海交通大学', count: 162, passRate: '41.9%', interviewRate: '29.6%', percent: 63 },
    { rank: 5, name: '复旦大学', count: 128, passRate: '39.8%', interviewRate: '27.5%', percent: 50 },
    { rank: 6, name: '东北大学', count: 96, passRate: '46.3%', interviewRate: '31.2%', percent: 38, tag: '重点合作' },
  ];
  readonly analyticsSources: AnalyticsSource[] = [
    { name: '宣讲会', percent: 35.6, count: '4,572', interviewRate: '29.4%', offerRate: '61.8%' },
    { name: '校招计划', percent: 24.3, count: '3,121', interviewRate: '26.2%', offerRate: '59.6%' },
    { name: '内推', percent: 20.1, count: '2,581', interviewRate: '38.5%', offerRate: '72.4%' },
    { name: '猎头直聘', percent: 12.5, count: '1,606', interviewRate: '31.7%', offerRate: '67.8%' },
    { name: '官网投递', percent: 7.5, count: '966', interviewRate: '18.9%', offerRate: '54.2%' },
  ];
  readonly analyticsFunctions: AnalyticsFunctionDemand[] = [
    { name: '算法', count: 286, conversion: '31.8%', percent: 100, hot: true },
    { name: '后端', count: 248, conversion: '28.4%', percent: 87, hot: true },
    { name: '产品', count: 192, conversion: '26.1%', percent: 67 },
    { name: '运营', count: 126, conversion: '22.7%', percent: 44 },
    { name: '供应链', count: 98, conversion: '25.6%', percent: 34 },
    { name: '数据分析', count: 84, conversion: '35.9%', percent: 29 },
  ];
  readonly analyticsQualityMetrics: AnalyticsQualityMetric[] = [
    { label: '本科及以上占比', value: '92.1%', note: '高学历候选人占比稳定' },
    { label: '专业匹配度', value: '68.4%', note: '低于 70%，建议校准 JD', warn: true },
    { label: '技能标签命中率', value: '81.2%', note: '算法、Python、SQL 命中较高' },
    { label: '平均实习经历', value: '1.8 段', note: '较上周期 +0.3 段' },
    { label: '竞赛 / 项目经历占比', value: '56.7%', note: '研发岗位候选人项目经验突出' },
  ];
  readonly analyticsSkillTags: AnalyticsSkillTag[] = [
    { name: 'Java', heat: 78 },
    { name: 'Python', heat: 92 },
    { name: '算法', heat: 96 },
    { name: '数据分析', heat: 74 },
    { name: 'SQL', heat: 68 },
    { name: '机器学习', heat: 88 },
    { name: '工程能力', heat: 62 },
    { name: '产品思维', heat: 54 },
    { name: '沟通能力', heat: 58 },
    { name: '英语', heat: 46 },
  ];
  readonly analyticsSuggestions: AnalyticsSuggestion[] = [
    {
      id: 'high-match',
      icon: '优',
      title: '优先跟进高匹配候选人',
      reason: '筛选通过但未安排面试的人才中，有 32% 属于高匹配候选人。',
      metric: '面试转化率',
      priority: '高',
      action: '查看候选人',
      issue: '高匹配候选人停留在筛选通过阶段，错过最佳沟通窗口。',
      jobs: 'AI Agent 开发工程师、数据分析管培生',
      candidates: '412 位，其中 97 位匹配度超过 90 分',
      steps: ['批量标记高匹配候选人', '发送面试邀约提醒', '同步面试官可用时段'],
      expected: '预计面试转化率提升 4.8pp',
    },
    {
      id: 'jd',
      icon: 'JD',
      title: '优化低转化 JD',
      reason: '部分岗位投递量高但面试转化率低，说明 JD 与实际要求存在偏差。',
      metric: '简历通过率',
      priority: '高',
      action: '查看岗位',
      issue: '云原生平台工程师、自动驾驶感知算法工程师出现投递高、通过低。',
      jobs: '7 个岗位需要修订技能要求与培养路径',
      candidates: '影响约 1,986 份投递',
      steps: ['重写核心职责', '拆分必须项与加分项', '补充项目制成长路径'],
      expected: '预计简历通过率提升 5.1pp',
    },
    {
      id: 'neu-roadshow',
      icon: '校',
      title: '增加东北大学专属宣讲',
      reason: '东北大学投递增长明显，但当前宣讲触达不足。',
      metric: '投递量、到场率',
      priority: '中',
      action: '创建宣讲',
      issue: '东北大学候选人增长 21.4%，但专属活动只有 1 场。',
      jobs: '后端、供应链、数据分析岗位适合在东北大学加场',
      candidates: '96 位已投递，潜在触达约 380 人',
      steps: ['创建专属宣讲', '邀请校友分享', '开放现场简历诊断'],
      expected: '预计新增投递 180+，到场率提升 7.2pp',
    },
    {
      id: 'referral',
      icon: '内',
      title: '强化内推激励',
      reason: '内推渠道占比 20.1%，但候选人质量高于平均水平。',
      metric: '候选人质量',
      priority: '中',
      action: '设置激励',
      issue: '内推候选人 Offer 率高，但员工参与度不均衡。',
      jobs: '算法、后端岗位最适合内推裂变',
      candidates: '内推候选人 2,581 位，平均质量分 86',
      steps: ['设置分层奖励', '生成员工分享链接', '同步内推进度榜'],
      expected: '预计高质量候选人占比提升 6.4pp',
    },
    {
      id: 'feedback',
      icon: '面',
      title: '提升面试反馈效率',
      reason: '当前面试反馈平均耗时 2.8 天，可能影响 Offer 接受率。',
      metric: 'Offer 接受率',
      priority: '中',
      action: '提醒面试官',
      issue: '复试后反馈慢，候选人等待期间流失风险上升。',
      jobs: '自动驾驶感知算法工程师、云原生平台工程师',
      candidates: '复试后待反馈 126 位',
      steps: ['生成面试官提醒', '开启 24 小时反馈 SLA', '同步候选人关怀消息'],
      expected: '预计 Offer 接受率回升 3.6pp',
    },
    {
      id: 'growth-path',
      icon: '成',
      title: '补充岗位培养路径',
      reason: '学生候选人更关注成长空间，岗位描述中培养路径不足。',
      metric: 'Offer 接受率',
      priority: '低',
      action: '优化 JD',
      issue: '部分岗位只描述职责，没有说明导师、轮岗与晋升机制。',
      jobs: '产品、运营、供应链管培岗位',
      candidates: '影响中后段候选人约 620 位',
      steps: ['补充 90 天成长目标', '加入导师机制', '展示校招生案例'],
      expected: '预计候选人沟通回复率提升 5.8pp',
    },
  ];
  readonly analyticsRoadshowMetrics: AnalyticsRoadshowMetric[] = [
    { label: '已完成宣讲', value: '24 场', trend: '+4' },
    { label: '投递量', value: '3,256', trend: '+18.3%' },
    { label: '到场学生数', value: '2,187', trend: '+15.7%' },
    { label: '人均投递', value: '1.49', trend: '+21.1%' },
    { label: '预约转化率', value: '42.8%', trend: '+6.4pp' },
  ];
  readonly analyticsRoadshowSchools: AnalyticsRoadshowSchool[] = [
    { name: '清华大学', applications: 684, percent: 100 },
    { name: '浙江大学', applications: 512, percent: 75 },
    { name: '东北大学', applications: 426, percent: 62 },
  ];
  readonly jobConversionRows: JobConversionRow[] = [
    { name: 'AI Agent 开发工程师', city: '北京', applications: 1286, resumeRate: '46.2%', interviewRate: '31.8%', offerRate: '68.4%', onboardRate: '86.2%', risk: '正常' },
    { name: '自动驾驶感知算法工程师', city: '上海', applications: 986, resumeRate: '41.8%', interviewRate: '27.4%', offerRate: '61.5%', onboardRate: '82.1%', risk: '关注' },
    { name: '云原生平台工程师', city: '深圳', applications: 754, resumeRate: '39.5%', interviewRate: '22.1%', offerRate: '58.3%', onboardRate: '79.4%', risk: '预警' },
    { name: '数据分析管培生', city: '杭州', applications: 642, resumeRate: '52.6%', interviewRate: '35.9%', offerRate: '70.2%', onboardRate: '88.6%', risk: '优秀' },
    { name: '供应链计划分析师', city: '沈阳', applications: 438, resumeRate: '44.1%', interviewRate: '25.6%', offerRate: '62.7%', onboardRate: '84.3%', risk: '正常' },
  ];
  readonly analyticsTips = this.analyticsSuggestions.map((item) => item.title);
  readonly followTips = [
    { icon: '人', title: '张一鸣 等 12 位候选人', text: '已投递 5 天，建议尽快筛选。' },
    { icon: '岗', title: '后端开发工程师（校招）', text: '待安排面试的候选人有 18 位。' },
    { icon: '优', title: '高匹配候选人', text: '有 23 位高匹配候选人待跟进。' },
  ];

  constructor(
    readonly auth: AuthService,
    private readonly ai: AiService,
    private readonly companyService: CompanyService,
    private readonly jobsService: JobsService,
    private readonly membershipService: MembershipService,
    private readonly cdr: ChangeDetectorRef,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.routeSub = this.route.paramMap.subscribe((params) => {
      this.setActiveView(this.viewFromRouteParam(params.get('view')));
    });
    this.restorePublishDraft();
    this.initializeTalentDiscovery();
    this.refresh();
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    this.clearFallbackTimer();
    this.clearCompanyUserMenuTimer();
    if (this.autosaveTimer) {
      window.clearTimeout(this.autosaveTimer);
    }
    if (this.scoreDeltaTimer) {
      window.clearTimeout(this.scoreDeltaTimer);
    }
    if (this.publishTimer) {
      window.clearTimeout(this.publishTimer);
    }
    if (this.talentFilterTimer) {
      window.clearTimeout(this.talentFilterTimer);
    }
    if (this.talentListTimer) {
      window.clearTimeout(this.talentListTimer);
    }
    if (this.upgradeAutoCloseTimer) {
      window.clearTimeout(this.upgradeAutoCloseTimer);
    }
  }

  @HostListener('document:click', ['$event'])
  closeCompanyMenusOnDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (!target?.closest('.company-user-menu-zone') && !target?.closest('.logout-confirm')) {
      this.closeCompanyUserMenu();
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  warnUnsavedPublishDraft(event: BeforeUnloadEvent): void {
    if (!this.hasUnsavedDraft) {
      return;
    }
    event.preventDefault();
    event.returnValue = '';
  }

  @HostListener('window:scroll')
  updateActivePublishSectionOnScroll(): void {
    if (this.activeView !== 'publish') {
      return;
    }
    const current = this.sectionConfig
      .map((section) => ({ section, top: document.getElementById(section.id)?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY }))
      .filter((item) => item.top < 220)
      .sort((a, b) => b.top - a.top)[0];
    if (!current || current.section.id === this.activeSectionId) {
      return;
    }
    this.activeSectionId = current.section.id;
    this.publishStep = current.section.no;
  }

  openCompanyUserMenu(): void {
    this.clearCompanyUserMenuTimer();
    this.isCompanyUserMenuOpen = true;
  }

  queueCloseCompanyUserMenu(): void {
    this.clearCompanyUserMenuTimer();
    this.companyUserMenuCloseTimer = window.setTimeout(() => {
      this.isCompanyUserMenuOpen = false;
      this.companyUserMenuCloseTimer = null;
    }, 150);
  }

  closeCompanyUserMenu(): void {
    this.clearCompanyUserMenuTimer();
    this.isCompanyUserMenuOpen = false;
  }

  toggleCompanyUserMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.clearCompanyUserMenuTimer();
    this.isCompanyUserMenuOpen = !this.isCompanyUserMenuOpen;
  }

  openCompanySettings(event?: MouseEvent): void {
    event?.stopPropagation();
    this.closeCompanyUserMenu();
    this.switchViewAndFocus('settings', '.settings-grid');
  }

  askCompanyLogout(event: MouseEvent): void {
    event.stopPropagation();
    this.closeCompanyUserMenu();
    this.showCompanyLogoutConfirm = true;
  }

  cancelCompanyLogout(): void {
    this.showCompanyLogoutConfirm = false;
  }

  confirmCompanyLogout(): void {
    this.showCompanyLogoutConfirm = false;
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }

  refresh(): void {
    this.message = '';
    this.error = '';
    this.useDemoData();
    this.cdr.detectChanges();
    this.companyService.overview().subscribe({
      next: (response) => {
        // Keep the reference UI demo dataset stable even when the test account belongs to another company.
        this.overview = this.demoOverview();
        this.loadingOverview = false;
        this.loadApplications();
        this.cdr.detectChanges();
      },
      error: () => {
        this.loadingOverview = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadApplications(): void {
    this.loadingApplications = true;
    this.companyService
      .applications({ status: this.selectedStatus, job_id: this.selectedJobId, page: 1 })
      .subscribe({
        next: (response) => {
          this.applications = response.data.applications;
          this.loadingApplications = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.applications = this.demoApplications();
          this.loadingApplications = false;
          this.cdr.detectChanges();
        },
      });
  }

  switchView(view: CompanyView): void {
    this.setActiveView(view);
    void this.router.navigateByUrl(this.companyViewUrl(view));
  }

  switchTop(item: TopItem): void {
    this.switchView(item.view);
  }

  setStatus(status: Exclude<CandidateStatus, 'all'>): void {
    this.selectedStatus = this.selectedStatus === status ? 'all' : status;
    this.loadApplications();
  }

  setApplicationStatus(status: CandidateStatus): void {
    this.selectedStatus = status;
    this.loadApplications();
  }

  selectJob(job: Job): void {
    this.selectedJobId = job.id;
    this.activeView = 'applications';
    this.activeTop = this.topForView('applications');
    this.loadApplications();
  }

  updateApplication(application: Application, status: string): void {
    this.updatingId = application.id;
    this.message = '';
    this.jobsService.updateApplicationStatus(application.id, status).subscribe({
      next: () => {
        application.status = status;
        this.updatingId = null;
        this.message = '候选人状态已更新';
        this.refreshOverviewOnly();
        this.cdr.detectChanges();
      },
      error: () => {
        application.status = status;
        this.updatingId = null;
        this.message = '演示模式：候选人状态已更新';
        this.cdr.detectChanges();
      },
    });
  }

  toggleJob(job: Job): void {
    const status = job.status === 'active' ? 'closed' : 'active';
    this.jobsService.update(job.id, { status }).subscribe({
      next: (response) => {
        job.status = response.data.job.status;
        this.message = job.status === 'active' ? '岗位已重新开放' : '岗位已关闭';
        this.refreshOverviewOnly();
        this.cdr.detectChanges();
      },
      error: () => {
        job.status = status;
        this.message = status === 'active' ? '演示模式：岗位已重新开放' : '演示模式：岗位已关闭';
        this.cdr.detectChanges();
      },
    });
  }

  companyName(): string {
    return this.overview?.profile.company_name || '字节跳动';
  }

  companyShortName(): string {
    return this.companyName().replace(/科技有限责任公司|有限责任公司|有限公司|集团|公司/g, '') || this.companyName();
  }

  recruiterName(): string {
    return this.auth.user()?.username || '企业招聘官';
  }

  recruiterRole(): string {
    return (
      {
        home: '校招负责人 · HRBP',
        publish: '股份负责人 · HRBP',
        applications: '组织管理员 · HRBP',
        talent: '招聘负责人 · HRBP',
        cadres: '校园负责人 · HRBP',
        hunt: '视频负责人 · HRBP',
        referral: '校园负责人 · HRBP',
        roadshow: '校园负责人 · HRBP',
        analytics: '数据负责人 · HRBP',
        settings: '协同管理员 · HRBP',
      } satisfies Record<CompanyView, string>
    )[this.activeView];
  }

  initial(name: string): string {
    return (name || '人').slice(0, 1).toUpperCase();
  }

  companyInitial(name: string): string {
    return (name || '企').slice(0, 1).toUpperCase();
  }

  applicantName(application: Application): string {
    return application.applicant?.real_name || application.applicant?.username || '候选人';
  }

  applicantInitial(application: Application): string {
    return this.applicantName(application).slice(0, 1).toUpperCase();
  }

  applicantSchool(application: Application): string {
    const names = ['清华大学', '北京大学', '浙江大学', '上海交通大学', '复旦大学'];
    return names[application.id % names.length];
  }

  labelType(type: string): string {
    return { fulltime: '全职', internship: '实习', parttime: '兼职' }[type] || type;
  }

  statusLabel(status: string): string {
    return (
      {
        submitted: '待筛选',
        pending: '待处理',
        viewed: '筛选通过',
        interview: '面试中',
        accepted: '已录用',
        rejected: '不合适',
      }[status] || status
    );
  }

  countStatus(status: string): number {
    return this.overview?.pipeline?.[status] || 0;
  }

  pipelineTotal(): number {
    if (!this.overview) {
      return 0;
    }
    return this.statusSteps.reduce((total, step) => total + this.countStatus(step.value), 0);
  }

  pipelinePercent(status: string): number {
    const total = Math.max(this.pipelineTotal(), 1);
    return Math.round((this.countStatus(status) / total) * 100);
  }

  jobHeat(job: Job): number {
    const max = Math.max(...this.jobsForUi().map((item) => item.application_count || 0), 1);
    return Math.max(8, Math.round(((job.application_count || 0) / max) * 100));
  }

  jobsForUi(): Job[] {
    return this.overview?.jobs?.length ? this.overview.jobs : this.demoJobs();
  }

  applicationsForUi(): Application[] {
    const source = this.applications.length ? this.applications : this.demoApplications();
    const statusFiltered = this.selectedStatus === 'all' ? source : source.filter((item) => item.status === this.selectedStatus);
    const jobFiltered = this.selectedJobId === '' ? statusFiltered : statusFiltered.filter((item) => item.job_id === this.selectedJobId);
    const schoolFiltered =
      !this.selectedSchool || this.selectedSchool === '全部学校'
        ? jobFiltered
        : jobFiltered.filter((item) => this.applicantSchool(item) === this.selectedSchool);
    const keyword = this.keyword.trim().toLowerCase();
    if (!keyword || this.activeView !== 'applications') {
      return schoolFiltered;
    }
    return schoolFiltered.filter((item) => {
      const value = `${this.applicantName(item)} ${item.applicant?.email || ''} ${item.applicant?.major || ''} ${item.job?.title || ''}`.toLowerCase();
      return value.includes(keyword);
    });
  }

  homeMetrics(): MetricCard[] {
    const cards = this.overview?.cards;
    return [
      { label: '已发布岗位', value: String(cards?.total_jobs ?? 36), trend: '较上周 +6', icon: '岗' },
      { label: '待处理投递', value: String(cards?.pending_applications ?? 128), trend: '较上月 +18', icon: '投' },
      { label: '推荐人才', value: '56', trend: '较上月 +11', icon: '才' },
      { label: '宣讲预约', value: '8', trend: '较上月 +2', icon: '宣' },
      { label: '面试安排', value: String(cards?.interview_applications ?? 42), trend: '较上月 +9', icon: '面' },
      { label: 'Offer 待发', value: String(cards?.accepted_applications ?? 15), trend: '较上月 +3', icon: 'O' },
    ];
  }

  applicationMetrics(): MetricCard[] {
    return [
      { label: '全部投递', value: '1,284', trend: '较上月 +128', icon: '全' },
      { label: '待筛选', value: '328', trend: '较上月 +32', icon: '筛' },
      { label: '筛选通过', value: '286', trend: '较上月 +18', icon: '过' },
      { label: '面试中', value: '172', trend: '较上月 +15', icon: '面' },
      { label: '待 Offer', value: '96', trend: '较上月 +7', icon: 'O' },
      { label: '已录用', value: '54', trend: '较上月 +6', icon: '录' },
      { label: '不合适', value: '348', trend: '较上月 +50', icon: '×' },
    ];
  }

  matchScore(application: Application): number {
    return 72 + ((application.id * 7) % 24);
  }

  donut(value: number): string {
    return `conic-gradient(#0f5eff 0 ${value}%, #e8eef8 ${value}% 100%)`;
  }

  get attraction(): AttractionScore {
    return this.calculateJobAttractionScore();
  }

  fieldText(key: PublishFieldKey): string {
    const value = this.publishDraft[key];
    return typeof value === 'string' ? value : '';
  }

  fieldNumber(key: PublishFieldKey): number | null {
    const value = this.publishDraft[key];
    return typeof value === 'number' ? value : null;
  }

  fieldBoolean(key: PublishFieldKey): boolean {
    return this.publishDraft[key] === true;
  }

  fieldTags(key: PublishFieldKey): string[] {
    const value = this.publishDraft[key];
    return Array.isArray(value) ? value : [];
  }

  updateField(key: PublishFieldKey, value: string): void {
    this.publishDraft = { ...this.publishDraft, [key]: value };
    this.markDraftChanged(key);
  }

  updateNumberField(key: PublishFieldKey, value: number | string | null): void {
    const numeric = value === '' || value === null ? null : Number(value);
    this.publishDraft = { ...this.publishDraft, [key]: Number.isFinite(numeric) ? numeric : null };
    this.markDraftChanged(key);
  }

  toggleBooleanField(key: PublishFieldKey): void {
    this.publishDraft = { ...this.publishDraft, [key]: !this.fieldBoolean(key) };
    this.markDraftChanged(key);
  }

  isPublishTagSelected(key: PublishFieldKey, tag: string): boolean {
    return this.fieldTags(key).includes(tag);
  }

  togglePublishTag(key: PublishFieldKey, tag: string): void {
    if (this.isPublishTagSelected(key, tag)) {
      this.removePublishTag(key, tag);
      return;
    }
    this.publishDraft = { ...this.publishDraft, [key]: [...this.fieldTags(key), tag] };
    this.markDraftChanged(key);
  }

  removePublishTag(key: PublishFieldKey, tag: string): void {
    this.publishDraft = { ...this.publishDraft, [key]: this.fieldTags(key).filter((item) => item !== tag) };
    this.markDraftChanged(key);
  }

  setCustomTagDraft(key: PublishFieldKey, value: string): void {
    this.customTagDraft = { ...this.customTagDraft, [key]: value };
  }

  addCustomPublishTag(key: PublishFieldKey, event: Event): void {
    event.preventDefault();
    const value = (this.customTagDraft[key] || '').trim();
    if (!value || this.isPublishTagSelected(key, value)) {
      return;
    }
    this.publishDraft = { ...this.publishDraft, [key]: [...this.fieldTags(key), value] };
    this.customTagDraft = { ...this.customTagDraft, [key]: '' };
    this.markDraftChanged(key);
  }

  isFieldFilled(key: PublishFieldKey): boolean {
    const value = this.publishDraft[key];
    if (Array.isArray(value)) {
      return value.length > 0;
    }
    if (typeof value === 'boolean') {
      return true;
    }
    if (typeof value === 'number') {
      return value > 0;
    }
    return typeof value === 'string' ? value.trim().length > 0 : false;
  }

  calculateSectionCompletion(section: SectionConfig): number {
    if (!section.fields.length) {
      return 0;
    }
    const total = section.fields.reduce((sum, field) => sum + (field.required ? 1.3 : 0.7), 0);
    const done = section.fields.reduce((sum, field) => {
      if (!this.isFieldFilled(field.key)) {
        return sum;
      }
      const base = field.required ? 1.3 : 0.7;
      if (field.type === 'textarea' && field.minChars) {
        return sum + base * Math.min(1, this.fieldText(field.key).trim().length / field.minChars);
      }
      return sum + base;
    }, 0);
    return Math.min(1, done / Math.max(total, 1));
  }

  sectionCompletionPercent(section: SectionConfig): number {
    return Math.round(this.calculateSectionCompletion(section) * 100);
  }

  sectionWeightPercent(section: SectionConfig): number {
    return Math.round(section.weight * 100);
  }

  sectionMissingFields(section: SectionConfig): PublishField[] {
    return section.fields.filter((field) => section.requiredFields.includes(field.key) && !this.isFieldFilled(field.key));
  }

  completedSectionCount(): number {
    return this.sectionConfig.filter((section) => this.sectionMissingFields(section).length === 0 && !this.sectionHasBlockingError(section)).length;
  }

  getStepStatus(section: SectionConfig): StepStatus {
    if (this.activeSectionId === section.id) {
      return 'active';
    }
    if (this.sectionMissingFields(section).length === 0 && !this.sectionHasBlockingError(section)) {
      return 'completed';
    }
    return 'todo';
  }

  salaryInvalid(): boolean {
    const min = this.fieldNumber('salaryMin');
    const max = this.fieldNumber('salaryMax');
    return min !== null && max !== null && min > max;
  }

  hasAnyDraftContent(): boolean {
    return this.sectionConfig.some((section) => section.fields.some((field) => this.isFieldFilled(field.key)));
  }

  calculateJobAttractionScore(): AttractionScore {
    const weightedCompletion = this.sectionConfig.reduce((sum, section) => sum + this.calculateSectionCompletion(section) * section.weight, 0);
    const qualityBonus = this.qualityBonus();
    const penalty = this.scorePenalty();
    const raw = Math.round(12 + 83 * Math.pow(weightedCompletion, 1.35) + qualityBonus - penalty);
    const score = this.hasAnyDraftContent() ? this.clamp(raw, 12, 96) : 12;
    const projectedScore = this.clamp(score + Math.min(18, this.getOptimizationSuggestions().reduce((sum, tip) => sum + tip.boost, 0)), 12, 96);
    return {
      score,
      status: this.scoreStatus(score),
      weightedCompletion,
      qualityBonus,
      penalty,
      projectedScore: Math.max(projectedScore, score),
    };
  }

  getOptimizationSuggestions(): PublishTip[] {
    const suggestions: PublishTip[] = [];
    const push = (tip: PublishTip) => {
      if (!suggestions.some((item) => item.target === tip.target && item.title === tip.title)) {
        suggestions.push(tip);
      }
    };

    this.sectionConfig.forEach((section) => {
      this.sectionMissingFields(section).forEach((field) => {
        push({
          title: `补充${field.label}`,
          text: `${section.title}中的「${field.label}」会影响岗位是否可发布。`,
          boost: field.required ? 4 : 2,
          target: field.key,
          sectionId: section.id,
        });
      });
    });

    if (this.salaryInvalid()) {
      push({ title: '调整薪资范围', text: '最低薪资不能高于最高薪资。', boost: 3, target: 'salaryMin', sectionId: 'growth' });
    }
    if (this.fieldTags('responsibilities').length < 3) {
      push({ title: '完善核心职责', text: '建议至少填写 3 条核心职责，帮助学生判断工作内容。', boost: 3, target: 'responsibilities', sectionId: 'job-duty' });
    }
    if (this.fieldTags('skills').length < 3) {
      push({ title: '明确技能要求', text: '建议至少选择或填写 3 个技能要求。', boost: 3, target: 'skills', sectionId: 'requirements' });
    }
    if (!this.fieldText('promotionPath').trim()) {
      push({ title: '增加成长路径', text: '补充晋升路径和培养节奏，可提升学生投递意愿。', boost: 3, target: 'promotionPath', sectionId: 'growth' });
    }
    if (this.highlightRichness() < 2) {
      push({ title: '丰富企业亮点', text: '建议补充团队亮点、文化或项目成果中的 2-3 项。', boost: 4, target: 'teamHighlights', sectionId: 'highlights' });
    }
    if (!this.fieldTags('mediaAssets').length) {
      push({ title: '上传企业素材', text: '企业环境图或项目视频能提升岗位可信度。', boost: 3, target: 'mediaAssets', sectionId: 'highlights' });
    }
    if (!this.fieldBoolean('aiScreening') && !this.fieldBoolean('autoMatch')) {
      push({ title: '开启智能筛选', text: '启用 AI 初筛或简历自动匹配，可提高处理效率。', boost: 2, target: 'aiScreening', sectionId: 'publish-settings' });
    }

    return suggestions.slice(0, 6);
  }

  diagnosisMetrics(): PublishMetric[] {
    const completion = (id: string) => Math.round((this.sectionConfig.find((section) => section.id === id) ? this.calculateSectionCompletion(this.sectionConfig.find((section) => section.id === id)!) : 0) * 100);
    const responsibilityScore = Math.min(100, completion('job-duty') + Math.max(0, this.fieldTags('responsibilities').length - 1) * 8);
    const requirementScore = Math.min(100, completion('requirements') + Math.max(0, this.fieldTags('skills').length - 2) * 6);
    const salaryScore = this.salaryInvalid() ? 35 : Math.min(100, completion('growth') + (this.fieldNumber('salaryMin') && this.fieldNumber('salaryMax') ? 12 : 0));
    const companyScore = Math.min(100, completion('highlights') + this.fieldTags('mediaAssets').length * 8);
    return [
      { label: '信息完整度', value: Math.round(this.attraction.weightedCompletion * 100), tip: '六个模块按权重加权后的综合完整度。' },
      { label: '职责清晰度', value: responsibilityScore, tip: '岗位简介、核心职责和日常工作内容的清晰程度。' },
      { label: '任职匹配度', value: requirementScore, tip: '学历、专业、技能和经验条件是否明确。' },
      { label: '薪酬吸引力', value: salaryScore, tip: '薪资范围、福利待遇和成长资源是否清晰。' },
      { label: '成长空间', value: completion('growth'), tip: '培训、导师、晋升路径和转正机会。' },
      { label: '企业展示', value: companyScore, tip: '企业简介、团队亮点、文化和素材丰富度。' },
      { label: '发布规范度', value: completion('publish-settings'), tip: '有效期、公开范围和投放渠道设置。' },
    ];
  }

  scoreDonut(): string {
    const score = this.hasAnyDraftContent() ? this.attraction.score : 0;
    return this.donut(score);
  }

  draftSaveLabel(): string {
    if (this.draftSaveStatus === 'saving') {
      return '保存中...';
    }
    if (this.draftSaveStatus === 'error') {
      return '保存失败，请稍后重试';
    }
    if (this.draftSaveStatus === 'dirty') {
      return '草稿有未保存内容';
    }
    return `草稿已自动保存 · ${this.lastSavedAt}`;
  }

  scrollToSection(sectionId: string): void {
    const section = this.sectionConfig.find((item) => item.id === sectionId);
    if (!section) {
      return;
    }
    this.publishStep = section.no;
    this.activeSectionId = section.id;
    window.setTimeout(() => {
      document.getElementById(section.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
  }

  goNextFromSection(section: SectionConfig): void {
    this.activeSectionId = section.id;
    this.publishStep = section.no;
    if (section.no === this.sectionConfig.length) {
      this.publishJob();
      return;
    }
    const missing = this.sectionMissingFields(section);
    if (missing.length) {
      this.notify(`${section.title}还有 ${missing.length} 项必填内容未完成。`);
      this.focusPublishTarget(missing[0].key);
    }
    this.scrollToSection(this.sectionConfig[section.no].id);
  }

  showSectionSuggestions(section: SectionConfig): void {
    const tip = this.getOptimizationSuggestions().find((item) => item.sectionId === section.id) || this.getOptimizationSuggestions()[0];
    if (tip) {
      this.applyPublishTip(tip);
      return;
    }
    this.notify(`${section.title}已较完整，可以继续完善下一步。`);
  }

  nextPublishStep(): void {
    if (this.publishStep >= this.sectionConfig.length) {
      this.publishJob();
      return;
    }
    const current = this.sectionConfig[this.publishStep - 1];
    const missing = this.sectionMissingFields(current);
    if (missing.length) {
      this.notify(`${current.title}还有 ${missing.length} 项必填内容未完成。`);
      this.focusPublishTarget(missing[0].key);
    }
    this.scrollToSection(this.sectionConfig[this.publishStep].id);
  }

  prevPublishStep(): void {
    const previous = this.sectionConfig[Math.max(0, this.publishStep - 2)];
    this.scrollToSection(previous.id);
  }

  publishPrimaryLabel(): string {
    if (this.publishStep >= this.sectionConfig.length) {
      return '发布岗位';
    }
    return `下一步：${this.sectionConfig[this.publishStep].title}`;
  }

  saveDraft(): void {
    if (this.autosaveTimer) {
      window.clearTimeout(this.autosaveTimer);
      this.autosaveTimer = null;
    }
    this.persistDraft(true);
  }

  publishJob(): void {
    const validation = this.validateBeforePublish();
    if (!validation.valid) {
      this.publishBlockerMessage = `还有 ${validation.missing.length + (validation.salaryInvalid ? 1 : 0)} 项必填内容未完成`;
      this.notify(this.publishBlockerMessage);
      if (validation.firstTarget) {
        this.focusPublishTarget(validation.firstTarget);
      }
      return;
    }
    if (this.attraction.score < 76) {
      this.lowScoreMessage = `当前岗位吸引力为 ${this.attraction.score} 分，建议补充薪酬成长和企业亮点后再发布，可提升曝光和投递转化。`;
      this.showLowScoreConfirm = true;
      return;
    }
    this.commitPublish();
  }

  validateBeforePublish(): PublishValidationResult {
    const missing = this.sectionConfig.flatMap((section) => this.sectionMissingFields(section).map((field) => ({ section, field })));
    const salaryInvalid = this.salaryInvalid();
    return {
      valid: missing.length === 0 && !salaryInvalid,
      missing,
      salaryInvalid,
      firstTarget: missing[0]?.field.key || (salaryInvalid ? 'salaryMin' : undefined),
    };
  }

  focusFirstValidationIssue(): void {
    this.publishBlockerMessage = '';
    const validation = this.validateBeforePublish();
    if (validation.firstTarget) {
      this.focusPublishTarget(validation.firstTarget);
    }
  }

  confirmPublishAnyway(): void {
    this.showLowScoreConfirm = false;
    this.commitPublish();
  }

  openJobPreview(): void {
    this.showPreviewDrawer = true;
  }

  closeJobPreview(): void {
    this.showPreviewDrawer = false;
  }

  showDiagnosisGuide(): void {
    this.showScoreGuide = true;
  }

  closeScoreGuide(): void {
    this.showScoreGuide = false;
  }

  applyPublishTip(tip: PublishTip): void {
    this.notify(`${tip.title}：已定位到对应字段`);
    this.focusPublishTarget(tip.target);
  }

  focusSuggestionList(): void {
    this.showLowScoreConfirm = false;
    const tip = this.getOptimizationSuggestions()[0];
    if (tip) {
      this.focusPublishTarget(tip.target);
    }
  }

  focusPublishTarget(target: PublishFieldKey): void {
    this.highlightTarget = target;
    const section = this.sectionForField(target);
    if (section) {
      this.publishStep = section.no;
      this.activeSectionId = section.id;
    }
    this.cdr.detectChanges();
    window.setTimeout(() => {
      const element = document.querySelector<HTMLElement>(`[data-publish-target="${target}"]`);
      element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element?.querySelector<HTMLElement>('input, textarea, select, button')?.focus({ preventScroll: true });
    }, 0);
    window.setTimeout(() => {
      if (this.highlightTarget === target) {
        this.highlightTarget = '';
        this.cdr.detectChanges();
      }
    }, 1600);
  }

  salaryPreview(): string {
    const min = this.fieldNumber('salaryMin');
    const max = this.fieldNumber('salaryMax');
    return min && max ? `${min}k-${max}k/月` : '薪资待填写';
  }

  previewTags(): string[] {
    return [
      this.fieldText('category'),
      this.fieldText('workMode'),
      ...this.fieldTags('benefits').slice(0, 2),
      ...this.fieldTags('teamHighlights').slice(0, 2),
    ].filter(Boolean);
  }

  previewListText(key: PublishFieldKey): string {
    return this.fieldTags(key).join('、');
  }

  notify(text: string): void {
    this.message = text;
  }

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
    this.notify(this.sidebarCollapsed ? '侧边栏已收起。' : '侧边栏已展开。');
  }

  closeDetailPanel(): void {
    this.detailPanel = null;
  }

  switchViewAndFocus(view: CompanyView, selector?: string): void {
    this.switchView(view);
    this.focusSection(selector || '.enterprise-main');
  }

  runGlobalSearch(): void {
    const term = this.keyword.trim();
    if (!term) {
      this.notify('请输入关键词后再搜索。');
      return;
    }
    this.activeView = /宣讲|活动|学校/.test(term) ? 'roadshow' : /岗位|职位/.test(term) ? 'publish' : 'applications';
    this.activeTop = this.topForView(this.activeView);
    this.showDetail('全局搜索结果', `已按「${term}」定位到${this.recruiterRole()}相关内容，并在当前页面完成筛选。`);
    this.focusSection(this.activeView === 'applications' ? '.candidate-table' : this.activeView === 'roadshow' ? '.road-table' : '.form-panel');
  }

  openNotifications(): void {
    this.switchViewAndFocus('applications', '.candidate-table');
    this.showDetail('待处理通知', '12 条新通知已汇总到投递管理，包括新投递、面试待安排和 Offer 待发放。');
  }

  openUpgradePlan(): void {
    if (this.upgradeAutoCloseTimer) {
      window.clearTimeout(this.upgradeAutoCloseTimer);
      this.upgradeAutoCloseTimer = null;
    }
    this.selectedUpgradePlanId = 'pro';
    this.upgradeStep = 'plans';
    this.confirmingWechatPay = false;
    this.upgradeModalOpen = true;
  }

  closeUpgradeModal(): void {
    if (this.confirmingWechatPay) {
      return;
    }
    if (this.upgradeAutoCloseTimer) {
      window.clearTimeout(this.upgradeAutoCloseTimer);
      this.upgradeAutoCloseTimer = null;
    }
    this.upgradeModalOpen = false;
  }

  selectUpgradePlan(planId: UpgradePlanId): void {
    this.selectedUpgradePlanId = planId;
  }

  selectedUpgradePlan(): UpgradePlanOption {
    return this.upgradePlans.find((plan) => plan.id === this.selectedUpgradePlanId) || this.upgradePlans[1];
  }

  startWechatPay(): void {
    if (this.selectedUpgradePlanId !== 'pro') {
      this.notify('基础版无需支付，请选择专业版进行升级。');
      return;
    }
    this.upgradeStep = 'wechat';
  }

  returnUpgradePlans(): void {
    if (this.confirmingWechatPay) {
      return;
    }
    this.upgradeStep = 'plans';
  }

  confirmWechatPaid(): void {
    if (this.confirmingWechatPay) {
      return;
    }
    this.confirmingWechatPay = true;
    this.membershipService.mockWechatPay().then(() => {
      this.membershipService.upgradeToPro();
      this.confirmingWechatPay = false;
      this.upgradeStep = 'success';
      this.notify('升级成功，企业会员权益已生效。');
      this.upgradeAutoCloseTimer = window.setTimeout(() => {
        this.upgradeModalOpen = false;
        this.upgradeAutoCloseTimer = null;
        this.cdr.detectChanges();
      }, 1000);
      this.cdr.detectChanges();
    });
  }

  membership(): MembershipState {
    return this.membershipService.state();
  }

  isProMember(): boolean {
    return this.membership().membership.plan === 'pro';
  }

  membershipDonutScore(): number {
    return this.isProMember() ? 86 : 72;
  }

  membershipUsagePercent(kind: 'ai' | 'resume' | 'campus'): number {
    const quota = this.membership().quota;
    if (!this.isProMember() && kind === 'resume') {
      return 64;
    }
    const used = kind === 'ai' ? quota.aiFilterUsed : kind === 'resume' ? quota.resumeDownloadUsed : quota.campusTalkUsed;
    const total = kind === 'ai' ? quota.aiFilterTotal : kind === 'resume' ? quota.resumeDownloadTotal : quota.campusTalkTotal;
    if (total <= 0) {
      return kind === 'campus' ? 52 : 0;
    }
    return Math.min(100, Math.round((used / total) * 100));
  }

  quotaText(kind: 'ai' | 'resume' | 'campus'): string {
    const quota = this.membership().quota;
    if (kind === 'ai') {
      return `${quota.aiFilterUsed} / ${quota.aiFilterTotal} 次`;
    }
    if (kind === 'resume') {
      return `${quota.resumeDownloadUsed} / ${quota.resumeDownloadTotal} 份`;
    }
    return `${quota.campusTalkUsed} / ${quota.campusTalkTotal} 个`;
  }

  openRecruitAssistant(source: 'home' | 'applications'): void {
    if (source === 'home') {
      this.switchViewAndFocus('publish', '.form-panel');
      this.requestCompanyAi(
        'AI 招聘助手',
        '请根据当前岗位发布表单，生成一版岗位描述优化建议、招聘亮点和候选人吸引话术。',
        'publish-assistant',
      );
      return;
    }
    this.switchViewAndFocus('applications', '.candidate-table');
    this.requestCompanyAi(
      'AI 简历筛选助手',
      '请根据当前投递管理数据，给出候选人批量筛选策略、面试优先级和沟通话术建议。',
      'candidate-screening',
    );
  }

  handleTodo(title: string): void {
    if (title.includes('面试')) {
      this.selectedStatus = 'interview';
    } else if (title.includes('Offer')) {
      this.selectedStatus = 'accepted';
    } else {
      this.selectedStatus = 'submitted';
    }
    this.switchViewAndFocus('applications', '.candidate-table');
    this.notify(`${title} 已定位到投递管理。`);
  }

  setPublishStep(step: number): void {
    const section = this.sectionConfig[step - 1];
    if (section) {
      this.scrollToSection(section.id);
      this.notify(`已切换到「${section.title}」。`);
    }
  }

  private createEmptyPublishDraft(): PublishDraft {
    return {
      title: '',
      category: '',
      department: '',
      city: '',
      address: '',
      workMode: '',
      headcount: null,
      employmentType: '',
      graduationYear: '',
      intro: '',
      responsibilities: [],
      dailyWork: '',
      collaboration: [],
      reportingTo: '',
      workScene: '',
      travelRequired: null,
      businessDirection: '',
      education: '',
      majors: [],
      skills: [],
      experience: '',
      certificates: [],
      languages: [],
      qualities: [],
      bonusItems: [],
      exclusionNote: '',
      salaryMin: null,
      salaryMax: null,
      bonus: '',
      benefits: [],
      training: '',
      mentor: '',
      promotionPath: '',
      conversion: '',
      growthResources: [],
      companyIntro: '',
      businessAdvantage: '',
      teamHighlights: [],
      officeEnvironment: '',
      culture: [],
      alumniCase: '',
      projectResults: '',
      mediaAssets: [],
      validUntil: '',
      publicVisible: null,
      allowMultipleApply: null,
      aiScreening: null,
      autoMatch: null,
      syncRoadshow: null,
      externalLink: '',
      channelConfirm: [],
    };
  }

  private restorePublishDraft(): void {
    try {
      const raw = window.localStorage.getItem(this.publishDraftStorageKey);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as Partial<PublishDraft>;
      this.publishDraft = { ...this.createEmptyPublishDraft(), ...parsed };
      this.lastAttractionScore = this.attraction.score;
      const firstIncomplete = this.sectionConfig.find((section) => this.sectionMissingFields(section).length > 0);
      const active = firstIncomplete || this.sectionConfig[0];
      this.publishStep = active.no;
      this.activeSectionId = active.id;
    } catch {
      this.draftSaveStatus = 'error';
    }
  }

  private markDraftChanged(changedKey?: PublishFieldKey): void {
    const previousScore = this.lastAttractionScore;
    const currentScore = this.attraction.score;
    this.lastAttractionScore = currentScore;
    if (changedKey && currentScore > previousScore) {
      const section = this.sectionForField(changedKey);
      this.flashScoreDelta(`${section?.title || '岗位信息'}已完善，吸引力 +${currentScore - previousScore}`);
    }
    this.hasUnsavedDraft = true;
    this.draftSaveStatus = 'dirty';
    if (this.autosaveTimer) {
      window.clearTimeout(this.autosaveTimer);
    }
    this.autosaveTimer = window.setTimeout(() => this.persistDraft(false), 950);
  }

  private persistDraft(manual: boolean): void {
    this.draftSaveStatus = 'saving';
    this.cdr.detectChanges();
    window.setTimeout(() => {
      try {
        window.localStorage.setItem(this.publishDraftStorageKey, JSON.stringify(this.publishDraft));
        this.lastSavedAt = '刚刚';
        this.hasUnsavedDraft = false;
        this.draftSaveStatus = 'saved';
        this.notify(manual ? '草稿已保存' : '草稿已自动保存');
        this.cdr.detectChanges();
      } catch {
        this.draftSaveStatus = 'error';
        this.notify('保存失败，请稍后重试');
        this.cdr.detectChanges();
      }
    }, manual ? 180 : 260);
  }

  private flashScoreDelta(text: string): void {
    this.scoreDeltaText = text;
    if (this.scoreDeltaTimer) {
      window.clearTimeout(this.scoreDeltaTimer);
    }
    this.scoreDeltaTimer = window.setTimeout(() => {
      this.scoreDeltaText = '';
      this.cdr.detectChanges();
    }, 1800);
  }

  private sectionForField(key: PublishFieldKey): SectionConfig | undefined {
    return this.sectionConfig.find((section) => section.fields.some((field) => field.key === key));
  }

  private sectionHasBlockingError(section: SectionConfig): boolean {
    return section.id === 'growth' && this.salaryInvalid();
  }

  private qualityBonus(): number {
    let bonus = 0;
    if (this.fieldTags('responsibilities').length >= 3) {
      bonus += 3;
    }
    if (this.fieldTags('skills').length >= 3) {
      bonus += 3;
    }
    if (this.fieldNumber('salaryMin') && this.fieldNumber('salaryMax') && !this.salaryInvalid()) {
      bonus += 3;
    }
    if (this.fieldText('promotionPath').trim().length >= 50) {
      bonus += 3;
    }
    if (this.highlightRichness() >= 3) {
      bonus += 4;
    }
    if (this.fieldTags('mediaAssets').length > 0) {
      bonus += 3;
    }
    if (this.fieldBoolean('aiScreening') || this.fieldBoolean('autoMatch')) {
      bonus += 2;
    }
    return bonus;
  }

  private scorePenalty(): number {
    let penalty = 0;
    if (!this.fieldNumber('salaryMin') || !this.fieldNumber('salaryMax') || this.salaryInvalid()) {
      penalty += 5;
    }
    if (this.fieldTags('skills').length < 2 && !this.fieldText('exclusionNote').trim()) {
      penalty += 5;
    }
    if (this.fieldTags('responsibilities').length < 2) {
      penalty += 5;
    }
    if (this.highlightRichness() === 0) {
      penalty += 4;
    }
    if (!this.fieldText('validUntil').trim()) {
      penalty += 4;
    }
    return penalty;
  }

  private highlightRichness(): number {
    return [
      this.fieldText('companyIntro').trim(),
      this.fieldText('businessAdvantage').trim(),
      this.fieldTags('teamHighlights').join(''),
      this.fieldText('officeEnvironment').trim(),
      this.fieldTags('culture').join(''),
      this.fieldText('alumniCase').trim(),
      this.fieldText('projectResults').trim(),
      this.fieldTags('mediaAssets').join(''),
    ].filter(Boolean).length;
  }

  private scoreStatus(score: number): string {
    if (!this.hasAnyDraftContent()) {
      return '尚未评分';
    }
    if (score <= 30) {
      return '待完善';
    }
    if (score <= 55) {
      return '基础可发布';
    }
    if (score <= 75) {
      return '吸引力一般';
    }
    if (score <= 88) {
      return '较有吸引力';
    }
    return '优秀岗位';
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
  }

  private commitPublish(): void {
    if (this.publishing) {
      return;
    }
    this.publishing = true;
    this.publishTimer = window.setTimeout(() => {
      const title = this.fieldText('title').trim() || '未命名岗位';
      const job: Job = {
        id: Date.now(),
        title,
        company_name: this.companyName(),
        job_type: this.fieldText('employmentType').includes('实习') ? 'internship' : 'fulltime',
        location: this.fieldText('city') || '城市待定',
        salary_range: this.salaryPreview(),
        description: this.fieldText('intro') || this.fieldText('dailyWork') || `${title} 隶属 ${this.fieldText('department') || '校招团队'}。`,
        requirements: this.publishRequirementSummary(),
        status: 'active',
        publisher_id: this.auth.user()?.id || 1,
        publisher: this.recruiterName(),
        application_count: 0,
        created_at: new Date().toISOString().slice(0, 19).replace('T', ' '),
        updated_at: new Date().toISOString().slice(0, 19).replace('T', ' '),
      };
      if (this.overview) {
        this.overview.jobs = [job, ...(this.overview.jobs || [])];
        this.overview.cards.total_jobs = (this.overview.cards.total_jobs || 0) + 1;
        this.overview.cards.active_jobs = (this.overview.cards.active_jobs || 0) + 1;
      }
      this.publishing = false;
      this.publishSuccessMessage =
        this.attraction.score >= 89
          ? '岗位信息完整，预计更容易获得高质量投递。'
          : `${title} 已发布，后续仍可继续优化岗位内容。`;
      this.notify('岗位已发布');
      this.hasUnsavedDraft = false;
      this.persistDraft(false);
      this.cdr.detectChanges();
    }, 700);
  }

  private publishRequirementSummary(): string {
    const parts = [
      `学历：${this.fieldText('education') || '不限'}`,
      `专业：${this.fieldTags('majors').join('、') || '不限'}`,
      `经验：${this.fieldText('experience') || '不限'}`,
      `技能：${this.fieldTags('skills').join('、') || '暂无'}`,
      `加分项：${this.fieldTags('bonusItems').join('、') || '暂无'}`,
    ];
    return parts.join('；');
  }

  private currentTimeText(): string {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  isApplicationSelected(id: number): boolean {
    return this.selectedApplicationIds.has(id);
  }

  toggleApplicationSelection(id: number, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) {
      this.selectedApplicationIds.add(id);
    } else {
      this.selectedApplicationIds.delete(id);
    }
    this.notify(`已选择 ${this.selectedApplicationIds.size} 位候选人。`);
  }

  batchProcessApplications(): void {
    const targets = this.applicationsForUi().filter((item) => this.selectedApplicationIds.has(item.id));
    const list = targets.length ? targets : this.applicationsForUi().slice(0, 3);
    list.forEach((item) => {
      item.status = 'viewed';
      this.selectedApplicationIds.add(item.id);
    });
    this.showDetail('批量处理完成', `已将 ${list.length} 位候选人标记为筛选通过，并保留在当前候选人列表中。`);
  }

  handleFollowTip(title: string): void {
    if (title.includes('候选人')) {
      this.selectedStatus = 'submitted';
      this.switchViewAndFocus('applications', '.candidate-table');
      this.showDetail('候选人跟进', `${title} 已定位到待筛选候选人，可批量处理或逐一查看简历。`);
      return;
    }
    if (title.includes('后端')) {
      const job = this.jobsForUi().find((item) => item.title.includes('后端')) || this.jobsForUi()[0];
      this.selectJob(job);
      this.showDetail('岗位跟进', `${title} 已筛选对应岗位的投递列表，可继续安排面试。`);
      return;
    }
    this.switchViewAndFocus('talent', '.talent-results');
    this.showDetail('高匹配候选人', `${title} 已定位到人才发现，可继续发起邀约或加入人才池。`);
  }

  openInterviewTool(tool: 'batch' | 'calendar' | 'interviewers' | 'template'): void {
    const titles = {
      batch: '批量安排面试',
      calendar: '面试日历',
      interviewers: '面试官管理',
      template: '面试模板',
    };
    const texts = {
      batch: '已选取当前列表前 3 位候选人进入面试安排，并预设技术一面时间。',
      calendar: '本周面试日历已展开：周二 14:00 技术一面，周四 16:00 HR 面。',
      interviewers: '面试官管理已展开：5 位面试官可排期，2 位只读数据成员。',
      template: '面试模板已展开：技术面、业务面、HR 面流程可直接复用。',
    };
    if (tool === 'batch') {
      this.applicationsForUi()
        .slice(0, 3)
        .forEach((item) => (item.status = 'interview'));
    }
    this.showDetail(titles[tool], texts[tool]);
    this.focusSection('.interview-entry');
  }

  exportApplications(): void {
    const rows = this.applicationsForUi().map((item) => ({
      候选人: this.applicantName(item),
      学校: this.applicantSchool(item),
      专业: item.applicant?.major || '计算机科学与技术',
      投递职位: item.job?.title || '推荐算法工程师',
      匹配度: `${this.matchScore(item)}%`,
      状态: this.statusLabel(item.status),
      投递时间: item.created_at || '2026-06-09 14:30',
    }));
    this.downloadCsv('企业端-候选人列表.csv', rows);
    this.notify(`已下载 ${rows.length} 条候选人数据。`);
  }

  openApplicationResume(application: Application): void {
    this.showDetail(`${this.applicantName(application)} 的简历`, `${this.applicantSchool(application)} · ${application.applicant?.major || '计算机科学与技术'}；投递 ${application.job?.title || '推荐算法工程师'}，匹配度 ${this.matchScore(application)}%。`);
  }

  summarizeApplication(application: Application): void {
    application.status = 'viewed';
    this.selectedApplicationIds.add(application.id);
    this.requestCompanyAi(
      'AI 简历总结',
      `请为候选人 ${this.applicantName(application)} 生成简历筛选总结。候选人学校：${this.applicantSchool(application)}；专业：${application.applicant?.major || '未填写'}；投递岗位：${application.job?.title || '未填写'}；当前匹配度：${this.matchScore(application)}%。请给出匹配亮点、风险点和面试追问建议。`,
      'resume-summary',
    );
  }

  scheduleInterview(application: Application): void {
    application.status = 'interview';
    this.showDetail('面试安排', `${this.applicantName(application)} 已进入面试中，系统已预占明天 14:00 的一轮技术面试时段。`);
  }

  contactApplication(application: Application): void {
    this.showDetail('候选人沟通', `已生成给 ${this.applicantName(application)} 的沟通消息：您好，您的经历与岗位非常匹配，期待进一步交流。`);
  }

  setApplicationPage(page: number): void {
    this.applicationPage = Math.min(Math.max(page, 1), 43);
    this.notify(`已切换到候选人第 ${this.applicationPage} 页。`);
    this.focusSection('.candidate-table');
  }

  handleSelectChange(label: string, event: Event, selector = '.enterprise-main'): void {
    const value = (event.target as HTMLSelectElement).value;
    this.showDetail(label, `已选择「${value}」，当前列表和数据概览会按该条件刷新。`);
    this.focusSection(selector);
  }

  searchTalents(): void {
    this.applyTalentFilters();
  }

  saveTalentSearch(): void {
    this.openTalentSearcherDialog();
  }

  private createEmptyTalentFilters(): TalentFilters {
    return {
      school: '不限',
      major: '不限',
      grade: '不限',
      degree: '不限',
      targetRole: '不限',
      skill: '不限',
      studentLeader: '不限',
      competition: '不限',
    };
  }

  private emptyTalentInviteDraft(role = ''): TalentInviteDraft {
    return {
      role,
      method: '线上面试',
      time: '',
      note: '',
      sendMessage: true,
      syncEmail: true,
    };
  }

  private emptyTalentSearcherDraft(): TalentSearcherDraft {
    return {
      name: '',
      frequency: '每周',
      pushNewMatches: true,
      autoJoinPool: false,
      remark: '',
    };
  }

  private initializeTalentDiscovery(): void {
    this.talentDraftFilters = this.createEmptyTalentFilters();
    this.talentAppliedFilters = this.createEmptyTalentFilters();
    this.talentTab = '推荐人才';
    this.talentSort = '综合排序';
    this.selectedTalentId = null;
    this.selectedTalentIds.clear();
    this.profileTalent = null;
    this.inviteTalentTarget = null;
    this.inviteDraft = this.emptyTalentInviteDraft();
    this.searcherDialogOpen = false;
    this.talentSearcherDraft = this.emptyTalentSearcherDraft();
    this.pendingRemovePoolTalent = null;
    this.syncTalentSetsFromData();
    this.ensureSelectedTalentInList();
  }

  private syncTalentSetsFromData(): void {
    this.favoriteTalentNames = new Set(this.recommendedTalents.filter((talent) => talent.isCollected).map((talent) => talent.name));
    this.talentPoolNames = new Set(this.recommendedTalents.filter((talent) => talent.isInTalentPool).map((talent) => talent.name));
  }

  updateTalentFilter(key: TalentFilterKey, value: string): void {
    this.talentDraftFilters = { ...this.talentDraftFilters, [key]: value };
  }

  applyTalentFilters(): void {
    if (this.talentFilterTimer) {
      window.clearTimeout(this.talentFilterTimer);
    }
    this.talentFilterLoading = true;
    this.talentAppliedFilters = { ...this.talentDraftFilters };
    this.selectedTalentIds.clear();
    this.notify('筛选中...');
    const delay = Math.min(800, 300 + ((this.keyword.length + this.activeTalentFilterTags().length) % 6) * 90);
    this.talentFilterTimer = window.setTimeout(() => {
      this.talentFilterLoading = false;
      this.ensureSelectedTalentInList();
      this.notify(`已筛选出 ${this.filteredTalents().length} 位推荐人才。`);
      this.focusSection('.talent-results');
      this.cdr.detectChanges();
    }, delay);
  }

  resetTalentFilters(): void {
    if (this.talentFilterTimer) {
      window.clearTimeout(this.talentFilterTimer);
      this.talentFilterTimer = null;
    }
    this.keyword = '';
    this.talentDraftFilters = this.createEmptyTalentFilters();
    this.talentAppliedFilters = this.createEmptyTalentFilters();
    this.talentFilterLoading = false;
    this.selectedTalentIds.clear();
    this.ensureSelectedTalentInList();
    this.notify('已清空全部人才筛选条件。');
  }

  removeTalentFilterTag(key: TalentFilterKey | 'keyword'): void {
    if (key === 'keyword') {
      this.keyword = '';
    } else {
      this.talentDraftFilters = { ...this.talentDraftFilters, [key]: '不限' };
      this.talentAppliedFilters = { ...this.talentAppliedFilters, [key]: '不限' };
    }
    this.applyTalentFilters();
  }

  clearTalentFilterTags(): void {
    this.resetTalentFilters();
  }

  activeTalentFilterTags(): TalentFilterTag[] {
    const tags: TalentFilterTag[] = this.talentFilterConfigs
      .filter((filter) => this.talentAppliedFilters[filter.key] !== '不限')
      .map((filter) => ({ key: filter.key, label: filter.label, value: this.talentAppliedFilters[filter.key] }));
    const keyword = this.keyword.trim();
    return keyword ? [{ key: 'keyword', label: '关键词', value: keyword }, ...tags] : tags;
  }

  filteredTalents(): TalentCandidate[] {
    const keyword = this.keyword.trim().toLowerCase();
    const filters = this.talentAppliedFilters;
    const matched = this.recommendedTalents.filter((talent) => {
      const keywordText = `${talent.name} ${talent.school} ${talent.major} ${talent.degree} ${talent.grade} ${talent.targetRole} ${talent.skills.join(' ')} ${talent.internship} ${talent.projects.join(' ')}`.toLowerCase();
      const keywordMatched = !keyword || keywordText.includes(keyword);
      const schoolMatched = filters.school === '不限' || talent.school === filters.school;
      const majorMatched = filters.major === '不限' || talent.major === filters.major;
      const gradeMatched = filters.grade === '不限' || talent.grade === filters.grade;
      const degreeMatched = filters.degree === '不限' || talent.degree === filters.degree;
      const roleMatched = filters.targetRole === '不限' || talent.targetRole === filters.targetRole;
      const skillMatched = filters.skill === '不限' || talent.skills.includes(filters.skill);
      const leaderMatched =
        filters.studentLeader === '不限' ||
        (filters.studentLeader === '是' ? talent.studentLeader !== '否' : filters.studentLeader === '否' ? talent.studentLeader === '否' : talent.studentLeader === filters.studentLeader);
      const competitionMatched = filters.competition === '不限' || talent.competition.includes(filters.competition) || talent.competitionExperiences.some((item) => item.includes(filters.competition));
      const tabMatched = this.talentTab === '收藏人才' ? talent.isCollected : this.talentTab === '已加入人才池' ? talent.isInTalentPool : true;
      return keywordMatched && schoolMatched && majorMatched && gradeMatched && degreeMatched && roleMatched && skillMatched && leaderMatched && competitionMatched && tabMatched;
    });
    return this.sortTalents(matched);
  }

  private sortTalents(list: TalentCandidate[]): TalentCandidate[] {
    const degreeWeight: Record<string, number> = { 博士: 3, 硕士: 2, 本科: 1 };
    const sorted = [...list];
    switch (this.talentSort) {
      case '匹配度优先':
        return sorted.sort((a, b) => b.matchScore - a.matchScore);
      case '最近活跃':
        return sorted.sort((a, b) => a.lastActiveDays - b.lastActiveDays || b.matchScore - a.matchScore);
      case '学历优先':
        return sorted.sort((a, b) => (degreeWeight[b.degree] || 0) - (degreeWeight[a.degree] || 0) || b.matchScore - a.matchScore);
      case '可约优先':
        return sorted.sort((a, b) => Number(b.isAvailable) - Number(a.isAvailable) || b.matchScore - a.matchScore);
      default:
        return sorted.sort((a, b) => b.matchScore - a.matchScore || a.lastActiveDays - b.lastActiveDays);
    }
  }

  talentStats(): { total: number; high: number; available: number; pool: number; collected: number } {
    const current = this.filteredTalents();
    return {
      total: current.length,
      high: current.filter((talent) => talent.matchScore >= 85).length,
      available: current.filter((talent) => talent.isAvailable).length,
      pool: this.recommendedTalents.filter((talent) => talent.isInTalentPool).length,
      collected: this.recommendedTalents.filter((talent) => talent.isCollected).length,
    };
  }

  talentMatchLabel(talent: TalentCandidate): string {
    if (talent.matchScore >= 90) {
      return '高匹配';
    }
    if (talent.matchScore >= 85) {
      return '推荐优先';
    }
    return '可跟进';
  }

  selectedTalent(): TalentCandidate | null {
    const current = this.filteredTalents();
    return current.find((talent) => talent.id === this.selectedTalentId) || current[0] || null;
  }

  selectTalent(talent: TalentCandidate): void {
    this.selectedTalentId = talent.id;
  }

  isTalentSelected(talent: TalentCandidate): boolean {
    return this.selectedTalentId === talent.id;
  }

  ensureSelectedTalentInList(): void {
    const current = this.filteredTalents();
    if (!current.some((talent) => talent.id === this.selectedTalentId)) {
      this.selectedTalentId = current[0]?.id || null;
    }
  }

  openTalentSearcherDialog(): void {
    const parts = this.activeTalentFilterTags().map((tag) => tag.value);
    this.talentSearcherDraft = {
      ...this.emptyTalentSearcherDraft(),
      name: parts.length ? `${parts.slice(0, 3).join(' + ')} 人才搜索器` : `人才搜索器 ${this.savedSearches.length + 1}`,
    };
    this.searcherDialogOpen = true;
  }

  setTalentTab(tab: TalentTab): void {
    this.talentTab = tab;
    this.selectedTalentIds.clear();
    this.queueTalentListRefresh();
    this.notify(`已切换到${tab}。`);
    this.focusSection('.talent-results');
  }

  setTalentSort(value: string): void {
    this.talentSort = (this.talentSortOptions.includes(value as TalentSortOption) ? value : '综合排序') as TalentSortOption;
    this.ensureSelectedTalentInList();
    this.notify(`已按「${this.talentSort}」重新排序。`);
  }

  returnToRecommendedTalents(): void {
    this.keyword = '';
    this.talentDraftFilters = this.createEmptyTalentFilters();
    this.talentAppliedFilters = this.createEmptyTalentFilters();
    this.talentTab = '推荐人才';
    this.selectedTalentIds.clear();
    this.queueTalentListRefresh();
    this.notify('已返回推荐人才。');
  }

  private queueTalentListRefresh(): void {
    if (this.talentListTimer) {
      window.clearTimeout(this.talentListTimer);
    }
    this.talentListLoading = true;
    this.talentListTimer = window.setTimeout(() => {
      this.talentListLoading = false;
      this.ensureSelectedTalentInList();
      this.talentListTimer = null;
      this.cdr.detectChanges();
    }, 220);
  }

  setHuntTab(tab: string): void {
    this.activeHuntTab = tab;
    const detail =
      tab === '推荐直聘'
        ? '展示系统推荐的可直接邀约人才。'
        : tab === '已关注人才'
          ? '展示已关注候选人，便于持续跟进。'
          : tab === '已发送邀约'
            ? '展示已发出的邀约及候选人回复状态。'
            : tab === '待学生回复'
              ? '展示尚未回复的学生，可使用“催一催”。'
              : tab === '已接受邀约'
                ? '展示已接受邀约候选人，可安排面试。'
                : '展示已进入面试阶段的邀约候选人。';
    this.showDetail('猎头直聘筛选', `已切换到「${tab}」。${detail}`);
    this.focusSection('.invite-table');
  }

  isFavorite(name: string): boolean {
    return this.talentByName(name)?.isCollected || this.favoriteTalentNames.has(name);
  }

  toggleFavorite(name: string): void {
    const talent = this.talentByName(name);
    if (talent) {
      this.toggleCollectTalent(talent);
    }
  }

  toggleCollectTalent(talent: TalentCandidate): void {
    const next = !talent.isCollected;
    this.updateTalent(talent.id, { isCollected: next });
    if (next) {
      this.favoriteTalentNames.add(talent.name);
      this.appendTalentAction(talent, '企业收藏了候选人');
      this.notify(`${talent.name} 已收藏。`);
    } else {
      this.favoriteTalentNames.delete(talent.name);
      this.appendTalentAction(talent, '企业取消收藏候选人');
      this.notify(`${talent.name} 已取消收藏。`);
    }
    this.ensureSelectedTalentInList();
  }

  isInTalentPool(name: string): boolean {
    return this.talentByName(name)?.isInTalentPool || this.talentPoolNames.has(name);
  }

  addToTalentPool(name: string): void {
    const talent = this.talentByName(name);
    if (talent) {
      this.toggleTalentPool(talent);
    }
  }

  isTalentPoolLoading(talent: TalentCandidate): boolean {
    return this.talentPoolLoadingIds.has(talent.id);
  }

  toggleTalentPool(talent: TalentCandidate): void {
    if (this.isTalentPoolLoading(talent)) {
      return;
    }
    if (talent.isInTalentPool) {
      this.pendingRemovePoolTalent = talent;
      return;
    }
    this.talentPoolLoadingIds.add(talent.id);
    window.setTimeout(() => {
      this.updateTalent(talent.id, { isInTalentPool: true, status: '已加入人才池' });
      this.talentPoolNames.add(talent.name);
      this.talentPoolLoadingIds.delete(talent.id);
      this.appendTalentAction(talent, '企业加入人才池');
      this.ensureSelectedTalentInList();
      this.notify('已加入人才池。');
      this.cdr.detectChanges();
    }, 360);
  }

  confirmRemoveTalentPool(): void {
    const talent = this.pendingRemovePoolTalent;
    if (!talent) {
      return;
    }
    this.updateTalent(talent.id, { isInTalentPool: false });
    this.talentPoolNames.delete(talent.name);
    this.pendingRemovePoolTalent = null;
    this.ensureSelectedTalentInList();
    this.appendTalentAction(talent, '企业从人才池移出');
    this.notify(`${talent.name} 已从人才池移出。`);
  }

  cancelRemoveTalentPool(): void {
    this.pendingRemovePoolTalent = null;
  }

  inviteTalent(name: string): void {
    const talent = this.talentByName(name);
    if (talent) {
      this.openInviteDialog(talent);
    }
  }

  openTalentResume(talent: TalentCard): void {
    this.showDetail(`${talent.name} 的简历`, `${talent.school} · ${talent.major} · ${talent.degree}；实习经历：${talent.internship}；项目经历：${talent.project}`);
  }

  openTalentProfile(talent: TalentCard): void {
    const candidate = this.asTalentCandidate(talent);
    if (!candidate) {
      this.showDetail(`${talent.name} 的人才画像`, `匹配度 ${talent.score}%；目标岗位：${talent.role}；核心标签：${talent.tags.join('、')}。`);
      return;
    }
    this.selectedTalentId = candidate.id;
    this.profileTalent = candidate;
    this.updateTalent(candidate.id, { status: '已查看画像' });
    this.appendTalentAction(candidate, '企业查看候选人画像');
  }

  showStrategyGuide(): void {
    const role = this.talentAppliedFilters.targetRole === '不限' ? this.selectedTalent()?.targetRole || '当前岗位' : this.talentAppliedFilters.targetRole;
    this.showDetail('完整推荐策略', `当前按「${role}」动态评估岗位语义、项目经历、实习经历、学历背景、学生干部与竞赛经历。`);
  }

  closeTalentProfile(): void {
    this.profileTalent = null;
  }

  talentProfileNote(talent: TalentCandidate): string {
    return this.talentProfileNotes.get(talent.id) || '';
  }

  updateTalentProfileNote(talent: TalentCandidate, value: string): void {
    this.talentProfileNotes.set(talent.id, value);
  }

  talentActionRecords(talent: TalentCandidate): string[] {
    const records = this.talentActionLog.get(talent.id) || [];
    return [
      ...records,
      `最近活跃：${talent.lastActiveDays === 0 ? '今日活跃' : `${talent.lastActiveDays} 天前活跃`}`,
      `当前状态：${talent.status}`,
    ];
  }

  openInviteDialog(talent: TalentCandidate): void {
    this.selectedTalentId = talent.id;
    this.inviteTalentTarget = talent;
    this.inviteDraft = this.emptyTalentInviteDraft(talent.targetRole);
    this.appendTalentAction(talent, '企业打开邀约弹窗');
  }

  closeInviteDialog(): void {
    if (!this.inviteSending) {
      this.inviteTalentTarget = null;
    }
  }

  sendTalentInvite(): void {
    if (!this.inviteTalentTarget) {
      return;
    }
    if (!this.inviteDraft.role || !this.inviteDraft.time) {
      this.notify('请完善邀约岗位和邀约时间。');
      return;
    }
    this.inviteSending = true;
    window.setTimeout(() => {
      const target = this.inviteTalentTarget;
      this.inviteSending = false;
      this.inviteTalentTarget = null;
      if (target) {
        this.updateTalent(target.id, { status: '已发送邀约' });
        this.appendTalentAction(target, `企业发送邀约：${this.inviteDraft.role}`);
      }
      this.notify('邀约已发送。');
      this.cdr.detectChanges();
    }, 500);
  }

  closeTalentSearcherDialog(): void {
    if (!this.savingTalentSearcher) {
      this.searcherDialogOpen = false;
    }
  }

  submitTalentSearcher(): void {
    if (!this.talentSearcherDraft.name.trim()) {
      this.notify('请填写搜索器名称。');
      return;
    }
    this.savingTalentSearcher = true;
    window.setTimeout(() => {
      const name = this.talentSearcherDraft.name.trim();
      if (!this.savedSearches.includes(name)) {
        this.savedSearches.push(name);
      }
      this.savingTalentSearcher = false;
      this.searcherDialogOpen = false;
      this.notify('人才搜索器已保存，可在人才库中查看。');
      this.cdr.detectChanges();
    }, 450);
  }

  isTalentChecked(talent: TalentCandidate): boolean {
    return this.selectedTalentIds.has(talent.id);
  }

  toggleTalentSelection(talent: TalentCandidate, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) {
      this.selectedTalentIds.add(talent.id);
    } else {
      this.selectedTalentIds.delete(talent.id);
    }
  }

  allFilteredTalentsSelected(): boolean {
    const list = this.filteredTalents();
    return !!list.length && list.every((talent) => this.selectedTalentIds.has(talent.id));
  }

  toggleSelectAllTalents(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const list = this.filteredTalents();
    if (checked) {
      list.forEach((talent) => this.selectedTalentIds.add(talent.id));
    } else {
      list.forEach((talent) => this.selectedTalentIds.delete(talent.id));
    }
  }

  selectedTalentCount(): number {
    return this.filteredTalents().filter((talent) => this.selectedTalentIds.has(talent.id)).length;
  }

  selectedTalentItems(): TalentCandidate[] {
    return this.filteredTalents().filter((talent) => this.selectedTalentIds.has(talent.id));
  }

  batchAddTalentsToPool(): void {
    const selected = this.selectedTalentItems();
    if (!selected.length) {
      return;
    }
    selected.forEach((talent) => {
      this.updateTalent(talent.id, { isInTalentPool: true });
      this.talentPoolNames.add(talent.name);
      this.appendTalentAction(talent, '企业批量加入人才池');
    });
    this.notify(`已将 ${selected.length} 位候选人批量加入人才池。`);
  }

  batchCollectTalents(): void {
    const selected = this.selectedTalentItems();
    if (!selected.length) {
      return;
    }
    selected.forEach((talent) => {
      this.updateTalent(talent.id, { isCollected: true });
      this.favoriteTalentNames.add(talent.name);
      this.appendTalentAction(talent, '企业批量收藏候选人');
    });
    this.notify(`已收藏 ${selected.length} 位候选人。`);
  }

  batchInviteTalents(): void {
    const selected = this.selectedTalentItems();
    if (!selected.length) {
      return;
    }
    this.inviteTalentTarget = selected[0];
    this.inviteDraft = this.emptyTalentInviteDraft(this.talentAppliedFilters.targetRole === '不限' ? selected[0].targetRole : this.talentAppliedFilters.targetRole);
    selected.forEach((talent) => this.appendTalentAction(talent, '企业批量发起邀约'));
    this.notify(`已选择 ${selected.length} 位候选人，将以首位候选人为模板发起批量邀约。`);
  }

  exportTalentCandidates(): void {
    const rows = (this.selectedTalentItems().length ? this.selectedTalentItems() : this.filteredTalents()).map((talent) => ({
      姓名: talent.name,
      学校: talent.school,
      专业: talent.major,
      学历: talent.degree,
      年级: talent.grade,
      求职意向: talent.targetRole,
      技能标签: talent.skills.join('、'),
      学生干部: talent.studentLeader,
      竞赛经历: talent.competition,
      匹配度: `${talent.matchScore}%`,
      是否收藏: talent.isCollected ? '是' : '否',
      是否在人才池: talent.isInTalentPool ? '是' : '否',
    }));
    this.downloadCsv('企业端-人才发现候选人名单.csv', rows);
    this.notify(`候选人名单已导出，共 ${rows.length} 条。`);
  }

  private appendTalentAction(talent: TalentCandidate, action: string): void {
    const timestamp = new Date().toLocaleString('zh-CN', { hour12: false });
    const current = this.talentActionLog.get(talent.id) || [];
    this.talentActionLog.set(talent.id, [`${timestamp} ${action}`, ...current].slice(0, 6));
  }

  dynamicTalentStrategies(): TalentStrategyItem[] {
    const role = this.talentAppliedFilters.targetRole !== '不限' ? this.talentAppliedFilters.targetRole : this.selectedTalent()?.targetRole || '';
    if (role === '算法工程师') {
      return [
        { icon: '岗', title: '岗位 JD 语义匹配', text: '重点匹配算法、机器学习、NLP、计算机视觉等关键词。' },
        { icon: '学', title: '学习与项目能力', text: '重点评估科研项目、竞赛、论文、GitHub经历。' },
        { icon: '历', title: '实习工作经验', text: '重点匹配互联网、AI公司、实验室项目。' },
        { icon: '综', title: '综合素质评估', text: '结合学生干部、竞赛获奖、沟通能力与发展潜力。' },
      ];
    }
    if (role === '后端开发工程师') {
      return [
        { icon: '栈', title: '技术栈匹配', text: '重点匹配 Java、数据库、分布式系统、缓存、中间件。' },
        { icon: '项', title: '项目复杂度', text: '重点评估系统设计、接口开发、性能优化项目。' },
        { icon: '历', title: '实习经历', text: '重点匹配研发实习、企业项目、工程实践经历。' },
        { icon: '稳', title: '稳定性评估', text: '结合学习成绩、项目持续时间和协作经历。' },
      ];
    }
    if (role === '财务管培生') {
      return [
        { icon: '专', title: '专业背景匹配', text: '重点匹配会计、财务管理、金融、工商管理等背景。' },
        { icon: '证', title: '证书与竞赛', text: '关注初级会计、CPA备考、商业分析、正大杯等经历。' },
        { icon: '历', title: '实习经历', text: '重点评估财务、审计、银行、咨询相关实习。' },
        { icon: '潜', title: '综合潜力', text: '结合表达能力、组织经历、数据分析能力。' },
      ];
    }
    return [
      { icon: '岗', title: '岗位 JD 语义匹配', text: '结合当前筛选条件，优先匹配岗位关键词和候选人求职意向。' },
      { icon: '技', title: '技能与项目能力', text: '综合评估技能标签、项目复杂度、竞赛经历和可迁移能力。' },
      { icon: '历', title: '实习工作经验', text: '优先关注相关行业、企业项目和岗位实践经历。' },
      { icon: '综', title: '综合素质评估', text: '结合学生干部、活跃度、沟通能力和长期发展潜力。' },
    ];
  }

  talentAiScores(): TalentAiScore[] {
    const talent = this.selectedTalent();
    const base = talent?.matchScore || 80;
    return [
      { label: '技能匹配度', value: this.clamp(base + (talent?.skills.includes(this.talentAppliedFilters.skill) ? 2 : 0), 0, 100) },
      { label: '项目经历匹配', value: this.clamp(base - 3 + Math.min((talent?.projects.length || 1) * 2, 6), 0, 100) },
      { label: '学历背景匹配', value: this.clamp(base + (talent?.degree === '博士' ? 3 : talent?.degree === '硕士' ? 1 : -3), 0, 100) },
      { label: '实习经历匹配', value: this.clamp(base - (talent?.internshipExperiences.length ? 1 : 8), 0, 100) },
      { label: '综合潜力', value: this.clamp(base + (talent && talent.studentLeader !== '否' ? 1 : -2), 0, 100) },
    ];
  }

  talentByName(name: string): TalentCandidate | undefined {
    return this.recommendedTalents.find((item) => item.name === name);
  }

  private asTalentCandidate(talent: TalentCard): TalentCandidate | null {
    return this.recommendedTalents.find((item) => item.id === (talent as TalentCandidate).id || item.name === talent.name) || null;
  }

  private updateTalent(id: number, patch: Partial<TalentCandidate>): void {
    this.recommendedTalents = this.recommendedTalents.map((talent) => (talent.id === id ? { ...talent, ...patch, score: patch.matchScore ?? talent.matchScore } : talent));
    if (this.profileTalent?.id === id) {
      this.profileTalent = { ...this.profileTalent, ...patch, score: patch.matchScore ?? this.profileTalent.matchScore };
    }
    if (this.inviteTalentTarget?.id === id) {
      this.inviteTalentTarget = { ...this.inviteTalentTarget, ...patch, score: patch.matchScore ?? this.inviteTalentTarget.matchScore };
    }
  }

  showMoreHotSchools(): void {
    this.showDetail('热门高校排行', '已展开更多高校：东北大学、大连理工大学、哈尔滨工业大学、吉林大学、沈阳工业大学，可继续按城市和专业筛选。');
    this.focusSection('.right-stack');
  }

  showHelpCenter(): void {
    this.showDetail('宣讲运营助手', '已打开宣讲运营助手，包含创建宣讲、报名管理、到场率提升和活动数据分析操作指南。');
    this.focusSection('.right-stack');
  }

  openHelpTopic(help: string): void {
    this.showDetail(help, `${help} 的详细步骤已展开：系统会生成操作清单、注意事项和可下载执行模板。`);
  }

  openNamedResume(name: string): void {
    const talent = this.recommendedTalents.find((item) => item.name === name);
    this.showDetail(`${name} 的简历`, talent ? `${talent.school} · ${talent.major}；${talent.project}` : '已打开候选人的演示简历。');
  }

  showInviteAdvice(): void {
    this.requestCompanyAi(
      'AI 优化建议',
      '请生成候选人邀约话术优化建议，要求突出团队方向、成长资源、面试流程，并保持专业真诚。',
      'invite-advice',
    );
  }

  refreshInviteText(): void {
    const tones = ['更正式', '更热情', '更简洁'];
    this.inviteToneIndex = (this.inviteToneIndex + 1) % tones.length;
    this.showDetail('邀约话术已更新', `已切换为${tones[this.inviteToneIndex]}版本，可直接用于候选人邀约。`);
  }

  handleInviteRecordAction(record: InviteRecord, action: string): void {
    if (action.includes('面试')) {
      this.showDetail('面试日程', `${record.name} 的面试日程已打开，建议安排技术一面与 HR 沟通。`);
    } else if (action.includes('催')) {
      this.showDetail('邀约提醒', `已为 ${record.name} 生成礼貌提醒消息。`);
    } else {
      this.showDetail(`${record.name}：${action}`, `${record.position} · ${record.status}；回复：${record.reply}`);
    }
  }

  showAllReferrals(): void {
    this.showDetail('校友推荐列表', `已展示 ${this.referrals.length} 位优质校友，可继续预约沟通或发起内推协作。`);
    this.focusSection('.alumni-grid');
  }

  bookReferralChat(name: string): void {
    this.showDetail('校友沟通预约', `已预约 ${name} 的校友沟通，并生成 30 分钟线上交流待办。`);
  }

  showReferralGuide(): void {
    this.showDetail('完整沟通指南', '先说明岗位背景，再结合候选人亮点请求校友建议，最后确认可内推材料与后续时间。');
  }

  bookAlumniEvent(title: string): void {
    this.showDetail('校友活动报名', `${title} 已报名，活动提醒将同步到企业通知中心。`);
  }

  handleRoadAction(title: string): void {
    this.roadActionLoading = title;
    window.setTimeout(() => {
      if (this.roadActionLoading === title) {
        this.roadActionLoading = '';
        this.cdr.detectChanges();
      }
    }, 260);
    if (title === '创建宣讲活动') {
      this.openCreateSeminar();
    } else if (title === '预约场地') {
      this.openVenueBooking(this.firstActionableRoadshow());
    } else if (title === '报名管理') {
      this.openRegistrationManage(this.firstActionableRoadshow());
    } else {
      this.openAnalytics(this.firstActionableRoadshow());
    }
  }

  setRoadTab(tab: RoadTab): void {
    this.activeRoadTab = tab;
    this.roadPage = 1;
    this.notify(`已切换到「${tab}」。`);
    this.focusSection('.road-table');
  }

  roadTabCount(tab: RoadTab): number {
    if (tab === '全部活动') {
      return this.seminarList.length;
    }
    return this.seminarList.filter((item) => item.status === tab).length;
  }

  filterRoadshows(): void {
    if (this.roadFiltersDraft.startDate && this.roadFiltersDraft.endDate && this.roadFiltersDraft.endDate < this.roadFiltersDraft.startDate) {
      this.notify('结束日期不能早于开始日期');
      return;
    }
    this.roadFilters = { ...this.roadFiltersDraft };
    this.roadPage = 1;
    this.notify(`已筛选出 ${this.filteredRoadshows().length} 场宣讲活动。`);
    this.focusSection('.road-table');
  }

  resetRoadFilters(): void {
    this.roadFiltersDraft = this.emptyRoadFilters();
    this.roadFilters = this.emptyRoadFilters();
    this.selectedSchoolFilter = '';
    this.activeRoadTab = '全部活动';
    this.notify('筛选条件已重置。');
    this.focusSection('.road-table');
  }

  filteredRoadshows(): RoadshowItem[] {
    const keyword = this.roadFilters.keyword.trim().toLowerCase();
    return this.seminarList.filter((item) => {
      const matchTab = this.activeRoadTab === '全部活动' || item.status === this.activeRoadTab;
      const matchType = this.roadFilters.type === '全部类型' || item.type === this.roadFilters.type;
      const matchStatus = this.roadFilters.status === '全部状态' || item.status === this.roadFilters.status;
      const matchStart = !this.roadFilters.startDate || item.date >= this.roadFilters.startDate;
      const matchEnd = !this.roadFilters.endDate || item.date <= this.roadFilters.endDate;
      const matchSchool = !this.selectedSchoolFilter || item.school === this.selectedSchoolFilter;
      const haystack = `${item.title} ${item.school} ${item.place} ${item.type}`.toLowerCase();
      return matchTab && matchType && matchStatus && matchStart && matchEnd && matchSchool && (!keyword || haystack.includes(keyword));
    });
  }

  roadAppliedTags(): string[] {
    const tags: string[] = [];
    if (this.roadFilters.type !== '全部类型') {
      tags.push(this.roadFilters.type);
    }
    if (this.roadFilters.status !== '全部状态') {
      tags.push(this.roadFilters.status);
    }
    if (this.roadFilters.keyword.trim()) {
      tags.push(this.roadFilters.keyword.trim());
    }
    if (this.roadFilters.startDate || this.roadFilters.endDate) {
      tags.push(`${this.roadFilters.startDate || '开始'} 至 ${this.roadFilters.endDate || '结束'}`);
    }
    return tags;
  }

  removeRoadFilterTag(tag: string): void {
    if (tag === this.roadFilters.type) {
      this.roadFilters.type = '全部类型';
      this.roadFiltersDraft.type = '全部类型';
    } else if (tag === this.roadFilters.status) {
      this.roadFilters.status = '全部状态';
      this.roadFiltersDraft.status = '全部状态';
    } else if (tag === this.roadFilters.keyword.trim()) {
      this.roadFilters.keyword = '';
      this.roadFiltersDraft.keyword = '';
    } else {
      this.roadFilters.startDate = '';
      this.roadFilters.endDate = '';
      this.roadFiltersDraft.startDate = '';
      this.roadFiltersDraft.endDate = '';
    }
    this.notify('筛选标签已移除。');
  }

  filterBySchool(schoolName: string): void {
    this.selectedSchoolFilter = schoolName;
    this.roadPage = 1;
    this.notify(`正在查看：${schoolName}相关宣讲活动。`);
    this.focusSection('.road-table');
  }

  clearSchoolFilter(): void {
    this.selectedSchoolFilter = '';
    this.notify('高校筛选已清除。');
  }

  registrationRate(item: RoadshowItem): number {
    return this.clamp(Math.round((item.registered / Math.max(item.capacity, 1)) * 100), 0, 100);
  }

  registrationProgressClass(item: RoadshowItem): string {
    if (item.status === '已结束' || item.status === '已取消') {
      return 'progress-rail muted';
    }
    const rate = this.registrationRate(item);
    if (rate >= 80) {
      return 'progress-rail strong';
    }
    if (rate >= 50) {
      return 'progress-rail primary';
    }
    return 'progress-rail low';
  }

  roadStatusClass(status: RoadshowStatus): string {
    if (status === '报名进行中') {
      return 'road-status status-open';
    }
    if (status === '即将开始') {
      return 'road-status status-soon';
    }
    if (status === '已结束') {
      return 'road-status status-ended';
    }
    if (status === '已取消') {
      return 'road-status status-cancelled';
    }
    return 'road-status status-pending';
  }

  primaryRoadAction(item: RoadshowItem): string {
    if (item.status === '报名进行中') {
      return '管理报名';
    }
    if (item.status === '即将开始') {
      return '查看签到';
    }
    if (item.status === '已结束') {
      return '查看分析';
    }
    if (item.status === '场地待确认') {
      return '查看场地';
    }
    return '查看详情';
  }

  handleRoadPrimary(item: RoadshowItem): void {
    if (item.status === '报名进行中') {
      this.openRegistrationManage(item);
    } else if (item.status === '即将开始') {
      this.openCheckin(item);
    } else if (item.status === '已结束') {
      this.openAnalytics(item);
    } else if (item.status === '场地待确认') {
      this.openVenueBooking(item);
    } else {
      this.openRoadshow(item);
    }
  }

  openRoadshow(item: RoadshowItem): void {
    this.selectedRoadshow = item;
    this.activeRoadDrawer = 'detail';
    this.roadMoreMenuId = null;
  }

  openRoadshowMore(item: RoadshowItem): void {
    this.roadMoreMenuId = this.roadMoreMenuId === item.id ? null : item.id;
    this.selectedRoadshow = item;
    this.notify(`${item.title} 的更多操作已${this.roadMoreMenuId ? '展开' : '收起'}。`);
  }

  openCreateSeminar(): void {
    this.editingRoadshowId = null;
    this.createSeminarDraft = this.restoreRoadshowDraft() || this.emptyRoadshowDraft();
    this.activeRoadDrawer = 'create';
  }

  editRoadshow(item: RoadshowItem): void {
    this.selectedRoadshow = item;
    this.editingRoadshowId = item.id;
    this.roadMoreMenuId = null;
    this.createSeminarDraft = {
      title: item.title,
      school: item.school,
      type: item.type,
      audience: [...item.audience],
      majors: item.majors,
      date: `${item.date}T${item.timeRange.split('-')[0] || '14:00'}`,
      duration: item.duration,
      place: item.place,
      speaker: item.speaker,
      capacity: item.capacity,
      deadline: item.deadline.replace(' ', 'T'),
      description: item.description,
      resumeRequired: true,
      qrEnabled: true,
      syncJobs: item.relatedJobs.length > 0,
    };
    this.activeRoadDrawer = 'create';
  }

  createSeminar(): void {
    const draft = this.createSeminarDraft;
    const missing = [
      !draft.title.trim() ? '活动名称' : '',
      !draft.school.trim() ? '目标高校' : '',
      !draft.type.trim() ? '宣讲类型' : '',
      !draft.date.trim() ? '活动时间' : '',
    ].filter(Boolean);
    if (missing.length) {
      this.notify(`请完善必填项：${missing.join('、')}`);
      return;
    }
    this.roadActionLoading = 'create';
    window.setTimeout(() => {
      const date = draft.date.slice(0, 10);
      const time = draft.date.includes('T') ? draft.date.slice(11, 16) : '14:00';
      const item: RoadshowItem = {
        id: this.editingRoadshowId || Date.now(),
        title: draft.title.trim(),
        school: draft.school.trim(),
        type: draft.type,
        audience: draft.audience.length ? [...draft.audience] : ['2026 届'],
        majors: draft.majors.trim() || '不限专业',
        date,
        weekday: this.weekdayLabel(date),
        timeRange: this.timeRangeFromStart(time, draft.duration),
        duration: draft.duration,
        place: draft.place.trim() || '地点待确认',
        speaker: draft.speaker.trim() || this.recruiterName(),
        capacity: draft.capacity || 200,
        registered: this.selectedRoadshow?.registered && this.editingRoadshowId ? this.selectedRoadshow.registered : 0,
        attended: this.selectedRoadshow?.attended && this.editingRoadshowId ? this.selectedRoadshow.attended : 0,
        applications: this.selectedRoadshow?.applications && this.editingRoadshowId ? this.selectedRoadshow.applications : 0,
        resumePassed: this.selectedRoadshow?.resumePassed && this.editingRoadshowId ? this.selectedRoadshow.resumePassed : 0,
        offers: this.selectedRoadshow?.offers && this.editingRoadshowId ? this.selectedRoadshow.offers : 0,
        deadline: draft.deadline ? draft.deadline.replace('T', ' ') : `${date} 18:00`,
        status: '报名进行中',
        description: draft.description.trim() || '宣讲活动简介待补充。',
        relatedJobs: draft.syncJobs ? ['推荐算法工程师', '后端开发工程师'] : [],
        noticeLog: [this.editingRoadshowId ? '活动信息已更新' : '活动已创建并发布'],
      };
      if (this.editingRoadshowId) {
        this.seminarList = this.seminarList.map((current) => (current.id === this.editingRoadshowId ? { ...current, ...item } : current));
        this.notify('宣讲活动已更新。');
      } else {
        this.seminarList = [item, ...this.seminarList];
        this.notify('宣讲活动创建成功。');
      }
      window.localStorage.removeItem('neuoffer.company.roadshowDraft.v1');
      this.selectedRoadshow = item;
      this.createSeminarDraft = this.emptyRoadshowDraft();
      this.editingRoadshowId = null;
      this.roadActionLoading = '';
      this.activeRoadDrawer = '';
      this.cdr.detectChanges();
    }, 520);
  }

  saveSeminarDraft(): void {
    window.localStorage.setItem('neuoffer.company.roadshowDraft.v1', JSON.stringify(this.createSeminarDraft));
    this.notify('宣讲活动草稿已保存。');
  }

  openVenueBooking(item?: RoadshowItem): void {
    this.selectedRoadshow = item || this.selectedRoadshow || this.firstActionableRoadshow();
    this.venueBookingDraft = {
      ...this.emptyVenueBookingDraft(),
      school: this.selectedRoadshow?.school || '',
      expected: this.selectedRoadshow?.capacity || null,
    };
    this.selectedVenueId = null;
    this.activeRoadDrawer = 'venue';
    this.roadMoreMenuId = null;
  }

  selectVenue(venue: VenueOption): void {
    if (venue.status === '已占用') {
      this.notify('该场地已占用，请选择其他场地。');
      return;
    }
    this.selectedVenueId = venue.id;
    this.notify(`已选择${venue.name}。`);
  }

  toggleVenueDevice(device: string): void {
    const devices = this.venueBookingDraft.devices.includes(device)
      ? this.venueBookingDraft.devices.filter((item) => item !== device)
      : [...this.venueBookingDraft.devices, device];
    this.venueBookingDraft = { ...this.venueBookingDraft, devices };
  }

  confirmVenueBooking(): void {
    if (!this.venueBookingDraft.school.trim() || !this.venueBookingDraft.date || !this.selectedVenueId) {
      this.notify('请先选择高校、日期和可用场地。');
      return;
    }
    this.roadActionLoading = 'venue';
    window.setTimeout(() => {
      if (this.selectedRoadshow) {
        this.seminarList = this.seminarList.map((item) =>
          item.id === this.selectedRoadshow?.id ? { ...item, status: '场地待确认', venueStatus: '待学校确认' } : item,
        );
      }
      this.roadActionLoading = '';
      this.activeRoadDrawer = '';
      this.notify('场地预约已提交，等待学校确认。');
      this.cdr.detectChanges();
    }, 520);
  }

  openRegistrationManage(item?: RoadshowItem): void {
    this.selectedRoadshow = item || this.selectedRoadshow || this.firstActionableRoadshow();
    this.activeRoadDrawer = 'registration';
    this.roadMoreMenuId = null;
  }

  filteredRegistrationStudents(): RegistrationStudent[] {
    return this.registrationStudents.filter((student) => {
      const matchSchool = this.registrationFilters.school === '全部学校' || student.school === this.registrationFilters.school;
      const matchMajor = this.registrationFilters.major === '全部专业' || student.major === this.registrationFilters.major;
      const matchGrade = this.registrationFilters.grade === '全部年级' || student.grade === this.registrationFilters.grade;
      const matchStatus = this.registrationFilters.status === '全部状态' || student.status === this.registrationFilters.status;
      return matchSchool && matchMajor && matchGrade && matchStatus;
    });
  }

  toggleRegistrationStudent(id: number, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.registrationStudents = this.registrationStudents.map((student) => (student.id === id ? { ...student, selected: checked } : student));
    this.notify(`已选择 ${this.registrationSelectedCount()} 位学生。`);
  }

  registrationSelectedCount(): number {
    return this.registrationStudents.filter((student) => student.selected).length;
  }

  viewedResumeCount(): number {
    return this.registrationStudents.filter((student) => student.status !== '待查看').length;
  }

  passedStudentCount(): number {
    return this.registrationStudents.filter((student) => student.status === '已通过' || student.status === '已通知').length;
  }

  notifiedStudentCount(): number {
    return this.registrationStudents.filter((student) => student.status === '已通知').length;
  }

  viewStudentResume(student: RegistrationStudent): void {
    this.registrationStudents = this.registrationStudents.map((item) => (item.id === student.id && item.status === '待查看' ? { ...item, status: '待筛选' } : item));
    this.notify(`${student.name} 的简历已打开。`);
  }

  passRegistrationStudent(student: RegistrationStudent): void {
    this.registrationStudents = this.registrationStudents.map((item) => (item.id === student.id ? { ...item, status: '已通过' } : item));
    this.notify(`${student.name} 已通过筛选。`);
  }

  notifyRegistrationStudent(student: RegistrationStudent): void {
    this.registrationStudents = this.registrationStudents.map((item) => (item.id === student.id ? { ...item, status: '已通知' } : item));
    this.notify(`已向 ${student.name} 发送面试通知。`);
  }

  exportRegistrationList(): void {
    this.downloadCsv(
      '企业端-宣讲报名名单.csv',
      this.filteredRegistrationStudents().map((student) => ({
        姓名: student.name,
        学校: student.school,
        专业: student.major,
        年级: student.grade,
        简历完整度: `${student.resume}%`,
        意向岗位: student.target,
        状态: student.status,
      })),
    );
    this.notify('报名名单已导出。');
  }

  confirmSendReminder(): void {
    const count = this.registrationSelectedCount();
    this.sendReminderConfirm = false;
    this.notify(count ? `已向 ${count} 位学生发送宣讲提醒。` : '请先勾选需要提醒的学生。');
  }

  openAnalytics(item?: RoadshowItem): void {
    this.selectedRoadshow = item || this.selectedRoadshow || this.firstActionableRoadshow();
    this.activeRoadDrawer = 'analytics';
    this.roadMoreMenuId = null;
  }

  openCheckin(item: RoadshowItem): void {
    this.selectedRoadshow = item;
    this.activeRoadDrawer = 'checkin';
  }

  attendanceRate(item: RoadshowItem): number {
    return this.clamp(Math.round((item.attended / Math.max(item.registered, 1)) * 100), 0, 100);
  }

  deliveryRate(item: RoadshowItem): number {
    return this.clamp(Math.round((item.applications / Math.max(item.attended || item.registered, 1)) * 100), 0, 100);
  }

  totalRoadRegistered(): number {
    return this.seminarList.reduce((sum, item) => sum + item.registered, 0);
  }

  totalRoadAttended(): number {
    return this.seminarList.reduce((sum, item) => sum + item.attended, 0);
  }

  totalRoadApplications(): number {
    return this.seminarList.reduce((sum, item) => sum + item.applications, 0);
  }

  totalAttendanceRate(): number {
    return this.clamp(Math.round((this.totalRoadAttended() / Math.max(this.totalRoadRegistered(), 1)) * 100), 0, 100);
  }

  totalDeliveryRate(): number {
    return this.clamp(Math.round((this.totalRoadApplications() / Math.max(this.totalRoadAttended(), 1)) * 100), 0, 100);
  }

  conversionFunnel(): Array<{ label: string; value: number }> {
    const registered = this.selectedRoadshow?.registered || this.totalRoadRegistered();
    const attended = this.selectedRoadshow?.attended || this.totalRoadAttended();
    const applications = this.selectedRoadshow?.applications || this.totalRoadApplications();
    const passed = this.selectedRoadshow?.resumePassed || 156;
    return [
      { label: '报名到场', value: this.clamp(Math.round((attended / Math.max(registered, 1)) * 100), 0, 100) },
      { label: '到场投递', value: this.clamp(Math.round((applications / Math.max(attended, 1)) * 100), 0, 100) },
      { label: '简历通过', value: this.clamp(Math.round((passed / Math.max(applications, 1)) * 100), 0, 100) },
    ];
  }

  copyRoadshow(item: RoadshowItem): void {
    const copy = {
      ...item,
      id: Date.now(),
      title: `${item.title}（复制）`,
      status: '报名进行中' as RoadshowStatus,
      registered: 0,
      attended: 0,
      applications: 0,
      resumePassed: 0,
      offers: 0,
      noticeLog: ['由历史活动复制创建'],
    };
    this.seminarList = [copy, ...this.seminarList];
    this.roadMoreMenuId = null;
    this.notify('宣讲活动已复制，可继续编辑后发布。');
  }

  sendRoadNotice(item: RoadshowItem): void {
    this.seminarList = this.seminarList.map((current) =>
      current.id === item.id ? { ...current, noticeLog: [`${this.currentTimeText()} 已发送活动通知`, ...current.noticeLog] } : current,
    );
    this.roadMoreMenuId = null;
    this.notify(`${item.title} 的活动通知已发送。`);
  }

  requestCancelRoadshow(item: RoadshowItem): void {
    this.cancelRoadshowTarget = item;
    this.roadMoreMenuId = null;
  }

  confirmCancelRoadshow(): void {
    if (!this.cancelRoadshowTarget) {
      return;
    }
    const id = this.cancelRoadshowTarget.id;
    this.seminarList = this.seminarList.map((item) =>
      item.id === id ? { ...item, status: '已取消', noticeLog: [`${this.currentTimeText()} 已取消活动并通知学生`, ...item.noticeLog] } : item,
    );
    this.cancelRoadshowTarget = null;
    this.activeRoadDrawer = '';
    this.notify('宣讲活动已取消，已报名学生会收到通知。');
  }

  exportRoadshow(item: RoadshowItem): void {
    this.downloadCsv('企业端-宣讲活动详情.csv', [
      {
        活动名称: item.title,
        学校: item.school,
        类型: item.type,
        时间: `${item.date} ${item.timeRange}`,
        地点: item.place,
        报名人数: `${item.registered} / ${item.capacity}`,
        状态: item.status,
      },
    ]);
    this.roadMoreMenuId = null;
    this.notify(`${item.title} 活动详情已下载。`);
  }

  handleRoadTodo(todo: RoadTodo): void {
    const target = todo.targetId ? this.seminarList.find((item) => item.id === todo.targetId) : this.firstActionableRoadshow();
    if (target) {
      this.selectedRoadshow = target;
      this.focusRoadshowItem(target.id);
    }
    if (todo.drawer === 'venue') {
      this.openVenueBooking(target);
    } else if (todo.drawer === 'registration') {
      this.openRegistrationManage(target);
    } else if (todo.drawer === 'analytics') {
      this.openAnalytics(target);
    } else if (todo.drawer === 'checkin' && target) {
      this.openCheckin(target);
    }
    this.notify(todo.title);
  }

  setRoadPage(page: number): void {
    this.roadPage = Math.min(Math.max(page, 1), 3);
    this.notify(`已切换到宣讲活动第 ${this.roadPage} 页。`);
    this.focusSection('.road-table');
  }

  closeRoadDrawer(): void {
    this.activeRoadDrawer = '';
    this.editingRoadshowId = null;
  }

  toggleCreateAudience(audience: string): void {
    const audienceList = this.createSeminarDraft.audience.includes(audience)
      ? this.createSeminarDraft.audience.filter((item) => item !== audience)
      : [...this.createSeminarDraft.audience, audience];
    this.createSeminarDraft = { ...this.createSeminarDraft, audience: audienceList };
  }

  private firstActionableRoadshow(): RoadshowItem {
    return this.seminarList.find((item) => item.status !== '已取消') || this.seminarList[0];
  }

  private focusRoadshowItem(id: number): void {
    window.setTimeout(() => {
      document.querySelector<HTMLElement>(`[data-road-id="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 0);
  }

  private restoreRoadshowDraft(): RoadshowDraft | null {
    try {
      const raw = window.localStorage.getItem('neuoffer.company.roadshowDraft.v1');
      return raw ? { ...this.emptyRoadshowDraft(), ...(JSON.parse(raw) as Partial<RoadshowDraft>) } : null;
    } catch {
      return null;
    }
  }

  private emptyRoadFilters(): RoadshowFilters {
    return { type: '全部类型', status: '全部状态', startDate: '', endDate: '', keyword: '' };
  }

  private emptyRoadshowDraft(): RoadshowDraft {
    return {
      title: '',
      school: '',
      type: '线下宣讲',
      audience: ['本科生', '研究生'],
      majors: '',
      date: '',
      duration: '2 小时',
      place: '',
      speaker: '',
      capacity: 300,
      deadline: '',
      description: '',
      resumeRequired: true,
      qrEnabled: true,
      syncJobs: true,
    };
  }

  private emptyVenueBookingDraft(): VenueBookingDraft {
    return { school: '', date: '', timeRange: '14:00-16:00', type: '报告厅', expected: 200, devices: ['投影', '麦克风'], remark: '' };
  }

  private emptyAnalyticsFilters(): AnalyticsFilters {
    return { batch: '2026春招', category: '全部', city: '全部', school: '全部', source: '全部', status: '招聘中' };
  }

  setAnalyticsRange(range: AnalyticsRange): void {
    this.analyticsRange = range;
    this.notify(`招聘数据已切换到「${range}」。`);
    this.focusSection('.analytics-grid');
  }

  toggleAnalyticsCompare(): void {
    this.analyticsCompare = !this.analyticsCompare;
    this.notify(this.analyticsCompare ? '已开启与上周期对比。' : '已关闭上周期对比。');
  }

  updateAnalyticsFilter(key: AnalyticsFilterKey, value: string): void {
    this.analyticsFilters = { ...this.analyticsFilters, [key]: value };
    if (key === 'city') {
      this.selectedAnalyticsCity = value;
    }
    if (key === 'school') {
      this.selectedAnalyticsSchool = value;
    }
    if (key === 'source') {
      this.selectedAnalyticsSource = value;
    }
    if (key === 'category') {
      this.selectedAnalyticsFunction = value;
    }
    this.notify(`招聘数据已按「${this.analyticsFilterLabel(key)}：${value}」刷新。`);
  }

  analyticsFilterTags(): Array<{ key: AnalyticsFilterKey; label: string; value: string }> {
    return this.analyticsFilterConfigs
      .map((config) => ({ key: config.key, label: config.label, value: this.analyticsFilters[config.key] }))
      .filter((item) => item.value !== '全部');
  }

  resetAnalyticsFilters(): void {
    this.analyticsFilters = this.emptyAnalyticsFilters();
    this.selectedAnalyticsCity = '全部';
    this.selectedAnalyticsSchool = '全部';
    this.selectedAnalyticsSource = '全部';
    this.selectedAnalyticsFunction = '全部';
    this.jobConversionRisk = '全部';
    this.jobConversionSearch = '';
    this.notify('招聘数据筛选条件已重置。');
    this.focusSection('.analytics-filter-bar');
  }

  removeAnalyticsFilterTag(key: AnalyticsFilterKey): void {
    const defaults = this.emptyAnalyticsFilters();
    this.updateAnalyticsFilter(key, defaults[key]);
  }

  selectAnalyticsKpi(kpi: AnalyticsKpi): void {
    this.selectedAnalyticsKpi = kpi.key;
    const focusMap: Record<string, string> = {
      published: '.job-conversion-card',
      applications: '.analytics-school-card',
      screening: '.quality-card',
      interview: '.funnel-card',
      offer: '.analytics-suggestion-card',
      onboard: '.job-conversion-card',
    };
    const suggestionMap: Record<string, string> = {
      screening: 'jd',
      interview: 'high-match',
      offer: 'feedback',
      onboard: 'jd',
    };
    this.highlightedAnalyticsSuggestionId = suggestionMap[kpi.key] || this.highlightedAnalyticsSuggestionId;
    if (kpi.key === 'onboard') {
      this.jobConversionRisk = '预警';
    }
    this.notify(`${kpi.label}分析视角已激活。${kpi.insight}`);
    this.focusSection(focusMap[kpi.key] || '.analytics-grid');
  }

  activeAnalyticsKpi(): AnalyticsKpi {
    return this.analyticsKpis.find((item) => item.key === this.selectedAnalyticsKpi) || this.analyticsKpis[1];
  }

  sparklinePoints(values: number[]): string {
    const max = Math.max(...values);
    const min = Math.min(...values);
    const spread = max - min || 1;
    return values
      .map((value, index) => {
        const x = (index / Math.max(values.length - 1, 1)) * 96;
        const y = 34 - ((value - min) / spread) * 28;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }

  selectFunnelStage(stage: AnalyticsFunnelStage): void {
    this.openAnalyticsDrawer({
      eyebrow: '招聘漏斗下钻',
      title: `${stage.stage}阶段候选人`,
      summary: `${stage.stage}当前人数 ${stage.count}，相对上一阶段转化率 ${stage.rate}，累计转化 ${stage.cumulative}。`,
      stats: [
        { label: '阶段人数', value: stage.count },
        { label: '阶段转化', value: stage.rate },
        { label: '流失人数', value: stage.lost },
      ],
      actions: ['查看候选人明细', '生成阶段跟进名单', '同步负责人待办'],
    });
  }

  selectAnalyticsCity(city: AnalyticsCity): void {
    this.updateAnalyticsFilter('city', city.name);
    this.openAnalyticsDrawer({
      eyebrow: '城市数据下钻',
      title: `${city.name}招聘表现`,
      summary: `${city.name}贡献 ${city.value}% 的岗位热度，当前岗位 ${city.jobs} 个，投递量 ${city.applications}。`,
      stats: [
        { label: '岗位数', value: `${city.jobs}` },
        { label: '投递量', value: city.applications },
        { label: '平均转化率', value: city.conversion },
      ],
      actions: ['筛选该城市岗位', '查看城市候选人', '生成城市周报'],
    });
  }

  selectAnalyticsSchool(school: AnalyticsSchool): void {
    this.updateAnalyticsFilter('school', school.name);
    this.openAnalyticsDrawer({
      eyebrow: '高校画像下钻',
      title: `${school.name}候选人画像`,
      summary: `${school.name}当前投递 ${school.count} 份，简历通过率 ${school.passRate}，面试率 ${school.interviewRate}。`,
      stats: [
        { label: '投递量', value: `${school.count}` },
        { label: '通过率', value: school.passRate },
        { label: '面试率', value: school.interviewRate },
      ],
      actions: ['查看该校候选人', '创建专属宣讲', '同步高校合作记录'],
    });
  }

  selectAnalyticsSource(source: AnalyticsSource): void {
    this.updateAnalyticsFilter('source', source.name);
    this.openAnalyticsDrawer({
      eyebrow: '渠道效率下钻',
      title: `${source.name}渠道表现`,
      summary: `${source.name}贡献 ${source.percent}% 的投递，面试率 ${source.interviewRate}，Offer 率 ${source.offerRate}。`,
      stats: [
        { label: '投递量', value: source.count },
        { label: '面试率', value: source.interviewRate },
        { label: 'Offer 率', value: source.offerRate },
      ],
      actions: ['筛选该渠道', '导出渠道候选人', '生成渠道复盘'],
    });
  }

  selectAnalyticsFunction(item: AnalyticsFunctionDemand): void {
    this.updateAnalyticsFilter('category', item.name);
    this.openAnalyticsDrawer({
      eyebrow: '职能需求下钻',
      title: `${item.name}岗位转化情况`,
      summary: `${item.name}方向当前需求 ${item.count} 人，面试转化率 ${item.conversion}。`,
      stats: [
        { label: '需求人数', value: `${item.count}` },
        { label: '转化率', value: item.conversion },
        { label: '需求热度', value: `${item.percent}%` },
      ],
      actions: ['筛选该职能岗位', '查看低转化岗位', '生成 JD 优化建议'],
    });
  }

  selectAnalyticsSkill(tag: AnalyticsSkillTag): void {
    this.openAnalyticsDrawer({
      eyebrow: '技能标签画像',
      title: `${tag.name}候选人明细`,
      summary: `${tag.name}技能热度 ${tag.heat}，系统已筛选出具备该技能的高匹配候选人。`,
      stats: [
        { label: '技能热度', value: `${tag.heat}` },
        { label: '候选人数', value: `${Math.round(tag.heat * 8.6)}` },
        { label: '平均匹配度', value: `${Math.min(96, tag.heat + 6)}%` },
      ],
      actions: ['查看候选人', '加入人才池', '发起批量邀约'],
    });
  }

  openAnalyticsSuggestionDrawer(suggestion: AnalyticsSuggestion): void {
    this.highlightedAnalyticsSuggestionId = suggestion.id;
    this.openAnalyticsDrawer({
      eyebrow: `AI 建议 · ${suggestion.priority}优先级`,
      title: suggestion.title,
      summary: suggestion.issue,
      stats: [
        { label: '影响指标', value: suggestion.metric },
        { label: '涉及岗位', value: suggestion.jobs },
        { label: '涉及候选人', value: suggestion.candidates },
        { label: '预计收益', value: suggestion.expected },
      ],
      actions: suggestion.steps,
    });
  }

  closeAnalyticsDrawer(): void {
    this.analyticsDrawer = null;
  }

  openAnalyticsExport(): void {
    this.analyticsExportOpen = true;
  }

  closeAnalyticsExport(): void {
    this.analyticsExportOpen = false;
  }

  exportAnalyticsReport(type: 'PDF' | 'Excel' | '当前筛选数据' | 'AI 建议报告'): void {
    if (type === 'AI 建议报告') {
      this.downloadCsv(
        '企业端-AI招聘建议.csv',
        this.analyticsSuggestions.map((item) => ({
          建议: item.title,
          原因: item.reason,
          影响指标: item.metric,
          优先级: item.priority,
          预计收益: item.expected,
        })),
      );
    } else if (type === 'Excel' || type === '当前筛选数据') {
      this.downloadCsv(
        '企业端-招聘数据岗位转化.csv',
        this.filteredJobConversionRows().map((row) => ({
          岗位名称: row.name,
          城市: row.city,
          投递量: row.applications,
          简历通过率: row.resumeRate,
          面试转化率: row.interviewRate,
          Offer接受率: row.offerRate,
          到岗率: row.onboardRate,
          风险状态: row.risk,
        })),
      );
    } else {
      this.notify('PDF 报告已生成，包含 KPI、漏斗、渠道、AI 建议和岗位转化排行。');
    }
    this.analyticsExportOpen = false;
  }

  refreshAnalyticsDashboard(): void {
    const now = new Date();
    this.analyticsLastUpdated = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    this.notify(`招聘数据已刷新，更新时间 ${this.analyticsLastUpdated}。`);
  }

  setJobRiskFilter(value: string): void {
    this.jobConversionRisk = (value as AnalyticsRisk | '全部') || '全部';
  }

  filteredJobConversionRows(): JobConversionRow[] {
    const keyword = this.jobConversionSearch.trim().toLowerCase();
    return this.jobConversionRows.filter((row) => {
      const riskMatched = this.jobConversionRisk === '全部' || row.risk === this.jobConversionRisk;
      const keywordMatched = !keyword || `${row.name} ${row.city} ${row.risk}`.toLowerCase().includes(keyword);
      const cityMatched = this.analyticsFilters.city === '全部' || row.city === this.analyticsFilters.city;
      const categoryMatched = this.analyticsFilters.category === '全部' || row.name.includes(this.analyticsFilters.category);
      return riskMatched && keywordMatched && cityMatched && categoryMatched;
    });
  }

  openJobConversionDetail(row: JobConversionRow): void {
    this.openAnalyticsDrawer({
      eyebrow: '岗位转化详情',
      title: row.name,
      summary: `${row.city}岗位当前风险状态为「${row.risk}」，投递 ${row.applications} 份，面试转化率 ${row.interviewRate}。`,
      stats: [
        { label: '简历通过率', value: row.resumeRate },
        { label: '面试转化率', value: row.interviewRate },
        { label: 'Offer 接受率', value: row.offerRate },
        { label: '到岗率', value: row.onboardRate },
      ],
      actions: ['打开岗位详情', '查看候选人漏斗', '生成转化优化建议'],
    });
  }

  analyticsDeltaClass(kpi: AnalyticsKpi): string {
    return kpi.deltaType === 'down' ? 'is-down' : 'is-up';
  }

  analyticsPriorityClass(priority: AnalyticsPriority): string {
    return `priority-${priority === '高' ? 'high' : priority === '中' ? 'medium' : 'low'}`;
  }

  analyticsRiskClass(risk: AnalyticsRisk): string {
    return `risk-${risk === '优秀' ? 'great' : risk === '正常' ? 'normal' : risk === '关注' ? 'watch' : 'warning'}`;
  }

  private analyticsFilterLabel(key: AnalyticsFilterKey): string {
    return this.analyticsFilterConfigs.find((item) => item.key === key)?.label || key;
  }

  private openAnalyticsDrawer(drawer: AnalyticsDrawer): void {
    this.analyticsDrawer = drawer;
  }

  private weekdayLabel(date: string): string {
    const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const value = new Date(`${date}T00:00:00`);
    return week[value.getDay()] || '周三';
  }

  private timeRangeFromStart(start: string, duration: string): string {
    const [hourText, minuteText] = start.split(':');
    const startHour = Number(hourText || 14);
    const startMinute = Number(minuteText || 0);
    const durationHours = duration.startsWith('1.5') ? 1.5 : duration.startsWith('3') ? 3 : duration.startsWith('1 ') ? 1 : 2;
    const endDate = new Date(2026, 0, 1, startHour, startMinute + durationHours * 60);
    const end = `${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`;
    return `${start}-${end}`;
  }

  applyAnalyticsTip(tip: string): void {
    const suggestion = this.analyticsSuggestions.find((item) => item.title === tip);
    this.switchViewAndFocus('analytics', '.analytics-suggestion-card');
    if (suggestion) {
      this.openAnalyticsSuggestionDrawer(suggestion);
    }
    this.notify(`${tip} 已定位到 AI 智能建议区。`);
  }

  openCustomerService(): void {
    this.switchViewAndFocus('settings', '.settings-grid');
    this.showDetail('联系就业服务老师', '已打开企业服务协同流程：可咨询校园宣讲、场地预约、学生报名、岗位发布和数据权限。');
  }

  openSettingsPanel(name: string): void {
    this.showDetail(name, `${name} 配置面板已打开，可在当前设置中心查看状态并保存配置。`);
  }

  toggleSetting(name: string): void {
    if (this.enabledSettings.has(name)) {
      this.enabledSettings.delete(name);
    } else {
      this.enabledSettings.add(name);
    }
    this.notify(`${name} 已${this.enabledSettings.has(name) ? '开启' : '关闭'}。`);
  }

  settingEnabled(name: string): boolean {
    return this.enabledSettings.has(name);
  }

  saveSettings(): void {
    this.showDetail('配置已保存', `已保存 ${this.enabledSettings.size} 项通知配置，并同步企业资料与权限策略。`);
  }

  exportAuditLog(): void {
    this.downloadCsv('企业端-安全审计.csv', [
      { 操作: '导出 24 份简历', 时间: '今天 10:20', 操作人: this.recruiterName() },
      { 操作: '新增面试官', 时间: '昨天 16:45', 操作人: '校园负责人' },
      { 操作: '修改可见字段', 时间: '06-08', 操作人: '数据成员' },
    ]);
    this.notify('安全审计记录已下载。');
  }

  showAuditDetail(title: string): void {
    this.showDetail('安全审计详情', `${title} 的审批链路、操作人、时间和影响范围已展开。`);
  }

  private requestCompanyAi(title: string, prompt: string, scene: string): void {
    this.showDetail(title, 'AI 正在根据管理员配置的大模型生成建议...');
    this.ai.chat({ prompt, scene, context: this.companyAiContext() }).subscribe({
      next: (response) => {
        this.showDetail(title, response.data.answer);
      },
      error: (err: { error?: { message?: string } }) => {
        this.showDetail(title, err.error?.message || 'AI 服务暂时不可用，请确认管理员已配置大模型 API Key。');
      },
    });
  }

  private companyAiContext(): string {
    const stats = this.overview?.cards;
    const selectedNames = [...this.selectedApplicationIds]
      .map((id) => this.applications.find((item) => item.id === id)?.applicant?.real_name || `#${id}`)
      .slice(0, 8)
      .join('、');
    return [
      `企业：${this.companyShortName()}；招聘角色：${this.recruiterRole()}`,
      stats ? `概览：岗位 ${stats.total_jobs}，开放 ${stats.active_jobs}，投递 ${stats.total_applications}，待处理 ${stats.pending_applications}，面试 ${stats.interview_applications}` : '',
      `岗位草稿：${this.fieldText('title') || '未填写'}；城市 ${this.fieldText('city') || '未填写'}；薪资 ${this.salaryPreview()}；技能 ${this.fieldTags('skills').join('、') || '未填写'}；描述 ${this.fieldText('intro') || '未填写'}`,
      `当前投递筛选：状态 ${this.selectedStatus}；岗位 ${this.selectedJobId || '全部'}；关键词 ${this.keyword || '无'}；已选择候选人 ${selectedNames || '无'}`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  private showDetail(title: string, text: string): void {
    this.detailPanel = { title, text };
    this.message = title;
    this.focusSection('#interaction-detail');
  }

  private focusSection(selector: string): void {
    window.setTimeout(() => {
      const target = document.querySelector(selector);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }

  private downloadCsv(filename: string, rows: Array<Record<string, unknown>>): void {
    if (!rows.length) {
      this.notify('当前没有可下载的数据。');
      return;
    }
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map((row) => headers.map((header) => this.csvCell(row[header])).join(',')),
    ].join('\n');
    const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  private csvCell(value: unknown): string {
    const text = String(value ?? '');
    return `"${text.replace(/"/g, '""')}"`;
  }

  private refreshOverviewOnly(): void {
    this.companyService.overview().subscribe({
      next: (response) => {
        this.overview = response.data;
      },
    });
  }

  private useDemoData(): void {
    this.overview = this.demoOverview();
    this.applications = this.demoApplications();
    this.loadingOverview = false;
    this.loadingApplications = false;
  }

  private clearFallbackTimer(): void {
    if (this.fallbackTimer) {
      clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
  }

  private clearCompanyUserMenuTimer(): void {
    if (this.companyUserMenuCloseTimer) {
      clearTimeout(this.companyUserMenuCloseTimer);
      this.companyUserMenuCloseTimer = null;
    }
  }

  private setActiveView(view: CompanyView): void {
    this.activeView = view;
    this.activeTop = this.topForView(view);
    this.message = '';
  }

  private viewFromRouteParam(view: string | null): CompanyView {
    if (view && this.sideNav.some((item) => item.view === view)) {
      return view as CompanyView;
    }
    return 'home';
  }

  private companyViewUrl(view: CompanyView): string {
    return view === 'home' ? '/company' : `/company/${view}`;
  }

  private topForView(view: CompanyView): TopView {
    if (view === 'home' || view === 'publish' || view === 'referral') {
      return 'home';
    }
    if (view === 'talent' || view === 'cadres') {
      return 'talent';
    }
    if (view === 'analytics') {
      return 'data';
    }
    if (view === 'settings') {
      return 'collab';
    }
    return '';
  }

  private demoOverview(): CompanyOverview {
    return {
      profile: {
        id: 8,
        username: 'huawei',
        email: 'hr@huawei.com',
        role: 'company',
        company_name: '字节跳动',
        company_description: '面向校园招聘的企业演示账号',
        is_verified: true,
        created_at: '2026-06-09 09:00:00',
      },
      cards: {
        total_jobs: 36,
        active_jobs: 28,
        closed_jobs: 8,
        total_applications: 1284,
        pending_applications: 128,
        interview_applications: 42,
        accepted_applications: 15,
      },
      pipeline: {
        submitted: 328,
        pending: 128,
        viewed: 286,
        interview: 172,
        accepted: 54,
        rejected: 348,
      },
      jobs: this.demoJobs(),
      recent_applications: this.demoApplications(),
    };
  }

  private demoJobs(): Job[] {
    return [
      {
        id: 1001,
        title: '后端开发工程师（校招）',
        company_name: this.companyName(),
        job_type: 'fulltime',
        location: '北京',
        salary_range: '18k-28k',
        description: '负责核心服务研发。',
        requirements: 'Java/Python',
        status: 'active',
        publisher_id: 1,
        application_count: 32,
      },
      {
        id: 1002,
        title: '算法工程师（校招）',
        company_name: this.companyName(),
        job_type: 'fulltime',
        location: '北京',
        salary_range: '22k-35k',
        description: '负责推荐算法。',
        requirements: '机器学习',
        status: 'active',
        publisher_id: 1,
        application_count: 28,
      },
      {
        id: 1003,
        title: '产品经理（校招）',
        company_name: this.companyName(),
        job_type: 'fulltime',
        location: '上海',
        salary_range: '15k-24k',
        description: '负责增长产品。',
        requirements: '产品设计',
        status: 'closed',
        publisher_id: 1,
        application_count: 24,
      },
    ];
  }

  private demoApplications(): Application[] {
    const jobs = this.demoJobs();
    return this.recommendedTalents.map((talent, index) => ({
      id: 900 + index,
      job_id: jobs[index % jobs.length].id,
      user_id: 600 + index,
      status: ['submitted', 'viewed', 'interview', 'pending'][index] || 'submitted',
      cover_letter: `我希望投递 ${jobs[index % jobs.length].title}，并参与企业级项目建设。`,
      created_at: `2026-06-${9 - index} ${14 - index}:30`,
      job: jobs[index % jobs.length],
      applicant: {
        id: 600 + index,
        username: `candidate${index + 1}`,
        email: `candidate${index + 1}@neu.edu.cn`,
        role: 'student',
        real_name: talent.name,
        major: talent.major,
        is_verified: true,
      },
    }));
  }
}




