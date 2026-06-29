import { Injectable } from '@angular/core';

export interface StudentApplicationItem {
  id: number;
  title: string;
  company: string;
  city: string;
  salary: string;
  status: '已投递' | '简历筛选' | '面试中' | 'Offer' | '已撤回';
  progress: number;
  updatedAt: string;
  nextAction: string;
  tags: string[];
}

export interface StudentFavoriteItem {
  id: number;
  type: '岗位' | '资源' | '校友';
  title: string;
  source: string;
  meta: string;
  fit: number;
  savedAt: string;
  tags: string[];
}

export interface ResumeSection {
  key: string;
  title: string;
  score: number;
  status: string;
  content: string;
}

export interface StudentSettings {
  realName: string;
  email: string;
  phone: string;
  targetRole: string;
  targetCity: string;
  jobAlert: boolean;
  interviewAlert: boolean;
  weeklyReport: boolean;
  publicProfile: boolean;
}

@Injectable({ providedIn: 'root' })
export class StudentInteractionService {
  private readonly applicationsKey = 'neuoffer_student_applications';
  private readonly favoritesKey = 'neuoffer_student_favorites';
  private readonly resumeKey = 'neuoffer_student_resume';
  private readonly settingsKey = 'neuoffer_student_settings';
  private readonly downloadsKey = 'neuoffer_student_downloads';

  applications(): StudentApplicationItem[] {
    return this.read(this.applicationsKey, this.defaultApplications());
  }

  saveApplications(items: StudentApplicationItem[]): void {
    this.write(this.applicationsKey, items);
  }

  favorites(): StudentFavoriteItem[] {
    return this.read(this.favoritesKey, this.defaultFavorites());
  }

  saveFavorites(items: StudentFavoriteItem[]): void {
    this.write(this.favoritesKey, items);
  }

  resumeSections(): ResumeSection[] {
    return this.read(this.resumeKey, this.defaultResumeSections());
  }

  saveResumeSections(items: ResumeSection[]): void {
    this.write(this.resumeKey, items);
  }

  settings(): StudentSettings {
    return this.read(this.settingsKey, this.defaultSettings());
  }

  saveSettings(settings: StudentSettings): void {
    this.write(this.settingsKey, settings);
  }

  addApplicationFromFavorite(item: StudentFavoriteItem): StudentApplicationItem {
    const applications = this.applications();
    const existing = applications.find((application) => application.title === item.title && application.company === item.source);
    if (existing) {
      return existing;
    }
    const application: StudentApplicationItem = {
      id: Date.now(),
      title: item.title,
      company: item.source,
      city: item.meta.split(' · ')[0] || '待确认',
      salary: item.meta.includes('K') ? item.meta : '薪资面议',
      status: '已投递',
      progress: 25,
      updatedAt: this.today(),
      nextAction: '等待企业查看简历',
      tags: item.tags,
    };
    this.saveApplications([application, ...applications]);
    return application;
  }

  downloadTextFile(title: string, content: string): string {
    const fileName = `${this.fileSafeName(title)}.txt`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
    this.recordDownload(title, fileName);
    return fileName;
  }

  buildApplicationReport(items: StudentApplicationItem[]): string {
    return [
      'NeuOffer 我的投递进度报告',
      `生成时间：${new Date().toLocaleString()}`,
      '',
      ...items.map((item, index) => [
        `${index + 1}. ${item.company} · ${item.title}`,
        `状态：${item.status}`,
        `进度：${item.progress}%`,
        `下一步：${item.nextAction}`,
        `标签：${item.tags.join(' / ')}`,
      ].join('\n')),
    ].join('\n\n');
  }

  buildResumeText(sections: ResumeSection[], settings: StudentSettings): string {
    return [
      `${settings.realName} - ${settings.targetRole}`,
      `邮箱：${settings.email}`,
      `电话：${settings.phone}`,
      `意向城市：${settings.targetCity}`,
      '',
      ...sections.map((section) => [
        `【${section.title}】`,
        section.content,
        `完成度：${section.score}% · ${section.status}`,
      ].join('\n')),
    ].join('\n\n');
  }

  buildSettingsExport(settings: StudentSettings): string {
    return [
      'NeuOffer 设置导出',
      `生成时间：${new Date().toLocaleString()}`,
      `姓名：${settings.realName}`,
      `邮箱：${settings.email}`,
      `电话：${settings.phone}`,
      `目标岗位：${settings.targetRole}`,
      `目标城市：${settings.targetCity}`,
      `岗位提醒：${settings.jobAlert ? '开启' : '关闭'}`,
      `面试提醒：${settings.interviewAlert ? '开启' : '关闭'}`,
      `周报：${settings.weeklyReport ? '开启' : '关闭'}`,
      `公开求职画像：${settings.publicProfile ? '开启' : '关闭'}`,
    ].join('\n');
  }

