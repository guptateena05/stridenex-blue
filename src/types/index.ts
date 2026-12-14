export type Language = 'en' | 'hi' | 'mr' | 'ta' | 'gu';

export type JobCategoryId =
  | 'electrician'
  | 'plumber'
  | 'driver'
  | 'construction'
  | 'delivery'
  | 'security'
  | 'factory'
  | 'housekeeping'
  | 'painter'
  | 'helper';

export type CityName =
  | 'Jaipur'
  | 'Delhi'
  | 'Noida'
  | 'Gurugram'
  | 'Pune'
  | 'Mumbai';

export type ShiftType = 'day' | 'night' | 'rotational';

export type ApplicationStatus =
  | 'applied'
  | 'reviewing'
  | 'shortlisted'
  | 'interview'
  | 'hired';

export type WorkStage = 'current' | 'upcoming' | 'completed';

export type AvailabilityStatus = 'Available for Work' | 'Busy / On Assignment';

export type PayUnit = 'Per Month' | 'Per Day';

export type LocationMode = 'Manual City' | 'GPS Auto-Detect';

export interface TradeCategoryOption {
  name: string;
  trade_name: string;
  trade_code?: string | null;
  icon_name?: string | null;
}

export interface CityOption {
  name: string;
}

export type SkillProficiency = 'Beginner' | 'Intermediate' | 'Expert';

export interface WorkerSkillRow {
  skill_name: string;
  proficiency: SkillProficiency | string;
}

export interface WorkerCertificationRow {
  certificate_name: string;
  issuing_authority?: string;
  certificate_file?: string | null;
}

export interface FileUploadAsset {
  uri: string;
  name: string;
  type: string;
}

export interface WorkerDocumentRow {
  name?: string;
  document_type:
    | 'ID Proof'
    | 'ITI Certificate'
    | 'Police Verification'
    | 'Driving / Forklift License'
    | 'Other';
  masked_number?: string;
  document_file?: string | null;
  uploaded_on?: string;
}

export interface WorkerHistoryRow {
  company_name: string;
  role_title: string;
  employment_status: 'Currently Working' | 'Past Job';
  start_date: string;
  end_date?: string | null;
  location?: string;
  work_summary?: string;
}

export interface WorkerProfileApiData {
  name: string; // e.g. WP-000001
  user: string;
  full_name: string;
  mobile_no: string;
  mobile_verified: number;
  profile_photo?: string | null;
  resume?: string | null;
  preferred_language: Language;
  primary_trade: string;
  secondary_trades?: string | null;
  years_of_experience: number;
  headline?: string | null;
  availability_status: AvailabilityStatus;
  expected_pay_amount: number;
  expected_pay_unit: PayUnit;
  preferred_shift: string;
  max_travel_km: number;
  languages_spoken?: string | null;
  location_mode: LocationMode;
  city: string;
  district?: string | null;
  state?: string | null;
  area_locality?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  skills: WorkerSkillRow[];
  certifications: WorkerCertificationRow[];
  documents: WorkerDocumentRow[];
  work_history: WorkerHistoryRow[];
}

export interface JobCategoryItem {
  id: JobCategoryId;
  accentColor: string;
  bgColor: string;
}

export type WorkType = 'Full-Time' | 'Contract' | 'Daily Wage';

export interface BlueNotificationItem {
  name: string;
  title: string;
  body: string;
  document_type?: string | null;
  document_name?: string | null;
  type?: string;
  read: number; // 0 | 1
  creation: string;
}

export interface NotificationsResponse {
  unread_count: number;
  items: BlueNotificationItem[];
}

export interface BlueJobItem {
  name: string;
  job_title: string;
  industry?: string | null;
  company_name?: string | null;
  industry_sector?: string | null;
  trade_category: string;
  work_type?: string | null;
  shift_type?: string | null;
  shift_timing?: string | null;
  duration_label?: string | null;
  salary_from?: number | null;
  salary_to?: number | null;
  pay_unit?: PayUnit | string | null;
  openings?: number | null;
  site_city?: string | null;
  location?: string | null;
  distance_km?: number | null;
  facilities_provided?: string | null;
  last_date?: string | null;
  published_on?: string | null;
  is_saved?: boolean;
  is_applied?: boolean;
}

export interface BlueJobDetailItem extends BlueJobItem {
  job_description?: string | null;
  experience?: string | null;
  safety_requirements?: string | null;
  contact_person?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
}

