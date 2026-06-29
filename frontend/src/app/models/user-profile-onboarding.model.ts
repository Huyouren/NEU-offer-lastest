export interface UserProfileOnboardingData {
  profileCompleted: boolean;
  grade: string;
  school: string;
  college: string;
  major: string;
  opportunityTypes: string[];
  targetPositions: string[];
  skills: string[];
  certificates: string[];
  jobStage: string;
  painPoints: string[];
  preferredCities: string[];
  jobPreferences: string[];
  recommendationNeeds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ProfileSyncResult {
  profile: UserProfileOnboardingData;
  filledFields: string[];
  mergedFields: string[];
  suggestedFields: string[];
  syncedAt: string;
}
