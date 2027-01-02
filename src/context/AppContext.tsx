import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import {
  AppNotification,
  AppSettings,
  ApplyToJobPayload,
  AvailabilityStatus,
  BlueApplicationStatus,
  CityOption,
  DashboardResponse,
  DirectRequestItem,
  DirectRequestStatus,
  EducationOption,
  FileUploadAsset,
  JobApplication,
  JobCategoryId,
  JobListing,
  Language,
  MessageReferenceDoctype,
  MyWorkActiveWorkItem,
  MyWorkJobOfferItem,
  MyWorkResponse,
  RequestMessageItem,
  TradeCategoryOption,
  UserProfile,
  WorkAssignment,
  WorkerDocumentRow,
  WorkerProfileApiData,
} from '@/types';
import { tradeOptionToCategoryId } from '@/utils/tradeCategories';
import {
  hasValidGpsCoords,
  reverseGeocodeCoordinates,
} from '@/utils/geolocation';
import {
  changeAppLanguage,
  i18n,
  initI18n,
  isRtlLanguage,
  isValidLanguage,
  normalizeLanguage,
  translateEmploymentStatus,
  translateStatus,
} from '@/localization';
import { AppAlert } from '@/utils/appAlert';
import {
  clearLocalizedApiCaches,
  CREDENTIAL_KEYS,
  ListJobsParams,
  RegisterPayload,
  UpdateLocationPayload,
  UpdateProfilePayload,
  applyToJobApi,
  changePasswordApi,
  createTradeCategory,
  deleteWorkerDocument,
  getApplicationDetailApi,
  getCities,
  getDirectRequestsApi,
  getEducationOptions,
  getJobDetail,
  getMyApplicationsApi,
  getMyWorkApi,
  getNotifications,
  getRecommendedJobs,
  getRequestMessagesApi,
  getTradeCategories,
  getWorkerDashboard,
  getWorkerProfile,
  listJobs,
  loginWorker,
  logoutWorker,
  mapApplicationToJobApplication,
  mapBlueJobToListing,
  mapBlueNotification,
  markNotificationsRead,
  registerDeviceToken,
  registerWorker,
  respondToDirectRequestApi,
  respondToOfferApi,
  sendRequestMessageApi,
  shareApplicationDocumentsApi,
  toggleSaveJobApi,
  updateWorkerAvailability,
  updateWorkerEmailApi,
  updateWorkerLanguage,
  updateWorkerLocation,
  updateWorkerProfile,
  uploadFrappeFile,
  uploadWorkerDocument,
  withdrawApplicationApi,
} from '@/api/blueApi';

const STORAGE_KEYS = {
  AUTH: '@stridenex_blue_auth',
  LANG_SELECTED: '@stridenex_blue_lang_selected',
  PRE_AUTH_LANG_DIRTY: '@stridenex_blue_pre_auth_lang_dirty',
  NEEDS_ONBOARDING: '@stridenex_blue_needs_onboarding',
  LANGUAGE: '@stridenex_blue_language',
  PROFILE: '@stridenex_blue_profile',
  SAVED: '@stridenex_blue_saved_jobs',
  APPLICATIONS: '@stridenex_blue_applications',
  WORK: '@stridenex_blue_work',
  NOTIFICATIONS: '@stridenex_blue_notifications',
  SETTINGS: '@stridenex_blue_settings',
  DEVICE_ID: '@stridenex_blue_device_id',
  FCM_TOKEN: '@stridenex_blue_fcm_token',
} as const;

export interface SaveProfileInput extends UpdateProfilePayload {
  profilePhotoFile?: FileUploadAsset;
  resumeFile?: FileUploadAsset;
}

