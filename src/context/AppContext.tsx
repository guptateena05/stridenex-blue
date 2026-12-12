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
  AvailabilityStatus,
  CityOption,
  FileUploadAsset,
  JobApplication,
  JobCategoryId,
  JobListing,
  Language,
  TradeCategoryOption,
  UserProfile,
  WorkAssignment,
  WorkerDocumentRow,
  WorkerProfileApiData,
} from '@/types';
import {
  DEFAULT_USER_PROFILE,
  INITIAL_JOBS,
  INITIAL_NOTIFICATIONS,
  INITIAL_WORK_ITEMS,
} from '@/data/mockData';
import { tradeOptionToCategoryId } from '@/utils/tradeCategories';
import { TRANSLATIONS, TranslationShape } from '@/i18n/translations';
import {
  CREDENTIAL_KEYS,
  RegisterPayload,
  UpdateLocationPayload,
  UpdateProfilePayload,
  getCities,
  getTradeCategories,
  getWorkerProfile,
  loginWorker,
  logoutWorker,
  registerDeviceToken,
  registerWorker,
  updateWorkerAvailability,
  updateWorkerLanguage,
  updateWorkerLocation,
  updateWorkerProfile,
  uploadFrappeFile,
  uploadWorkerDocument,
} from '@/api/blueApi';

