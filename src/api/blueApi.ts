import axios, { AxiosError } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AccountDeletionPreview,
  ApplicationStatus,
  AppNotification,
  ApplyToJobPayload,
  AvailabilityStatus,
  BlueApplicationStatus,
  BlueJobDetailItem,
  BlueJobItem,
  BlueNotificationItem,
  CityOption,
  ConfirmAccountDeletionPayload,
  ConfirmAccountDeletionResponse,
  DashboardResponse,
  DirectRequestItem,
  DirectRequestStatus,
  EducationOption,
  FileUploadAsset,
  JobApplication,
  JobListing,
  Language,
  ListJobsResponse,
  LocationMode,
  MessageReferenceDoctype,
  MyWorkResponse,
  NotificationsResponse,
  PayUnit,
  RequestMessageItem,
  RequestWebDeletionOtpPayload,
  RequestWebDeletionOtpResponse,
  ShiftType,
  TicketDetail,
  TicketPriority,
  TicketSummary,
  TradeCategoryOption,
  UpdateWorkerEmailData,
  VerifyWebDeletionOtpPayload,
  VerifyWebDeletionOtpResponse,
  WorkerApplicationDetail,
  WorkerApplicationSummary,
  WorkerCertificationRow,
  WorkerDocumentRow,
  WorkerDocumentViewParams,
  WorkerHistoryRow,
  WorkerProfileApiData,
  WorkerSkillRow,
} from '@/types';
import { tradeOptionToCategoryId } from '@/utils/tradeCategories';
import { API_DOMAIN, API_METHOD_BASE } from '@/config/env';
import i18n, { getActiveLanguage } from '@/localization/i18n';
import { normalizeLanguage } from '@/localization/languageConfig';

export { API_DOMAIN, API_METHOD_BASE };

export const BLUE_ENDPOINTS = {
  // 3. Master Lookups
  GET_EDUCATION_OPTIONS:
    'stridenex_app.stridenex_blue.doctype.trade_category.trade_category.get_education_options',
  GET_TRADE_CATEGORIES:
    'stridenex_app.stridenex_blue.doctype.trade_category.trade_category.get_trade_categories',
  CREATE_TRADE_CATEGORY:
    'stridenex_app.stridenex_blue.doctype.trade_category.trade_category.create_trade_category',
  GET_CITIES:
    'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.get_cities',
  // 4. Auth
  SEND_OTP: 'stridenex_app.stridenex_blue.auth.send_otp',
  VERIFY_OTP: 'stridenex_app.stridenex_blue.auth.verify_otp',
  REGISTER: 'stridenex_app.stridenex_blue.auth.register',
  LOGIN: 'stridenex_app.stridenex_blue.auth.login',
  REGISTER_DEVICE_TOKEN:
    'stridenex_app.stridenex_blue.auth.register_device_token',
  LOGOUT: 'stridenex_app.stridenex_blue.auth.logout',
  // 5. Worker Profile
  GET_PROFILE:
    'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.get_profile',
  UPDATE_PROFILE:
    'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.update_profile',
  UPDATE_AVAILABILITY:
    'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.update_availability',
  UPDATE_LANGUAGE:
    'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.update_language',
  UPDATE_LOCATION:
    'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.update_location',
  UPLOAD_DOCUMENT:
    'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.upload_document',
  DELETE_DOCUMENT:
    'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.delete_document',
  VIEW_DOCUMENT:
    'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.view_document',
  // 5.2 Built-in Frappe file upload for resume, profile_photo, certificate_file
  UPLOAD_FILE: 'upload_file',
  // Phase 2: Notifications & Jobs (Stridenex Blue role)
  GET_NOTIFICATIONS: 'stridenex_app.stridenex_blue.notifications.get_notifications',
  MARK_NOTIFICATIONS_READ:
    'stridenex_app.stridenex_blue.notifications.mark_as_read',
  LIST_JOBS: 'stridenex_app.stridenex_blue.jobs.list_jobs',
  GET_RECOMMENDED_JOBS: 'stridenex_app.stridenex_blue.jobs.get_recommended_jobs',
  GET_JOB_DETAIL: 'stridenex_app.stridenex_blue.jobs.get_job_detail',
  TOGGLE_SAVE_JOB:
    'stridenex_app.stridenex_blue.doctype.worker_saved_job.worker_saved_job.toggle_save_job',
  GET_DASHBOARD: 'stridenex_app.stridenex_blue.jobs.get_dashboard',
  // Phase 3: Worker Applications, Document Sharing, Direct Requests & Messaging (Stridenex Blue role)
  APPLY_TO_JOB:
    'stridenex_app.stridenex_blue.doctype.worker_job_application.worker_job_application.apply_to_job',
  GET_MY_APPLICATIONS:
    'stridenex_app.stridenex_blue.doctype.worker_job_application.worker_job_application.get_my_applications',
  GET_APPLICATION_DETAIL:
    'stridenex_app.stridenex_blue.doctype.worker_job_application.worker_job_application.get_application_detail',
  WITHDRAW_APPLICATION:
    'stridenex_app.stridenex_blue.doctype.worker_job_application.worker_job_application.withdraw_application',
  SHARE_APPLICATION_DOCUMENTS:
    'stridenex_app.stridenex_blue.doctype.worker_job_application.worker_job_application.share_application_documents',
  GET_DIRECT_REQUESTS:
    'stridenex_app.stridenex_blue.doctype.industry_direct_request.industry_direct_request.get_direct_requests',
  RESPOND_TO_REQUEST:
    'stridenex_app.stridenex_blue.doctype.industry_direct_request.industry_direct_request.respond_to_request',
  SEND_REQUEST_MESSAGE:
    'stridenex_app.stridenex_blue.doctype.industry_direct_request.industry_direct_request.send_request_message',
  GET_REQUEST_MESSAGES:
    'stridenex_app.stridenex_blue.doctype.industry_direct_request.industry_direct_request.get_request_messages',
  GET_MY_WORK:
    'stridenex_app.stridenex_blue.doctype.worker_job_application.worker_job_application.get_my_work',
  RESPOND_TO_OFFER:
    'stridenex_app.stridenex_blue.doctype.worker_job_application.worker_job_application.respond_to_offer',
  // Phase 4: Password Management, Helpdesk Tickets & Account Email
  FORGOT_PASSWORD_SEND_OTP:
    'stridenex_app.stridenex_blue.auth.forgot_password_send_otp',
  FORGOT_PASSWORD_VERIFY_OTP:
    'stridenex_app.stridenex_blue.auth.forgot_password_verify_otp',
  RESET_PASSWORD: 'stridenex_app.stridenex_blue.auth.reset_password',
  CHANGE_PASSWORD: 'stridenex_app.stridenex_blue.auth.change_password',
  CREATE_TICKET: 'stridenex_app.api_stridenex_app.ticket.create_ticket',
  GET_MY_TICKETS: 'stridenex_app.api_stridenex_app.ticket.get_my_tickets',
  GET_TICKET_DETAILS:
    'stridenex_app.api_stridenex_app.ticket.get_ticket_details',
  ADD_TICKET_COMMENT:
    'stridenex_app.api_stridenex_app.ticket.add_ticket_comment',
  UPDATE_EMAIL:
    'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.update_email',
  // Account Deletion
  GET_ACCOUNT_DELETION_PREVIEW:
    'stridenex_app.api_stridenex_app.account_deletion.get_account_deletion_preview',
  REQUEST_WEB_DELETION_OTP:
    'stridenex_app.api_stridenex_app.account_deletion.request_web_deletion_otp',
  VERIFY_WEB_DELETION_OTP:
    'stridenex_app.api_stridenex_app.account_deletion.verify_web_deletion_otp',
  CONFIRM_ACCOUNT_DELETION:
    'stridenex_app.api_stridenex_app.account_deletion.confirm_account_deletion',
} as const;