interface AppContextValue {
  hydrated: boolean;
  hasSelectedLanguage: boolean;
  isAuthenticated: boolean;
  authTokenHeader: string | null;
  needsOnboarding: boolean;
  language: Language;
  isRTL: boolean;
  userProfile: UserProfile;
  educationOptions: EducationOption[];
  educationOptionsLoading: boolean;
  tradeCategories: TradeCategoryOption[];
  tradeCategoriesLoading: boolean;
  cities: CityOption[];
  citiesLoading: boolean;
  jobs: JobListing[];
  jobsLoading: boolean;
  recommendedJobs: JobListing[];
  savedJobs: JobListing[];
  savedJobsLoading: boolean;
  dashboard: DashboardResponse | null;
  dashboardLoading: boolean;
  savedJobIds: string[];
  applications: JobApplication[];
  applicationsLoading: boolean;
  directRequests: DirectRequestItem[];
  directRequestsLoading: boolean;
  myWorkOffers: MyWorkJobOfferItem[];
  activeWorkItems: MyWorkActiveWorkItem[];
  myWorkLoading: boolean;
  workItems: WorkAssignment[];
  notifications: AppNotification[];
  notificationsLoading: boolean;
  unreadCount: number;
  settings: AppSettings;
  confirmInitialLanguage: (lang: Language) => void;
  setLanguage: (lang: Language) => void;
  openLanguagePicker: () => void;
  loadEducationOptions: (forceRefresh?: boolean) => Promise<EducationOption[]>;
  loadTradeCategories: (options?: {
    forceRefresh?: boolean;
    qualification?: string;
    specialization?: string;
  }) => Promise<TradeCategoryOption[]>;
  createCustomTrade: (tradeName: string) => Promise<TradeCategoryOption>;
  completeRegistration: (payload: RegisterPayload) => Promise<void>;
  loginWithPassword: (usr: string, password: string) => Promise<void>;
  refreshProfileFromServer: () => Promise<void>;
  refreshDashboard: () => Promise<void>;
  refreshRecommendedJobs: (limit?: number) => Promise<void>;
  refreshJobs: (
    params?: ListJobsParams,
  ) => Promise<{ total: number; items: JobListing[] }>;
  refreshSavedJobs: (options?: {
    limit?: number;
    offset?: number;
    append?: boolean;
  }) => Promise<{ total: number; items: JobListing[] }>;
  fetchJobDetail: (jobProfile: string) => Promise<JobListing>;
  refreshNotifications: (
    unreadOnly?: 0 | 1,
    options?: { limit?: number; offset?: number; append?: boolean },
  ) => Promise<AppNotification[]>;
  uploadPrivateFile: (file: FileUploadAsset) => Promise<string>;
  saveRemoteProfile: (payload: SaveProfileInput) => Promise<void>;
  toggleAvailabilityStatus: () => Promise<void>;
  saveRemoteLocation: (payload: UpdateLocationPayload) => Promise<void>;
  uploadDocumentToLocker: (payload: {
    document_id?: string;
    document_type: WorkerDocumentRow['document_type'];
    masked_number?: string;
    document_file?: string;
    file?: FileUploadAsset;
  }) => Promise<void>;
  deleteDocumentFromLocker: (documentId: string) => Promise<void>;
  registerPushDevice: (fcmToken?: string) => Promise<void>;
  postOnboardingLoginNotice: boolean;
  clearPostOnboardingLoginNotice: () => void;
  completeOnboarding: () => Promise<void>;
  toggleSaveJob: (jobId: string) => Promise<void>;
  isJobSaved: (jobId: string) => boolean;
  hasAppliedToJob: (jobId: string) => boolean;
  getApplicationForJob: (jobId: string) => JobApplication | undefined;
  refreshApplications: (
    status?: 'All' | BlueApplicationStatus,
    options?: { limit?: number; offset?: number; append?: boolean },
  ) => Promise<JobApplication[]>;
  fetchApplicationDetail: (applicationId: string) => Promise<JobApplication>;
  submitJobApplication: (payload: ApplyToJobPayload) => Promise<JobApplication>;
  withdrawJobApplication: (applicationId: string) => Promise<void>;
  shareDocsOnApplication: (payload: {
    application_id: string;
    locker_document_ids?: string[];
    documents?: ApplyToJobPayload['documents'];
  }) => Promise<JobApplication>;
  refreshDirectRequests: (
    status?: DirectRequestStatus,
    options?: { limit?: number; offset?: number; append?: boolean },
  ) => Promise<DirectRequestItem[]>;
  respondToDirectRequest: (
    requestId: string,
    action: 'Accepted' | 'Declined',
  ) => Promise<void>;
  refreshMyWork: () => Promise<MyWorkResponse | null>;
  respondToJobOffer: (
    applicationId: string,
    action: 'Accept' | 'Decline',
  ) => Promise<void>;
  fetchRequestMessages: (params: {
    reference_doctype?: MessageReferenceDoctype;
    reference_name: string;
    limit?: number;
    offset?: number;
  }) => Promise<RequestMessageItem[]>;
  sendMessageOnThread: (payload: {
    reference_doctype?: MessageReferenceDoctype;
    reference_name: string;
    message_text: string;
  }) => Promise<RequestMessageItem>;
  updateProfile: (updates: Partial<UserProfile>) => void;
  toggleWorkCheckIn: (workId: string) => void;
  completeWorkItem: (workId: string) => void;
  markNotificationRead: (notifId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateSettings: (updates: Partial<AppSettings>) => void;
  changePassword: (payload: {
    current_password: string;
    new_password: string;
    confirm_password: string;
  }) => Promise<string>;
  updateAccountEmail: (email: string) => Promise<{
    user: string;
    worker_id: string;
    message: string;
  }>;
  scrubAuthCredentialsOnly: () => Promise<void>;
  clearDeletedAccountSession: () => Promise<void>;
  logout: () => Promise<void>;
}

const EMPTY_AUTHENTICATED_PROFILE: UserProfile = {
  workerId: '',
  userEmail: '',
  firstName: '',
  lastName: '',
  mobile: '',
  mobileVerified: false,
  city: '',
  areaLocality: '',
  district: '',
  state: '',
  locationMode: 'Manual City',
  latitude: null,
  longitude: null,
  maxTravelKm: 25,
  highestQualification: '',
  specialization: '',
  primaryTrade: '',
  secondaryTrades: '',
  skill: 'electrician',
  experience: 'fresher',
  yearsOfExperience: 0,
  headline: '',
  availabilityStatus: 'Available for Work',
  expectedSalary: 0,
  expectedPayUnit: 'Per Month',
  preferredShift: 'Day Shift',
  languagesSpoken: '',
  profilePhoto: '',
  resumeUrl: '',
  skillsListEn: '',
  skillsListHi: '',
  skills: [],
  certifications: [],
  documents: [],
  workHistory: [],
};

const DEFAULT_SETTINGS: AppSettings = {
  pushNotifications: true,
  jobAlerts: true,
  preferredCity: 'All',
};

const INITIAL_SAVED_IDS: string[] = [];

const INITIAL_APPLICATIONS: JobApplication[] = [];

const INITIAL_WORK_ITEMS_EMPTY: WorkAssignment[] = [];

const STATIC_MOCK_WORK_IDS = new Set(['work-01', 'work-02', 'work-03']);

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildWorkItemsFromApi(
  directRequests: DirectRequestItem[],
  applications: JobApplication[],
  workHistory: UserProfile['workHistory'],
  existing: WorkAssignment[],
): WorkAssignment[] {
  const existingMap = new Map(existing.map(w => [w.id, w]));
  const today = todayIsoDate();
  const derived: WorkAssignment[] = [];

  for (const req of directRequests) {
    if (req.status !== 'Accepted') continue;
    const id = `req-${req.name}`;
    const prev = existingMap.get(id);
    const isUpcoming = Boolean(req.start_date && req.start_date > today);
    const stage: WorkAssignment['stage'] =
      prev?.stage === 'completed'
        ? 'completed'
        : isUpcoming
        ? 'upcoming'
        : 'current';
    const payDisplay =
      req.offered_pay_display ||
      (req.offered_pay_amount
        ? `₹${Math.round(Number(req.offered_pay_amount)).toLocaleString('en-IN')} ${req.pay_unit || ''}`.trim()
        : '—');
    const shiftText = req.duration_text || i18n.t('work:current.regularShift');
    const dateText =
      prev?.stage === 'completed'
        ? prev.dateLabelEn
        : req.start_date
        ? i18n.t(
            isUpcoming
              ? 'work:current.startsLabel'
              : 'work:current.startedLabel',
            { date: req.start_date },
          )
        : req.request_kind;
    derived.push({
      id,
      titleEn: req.role_title,
      titleHi: req.role_title,
      companyEn: req.company_name || req.industry || i18n.t('jobs:success.companyFallback'),
      companyHi: req.company_name || req.industry || i18n.t('jobs:success.companyFallback'),
      city: req.industry_city || '',
      areaEn: req.work_site || '',
      areaHi: req.work_site || '',
      category: 'helper',
      stage,
      shiftTimeEn: shiftText,
      shiftTimeHi: shiftText,
      dateLabelEn: dateText,
      dateLabelHi: dateText,
      payLabelEn: payDisplay,
      payLabelHi: payDisplay,
      supervisorName: req.sent_by_name || req.company_name || i18n.t('work:current.supervisor'),
      supervisorPhone: '',
      checkedInToday: prev?.checkedInToday ?? false,
    });
  }

  for (const app of applications) {
    if (app.status !== 'Hired') continue;
    const id = `app-${app.id}`;
    const prev = existingMap.get(id);
    const isUpcoming = Boolean(app.availableFrom && app.availableFrom > today);
    const stage: WorkAssignment['stage'] =
      prev?.stage === 'completed'
        ? 'completed'
        : isUpcoming
        ? 'upcoming'
        : 'current';
    const payLabel = app.expectedPay
      ? `₹${Math.round(app.expectedPay).toLocaleString('en-IN')}`
      : '—';
    const hiredLabel = translateStatus('Hired');
    const shiftText = i18n.t('work:current.regularShift');
    const dateText =
      prev?.stage === 'completed'
        ? prev.dateLabelEn
        : app.availableFrom
        ? `${isUpcoming ? i18n.t('work:current.startsLabel', { date: app.availableFrom }) : `${hiredLabel} • ${app.availableFrom}`}`
        : hiredLabel;
    derived.push({
      id,
      titleEn: app.jobTitle,
      titleHi: app.jobTitle,
      companyEn: app.companyName,
      companyHi: app.companyName,
      city: '',
      areaEn: app.jobLocation || '',
      areaHi: app.jobLocation || '',
      category: 'helper',
      stage,
      shiftTimeEn: shiftText,
      shiftTimeHi: shiftText,
      dateLabelEn: dateText,
      dateLabelHi: dateText,
      payLabelEn: payLabel,
      payLabelHi: payLabel,
      supervisorName: app.companyName,
      supervisorPhone: '',
      checkedInToday: prev?.checkedInToday ?? false,
    });
  }

  for (let i = 0; i < (workHistory || []).length; i++) {
    const hist = workHistory[i];
    const id = `hist-${i}-${hist.company_name}-${hist.role_title}`;
    const prev = existingMap.get(id);
    const stage: WorkAssignment['stage'] =
      prev?.stage === 'completed'
        ? 'completed'
        : hist.employment_status === 'Currently Working'
        ? 'current'
        : 'completed';
    const localizedEmploymentStatus = translateEmploymentStatus(
      hist.employment_status,
    );
    derived.push({
      id,
      titleEn: hist.role_title,
      titleHi: hist.role_title,
      companyEn: hist.company_name,
      companyHi: hist.company_name,
      city: '',
      areaEn: hist.location || '',
      areaHi: hist.location || '',
      category: 'helper',
      stage,
      shiftTimeEn: localizedEmploymentStatus,
      shiftTimeHi: localizedEmploymentStatus,
      dateLabelEn: `${hist.start_date}${hist.end_date ? ` - ${hist.end_date}` : ''}`,
      dateLabelHi: `${hist.start_date}${hist.end_date ? ` - ${hist.end_date}` : ''}`,
      payLabelEn: hist.work_summary || '—',
      payLabelHi: hist.work_summary || '—',
      supervisorName: hist.company_name,
      supervisorPhone: '',
      checkedInToday: prev?.checkedInToday ?? false,
    });
  }

  return derived;
}

function inferCategoryId(trade?: string): JobCategoryId {
  return tradeOptionToCategoryId(trade);
}

function yearsToBucket(years: number): UserProfile['experience'] {
  if (years < 1) return 'fresher';
  if (years <= 2) return '1to2';
  if (years <= 5) return '3to5';
  return '5plus';
}

function mapApiProfile(
  data: WorkerProfileApiData,
  prev: UserProfile,
): UserProfile {
  const parts = (data.full_name || '').trim().split(/\s+/);
  const firstName = parts[0] || prev.firstName;
  const lastName = parts.slice(1).join(' ');
  const years = Number(data.years_of_experience ?? 0);
  const skillsStr = Array.isArray(data.skills)
    ? data.skills.map(s => s.skill_name).join(', ')
    : '';

  return {
    ...prev,
    workerId: data.name || prev.workerId,
    userEmail: data.user || prev.userEmail,
    firstName,
    lastName,
    mobile: data.mobile_no || prev.mobile,
    mobileVerified: Boolean(data.mobile_verified),
    city: data.city || '',
    areaLocality: data.area_locality || '',
    district: data.district || '',
    state: data.state || '',
    locationMode: data.location_mode || 'Manual City',
    latitude: data.latitude ?? null,
    longitude: data.longitude ?? null,
    maxTravelKm: Number(data.max_travel_km || 25),
    highestQualification: data.highest_qualification || '',
    specialization: data.specialization || '',
    primaryTrade: data.primary_trade || prev.primaryTrade,
    secondaryTrades: data.secondary_trades || '',
    skill: inferCategoryId(data.primary_trade),
    yearsOfExperience: years,
    experience: yearsToBucket(years),
    headline: data.headline || '',
    availabilityStatus: data.availability_status || 'Available for Work',
    expectedSalary: Number(data.expected_pay_amount ?? 0),
    expectedPayUnit: data.expected_pay_unit || 'Per Month',
    preferredShift:
      data.preferred_shift === 'Night Shift' ||
      data.preferred_shift === 'Rotational Shift'
        ? data.preferred_shift
        : 'Day Shift',
    languagesSpoken: data.languages_spoken || '',
    profilePhoto: data.profile_photo || '',
    resumeUrl: data.resume || '',
    skillsListEn: skillsStr,
    skillsListHi: skillsStr,
    skills: Array.isArray(data.skills) ? data.skills : [],
    certifications: Array.isArray(data.certifications)
      ? data.certifications
      : [],
    documents: Array.isArray(data.documents) ? data.documents : [],
    workHistory: Array.isArray(data.work_history) ? data.work_history : [],
  };
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [hydrated, setHydrated] = useState(false);
  const [hasSelectedLanguage, setHasSelectedLanguage] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authTokenHeader, setAuthTokenHeader] = useState<string | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [language, setLanguageState] = useState<Language>('en');
  const [userProfile, setUserProfile] =
    useState<UserProfile>(EMPTY_AUTHENTICATED_PROFILE);
  const [educationOptions, setEducationOptions] = useState<EducationOption[]>(
    [],
  );
  const [educationOptionsLoading, setEducationOptionsLoading] = useState(false);
  const [tradeCategories, setTradeCategories] = useState<TradeCategoryOption[]>(
    [],
  );
  const [tradeCategoriesLoading, setTradeCategoriesLoading] = useState(true);
  const [cities, setCities] = useState<CityOption[]>([]);
  const [citiesLoading, setCitiesLoading] = useState(true);
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [recommendedJobs, setRecommendedJobs] = useState<JobListing[]>([]);
  const [savedJobs, setSavedJobs] = useState<JobListing[]>([]);
  const [savedJobsLoading, setSavedJobsLoading] = useState(false);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [savedJobIds, setSavedJobIds] = useState<string[]>(INITIAL_SAVED_IDS);
  const [applications, setApplications] =
    useState<JobApplication[]>(INITIAL_APPLICATIONS);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [directRequests, setDirectRequests] = useState<DirectRequestItem[]>([]);
  const [directRequestsLoading, setDirectRequestsLoading] = useState(false);
  const [myWorkOffers, setMyWorkOffers] = useState<MyWorkJobOfferItem[]>([]);
  const [activeWorkItems, setActiveWorkItems] = useState<MyWorkActiveWorkItem[]>(
    [],
  );
  const [myWorkLoading, setMyWorkLoading] = useState(false);
  const [workItems, setWorkItems] =
    useState<WorkAssignment[]>(INITIAL_WORK_ITEMS_EMPTY);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [settings, setSettingsState] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [postOnboardingLoginNotice, setPostOnboardingLoginNotice] =
    useState(false);
  const preAuthLanguageDirtyRef = useRef(false);
  const pendingLanguageSyncRef = useRef<Language | null>(null);
  const activeLanguageRef = useRef<Language>('en');
  const educationOptionsRef = useRef<EducationOption[]>([]);
  const tradeCategoriesRef = useRef<TradeCategoryOption[]>([]);
  const profileRefreshPromiseRef = useRef<Promise<void> | null>(null);
  const lastProfileRefreshRef = useRef<number>(0);

