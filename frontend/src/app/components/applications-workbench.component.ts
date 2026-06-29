import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

type CandidateStatus = 'pending' | 'processing' | 'passed' | 'interviewing' | 'offer' | 'hired' | 'rejected';
type StatusFilter = 'all' | CandidateStatus;
type ModalType = '' | 'ai' | 'interview' | 'message' | 'reject' | 'export' | 'batchConfirm';
type CandidateSource = '校招' | '内推' | '宣讲会' | '官网投递' | '猎头直聘';

interface CandidateTimeline {
  time: string;
  action: string;
  operator: string;
}

interface Candidate {
  id: string;
  name: string;
  avatar: string;
  email: string;
  phone: string;
  school: string;
  major: string;
  degree: string;
  jobTitle: string;
  jobCity: string;
  jobType: string;
  matchScore: number;
  status: CandidateStatus;
  source: CandidateSource;
  appliedAt: string;
  tags: string[];
  skills: string[];
  highlights: string[];
  risks: string[];
  timeline: CandidateTimeline[];
}

interface StatusConfig {
  value: StatusFilter;
  label: string;
  short: string;
}

interface KpiCard {
  key: StatusFilter | 'offer';
  label: string;
  value: number;
  delta: string;
  icon: string;
  accent: 'blue' | 'orange' | 'green' | 'purple' | 'yellow' | 'cyan' | 'gray';
  spark: number[];
}

interface FollowSuggestion {
  id: string;
  icon: string;
  title: string;
  text: string;
  action: string;
  priority?: boolean;
}

interface InsightDetail {
  title: string;
  reason: string;
  impact: string;
  action: string;
  benefit: string;
}

interface InterviewDraft {
  type: string;
  interviewer: string;
  time: string;
  mode: string;
  link: string;
  note: string;
  notify: boolean;
}

interface MessageDraft {
  template: string;
  content: string;
}

const STATUS_META: Record<CandidateStatus, { label: string; className: string }> = {
  pending: { label: '待筛选', className: 'pending' },
  processing: { label: '待处理', className: 'processing' },
  passed: { label: '筛选通过', className: 'passed' },
  interviewing: { label: '面试中', className: 'interviewing' },
  offer: { label: '待 Offer', className: 'offer' },
  hired: { label: '已录用', className: 'hired' },
  rejected: { label: '不合适', className: 'rejected' },
};

const AVATARS = [
  '/company-assets/avatar-zhang.png',
  '/company-assets/avatar-li.png',
  '/company-assets/avatar-wang.png',
  '/company-assets/avatar-chen.png',
];

@Component({
  selector: 'app-applications-workbench',
  imports: [CommonModule, FormsModule],
  templateUrl: './applications-workbench.component.html',
  styleUrl: './applications-workbench.component.css',
})
export class ApplicationsWorkbenchComponent implements OnInit {
  readonly jobs = ['全部职位', '后端开发工程师（校招）', '算法工程师（校招）', '产品经理（校招）', '数据分析管培生', '云原生平台工程师'];
  readonly schools = ['全部学校', '清华大学', '北京大学', '浙江大学', '上海交通大学', '复旦大学', '东北大学'];
  readonly statusOptions: StatusConfig[] = [
    { value: 'all', label: '全部状态', short: '全部' },
    { value: 'pending', label: '待筛选', short: '待筛选' },
    { value: 'processing', label: '待处理', short: '待处理' },
    { value: 'passed', label: '筛选通过', short: '筛选通过' },
    { value: 'interviewing', label: '面试中', short: '面试中' },
    { value: 'offer', label: '待 Offer', short: '待 Offer' },
    { value: 'hired', label: '已录用', short: '已录用' },
    { value: 'rejected', label: '不合适', short: '不合适' },
  ];
  readonly tabs: StatusConfig[] = [
    { value: 'all', label: '全部', short: '全部' },
    { value: 'pending', label: '待筛选', short: '待筛选' },
    { value: 'processing', label: '待处理', short: '待处理' },
    { value: 'passed', label: '筛选通过', short: '筛选通过' },
    { value: 'interviewing', label: '面试中', short: '面试中' },
    { value: 'hired', label: '已录用', short: '已录用' },
    { value: 'rejected', label: '不合适', short: '不合适' },
  ];
  readonly pageSizes = [20, 50];
  readonly templates = ['邀请面试', '简历通过通知', '补充材料通知', 'Offer 沟通', '不合适通知'];
  readonly rejectReasons = ['专业不匹配', '技能不匹配', '经历不足', '薪资期望不符', '城市意向不符', '其他'];