export const CREDENTIAL_KEYS = {
  API_KEY: '@stridenex_blue_api_key',
  API_SECRET: '@stridenex_blue_api_secret',
  WORKER_ID: '@stridenex_blue_worker_id',
} as const;

const GUEST_ROUTES = new Set<string>([
  BLUE_ENDPOINTS.GET_EDUCATION_OPTIONS,
  BLUE_ENDPOINTS.GET_TRADE_CATEGORIES,
  BLUE_ENDPOINTS.GET_CITIES,
  BLUE_ENDPOINTS.SEND_OTP,
  BLUE_ENDPOINTS.VERIFY_OTP,
  BLUE_ENDPOINTS.REGISTER,
  BLUE_ENDPOINTS.LOGIN,
  BLUE_ENDPOINTS.FORGOT_PASSWORD_SEND_OTP,
  BLUE_ENDPOINTS.FORGOT_PASSWORD_VERIFY_OTP,
  BLUE_ENDPOINTS.RESET_PASSWORD,
  BLUE_ENDPOINTS.REQUEST_WEB_DELETION_OTP,
  BLUE_ENDPOINTS.VERIFY_WEB_DELETION_OTP,
]);

export interface FrappeEnvelope<T> {
  status: 'success' | 'error';
  message: string;
  data: T;
}

const api = axios.create({
  baseURL: API_METHOD_BASE,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

export async function getAuthHeader(): Promise<string | null> {
  const [apiKey, apiSecret] = await Promise.all([
    AsyncStorage.getItem(CREDENTIAL_KEYS.API_KEY),
    AsyncStorage.getItem(CREDENTIAL_KEYS.API_SECRET),
  ]);
  if (apiKey && apiSecret) {
    return `token ${apiKey.trim()}:${apiSecret.trim()}`;
  }
  return null;
}

export function buildWorkerDocumentUrl(
  params: WorkerDocumentViewParams,
): string {
  const parts: string[] = [];
  if (params.document_id) {
    parts.push(`document_id=${encodeURIComponent(params.document_id)}`);
  } else if (params.certification_id) {
    parts.push(
      `certification_id=${encodeURIComponent(params.certification_id)}`,
    );
  } else if (params.file_type) {
    parts.push(`file_type=${encodeURIComponent(params.file_type)}`);
  } else if (params.file_url) {
    parts.push(`file_url=${encodeURIComponent(params.file_url)}`);
  }
  if (params.download !== undefined) {
    parts.push(`download=${params.download}`);
  }
  const qs = parts.join('&');
  return `${API_METHOD_BASE}${BLUE_ENDPOINTS.VIEW_DOCUMENT}${qs ? `?${qs}` : ''}`;
}

export function resolveFrappeFileUrl(filePath?: string | null): string {
  const clean = (filePath || '').trim();
  if (!clean) return '';

  if (clean.startsWith('/private/')) {
    return buildWorkerDocumentUrl({ file_url: clean, download: 0 });
  }
  if (clean.startsWith(`${API_DOMAIN}/private/`)) {
    const relPath = clean.slice(API_DOMAIN.length);
    return buildWorkerDocumentUrl({ file_url: relPath, download: 0 });
  }

  const encoded = clean.includes(' ') ? encodeURI(clean) : clean;
  if (/^https?:\/\//i.test(encoded)) return encoded;
  return `${API_DOMAIN}${encoded.startsWith('/') ? encoded : `/${encoded}`}`;
}

const LOCALIZED_GET_ROUTES = new Set<string>([
  BLUE_ENDPOINTS.GET_EDUCATION_OPTIONS,
  BLUE_ENDPOINTS.GET_TRADE_CATEGORIES,
  BLUE_ENDPOINTS.GET_CITIES,
  BLUE_ENDPOINTS.GET_PROFILE,
  BLUE_ENDPOINTS.GET_NOTIFICATIONS,
  BLUE_ENDPOINTS.LIST_JOBS,
  BLUE_ENDPOINTS.GET_RECOMMENDED_JOBS,
  BLUE_ENDPOINTS.GET_JOB_DETAIL,
  BLUE_ENDPOINTS.GET_DASHBOARD,
  BLUE_ENDPOINTS.GET_MY_APPLICATIONS,
  BLUE_ENDPOINTS.GET_APPLICATION_DETAIL,
  BLUE_ENDPOINTS.GET_DIRECT_REQUESTS,
  BLUE_ENDPOINTS.GET_REQUEST_MESSAGES,
  BLUE_ENDPOINTS.GET_MY_WORK,
  BLUE_ENDPOINTS.GET_MY_TICKETS,
  BLUE_ENDPOINTS.GET_TICKET_DETAILS,
]);

export const blueApiClient = api;

api.interceptors.request.use(async config => {
  const url = config.url || '';
  const activeLang = getActiveLanguage();

  config.headers = config.headers || {};
  if (!config.headers['Accept-Language']) {
    config.headers['Accept-Language'] = activeLang;
  }

  const method = (config.method || 'get').toLowerCase();
  if (method === 'get' && LOCALIZED_GET_ROUTES.has(url)) {
    const existingParams =
      config.params && typeof config.params === 'object' ? config.params : {};
    if (!('language' in existingParams) || !existingParams.language) {
      config.params = { ...existingParams, language: activeLang };
    }
  }

  const isGuestDeletionConfirm =
    url === BLUE_ENDPOINTS.CONFIRM_ACCOUNT_DELETION &&
    Boolean(
      config.data &&
        typeof config.data === 'object' &&
        (config.data as Record<string, unknown>).deletion_token,
    );

  if (!GUEST_ROUTES.has(url) && !isGuestDeletionConfirm) {
    const authHeader = await getAuthHeader();
    if (authHeader) {
      config.headers.Authorization = authHeader;
    }
  }
  return config;
});

async function postMultipart<T>(
  endpoint: string,
  formData: FormData,
): Promise<T> {
  const authHeader = await getAuthHeader();
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (authHeader) {
    headers.Authorization = authHeader;
  }

  const response = await fetch(`${API_METHOD_BASE}${endpoint}`, {
    method: 'POST',
    headers,
    body: formData,
  });

  const text = await response.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(
      response.ok
        ? 'Unexpected non-JSON response from server.'
        : `Upload failed (${response.status})`,
    );
  }

  if (!response.ok) {
    const errBody = json as {
      message?: { message?: string } | string;
      _server_messages?: string;
      exception?: string;
    };
    const msgObj = errBody?.message;
    if (msgObj && typeof msgObj === 'object' && msgObj.message) {
      throw new Error(msgObj.message);
    }
    if (typeof msgObj === 'string' && msgObj.trim()) {
      throw new Error(msgObj);
    }
    if (errBody?._server_messages) {
      try {
        const parsed = JSON.parse(errBody._server_messages);
        if (Array.isArray(parsed) && parsed[0]) {
          const inner = JSON.parse(parsed[0]);
          if (inner?.message) throw new Error(String(inner.message));
        }
      } catch (innerErr) {
        if (innerErr instanceof Error && innerErr.message) {
          throw innerErr;
        }
      }
    }
    if (typeof errBody?.exception === 'string' && errBody.exception.trim()) {
      throw new Error(errBody.exception);
    }
    throw new Error(`Upload failed (${response.status})`);
  }

  return json as T;
}

function extractApiError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const axErr = err as AxiosError<{
      message?: { message?: string; status?: string } | string;
      exception?: string;
      _server_messages?: string;
    }>;
    const msgObj = axErr.response?.data?.message;
    if (msgObj && typeof msgObj === 'object' && msgObj.message) {
      return msgObj.message;
    }
    if (typeof msgObj === 'string' && msgObj.trim()) {
      return msgObj;
    }
    if (axErr.response?.data?._server_messages) {
      try {
        const parsed = JSON.parse(axErr.response.data._server_messages);
        if (Array.isArray(parsed) && parsed[0]) {
          const inner = JSON.parse(parsed[0]);
          if (inner?.message) return String(inner.message);
        }
      } catch {
        // fallback below
      }
    }
    if (axErr.message) return axErr.message;
  }
  if (err instanceof Error) return err.message;
  return 'Request failed. Please try again.';
}