  const persistItem = useCallback((key: string, value: unknown) => {
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    AsyncStorage.setItem(key, serialized).catch(err =>
      console.warn(`Failed saving ${key}:`, err),
    );
  }, []);

  const syncUiLanguageFromServerRef = useRef<
    (remoteLang?: string | null) => Promise<void>
  >(async () => {});

  const refreshProfileFromServer = useCallback(
    async (force = false) => {
      const now = Date.now();
      if (!force && now - lastProfileRefreshRef.current < 5000) {
        return;
      }
      if (profileRefreshPromiseRef.current) {
        return profileRefreshPromiseRef.current;
      }

      const promise = (async () => {
        try {
          const [apiKey, apiSecret] = await Promise.all([
            AsyncStorage.getItem(CREDENTIAL_KEYS.API_KEY),
            AsyncStorage.getItem(CREDENTIAL_KEYS.API_SECRET),
          ]);
          if (!apiKey || !apiSecret) return;

          lastProfileRefreshRef.current = Date.now();
          const apiProfile = await getWorkerProfile();
          setUserProfile(prev => {
            const mapped = mapApiProfile(apiProfile, prev);
            persistItem(STORAGE_KEYS.PROFILE, mapped);
            return mapped;
          });
          if (
            !preAuthLanguageDirtyRef.current &&
            !pendingLanguageSyncRef.current &&
            apiProfile.preferred_language
          ) {
            await syncUiLanguageFromServerRef.current(
              apiProfile.preferred_language,
            );
          }
        } catch (err) {
          console.warn('Could not refresh worker profile:', err);
        } finally {
          profileRefreshPromiseRef.current = null;
        }
      })();

      profileRefreshPromiseRef.current = promise;
      return promise;
    },
    [persistItem],
  );

  useEffect(() => {
    const loadState = async () => {
      try {
        const pairs = await AsyncStorage.multiGet([
          ...Object.values(STORAGE_KEYS),
          CREDENTIAL_KEYS.API_KEY,
          CREDENTIAL_KEYS.API_SECRET,
        ]);
        const map = new Map<string, string | null>(pairs);

        const [{ language: initialLang, hasSelectedLanguage: langSelected }] =
          await Promise.all([
            initI18n(),
          ]);

        const storedLang = map.get(STORAGE_KEYS.LANGUAGE);
        const resolvedLang = storedLang
          ? normalizeLanguage(storedLang)
          : initialLang;
        activeLanguageRef.current = resolvedLang;
        setLanguageState(resolvedLang);

        if (
          map.get(STORAGE_KEYS.LANG_SELECTED) === 'true' ||
          langSelected
        ) {
          setHasSelectedLanguage(true);
        }

        const apiKey = map.get(CREDENTIAL_KEYS.API_KEY);
        const apiSecret = map.get(CREDENTIAL_KEYS.API_SECRET);
        const storedAuth = map.get(STORAGE_KEYS.AUTH) === 'true';

        if (storedAuth && apiKey && apiSecret) {
          setAuthTokenHeader(`token ${apiKey.trim()}:${apiSecret.trim()}`);
          setIsAuthenticated(true);
          preAuthLanguageDirtyRef.current = false;
        } else {
          preAuthLanguageDirtyRef.current =
            map.get(STORAGE_KEYS.PRE_AUTH_LANG_DIRTY) === 'true';
        }

        if (map.get(STORAGE_KEYS.NEEDS_ONBOARDING) === 'true') {
          setNeedsOnboarding(true);
        }

        const storedProfile = map.get(STORAGE_KEYS.PROFILE);
        if (storedProfile) {
          setUserProfile({
            ...EMPTY_AUTHENTICATED_PROFILE,
            ...JSON.parse(storedProfile),
          });
        }

        const storedSaved = map.get(STORAGE_KEYS.SAVED);
        if (storedSaved) {
          setSavedJobIds(JSON.parse(storedSaved));
        }

        const storedApps = map.get(STORAGE_KEYS.APPLICATIONS);
        if (storedApps) {
          setApplications(JSON.parse(storedApps));
        }

        const storedWork = map.get(STORAGE_KEYS.WORK);
        if (storedWork) {
          const parsedWork = JSON.parse(storedWork) as WorkAssignment[];
          const nonMockWork = Array.isArray(parsedWork)
            ? parsedWork.filter(w => !STATIC_MOCK_WORK_IDS.has(w.id))
            : [];
          setWorkItems(nonMockWork);
          if (nonMockWork.length !== parsedWork.length) {
            AsyncStorage.setItem(STORAGE_KEYS.WORK, JSON.stringify(nonMockWork)).catch(
              () => {},
            );
          }
        }

        const storedNotifs = map.get(STORAGE_KEYS.NOTIFICATIONS);
        if (storedNotifs) {
          const parsedNotifs = JSON.parse(storedNotifs) as AppNotification[];
          setNotifications(parsedNotifs);
          setUnreadCount(parsedNotifs.filter(n => !n.read).length);
        }

        const storedSettings = map.get(STORAGE_KEYS.SETTINGS);
        if (storedSettings) {
          setSettingsState(JSON.parse(storedSettings));
        }
      } catch (err) {
        console.warn('Failed restoring persisted state:', err);
      } finally {
        setHydrated(true);
      }
    };

    loadState();
  }, []);

  const loadEducationOptions = useCallback(
    async (forceRefresh = false): Promise<EducationOption[]> => {
      if (!forceRefresh && educationOptionsRef.current.length > 0) {
        return educationOptionsRef.current;
      }
      setEducationOptionsLoading(true);
      try {
        const list = await getEducationOptions(forceRefresh);
        educationOptionsRef.current = list;
        setEducationOptions(list);
        return list;
      } catch (err) {
        console.warn('Education options lookup failed:', err);
        return educationOptionsRef.current;
      } finally {
        setEducationOptionsLoading(false);
      }
    },
    [],
  );

  const loadTradeCategories = useCallback(
    async (options?: {
      forceRefresh?: boolean;
      qualification?: string;
      specialization?: string;
    }): Promise<TradeCategoryOption[]> => {
      const hasScopedFilter = Boolean(
        options?.qualification || options?.specialization,
      );
      if (!hasScopedFilter && !options?.forceRefresh) {
        if (tradeCategoriesRef.current.length > 0) {
          return tradeCategoriesRef.current;
        }
      }
      if (!hasScopedFilter) {
        setTradeCategoriesLoading(true);
      }
      try {
        const list = await getTradeCategories(options);
        if (!hasScopedFilter) {
          tradeCategoriesRef.current = list;
          setTradeCategories(list);
        }
        return list;
      } catch (err) {
        console.warn('Trade categories lookup failed:', err);
        return hasScopedFilter ? [] : tradeCategoriesRef.current;
      } finally {
        if (!hasScopedFilter) {
          setTradeCategoriesLoading(false);
        }
      }
    },
    [],
  );

