export type Language =
  | 'en'
  | 'hi'
  | 'bn'
  | 'mr'
  | 'gu'
  | 'pa'
  | 'ta'
  | 'te'
  | 'kn'
  | 'ml'
  | 'or'
  | 'as'
  | 'ur'
  | 'sa'
  | 'ks'
  | 'kok'
  | 'mni'
  | 'ne'
  | 'sd'
  | 'brx'
  | 'doi'
  | 'mai'
  | 'sat';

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

export type BlueApplicationStatus =
  | 'Applied'
  | 'Under Review'
  | 'Shortlisted'
  | 'Site Trial / Call'
  | 'Offer'
  | 'Hired'
  | 'Rejected'
  | 'Withdrawn';

export type ApplicationStatus = BlueApplicationStatus;

export type DocumentVerificationStatus =
  | 'Pending'
  | 'Under Review'
  | 'Verified'
  | 'Rejected';

export type DirectRequestKind = 'Direct Request' | 'Formal Job Offer';

export type DirectRequestStatus =
  | 'Pending'
  | 'Accepted'
  | 'Declined'
  | 'Expired';

export type MessageReferenceDoctype =
  | 'Industry Direct Request'
  | 'Worker Job Application';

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

export interface EducationOption {
  qualification: string;
  specializations: string[];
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
  name?: string;
  certificate_name: string;
  issuing_authority?: string;
  certificate_file?: string | null;
}

export interface WorkerDocumentViewParams {
  document_id?: string;
  certification_id?: string;
  file_type?: 'profile_photo' | 'resume';
  file_url?: string;
  download?: 0 | 1;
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
  highest_qualification?: string | null;
  specialization?: string | null;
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

export interface ApplicationDocumentItem {
  name: string;
  document_type: WorkerDocumentRow['document_type'] | string;
  masked_number?: string | null;
  document_file?: string | null;
  verification_status: DocumentVerificationStatus | string;
  verified_by_user?: string | null;
  verified_on?: string | null;
  verification_remarks?: string | null;
}

export interface ApplyToJobDocumentInput {
  document_type: WorkerDocumentRow['document_type'] | string;
  masked_number?: string;
  document_file: string;
}

export interface ApplyToJobPayload {
  job_profile: string;
  expected_pay?: number;
  available_from?: string;
  resume?: string;
  locker_document_ids?: string[];
  documents?: ApplyToJobDocumentInput[];
}

export interface WorkerApplicationSummary {
  name: string;
  worker?: string;
  job_profile: string;
  industry?: string | null;
  company_name?: string | null;
  job_title: string;
  job_location?: string | null;
  application_date: string;
  status: BlueApplicationStatus | string;
  expected_pay?: number | null;
  available_from?: string | null;
  status_updated_on?: string | null;
  shared_documents_count?: number | null;
}

export interface WorkerApplicationDetail extends WorkerApplicationSummary {
  worker: string;
  resume?: string | null;
  industry_remarks?: string | null;
  application_documents: ApplicationDocumentItem[];
}

export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  industry?: string | null;
  jobLocation?: string | null;
  appliedAt: string;
  status: BlueApplicationStatus;
  expectedPay?: number | null;
  availableFrom?: string | null;
  statusUpdatedOn?: string | null;
  sharedDocumentsCount: number;
  resume?: string | null;
  industryRemarks?: string | null;
  applicationDocuments?: ApplicationDocumentItem[];
}

export interface DirectRequestItem {
  name: string;
  request_kind: DirectRequestKind | string;
  worker?: string;
  industry?: string | null;
  company_name?: string | null;
  industry_city?: string | null;
  job_profile?: string | null;
  role_title: string;
  offered_pay_display?: string | null;
  offered_pay_amount?: number | null;
  pay_unit?: PayUnit | string | null;
  start_date?: string | null;
  duration_text?: string | null;
  work_site?: string | null;
  sent_by_name?: string | null;
  expires_on?: string | null;
  supervisor_note?: string | null;
  reporting_instructions?: string | null;
  status: DirectRequestStatus | string;
  responded_on?: string | null;
  creation?: string | null;
}