function unwrapEnvelope<T>(raw: unknown): FrappeEnvelope<T> {
  const envelope = (raw as { message?: FrappeEnvelope<T> })?.message;
  if (!envelope) {
    throw new Error('Unexpected response from server.');
  }
  if (envelope.status === 'error') {
    throw new Error(envelope.message || 'Operation failed');
  }
  return envelope;
}

const educationOptionsCache = new Map<string, EducationOption[]>();
const educationOptionsInFlight = new Map<string, Promise<EducationOption[]>>();
const tradeCategoriesCache = new Map<string, TradeCategoryOption[]>();
const tradeCategoriesInFlightMap = new Map<
  string,
  Promise<TradeCategoryOption[]>
>();
const citiesCache = new Map<string, CityOption[]>();
const citiesInFlight = new Map<string, Promise<CityOption[]>>();

// 3.0 Get Education Qualification & Specialization Options (Guest)
export async function getEducationOptions(
  forceRefresh = false,
): Promise<EducationOption[]> {
  const lang = getActiveLanguage();
  if (!forceRefresh && educationOptionsCache.has(lang)) {
    return educationOptionsCache.get(lang) || [];
  }
  const existing = educationOptionsInFlight.get(lang);
  if (existing) return existing;

  const req = (async () => {
    try {
      const res = await api.get(BLUE_ENDPOINTS.GET_EDUCATION_OPTIONS);
      const env = unwrapEnvelope<EducationOption[]>(res.data);
      const list = Array.isArray(env.data) ? env.data : [];
      educationOptionsCache.set(lang, list);
      return list;
    } catch (err) {
      throw new Error(extractApiError(err));
    } finally {
      educationOptionsInFlight.delete(lang);
    }
  })();

  educationOptionsInFlight.set(lang, req);
  return req;
}

// 3.1 Get Active Trade Categories (Guest) - supports optional qualification & specialization filtering
export async function getTradeCategories(
  options?:
    | boolean
    | {
        forceRefresh?: boolean;
        qualification?: string;
        specialization?: string;
      },
): Promise<TradeCategoryOption[]> {
  const forceRefresh =
    typeof options === 'boolean' ? options : Boolean(options?.forceRefresh);
  const qualification =
    typeof options === 'object' ? (options?.qualification || '').trim() : '';
  const specialization =
    typeof options === 'object' ? (options?.specialization || '').trim() : '';
  const lang = getActiveLanguage();
  const cacheKey = `${lang}::${qualification.toLowerCase()}::${specialization.toLowerCase()}`;

  if (!forceRefresh && tradeCategoriesCache.has(cacheKey)) {
    return tradeCategoriesCache.get(cacheKey) || [];
  }
  const inFlight = tradeCategoriesInFlightMap.get(cacheKey);
  if (inFlight) {
    return inFlight;
  }

  const params: Record<string, string> = {};
  if (qualification) params.qualification = qualification;
  if (specialization) params.specialization = specialization;

  const req = (async () => {
    try {
      const res =
        Object.keys(params).length > 0
          ? await api.get(BLUE_ENDPOINTS.GET_TRADE_CATEGORIES, { params })
          : await api.get(BLUE_ENDPOINTS.GET_TRADE_CATEGORIES);
      const env = unwrapEnvelope<TradeCategoryOption[]>(res.data);
      const list = Array.isArray(env.data) ? env.data : [];
      tradeCategoriesCache.set(cacheKey, list);
      return list;
    } catch (err) {
      throw new Error(extractApiError(err));
    } finally {
      tradeCategoriesInFlightMap.delete(cacheKey);
    }
  })();

  tradeCategoriesInFlightMap.set(cacheKey, req);
  return req;
}

// 3.1b Create Custom Trade Category (Authenticated)
export async function createTradeCategory(payload: {
  trade_name: string;
  trade_code?: string;
  icon_name?: string;
}): Promise<TradeCategoryOption> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.CREATE_TRADE_CATEGORY, payload);
    const env = unwrapEnvelope<TradeCategoryOption>(res.data);
    tradeCategoriesCache.clear();
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// 3.2 Search Cities (Guest) - cached & deduplicated by search + limit
export async function getCities(
  search = '',
  limit = 20,
): Promise<CityOption[]> {
  const cleanSearch = search.trim();
  const lang = getActiveLanguage();
  const cacheKey = `${lang}::${cleanSearch.toLowerCase()}::${limit}`;
  const cached = citiesCache.get(cacheKey);
  if (cached) {
    return cached;
  }
  const existing = citiesInFlight.get(cacheKey);
  if (existing) {
    return existing;
  }

  const req = (async () => {
    try {
      const res = await api.get(BLUE_ENDPOINTS.GET_CITIES, {
        params: { search: cleanSearch, limit },
      });
      const env = unwrapEnvelope<CityOption[]>(res.data);
      const list = Array.isArray(env.data) ? env.data : [];
      citiesCache.set(cacheKey, list);
      return list;
    } catch (err) {
      throw new Error(extractApiError(err));
    } finally {
      citiesInFlight.delete(cacheKey);
    }
  })();

  citiesInFlight.set(cacheKey, req);
  return req;
}

// 4.1 Send Mobile OTP (Registration)
export async function sendRegistrationOtp(mobile_no: string): Promise<{
  mobile_no: string;
  expires_in_sec: number;
  message: string;
}> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.SEND_OTP, { mobile_no });
    const env = unwrapEnvelope<{ mobile_no: string; expires_in_sec: number }>(
      res.data,
    );
    return { ...env.data, message: env.message };
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// 4.2 Verify Mobile OTP (Registration Step)
export async function verifyRegistrationOtp(
  mobile_no: string,
  otp: string,
): Promise<{
  mobile_no: string;
  verified: boolean;
  verified_token: string;
  expires_in_sec: number;
  message: string;
}> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.VERIFY_OTP, {
      mobile_no,
      otp,
    });
    const env = unwrapEnvelope<{
      mobile_no: string;
      verified: boolean;
      verified_token: string;
      expires_in_sec: number;
    }>(res.data);
    return { ...env.data, message: env.message };
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