  const createCustomTrade = useCallback(
    async (tradeName: string): Promise<TradeCategoryOption> => {
      const created = await createTradeCategory({
        trade_name: tradeName.trim(),
      });
      // Refresh unscoped trade category list in background so Home/Filters include it too
      loadTradeCategories({ forceRefresh: true }).catch(() => {});
      return created;
    },
    [loadTradeCategories],
  );

  // Preload education options, trade categories and initial cities once when AppProvider mounts
  useEffect(() => {
    loadEducationOptions().catch(() => {});
    loadTradeCategories().catch(() => {});
    getCities('', 20)
      .then(list => setCities(list))
      .catch(() => {})
      .finally(() => setCitiesLoading(false));
  }, [loadEducationOptions, loadTradeCategories]);

  const refreshAfterLangChangeRef = useRef<() => void>(() => {});

  const applyServerPreferredLanguage = useCallback(
    async (remoteLang?: string | null) => {
      if (!remoteLang || typeof remoteLang !== 'string') return;
      const clean = remoteLang.trim().toLowerCase();
      if (!isValidLanguage(clean)) return;
      const normalized = normalizeLanguage(clean);
      if (normalized === activeLanguageRef.current) return;

      activeLanguageRef.current = normalized;
      setLanguageState(normalized);
      try {
        await changeAppLanguage(normalized, {
          persist: true,
          markSelected: true,
        });
        clearLocalizedApiCaches();
        loadEducationOptions(true).catch(() => {});
        loadTradeCategories({ forceRefresh: true }).catch(() => {});
        getCities('', 20)
          .then(list => setCities(list))
          .catch(() => {});
        refreshAfterLangChangeRef.current();
      } catch (err) {
        console.warn('Server language sync error:', err);
      }
    },
    [loadEducationOptions, loadTradeCategories],
  );

  syncUiLanguageFromServerRef.current = applyServerPreferredLanguage;

  const setLanguage = useCallback(
    (lang: Language) => {
      const normalized = normalizeLanguage(lang);
      activeLanguageRef.current = normalized;
      setLanguageState(normalized);
      if (!isAuthenticated) {
        preAuthLanguageDirtyRef.current = true;
        AsyncStorage.setItem(STORAGE_KEYS.PRE_AUTH_LANG_DIRTY, 'true').catch(
          () => {},
        );
      } else {
        preAuthLanguageDirtyRef.current = false;
        pendingLanguageSyncRef.current = normalized;
        AsyncStorage.removeItem(STORAGE_KEYS.PRE_AUTH_LANG_DIRTY).catch(
          () => {},
        );
      }
      changeAppLanguage(normalized)
        .then(() => {
          clearLocalizedApiCaches();
          loadEducationOptions(true).catch(() => {});
          loadTradeCategories({ forceRefresh: true }).catch(() => {});
          getCities('', 20)
            .then(list => setCities(list))
            .catch(() => {});
          if (isAuthenticated) {
            refreshAfterLangChangeRef.current();
          }
        })
        .catch(err => console.warn('Language switch error:', err));
      if (isAuthenticated) {
        updateWorkerLanguage(normalized)
          .catch(err => console.warn('Remote language sync skipped:', err))
          .finally(() => {
            if (pendingLanguageSyncRef.current === normalized) {
              pendingLanguageSyncRef.current = null;
            }
          });
      }
    },
    [isAuthenticated, loadEducationOptions, loadTradeCategories],
  );

  const confirmInitialLanguage = useCallback(
    (lang: Language) => {
      const normalized = normalizeLanguage(lang);
      activeLanguageRef.current = normalized;
      setLanguageState(normalized);
      setHasSelectedLanguage(true);
      if (!isAuthenticated) {
        preAuthLanguageDirtyRef.current = true;
        AsyncStorage.setItem(STORAGE_KEYS.PRE_AUTH_LANG_DIRTY, 'true').catch(
          () => {},
        );
      } else {
        preAuthLanguageDirtyRef.current = false;
        pendingLanguageSyncRef.current = normalized;
        AsyncStorage.removeItem(STORAGE_KEYS.PRE_AUTH_LANG_DIRTY).catch(
          () => {},
        );
      }
      changeAppLanguage(normalized, { persist: true, markSelected: true })
        .then(() => {
          clearLocalizedApiCaches();
        })
        .catch(err => console.warn('Initial language confirm error:', err));
      if (isAuthenticated) {
        updateWorkerLanguage(normalized)
          .catch(() => {})
          .finally(() => {
            if (pendingLanguageSyncRef.current === normalized) {
              pendingLanguageSyncRef.current = null;
            }
          });
      }
    },
    [isAuthenticated],
  );

  const openLanguagePicker = useCallback(() => {
    setHasSelectedLanguage(false);
    persistItem(STORAGE_KEYS.LANG_SELECTED, 'false');
  }, [persistItem]);

  const completeRegistration = useCallback(
    async (payload: RegisterPayload) => {
      const auth = await registerWorker(payload);
      await AsyncStorage.multiSet([
        [CREDENTIAL_KEYS.API_KEY, auth.api_key],
        [CREDENTIAL_KEYS.API_SECRET, auth.api_secret],
        [CREDENTIAL_KEYS.WORKER_ID, auth.worker_id],
        [STORAGE_KEYS.AUTH, 'true'],
        [STORAGE_KEYS.NEEDS_ONBOARDING, 'true'],
      ]);
      setAuthTokenHeader(`token ${auth.api_key}:${auth.api_secret}`);

      const initialProfile: UserProfile = {
        ...EMPTY_AUTHENTICATED_PROFILE,
        workerId: auth.worker_id,
        userEmail: auth.user,
        firstName: payload.first_name.trim(),
        lastName: (payload.last_name || '').trim(),
        mobile: payload.mobile_no.trim(),
        mobileVerified: true,
        primaryTrade: payload.primary_trade || '',
        skill: inferCategoryId(payload.primary_trade),
      };
      setUserProfile(initialProfile);
      persistItem(STORAGE_KEYS.PROFILE, initialProfile);

      const chosenLang = activeLanguageRef.current;
      const serverLang = auth.preferred_language
        ? normalizeLanguage(auth.preferred_language)
        : 'en';
      const wasDirty = preAuthLanguageDirtyRef.current;
      preAuthLanguageDirtyRef.current = false;
      AsyncStorage.removeItem(STORAGE_KEYS.PRE_AUTH_LANG_DIRTY).catch(() => {});
      if (wasDirty || !auth.preferred_language || serverLang !== chosenLang) {
        try {
          await updateWorkerLanguage(chosenLang);
        } catch (err) {
          console.warn('Post-register language sync skipped:', err);
        }
      }
      await refreshProfileFromServer(true);
      setNeedsOnboarding(true);
      setIsAuthenticated(true);
    },
    [persistItem, refreshProfileFromServer],
  );

  const loginWithPassword = useCallback(
    async (usr: string, password: string) => {
      const auth = await loginWorker(usr, password);
      await AsyncStorage.multiSet([
        [CREDENTIAL_KEYS.API_KEY, auth.api_key],
        [CREDENTIAL_KEYS.API_SECRET, auth.api_secret],
        [CREDENTIAL_KEYS.WORKER_ID, auth.worker_id],
        [STORAGE_KEYS.AUTH, 'true'],
        [STORAGE_KEYS.NEEDS_ONBOARDING, 'false'],
      ]);
      setAuthTokenHeader(`token ${auth.api_key}:${auth.api_secret}`);

      const parts = (auth.full_name || '').trim().split(/\s+/);
      const initialProfile: UserProfile = {
        ...EMPTY_AUTHENTICATED_PROFILE,
        workerId: auth.worker_id,
        userEmail: auth.user,
        firstName: parts[0] || '',
        lastName: parts.slice(1).join(' '),
      };
      setUserProfile(initialProfile);
      persistItem(STORAGE_KEYS.PROFILE, initialProfile);

      const chosenLang = activeLanguageRef.current;
      const serverLang = auth.preferred_language
        ? normalizeLanguage(auth.preferred_language)
        : 'en';

      if (preAuthLanguageDirtyRef.current) {
        preAuthLanguageDirtyRef.current = false;
        AsyncStorage.removeItem(STORAGE_KEYS.PRE_AUTH_LANG_DIRTY).catch(
          () => {},
        );
        if (!auth.preferred_language || chosenLang !== serverLang) {
          try {
            await updateWorkerLanguage(chosenLang);
          } catch (err) {
            console.warn('Post-login language sync skipped:', err);
          }
        }
      } else if (
        auth.preferred_language &&
        isValidLanguage(auth.preferred_language.trim().toLowerCase())
      ) {
        await applyServerPreferredLanguage(auth.preferred_language);
      }

      setNeedsOnboarding(false);
      setPostOnboardingLoginNotice(false);
      setIsAuthenticated(true);
      await refreshProfileFromServer(true);
    },
    [applyServerPreferredLanguage, persistItem, refreshProfileFromServer],
  );

