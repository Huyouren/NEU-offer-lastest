import { Component, EventEmitter, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { UserProfileOnboardingData } from '../../models/user-profile-onboarding.model';
import { UserProfileOnboardingService } from '../../services/user-profile-onboarding.service';

type MultiSelectField =
  | 'opportunityTypes'
  | 'targetPositions'
  | 'skills'
  | 'certificates'
  | 'painPoints'
  | 'preferredCities'
  | 'jobPreferences'
  | 'recommendationNeeds';

interface IntroProfileOption {
  id: string;
  icon: 'compass' | 'briefcase' | 'target' | 'file' | 'message' | 'chart';
  title: string;
  description: string;
}

interface OnboardingStep {
  eyebrow: string;
  title: string;
  description: string;
}

@Component({
  selector: 'app-user-profile-onboarding',
  imports: [FormsModule, RouterLink],
  templateUrl: './user-profile-onboarding.component.html',
  styleUrl: './user-profile-onboarding.component.css',
})
export class UserProfileOnboardingComponent {
  @Output() readonly completed = new EventEmitter<void>();
  @Output() readonly dismissed = new EventEmitter<void>();

  readonly steps: OnboardingStep[] = [
    {
      eyebrow: 'PROFILE',
      title: '先认识一下你',
      description: '我们会根据你的专业、目标岗位和求职阶段，为你推荐更合适的内容',
    },
    {
      eyebrow: 'STEP 1',
      title: '你的身份',
      description: '告诉我们你的学习阶段与专业信息，后续会用于画像和简历基础资料预填。',
    },
    {
      eyebrow: 'STEP 2',
      title: '你的求职目标',
      description: '选择你正在关注的机会类型和目标岗位方向。',
    },
    {
      eyebrow: 'STEP 3',
      title: '你的能力标签',
      description: '选择技能、商业能力和证书经历，也可以添加自定义标签。',
    },
    {
      eyebrow: 'STEP 4',
      title: '求职阶段与困难',
      description: '这些信息会帮助小优助手给出更贴近当前状态的建议。',
    },
    {
      eyebrow: 'STEP 5',
      title: '推荐偏好',
      description: '设置你希望 NeuOffer 重点帮助你的方向、城市和岗位偏好。',
    },
    {
      eyebrow: 'DONE',
      title: '你的 NeuOffer 求职画像已生成',
      description: '画像将保存到本地，并同步到个人信息与简历基础资料，不覆盖你手动填写过的内容。',
    },
  ];

  readonly introOptions: IntroProfileOption[] = [
    { id: 'explore', icon: 'compass', title: '还在探索方向', description: '先了解适合自己的岗位和成长路径。' },
    { id: 'internship', icon: 'briefcase', title: '正在找实习', description: '优先获取实习机会、投递提醒和简历建议。' },
    { id: 'campus', icon: 'target', title: '准备校招全职', description: '聚焦校招岗位、宣讲会和面试准备节奏。' },
    { id: 'resume', icon: 'file', title: '想优化简历', description: '根据专业和技能补全简历基础资料。' },
    { id: 'interview', icon: 'message', title: '准备面试', description: '围绕目标岗位生成模拟面试和复盘建议。' },
    { id: 'growth', icon: 'chart', title: '提升求职能力', description: '推荐资源、经验贴和阶段性成长任务。' },
  ];

  readonly gradeOptions = ['大一', '大二', '大三', '大四', '研究生', '已毕业'];
  readonly opportunityOptions = ['校招全职', '实习', '暑期实习', '科研助理', '管培生', '考研/保研信息', '比赛项目', '企业宣讲会'];
  readonly positionOptions = ['产品经理', '算法工程师', '前端开发', '后端开发', '数据分析', '财务管培生', '审计', '咨询', '运营', '市场', '人力资源', '供应链', '其他'];
  readonly technicalSkillOptions = ['Python', 'Java', 'C++', 'React', 'Vue', 'SQL', '机器学习', '数据分析'];
  readonly businessSkillOptions = ['财务分析', '商业分析', '市场调研', '项目管理', 'PPT 汇报', '数据可视化'];
  readonly generalSkillOptions = ['英语', '沟通表达', '团队协作', '学生干部经历', '竞赛经历', '论文写作'];
  readonly certificateOptions = ['英语四级', '英语六级', '雅思', '托福', 'CPA 备考', '计算机二级', '普通话证书', '教师资格证'];
  readonly jobStageOptions = ['刚开始了解', '正在完善简历', '正在投递', '准备面试', '正在比较 Offer', '暂时迷茫', '考研/保研与就业之间纠结'];
  readonly painPointOptions = ['不知道适合什么岗位', '简历不知道怎么写', '投递没有反馈', '面试紧张', '缺少项目经历', '不清楚企业要求', '不知道如何准备大厂', '情绪压力比较大', '时间规划混乱'];
  readonly recommendationOptions = ['每天推荐高匹配岗位', '提醒投递截止时间', '推送宣讲会信息', '帮我优化简历', '帮我模拟面试', '推荐校友经验贴', '推荐成长资源', '记录求职进度'];
  readonly cityOptions = ['沈阳', '北京', '上海', '深圳', '广州', '杭州', '成都', '南京', '西安', '不限城市'];
  readonly preferenceOptions = ['薪资待遇', '平台规模', '成长空间', '稳定性', '专业匹配', '城市位置', '工作强度', '转正机会', '企业文化'];

  profile = this.createEmptyProfile();
  stepIndex = 0;
  selectedIntroOption = 'explore';
  customSkill = '';
  customCertificate = '';

  constructor(private readonly onboarding: UserProfileOnboardingService) {}

  currentStep(): OnboardingStep {
    return this.steps[this.stepIndex] || this.steps[0];
  }

  progressPercent(): number {
    return Math.round(((this.stepIndex + 1) / this.steps.length) * 100);
  }

  selectIntroOption(option: IntroProfileOption): void {
    this.selectedIntroOption = option.id;
  }

  start(): void {
    this.applyIntroOption();
    this.stepIndex = 1;
  }

  next(): void {
    if (this.stepIndex < this.steps.length - 1) {
      this.stepIndex += 1;
    }
  }

  back(): void {
    if (this.stepIndex > 0) {
      this.stepIndex -= 1;
    }
  }

  skip(): void {
    this.dismissed.emit();
  }

  finish(): void {
    const now = new Date().toISOString();
    this.onboarding.completeProfile({
      ...this.profile,
      profileCompleted: true,
      createdAt: this.profile.createdAt || now,
      updatedAt: now,
    });
    this.completed.emit();
  }

  selectGrade(grade: string): void {
    this.profile = { ...this.profile, grade };
  }

  selectJobStage(jobStage: string): void {
    this.profile = { ...this.profile, jobStage };
  }

  toggle(field: MultiSelectField, value: string): void {
    const current = this.profile[field];
    this.profile = {
      ...this.profile,
      [field]: current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    };
  }

  isSelected(field: MultiSelectField, value: string): boolean {
    return this.profile[field].includes(value);
  }

  addCustomSkill(): void {
    const value = this.customSkill.trim();
    if (!value) {
      return;
    }
    if (!this.profile.skills.includes(value)) {
      this.profile = { ...this.profile, skills: [...this.profile.skills, value] };
    }
    this.customSkill = '';
  }

  addCustomCertificate(): void {
    const value = this.customCertificate.trim();
    if (!value) {
      return;
    }
    if (!this.profile.certificates.includes(value)) {
      this.profile = { ...this.profile, certificates: [...this.profile.certificates, value] };
    }
    this.customCertificate = '';
  }

  summaryText(values: string[]): string {
    return values.length ? values.join(' / ') : '待完善';
  }

  private applyIntroOption(): void {
    if (this.selectedIntroOption === 'internship') {
      this.profile = { ...this.profile, opportunityTypes: this.unique([...this.profile.opportunityTypes, '实习']) };
    }
    if (this.selectedIntroOption === 'campus') {
      this.profile = { ...this.profile, opportunityTypes: this.unique([...this.profile.opportunityTypes, '校招全职']) };
    }
    if (this.selectedIntroOption === 'resume') {
      this.profile = { ...this.profile, recommendationNeeds: this.unique([...this.profile.recommendationNeeds, '帮我优化简历']) };
    }
    if (this.selectedIntroOption === 'interview') {
      this.profile = {
        ...this.profile,
        jobStage: this.profile.jobStage || '准备面试',
        recommendationNeeds: this.unique([...this.profile.recommendationNeeds, '帮我模拟面试']),
      };
    }
    if (this.selectedIntroOption === 'growth') {
      this.profile = { ...this.profile, recommendationNeeds: this.unique([...this.profile.recommendationNeeds, '推荐成长资源']) };
    }
  }

  private createEmptyProfile(): UserProfileOnboardingData {
    const now = new Date().toISOString();
    return {
      profileCompleted: false,
      grade: '',
      school: '东北大学',
      college: '',
      major: '',
      opportunityTypes: [],
      targetPositions: [],
      skills: [],
      certificates: [],
      jobStage: '',
      painPoints: [],
      preferredCities: [],
      jobPreferences: [],
      recommendationNeeds: [],
      createdAt: now,
      updatedAt: now,
    };
  }

  private unique(values: string[]): string[] {
    return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
  }
}
