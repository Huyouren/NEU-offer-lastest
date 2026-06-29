import { Injectable } from '@angular/core';

import { ProfileSyncResult, UserProfileOnboardingData } from '../models/user-profile-onboarding.model';

type StorageRecord = Record<string, unknown>;

@Injectable({ providedIn: 'root' })
export class UserProfileOnboardingService {
  private readonly completedKey = 'neuoffer_profile_completed';
  private readonly profileKey = 'neuoffer_user_profile';
  private readonly userInfoKey = 'neuoffer_user_info';
  private readonly resumeDataKey = 'neuoffer_resume_data';
  private readonly syncLogKey = 'neuoffer_profile_resume_sync_log';
  private readonly studentSettingsKey = 'neuoffer_student_settings';
  private readonly studentResumeKey = 'neuoffer_student_resume';
  private readonly authUserKey = 'neuoffer_user';

  hasCompleted(): boolean {
    return localStorage.getItem(this.completedKey) === 'true';
  }

  savedProfile(): UserProfileOnboardingData | null {
    return this.read<UserProfileOnboardingData | null>(this.profileKey, null);
  }

  completeProfile(profile: UserProfileOnboardingData): ProfileSyncResult {
    const savedProfile = this.saveProfile(profile);
    return this.syncProfileToResume(savedProfile);
  }

  saveProfile(profile: UserProfileOnboardingData): UserProfileOnboardingData {
    const now = new Date().toISOString();
    const savedProfile: UserProfileOnboardingData = {
      ...profile,
      profileCompleted: true,
      createdAt: profile.createdAt || now,
      updatedAt: now,
    };

    localStorage.setItem(this.profileKey, JSON.stringify(savedProfile));
    localStorage.setItem(this.completedKey, 'true');
    return savedProfile;
  }

  reopenOnboarding(): void {
    localStorage.removeItem(this.completedKey);
  }

  syncProfileToResume(profile: UserProfileOnboardingData): ProfileSyncResult {
    const result: ProfileSyncResult = {
      profile,
      filledFields: [],
      mergedFields: [],
      suggestedFields: [],
      syncedAt: new Date().toISOString(),
    };

    this.syncUserInfo(profile, result);
    this.syncStructuredResumeData(profile, result);
    this.syncStudentSettings(profile, result);
    this.syncStudentResumeSections(profile, result);
    this.appendSyncLog(result);

    return result;
  }

  private syncUserInfo(profile: UserProfileOnboardingData, result: ProfileSyncResult): void {
    const userInfo = this.readRecord(this.userInfoKey);

    this.fillScalar(userInfo, 'grade', profile.grade, result);
    this.fillScalar(userInfo, 'school', profile.school, result);
    this.fillScalar(userInfo, 'college', profile.college, result);
    this.fillScalar(userInfo, 'major', profile.major, result);
    this.mergeArray(userInfo, 'targetPositions', profile.targetPositions, result);
    this.mergeArray(userInfo, 'preferredCities', profile.preferredCities, result);
    this.mergeArray(userInfo, 'opportunityTypes', profile.opportunityTypes, result);
    this.fillScalar(userInfo, 'jobStage', profile.jobStage, result);
    this.mergeArray(userInfo, 'painPoints', profile.painPoints, result);
    this.mergeArray(userInfo, 'recommendationNeeds', profile.recommendationNeeds, result);

    userInfo['source'] = userInfo['source'] || 'profile_onboarding';
    userInfo['updatedAt'] = new Date().toISOString();
    this.write(this.userInfoKey, userInfo);
  }

  private syncStructuredResumeData(profile: UserProfileOnboardingData, result: ProfileSyncResult): void {
    const resumeData = this.readRecord(this.resumeDataKey);
    const education = this.ensureRecord(resumeData, 'education');

    this.fillScalar(education, 'school', profile.school, result);
    this.fillScalar(education, 'college', profile.college, result);
    this.fillScalar(education, 'major', profile.major, result);
    this.fillScalar(education, 'grade', profile.grade, result);
    this.mergeArray(resumeData, 'skills', profile.skills, result);
    this.mergeArray(resumeData, 'certificates', profile.certificates, result);
    this.mergeArray(resumeData, 'targetPositions', profile.targetPositions, result);
    this.mergeArray(resumeData, 'preferredCities', profile.preferredCities, result);
    this.mergeArray(resumeData, 'jobPreferences', profile.jobPreferences, result);
    this.mergeArray(resumeData, 'recommendationNeeds', profile.recommendationNeeds, result);

    resumeData['source'] = resumeData['source'] || 'profile_onboarding';
    resumeData['updatedAt'] = new Date().toISOString();
    this.write(this.resumeDataKey, resumeData);
  }