  const registerPushDevice = useCallback(async (customToken?: string) => {
    const [apiKey, apiSecret] = await Promise.all([
      AsyncStorage.getItem(CREDENTIAL_KEYS.API_KEY),
      AsyncStorage.getItem(CREDENTIAL_KEYS.API_SECRET),
    ]);
    if (!apiKey || !apiSecret) return;

    let deviceId = await AsyncStorage.getItem(STORAGE_KEYS.DEVICE_ID);
    if (!deviceId) {
      deviceId = `sb-${Platform.OS}-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 8)}`;
      await AsyncStorage.setItem(STORAGE_KEYS.DEVICE_ID, deviceId);
    }

    let token = customToken?.trim();
    if (!token) {
      token = (await AsyncStorage.getItem(STORAGE_KEYS.FCM_TOKEN)) || '';
    }
    if (!token) {
      token = `fcm-${Platform.OS}-${deviceId}`;
    }

    const platform: 'android' | 'ios' | 'other' =
      Platform.OS === 'android'
        ? 'android'
        : Platform.OS === 'ios'
        ? 'ios'
        : 'other';
    const deviceInfo = `${
      Platform.OS === 'android' ? 'Android' : 'iOS'
    } ${String(Platform.Version)}`;

    await registerDeviceToken({
      fcm_token: token,
      platform,
      device_id: deviceId,
      device_info: deviceInfo,
    });
    await AsyncStorage.setItem(STORAGE_KEYS.FCM_TOKEN, token);
  }, []);

  const syncSavedIdsFromListings = useCallback(
    (items: JobListing[]) => {
      setSavedJobIds(prev => {
        const nextSet = new Set(prev);
        for (const item of items) {
          if (item.isSaved) {
            nextSet.add(item.id);
          } else if (item.isSaved === false) {
            nextSet.delete(item.id);
          }
        }
        const next = Array.from(nextSet);
        persistItem(STORAGE_KEYS.SAVED, next);
        return next;
      });
    },
    [persistItem],
  );

  const refreshDashboard = useCallback(async () => {
    const [apiKey, apiSecret] = await Promise.all([
      AsyncStorage.getItem(CREDENTIAL_KEYS.API_KEY),
      AsyncStorage.getItem(CREDENTIAL_KEYS.API_SECRET),
    ]);
    if (!apiKey || !apiSecret) return;

    setDashboardLoading(true);
    try {
      const data = await getWorkerDashboard();
      setDashboard(data);
      if (data.kpis && typeof data.kpis.unread_notifications === 'number') {
        setUnreadCount(data.kpis.unread_notifications);
      }
      if (Array.isArray(data.recommended_jobs)) {
        const mappedRecs = data.recommended_jobs.map(item =>
          mapBlueJobToListing(item, { isRecommended: true }),
        );
        setRecommendedJobs(mappedRecs);
        syncSavedIdsFromListings(mappedRecs);
      }
    } catch (err) {
      console.warn('Could not refresh home dashboard:', err);
    } finally {
      setDashboardLoading(false);
    }
  }, [syncSavedIdsFromListings]);

  const refreshRecommendedJobs = useCallback(
    async (limit = 10) => {
      const [apiKey, apiSecret] = await Promise.all([
        AsyncStorage.getItem(CREDENTIAL_KEYS.API_KEY),
        AsyncStorage.getItem(CREDENTIAL_KEYS.API_SECRET),
      ]);
      if (!apiKey || !apiSecret) return;

      try {
        const items = await getRecommendedJobs(limit);
        const mapped = items.map(item =>
          mapBlueJobToListing(item, { isRecommended: true }),
        );
        setRecommendedJobs(mapped);
        syncSavedIdsFromListings(mapped);
      } catch (err) {
        console.warn('Could not refresh recommended jobs:', err);
      }
    },
    [syncSavedIdsFromListings],
  );

  const refreshJobs = useCallback(
    async (
      params?: ListJobsParams,
    ): Promise<{ total: number; items: JobListing[] }> => {
      setJobsLoading(true);
      try {
        const res = await listJobs(params);
        const mapped = res.items.map(item =>
          mapBlueJobToListing(item, { maxTravelKm: params?.radius_km }),
        );
        const hasFilters = Boolean(
          params?.trade ||
            params?.work_type ||
            params?.shift ||
            params?.city ||
            params?.search ||
            params?.only_saved ||
            (params?.offset && params.offset > 0),
        );
        if (!hasFilters) {
          setJobs(mapped);
        }
        syncSavedIdsFromListings(mapped);
        return { total: res.total, items: mapped };
      } finally {
        setJobsLoading(false);
      }
    },
    [syncSavedIdsFromListings],
  );

  refreshAfterLangChangeRef.current = () => {
    refreshDashboard().catch(() => {});
    refreshJobs({ limit: 20, offset: 0 }).catch(() => {});
    refreshRecommendedJobs().catch(() => {});
    refreshSavedJobs().catch(() => {});
    refreshDirectRequests().catch(() => {});
    refreshMyWork().catch(() => {});
    refreshApplications('All').catch(() => {});
    refreshNotifications().catch(() => {});
  };

  const refreshSavedJobs = useCallback(
    async (options?: {
      limit?: number;
      offset?: number;
      append?: boolean;
    }): Promise<{ total: number; items: JobListing[] }> => {
      const [apiKey, apiSecret] = await Promise.all([
        AsyncStorage.getItem(CREDENTIAL_KEYS.API_KEY),
        AsyncStorage.getItem(CREDENTIAL_KEYS.API_SECRET),
      ]);
      if (!apiKey || !apiSecret) return { total: 0, items: [] };

      const limit = options?.limit ?? 50;
      const offset = options?.offset ?? 0;
      const append = Boolean(options?.append && offset > 0);

      setSavedJobsLoading(true);
      try {
        const res = await listJobs({ only_saved: 1, limit, offset });
        const mapped = res.items.map(item =>
          mapBlueJobToListing({ ...item, is_saved: true }),
        );
        if (append) {
          setSavedJobs(prev => {
            const seen = new Set(prev.map(j => j.id));
            const next = [...prev, ...mapped.filter(j => !seen.has(j.id))];
            const ids = next.map(j => j.id);
            setSavedJobIds(ids);
            persistItem(STORAGE_KEYS.SAVED, ids);
            return next;
          });
        } else {
          setSavedJobs(mapped);
          const ids = mapped.map(j => j.id);
          setSavedJobIds(ids);
          persistItem(STORAGE_KEYS.SAVED, ids);
        }
        return { total: res.total, items: mapped };
      } catch (err) {
        console.warn('Could not refresh saved jobs:', err);
        return { total: 0, items: [] };
      } finally {
        setSavedJobsLoading(false);
      }
    },
    [persistItem],
  );

  const fetchJobDetail = useCallback(
    async (jobProfile: string): Promise<JobListing> => {
      const detail = await getJobDetail(jobProfile);
      const mapped = mapBlueJobToListing(detail);
      setJobs(prev => {
        const exists = prev.some(j => j.id === mapped.id);
        return exists
          ? prev.map(j => (j.id === mapped.id ? mapped : j))
          : [mapped, ...prev];
      });
      setRecommendedJobs(prev =>
        prev.map(j => (j.id === mapped.id ? mapped : j)),
      );
      setSavedJobs(prev => prev.map(j => (j.id === mapped.id ? mapped : j)));
      syncSavedIdsFromListings([mapped]);
      return mapped;
    },
    [syncSavedIdsFromListings],
  );

  const refreshNotifications = useCallback(
    async (
      unreadOnly: 0 | 1 = 0,
      options?: { limit?: number; offset?: number; append?: boolean },
    ): Promise<AppNotification[]> => {
      const [apiKey, apiSecret] = await Promise.all([
        AsyncStorage.getItem(CREDENTIAL_KEYS.API_KEY),
        AsyncStorage.getItem(CREDENTIAL_KEYS.API_SECRET),
      ]);
      if (!apiKey || !apiSecret) return [];

      const limit = options?.limit ?? 50;
      const offset = options?.offset ?? 0;
      const append = Boolean(options?.append && offset > 0);

      setNotificationsLoading(true);
      try {
        const res = await getNotifications({
          limit,
          offset,
          unread_only: unreadOnly,
        });
        const mapped = res.items.map(mapBlueNotification);
        if (append) {
          setNotifications(prev => {
            const seen = new Set(prev.map(n => n.id));
            const next = [...prev, ...mapped.filter(n => !seen.has(n.id))];
            persistItem(STORAGE_KEYS.NOTIFICATIONS, next);
            return next;
          });
        } else {
          setNotifications(mapped);
          persistItem(STORAGE_KEYS.NOTIFICATIONS, mapped);
        }
        setUnreadCount(res.unread_count);
        return mapped;
      } catch (err) {
        console.warn('Could not refresh notifications:', err);
        return [];
      } finally {
        setNotificationsLoading(false);
      }
    },
    [persistItem],
  );

