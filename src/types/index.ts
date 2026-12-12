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

export interface WorkerSkillRow {
  skill_name: string;
  proficiency: string;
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

export interface JobListing {
  id: string;
  titleEn: string;
  titleHi: string;
  companyEn: string;
  companyHi: string;
  city: CityName;
  areaEn: string;
  areaHi: string;
  category: JobCategoryId;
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
