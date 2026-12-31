import { JobCategoryId } from '@/types';

export type AuthStackParamList = {
  RegisterLanguage: undefined;
  Register: undefined;
  Login: undefined;
  ForgotPassword: { initialMobile?: string } | undefined;
};

export type OnboardingStackParamList = {
  Onboarding: undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  FindJobsTab:
    | {
        initialCategory?: JobCategoryId | 'all';
        initialTrade?: string;
        initialCity?: string;
        initialSort?: 'newest' | 'salary' | 'nearby';
      }
    | undefined;
  WorkTab:
    | {
        initialStage?: 'offers' | 'active' | 'current' | 'upcoming' | 'completed';
        initialOfferSubTab?: 'requests' | 'jobOffers';
      }
    | undefined;
  ProfileTab: undefined;
};

export type MainStackParamList = {
  MainTabs: undefined;
  JobCategories: undefined;
  JobDetails: { jobId: string };
  ApplyJob: { jobId: string };
  ApplicationSuccess: {
    applicationId: string;
    jobId: string;
    jobTitle?: string;
    companyName?: string;
  };
  SavedJobs: undefined;
  MyApplications: undefined;
  Notifications: undefined;
  EditProfile: undefined;
  HelpSupport: undefined;
  Settings: undefined;
  DeleteAccount: undefined;
};