const STORAGE_KEYS = {
  AUTH: '@stridenex_blue_auth',
  LANG_SELECTED: '@stridenex_blue_lang_selected',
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

const VALID_LANGUAGES: readonly Language[] = ['en', 'hi', 'mr', 'ta', 'gu'];

export interface SaveProfileInput extends UpdateProfilePayload {
  profilePhotoFile?: FileUploadAsset;
  resumeFile?: FileUploadAsset;
}

interface AppContextValue {
  hydrated: boolean;
  hasSelectedLanguage: boolean;
  isAuthenticated: boolean;
  needsOnboarding: boolean;
  language: Language;
  t: TranslationShape;
  userProfile: UserProfile;
  tradeCategories: TradeCategoryOption[];
  tradeCategoriesLoading: boolean;
  cities: CityOption[];
  citiesLoading: boolean;
  jobs: JobListing[];
  savedJobIds: string[];
  applications: JobApplication[];
  workItems: WorkAssignment[];
  notifications: AppNotification[];
  unreadCount: number;
  settings: AppSettings;
  confirmInitialLanguage: (lang: Language) => void;
  setLanguage: (lang: Language) => void;
  openLanguagePicker: () => void;
  loadTradeCategories: () => Promise<TradeCategoryOption[]>;
  completeRegistration: (payload: RegisterPayload) => Promise<void>;
  loginWithPassword: (usr: string, password: string) => Promise<void>;
  refreshProfileFromServer: () => Promise<void>;
  uploadPrivateFile: (file: FileUploadAsset) => Promise<string>;
  saveRemoteProfile: (payload: SaveProfileInput) => Promise<void>;
  toggleAvailabilityStatus: () => Promise<void>;
  saveRemoteLocation: (payload: UpdateLocationPayload) => Promise<void>;
  uploadDocumentToLocker: (payload: {
    document_type: WorkerDocumentRow['document_type'];
    masked_number?: string;
    document_file?: string;
    file?: FileUploadAsset;
  }) => Promise<void>;
  registerPushDevice: (fcmToken?: string) => Promise<void>;
  completeOnboarding: () => void;
  toggleSaveJob: (jobId: string) => void;
  isJobSaved: (jobId: string) => boolean;
  hasAppliedToJob: (jobId: string) => boolean;
  getApplicationForJob: (jobId: string) => JobApplication | undefined;
  submitJobApplication: (
    jobId: string,
    availability: JobApplication['availability'],
    note: string,
  ) => JobApplication;
  updateProfile: (updates: Partial<UserProfile>) => void;
  toggleWorkCheckIn: (workId: string) => void;
  completeWorkItem: (workId: string) => void;
  markNotificationRead: (notifId: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (updates: Partial<AppSettings>) => void;
  resetDemoData: () => void;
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

const INITIAL_SAVED_IDS = ['job-01', 'job-05'];

const INITIAL_APPLICATIONS: JobApplication[] = [
  {
    id: 'APP-1042',
    jobId: 'job-21',
    appliedAt: '2 days ago',
    availability: 'immediate',
    note: 'Have 3 years experience in rooftop solar panel wiring.',
    status: 'shortlisted',
  },
];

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
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [language, setLanguageState] = useState<Language>('en');
  const [userProfile, setUserProfile] =
    useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [tradeCategories, setTradeCategories] = useState<TradeCategoryOption[]>(
    [],
  );
  const [tradeCategoriesLoading, setTradeCategoriesLoading] = useState(true);
  const [cities, setCities] = useState<CityOption[]>([]);
  const [citiesLoading, setCitiesLoading] = useState(true);
  const [savedJobIds, setSavedJobIds] = useState<string[]>(INITIAL_SAVED_IDS);
  const [applications, setApplications] =
    useState<JobApplication[]>(INITIAL_APPLICATIONS);
  const [workItems, setWorkItems] =
    useState<WorkAssignment[]>(INITIAL_WORK_ITEMS);
  const [notifications, setNotifications] = useState<AppNotification[]>(
    INITIAL_NOTIFICATIONS,
  );
  const [settings, setSettingsState] = useState<AppSettings>(DEFAULT_SETTINGS);
  const tradeCategoriesRef = useRef<TradeCategoryOption[]>([]);
  const hasAttemptedTradeFetchRef = useRef(false);
  const tradeCategoriesPromiseRef = useRef<Promise<TradeCategoryOption[]> | null>(
    null,
  );
  const profileRefreshPromiseRef = useRef<Promise<void> | null>(null);
  const lastProfileRefreshRef = useRef<number>(0);

  const persistItem = useCallback((key: string, value: unknown) => {
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    AsyncStorage.setItem(key, serialized).catch(err =>
      console.warn(`Failed saving ${key}:`, err),
    );
  }, []);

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

        const storedLang = map.get(STORAGE_KEYS.LANGUAGE) as Language | null;
        if (storedLang && ['en', 'hi', 'mr', 'ta', 'gu'].includes(storedLang)) {
          setLanguageState(storedLang);
        }

        if (map.get(STORAGE_KEYS.LANG_SELECTED) === 'true') {
          setHasSelectedLanguage(true);
        }

        const apiKey = map.get(CREDENTIAL_KEYS.API_KEY);
        const apiSecret = map.get(CREDENTIAL_KEYS.API_SECRET);
        const storedAuth = map.get(STORAGE_KEYS.AUTH) === 'true';

        if (storedAuth && apiKey && apiSecret) {
          setIsAuthenticated(true);
        }

        if (map.get(STORAGE_KEYS.NEEDS_ONBOARDING) === 'true') {
          setNeedsOnboarding(true);
        }

        const storedProfile = map.get(STORAGE_KEYS.PROFILE);
        if (storedProfile) {
          setUserProfile({
            ...DEFAULT_USER_PROFILE,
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
          setWorkItems(JSON.parse(storedWork));
        }

        const storedNotifs = map.get(STORAGE_KEYS.NOTIFICATIONS);
        if (storedNotifs) {
          setNotifications(JSON.parse(storedNotifs));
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

  const loadTradeCategories = useCallback(async (): Promise<
    TradeCategoryOption[]
  > => {
    if (hasAttemptedTradeFetchRef.current) {
      return tradeCategoriesRef.current;
    }
    if (tradeCategoriesPromiseRef.current) {
      return tradeCategoriesPromiseRef.current;
    }

    hasAttemptedTradeFetchRef.current = true;
    setTradeCategoriesLoading(true);
    const promise = (async () => {
      try {
        const list = await getTradeCategories();
        tradeCategoriesRef.current = list;
        setTradeCategories(list);
        return list;
      } catch (err) {
        console.warn('Trade categories lookup failed:', err);
      } finally {
        tradeCategoriesPromiseRef.current = null;
        setTradeCategoriesLoading(false);
      }
      return tradeCategoriesRef.current;
    })();

    tradeCategoriesPromiseRef.current = promise;
    return promise;
  }, []);

  // Preload trade categories and initial cities once when AppProvider mounts
  useEffect(() => {
    loadTradeCategories().catch(() => {});
    getCities('', 20)
      .then(list => setCities(list))
      .catch(() => {})
      .finally(() => setCitiesLoading(false));
  }, [loadTradeCategories]);

  const setLanguage = useCallback(
    (lang: Language) => {
      setLanguageState(lang);
      persistItem(STORAGE_KEYS.LANGUAGE, lang);
      if (isAuthenticated) {
        updateWorkerLanguage(lang).catch(err =>
          console.warn('Remote language sync skipped:', err),
        );
      }
    },
    [isAuthenticated, persistItem],
  );

  const confirmInitialLanguage = useCallback(
    (lang: Language) => {
      setLanguageState(lang);
      setHasSelectedLanguage(true);
      persistItem(STORAGE_KEYS.LANGUAGE, lang);
      persistItem(STORAGE_KEYS.LANG_SELECTED, 'true');
      if (isAuthenticated) {
        updateWorkerLanguage(lang).catch(() => {});
      }
    },
    [isAuthenticated, persistItem],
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

      // Sync language only when different from backend default (Section 6.4.3)
      if ((auth.preferred_language || 'en') !== language) {
        updateWorkerLanguage(language).catch(() => {});
      }
      await refreshProfileFromServer(true);
      setNeedsOnboarding(true);
      setIsAuthenticated(true);
    },
    [language, persistItem, refreshProfileFromServer],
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

      if (auth.preferred_language && VALID_LANGUAGES.includes(auth.preferred_language)) {
        setLanguageState(auth.preferred_language);
        persistItem(STORAGE_KEYS.LANGUAGE, auth.preferred_language);
      }

      setNeedsOnboarding(false);
      setIsAuthenticated(true);
      await refreshProfileFromServer(true);
    },
    [persistItem, refreshProfileFromServer],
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

  useEffect(() => {
    if (hydrated && isAuthenticated) {
      refreshProfileFromServer().catch(() => {});
    }
  }, [hydrated, isAuthenticated, refreshProfileFromServer]);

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
  }, [persistItem, userProfile.availabilityStatus]);

  const saveRemoteLocation = useCallback(
    async (payload: UpdateLocationPayload) => {
      const res = await updateWorkerLocation(payload);
      setUserProfile(prev => {
        const next: UserProfile = {
          ...prev,
          locationMode: res.location_mode,
          city: res.city || prev.city,
          district: res.district || '',
          state: res.state || '',
          areaLocality: res.area_locality || '',
          latitude: res.latitude ?? null,
          longitude: res.longitude ?? null,
          maxTravelKm: res.max_travel_km ?? prev.maxTravelKm,
        };
        persistItem(STORAGE_KEYS.PROFILE, next);
        return next;
      });
    },
    [persistItem],
  );

  const uploadDocumentToLocker = useCallback(
    async (payload: {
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

  const completeOnboarding = useCallback(() => {
    setNeedsOnboarding(false);
    persistItem(STORAGE_KEYS.NEEDS_ONBOARDING, 'false');
  }, [persistItem]);

  const toggleSaveJob = useCallback(
    (jobId: string) => {
      setSavedJobIds(prev => {
        const exists = prev.includes(jobId);
        const next = exists ? prev.filter(id => id !== jobId) : [jobId, ...prev];
        persistItem(STORAGE_KEYS.SAVED, next);
        return next;
      });
    },
    [persistItem],
  );

  const isJobSaved = useCallback(
    (jobId: string) => savedJobIds.includes(jobId),
    [savedJobIds],
  );

  const hasAppliedToJob = useCallback(
    (jobId: string) => applications.some(app => app.jobId === jobId),
    [applications],
  );

  const getApplicationForJob = useCallback(
    (jobId: string) => applications.find(app => app.jobId === jobId),
    [applications],
  );

  const submitJobApplication = useCallback(
    (
      jobId: string,
      availability: JobApplication['availability'],
      note: string,
    ): JobApplication => {
      const existing = applications.find(a => a.jobId === jobId);
      if (existing) return existing;

      const newApp: JobApplication = {
        id: `APP-${Math.floor(1000 + Math.random() * 9000)}`,
        jobId,
        appliedAt: new Date().toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
        availability,
        note: note.trim(),
        status: 'applied',
      };

      setApplications(prev => {
        const next = [newApp, ...prev];
        persistItem(STORAGE_KEYS.APPLICATIONS, next);
        return next;
      });

      const job = INITIAL_JOBS.find(j => j.id === jobId);
      if (job) {
        const newNotif: AppNotification = {
          id: `notif-${Date.now()}`,
          titleEn: `Application Sent: ${job.titleEn}`,
          titleHi: `आवेदन सफल: ${job.titleHi}`,
          bodyEn: `You applied to ${job.companyEn} (${job.city}). Ref: ${newApp.id}`,
          bodyHi: `आपने ${job.companyHi} (${job.city}) में आवेदन किया है। संदर्भ: ${newApp.id}`,
          timeEn: 'Just now',
          timeHi: 'अभी-अभी',
          read: false,
          type: 'application',
        };
        setNotifications(prev => {
          const next = [newNotif, ...prev];
          persistItem(STORAGE_KEYS.NOTIFICATIONS, next);
          return next;
        });
      }

      return newApp;
    },
    [applications, persistItem],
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
      setWorkItems(prev => {
        const next = prev.map(item =>
          item.id === workId
            ? {
                ...item,
                stage: 'completed' as const,
                dateLabelEn: 'Completed • Today',
                dateLabelHi: 'पूरा हुआ • आज',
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
    (notifId: string) => {
      setNotifications(prev => {
        const next = prev.map(n =>
          n.id === notifId ? { ...n, read: true } : n,
        );
        persistItem(STORAGE_KEYS.NOTIFICATIONS, next);
        return next;
      });
    },
    [persistItem],
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications(prev => {
      const next = prev.map(n => ({ ...n, read: true }));
      persistItem(STORAGE_KEYS.NOTIFICATIONS, next);
      return next;
    });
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

  const resetDemoData = useCallback(() => {
    setSavedJobIds(INITIAL_SAVED_IDS);
    setApplications(INITIAL_APPLICATIONS);
    setWorkItems(INITIAL_WORK_ITEMS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setSettingsState(DEFAULT_SETTINGS);
    persistItem(STORAGE_KEYS.SAVED, INITIAL_SAVED_IDS);
    persistItem(STORAGE_KEYS.APPLICATIONS, INITIAL_APPLICATIONS);
    persistItem(STORAGE_KEYS.WORK, INITIAL_WORK_ITEMS);
    persistItem(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
    persistItem(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  }, [persistItem]);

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
    ]);
    await AsyncStorage.setItem(STORAGE_KEYS.AUTH, 'false');
    setUserProfile(EMPTY_AUTHENTICATED_PROFILE);
    persistItem(STORAGE_KEYS.PROFILE, EMPTY_AUTHENTICATED_PROFILE);
    setNeedsOnboarding(false);
    setIsAuthenticated(false);
  }, [persistItem]);

  const unreadCount = useMemo(
    () => notifications.filter(n => !n.read).length,
    [notifications],
  );

  const value: AppContextValue = useMemo(
    () => ({
      hydrated,
      hasSelectedLanguage,
      isAuthenticated,
      needsOnboarding,
      language,
      t: TRANSLATIONS[language],
      userProfile,
      tradeCategories,
      tradeCategoriesLoading,
      cities,
      citiesLoading,
      jobs: INITIAL_JOBS,
      savedJobIds,
      applications,
      workItems,
      notifications,
      unreadCount,
      settings,
      confirmInitialLanguage,
      setLanguage,
      openLanguagePicker,
      loadTradeCategories,
      completeRegistration,
      loginWithPassword,
      refreshProfileFromServer,
      uploadPrivateFile,
      saveRemoteProfile,
      toggleAvailabilityStatus,
      saveRemoteLocation,
      uploadDocumentToLocker,
      registerPushDevice,
      completeOnboarding,
      toggleSaveJob,
      isJobSaved,
      hasAppliedToJob,
      getApplicationForJob,
      submitJobApplication,
      updateProfile,
      toggleWorkCheckIn,
      completeWorkItem,
      markNotificationRead,
      markAllNotificationsRead,
      updateSettings,
      resetDemoData,
      logout,
    }),
    [
      hydrated,
      hasSelectedLanguage,
      isAuthenticated,
      needsOnboarding,
      language,
      userProfile,
      tradeCategories,
      tradeCategoriesLoading,
      cities,
      citiesLoading,
      savedJobIds,
      applications,
      workItems,
      notifications,
      unreadCount,
      settings,
      confirmInitialLanguage,
      setLanguage,
      openLanguagePicker,
      loadTradeCategories,
      completeRegistration,
      loginWithPassword,
      refreshProfileFromServer,
      uploadPrivateFile,
      saveRemoteProfile,
      toggleAvailabilityStatus,
      saveRemoteLocation,
      uploadDocumentToLocker,
      registerPushDevice,
      completeOnboarding,
      toggleSaveJob,
      isJobSaved,
      hasAppliedToJob,
      getApplicationForJob,
      submitJobApplication,
      updateProfile,
      toggleWorkCheckIn,
      completeWorkItem,
      markNotificationRead,
      markAllNotificationsRead,
      updateSettings,
      resetDemoData,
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