export interface RegisterPayload {
  first_name: string;
  last_name?: string;
  mobile_no: string;
  verified_token: string;
  email?: string;
  password: string;
  confirm_password: string;
  primary_trade?: string;
}

export interface AuthSessionResponse {
  user: string;
  worker_id: string;
  full_name: string;
  preferred_language: Language;
  api_key: string;
  api_secret: string;
}

// 4.3 Complete Registration
export async function registerWorker(
  payload: RegisterPayload,
): Promise<AuthSessionResponse> {
  try {
    const body: Record<string, string> = {
      first_name: payload.first_name,
      mobile_no: payload.mobile_no,
      verified_token: payload.verified_token,
      password: payload.password,
      confirm_password: payload.confirm_password,
    };
    if (payload.last_name?.trim()) {
      body.last_name = payload.last_name.trim();
    }
    if (payload.email?.trim()) {
      body.email = payload.email.trim();
    }
    if (payload.primary_trade?.trim()) {
      body.primary_trade = payload.primary_trade.trim();
    }

    const res = await api.post(BLUE_ENDPOINTS.REGISTER, body);
    const env = unwrapEnvelope<AuthSessionResponse>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// 4.4 Login (Mobile Number or Email + Password, No OTP)
export async function loginWorker(
  usr: string,
  password: string,
): Promise<AuthSessionResponse> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.LOGIN, {
      usr: usr.trim(),
      password,
    });
    const env = unwrapEnvelope<AuthSessionResponse>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// 4.5 Register FCM Device Token
export async function registerDeviceToken(payload: {
  fcm_token: string;
  platform?: 'android' | 'ios' | 'web' | 'other';
  device_id?: string;
  device_info?: string;
}): Promise<{ name: string; platform: string }> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.REGISTER_DEVICE_TOKEN, payload);
    const env = unwrapEnvelope<{ name: string; platform: string }>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// 4.6 Logout
export async function logoutWorker(payload?: {
  fcm_token?: string;
  revoke_token?: boolean;
}): Promise<{ revoked: boolean }> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.LOGOUT, payload || {});
    const env = unwrapEnvelope<{ revoked: boolean }>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// 5.1 Get Worker Profile