export interface RequestMessageItem {
  name: string;
  reference_doctype?: MessageReferenceDoctype | string;
  reference_name?: string;
  sender_user?: string;
  sender_type: 'Worker' | 'Industry' | string;
  message_text: string;
  sent_at: string;
}

export interface MyWorkJobOfferItem {
  source_type: 'Job Application' | string;
  reference_name: string;
  job_profile: string;
  industry?: string | null;
  company_name?: string | null;
  job_title: string;
  trade_category?: string | null;
  work_type?: string | null;
  shift_type?: string | null;
  shift_timing?: string | null;
  salary_from?: number | null;
  salary_to?: number | null;
  pay_unit?: PayUnit | string | null;
  site_city?: string | null;
  location?: string | null;
  start_date?: string | null;
  status: string;
  updated_on?: string | null;
}

export interface MyWorkActiveWorkItem {
  source_type: 'Job Application' | 'Direct Request' | string;
  reference_name: string;
  job_profile?: string | null;
  industry?: string | null;
  company_name?: string | null;
  job_title: string;
  trade_category?: string | null;
  work_type?: string | null;
  shift_type?: string | null;
  shift_timing?: string | null;
  salary_from?: number | null;
  salary_to?: number | null;
  pay_unit?: PayUnit | string | null;
  offered_pay_display?: string | null;
  site_city?: string | null;
  location?: string | null;
  start_date?: string | null;
  status: string;
  updated_on?: string | null;
}

export interface MyWorkResponse {
  job_offers: MyWorkJobOfferItem[];
  active_work: MyWorkActiveWorkItem[];
}

export interface WorkAssignment {
  id: string;
  titleEn: string;
  titleHi: string;
  companyEn: string;
  companyHi: string;
  city: string;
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
  highestQualification?: string;
  specialization?: string;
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

// Phase 4: Helpdesk Support Tickets & Account Management
export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface TicketAttachment {
  file_name: string;
  file_url: string;
  file_size?: number;
  uploaded_at?: string;
}

export interface TicketSummary {
  ticket_id: string;
  subject: string;
  status: string;
  priority: TicketPriority | string;
  creation: string;
  modified?: string;
}

export interface TicketComment {
  comment_id: string;
  comment_by: string;
  message: string;
  created_at: string;
  is_user: boolean;
  attachments?: TicketAttachment[];
}

export interface TicketDetail {
  ticket_id: string;
  subject: string;
  description: string;
  status: string;
  priority: TicketPriority | string;
  created_at: string;
  attachments?: TicketAttachment[];
  comments: TicketComment[];
}

export interface UpdateWorkerEmailData {
  user: string;
  worker_id: string;
  message: string;
}

// Account Deletion APIs
export interface AccountDeletionUserSummary {
  email?: string;
  mobile_no?: string;
  full_name?: string;
  user_types?: string[];
}

export interface AccountDeletionPreview {
  user?: AccountDeletionUserSummary;
  can_delete?: boolean;
  blockers?: unknown;
  warnings?: unknown;
  will_be_deleted?: unknown;
  will_be_retained?: unknown;
}

export interface RequestWebDeletionOtpPayload {
  mobile_no?: string;
  email?: string;
}

export interface RequestWebDeletionOtpResponse {
  success?: boolean;
  message?: string;
  email?: string;
  mobile_no?: string;
  expires_in_minutes?: number;
  expires_in_seconds?: number;
}

export interface VerifyWebDeletionOtpPayload {
  mobile_no?: string;
  email?: string;
  otp: string;
}

export interface VerifyWebDeletionOtpResponse {
  success: boolean;
  deletion_token: string;
  expires_in_seconds?: number;
  email?: string;
  mobile_no?: string;
  preview?: AccountDeletionPreview;
  message?: string;
}

export interface ConfirmAccountDeletionPayload {
  mobile_no?: string;
  email?: string;
  deletion_token?: string;
  confirm_text: 'DELETE' | string;
  reason?: string;
}

export interface ConfirmAccountDeletionResponse {
  success?: boolean;
  message?: string;
  deleted_at?: string;
  user_types?: string[];
  deleted_summary?: Record<string, unknown>;
  retained_summary?: Record<string, unknown>;
  retention_policy_note?: string;
  receipt?: Record<string, unknown>;
}