  const refreshApplications = useCallback(
    async (
      status?: 'All' | BlueApplicationStatus,
      options?: { limit?: number; offset?: number; append?: boolean },
    ): Promise<JobApplication[]> => {
      const [apiKey, apiSecret] = await Promise.all([
        AsyncStorage.getItem(CREDENTIAL_KEYS.API_KEY),
        AsyncStorage.getItem(CREDENTIAL_KEYS.API_SECRET),
      ]);
      if (!apiKey || !apiSecret) return [];

      const limit = options?.limit ?? 50;
      const offset = options?.offset ?? 0;
      const append = Boolean(options?.append && offset > 0);

      setApplicationsLoading(true);
      try {
        const list = await getMyApplicationsApi({
          status: status || 'All',
          limit,
          offset,
        });
        const mapped = list.map(mapApplicationToJobApplication);
        if (!status || status === 'All') {
          if (append) {
            setApplications(prev => {
              const seen = new Set(prev.map(a => a.id));
              const next = [...prev, ...mapped.filter(a => !seen.has(a.id))];
              persistItem(STORAGE_KEYS.APPLICATIONS, next);
              return next;
            });
          } else {
            setApplications(mapped);
            persistItem(STORAGE_KEYS.APPLICATIONS, mapped);
          }
        }
        return mapped;
      } catch (err) {
        console.warn('Could not refresh applications:', err);
        return [];
      } finally {
        setApplicationsLoading(false);
      }
    },
    [persistItem],
  );

  const refreshDirectRequests = useCallback(
    async (
      status?: DirectRequestStatus,
      options?: { limit?: number; offset?: number; append?: boolean },
    ): Promise<DirectRequestItem[]> => {
      const [apiKey, apiSecret] = await Promise.all([
        AsyncStorage.getItem(CREDENTIAL_KEYS.API_KEY),
        AsyncStorage.getItem(CREDENTIAL_KEYS.API_SECRET),
      ]);
      if (!apiKey || !apiSecret) return [];

      const limit = options?.limit ?? 50;
      const offset = options?.offset ?? 0;
      const append = Boolean(options?.append && offset > 0);

      setDirectRequestsLoading(true);
      try {
        const list = await getDirectRequestsApi({
          status,
          limit,
          offset,
        });
        if (!status) {
          if (append) {
            setDirectRequests(prev => {
              const seen = new Set(prev.map(r => r.name));
              return [...prev, ...list.filter(r => !seen.has(r.name))];
            });
          } else {
            setDirectRequests(list);
          }
        }
        return list;
      } catch (err) {
        console.warn('Could not refresh direct requests:', err);
        return [];
      } finally {
        setDirectRequestsLoading(false);
      }
    },
    [],
  );

