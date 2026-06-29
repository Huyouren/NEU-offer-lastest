import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { ApiResponse } from '../models/api.model';
import { CompanyApplicationsPayload, CompanyOverview } from '../models/company.model';
import { Application, Job } from '../models/job.model';
import { CompanyService } from '../services/company.service';
import { JobsService } from '../services/jobs.service';
import { CompanyConsolePage } from './company-console.page';

const jobs: Job[] = [
  {
    id: 1,
    title: '云计算后端工程师',
    company_name: '华为技术有限公司',
    job_type: 'fulltime',
    location: '深圳',
    salary_range: '18k-28k',
    description: '参与云平台研发',
    requirements: 'Python',
    status: 'active',
    publisher_id: 8,
    application_count: 2,
  },
  {
    id: 2,
    title: 'AI 算法实习生',
    company_name: '华为技术有限公司',
    job_type: 'internship',
    location: '沈阳',
    salary_range: '250-350元/天',
    description: '参与智能匹配实验',
    requirements: 'PyTorch',
    status: 'closed',
    publisher_id: 8,
    application_count: 1,
  },
];

const applications: Application[] = [
  {
    id: 11,
    job_id: 1,
    user_id: 21,
    status: 'submitted',
    cover_letter: '我完成过 Flask + Angular 项目。',
    created_at: '2026-06-09 10:00:00',
    job: jobs[0],
    applicant: {
      id: 21,
      username: 'student1',
      email: 'student1@neu.edu.cn',
      role: 'student',
      real_name: '张三',
      is_verified: true,
    },
  },
];

const overview: CompanyOverview = {
  profile: {
    id: 8,
    username: 'huawei',
    email: 'hr@huawei.com',
    role: 'company',
    company_name: '华为技术有限公司',
    company_description: '全球领先的ICT基础设施和智能终端提供商',
    is_verified: true,
    created_at: '2026-06-09 09:00:00',
  },
  cards: {
    total_jobs: 2,
    active_jobs: 1,
    closed_jobs: 1,
    total_applications: 3,
    pending_applications: 1,
    interview_applications: 1,
    accepted_applications: 1,
  },
  pipeline: {
    submitted: 1,
    pending: 0,
    viewed: 0,
    interview: 1,
    accepted: 1,
    rejected: 0,
  },
  jobs,
  recent_applications: applications,
};

function apiResponse<T>(data: T): ApiResponse<T> {
  return { data, message: 'ok', error: null };
}

describe('CompanyConsolePage', () => {
  let companyService: {
    overview: ReturnType<typeof vi.fn>;
    applications: ReturnType<typeof vi.fn>;
  };
  let jobsService: {
    updateApplicationStatus: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    localStorage.setItem(
      'neuoffer_user',
      JSON.stringify({
        id: 8,
        username: 'huawei',
        email: 'hr@huawei.com',
        role: 'company',
        company_name: '华为技术有限公司',
        is_verified: true,
      }),
    );

    companyService = {
      overview: vi.fn(() => of(apiResponse(overview))),
      applications: vi.fn(() =>
        of(
          apiResponse<CompanyApplicationsPayload>({
            applications,
            pagination: { page: 1, per_page: 12, total: applications.length, pages: 1 },
          }),
        ),
      ),
    };
    jobsService = {
      updateApplicationStatus: vi.fn(() => of(apiResponse({ application: applications[0] }))),
      update: vi.fn((_id: number, value: Partial<Job>) => of(apiResponse({ job: { ...jobs[0], ...value } }))),
    };

    await TestBed.configureTestingModule({
      imports: [CompanyConsolePage],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: CompanyService, useValue: companyService },
        { provide: JobsService, useValue: jobsService },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('renders the reference-style company talent console shell', async () => {
    const fixture = TestBed.createComponent(CompanyConsolePage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('h1')?.textContent).toContain('欢迎回来');
    expect(compiled.textContent).toContain('企业人才智能中台');
    expect(compiled.textContent).toContain('企业首页');
    expect(compiled.textContent).toContain('投递管理');
    expect(compiled.textContent).toContain('人才发现');
    expect(compiled.textContent).toContain('招聘进度总览');
    expect(compiled.textContent).toContain('高匹配人才推荐');
  });

  it('keeps the candidate queue available inside the applications module', async () => {
    const fixture = TestBed.createComponent(CompanyConsolePage);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.switchView('applications');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain('投递管理');
    expect(compiled.textContent).toContain('云计算后端工程师');
    expect(compiled.textContent).toContain('张三');
  });

  it('matches the reference top navigation highlight for side modules', async () => {
    const fixture = TestBed.createComponent(CompanyConsolePage);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;

    component.switchView('applications');
    expect(component.activeTop).toBe('');

    component.switchView('talent');
    expect(component.activeTop).toBe('talent');

    component.switchView('publish');
    expect(component.activeTop).toBe('home');
  });

  it('loads candidates when a pipeline status is selected', () => {
    const fixture = TestBed.createComponent(CompanyConsolePage);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    component.setStatus('interview');

    expect(component.selectedStatus).toBe('interview');
    expect(companyService.applications).toHaveBeenLastCalledWith({
      status: 'interview',
      job_id: '',
      page: 1,
    });
  });

  it('updates candidate and job status through backend services', () => {
    const fixture = TestBed.createComponent(CompanyConsolePage);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    component.updateApplication(applications[0], 'interview');
    component.toggleJob(jobs[0]);

    expect(jobsService.updateApplicationStatus).toHaveBeenCalledWith(11, 'interview');
    expect(jobsService.update).toHaveBeenCalledWith(1, { status: 'closed' });
  });

  it('renders reference-style direct hire recommendation reasons', async () => {
    const fixture = TestBed.createComponent(CompanyConsolePage);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.switchView('hunt');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const reasons = Array.from(compiled.querySelectorAll('.reason-list li')).map((item) =>
      item.textContent?.trim(),
    );

    expect(reasons).toHaveLength(3);
    expect(reasons.join(' ')).toContain('推荐系统相关实习经历');
    expect(compiled.querySelector('.spotlight-card.reference-compact')).not.toBeNull();
  });
});