  private syncStudentSettings(profile: UserProfileOnboardingData, result: ProfileSyncResult): void {
    const currentSettings = this.readRecord(this.studentSettingsKey);
    const authUser = this.readRecord(this.authUserKey);
    const hasExistingSettings = Object.keys(currentSettings).length > 0;
    const targetRole = profile.targetPositions.join(' / ');
    const targetCity = profile.preferredCities.join('、');

    if (!hasExistingSettings) {
      const defaultSettings = {
        realName: this.asString(authUser['real_name']) || this.asString(authUser['username']) || 'NeuOffer同学',
        email: this.asString(authUser['email']),
        phone: '',
        targetRole,
        targetCity,
        jobAlert: profile.recommendationNeeds.includes('每天推荐高匹配岗位'),
        interviewAlert: profile.recommendationNeeds.includes('帮我模拟面试'),
        weeklyReport: profile.recommendationNeeds.includes('记录求职进度'),
        publicProfile: false,
        source: 'profile_onboarding',
        updatedAt: new Date().toISOString(),
      };
      this.write(this.studentSettingsKey, defaultSettings);
      result.filledFields.push('studentSettings');
      return;
    }

    this.fillScalar(currentSettings, 'targetRole', targetRole, result);
    this.fillScalar(currentSettings, 'targetCity', targetCity, result);
    currentSettings['updatedAt'] = new Date().toISOString();
    this.write(this.studentSettingsKey, currentSettings);
  }

  private syncStudentResumeSections(profile: UserProfileOnboardingData, result: ProfileSyncResult): void {
    const raw = localStorage.getItem(this.studentResumeKey);
    if (raw) {
      result.suggestedFields.push('studentResumeSections');
      return;
    }

    const sections = [
      {
        key: 'profile',
        title: '个人优势',
        score: 68,
        status: '可继续完善',
        content: this.compact([
          profile.major ? `${profile.major}背景` : '',
          profile.targetPositions.length ? `目标方向：${profile.targetPositions.join(' / ')}` : '',
          profile.jobStage ? `当前阶段：${profile.jobStage}` : '',
          profile.painPoints.length ? `重点提升：${profile.painPoints.slice(0, 3).join('、')}` : '',
        ]),
        source: 'profile_onboarding',
      },
      {
        key: 'education',
        title: '教育经历',
        score: 72,
        status: '已根据画像预填',
        content: [profile.school, profile.college, profile.major, profile.grade].map((value) => value.trim()).filter(Boolean).join(' · '),
        source: 'profile_onboarding',
      },
      {
        key: 'project',
        title: '项目经历',
        score: 40,
        status: '待补充',
        content: '建议补充与目标岗位相关的课程项目、比赛项目或实习项目，并写清个人职责、技术栈和量化结果。',
        source: 'profile_onboarding',
      },
      {
        key: 'skill',
        title: '技能证书',
        score: profile.skills.length || profile.certificates.length ? 70 : 42,
        status: profile.skills.length || profile.certificates.length ? '已根据画像预填' : '待补充',
        content: this.compact([
          profile.skills.length ? `技能：${profile.skills.join('、')}` : '',
          profile.certificates.length ? `证书：${profile.certificates.join('、')}` : '',
        ]),
        source: 'profile_onboarding',
      },
    ];

    this.write(this.studentResumeKey, sections);
    result.filledFields.push('studentResumeSections');
  }

  private fillScalar(target: StorageRecord, key: string, value: string, result: ProfileSyncResult): void {
    const normalized = value.trim();
    if (!normalized) {
      return;
    }
    if (!this.isFilled(target[key])) {
      target[key] = normalized;
      result.filledFields.push(key);
      return;
    }
    if (target[key] !== normalized) {
      this.addSuggestion(target, key, normalized);
      result.suggestedFields.push(key);
    }
  }

  private mergeArray(target: StorageRecord, key: string, values: string[], result: ProfileSyncResult): void {
    const incoming = this.unique(values);
    if (!incoming.length) {
      return;
    }

    const current = this.asStringArray(target[key]);
    const merged = this.unique([...current, ...incoming]);
    target[key] = merged;

    if (!current.length) {
      result.filledFields.push(key);
      return;
    }
    if (merged.length !== current.length) {
      result.mergedFields.push(key);
    }
  }

  private addSuggestion(target: StorageRecord, key: string, value: string): void {
    const suggestions = this.ensureRecord(target, 'profileSuggestions');
    suggestions[key] = value;
  }

  private appendSyncLog(result: ProfileSyncResult): void {
    const logs = this.read<ProfileSyncResult[]>(this.syncLogKey, []);
    this.write(this.syncLogKey, [result, ...logs].slice(0, 20));
  }

  private ensureRecord(target: StorageRecord, key: string): StorageRecord {
    const value = target[key];
    if (this.isRecord(value)) {
      return value;
    }
    const next: StorageRecord = {};
    target[key] = next;
    return next;
  }

  private readRecord(key: string): StorageRecord {
    return this.read<StorageRecord>(key, {});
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

  private isRecord(value: unknown): value is StorageRecord {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  }

  private isFilled(value: unknown): boolean {
    if (Array.isArray(value)) {
      return value.length > 0;
    }
    if (typeof value === 'string') {
      return value.trim().length > 0;
    }
    return value !== undefined && value !== null;
  }

  private asString(value: unknown): string {
    return typeof value === 'string' ? value : '';
  }

  private asStringArray(value: unknown): string[] {
    if (Array.isArray(value)) {
      return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
    }
    if (typeof value === 'string' && value.trim()) {
      return [value.trim()];
    }
    return [];
  }

  private unique(values: string[]): string[] {
    return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
  }

  private compact(values: string[]): string {
    return values.map((value) => value.trim()).filter(Boolean).join('；');
  }
}