export interface ListJobsResponse {
  total: number;
  items: BlueJobItem[];
}

export interface DashboardWorkerSummary {
  name: string;
  full_name: string;
  primary_trade: string;
  years_of_experience: number;
  availability_status: AvailabilityStatus;
  preferred_language: Language;
  location_mode: LocationMode;
  city: string;
}

export interface DashboardKpis {
  pending_offers: number;
  active_applications: number;
  matching_jobs: number;
  unread_notifications: number;
}

export interface DashboardPendingRequest {
  name?: string;
  job_profile?: string;
  job_title?: string;
  company_name?: string;
  message?: string;
  status?: string;
  creation?: string;
}

export interface DashboardResponse {
  worker: DashboardWorkerSummary;
  kpis: DashboardKpis;
  pending_requests: DashboardPendingRequest[];
  recommended_jobs: BlueJobItem[];
}

export interface JobListing {
  id: string;
  titleEn: string;
  titleHi: string;
  companyEn: string;
  companyHi: string;
  city: string;
  areaEn: string;
  areaHi: string;
  category: JobCategoryId;
  tradeCategory?: string;
  industrySector?: string;
  workType?: string;
  shiftTiming?: string;
  durationLabel?: string;
  salaryMin: number;
  salaryMax: number;
  salaryPeriod: 'month' | 'day';
  workingHoursEn: string;
  workingHoursHi: string;
  shift: ShiftType;
  experienceEn: string;
  experienceHi: string;
  descriptionEn: string;
  descriptionHi: string;
  requirementsEn: string[];
  requirementsHi: string[];
  facilitiesProvided?: string;
  safetyRequirements?: string;
  contactPerson?: string;
  contactEmail?: string;
  contactPhone?: string;
  distanceKm?: number | null;
  lastDate?: string | null;
  publishedOn?: string | null;
  isSaved?: boolean;
  isApplied?: boolean;
  vacancies: number;
  isNearby: boolean;
  isRecommended: boolean;
  postedDaysAgo: number;
  verified: boolean;
}

export interface JobApplication {
  id: string;
  jobId: string;
  appliedAt: string;
  availability: 'immediate' | 'threeDays' | 'nextWeek';
  note: string;
  status: ApplicationStatus;
}

export interface WorkAssignment {
  id: string;
  titleEn: string;
  titleHi: string;
  companyEn: string;
  companyHi: string;
  city: CityName;
  areaEn: string;
  areaHi: string;
  category: JobCategoryId;
  stage: WorkStage;
  shiftTimeEn: string;
  shiftTimeHi: string;
  dateLabelEn: string;
  dateLabelHi: string;
  payLabelEn: string;
  payLabelHi: string;
  supervisorName: string;
  supervisorPhone: string;
  checkedInToday?: boolean;
}

export interface AppNotification {
  id: string;
  titleEn: string;
  titleHi: string;
  bodyEn: string;
  bodyHi: string;
  timeEn: string;
  timeHi: string;
  read: boolean;
  type: 'application' | 'job' | 'work';
  documentType?: string | null;
  documentName?: string | null;
  rawType?: string;
}

export interface UserProfile {
  workerId: string;
  userEmail: string;
  firstName: string;
  lastName: string;
  mobile: string;
  mobileVerified: boolean;
  city: string;
  areaLocality: string;
  district: string;
  state: string;
  locationMode: LocationMode;
  latitude?: number | null;
  longitude?: number | null;
  maxTravelKm: number;
  primaryTrade: string;
  secondaryTrades?: string;
  skill: JobCategoryId;
  experience: 'fresher' | '1to2' | '3to5' | '5plus';
  yearsOfExperience: number;
  headline: string;
  availabilityStatus: AvailabilityStatus;
  expectedSalary: number;
  expectedPayUnit: PayUnit;
  preferredShift: 'Day Shift' | 'Night Shift' | 'Rotational Shift';
  languagesSpoken: string;
  profilePhoto?: string;
  resumeUrl?: string;
  skillsListEn: string;
  skillsListHi: string;
  skills: WorkerSkillRow[];
  certifications: WorkerCertificationRow[];
  documents: WorkerDocumentRow[];
  workHistory: WorkerHistoryRow[];
}

export interface AppSettings {
  pushNotifications: boolean;
  jobAlerts: boolean;
  preferredCity: string;
}