  private recordDownload(title: string, fileName: string): void {
    const downloads = this.read<{ title: string; fileName: string; time: string }[]>(this.downloadsKey, []);
    this.write(this.downloadsKey, [{ title, fileName, time: new Date().toLocaleString() }, ...downloads].slice(0, 20));
  }

  private defaultApplications(): StudentApplicationItem[] {
    return [
      { id: 1, title: '算法工程师-推荐系统方向', company: '字节跳动', city: '北京', salary: '30-50K · 14薪', status: '面试中', progress: 72, updatedAt: '今天 09:30', nextAction: '准备二面：推荐系统项目深挖', tags: ['机器学习', 'Python', '推荐系统'] },
      { id: 2, title: '产品经理（校园招聘）', company: '腾讯', city: '深圳', salary: '20-35K · 16薪', status: '简历筛选', progress: 48, updatedAt: '昨天 16:40', nextAction: '补充作品集链接，提高通过率', tags: ['产品设计', '需求分析', '用户研究'] },
      { id: 3, title: '软件开发工程师（C++方向）', company: '华为', city: '上海', salary: '18-30K · 15薪', status: '已投递', progress: 28, updatedAt: '05-22 14:30', nextAction: '等待 HR 查看，可准备笔试', tags: ['C/C++', 'Linux', '分布式'] },
      { id: 4, title: '后端开发实习生', company: '美团', city: '北京', salary: '300-450/天', status: 'Offer', progress: 100, updatedAt: '05-18 11:20', nextAction: '对比 Offer 条件并确认入职时间', tags: ['Java', 'Spring', '实习'] },
    ];
  }

  private defaultFavorites(): StudentFavoriteItem[] {
    return [
      { id: 1, type: '岗位', title: '数据分析实习生', source: '美团', meta: '北京 · 300-450/天', fit: 90, savedAt: '今天', tags: ['数据分析', 'SQL', '实习'] },
      { id: 2, type: '岗位', title: '后端开发工程师', source: '阿里云', meta: '杭州 · 22-38K', fit: 87, savedAt: '昨天', tags: ['Java', '云计算', '后端'] },
      { id: 3, type: '资源', title: '互联网行业洞察报告（2025）', source: '资源库', meta: 'PDF · 5.4k 次下载', fit: 84, savedAt: '05-21', tags: ['行业洞察', '互联网'] },
      { id: 4, type: '校友', title: '李学长 · 产品经理', source: '腾讯', meta: '可内推岗位 3 个', fit: 82, savedAt: '05-20', tags: ['校友直推', '产品'] },
    ];
  }

  private defaultResumeSections(): ResumeSection[] {
    return [
      { key: 'profile', title: '个人优势', score: 86, status: '较完整', content: '东北大学计算机科学与技术专业，具备后端开发、数据分析和机器学习项目经验，目标岗位为算法/后端方向。' },
      { key: 'education', title: '教育经历', score: 92, status: '优秀', content: '东北大学 · 计算机科学与技术 · 本科 · GPA 3.7/4.0，核心课程包含数据结构、操作系统、机器学习。' },
      { key: 'project', title: '项目经历', score: 78, status: '待强化', content: '校园招聘推荐系统：完成用户画像、召回排序与可视化看板，推荐准确率提升 18%。' },
      { key: 'skill', title: '技能证书', score: 74, status: '可补充', content: 'Python、Java、C/C++、SQL、Linux、Spring Boot、PyTorch；英语六级。' },
    ];
  }

  private defaultSettings(): StudentSettings {
    return {
      realName: '张三',
      email: 'student1@neu.edu.cn',
      phone: '13800000000',
      targetRole: '算法工程师 / 后端开发',
      targetCity: '北京、上海、深圳',
      jobAlert: true,
      interviewAlert: true,
      weeklyReport: true,
      publicProfile: false,
    };
  }

  private today(): string {
    return new Date().toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
  }

  private fileSafeName(value: string): string {
    return value.replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, '-');
  }

  private read<T>(key: string, fallback: T): T {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }
    try {
      return JSON.parse(raw) as T;
    } catch {
      localStorage.removeItem(key);
      return fallback;
    }
  }

  private write<T>(key: string, value: T): void {
    localStorage.setItem(key, JSON.stringify(value));
  }
}