  candidates: Candidate[] = [];
  selectedStatus: StatusFilter = 'all';
  selectedJob = '全部职位';
  selectedSchool = '全部学校';
  searchTerm = '';
  onlyHighMatch = false;
  backlogOnly = false;
  selectedIds = new Set<string>();
  selectedCandidate: Candidate | null = null;
  aiCandidate: Candidate | null = null;
  modal: ModalType = '';
  toast = '';
  isLoading = true;
  page = 1;
  pageSize = 20;
  openMenuId = '';
  pendingBatchAction = '';
  insightDetail: InsightDetail | null = null;
  originalStatus = new Map<string, CandidateStatus>();
  interviewDraft: InterviewDraft = this.createInterviewDraft();
  messageDraft: MessageDraft = this.createMessageDraft();
  rejectReason = '';

  constructor(
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.candidates = this.createCandidates();
    this.candidates.forEach((candidate) => this.originalStatus.set(candidate.id, candidate.status));
    const status = this.route.snapshot.queryParamMap.get('status') as StatusFilter | null;
    if (status && this.isStatusFilter(status)) {
      this.selectedStatus = status;
    }
    window.setTimeout(() => {
      this.isLoading = false;
      this.cdr.detectChanges();
    }, 420);
  }

  get kpiCards(): KpiCard[] {
    return [
      { key: 'all', label: '全部投递', value: this.displayCount('all'), delta: '+128', icon: 'briefcase', accent: 'blue', spark: [18, 20, 19, 23, 22, 28, 21] },
      { key: 'pending', label: '待筛选', value: this.displayCount('pending'), delta: '+32', icon: 'message', accent: 'orange', spark: [12, 14, 22, 15, 14, 12, 14] },
      { key: 'passed', label: '筛选通过', value: this.displayCount('passed'), delta: '+18', icon: 'user-check', accent: 'green', spark: [10, 11, 16, 13, 22, 15, 17] },
      { key: 'interviewing', label: '面试中', value: this.displayCount('interviewing'), delta: '+15', icon: 'calendar', accent: 'purple', spark: [8, 9, 12, 11, 17, 13, 14] },
      { key: 'offer', label: '待 Offer', value: this.displayCount('offer'), delta: '+7', icon: 'user', accent: 'yellow', spark: [5, 6, 6, 10, 7, 8, 7] },
      { key: 'hired', label: '已录用', value: this.displayCount('hired'), delta: '+6', icon: 'badge', accent: 'cyan', spark: [4, 5, 8, 6, 10, 7, 8] },
      { key: 'rejected', label: '不合适', value: this.displayCount('rejected'), delta: '+50', icon: 'x-circle', accent: 'gray', spark: [9, 8, 11, 13, 10, 12, 9] },
    ];
  }