export async function getWorkerProfile(): Promise<WorkerProfileApiData> {
  try {
    const res = await api.get(BLUE_ENDPOINTS.GET_PROFILE);
    const env = unwrapEnvelope<WorkerProfileApiData>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

const ALLOWED_PROFILE_FILE_EXT_REGEX = /\.(pdf|jpe?g|png|docx?)$/i;

export function isAllowedProfileFileExtension(fileNameOrUrl: string): boolean {
  const clean = fileNameOrUrl.trim().split('?')[0].split('#')[0];
  if (!clean) return false;
  return ALLOWED_PROFILE_FILE_EXT_REGEX.test(clean);
}

// 5.2 Built-in Frappe Private File Upload (resume, profile_photo, certificate_file)
export async function uploadFrappeFile(
  file: FileUploadAsset,
  isPrivate = true,
): Promise<string> {
  const targetName = file.name || file.uri;
  if (!isAllowedProfileFileExtension(targetName)) {
    throw new Error(
      'Unsupported file format. Allowed: .pdf, .jpg, .jpeg, .png, .doc, .docx',
    );
  }
  try {
    const formData = new FormData();
    formData.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.type || 'application/octet-stream',
    } as unknown as Blob);
    formData.append('is_private', isPrivate ? '1' : '0');

    const raw = await postMultipart<{ message?: { file_url?: string } }>(
      BLUE_ENDPOINTS.UPLOAD_FILE,
      formData,
    );
    const fileUrl = raw?.message?.file_url;
    if (!fileUrl || typeof fileUrl !== 'string') {
      throw new Error('File upload did not return file_url.');
    }
    return fileUrl;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

export interface UpdateProfilePayload {
  full_name?: string;
  highest_qualification?: string;
  specialization?: string;
  primary_trade?: string;
  secondary_trades?: string;
  years_of_experience?: number;
  headline?: string;
  expected_pay_amount?: number;
  expected_pay_unit?: PayUnit;
  preferred_shift?: string;
  max_travel_km?: number;
  languages_spoken?: string;
  profile_photo?: string | null;
  resume?: string | null;
  skills?: WorkerSkillRow[];
  certifications?: WorkerCertificationRow[];
  work_history?: WorkerHistoryRow[];
}

// 5.2 Update Worker Profile
export async function updateWorkerProfile(
  payload: UpdateProfilePayload,
): Promise<WorkerProfileApiData> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.UPDATE_PROFILE, payload);
    const env = unwrapEnvelope<WorkerProfileApiData>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// 5.3 Update Availability Status
export async function updateWorkerAvailability(
  availability_status: AvailabilityStatus,
): Promise<{ availability_status: AvailabilityStatus }> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.UPDATE_AVAILABILITY, {
      availability_status,
    });
    const env = unwrapEnvelope<{ availability_status: AvailabilityStatus }>(
      res.data,
    );
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// 5.4 Update Preferred Language
export async function updateWorkerLanguage(
  preferred_language: Language,
): Promise<{ preferred_language: Language }> {
  try {
    const code = normalizeLanguage(preferred_language);
    const res = await api.post(BLUE_ENDPOINTS.UPDATE_LANGUAGE, {
      preferred_language: code,
    });
    const env = unwrapEnvelope<{ preferred_language: Language }>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

export interface UpdateLocationPayload {
  location_mode: LocationMode;
  city?: string;
  district?: string;
  state?: string;
  area_locality?: string;
  latitude?: number;
  longitude?: number;
  max_travel_km?: number;
}

// 5.5 Update Location
export async function updateWorkerLocation(
  payload: UpdateLocationPayload,
): Promise<{
  location_mode: LocationMode;
  city: string;
  district: string | null;
  state: string | null;
  area_locality: string | null;
  latitude: number | null;
  longitude: number | null;
  max_travel_km: number;
}> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.UPDATE_LOCATION, payload);
    const env = unwrapEnvelope<{
      location_mode: LocationMode;
      city: string;
      district: string | null;
      state: string | null;
      area_locality: string | null;
      latitude: number | null;
      longitude: number | null;
      max_travel_km: number;
    }>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// 5.6 Upload or Replace Document in Document Locker
export async function uploadWorkerDocument(payload: {
  document_id?: string;
  document_type: WorkerDocumentRow['document_type'];
  masked_number?: string;
  document_file?: string;
  file?: FileUploadAsset;
}): Promise<WorkerDocumentRow[]> {
  try {
    if (payload.file) {
      const targetName = payload.file.name || payload.file.uri;
      if (!isAllowedProfileFileExtension(targetName)) {
        throw new Error(
          'Unsupported file format. Allowed: .pdf, .jpg, .jpeg, .png, .doc, .docx',
        );
      }
      const formData = new FormData();
      if (payload.document_id) {
        formData.append('document_id', payload.document_id);
      }
      formData.append('document_type', payload.document_type);
      if (payload.masked_number) {
        formData.append('masked_number', payload.masked_number);
      }
      formData.append('file', {
        uri: payload.file.uri,
        name: payload.file.name,
        type: payload.file.type || 'application/octet-stream',
      } as unknown as Blob);
      const raw = await postMultipart<unknown>(
        BLUE_ENDPOINTS.UPLOAD_DOCUMENT,
        formData,
      );
      const env = unwrapEnvelope<WorkerDocumentRow[]>(raw);
      return env.data;
    }

    if (
      payload.document_file &&
      !isAllowedProfileFileExtension(payload.document_file)
    ) {
      throw new Error(
        'Unsupported file format. Allowed: .pdf, .jpg, .jpeg, .png, .doc, .docx',
      );
    }

    const res = await api.post(BLUE_ENDPOINTS.UPLOAD_DOCUMENT, {
      document_id: payload.document_id || undefined,
      document_type: payload.document_type,
      masked_number: payload.masked_number || undefined,
      document_file: payload.document_file,
    });
    const env = unwrapEnvelope<WorkerDocumentRow[]>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// 5.7 Delete Document from Document Locker
export async function deleteWorkerDocument(
  document_id: string,
): Promise<WorkerDocumentRow[]> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.DELETE_DOCUMENT, {
      document_id,
    });
    const env = unwrapEnvelope<WorkerDocumentRow[]>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// --- Phase 2: Notifications & Jobs (Stridenex Blue Role) ---

function computePostedDaysAgo(publishedOn?: string | null): number {
  if (!publishedOn) return 0;
  const normalized = publishedOn.includes('T')
    ? publishedOn
    : publishedOn.replace(' ', 'T');
  const parsed = Date.parse(normalized);
  if (Number.isNaN(parsed)) return 0;
  const diffDays = Math.floor((Date.now() - parsed) / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 0;
}

function mapShiftType(shiftType?: string | null): ShiftType {
  const s = (shiftType || '').toLowerCase();
  if (s.includes('night')) return 'night';
  if (s.includes('rotational')) return 'rotational';
  return 'day';
}

export function mapBlueJobToListing(
  item: BlueJobItem | BlueJobDetailItem,
  options?: { isRecommended?: boolean; isNearby?: boolean; maxTravelKm?: number },
): JobListing {
  const detail = item as BlueJobDetailItem;
  const salaryMin = Number(item.salary_from ?? item.salary_to ?? 0);
  const salaryMax = Number(item.salary_to ?? item.salary_from ?? 0);
  const company =
    item.company_name?.trim() ||
    item.industry?.trim() ||
    i18n.t('jobs:details.verifiedEmployer');
  const city = item.site_city?.trim() || '';
  const area = item.location?.trim() || city;

  const requirements: string[] = [];
  if (detail.safety_requirements?.trim()) {
    requirements.push(detail.safety_requirements.trim());
  }
  if (item.facilities_provided?.trim()) {
    requirements.push(`Facilities: ${item.facilities_provided.trim()}`);
  }
  if (item.duration_label?.trim()) {
    requirements.push(`Duration: ${item.duration_label.trim()}`);
  }

  const rawExperience = (detail.experience || '').trim();

  return {
    id: item.name,
    titleEn: item.job_title || item.name,
    titleHi: item.job_title || item.name,
    companyEn: company,
    companyHi: company,
    city,
    areaEn: area,
    areaHi: area,
    category: tradeOptionToCategoryId(item.trade_category),
    tradeCategory: item.trade_category,
    industrySector: item.industry_sector || undefined,
    workType: item.work_type || undefined,
    shiftTiming: item.shift_timing || undefined,
    durationLabel: item.duration_label || undefined,
    salaryMin,
    salaryMax,
    salaryPeriod: item.pay_unit === 'Per Day' ? 'day' : 'month',
    workingHoursEn: item.shift_timing || item.shift_type || '',
    workingHoursHi: item.shift_timing || item.shift_type || '',
    shift: mapShiftType(item.shift_type),
    experienceEn: rawExperience,
    experienceHi: rawExperience,
    descriptionEn: detail.job_description || '',
    descriptionHi: detail.job_description || '',
    requirementsEn: requirements,
    requirementsHi: requirements,
    facilitiesProvided: item.facilities_provided || undefined,
    safetyRequirements: detail.safety_requirements || undefined,
    contactPerson: detail.contact_person || undefined,
    contactEmail: detail.contact_email || undefined,
    contactPhone: detail.contact_phone || undefined,
    distanceKm: item.distance_km ?? null,
    lastDate: item.last_date ?? null,
    publishedOn: item.published_on ?? null,
    isSaved: Boolean(item.is_saved),
    isApplied: Boolean(item.is_applied),
    vacancies: Number(item.openings || 1),
    isNearby: Boolean(
      options?.isNearby ??
        (item.distance_km != null &&
          (options?.maxTravelKm == null ||
            Number(item.distance_km) <= options.maxTravelKm)),
    ),
    isRecommended: Boolean(options?.isRecommended),
    postedDaysAgo: computePostedDaysAgo(item.published_on),
    verified: true,
  };
}

export function mapBlueNotification(item: BlueNotificationItem): AppNotification {
  const notifType: AppNotification['type'] =
    item.document_type === 'Industry Job Profile'
      ? 'job'
      : (item.type || '').toLowerCase().includes('work')
      ? 'work'
      : 'application';
  return {
    id: item.name,
    titleEn: item.title,
    titleHi: item.title,
    bodyEn: item.body,
    bodyHi: item.body,
    timeEn: item.creation,
    timeHi: item.creation,
    read: Boolean(item.read),
    type: notifType,
    documentType: item.document_type ?? null,
    documentName: item.document_name ?? null,
    rawType: item.type,
  };
}

// Phase 2 - 3.1 Get Notifications
export async function getNotifications(params?: {
  limit?: number;
  offset?: number;
  unread_only?: 0 | 1;
}): Promise<NotificationsResponse> {
  try {
    const res = await api.get(BLUE_ENDPOINTS.GET_NOTIFICATIONS, {
      params: {
        limit: params?.limit ?? 20,
        offset: params?.offset ?? 0,
        unread_only: params?.unread_only ?? 0,
      },
    });
    const env = unwrapEnvelope<NotificationsResponse>(res.data);
    return {
      unread_count: Number(env.data?.unread_count ?? 0),
      items: Array.isArray(env.data?.items) ? env.data.items : [],
    };
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 2 - 3.2 Mark Notifications as Read
export async function markNotificationsRead(payload: {
  notification_id?: string;
  mark_all?: boolean;
}): Promise<{ unread_count: number }> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.MARK_NOTIFICATIONS_READ, payload);
    const env = unwrapEnvelope<{ unread_count: number }>(res.data);
    return { unread_count: Number(env.data?.unread_count ?? 0) };
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

export interface ListJobsParams {
  trade?: string;
  work_type?: string;
  shift?: string;
  city?: string;
  lat?: number;
  lng?: number;
  radius_km?: number;
  search?: string;
  only_saved?: 0 | 1;
  limit?: number;
  offset?: number;
}

// Phase 2 - 5.1 List & Filter Jobs
export async function listJobs(
  params?: ListJobsParams,
): Promise<ListJobsResponse> {
  try {
    const query: Record<string, string | number> = {};
    if (params?.trade) query.trade = params.trade;
    if (params?.work_type) query.work_type = params.work_type;
    if (params?.shift) query.shift = params.shift;
    if (params?.city) query.city = params.city;
    if (params?.lat != null) query.lat = params.lat;
    if (params?.lng != null) query.lng = params.lng;
    if (params?.radius_km != null) query.radius_km = params.radius_km;
    if (params?.search) query.search = params.search;
    if (params?.only_saved !== undefined) query.only_saved = params.only_saved;
    query.limit = params?.limit ?? 20;
    query.offset = params?.offset ?? 0;

    const res = await api.get(BLUE_ENDPOINTS.LIST_JOBS, { params: query });
    const env = unwrapEnvelope<ListJobsResponse>(res.data);
    return {
      total: Number(env.data?.total ?? 0),
      items: Array.isArray(env.data?.items) ? env.data.items : [],
    };
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 2 - 5.2 Get Recommended Jobs
export async function getRecommendedJobs(
  limit = 10,
): Promise<BlueJobItem[]> {
  try {
    const res = await api.get(BLUE_ENDPOINTS.GET_RECOMMENDED_JOBS, {
      params: { limit },
    });
    const env = unwrapEnvelope<BlueJobItem[] | { items?: BlueJobItem[] }>(
      res.data,
    );
    if (Array.isArray(env.data)) return env.data;
    if (env.data && Array.isArray(env.data.items)) return env.data.items;
    return [];
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

const jobDetailInFlight = new Map<string, Promise<BlueJobDetailItem>>();

// Phase 2 - 5.3 Get Job Detail
export function clearLocalizedApiCaches(): void {
  educationOptionsCache.clear();
  educationOptionsInFlight.clear();
  tradeCategoriesCache.clear();
  tradeCategoriesInFlightMap.clear();
  citiesCache.clear();
  citiesInFlight.clear();
  jobDetailInFlight.clear();
}

export async function getJobDetail(
  job_profile: string,
): Promise<BlueJobDetailItem> {
  const lang = getActiveLanguage();
  const flightKey = `${lang}::${job_profile}`;
  const existing = jobDetailInFlight.get(flightKey);
  if (existing) {
    return existing;
  }

  const req = (async () => {
    try {
      const res = await api.get(BLUE_ENDPOINTS.GET_JOB_DETAIL, {
        params: { job_profile },
      });
      const env = unwrapEnvelope<BlueJobDetailItem>(res.data);
      return env.data;
    } catch (err) {
      throw new Error(extractApiError(err));
    } finally {
      jobDetailInFlight.delete(flightKey);
    }
  })();

  jobDetailInFlight.set(flightKey, req);
  return req;
}

// Phase 2 - 5.4 Toggle Save Job
export async function toggleSaveJobApi(job_profile: string): Promise<{
  job_profile: string;
  is_saved: boolean;
}> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.TOGGLE_SAVE_JOB, { job_profile });
    const env = unwrapEnvelope<{ job_profile: string; is_saved: boolean }>(
      res.data,
    );
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 2 - 5.5 Get Worker Home Dashboard
export async function getWorkerDashboard(): Promise<DashboardResponse> {
  try {
    const res = await api.get(BLUE_ENDPOINTS.GET_DASHBOARD);
    const env = unwrapEnvelope<DashboardResponse>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

const VALID_APPLICATION_STATUSES: readonly BlueApplicationStatus[] = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Site Trial / Call',
  'Offer',
  'Hired',
  'Rejected',
  'Withdrawn',
];

export function normalizeApplicationStatus(raw?: string | null): ApplicationStatus {
  if (raw && (VALID_APPLICATION_STATUSES as readonly string[]).includes(raw)) {
    return raw as BlueApplicationStatus;
  }
  return 'Applied';
}

export function mapApplicationToJobApplication(
  item: WorkerApplicationSummary | WorkerApplicationDetail,
): JobApplication {
  const detail = item as Partial<WorkerApplicationDetail>;
  const docs = Array.isArray(detail.application_documents)
    ? detail.application_documents
    : undefined;
  return {
    id: item.name,
    jobId: item.job_profile,
    jobTitle: item.job_title || item.job_profile,
    companyName:
      item.company_name ||
      item.industry ||
      i18n.t('jobs:success.companyFallback'),
    industry: item.industry ?? null,
    jobLocation: item.job_location ?? null,
    appliedAt: item.application_date,
    status: normalizeApplicationStatus(item.status),
    expectedPay: item.expected_pay ?? null,
    availableFrom: item.available_from ?? null,
    statusUpdatedOn: item.status_updated_on ?? null,
    sharedDocumentsCount:
      typeof item.shared_documents_count === 'number'
        ? item.shared_documents_count
        : docs
        ? docs.length
        : 0,
    resume: detail.resume ?? null,
    industryRemarks: detail.industry_remarks ?? null,
    applicationDocuments: docs,
  };
}

// Phase 3 - 3.1 Apply to a Blue-Collar Job
export async function applyToJobApi(
  payload: ApplyToJobPayload,
): Promise<WorkerApplicationDetail> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.APPLY_TO_JOB, payload);
    const env = unwrapEnvelope<WorkerApplicationDetail>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 3 - 3.2 Get My Applications
export async function getMyApplicationsApi(params?: {
  status?: 'All' | BlueApplicationStatus;
  limit?: number;
  offset?: number;
}): Promise<WorkerApplicationSummary[]> {
  try {
    const query: Record<string, string | number> = {};
    if (params?.status) query.status = params.status;
    query.limit = params?.limit ?? 50;
    query.offset = params?.offset ?? 0;
    const res = await api.get(BLUE_ENDPOINTS.GET_MY_APPLICATIONS, {
      params: query,
    });
    const env = unwrapEnvelope<WorkerApplicationSummary[]>(res.data);
    return Array.isArray(env.data) ? env.data : [];
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 3 - 3.3 Get Application Detail
export async function getApplicationDetailApi(
  application_id: string,
): Promise<WorkerApplicationDetail> {
  try {
    const res = await api.get(BLUE_ENDPOINTS.GET_APPLICATION_DETAIL, {
      params: { application_id },
    });
    const env = unwrapEnvelope<WorkerApplicationDetail>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 3 - 3.4 Withdraw Application
export async function withdrawApplicationApi(
  application_id: string,
): Promise<{ name: string; status: string }> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.WITHDRAW_APPLICATION, {
      application_id,
    });
    const env = unwrapEnvelope<{ name: string; status: string }>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 3 - 3.5 Share Additional Documents on Application
export async function shareApplicationDocumentsApi(payload: {
  application_id: string;
  locker_document_ids?: string[];
  documents?: ApplyToJobPayload['documents'];
}): Promise<WorkerApplicationDetail> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.SHARE_APPLICATION_DOCUMENTS, payload);
    const env = unwrapEnvelope<WorkerApplicationDetail>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 3 - 6.1 Get Incoming Direct Requests (Worker)
export async function getDirectRequestsApi(params?: {
  status?: DirectRequestStatus;
  limit?: number;
  offset?: number;
}): Promise<DirectRequestItem[]> {
  try {
    const query: Record<string, string | number> = {};
    if (params?.status) query.status = params.status;
    query.limit = params?.limit ?? 50;
    query.offset = params?.offset ?? 0;
    const res = await api.get(BLUE_ENDPOINTS.GET_DIRECT_REQUESTS, {
      params: query,
    });
    const env = unwrapEnvelope<DirectRequestItem[]>(res.data);
    return Array.isArray(env.data) ? env.data : [];
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 3 - 6.2 Respond to Direct Request (Worker)
export async function respondToDirectRequestApi(
  request_id: string,
  action: 'Accepted' | 'Declined',
): Promise<{ name: string; status: string; responded_on: string }> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.RESPOND_TO_REQUEST, {
      request_id,
      action,
    });
    const env = unwrapEnvelope<{
      name: string;
      status: string;
      responded_on: string;
    }>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 3 - 6.3 Send Message (Worker or Industry)
export async function sendRequestMessageApi(payload: {
  reference_doctype?: MessageReferenceDoctype;
  reference_name: string;
  message_text: string;
}): Promise<RequestMessageItem> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.SEND_REQUEST_MESSAGE, {
      reference_doctype:
        payload.reference_doctype || 'Industry Direct Request',
      reference_name: payload.reference_name,
      message_text: payload.message_text,
    });
    const env = unwrapEnvelope<RequestMessageItem>(res.data);
    return env.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 3 - 6.4 Get Message Thread (Worker or Industry)
export async function getRequestMessagesApi(params: {
  reference_doctype?: MessageReferenceDoctype;
  reference_name: string;
  limit?: number;
  offset?: number;
}): Promise<RequestMessageItem[]> {
  try {
    const query: Record<string, string | number> = {
      reference_doctype: params.reference_doctype || 'Industry Direct Request',
      reference_name: params.reference_name,
      limit: params.limit ?? 50,
      offset: params.offset ?? 0,
    };
    const res = await api.get(BLUE_ENDPOINTS.GET_REQUEST_MESSAGES, {
      params: query,
    });
    const env = unwrapEnvelope<RequestMessageItem[]>(res.data);
    return Array.isArray(env.data) ? env.data : [];
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 3b - My Work (Job Offers + Selected / Active Work)
export async function getMyWorkApi(): Promise<MyWorkResponse> {
  try {
    const res = await api.get(BLUE_ENDPOINTS.GET_MY_WORK);
    const env = unwrapEnvelope<MyWorkResponse>(res.data);
    return {
      job_offers: Array.isArray(env.data?.job_offers) ? env.data.job_offers : [],
      active_work: Array.isArray(env.data?.active_work)
        ? env.data.active_work
        : [],
    };
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

export async function respondToOfferApi(
  application_id: string,
  action: 'Accept' | 'Decline',
): Promise<{
  application_id?: string;
  status?: string;
  message?: string;
}> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.RESPOND_TO_OFFER, {
      application_id,
      action,
    });
    const env = unwrapEnvelope<{
      application_id?: string;
      status?: string;
      message?: string;
    }>(res.data);
    return env.data || {};
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// ---------------------------------------------------------------------------
// Phase 4: Password Management, Helpdesk Tickets & Account Email
// ---------------------------------------------------------------------------

function unwrapTicketResponse<T>(raw: unknown): {
  status: number;
  message: string;
  data: T;
} {
  const root = raw as {
    status?: number | string;
    http_status_code?: number;
    message?: string | { status?: number | string; message?: string; data?: T };
    data?: T;
  };
  if (root && typeof root.status === 'number') {
    if (root.status >= 400) {
      const msg =
        typeof root.message === 'string'
          ? root.message
          : 'Support ticket request failed';
      throw new Error(msg);
    }
    return {
      status: root.status,
      message: typeof root.message === 'string' ? root.message : 'Success',
      data: (root.data as T) ?? ({} as T),
    };
  }
  if (root?.http_status_code && root.http_status_code >= 400) {
    const msg =
      typeof root.message === 'string'
        ? root.message
        : 'Support ticket request failed';
    throw new Error(msg);
  }
  if (root?.message && typeof root.message === 'object') {
    const nested = root.message;
    if (
      nested.status === 'error' ||
      (typeof nested.status === 'number' && nested.status >= 400)
    ) {
      throw new Error(nested.message || 'Support ticket request failed');
    }
    return {
      status: typeof nested.status === 'number' ? nested.status : 200,
      message: nested.message || 'Success',
      data: (nested.data as T) ?? (root.data as T) ?? ({} as T),
    };
  }
  return {
    status: 200,
    message: typeof root?.message === 'string' ? root.message : 'Success',
    data: (root?.data as T) ?? ({} as T),
  };
}

// Phase 4 - 3.1 Forgot Password — Send Mobile OTP (Guest)
export async function forgotPasswordSendOtpApi(mobile_no: string): Promise<{
  mobile_no: string;
  expires_in_sec: number;
  message: string;
}> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.FORGOT_PASSWORD_SEND_OTP, {
      mobile_no: mobile_no.trim(),
    });
    const env = unwrapEnvelope<{ mobile_no: string; expires_in_sec: number }>(
      res.data,
    );
    return { ...env.data, message: env.message };
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 4 - 3.2 Forgot Password — Verify OTP (Guest)
export async function forgotPasswordVerifyOtpApi(
  mobile_no: string,
  otp: string,
): Promise<{
  mobile_no: string;
  verified: boolean;
  verified_token: string;
  expires_in_sec: number;
  message: string;
}> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.FORGOT_PASSWORD_VERIFY_OTP, {
      mobile_no: mobile_no.trim(),
      otp: otp.trim(),
    });
    const env = unwrapEnvelope<{
      mobile_no: string;
      verified: boolean;
      verified_token: string;
      expires_in_sec: number;
    }>(res.data);
    return { ...env.data, message: env.message };
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 4 - 3.3 Reset Password (Guest)
export async function resetPasswordApi(payload: {
  mobile_no: string;
  reset_token: string;
  new_password: string;
  confirm_password: string;
}): Promise<string> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.RESET_PASSWORD, {
      mobile_no: payload.mobile_no.trim(),
      reset_token: payload.reset_token.trim(),
      new_password: payload.new_password,
      confirm_password: payload.confirm_password,
    });
    const env = unwrapEnvelope<Record<string, unknown>>(res.data);
    return (
      env.message ||
      'Password reset successfully. You can now log in with your new password.'
    );
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 4 - 3.4 Change Password (Authenticated)
export async function changePasswordApi(payload: {
  current_password: string;
  new_password: string;
  confirm_password: string;
}): Promise<string> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.CHANGE_PASSWORD, {
      current_password: payload.current_password,
      new_password: payload.new_password,
      confirm_password: payload.confirm_password,
    });
    const env = unwrapEnvelope<Record<string, unknown>>(res.data);
    return env.message || 'Password changed successfully.';
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 4 - 4.1 Create Support Ticket (Authenticated)
export async function createTicketApi(payload: {
  subject: string;
  description: string;
  priority?: TicketPriority;
  attachments?: FileUploadAsset[];
}): Promise<{
  ticket_id?: string;
  message: string;
  data: Record<string, unknown>;
}> {
  try {
    const hasFiles = Boolean(
      payload.attachments && payload.attachments.length > 0,
    );
    let raw: unknown;
    if (hasFiles && payload.attachments) {
      const formData = new FormData();
      formData.append('subject', payload.subject.trim());
      formData.append('description', payload.description.trim());
      formData.append('priority', payload.priority || 'Low');
      payload.attachments.forEach((att, index) => {
        const fileObj = {
          uri: att.uri,
          name: att.name || `attachment_${index + 1}`,
          type: att.type || 'application/octet-stream',
        } as unknown as Blob;
        if (index === 0) {
          formData.append('file', fileObj);
        }
        formData.append('attachments', fileObj);
      });
      raw = await postMultipart<unknown>(BLUE_ENDPOINTS.CREATE_TICKET, formData);
    } else {
      const res = await api.post(BLUE_ENDPOINTS.CREATE_TICKET, {
        subject: payload.subject.trim(),
        description: payload.description.trim(),
        priority: payload.priority || 'Low',
      });
      raw = res.data;
    }

    const parsed = unwrapTicketResponse<
      { ticket_id?: string; name?: string } & Record<string, unknown>
    >(raw);
    return {
      ticket_id: parsed.data?.ticket_id || parsed.data?.name,
      message: parsed.message,
      data: parsed.data || {},
    };
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 4 - 4.2 Get My Tickets (Authenticated)
export async function getMyTicketsApi(): Promise<TicketSummary[]> {
  try {
    const res = await api.get(BLUE_ENDPOINTS.GET_MY_TICKETS);
    const parsed = unwrapTicketResponse<
      { tickets?: TicketSummary[] } | TicketSummary[]
    >(res.data);
    if (Array.isArray(parsed.data)) {
      return parsed.data;
    }
    return Array.isArray(parsed.data?.tickets) ? parsed.data.tickets : [];
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 4 - 4.3 Get Ticket Details (Authenticated)
export async function getTicketDetailsApi(
  ticketId: string | number,
): Promise<TicketDetail> {
  try {
    const res = await api.get(BLUE_ENDPOINTS.GET_TICKET_DETAILS, {
      params: { ticket_id: String(ticketId) },
    });
    const parsed = unwrapTicketResponse<TicketDetail>(res.data);
    return parsed.data;
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 4 - 4.4 Add Ticket Comment / Reply (Authenticated)
export async function addTicketCommentApi(payload: {
  ticket_id: string | number;
  message: string;
  attachments?: FileUploadAsset[];
}): Promise<{ message: string; data: Record<string, unknown> }> {
  try {
    const hasFiles = Boolean(
      payload.attachments && payload.attachments.length > 0,
    );
    let raw: unknown;
    if (hasFiles && payload.attachments) {
      const formData = new FormData();
      formData.append('ticket_id', String(payload.ticket_id));
      formData.append('message', payload.message.trim());
      payload.attachments.forEach((att, index) => {
        const fileObj = {
          uri: att.uri,
          name: att.name || `reply_${index + 1}`,
          type: att.type || 'application/octet-stream',
        } as unknown as Blob;
        if (index === 0) {
          formData.append('file', fileObj);
        }
        formData.append('attachments', fileObj);
      });
      raw = await postMultipart<unknown>(
        BLUE_ENDPOINTS.ADD_TICKET_COMMENT,
        formData,
      );
    } else {
      const res = await api.post(BLUE_ENDPOINTS.ADD_TICKET_COMMENT, {
        ticket_id: payload.ticket_id,
        message: payload.message.trim(),
      });
      raw = res.data;
    }

    const parsed = unwrapTicketResponse<Record<string, unknown>>(raw);
    return {
      message: parsed.message,
      data: parsed.data || {},
    };
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Phase 4 - 5.1 Update / Link Worker Email (Authenticated)
export async function updateWorkerEmailApi(
  email: string,
): Promise<UpdateWorkerEmailData> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.UPDATE_EMAIL, {
      email: email.trim(),
    });
    const env = unwrapEnvelope<{ user: string; worker_id: string }>(res.data);
    return {
      ...env.data,
      message: env.message || 'Email updated successfully',
    };
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

function unwrapAccountDeletionPayload<T = Record<string, unknown>>(
  raw: unknown,
): T {
  const root = raw as Record<string, unknown> | null | undefined;
  const level1 =
    root && root.message !== undefined && typeof root.message === 'object'
      ? (root.message as Record<string, unknown>)
      : (root as Record<string, unknown> | undefined);

  if (level1 && level1.status === 'error') {
    throw new Error(
      typeof level1.message === 'string' && level1.message.trim()
        ? level1.message
        : 'Account deletion request failed.',
    );
  }

  if (
    level1 &&
    typeof level1 === 'object' &&
    level1.data &&
    typeof level1.data === 'object' &&
    !Array.isArray(level1.data)
  ) {
    const inner = level1.data as Record<string, unknown>;
    return {
      ...inner,
      status: level1.status,
      message:
        typeof level1.message === 'string'
          ? level1.message
          : (inner.message as string | undefined),
    } as T;
  }

  return (level1 ?? {}) as T;
}

// Account Deletion - In-App Preview (Authenticated)
export async function getAccountDeletionPreview(): Promise<AccountDeletionPreview> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.GET_ACCOUNT_DELETION_PREVIEW, {});
    return unwrapAccountDeletionPayload<AccountDeletionPreview>(res.data);
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Account Deletion - Step 1: Request OTP (Guest / Mobile or Email)
export async function requestWebDeletionOtp(
  payload: RequestWebDeletionOtpPayload,
): Promise<RequestWebDeletionOtpResponse> {
  try {
    const body: RequestWebDeletionOtpPayload = {};
    if (payload.mobile_no?.trim()) {
      body.mobile_no = payload.mobile_no.trim();
    }
    if (payload.email?.trim()) {
      body.email = payload.email.trim().toLowerCase();
    }
    const res = await api.post(BLUE_ENDPOINTS.REQUEST_WEB_DELETION_OTP, body);
    return unwrapAccountDeletionPayload<RequestWebDeletionOtpResponse>(res.data);
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Account Deletion - Step 2: Verify OTP & Get Preview (Guest / Mobile or Email)
export async function verifyWebDeletionOtp(
  payload: VerifyWebDeletionOtpPayload,
): Promise<VerifyWebDeletionOtpResponse> {
  try {
    const body: VerifyWebDeletionOtpPayload = {
      otp: payload.otp.trim(),
    };
    if (payload.mobile_no?.trim()) {
      body.mobile_no = payload.mobile_no.trim();
    }
    if (payload.email?.trim()) {
      body.email = payload.email.trim().toLowerCase();
    }
    const res = await api.post(BLUE_ENDPOINTS.VERIFY_WEB_DELETION_OTP, body);
    return unwrapAccountDeletionPayload<VerifyWebDeletionOtpResponse>(res.data);
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}

// Account Deletion - Confirm Deletion (In-App & Guest)
export async function confirmAccountDeletion(
  payload: ConfirmAccountDeletionPayload,
): Promise<ConfirmAccountDeletionResponse> {
  try {
    const res = await api.post(BLUE_ENDPOINTS.CONFIRM_ACCOUNT_DELETION, payload);
    return unwrapAccountDeletionPayload<ConfirmAccountDeletionResponse>(res.data);
  } catch (err) {
    throw new Error(extractApiError(err));
  }
}
