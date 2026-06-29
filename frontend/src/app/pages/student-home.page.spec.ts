import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';

import { StudentHomePage } from './student-home.page';

describe('StudentHomePage interactions', () => {
  beforeEach(async () => {
    localStorage.setItem(
      'neuoffer_user',
      JSON.stringify({
        id: 6,
        username: 'student1',
        real_name: '张三',
        role: 'student',
        email: 'student1@neu.edu.cn',
      }),
    );

    await TestBed.configureTestingModule({
      imports: [StudentHomePage],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('records saved jobs, weekly filters, and profile summary actions', () => {
    const fixture = TestBed.createComponent(StudentHomePage);
    const component = fixture.componentInstance;

    component.toggleSavedJob('后端开发工程师');
    component.selectWeekFilter();
    component.showProfileSummary();

    expect(component.isSavedJob('后端开发工程师')).toBe(true);
    expect(component.activityLog[0]).toContain('求职画像完成度 72%');
    expect(component.activityLog).toContain('成长任务已切换为本周视图');
    expect(component.activityLog).toContain('已收藏「后端开发工程师」，同步到成长中心');
  });

  it('filters module items when a tab is selected', () => {
    const fixture = TestBed.createComponent(StudentHomePage);
    const component = fixture.componentInstance;
    const resources = component.modules.resources;

    component.selectModuleTab(resources, '专家咨询');

    expect(component.filteredModuleItems(resources).map((item) => item.title)).toEqual(['一对一专家咨询']);
    expect(component.activityLog[0]).toBe('丰富的求职资源库 已切换到「专家咨询」');
  });

  it('covers module action feedback branches', () => {
    const fixture = TestBed.createComponent(StudentHomePage);
    const component = fixture.componentInstance;

    const click = (action: string, title = `${action}条目`) => {
      component.handleModuleAction(component.modules.referrals, {
        title,
        subtitle: '测试',
        detail: '测试详情',
        meta: '测试状态',
        tags: ['测试'],
        action,
      });
      return component.activityLog[0];
    };

    expect(click('发起咨询', '李学长')).toBe('已发起「李学长」预约，等待确认');
    expect(click('立即投递', '产品策略实习生')).toBe('已提交「产品策略实习生」投递，并加入成长中心追踪');
    expect(click('申请直推', '王学姐')).toBe('已提交「王学姐」直推申请，等待校友确认');
    expect(click('联系', '赵学长')).toBe('已向「赵学长」发送联系请求');
    expect(click('加入清单', '后端开发工程师')).toBe('已将「后端开发工程师」加入岗位清单');
    expect(click('开始模拟', '后端一面准备')).toBe('小优已启动「后端一面准备」任务');
  });

  it('creates downloadable files for resource, report, and referral actions', () => {
    const fixture = TestBed.createComponent(StudentHomePage);
    const component = fixture.componentInstance;
    const anchor = document.createElement('a');
    const click = vi.spyOn(anchor, 'click').mockImplementation(() => undefined);
    vi.spyOn(document, 'createElement').mockReturnValue(anchor);
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:neuoffer');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    component.downloadResource({ title: '测试资源', type: 'PDF' });
    expect(anchor.download).toBe('测试资源.txt');
    expect(component.activityLog[0]).toBe('已下载「测试资源」');

    component.handleAccentAction(component.modules.growth);
    expect(anchor.download).toBe('NeuOffer成长报告.txt');
    expect(component.activityLog[0]).toBe('已下载「NeuOffer成长报告」');

    component.handleAccentAction(component.modules.referrals);
    expect(anchor.download).toBe('校友直推亮点说明.txt');
    expect(component.activityLog[0]).toBe('已下载「校友直推亮点说明」');
    expect(click).toHaveBeenCalledTimes(3);
  });

  it('handles accent actions for expert consultation, AI plan, job plan, and anonymous question', () => {
    const fixture = TestBed.createComponent(StudentHomePage);
    const component = fixture.componentInstance;
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    component.handleAccentAction(component.modules.resources);
    expect(component.activityLog[0]).toBe('已提交一对一专家咨询预约意向');

    component.handleAccentAction(component.modules.assistant);
    expect(component.activityLog[0]).toBe('小优已生成今日求职计划');

    component.handleAccentAction(component.modules.jobs);
    expect(component.activityLog[0]).toBe('小优已生成投递计划，并同步到成长中心');
    expect(navigate).toHaveBeenCalledWith('/student/growth');

    component.handleAccentAction(component.modules.community);
    expect(component.activityLog[0]).toBe('已打开匿名提问编辑器');
  });
});