  const refreshMyWork = useCallback(async (): Promise<MyWorkResponse | null> => {
    const [apiKey, apiSecret] = await Promise.all([
      AsyncStorage.getItem(CREDENTIAL_KEYS.API_KEY),
      AsyncStorage.getItem(CREDENTIAL_KEYS.API_SECRET),
    ]);
    if (!apiKey || !apiSecret) return null;

    setMyWorkLoading(true);
    try {
      const data = await getMyWorkApi();
      setMyWorkOffers(data.job_offers);
      setActiveWorkItems(data.active_work);
      return data;
    } catch (err) {
      console.warn('Could not refresh my work:', err);
      return null;
    } finally {
      setMyWorkLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hydrated && isAuthenticated) {
      refreshProfileFromServer().catch(() => {});
      if (!needsOnboarding) {
        refreshDashboard().catch(() => {});
        refreshJobs({ limit: 20, offset: 0 }).catch(() => {});
        refreshRecommendedJobs(10).catch(() => {});
        refreshSavedJobs().catch(() => {});
        refreshNotifications().catch(() => {});
        refreshApplications('All').catch(() => {});
        refreshDirectRequests().catch(() => {});
        refreshMyWork().catch(() => {});
      }
    }
  }, [
    hydrated,
    isAuthenticated,
    needsOnboarding,
    refreshProfileFromServer,
    refreshDashboard,
    refreshJobs,
    refreshRecommendedJobs,
    refreshSavedJobs,
    refreshNotifications,
    refreshApplications,
    refreshDirectRequests,
    refreshMyWork,
  ]);

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return;
    setWorkItems(prev => {
      const next = buildWorkItemsFromApi(
        directRequests,
        applications,
        userProfile.workHistory,
        prev,
      );
      persistItem(STORAGE_KEYS.WORK, next);
      return next;
    });
  }, [
    hydrated,
    isAuthenticated,
    language,
    directRequests,
    applications,
    userProfile.workHistory,
    persistItem,
  ]);

  useEffect(() => {
    if (hydrated && isAuthenticated && settings.pushNotifications) {
      registerPushDevice().catch(err =>
        console.warn('FCM device registration skipped:', err),
      );
    }
  }, [
    hydrated,
    isAuthenticated,
    settings.pushNotifications,
    registerPushDevice,
  ]);

  const uploadPrivateFile = useCallback(async (file: FileUploadAsset) => {
    return uploadFrappeFile(file, true);
  }, []);

  const saveRemoteProfile = useCallback(
    async (payload: SaveProfileInput) => {
      const { profilePhotoFile, resumeFile, ...rest } = payload;
      const body: UpdateProfilePayload = { ...rest };

      if (profilePhotoFile) {
        body.profile_photo = await uploadFrappeFile(profilePhotoFile, true);
      }
      if (resumeFile) {
        body.resume = await uploadFrappeFile(resumeFile, true);
      }
      if (Array.isArray(body.work_history)) {
        body.work_history = body.work_history.map(item =>
          item.employment_status === 'Currently Working'
            ? { ...item, end_date: undefined }
            : item,
        );
      }

      const updated = await updateWorkerProfile(body);
      setUserProfile(prev => {
        const mapped = mapApiProfile(updated, prev);
        persistItem(STORAGE_KEYS.PROFILE, mapped);
        return mapped;
      });
    },
    [persistItem],
  );

  const toggleAvailabilityStatus = useCallback(async () => {
    const nextStatus: AvailabilityStatus =
      userProfile.availabilityStatus === 'Available for Work'
        ? 'Busy / On Assignment'
        : 'Available for Work';
    const res = await updateWorkerAvailability(nextStatus);
    setUserProfile(prev => {
      const next = { ...prev, availabilityStatus: res.availability_status };
      persistItem(STORAGE_KEYS.PROFILE, next);
      return next;
    });
    refreshDashboard().catch(() => {});
  }, [persistItem, refreshDashboard, userProfile.availabilityStatus]);

  const saveRemoteLocation = useCallback(
    async (payload: UpdateLocationPayload) => {
      const enrichedPayload: UpdateLocationPayload = { ...payload };
      if (
        enrichedPayload.location_mode === 'GPS Auto-Detect' &&
        hasValidGpsCoords(enrichedPayload.latitude, enrichedPayload.longitude)
      ) {
        const place = await reverseGeocodeCoordinates(
          enrichedPayload.latitude as number,
          enrichedPayload.longitude as number,
        );
        if (place) {
          if (!enrichedPayload.area_locality?.trim()) {
            enrichedPayload.area_locality =
              place.displayLabel || place.areaLocality || undefined;
          }
          if (!enrichedPayload.district?.trim() && place.district) {
            enrichedPayload.district = place.district;
          }
          if (!enrichedPayload.state?.trim() && place.state) {
            enrichedPayload.state = place.state;
          }
          if (!enrichedPayload.city?.trim() && place.city) {
            try {
              const matchedCities = await getCities(place.city, 10);
              const exact = matchedCities.find(
                c =>
                  c.name.trim().toLowerCase() ===
                  place.city.trim().toLowerCase(),
              );
              if (exact) {
                enrichedPayload.city = exact.name;
              }
            } catch {
              // Keep existing server city if City master lookup fails or does not match
            }
          }
        }
      }

      const res = await updateWorkerLocation(enrichedPayload);
      setUserProfile(prev => {
        const next: UserProfile = {
          ...prev,
          locationMode: res.location_mode,
          city: res.city || prev.city,
          district: res.district || enrichedPayload.district || '',
          state: res.state || enrichedPayload.state || '',
          areaLocality:
            res.area_locality || enrichedPayload.area_locality || '',
          latitude: res.latitude ?? null,
          longitude: res.longitude ?? null,
          maxTravelKm: res.max_travel_km ?? prev.maxTravelKm,
        };
        persistItem(STORAGE_KEYS.PROFILE, next);
        return next;
      });
      refreshDashboard().catch(() => {});
      refreshRecommendedJobs(10).catch(() => {});
    },
    [persistItem, refreshDashboard, refreshRecommendedJobs],
  );

  const uploadDocumentToLocker = useCallback(
    async (payload: {
      document_id?: string;
      document_type: WorkerDocumentRow['document_type'];
      masked_number?: string;
      document_file?: string;
      file?: FileUploadAsset;
    }) => {
      const docs = await uploadWorkerDocument(payload);
      setUserProfile(prev => {
        const next = { ...prev, documents: docs };
        persistItem(STORAGE_KEYS.PROFILE, next);
        return next;
      });
    },
    [persistItem],
  );

  const deleteDocumentFromLocker = useCallback(
    async (documentId: string) => {
      const docs = await deleteWorkerDocument(documentId);
      setUserProfile(prev => {
        const next = { ...prev, documents: docs };
        persistItem(STORAGE_KEYS.PROFILE, next);
        return next;
      });
    },
    [persistItem],
  );

  const toggleSaveJob = useCallback(
    async (jobId: string) => {
      const prevSaved = savedJobIds.includes(jobId);
      const applySavedState = (savedFlag: boolean) => {
        setSavedJobIds(prev => {
          const next = savedFlag
            ? prev.includes(jobId)
              ? prev
              : [jobId, ...prev]
            : prev.filter(id => id !== jobId);
          persistItem(STORAGE_KEYS.SAVED, next);
          return next;
        });
        setJobs(prev =>
          prev.map(j => (j.id === jobId ? { ...j, isSaved: savedFlag } : j)),
        );
        setRecommendedJobs(prev =>
          prev.map(j => (j.id === jobId ? { ...j, isSaved: savedFlag } : j)),
        );
        setSavedJobs(prev => {
          if (savedFlag) {
            if (prev.some(j => j.id === jobId)) {
              return prev.map(j =>
                j.id === jobId ? { ...j, isSaved: true } : j,
              );
            }
            const found =
              jobs.find(j => j.id === jobId) ||
              recommendedJobs.find(j => j.id === jobId);
            return found ? [{ ...found, isSaved: true }, ...prev] : prev;
          }
          return prev.filter(j => j.id !== jobId);
        });
      };

      applySavedState(!prevSaved);
      try {
        const res = await toggleSaveJobApi(jobId);
        applySavedState(Boolean(res.is_saved));
      } catch (err) {
        applySavedState(prevSaved);
        console.warn('Could not toggle saved job:', err);
        AppAlert.alert(
          i18n.t('jobs:savedJobs.title'),
          err instanceof Error
            ? err.message
            : i18n.t('jobs:savedJobs.saveFailed'),
        );
      }
    },
    [jobs, persistItem, recommendedJobs, savedJobIds],
  );

  const isJobSaved = useCallback(
    (jobId: string) => savedJobIds.includes(jobId),
    [savedJobIds],
  );

  const hasAppliedToJob = useCallback(
    (jobId: string) =>
      applications.some(
        app => app.jobId === jobId && app.status !== 'Withdrawn',
      ) ||
      Boolean(jobs.find(j => j.id === jobId)?.isApplied) ||
      Boolean(recommendedJobs.find(j => j.id === jobId)?.isApplied),
    [applications, jobs, recommendedJobs],
  );

  const getApplicationForJob = useCallback(
    (jobId: string) =>
      applications.find(
        app => app.jobId === jobId && app.status !== 'Withdrawn',
      ),
    [applications],
  );

  const fetchApplicationDetail = useCallback(
    async (applicationId: string): Promise<JobApplication> => {
      const detail = await getApplicationDetailApi(applicationId);
      const mapped = mapApplicationToJobApplication(detail);
      setApplications(prev => {
        const exists = prev.some(a => a.id === mapped.id);
        const next = exists
          ? prev.map(a => (a.id === mapped.id ? mapped : a))
          : [mapped, ...prev];
        persistItem(STORAGE_KEYS.APPLICATIONS, next);
        return next;
      });
      return mapped;
    },
    [persistItem],
  );

  const submitJobApplication = useCallback(
    async (payload: ApplyToJobPayload): Promise<JobApplication> => {
      const detail = await applyToJobApi(payload);
      const mapped = mapApplicationToJobApplication(detail);
      setApplications(prev => {
        const filtered = prev.filter(a => a.id !== mapped.id);
        const next = [mapped, ...filtered];
        persistItem(STORAGE_KEYS.APPLICATIONS, next);
        return next;
      });
      setJobs(prev =>
        prev.map(j =>
          j.id === payload.job_profile ? { ...j, isApplied: true } : j,
        ),
      );
      setRecommendedJobs(prev =>
        prev.map(j =>
          j.id === payload.job_profile ? { ...j, isApplied: true } : j,
        ),
      );
      refreshDashboard().catch(() => {});
      return mapped;
    },
    [persistItem, refreshDashboard],
  );

  const withdrawJobApplication = useCallback(
    async (applicationId: string) => {
      await withdrawApplicationApi(applicationId);
      const targetApp = applications.find(a => a.id === applicationId);
      setApplications(prev => {
        const next = prev.map(a =>
          a.id === applicationId ? { ...a, status: 'Withdrawn' as const } : a,
        );
        persistItem(STORAGE_KEYS.APPLICATIONS, next);
        return next;
      });
      if (targetApp?.jobId) {
        setJobs(prev =>
          prev.map(j =>
            j.id === targetApp.jobId ? { ...j, isApplied: false } : j,
          ),
        );
        setRecommendedJobs(prev =>
          prev.map(j =>
            j.id === targetApp.jobId ? { ...j, isApplied: false } : j,
          ),
        );
      }
      refreshDashboard().catch(() => {});
    },
    [applications, persistItem, refreshDashboard],
  );

  const shareDocsOnApplication = useCallback(
    async (payload: {
      application_id: string;
      locker_document_ids?: string[];
      documents?: ApplyToJobPayload['documents'];
    }): Promise<JobApplication> => {
      const detail = await shareApplicationDocumentsApi(payload);
      const mapped = mapApplicationToJobApplication(detail);
      setApplications(prev => {
        const next = prev.map(a => (a.id === mapped.id ? mapped : a));
        persistItem(STORAGE_KEYS.APPLICATIONS, next);
        return next;
      });
      return mapped;
    },
    [persistItem],
  );

  const respondToDirectRequest = useCallback(
    async (requestId: string, action: 'Accepted' | 'Declined') => {
      const res = await respondToDirectRequestApi(requestId, action);
      setDirectRequests(prev =>
        prev.map(req =>
          req.name === requestId
            ? {
                ...req,
                status: res.status || action,
                responded_on: res.responded_on,
              }
            : req,
        ),
      );
      refreshDashboard().catch(() => {});
      refreshMyWork().catch(() => {});
    },
    [refreshDashboard, refreshMyWork],
  );

  const respondToJobOffer = useCallback(
    async (applicationId: string, action: 'Accept' | 'Decline') => {
      await respondToOfferApi(applicationId, action);
      await Promise.allSettled([
        refreshMyWork(),
        refreshApplications('All'),
        refreshDashboard(),
      ]);
    },
    [refreshApplications, refreshDashboard, refreshMyWork],
  );

  const fetchRequestMessages = useCallback(
    async (params: {
      reference_doctype?: MessageReferenceDoctype;
      reference_name: string;
      limit?: number;
      offset?: number;
    }): Promise<RequestMessageItem[]> => {
      return getRequestMessagesApi(params);
    },
    [],
  );

  const sendMessageOnThread = useCallback(
    async (payload: {
      reference_doctype?: MessageReferenceDoctype;
      reference_name: string;
      message_text: string;
    }): Promise<RequestMessageItem> => {
      return sendRequestMessageApi(payload);
    },
    [],
  );

  const updateProfile = useCallback(
    (updates: Partial<UserProfile>) => {
      setUserProfile(prev => {
        const next = { ...prev, ...updates };
        persistItem(STORAGE_KEYS.PROFILE, next);
        return next;
      });
    },
    [persistItem],
  );

  const toggleWorkCheckIn = useCallback(
    (workId: string) => {
      setWorkItems(prev => {
        const next = prev.map(item =>
          item.id === workId
            ? { ...item, checkedInToday: !item.checkedInToday }
            : item,
        );
        persistItem(STORAGE_KEYS.WORK, next);
        return next;
      });
    },
    [persistItem],
  );

  const completeWorkItem = useCallback(
    (workId: string) => {
      const completedLabel = i18n.t('work:current.completedBadge');
      setWorkItems(prev => {
        const next = prev.map(item =>
          item.id === workId
            ? {
                ...item,
                stage: 'completed' as const,
                dateLabelEn: completedLabel,
                dateLabelHi: completedLabel,
              }
            : item,
        );
        persistItem(STORAGE_KEYS.WORK, next);
        return next;
      });
    },
    [persistItem],
  );

  const markNotificationRead = useCallback(
    async (notifId: string) => {
      setNotifications(prev => {
        const next = prev.map(n =>
          n.id === notifId ? { ...n, read: true } : n,
        );
        persistItem(STORAGE_KEYS.NOTIFICATIONS, next);
        return next;
      });
      setUnreadCount(c => Math.max(0, c - 1));
      try {
        const res = await markNotificationsRead({ notification_id: notifId });
        setUnreadCount(res.unread_count);
      } catch (err) {
        console.warn('Could not mark notification read:', err);
      }
    },
    [persistItem],
  );

  const markAllNotificationsRead = useCallback(async () => {
    setNotifications(prev => {
      const next = prev.map(n => ({ ...n, read: true }));
      persistItem(STORAGE_KEYS.NOTIFICATIONS, next);
      return next;
    });
    setUnreadCount(0);
    try {
      const res = await markNotificationsRead({ mark_all: true });
      setUnreadCount(res.unread_count);
    } catch (err) {
      console.warn('Could not mark all notifications read:', err);
    }
  }, [persistItem]);

  const updateSettings = useCallback(
    (updates: Partial<AppSettings>) => {
      setSettingsState(prev => {
        const next = { ...prev, ...updates };
        persistItem(STORAGE_KEYS.SETTINGS, next);
        return next;
      });
    },
    [persistItem],
  );

  const scrubAuthCredentialsOnly = useCallback(async () => {
    await AsyncStorage.multiRemove([
      CREDENTIAL_KEYS.API_KEY,
      CREDENTIAL_KEYS.API_SECRET,
      CREDENTIAL_KEYS.WORKER_ID,
      STORAGE_KEYS.NEEDS_ONBOARDING,
      STORAGE_KEYS.FCM_TOKEN,
      STORAGE_KEYS.SAVED,
      STORAGE_KEYS.APPLICATIONS,
      STORAGE_KEYS.WORK,
      STORAGE_KEYS.NOTIFICATIONS,
      STORAGE_KEYS.PRE_AUTH_LANG_DIRTY,
    ]);
    await AsyncStorage.setItem(STORAGE_KEYS.AUTH, 'false');
    setAuthTokenHeader(null);
  }, []);

  const clearDeletedAccountSession = useCallback(async () => {
    await scrubAuthCredentialsOnly();
    setUserProfile(EMPTY_AUTHENTICATED_PROFILE);
    persistItem(STORAGE_KEYS.PROFILE, EMPTY_AUTHENTICATED_PROFILE);
    setDashboard(null);
    setJobs([]);
    setRecommendedJobs([]);
    setSavedJobs([]);
    setSavedJobIds([]);
    setApplications([]);
    setDirectRequests([]);
    setMyWorkOffers([]);
    setActiveWorkItems([]);
    setWorkItems([]);
    setNotifications([]);
    setUnreadCount(0);
    setNeedsOnboarding(false);
    setPostOnboardingLoginNotice(false);
    preAuthLanguageDirtyRef.current = false;
    pendingLanguageSyncRef.current = null;
    setIsAuthenticated(false);
  }, [persistItem, scrubAuthCredentialsOnly]);

  const logout = useCallback(async () => {
    const fcmToken = await AsyncStorage.getItem(STORAGE_KEYS.FCM_TOKEN);
    try {
      await logoutWorker({
        fcm_token: fcmToken || undefined,
        revoke_token: false,
      });
    } catch {
      // Clear local credentials even if network call fails
    }
    await AsyncStorage.multiRemove([
      CREDENTIAL_KEYS.API_KEY,
      CREDENTIAL_KEYS.API_SECRET,
      CREDENTIAL_KEYS.WORKER_ID,
      STORAGE_KEYS.NEEDS_ONBOARDING,
      STORAGE_KEYS.FCM_TOKEN,
      STORAGE_KEYS.SAVED,
      STORAGE_KEYS.APPLICATIONS,
      STORAGE_KEYS.WORK,
      STORAGE_KEYS.NOTIFICATIONS,
    ]);
    await AsyncStorage.setItem(STORAGE_KEYS.AUTH, 'false');
    setAuthTokenHeader(null);
    setUserProfile(EMPTY_AUTHENTICATED_PROFILE);
    persistItem(STORAGE_KEYS.PROFILE, EMPTY_AUTHENTICATED_PROFILE);
    setDashboard(null);
    setJobs([]);
    setRecommendedJobs([]);
    setSavedJobs([]);
    setSavedJobIds([]);
    setApplications([]);
    setDirectRequests([]);
    setMyWorkOffers([]);
    setActiveWorkItems([]);
    setWorkItems([]);
    setNotifications([]);
    setUnreadCount(0);
    setNeedsOnboarding(false);
    preAuthLanguageDirtyRef.current = false;
    pendingLanguageSyncRef.current = null;
    AsyncStorage.removeItem(STORAGE_KEYS.PRE_AUTH_LANG_DIRTY).catch(() => {});
    setIsAuthenticated(false);
  }, [persistItem]);

  const completeOnboarding = useCallback(async () => {
    await logout();
    setPostOnboardingLoginNotice(true);
  }, [logout]);

  const clearPostOnboardingLoginNotice = useCallback(() => {
    setPostOnboardingLoginNotice(false);
  }, []);

  const changePassword = useCallback(
    async (payload: {
      current_password: string;
      new_password: string;
      confirm_password: string;
    }): Promise<string> => {
      const msg = await changePasswordApi(payload);
      await logout();
      return msg;
    },
    [logout],
  );

  const updateAccountEmail = useCallback(
    async (
      email: string,
    ): Promise<{ user: string; worker_id: string; message: string }> => {
      const res = await updateWorkerEmailApi(email);
      setUserProfile(prev => {
        const next: UserProfile = {
          ...prev,
          userEmail: res.user,
          workerId: res.worker_id || prev.workerId,
        };
        persistItem(STORAGE_KEYS.PROFILE, next);
        return next;
      });
      refreshProfileFromServer(true).catch(() => {});
      return res;
    },
    [persistItem, refreshProfileFromServer],
  );

  const value: AppContextValue = useMemo(
    () => ({
      hydrated,
      hasSelectedLanguage,
      isAuthenticated,
      authTokenHeader,
      needsOnboarding,
      language,
      isRTL: isRtlLanguage(language),
      userProfile,
      educationOptions,
      educationOptionsLoading,
      tradeCategories,
      tradeCategoriesLoading,
      cities,
      citiesLoading,
      jobs,
      jobsLoading,
      recommendedJobs,
      savedJobs,
      savedJobsLoading,
      dashboard,
      dashboardLoading,
      savedJobIds,
      applications,
      applicationsLoading,
      directRequests,
      directRequestsLoading,
      myWorkOffers,
      activeWorkItems,
      myWorkLoading,
      workItems,
      notifications,
      notificationsLoading,
      unreadCount,
      settings,
      confirmInitialLanguage,
      setLanguage,
      openLanguagePicker,
      loadEducationOptions,
      loadTradeCategories,
      createCustomTrade,
      completeRegistration,
      loginWithPassword,
      refreshProfileFromServer,
      refreshDashboard,
      refreshRecommendedJobs,
      refreshJobs,
      refreshSavedJobs,
      fetchJobDetail,
      refreshNotifications,
      uploadPrivateFile,
      saveRemoteProfile,
      toggleAvailabilityStatus,
      saveRemoteLocation,
      uploadDocumentToLocker,
      deleteDocumentFromLocker,
      registerPushDevice,
      postOnboardingLoginNotice,
      clearPostOnboardingLoginNotice,
      completeOnboarding,
      toggleSaveJob,
      isJobSaved,
      hasAppliedToJob,
      getApplicationForJob,
      refreshApplications,
      fetchApplicationDetail,
      submitJobApplication,
      withdrawJobApplication,
      shareDocsOnApplication,
      refreshDirectRequests,
      respondToDirectRequest,
      refreshMyWork,
      respondToJobOffer,
      fetchRequestMessages,
      sendMessageOnThread,
      updateProfile,
      toggleWorkCheckIn,
      completeWorkItem,
      markNotificationRead,
      markAllNotificationsRead,
      updateSettings,
      changePassword,
      updateAccountEmail,
      scrubAuthCredentialsOnly,
      clearDeletedAccountSession,
      logout,
    }),
    [
      hydrated,
      hasSelectedLanguage,
      isAuthenticated,
      authTokenHeader,
      needsOnboarding,
      language,
      userProfile,
      educationOptions,
      educationOptionsLoading,
      tradeCategories,
      tradeCategoriesLoading,
      cities,
      citiesLoading,
      jobs,
      jobsLoading,
      recommendedJobs,
      savedJobs,
      savedJobsLoading,
      dashboard,
      dashboardLoading,
      savedJobIds,
      applications,
      applicationsLoading,
      directRequests,
      directRequestsLoading,
      myWorkOffers,
      activeWorkItems,
      myWorkLoading,
      workItems,
      notifications,
      notificationsLoading,
      unreadCount,
      settings,
      confirmInitialLanguage,
      setLanguage,
      openLanguagePicker,
      loadEducationOptions,
      loadTradeCategories,
      createCustomTrade,
      completeRegistration,
      loginWithPassword,
      refreshProfileFromServer,
      refreshDashboard,
      refreshRecommendedJobs,
      refreshJobs,
      refreshSavedJobs,
      fetchJobDetail,
      refreshNotifications,
      uploadPrivateFile,
      saveRemoteProfile,
      toggleAvailabilityStatus,
      saveRemoteLocation,
      uploadDocumentToLocker,
      deleteDocumentFromLocker,
      registerPushDevice,
      postOnboardingLoginNotice,
      clearPostOnboardingLoginNotice,
      completeOnboarding,
      toggleSaveJob,
      isJobSaved,
      hasAppliedToJob,
      getApplicationForJob,
      refreshApplications,
      fetchApplicationDetail,
      submitJobApplication,
      withdrawJobApplication,
      shareDocsOnApplication,
      refreshDirectRequests,
      respondToDirectRequest,
      refreshMyWork,
      respondToJobOffer,
      fetchRequestMessages,
      sendMessageOnThread,
      updateProfile,
      toggleWorkCheckIn,
      completeWorkItem,
      markNotificationRead,
      markAllNotificationsRead,
      updateSettings,
      changePassword,
      updateAccountEmail,
      scrubAuthCredentialsOnly,
      clearDeletedAccountSession,
      logout,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = (): AppContextValue => {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
};
