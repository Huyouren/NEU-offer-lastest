import { ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';

type CadreFollowStatus = '未接触' | '已查看' | '已加入候选池' | '已预约沟通' | '已发送邀约' | '已拒绝' | '已录用';
type CadrePriority = '高' | '中' | '低';
type CadreInsightMode = '' | 'party' | 'gpa' | 'graduate' | 'elite';

interface CadreItem {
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
  politics: string;
  gpa: string;
  duty: string;
  experience: string[];
  recommendations: string[];
  followStatus?: CadreFollowStatus;
  priority?: CadrePriority;
  note?: string;
  actionRecords?: string[];
  available?: boolean;
}

interface CadreScheduleDraft {
  targetName: string;
  targetJob: string;
  method: string;
  date: string;
  time: string;
  topic: string;
  remark: string;
  notifyStudent: boolean;
}

interface CadreInviteDraft {
  studentName: string;
  targetJob: string;
  reason: string;
  copy: string;
}

interface CadreExportDraft {
  range: string;
  format: string;
  fields: string[];
}

@Component({
  selector: 'app-cadre-workbench',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="cadre-view">
      @if (message) {
        <div class="cadre-toast">{{ message }}</div>
      }

      <section class="campus-banner">
        <div>
          <h1>学生干部库</h1>
          <p>东北大学优秀学生干部人才库，发现和招募具备领导力与综合素质的未来之星。</p>
        </div>
        <span>东北大学专属</span>
      </section>

      <div class="table-search">
        <input [(ngModel)]="cadreKeyword" (keyup.enter)="searchCadres()" placeholder="搜索姓名、专业、职务、技能等关键词" />
        <button type="button" (click)="searchCadres()" aria-label="搜索学生干部">⌕</button>
      </div>

      <div class="chip-tabs">
        @for (tab of cadreTabs; track tab) {
          <button type="button" [class.active]="activeCadreTab === tab" (click)="setCadreTab(tab)">{{ tab }}</button>
        }
      </div>

      <section class="content-layout">
        <main class="cadre-table">
          <div class="cadre-summary">
            <div>
              <strong>已筛选出 {{ filteredCadres().length }} 位学生干部</strong>
              @if (cadreActiveFilterText()) {
                <span>{{ cadreActiveFilterText() }}</span>
              }
            </div>
            @if (hasCadreFilters()) {
              <button type="button" (click)="clearCadreFilters()">清空筛选</button>
            }
          </div>

          @if (selectedCadreCount()) {
            <section class="cadre-batch-bar">
              <strong>已选择 {{ selectedCadreCount() }} 位学生干部</strong>
              <div>
                <button type="button" (click)="batchAddCadresToPool()">加入候选池</button>
                <button type="button" (click)="batchInviteCadres()">批量发送邀约</button>
                <button type="button" (click)="batchScheduleCadres()">批量预约沟通</button>
                <button type="button" class="primary" (click)="openCadreExport('已选学生')">导出数据</button>
                <button type="button" (click)="clearCadreSelection()">取消选择</button>
              </div>
            </section>
          }

          @if (filteredCadres().length) {
            <header class="cadre-list-head">
              <span></span>
              <span>学生信息</span>
              <span>核心画像</span>
              <span>领导经历与能力标签</span>
              <span>推荐岗位</span>
              <span>跟进操作</span>
            </header>
            @for (cadre of filteredCadres(); track cadre.name) {
              <article
                class="cadre-row"
                role="button"
                tabindex="0"
                [class.selected]="isCadreSelected(cadre)"
                [class.new-item]="cadreNewHighlightName === cadre.name"
                (click)="openCadreProfile(cadre)"
                (keydown.enter)="openCadreProfile(cadre)"
              >
                <label class="cadre-check" (click)="$event.stopPropagation()">
                  <input type="checkbox" [checked]="isCadreSelected(cadre)" (change)="toggleCadreSelection(cadre, $event)" aria-label="选择学生干部" />
                </label>
                <div class="student-cell">
                  <button type="button" class="avatar avatar-button" (click)="openCadreProfile(cadre); $event.stopPropagation()">{{ initial(cadre.name) }}</button>
                  <div>
                    <button type="button" class="cadre-name" (click)="openCadreProfile(cadre); $event.stopPropagation()">{{ cadre.name }} <em>{{ cadre.gender }}</em></button>
                    <p>{{ cadre.school }} · {{ cadre.major }} · {{ cadre.degree }}</p>
                    <div class="cadre-mini-tags">
                      <span [class]="cadreStatusClass(cadreFollowStatus(cadre))">{{ cadreFollowStatus(cadre) }}</span>
                      <span [class]="cadrePriorityClass(cadrePriority(cadre))">优先级 {{ cadrePriority(cadre) }}</span>
                    </div>
                  </div>
                </div>
                <div class="cadre-meta">
                  <span>{{ cadre.politics }}</span>
                  <strong>{{ cadre.gpa }}</strong>
                  <em>{{ cadre.duty }}</em>
                </div>
                <div class="cadre-experience">
                  <strong>{{ cadre.experience[0] }}</strong>
                  <p>{{ cadre.experience[1] || cadre.project }}</p>
                  <div class="tag-list">
                    @for (tag of cadre.tags; track tag) {
                      <span>{{ tag }}</span>
                    }
                  </div>
                </div>
                <div class="cadre-jobs">
                  @for (item of cadre.recommendations; track item) {
                    <span>{{ item }}</span>
                  }
                </div>
                <div class="cadre-actions">
                  <button type="button" class="primary-mini" (click)="openCadreProfile(cadre); $event.stopPropagation()">查看画像</button>
                  <button type="button" (click)="addCadreToPool(cadre); $event.stopPropagation()">候选池</button>
                  <button type="button" (click)="openCadreSchedule(cadre); $event.stopPropagation()">预约</button>
                </div>
              </article>
            }
          } @else {
            <section class="cadre-empty">
              <strong>暂无符合条件的学生干部</strong>
              <p>可以调整关键词、分类标签或右侧数据洞察筛选条件后重新查看。</p>
              <button type="button" class="primary-btn compact" (click)="clearCadreFilters()">清空筛选</button>
            </section>
          }

          <footer class="cadre-pagination">
            <span>共 1286 条学生干部人才 · 当前显示 {{ filteredCadres().length }} 位</span>
            <div class="pager">
              <button type="button" aria-label="上一页" (click)="setCadrePage(cadrePage - 1)">‹</button>
              @for (page of [1, 2, 3, 4, 5]; track page) {
                <button type="button" [class.active]="cadrePage === page" (click)="setCadrePage(page)">{{ page }}</button>
              }
              <span>...</span>
              <button type="button" [class.active]="cadrePage === 129" (click)="setCadrePage(129)">129</button>
              <button type="button" aria-label="下一页" (click)="setCadrePage(cadrePage + 1)">›</button>
            </div>
            <label>
              <select (change)="handlePageSize($event)">
                <option>10 条/页</option>
                <option>20 条/页</option>
              </select>
            </label>
          </footer>
        </main>

        <aside class="right-stack">
          <section class="panel-card compact">
            <h2>为什么学生干部人才值得关注？</h2>
            @for (item of cadreReasons; track item.title) {
              <button type="button" class="strategy-row cadre-reason" [class.expanded]="cadreExpandedReason === item.title" (click)="toggleCadreReason(item.title)">
                <i>{{ item.icon }}</i>
                <div>
                  <strong>{{ item.title }}</strong>
                  <p>{{ item.text }}</p>
                  @if (cadreExpandedReason === item.title) {
                    <small>{{ cadreReasonDetail(item.title) }}</small>
                  }
                </div>
              </button>
            }
          </section>
          <section class="panel-card compact">
            <div class="panel-head">
              <h2>学生干部人才数据洞察</h2>
              <button type="button" (click)="openCadreExport('当前筛选')">本校数据</button>
            </div>
            <div class="donut small multi" [style.background]="donut(76)">
              <strong>1,286</strong>
              <span>人才总数</span>
            </div>
            <div class="quad-stats cadre-insights">
              <button type="button" [class.active]="cadreInsightMode === 'party'" title="点击筛选党员学生干部" (click)="applyCadreInsight('party')"><strong>42%</strong>中共党员占比</button>
              <button type="button" [class.active]="cadreInsightMode === 'gpa'" title="点击按 GPA 从高到低排序" (click)="applyCadreInsight('gpa')"><strong>3.78</strong>平均 GPA</button>
              <button type="button" [class.active]="cadreInsightMode === 'graduate'" title="点击筛选研究生学生干部" (click)="applyCadreInsight('graduate')"><strong>28%</strong>硕士占比</button>
              <button type="button" [class.active]="cadreInsightMode === 'elite'" title="点击筛选 985/211 高校学生干部" (click)="applyCadreInsight('elite')"><strong>76%</strong>985/211 占比</button>
            </div>
          </section>
          <section class="panel-card export-card">
            <h2>批量导出人才数据</h2>
            <p>支持按筛选条件批量导出学生干部人才信息。</p>
            <button type="button" (click)="openCadreExport('当前筛选')">导出数据 <span>→</span></button>
          </section>
        </aside>
      </section>

      @if (selectedCadre) {
        <div class="drawer-backdrop" (click)="closeCadreProfile()">
          <aside class="cadre-drawer wide" role="dialog" aria-modal="true" aria-labelledby="cadre-profile-title" (click)="$event.stopPropagation()">
            <header>
              <div>
                <small>学生干部画像</small>
                <h2 id="cadre-profile-title">{{ selectedCadre.name }}</h2>
                <p>{{ selectedCadre.school }} · {{ selectedCadre.major }} · {{ selectedCadre.degree }} · {{ selectedCadre.grade }}</p>
              </div>
              <button type="button" (click)="closeCadreProfile()" aria-label="关闭">×</button>
            </header>
            <section class="cadre-profile-body">
              <div class="cadre-profile-hero">
                <div class="avatar large">{{ initial(selectedCadre.name) }}</div>
                <div>
                  <strong>{{ selectedCadre.name }} <em>{{ selectedCadre.gender }} · {{ selectedCadre.age }} 岁</em></strong>
                  <p>{{ selectedCadre.role }}</p>
                  <div class="cadre-mini-tags">
                    <span [class]="cadreStatusClass(cadreFollowStatus(selectedCadre))">{{ cadreFollowStatus(selectedCadre) }}</span>
                    <span [class]="cadrePriorityClass(cadrePriority(selectedCadre))">推荐优先级 {{ cadrePriority(selectedCadre) }}</span>
                  </div>
                </div>
              </div>
              <div class="detail-kpis cadre-kpis">
                <span><strong>{{ selectedCadre.politics }}</strong>政治面貌</span>
                <span><strong>{{ selectedCadre.gpa }}</strong>GPA / 排名</span>
                <span><strong>{{ selectedCadre.duty }}</strong>职务类型</span>
                <span><strong>{{ selectedCadre.score }}%</strong>岗位匹配</span>
              </div>
              <article class="cadre-profile-section">
                <h3>核心领导经历</h3>
                @for (item of selectedCadre.experience; track item) {
                  <p>{{ item }}</p>
                }
              </article>
              <article class="cadre-profile-section">
                <h3>能力标签</h3>
                <div class="tag-list">
                  @for (tag of selectedCadre.tags; track tag) {
                    <span>{{ tag }}</span>
                  }
                </div>
              </article>
              <article class="cadre-profile-section">
                <h3>推荐岗位</h3>
                <div class="cadre-jobs">
                  @for (item of selectedCadre.recommendations; track item) {
                    <span>{{ item }}</span>
                  }
                </div>
              </article>
              <article class="cadre-profile-section">
                <h3>企业备注</h3>
                <textarea [ngModel]="selectedCadre.note || ''" (ngModelChange)="updateCadreNote(selectedCadre, $event)" placeholder="记录面试关注点、团队偏好或后续跟进事项。"></textarea>
              </article>
              <article class="cadre-profile-section">
                <h3>操作记录</h3>
                <div class="cadre-records">
                  @for (record of cadreActionRecords(selectedCadre); track record) {
                    <span>{{ record }}</span>
                  }
                </div>
              </article>
            </section>
            <footer>
              <button type="button" class="ghost-btn" (click)="addCadreToPool(selectedCadre)">加入候选池</button>
              <button type="button" class="ghost-btn" (click)="openCadreSchedule(selectedCadre)">预约沟通</button>
              <button type="button" class="primary-btn" (click)="openCadreInvite(selectedCadre)">发送邀约</button>
              <button type="button" class="ghost-btn" (click)="exportCadreProfile(selectedCadre)">导出资料</button>
              <button type="button" class="ghost-btn" (click)="closeCadreProfile()">关闭</button>
            </footer>
          </aside>
        </div>
      }

      @if (cadreScheduleTarget) {
        <div class="drawer-backdrop" (click)="closeCadreSchedule()">
          <aside class="cadre-drawer" role="dialog" aria-modal="true" aria-labelledby="cadre-schedule-title" (click)="$event.stopPropagation()">
            <header>
              <div>
                <small>{{ cadreScheduleDraft.targetName }}</small>
                <h2 id="cadre-schedule-title">预约沟通</h2>
              </div>
              <button type="button" (click)="closeCadreSchedule()" aria-label="关闭">×</button>
            </header>
            <section class="cadre-form-grid">
              <label><span>沟通对象</span><input [value]="cadreScheduleDraft.targetName" disabled /></label>
              <label>
                <span>目标岗位</span>
                <select [(ngModel)]="cadreScheduleDraft.targetJob">
                  @for (job of scheduleJobOptions(); track job) {
                    <option [value]="job">{{ job }}</option>
                  }
                </select>
              </label>
              <label><span>沟通方式</span><select [(ngModel)]="cadreScheduleDraft.method"><option>线上视频</option><option>电话沟通</option><option>到校面谈</option><option>企业开放日</option></select></label>
              <label><span>预约日期</span><input type="date" [(ngModel)]="cadreScheduleDraft.date" /></label>
              <label><span>预约时间</span><input type="time" [(ngModel)]="cadreScheduleDraft.time" /></label>
              <label class="full"><span>沟通主题</span><input [(ngModel)]="cadreScheduleDraft.topic" placeholder="例如：管培生项目初步沟通" /></label>
              <label class="full"><span>备注</span><textarea [(ngModel)]="cadreScheduleDraft.remark" placeholder="可补充沟通重点、岗位亮点或希望对方准备的材料。"></textarea></label>
              <label class="switch-line full"><input type="checkbox" [(ngModel)]="cadreScheduleDraft.notifyStudent" /><span>发送通知给学生</span></label>
            </section>
            <footer>
              <button type="button" class="ghost-btn" (click)="closeCadreSchedule()">取消</button>
              <button type="button" class="primary-btn" [disabled]="cadreScheduleSubmitting" (click)="submitCadreSchedule()">{{ cadreScheduleSubmitting ? '提交中...' : '提交预约' }}</button>
            </footer>
          </aside>
        </div>
      }

      @if (cadreInviteTarget) {
        <div class="modal-backdrop" (click)="closeCadreInvite()">
          <section class="cadre-modal" role="dialog" aria-modal="true" aria-labelledby="cadre-invite-title" (click)="$event.stopPropagation()">
            <header>
              <div>
                <small>{{ cadreInviteDraft.studentName }}</small>
                <h2 id="cadre-invite-title">发送邀约</h2>
              </div>
              <button type="button" (click)="closeCadreInvite()" aria-label="关闭">×</button>
            </header>
            <div class="cadre-invite-summary">
              <span><strong>推荐岗位</strong>{{ cadreInviteDraft.targetJob }}</span>
              <span><strong>推荐理由</strong>{{ cadreInviteDraft.reason }}</span>
            </div>
            <label class="cadre-copy-field">
              <span>邀约文案</span>
              <textarea [(ngModel)]="cadreInviteDraft.copy"></textarea>
            </label>
            <div class="modal-actions">
              <button type="button" class="ghost-btn" (click)="closeCadreInvite()">取消</button>
              <button type="button" class="primary-btn" [disabled]="cadreInviteSubmitting" (click)="confirmCadreInvite()">{{ cadreInviteSubmitting ? '发送中...' : '确认发送' }}</button>
            </div>
          </section>
        </div>
      }

      @if (cadreExportOpen) {
        <div class="modal-backdrop" (click)="closeCadreExport()">
          <section class="cadre-modal" role="dialog" aria-modal="true" aria-labelledby="cadre-export-title" (click)="$event.stopPropagation()">
            <header>
              <div>
                <small>学生干部库</small>
                <h2 id="cadre-export-title">导出人才数据</h2>
              </div>
              <button type="button" (click)="closeCadreExport()" aria-label="关闭">×</button>
            </header>
            <div class="cadre-form-grid single">
              <label><span>导出范围</span><select [(ngModel)]="cadreExportDraft.range"><option>当前筛选</option><option>已选学生</option><option>全部学生干部</option></select></label>
              <label><span>导出格式</span><select [(ngModel)]="cadreExportDraft.format"><option>CSV</option><option>Excel</option><option>PDF 摘要</option></select></label>
              <div class="cadre-field-picker">
                <strong>导出字段</strong>
                @for (field of cadreExportFields; track field) {
                  <label><input type="checkbox" [checked]="cadreExportDraft.fields.includes(field)" (change)="toggleCadreExportField(field)" />{{ field }}</label>
                }
              </div>
            </div>
            <div class="modal-actions">
              <button type="button" class="ghost-btn" (click)="closeCadreExport()">取消</button>
              <button type="button" class="primary-btn" (click)="confirmCadreExport()">确认导出</button>
            </div>
          </section>
        </div>
      }
    </section>
  `,
  styles: [`
    :host { display: block; }
    .cadre-view { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(360px, 408px); gap: 16px; align-items: start; color: #101828; }
    .campus-banner, .table-search, .chip-tabs { grid-column: 1; }
    .content-layout { display: contents; }
    .cadre-table { grid-column: 1; margin-top: -14px; overflow: auto; padding: 12px; border: 1px solid #dbe5f4; border-radius: 12px; background: #f8fbff; }
    .right-stack { grid-column: 2; grid-row: 1 / span 4; display: grid; gap: 14px; }
    .campus-banner { display: flex; justify-content: space-between; min-height: 152px; padding: 24px; border-radius: 14px; background: linear-gradient(90deg, rgba(255,255,255,.98) 0 46%, rgba(255,255,255,.34) 72%), url('/company-assets/ref-cadre-banner.png') center right / cover no-repeat; box-shadow: 0 16px 42px rgba(15, 94, 255, .08); }
    .campus-banner h1 { margin: 0 0 8px; font-size: 30px; }
    .campus-banner p { max-width: 520px; margin: 0; color: #52637c; line-height: 1.7; }
    .campus-banner span { width: max-content; height: max-content; padding: 6px 12px; border-radius: 99px; background: #eaf2ff; color: #0f5eff; font-weight: 950; }
    .table-search { z-index: 1; display: grid; grid-template-columns: minmax(0,1fr) 54px; max-width: 620px; margin: -60px 0 12px 20px; overflow: hidden; border: 1px solid #dbe5f4; border-radius: 8px; background: #fff; }
    .table-search input, input, select, textarea { border: 0; outline: 0; font: inherit; }
    .table-search input { min-height: 44px; padding: 0 14px; }
    .table-search button { border: 0; background: #fff; color: #40516f; font-size: 22px; cursor: pointer; }
    .chip-tabs { display: flex; gap: 10px; margin: -28px 0 0; overflow-x: auto; }
    .chip-tabs button { flex: 0 0 auto; min-height: 36px; padding: 0 15px; border: 1px solid #dbe5f4; border-radius: 8px; background: #fff; color: #40516f; font-weight: 900; cursor: pointer; }
    .chip-tabs button.active { border-color: #0f5eff; background: #0f5eff; color: #fff; }
    .cadre-summary, .cadre-batch-bar, .cadre-pagination, .cadre-list-head, .cadre-row, .cadre-empty { min-width: 940px; }
    .cadre-summary, .cadre-batch-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 10px; padding: 10px 12px; border-radius: 10px; }
    .cadre-summary { border: 1px solid #dbe8ff; background: #fff; }
    .cadre-summary div { display: grid; gap: 4px; }
    .cadre-summary strong, .cadre-batch-bar strong { color: #101828; font-size: 15px; }
    .cadre-summary span { color: #52637c; font-size: 12px; font-weight: 800; }
    .cadre-batch-bar { border: 1px solid #9bbcff; background: #eef5ff; box-shadow: 0 10px 24px rgba(20,93,255,.08); }
    .cadre-batch-bar div { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
    .cadre-list-head, .cadre-row { display: grid; grid-template-columns: 28px minmax(190px, 1.18fr) minmax(130px, .72fr) minmax(220px, 1.32fr) minmax(106px, .66fr) 116px; gap: 10px; align-items: center; padding: 12px 14px; }
    .cadre-list-head { color: #52637c; font-size: 12px; font-weight: 950; }
    .cadre-row { min-height: 108px; margin-bottom: 10px; border: 1px solid #e2ebf8; border-radius: 12px; background: #fff; box-shadow: 0 8px 22px rgba(15,23,42,.04); cursor: pointer; transition: .2s ease; }
    .cadre-row:hover { border-color: #aed0ff; box-shadow: 0 14px 30px rgba(20,93,255,.1); transform: translateY(-2px); }
    .cadre-row.selected { border-color: #69a1ff; background: #eef5ff; }
    .cadre-row.new-item { animation: fadeInRow .32s ease; }
    @keyframes fadeInRow { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
    .cadre-check { display: grid; place-items: center; }
    .cadre-check input, .switch-line input, .cadre-field-picker input { accent-color: #145dff; cursor: pointer; }
    .student-cell { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .avatar { display: grid; width: 46px; height: 46px; flex: 0 0 auto; place-items: center; border-radius: 50%; background: linear-gradient(135deg, #dfeaff, #f4f8ff); color: #145dff; font-weight: 950; }
    .avatar.large { width: 58px; height: 58px; font-size: 18px; }
    .avatar-button, .cadre-name { border: 0; background: transparent; cursor: pointer; }
    .cadre-name { display: inline-flex; align-items: center; gap: 6px; padding: 0; color: #101828; font-size: 15px; font-weight: 950; }
    .cadre-name:hover { color: #145dff; }
    .cadre-name em { color: #0f5eff; font-style: normal; font-size: 12px; }
    .student-cell p, .cadre-experience p, .panel-card p, .cadre-profile-hero p { margin: 0; color: #667891; line-height: 1.5; }
    .cadre-mini-tags, .cadre-jobs, .cadre-records, .tag-list { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .cadre-status, .cadre-priority, .cadre-jobs span, .cadre-records span, .tag-list span { display: inline-flex; align-items: center; width: fit-content; min-height: 24px; padding: 3px 8px; border-radius: 999px; font-size: 12px; font-weight: 900; white-space: nowrap; }
    .tag-list span { border: 1px solid #dce7f7; background: #f4f7fb; color: #486079; font-weight: 850; }
    .cadre-status.uncontacted, .cadre-priority.priority-low { background: #f2f4f7; color: #52637c; }
    .cadre-status.viewed, .cadre-priority.priority-high { background: #eaf2ff; color: #145dff; }
    .cadre-status.pooled { background: #eef4ff; color: #3156d4; }
    .cadre-status.scheduled, .cadre-status.hired { background: #ecfdf3; color: #07865d; }
    .cadre-status.invited, .cadre-priority.priority-medium { background: #fff8db; color: #9a6700; }
    .cadre-status.rejected { background: #fff1f2; color: #d14343; }
    .cadre-meta, .cadre-experience, .cadre-profile-body, .cadre-profile-section { display: grid; gap: 8px; }
    .cadre-meta { color: #52637c; font-size: 12px; font-weight: 850; }
    .cadre-meta strong { color: #101828; font-size: 16px; }
    .cadre-meta em { width: fit-content; padding: 3px 8px; border-radius: 999px; background: #f2f6ff; color: #145dff; font-style: normal; }
    .cadre-experience strong { color: #101828; font-size: 14px; line-height: 1.35; }
    .cadre-jobs span { border: 1px solid #dbe8ff; background: #f3f7ff; color: #145dff; }
    .cadre-actions { display: grid; gap: 7px; }
    .cadre-summary button, .cadre-batch-bar button, .cadre-actions button, .panel-head button, .export-card button, .primary-btn, .ghost-btn { min-height: 32px; border: 1px solid #cfe0ff; border-radius: 8px; background: #fff; color: #145dff; font-size: 12px; font-weight: 900; cursor: pointer; transition: .18s ease; }
    .cadre-summary button:hover, .cadre-batch-bar button:hover, .cadre-actions button:hover, .panel-head button:hover, .export-card button:hover, .ghost-btn:hover { border-color: #8bb3ff; background: #f1f6ff; }
    .cadre-batch-bar .primary, .cadre-actions .primary-mini, .primary-btn { border-color: #145dff; background: #145dff; color: #fff; }
    .primary-btn:disabled { cursor: wait; opacity: .72; }
    .cadre-empty { display: grid; justify-items: center; gap: 10px; padding: 42px 16px; border: 1px dashed #bdd3f5; border-radius: 12px; background: #fff; text-align: center; }
    .cadre-empty strong { color: #101828; font-size: 16px; }
    .cadre-pagination { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 4px 0; color: #667891; font-size: 12px; font-weight: 850; }
    .pager { display: flex; align-items: center; gap: 6px; }
    .pager button { width: 30px; height: 30px; border: 1px solid #dbe5f4; border-radius: 8px; background: #fff; color: #52637c; font-weight: 900; cursor: pointer; }
    .pager button.active { border-color: #145dff; background: #145dff; color: #fff; }
    .cadre-pagination select { min-height: 32px; padding: 0 8px; border: 1px solid #dbe5f4; border-radius: 8px; background: #fff; color: #52637c; }
    .panel-card { display: grid; gap: 12px; padding: 16px; border: 1px solid #dbe5f4; border-radius: 12px; background: #fff; box-shadow: 0 10px 26px rgba(15,23,42,.04); }
    .panel-card h2 { margin: 0; color: #101828; font-size: 17px; }
    .panel-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .strategy-row { display: grid; grid-template-columns: 42px 1fr; gap: 10px; width: 100%; margin-top: 10px; padding: 10px; border: 0; border-radius: 10px; background: transparent; text-align: left; cursor: pointer; transition: .18s ease; }
    .strategy-row:hover { background: #f1f6ff; transform: translateY(-1px); }
    .strategy-row.expanded { border: 1px solid #9bbcff; background: #f3f7ff; }
    .strategy-row i { display: grid; width: 34px; height: 34px; place-items: center; border-radius: 10px; background: #edf4ff; color: #145dff; font-style: normal; font-weight: 950; }
    .strategy-row strong { color: #101828; }
    .strategy-row small { display: block; margin-top: 7px; color: #145dff; font-size: 12px; font-weight: 850; line-height: 1.55; }
    .donut { display: grid; width: 132px; height: 132px; place-items: center; justify-self: center; border-radius: 50%; }
    .donut::before { content: ''; grid-area: 1 / 1; width: 86px; height: 86px; border-radius: 50%; background: #fff; box-shadow: inset 0 0 0 1px #edf2f8; }
    .donut strong, .donut span { z-index: 1; grid-area: 1 / 1; }
    .donut strong { align-self: center; color: #145dff; font-size: 22px; }
    .donut span { align-self: end; margin-bottom: 34px; color: #667891; font-size: 12px; font-weight: 850; }
    .quad-stats { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 10px; margin-top: 12px; }
    .cadre-insights button { display: grid; gap: 4px; padding: 12px; border: 1px solid #edf2f8; border-radius: 9px; background: #fbfdff; color: #52637c; text-align: left; font-size: 13px; font-weight: 800; cursor: pointer; transition: .18s ease; }
    .cadre-insights button:hover, .cadre-insights button.active { border-color: #9bbcff; background: #f1f6ff; color: #145dff; box-shadow: 0 10px 22px rgba(20,93,255,.08); transform: translateY(-1px); }
    .cadre-insights strong { color: #145dff; font-size: 20px; transition: color .22s ease; }
    .export-card { background: radial-gradient(circle at 90% 20%, rgba(31,94,255,.12), transparent 30%), #fff; }
    .export-card button { min-height: 40px; padding: 0 16px; border-color: #0f5eff; color: #0f5eff; }
    .drawer-backdrop, .modal-backdrop { position: fixed; inset: 0; z-index: 70; background: rgba(15,23,42,.32); backdrop-filter: blur(3px); }
    .drawer-backdrop { display: grid; justify-items: end; }
    .modal-backdrop { display: grid; place-items: center; padding: 22px; }
    .cadre-drawer { display: grid; grid-template-rows: auto minmax(0,1fr) auto; gap: 16px; width: min(580px, calc(100vw - 24px)); max-height: 100vh; overflow: auto; padding: 24px; border-left: 1px solid #dbe5f4; background: #fff; box-shadow: -20px 0 54px rgba(15,23,42,.18); animation: drawerIn .24s ease; }
    .cadre-drawer.wide { width: min(760px, calc(100vw - 24px)); }
    @keyframes drawerIn { from { transform: translateX(32px); opacity: .72; } to { transform: translateX(0); opacity: 1; } }
    .cadre-drawer header, .cadre-drawer footer, .cadre-modal header, .modal-actions { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
    .cadre-drawer footer { position: sticky; bottom: -24px; align-items: center; justify-content: flex-end; padding-top: 12px; border-top: 1px solid #edf2f8; background: #fff; }
    .cadre-drawer header button, .cadre-modal header button { width: 34px; height: 34px; border: 0; border-radius: 50%; background: #f2f5fa; color: #344054; font-size: 18px; cursor: pointer; }
    .cadre-drawer h2, .cadre-drawer h3, .cadre-modal h2 { margin: 0; color: #101828; }
    .cadre-drawer small, .cadre-modal small { color: #145dff; font-weight: 900; }
    .cadre-drawer header p { margin: 6px 0 0; color: #667891; font-weight: 800; }
    .cadre-profile-hero { display: flex; gap: 14px; padding: 14px; border: 1px solid #dbe8ff; border-radius: 12px; background: #f8fbff; }
    .cadre-profile-hero strong { display: block; color: #101828; font-size: 18px; }
    .cadre-profile-hero em { color: #667891; font-style: normal; font-size: 13px; }
    .detail-kpis { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 10px; }
    .detail-kpis span { display: grid; gap: 4px; padding: 12px; border: 1px solid #e5eaf3; border-radius: 10px; background: #f8fbff; color: #667891; font-size: 12px; font-weight: 800; }
    .detail-kpis strong { color: #145dff; font-size: 18px; line-height: 1.2; }
    .cadre-profile-section { padding: 14px; border: 1px solid #e5eaf3; border-radius: 12px; background: #fff; }
    .cadre-profile-section p { margin: 0; color: #52637c; line-height: 1.65; }
    .cadre-profile-section textarea, .cadre-form-grid textarea, .cadre-copy-field textarea { min-height: 92px; resize: vertical; }
    .cadre-records span { background: #f4f7fb; color: #52637c; }
    .cadre-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 12px; }
    .cadre-form-grid.single { grid-template-columns: 1fr; }
    .cadre-form-grid .full { grid-column: 1 / -1; }
    .cadre-form-grid label, .cadre-copy-field { display: grid; gap: 6px; color: #52637c; font-size: 12px; font-weight: 900; }
    .cadre-form-grid input, .cadre-form-grid select, .cadre-form-grid textarea, .cadre-copy-field textarea, .cadre-profile-section textarea { width: 100%; border: 1px solid #dbe5f4; border-radius: 9px; background: #fff; color: #101828; font: inherit; }
    .cadre-form-grid input, .cadre-form-grid select { min-height: 38px; padding: 0 10px; }
    .cadre-form-grid textarea, .cadre-copy-field textarea, .cadre-profile-section textarea { padding: 10px; line-height: 1.55; }
    .cadre-form-grid input:disabled { background: #f8fbff; color: #667891; }
    .switch-line { display: flex !important; align-items: center; gap: 8px; }
    .switch-line input { width: 16px; min-height: 16px; }
    .cadre-modal { display: grid; gap: 14px; width: min(620px, 100%); padding: 22px; border: 1px solid #dbe5f4; border-radius: 14px; background: #fff; box-shadow: 0 24px 60px rgba(15,23,42,.2); }
    .cadre-invite-summary { display: grid; gap: 10px; }
    .cadre-invite-summary span { display: grid; gap: 4px; padding: 10px 12px; border: 1px solid #e5eaf3; border-radius: 10px; background: #f8fbff; color: #52637c; line-height: 1.55; }
    .cadre-invite-summary strong, .cadre-field-picker strong { color: #101828; }
    .cadre-field-picker { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px; border: 1px solid #e5eaf3; border-radius: 10px; background: #f8fbff; }
    .cadre-field-picker strong { flex-basis: 100%; }
    .cadre-field-picker label { display: inline-flex; align-items: center; gap: 6px; padding: 6px 9px; border: 1px solid #dbe5f4; border-radius: 999px; background: #fff; color: #52637c; font-size: 12px; font-weight: 850; }
    .modal-actions { justify-content: flex-end; }
    .cadre-toast { position: fixed; top: 84px; left: 50%; z-index: 90; transform: translateX(-50%); padding: 10px 16px; border-radius: 999px; background: #101828; color: #fff; font-size: 13px; font-weight: 900; box-shadow: 0 12px 28px rgba(15,23,42,.22); }
    @media (max-width: 1280px) { .cadre-view { grid-template-columns: 1fr; } .right-stack { grid-column: 1; grid-row: auto; grid-template-columns: repeat(2, minmax(0,1fr)); } }
    @media (max-width: 760px) { .campus-banner { min-height: 180px; } .table-search { margin-top: -46px; } .right-stack { grid-template-columns: 1fr; } .cadre-drawer { width: 100vw; } .detail-kpis, .cadre-form-grid { grid-template-columns: 1fr; } .modal-actions, .cadre-drawer footer { align-items: stretch; flex-direction: column; } .modal-actions button, .cadre-drawer footer button { width: 100%; } }
  `],
})
export class CadreWorkbenchComponent implements OnDestroy {
  message = '';
  cadreKeyword = '';
  activeCadreTab = '全部';
  cadreInsightMode: CadreInsightMode = '';
  cadrePage = 1;
  selectedCadreNames = new Set<string>();
  selectedCadre: CadreItem | null = null;
  cadreScheduleTarget: CadreItem | null = null;
  cadreInviteTarget: CadreItem | null = null;
  cadreScheduleSubmitting = false;
  cadreInviteSubmitting = false;
  cadreExportOpen = false;
  cadreExpandedReason = '';
  cadreNewHighlightName = '';
  cadreScheduleBatchNames: string[] = [];
  cadreInviteBatchNames: string[] = [];
  readonly cadreExportFields = ['姓名', '学校', '学院专业', '学历', '政治面貌', 'GPA', '职务', '能力标签', '推荐岗位', '跟进状态', '推荐优先级'];
  cadreScheduleDraft: CadreScheduleDraft = this.emptyCadreScheduleDraft();
  cadreInviteDraft: CadreInviteDraft = this.emptyCadreInviteDraft();
  cadreExportDraft: CadreExportDraft = this.emptyCadreExportDraft();
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  readonly cadreTabs = ['全部', '团支书', '班长', '学生会干部', '社团负责人', '青马班', '团校学员', '志愿服务骨干'];
  readonly cadreReasons = [
    { icon: '领', title: '领导力突出', text: '在学生组织中担任核心职务，具备团队领导与目标达成能力。' },
    { icon: '综', title: '综合素质高', text: '学业优秀，积极参与各类实践活动，全面发展。' },
    { icon: '协', title: '组织协同强', text: '擅长沟通协调与资源整合，推动项目高效落地。' },
    { icon: '潜', title: '发展潜力大', text: '责任心强、学习能力突出，具备快速成长为核心人才的潜力。' },
  ];

  cadres: CadreItem[] = [
    {
      name: '张逸凡',
      gender: '男',
      age: 23,
      school: '东北大学',
      major: '信息科学与工程学院',
      degree: '硕士',
      grade: '2022 级',
      role: '管培生 / 项目管理',
      tags: ['组织协调', '活动策划', '团队管理'],
      score: 92,
      status: '学生会干部',
      internship: '校学生会主席团',
      project: '学院品牌活动统筹',
      politics: '中共党员',
      gpa: '3.89 / 4.0',
      duty: '学生会干部',
      experience: ['院学生会主席，统筹学院品牌活动 12 场', '参与人数超 3000+'],
      recommendations: ['管培生', '项目管理', '战略运营'],
    },
    {
      name: '李思雨',
      gender: '女',
      age: 22,
      school: '东北大学',
      major: '经济管理学院',
      degree: '本科',
      grade: '2022 级',
      role: '人力资源 / 行政管理',
      tags: ['组织协调', '沟通表达', '团队管理'],
      score: 88,
      status: '团支书',
      internship: '团支部书记',
      project: '主题团日活动组织',
      politics: '共青团员',
      gpa: '3.76 / 4.0',
      duty: '团支书',
      experience: ['带领团支部获校五四红旗团支部', '组织主题团日活动 18 场'],
      recommendations: ['人力资源', '行政管理', '员工关系'],
    },
    {
      name: '王浩然',
      gender: '男',
      age: 22,
      school: '东北大学',
      major: '资源与土木工程学院',
      degree: '本科',
      grade: '2021 级',
      role: '运营管理 / 数据分析',
      tags: ['组织协调', '团队管理', '数据分析'],
      score: 86,
      status: '班长',
      internship: '班级负责人',
      project: '优良学风班建设',
      politics: '中共预备党员',
      gpa: '3.82 / 4.0',
      duty: '班长',
      experience: ['担任班长，建设优良学风班级', '组织学习分享会 20+ 场'],
      recommendations: ['运营管理', '项目管理', '数据分析'],
    },
    {
      name: '陈雨桐',
      gender: '女',
      age: 21,
      school: '东北大学',
      major: '文法学院',
      degree: '本科',
      grade: '2021 级',
      role: '法务专员 / 合规管理',
      tags: ['活动策划', '沟通表达', '文案写作'],
      score: 84,
      status: '社团负责人',
      internship: '法律援助协会会长',
      project: '公益普法活动',
      politics: '中共党员',
      gpa: '3.71 / 4.0',
      duty: '社团负责人',
      experience: ['组织普法活动 30+ 场', '服务人次 2000+'],
      recommendations: ['法务专员', '合规管理', '公共传播'],
    },
    {
      name: '刘子墨',
      gender: '男',
      age: 22,
      school: '东北大学',
      major: '马克思主义学院',
      degree: '本科',
      grade: '2022 级',
      role: '战略研究 / 公共事务',
      tags: ['组织协调', '数据分析', '文案写作'],
      score: 83,
      status: '青马班',
      internship: '青年工程学员',
      project: '理论宣讲与调研',
      politics: '中共党员',
      gpa: '3.93 / 4.0',
      duty: '青马班',
      experience: ['参与理论宣讲 20+ 场，覆盖人次 1500+', '牵头调研项目，获得校级优秀调研成果'],
      recommendations: ['战略研究', '公共事务', '品牌管理'],
    },
    {
      name: '赵一宁',
      gender: '女',
      age: 21,
      school: '东北大学',
      major: '外国语学院',
      degree: '本科',
      grade: '2022 级',
      role: '市场营销 / 客户运营',
      tags: ['沟通表达', '团队管理', '活动策划'],
      score: 81,
      status: '志愿服务骨干',
      internship: '志愿服务队负责人',
      project: '大型赛事志愿服务',
      politics: '共青团员',
      gpa: '3.68 / 4.0',
      duty: '志愿服务骨干',
      experience: ['累计志愿服务时长 300+ 小时', '组织志愿服务活动 50+ 场'],
      recommendations: ['市场营销', '品牌推广', '客户运营'],
    },
    {
      name: '周嘉言',
      gender: '男',
      age: 22,
      school: '东北大学',
      major: '软件学院',
      degree: '本科',
      grade: '2021 级',
      role: '产品运营 / 项目助理',
      tags: ['技术沟通', '活动策划', '组织协调'],
      score: 79,
      status: '团校学员',
      internship: '团校骨干班学员',
      project: '校园数字化服务项目',
      politics: '共青团员',
      gpa: '3.66 / 4.0',
      duty: '团校学员',
      experience: ['参与校园服务小程序调研与推广', '协助组织团校课程 10+ 场'],
      recommendations: ['产品运营', '项目助理', '用户研究'],
    },
  ];

  constructor(private readonly cdr: ChangeDetectorRef) {}

  ngOnDestroy(): void {
    if (this.toastTimer) {
      window.clearTimeout(this.toastTimer);
    }
  }

  filteredCadres(): CadreItem[] {
    const keyword = this.cadreKeyword.trim().toLowerCase();
    const list = this.cadres.filter((cadre) => {
      const text = [cadre.name, cadre.major, cadre.duty, cadre.role, cadre.politics, cadre.degree, cadre.internship, cadre.project, ...cadre.tags, ...cadre.experience, ...cadre.recommendations].join(' ').toLowerCase();
      const keywordMatched = !keyword || text.includes(keyword);
      const tabMatched = this.activeCadreTab === '全部' || cadre.duty === this.activeCadreTab || cadre.status === this.activeCadreTab || text.includes(this.activeCadreTab.toLowerCase());
      const insightMatched =
        !this.cadreInsightMode ||
        this.cadreInsightMode === 'gpa' ||
        (this.cadreInsightMode === 'party' && cadre.politics.includes('党员')) ||
        (this.cadreInsightMode === 'graduate' && cadre.degree.includes('硕士')) ||
        (this.cadreInsightMode === 'elite' && /(东北大学|清华大学|北京大学|浙江大学|上海交通大学|复旦大学|哈尔滨工业大学|大连理工大学)/.test(cadre.school));
      return keywordMatched && tabMatched && insightMatched;
    });
    return this.cadreInsightMode === 'gpa' ? [...list].sort((a, b) => this.cadreGpaNumber(b) - this.cadreGpaNumber(a)) : list;
  }

  searchCadres(): void {
    this.cadrePage = 1;
    this.notify(`已筛选出 ${this.filteredCadres().length} 位学生干部。`);
  }

  setCadreTab(tab: string): void {
    this.activeCadreTab = tab;
    this.cadrePage = 1;
    this.notify(`已切换到「${tab}」。`);
  }

  setCadrePage(page: number): void {
    this.cadrePage = Math.min(Math.max(page, 1), 129);
    this.notify(`已切换到第 ${this.cadrePage} 页。`);
  }

  handlePageSize(event: Event): void {
    this.notify(`已选择「${(event.target as HTMLSelectElement).value}」。`);
  }

  hasCadreFilters(): boolean {
    return Boolean(this.cadreKeyword.trim()) || this.activeCadreTab !== '全部' || Boolean(this.cadreInsightMode);
  }

  cadreActiveFilterText(): string {
    return [this.activeCadreTab !== '全部' ? `分类：${this.activeCadreTab}` : '', this.cadreKeyword.trim() ? `关键词：${this.cadreKeyword.trim()}` : '', this.cadreInsightLabel()].filter(Boolean).join(' · ');
  }

  clearCadreFilters(): void {
    this.cadreKeyword = '';
    this.activeCadreTab = '全部';
    this.cadreInsightMode = '';
    this.cadrePage = 1;
    this.notify('学生干部库筛选条件已清空。');
  }

  isCadreSelected(cadre: CadreItem): boolean {
    return this.selectedCadreNames.has(cadre.name);
  }

  selectedCadreCount(): number {
    return this.selectedCadreNames.size;
  }

  toggleCadreSelection(cadre: CadreItem, event: Event): void {
    (event.target as HTMLInputElement).checked ? this.selectedCadreNames.add(cadre.name) : this.selectedCadreNames.delete(cadre.name);
    this.notify(`已选择 ${this.selectedCadreCount()} 位学生干部。`);
  }

  clearCadreSelection(): void {
    this.selectedCadreNames.clear();
    this.notify('已取消选择。');
  }

  openCadreProfile(cadre: CadreItem): void {
    this.selectedCadre = this.updateCadreStatus(cadre.name, this.cadreFollowStatus(cadre) === '未接触' ? '已查看' : this.cadreFollowStatus(cadre), '查看画像') || cadre;
  }

  closeCadreProfile(): void {
    this.selectedCadre = null;
  }

  addCadreToPool(cadre: CadreItem): void {
    const updated = this.updateCadreStatus(cadre.name, '已加入候选池', '加入候选池');
    this.syncSelectedCadre(updated);
    this.notify(`${cadre.name} 已加入候选池。`);
  }

  batchAddCadresToPool(): void {
    const targets = this.selectedCadreItems();
    if (!targets.length) {
      this.notify('请先选择学生干部。');
      return;
    }
    targets.forEach((cadre) => this.updateCadreStatus(cadre.name, '已加入候选池', '批量加入候选池'));
    this.notify(`已将 ${targets.length} 位学生干部加入候选池。`);
  }

  openCadreSchedule(cadre: CadreItem, batchNames: string[] = []): void {
    this.cadreScheduleBatchNames = batchNames;
    this.cadreScheduleTarget = cadre;
    this.cadreScheduleDraft = {
      ...this.emptyCadreScheduleDraft(),
      targetName: batchNames.length ? `${batchNames.length} 位学生干部` : cadre.name,
      targetJob: cadre.recommendations[0] || cadre.role,
      topic: `${cadre.recommendations[0] || cadre.role} 初步沟通`,
    };
  }

  closeCadreSchedule(): void {
    if (this.cadreScheduleSubmitting) return;
    this.cadreScheduleTarget = null;
    this.cadreScheduleBatchNames = [];
    this.cadreScheduleDraft = this.emptyCadreScheduleDraft();
  }

  submitCadreSchedule(): void {
    if (!this.cadreScheduleDraft.targetJob || !this.cadreScheduleDraft.method || !this.cadreScheduleDraft.date || !this.cadreScheduleDraft.time || !this.cadreScheduleDraft.topic.trim()) {
      this.notify('请先填写预约沟通必填项。');
      return;
    }
    const names = this.cadreScheduleBatchNames.length ? this.cadreScheduleBatchNames : [this.cadreScheduleTarget?.name || this.cadreScheduleDraft.targetName];
    this.cadreScheduleSubmitting = true;
    window.setTimeout(() => {
      names.forEach((name) => this.updateCadreStatus(name, '已预约沟通', `预约${this.cadreScheduleDraft.method}：${this.cadreScheduleDraft.date} ${this.cadreScheduleDraft.time}`));
      this.cadreScheduleSubmitting = false;
      this.cadreScheduleTarget = null;
      this.cadreScheduleBatchNames = [];
      this.cadreScheduleDraft = this.emptyCadreScheduleDraft();
      this.notify('沟通预约已发送。');
      this.cdr.detectChanges();
    }, 620);
  }

  batchScheduleCadres(): void {
    const targets = this.selectedCadreItems();
    if (!targets.length) {
      this.notify('请先选择学生干部。');
      return;
    }
    this.openCadreSchedule(targets[0], targets.map((cadre) => cadre.name));
  }

  openCadreInvite(cadre: CadreItem, batchNames: string[] = []): void {
    this.cadreInviteBatchNames = batchNames;
    this.cadreInviteTarget = cadre;
    this.cadreInviteDraft = {
      studentName: batchNames.length ? `${batchNames.length} 位学生干部` : cadre.name,
      targetJob: cadre.recommendations[0] || cadre.role,
      reason: `${cadre.duty}经历突出，${cadre.tags.slice(0, 2).join('、')}能力与岗位要求匹配。`,
      copy: `你好，我们关注到你在学生干部岗位中的组织与协作经历，与你的${cadre.recommendations[0] || cadre.role}方向非常匹配。希望邀请你进一步了解我们的校招岗位，并预约一次简短沟通。`,
    };
  }

  closeCadreInvite(): void {
    if (this.cadreInviteSubmitting) return;
    this.cadreInviteTarget = null;
    this.cadreInviteBatchNames = [];
    this.cadreInviteDraft = this.emptyCadreInviteDraft();
  }

  confirmCadreInvite(): void {
    if (!this.cadreInviteTarget || !this.cadreInviteDraft.copy.trim()) {
      this.notify('请先填写邀约文案。');
      return;
    }
    const names = this.cadreInviteBatchNames.length ? this.cadreInviteBatchNames : [this.cadreInviteTarget.name];
    this.cadreInviteSubmitting = true;
    window.setTimeout(() => {
      names.forEach((name) => this.updateCadreStatus(name, '已发送邀约', `发送岗位邀约：${this.cadreInviteDraft.targetJob}`));
      this.cadreInviteSubmitting = false;
      this.cadreInviteTarget = null;
      this.cadreInviteBatchNames = [];
      this.cadreInviteDraft = this.emptyCadreInviteDraft();
      this.notify('岗位邀约已发送。');
      this.cdr.detectChanges();
    }, 620);
  }

  batchInviteCadres(): void {
    const targets = this.selectedCadreItems();
    if (!targets.length) {
      this.notify('请先选择学生干部。');
      return;
    }
    this.openCadreInvite(targets[0], targets.map((cadre) => cadre.name));
  }

  openCadreExport(range: string): void {
    this.cadreExportDraft = { ...this.emptyCadreExportDraft(), range };
    this.cadreExportOpen = true;
  }

  closeCadreExport(): void {
    this.cadreExportOpen = false;
  }

  toggleCadreExportField(field: string): void {
    const fields = this.cadreExportDraft.fields.includes(field) ? this.cadreExportDraft.fields.filter((item) => item !== field) : [...this.cadreExportDraft.fields, field];
    this.cadreExportDraft = { ...this.cadreExportDraft, fields };
  }

  confirmCadreExport(): void {
    if (!this.cadreExportDraft.fields.length) {
      this.notify('请至少选择一个导出字段。');
      return;
    }
    this.downloadCsv('企业端-学生干部库.csv', this.cadreRowsForExport());
    this.cadreExportOpen = false;
    this.notify('学生干部人才数据已导出。');
  }

  exportCadreProfile(cadre: CadreItem): void {
    this.downloadCsv('企业端-学生干部画像.csv', [this.cadreExportRow(cadre)]);
    this.updateCadreStatus(cadre.name, this.cadreFollowStatus(cadre), '导出资料');
    this.notify(`${cadre.name} 的画像资料已导出。`);
  }

  applyCadreInsight(mode: CadreInsightMode): void {
    this.cadreInsightMode = this.cadreInsightMode === mode ? '' : mode;
    this.cadrePage = 1;
    this.notify(`数据洞察已联动筛选：${this.cadreInsightLabel() || '全部学生干部'}。`);
  }

  toggleCadreReason(title: string): void {
    this.cadreExpandedReason = this.cadreExpandedReason === title ? '' : title;
  }

  cadreReasonDetail(title: string): string {
    const map: Record<string, string> = {
      领导力突出: '适合管培、项目推进和跨团队协作岗位。',
      综合素质高: '兼顾学业与实践，高压多任务下交付更稳定。',
      组织协同强: '长期连接老师、同学与外部资源，沟通推动能力更容易被验证。',
      发展潜力大: '责任意识和公共事务经验更适合培养为业务骨干。',
    };
    return map[title] || '可结合岗位要求继续查看画像与跟进记录。';
  }

  cadreFollowStatus(cadre: CadreItem): CadreFollowStatus {
    return cadre.followStatus || '未接触';
  }

  cadrePriority(cadre: CadreItem): CadrePriority {
    if (cadre.priority) return cadre.priority;
    let score = 0;
    score += this.cadreGpaNumber(cadre) >= 3.85 ? 3 : this.cadreGpaNumber(cadre) >= 3.75 ? 2 : 1;
    score += ['学生会干部', '团支书', '班长'].includes(cadre.duty) ? 2 : 1;
    score += Math.min(cadre.experience.length, 3) + (cadre.tags.length >= 3 ? 2 : 1) + (cadre.politics.includes('党员') ? 2 : 0) + (cadre.available === false ? 0 : 1);
    return score >= 11 ? '高' : score >= 8 ? '中' : '低';
  }

  cadreStatusClass(status: CadreFollowStatus): string {
    const key: Record<CadreFollowStatus, string> = { 未接触: 'uncontacted', 已查看: 'viewed', 已加入候选池: 'pooled', 已预约沟通: 'scheduled', 已发送邀约: 'invited', 已拒绝: 'rejected', 已录用: 'hired' };
    return `cadre-status ${key[status]}`;
  }

  cadrePriorityClass(priority: CadrePriority): string {
    return `cadre-priority priority-${priority === '高' ? 'high' : priority === '中' ? 'medium' : 'low'}`;
  }

  updateCadreNote(cadre: CadreItem, note: string): void {
    this.cadres = this.cadres.map((item) => (item.name === cadre.name ? { ...item, note } : item));
    if (this.selectedCadre?.name === cadre.name) this.selectedCadre = { ...this.selectedCadre, note };
  }

  cadreActionRecords(cadre: CadreItem): string[] {
    return cadre.actionRecords?.length ? cadre.actionRecords : ['尚无企业操作记录，可从加入候选池、预约沟通或发送邀约开始跟进。'];
  }

  scheduleJobOptions(): string[] {
    return this.cadreScheduleTarget?.recommendations.length ? this.cadreScheduleTarget.recommendations : ['管培生', '项目管理', '运营管理'];
  }

  initial(name: string): string {
    return name.slice(0, 1);
  }

  donut(value: number): string {
    return `conic-gradient(#145dff 0 ${value}%, #e6eefb ${value}% 100%)`;
  }

  private notify(text: string): void {
    this.message = text;
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.message = '';
      this.cdr.detectChanges();
    }, 2600);
  }

  private emptyCadreScheduleDraft(): CadreScheduleDraft {
    return { targetName: '', targetJob: '', method: '线上视频', date: '', time: '', topic: '', remark: '', notifyStudent: true };
  }

  private emptyCadreInviteDraft(): CadreInviteDraft {
    return { studentName: '', targetJob: '', reason: '', copy: '' };
  }

  private emptyCadreExportDraft(): CadreExportDraft {
    return { range: '当前筛选', format: 'CSV', fields: [...this.cadreExportFields] };
  }

  private selectedCadreItems(): CadreItem[] {
    return this.cadres.filter((cadre) => this.selectedCadreNames.has(cadre.name));
  }

  private updateCadreStatus(name: string, status: CadreFollowStatus, action: string): CadreItem | null {
    let updated: CadreItem | null = null;
    const now = this.simpleTime();
    this.cadres = this.cadres.map((cadre) => {
      if (cadre.name !== name) return cadre;
      updated = { ...cadre, followStatus: status, priority: cadre.priority || this.cadrePriority(cadre), actionRecords: [`${now} · ${action}`, ...(cadre.actionRecords || [])].slice(0, 6) };
      return updated;
    });
    this.syncSelectedCadre(updated);
    return updated;
  }

  private syncSelectedCadre(updated: CadreItem | null): void {
    if (updated && this.selectedCadre?.name === updated.name) this.selectedCadre = updated;
  }

  private cadreRowsForExport(): Array<Record<string, unknown>> {
    const source = this.cadreExportDraft.range === '已选学生' ? this.selectedCadreItems() : this.cadreExportDraft.range === '全部学生干部' ? this.cadres : this.filteredCadres();
    return source.map((cadre) => this.cadreExportRow(cadre));
  }

  private cadreExportRow(cadre: CadreItem): Record<string, unknown> {
    const row: Record<string, unknown> = {
      姓名: cadre.name,
      学校: cadre.school,
      学院专业: cadre.major,
      学历: cadre.degree,
      政治面貌: cadre.politics,
      GPA: cadre.gpa,
      职务: cadre.duty,
      能力标签: cadre.tags.join('、'),
      推荐岗位: cadre.recommendations.join('、'),
      跟进状态: this.cadreFollowStatus(cadre),
      推荐优先级: this.cadrePriority(cadre),
    };
    return this.cadreExportDraft.fields.reduce<Record<string, unknown>>((picked, field) => {
      picked[field] = row[field] ?? '';
      return picked;
    }, {});
  }

  private downloadCsv(filename: string, rows: Array<Record<string, unknown>>): void {
    if (!rows.length) {
      this.notify('当前没有可下载的数据。');
      return;
    }
    const headers = Object.keys(rows[0]);
    const csv = [headers.join(','), ...rows.map((row) => headers.map((header) => this.csvCell(row[header])).join(','))].join('\n');
    const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  private csvCell(value: unknown): string {
    return `"${String(value ?? '').replace(/"/g, '""')}"`;
  }

  private cadreGpaNumber(cadre: CadreItem): number {
    return Number.parseFloat(cadre.gpa) || 0;
  }

  private cadreInsightLabel(): string {
    const map: Record<Exclude<CadreInsightMode, ''>, string> = { party: '中共党员占比', gpa: '按平均 GPA 排序', graduate: '硕士占比', elite: '985/211 占比' };
    return this.cadreInsightMode ? map[this.cadreInsightMode] : '';
  }

  private simpleTime(): string {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }
}