  followSuggestions(): FollowSuggestion[] {
    const backlogCount = this.backlogCandidates().length;
    const backendPassedCount = this.candidates.filter((candidate) => candidate.jobTitle === '后端开发工程师（校招）' && candidate.status === 'passed').length;
    const highMatchCount = this.highMatchCandidates().length;
    const cloudCount = this.candidates.filter((candidate) => candidate.jobTitle === '云原生平台工程师').length;
    return [
      {
        id: 'stale-pending',
        icon: 'person',
        title: `待处理池 ${backlogCount} 位候选人`,
        text: `待筛选 ${this.displayCount('pending')} 位、待处理 ${this.displayCount('processing')} 位，建议先批量分流。`,
        action: '去处理',
        priority: true,
      },
      {
        id: 'backend-interview',
        icon: 'calendar',
        title: '后端开发工程师（校招）',
        text: `筛选通过 ${backendPassedCount} 位，可优先安排技术面。`,
        action: '去处理',
      },
      {
        id: 'high-match',
        icon: 'spark',
        title: `高匹配候选人 ${highMatchCount} 位`,
        text: '匹配度 85% 及以上，建议优先联系并加入面试池。',
        action: '去处理',
        priority: true,
      },
      {
        id: 'cloud-jd',
        icon: 'briefcase',
        title: '云原生平台工程师',
        text: `当前 ${cloudCount} 位投递，建议检查 JD 吸引力和筛选标准。`,
        action: '查看岗位',
      },
    ];
  }

  filteredCandidates(): Candidate[] {
    const keyword = this.searchTerm.trim().toLowerCase();
    return this.candidates.filter((candidate) => {
      const statusMatched = this.selectedStatus === 'all' || candidate.status === this.selectedStatus;
      const jobMatched = this.selectedJob === '全部职位' || candidate.jobTitle === this.selectedJob;
      const schoolMatched = this.selectedSchool === '全部学校' || candidate.school === this.selectedSchool;
      const keywordMatched =
        !keyword ||
        [candidate.name, candidate.email, candidate.phone, candidate.school, candidate.major, candidate.jobTitle]
          .join(' ')
          .toLowerCase()
          .includes(keyword);
      const highMatched = !this.onlyHighMatch || candidate.matchScore >= 85;
      const backlogMatched = !this.backlogOnly || this.isBacklogCandidate(candidate);
      return statusMatched && jobMatched && schoolMatched && keywordMatched && highMatched && backlogMatched;
    });
  }

  pagedCandidates(): Candidate[] {
    const start = (this.page - 1) * this.pageSize;
    return this.filteredCandidates().slice(start, start + this.pageSize);
  }

  totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredCandidates().length / this.pageSize));
  }

  visiblePages(): number[] {
    const total = this.totalPages();
    const start = Math.max(1, Math.min(this.page - 2, total - 4));
    return Array.from({ length: Math.min(5, total) }, (_, index) => start + index).filter((value) => value <= total);
  }

  selectedCandidates(): Candidate[] {
    return this.candidates.filter((candidate) => this.selectedIds.has(candidate.id));
  }

  activeFilterTags(): Array<{ key: string; label: string }> {
    const tags: Array<{ key: string; label: string }> = [];
    if (this.selectedJob !== '全部职位') {
      tags.push({ key: 'job', label: `职位：${this.selectedJob}` });
    }
    if (this.selectedStatus !== 'all') {
      tags.push({ key: 'status', label: `状态：${this.statusLabel(this.selectedStatus)}` });
    }
    if (this.selectedSchool !== '全部学校') {
      tags.push({ key: 'school', label: `学校：${this.selectedSchool}` });
    }
    if (this.searchTerm.trim()) {
      tags.push({ key: 'search', label: `搜索：${this.searchTerm.trim()}` });
    }
    if (this.onlyHighMatch) {
      tags.push({ key: 'high', label: '高匹配候选人' });
    }
    if (this.backlogOnly) {
      tags.push({ key: 'backlog', label: '积压待处理' });
    }
    return tags;
  }

  displayCount(status: StatusFilter): number {
    if (status === 'all') {
      return this.candidates.length;
    }
    return this.candidates.filter((candidate) => candidate.status === status).length;
  }

  tabCount(status: StatusFilter): number {
    return this.displayCount(status);
  }

  selectStatus(status: StatusFilter): void {
    this.selectedStatus = status;
    if (!this.isBacklogCompatibleStatus(status)) {
      this.backlogOnly = false;
    }
    this.page = 1;
    this.selectedIds.clear();
    this.closeMenu();
    this.syncStatusToUrl(status);
  }

  selectKpi(card: KpiCard): void {
    this.selectedJob = '全部职位';
    this.selectedSchool = '全部学校';
    this.searchTerm = '';
    this.onlyHighMatch = false;
    this.backlogOnly = false;
    this.insightDetail = null;
    this.selectStatus(card.key as StatusFilter);
  }

  applyFilters(): void {
    this.page = 1;
    this.selectedIds.clear();
  }

  resetFilters(): void {
    this.selectedJob = '全部职位';
    this.selectedSchool = '全部学校';
    this.selectedStatus = 'all';
    this.searchTerm = '';
    this.onlyHighMatch = false;
    this.backlogOnly = false;
    this.selectedIds.clear();
    this.insightDetail = null;
    this.page = 1;
    this.syncStatusToUrl('all');
  }

  removeFilter(key: string): void {
    if (key === 'job') this.selectedJob = '全部职位';
    if (key === 'status') this.selectStatus('all');
    if (key === 'school') this.selectedSchool = '全部学校';
    if (key === 'search') this.searchTerm = '';
    if (key === 'high') this.onlyHighMatch = false;
    if (key === 'backlog') this.backlogOnly = false;
    this.applyFilters();
  }

  toggleSelect(candidate: Candidate, event: Event): void {
    event.stopPropagation();
    if (this.selectedIds.has(candidate.id)) {
      this.selectedIds.delete(candidate.id);
    } else {
      this.selectedIds.add(candidate.id);
    }
  }

  togglePageSelection(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.pagedCandidates().forEach((candidate) => {
      if (checked) {
        this.selectedIds.add(candidate.id);
      } else {
        this.selectedIds.delete(candidate.id);
      }
    });
  }

  isPageSelected(): boolean {
    const pageItems = this.pagedCandidates();
    return pageItems.length > 0 && pageItems.every((candidate) => this.selectedIds.has(candidate.id));
  }

  clearSelection(): void {
    this.selectedIds.clear();
  }

  openDrawer(candidate: Candidate): void {
    this.selectedCandidate = candidate;
    this.closeMenu();
  }

  closeDrawer(): void {
    this.selectedCandidate = null;
  }

  openAi(candidate: Candidate, event?: Event): void {
    event?.stopPropagation();
    this.aiCandidate = candidate;
    this.modal = 'ai';
    this.closeMenu();
  }

  openInterview(candidate?: Candidate | null, event?: Event): void {
    event?.stopPropagation();
    if (candidate) {
      this.selectedCandidate = candidate;
    }
    this.interviewDraft = this.createInterviewDraft();
    this.modal = 'interview';
    this.closeMenu();
  }

  openMessage(candidate?: Candidate | null, event?: Event): void {
    event?.stopPropagation();
    if (candidate) {
      this.selectedCandidate = candidate;
    }
    this.messageDraft = this.createMessageDraft();
    this.modal = 'message';
    this.closeMenu();
  }

  openReject(candidate?: Candidate | null, event?: Event): void {
    event?.stopPropagation();
    if (candidate) {
      this.selectedCandidate = candidate;
    }
    this.rejectReason = '';
    this.modal = 'reject';
    this.closeMenu();
  }

  openExport(): void {
    this.modal = 'export';
  }

  closeModal(): void {
    this.modal = '';
    this.pendingBatchAction = '';
  }

  changeCandidateStatus(candidate: Candidate, status: CandidateStatus): void {
    const previous = candidate.status;
    if (previous === status) {
      return;
    }
    candidate.status = status;
    candidate.timeline = [
      ...candidate.timeline,
      { time: this.nowLabel(), action: `状态更新为${this.statusLabel(status)}`, operator: '宇节跳动 HRBP' },
    ];
    this.showToast(`${candidate.name} 已更新为${this.statusLabel(status)}。`);
  }

  submitInterview(): void {
    const targets = this.batchTargetsOrSelected();
    targets.forEach((candidate) => this.changeCandidateStatus(candidate, 'interviewing'));
    this.clearSelection();
    this.closeModal();
    this.showToast(`已安排 ${targets.length} 位候选人进入面试流程。`);
  }

  updateMessageTemplate(template: string): void {
    this.messageDraft.template = template;
    const name = this.selectedCandidate?.name || '候选人';
    const job = this.selectedCandidate?.jobTitle || '投递岗位';
    const content: Record<string, string> = {
      邀请面试: `${name}同学你好，你投递的${job}已通过初筛，想邀请你参加下一轮面试，请确认可沟通时间。`,
      简历通过通知: `${name}同学你好，你的简历与${job}匹配度较高，我们将尽快与你确认后续安排。`,
      补充材料通知: `${name}同学你好，为了更完整评估岗位匹配度，请补充项目作品、成绩单或实习证明材料。`,
      'Offer 沟通': `${name}同学你好，关于${job}的 Offer 沟通已进入下一步，我们希望与你确认入职意向和时间。`,
      不合适通知: `${name}同学你好，感谢你投递${job}。经过综合评估，本次暂不进入后续流程，祝你求职顺利。`,
    };
    this.messageDraft.content = content[template] || '';
  }

  submitMessage(): void {
    const targets = this.batchTargetsOrSelected();
    this.clearSelection();
    this.closeModal();
    this.showToast(`消息已发送给 ${targets.length} 位候选人。`);
  }

  submitReject(): void {
    if (!this.rejectReason) {
      this.showToast('请先选择不合适原因。');
      return;
    }
    const targets = this.batchTargetsOrSelected();
    targets.forEach((candidate) => this.changeCandidateStatus(candidate, 'rejected'));
    this.clearSelection();
    this.closeModal();
    this.showToast(`已标记 ${targets.length} 位候选人为不合适。`);
  }

  addToTalentPool(candidate?: Candidate | null, event?: Event): void {
    event?.stopPropagation();
    const target = candidate || this.selectedCandidate;
    if (!target) {
      this.showToast('请先选择候选人。');
      return;
    }
    if (!target.tags.includes('人才库')) {
      target.tags = [...target.tags, '人才库'];
    }
    this.showToast(`${target.name} 已加入人才库。`);
    this.closeMenu();
  }

  exportData(type: string): void {
    const count = type.includes('全部') ? this.candidates.length : this.filteredCandidates().length;
    this.closeModal();
    this.showToast(`${type}已生成，包含 ${count} 位候选人。`);
  }

  startBatch(action = '批量操作'): void {
    if (!this.selectedIds.size) {
      this.showToast('请先勾选候选人，再进行批量操作。');
      return;
    }
    this.pendingBatchAction = action;
    this.modal = 'batchConfirm';
  }

  confirmBatchAction(): void {
    const action = this.pendingBatchAction;
    if (action.includes('通过')) {
      this.selectedCandidates().forEach((candidate) => this.changeCandidateStatus(candidate, 'passed'));
      this.clearSelection();
      this.closeModal();
      this.showToast('已批量标记为筛选通过。');
      return;
    }
    if (action.includes('面试')) {
      this.modal = 'interview';
      return;
    }
    if (action.includes('消息')) {
      this.modal = 'message';
      return;
    }
    if (action.includes('不合适')) {
      this.modal = 'reject';
      return;
    }
    this.closeModal();
  }

  handleQuickAction(action: string): void {
    if (action === '筛选') {
      this.selectStatus('pending');
      this.showToast('已进入批量筛选视图。');
      return;
    }
    if (action === '消息') {
      this.openMessage();
      return;
    }
    if (action === '面试') {
      this.openInterview();
      return;
    }
    this.openExport();
  }

  handleSuggestion(suggestion: FollowSuggestion): void {
    this.selectedJob = '全部职位';
    this.selectedSchool = '全部学校';
    this.searchTerm = '';
    this.onlyHighMatch = false;
    this.backlogOnly = false;
    if (suggestion.id === 'stale-pending') {
      this.selectedStatus = 'all';
      this.backlogOnly = true;
    }
    if (suggestion.id === 'backend-interview') {
      this.selectedJob = '后端开发工程师（校招）';
      this.selectedStatus = 'passed';
    }
    if (suggestion.id === 'high-match') {
      this.onlyHighMatch = true;
      this.selectedStatus = 'all';
    }
    if (suggestion.id === 'cloud-jd') {
      this.selectedJob = '云原生平台工程师';
      this.selectedStatus = 'all';
    }
    this.page = 1;
    this.selectedIds.clear();
    this.insightDetail = {
      title: suggestion.title,
      reason: suggestion.text,
      impact: suggestion.id === 'cloud-jd' ? '影响云原生岗位的候选人转化和 JD 吸引力。' : '影响候选人等待体验和 HR 处理时效。',
      action: suggestion.id === 'cloud-jd' ? '建议补充技术栈、成长路径和团队项目案例。' : '建议优先批量筛选、发送消息并安排下一步。',
      benefit: suggestion.id === 'cloud-jd' ? '预计筛选通过率提升 8%-12%。' : '预计平均处理时长缩短 0.4 天。',
    };
    this.showToast('已根据 AI 建议更新筛选条件。');
  }

  applyHighMatchInsight(): void {
    this.selectedJob = '全部职位';
    this.selectedSchool = '全部学校';
    this.searchTerm = '';
    this.onlyHighMatch = true;
    this.backlogOnly = false;
    this.selectedStatus = 'all';
    this.page = 1;
    this.selectedIds.clear();
  }

  applyBacklogInsight(): void {
    this.selectedJob = '全部职位';
    this.selectedSchool = '全部学校';
    this.searchTerm = '';
    this.onlyHighMatch = false;
    this.backlogOnly = true;
    this.selectedStatus = 'all';
    this.page = 1;
    this.selectedIds.clear();
  }

  toggleMenu(candidateId: string, event: Event): void {
    event.stopPropagation();
    this.openMenuId = this.openMenuId === candidateId ? '' : candidateId;
  }

  closeMenu(): void {
    this.openMenuId = '';
  }

  setPage(page: number): void {
    this.page = Math.min(Math.max(page, 1), this.totalPages());
  }

  setPageSize(size: number | string): void {
    this.pageSize = Number(size);
    this.page = 1;
  }

  statusLabel(status: StatusFilter): string {
    if (status === 'all') {
      return '全部';
    }
    return STATUS_META[status].label;
  }

  statusClass(status: CandidateStatus): string {
    return STATUS_META[status].className;
  }

  matchLevel(score: number): { label: string; className: string } {
    if (score > 85) {
      return { label: '高匹配', className: 'high' };
    }
    if (score >= 70) {
      return { label: '较匹配', className: 'medium' };
    }
    return { label: '需复核', className: 'low' };
  }

  candidateInitial(name: string): string {
    return name.slice(0, 1);
  }

  sparklinePoints(values: number[]): string {
    const max = Math.max(...values);
    const min = Math.min(...values);
    const spread = max - min || 1;
    return values
      .map((value, index) => {
        const x = 4 + (index / Math.max(values.length - 1, 1)) * 54;
        const y = 30 - ((value - min) / spread) * 22;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }

  private batchTargetsOrSelected(): Candidate[] {
    const selected = this.selectedCandidates();
    if (selected.length) {
      return selected;
    }
    return this.selectedCandidate ? [this.selectedCandidate] : this.pagedCandidates().slice(0, 1);
  }

  private isStatusFilter(value: string): value is StatusFilter {
    return ['all', 'pending', 'processing', 'passed', 'interviewing', 'offer', 'hired', 'rejected'].includes(value);
  }

  highMatchCandidates(): Candidate[] {
    return this.candidates.filter((candidate) => candidate.matchScore >= 85);
  }

  backlogCandidates(): Candidate[] {
    return this.candidates.filter((candidate) => this.isBacklogCandidate(candidate));
  }

  resumeQualityScore(): number {
    if (!this.candidates.length) {
      return 0;
    }
    return Math.round(this.candidates.reduce((sum, candidate) => sum + candidate.matchScore, 0) / this.candidates.length);
  }

  private isBacklogCandidate(candidate: Candidate): boolean {
    return candidate.status === 'pending' || candidate.status === 'processing';
  }

  private isBacklogCompatibleStatus(status: StatusFilter): boolean {
    return status === 'all' || status === 'pending' || status === 'processing';
  }

  private syncStatusToUrl(status: StatusFilter): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: status === 'all' ? { status: null } : { status },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  showToast(message: string): void {
    this.toast = message;
    window.setTimeout(() => {
      if (this.toast === message) {
        this.toast = '';
      }
    }, 2600);
  }

  private nowLabel(): string {
    const now = new Date();
    return `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  private createInterviewDraft(): InterviewDraft {
    return {
      type: '一面',
      interviewer: '技术面试官 A',
      time: '2026-06-28T14:30',
      mode: '线上',
      link: 'https://meeting.neooffer.cn/hrbp/interview',
      note: '重点验证项目深度、团队协作和岗位稳定性。',
      notify: true,
    };
  }

  private createMessageDraft(): MessageDraft {
    const draft = { template: '邀请面试', content: '' };
    window.setTimeout(() => this.updateMessageTemplate(draft.template));
    return draft;
  }

  private createCandidates(): Candidate[] {
    const seed: Candidate[] = [
      this.seedCandidate('C0001', '张一鸣', 'candidate1@neu.edu.cn', '13800010001', '清华大学', '计算机科学与技术', '硕士', '后端开发工程师（校招）', '北京', 84, 'pending', '校招', ['校招'], ['Java', 'Python', 'Spring Cloud', 'MySQL']),
      this.seedCandidate('C0002', '李思雨', 'candidate2@neu.edu.cn', '13800010002', '北京大学', '软件工程', '硕士', '算法工程师（校招）', '北京', 91, 'passed', '校招', ['校招', '高匹配'], ['机器学习', '推荐算法', 'Python', 'PyTorch']),
      this.seedCandidate('C0003', '王浩然', 'candidate3@neu.edu.cn', '13800010003', '浙江大学', '人工智能', '硕士', '产品经理（校招）', '上海', 74, 'interviewing', '官网投递', ['校招'], ['用户研究', '数据分析', 'A/B Test', 'SQL']),
      this.seedCandidate('C0004', '陈思雨', 'candidate4@neu.edu.cn', '13800010004', '上海交通大学', '数据科学与大数据技术', '本科', '后端开发工程师（校招）', '北京', 81, 'processing', '宣讲会', ['校招', '待跟进'], ['Java', 'Kafka', 'Redis', '数据建模']),
      this.seedCandidate('C0005', '周子涵', 'candidate5@neu.edu.cn', '13800010005', '复旦大学', '计算机科学与技术', '硕士', '算法工程师（校招）', '北京', 88, 'pending', '内推', ['校招', '内推'], ['C++', '深度学习', '竞赛经历', 'Python']),
      this.seedCandidate('C0006', '赵明轩', 'candidate6@neu.edu.cn', '13800010006', '东北大学', '软件工程', '本科', '云原生平台工程师', '沈阳', 69, 'rejected', '官网投递', ['校招'], ['Go', 'Kubernetes', 'Linux', 'Docker']),
      this.seedCandidate('C0007', '许若琳', 'candidate7@neu.edu.cn', '13800010007', '北京大学', '数据科学与大数据技术', '硕士', '数据分析管培生', '北京', 93, 'offer', '猎头直聘', ['高匹配'], ['SQL', 'Python', '商业分析', '可视化']),
      this.seedCandidate('C0008', '林嘉诚', 'candidate8@neu.edu.cn', '13800010008', '浙江大学', '计算机科学与技术', '本科', '后端开发工程师（校招）', '北京', 86, 'hired', '内推', ['校招', '高匹配'], ['Java', '分布式系统', 'Redis', '团队协作']),
    ];

    const target = {
      pending: 200,
      processing: 128,
      passed: 286,
      interviewing: 172,
      offer: 96,
      hired: 54,
      rejected: 348,
    };
    const generated = [...seed];
    const current = seed.reduce<Record<CandidateStatus, number>>(
      (acc, candidate) => ({ ...acc, [candidate.status]: acc[candidate.status] + 1 }),
      { pending: 0, processing: 0, passed: 0, interviewing: 0, offer: 0, hired: 0, rejected: 0 },
    );
    const names = ['顾清扬', '何予安', '沈知夏', '唐亦辰', '苏景行', '蒋云舒', '陆嘉宁', '宋思远', '魏子墨', '谢南星', '韩若白', '孟星河'];
    const schools = this.schools.slice(1);
    const majors = ['计算机科学与技术', '软件工程', '人工智能', '数据科学与大数据技术', '信息安全', '自动化'];
    const jobs = this.jobs.slice(1);
    const sources: CandidateSource[] = ['校招', '内推', '宣讲会', '官网投递', '猎头直聘'];
    let index = seed.length + 1;
    (Object.keys(target) as CandidateStatus[]).forEach((status) => {
      while (current[status] < target[status]) {
        const name = names[index % names.length];
        const school = schools[index % schools.length];
        const major = majors[index % majors.length];
        const job = jobs[index % jobs.length];
        const scoreBase = status === 'rejected' ? 58 : status === 'offer' || status === 'hired' ? 88 : status === 'passed' ? 82 : 72;
        const score = Math.min(96, Math.max(55, scoreBase + (index % 13)));
        generated.push(
          this.seedCandidate(
            `C${String(index).padStart(4, '0')}`,
            name,
            `candidate${index}@neu.edu.cn`,
            `138${String(10000000 + index).slice(-8)}`,
            school,
            major,
            index % 3 === 0 ? '硕士' : '本科',
            job,
            index % 4 === 0 ? '上海' : index % 5 === 0 ? '沈阳' : '北京',
            score,
            status,
            sources[index % sources.length],
            index % 5 === 0 ? ['校招', '内推'] : ['校招'],
            ['Java', 'Python', 'SQL', '团队协作', '项目管理'].slice(0, 3 + (index % 3)),
          ),
        );
        current[status] += 1;
        index += 1;
      }
    });
    return generated;
  }

  private seedCandidate(
    id: string,
    name: string,
    email: string,
    phone: string,
    school: string,
    major: string,
    degree: string,
    jobTitle: string,
    jobCity: string,
    matchScore: number,
    status: CandidateStatus,
    source: CandidateSource,
    tags: string[],
    skills: string[],
  ): Candidate {
    const numericId = Number(id.replace(/\D/g, '')) || 1;
    return {
      id,
      name,
      avatar: AVATARS[numericId % AVATARS.length],
      email,
      phone,
      school,
      major,
      degree,
      jobTitle,
      jobCity,
      jobType: '研发',
      matchScore,
      status,
      source,
      appliedAt: `2026-06-${String(10 - (numericId % 7)).padStart(2, '0')} ${String(9 + (numericId % 8)).padStart(2, '0')}:30`,
      tags,
      skills,
      highlights: ['Java / Python 基础扎实', '有后端项目经历', '参与过算法竞赛', '英语六级', '有团队协作经历'],
      risks: ['实习经历较少', '项目深度需要面试进一步验证', '对长期到岗意愿需要确认'],
      timeline: [
        { time: '06-09 14:30', action: '投递岗位', operator: '候选人' },
        { time: '06-09 15:20', action: 'AI 初筛完成', operator: 'NeoOffer AI' },
        { time: '06-10 09:30', action: 'HR 查看简历', operator: '宇节跳动 HRBP' },
        { time: '06-10 16:00', action: `标记${STATUS_META[status].label}`, operator: '招聘负责人' },
      ],
    };
  }
}
