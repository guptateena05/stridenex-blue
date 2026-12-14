import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import {
  API_DOMAIN,
  API_METHOD_BASE,
  BLUE_ENDPOINTS,
  CREDENTIAL_KEYS,
  deleteWorkerDocument,
  getCities,
  getJobDetail,
  getNotifications,
  getRecommendedJobs,
  getTradeCategories,
  getWorkerDashboard,
  getWorkerProfile,
  isAllowedProfileFileExtension,
  listJobs,
  loginWorker,
  logoutWorker,
  mapBlueJobToListing,
  mapBlueNotification,
  markNotificationsRead,
  registerDeviceToken,
  registerWorker,
  resolveFrappeFileUrl,
  sendRegistrationOtp,
  toggleSaveJobApi,
  updateWorkerAvailability,
  updateWorkerLanguage,
  updateWorkerLocation,
  updateWorkerProfile,
  uploadFrappeFile,
  uploadWorkerDocument,
  verifyRegistrationOtp,
} from '@/api/blueApi';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  multiGet: jest.fn(),
  multiSet: jest.fn(),
  multiRemove: jest.fn(),
}));

jest.mock('axios', () => {
  const getMock = jest.fn();
  const postMock = jest.fn();
  let capturedInterceptor: ((cfg: any) => Promise<any>) | null = null;
  const instance = {
    get: getMock,
    post: postMock,
    interceptors: {
      request: {
        use: (fn: (cfg: any) => Promise<any>) => {
          capturedInterceptor = fn;
          return 0;
        },
      },
    },
  };
  return {
    __esModule: true,
    default: {
      create: jest.fn(() => instance),
      isAxiosError: jest.fn(() => false),
      __mockGet: getMock,
      __mockPost: postMock,
      __getInterceptor: () => capturedInterceptor,
    },
  };
});

const axiosMock = axios as unknown as {
  __mockGet: jest.Mock;
  __mockPost: jest.Mock;
  __getInterceptor: () => ((cfg: any) => Promise<any>) | null;
};
const mockGet = axiosMock.__mockGet;
const mockPost = axiosMock.__mockPost;

describe('Stridenex Blue API client (14 documented endpoints + upload_file)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (AsyncStorage.getItem as jest.Mock).mockImplementation((key: string) => {
      if (key === CREDENTIAL_KEYS.API_KEY) return Promise.resolve('key_123');
      if (key === CREDENTIAL_KEYS.API_SECRET) return Promise.resolve('sec_456');
      return Promise.resolve(null);
    });
  });

  it('defines all Stridenex Blue endpoints including upload_file and delete_document', () => {
    expect(API_METHOD_BASE).toBe('https://devstridenex.quantcloud.in/api/method/');
    expect(Object.keys(BLUE_ENDPOINTS)).toHaveLength(23);
    expect(BLUE_ENDPOINTS.GET_TRADE_CATEGORIES).toBe(
      'stridenex_app.stridenex_blue.doctype.trade_category.trade_category.get_trade_categories',
    );
    expect(BLUE_ENDPOINTS.GET_CITIES).toBe(
      'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.get_cities',
    );
    expect(BLUE_ENDPOINTS.SEND_OTP).toBe('stridenex_app.stridenex_blue.auth.send_otp');
    expect(BLUE_ENDPOINTS.VERIFY_OTP).toBe('stridenex_app.stridenex_blue.auth.verify_otp');
    expect(BLUE_ENDPOINTS.REGISTER).toBe('stridenex_app.stridenex_blue.auth.register');
    expect(BLUE_ENDPOINTS.LOGIN).toBe('stridenex_app.stridenex_blue.auth.login');
    expect(BLUE_ENDPOINTS.REGISTER_DEVICE_TOKEN).toBe(
      'stridenex_app.stridenex_blue.auth.register_device_token',
    );
    expect(BLUE_ENDPOINTS.LOGOUT).toBe('stridenex_app.stridenex_blue.auth.logout');
    expect(BLUE_ENDPOINTS.GET_PROFILE).toBe(
      'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.get_profile',
    );
    expect(BLUE_ENDPOINTS.UPDATE_PROFILE).toBe(
      'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.update_profile',
    );
    expect(BLUE_ENDPOINTS.UPDATE_AVAILABILITY).toBe(
      'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.update_availability',
    );
    expect(BLUE_ENDPOINTS.UPDATE_LANGUAGE).toBe(
      'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.update_language',
    );
    expect(BLUE_ENDPOINTS.UPDATE_LOCATION).toBe(
      'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.update_location',
    );
    expect(BLUE_ENDPOINTS.UPLOAD_DOCUMENT).toBe(
      'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.upload_document',
    );
    expect(BLUE_ENDPOINTS.DELETE_DOCUMENT).toBe(
      'stridenex_app.stridenex_blue.doctype.worker_profile.worker_profile.delete_document',
    );
    expect(BLUE_ENDPOINTS.UPLOAD_FILE).toBe('upload_file');
    expect(BLUE_ENDPOINTS.GET_NOTIFICATIONS).toBe(
      'stridenex_app.stridenex_blue.notifications.get_notifications',
    );
    expect(BLUE_ENDPOINTS.MARK_NOTIFICATIONS_READ).toBe(
      'stridenex_app.stridenex_blue.notifications.mark_as_read',
    );
    expect(BLUE_ENDPOINTS.LIST_JOBS).toBe(
      'stridenex_app.stridenex_blue.jobs.list_jobs',
    );
    expect(BLUE_ENDPOINTS.GET_RECOMMENDED_JOBS).toBe(
      'stridenex_app.stridenex_blue.jobs.get_recommended_jobs',
    );
    expect(BLUE_ENDPOINTS.GET_JOB_DETAIL).toBe(
      'stridenex_app.stridenex_blue.jobs.get_job_detail',
    );
    expect(BLUE_ENDPOINTS.TOGGLE_SAVE_JOB).toBe(
      'stridenex_app.stridenex_blue.doctype.worker_saved_job.worker_saved_job.toggle_save_job',
    );
    expect(BLUE_ENDPOINTS.GET_DASHBOARD).toBe(
      'stridenex_app.stridenex_blue.jobs.get_dashboard',
    );
  });

  it('adds Authorization header only on protected routes, not guest routes', async () => {
    const interceptor = axiosMock.__getInterceptor();
    expect(interceptor).toBeTruthy();

    const guestConfig = await interceptor!({
      url: BLUE_ENDPOINTS.LOGIN,
      headers: {},
    });
    expect(guestConfig.headers.Authorization).toBeUndefined();

    const authConfig = await interceptor!({
      url: BLUE_ENDPOINTS.GET_PROFILE,
      headers: {},
    });
    expect(authConfig.headers.Authorization).toBe('token key_123:sec_456');
  });

  it('3.1 & 3.2: fetches trade categories and searches cities', async () => {
    mockGet.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Trade categories fetched',
          data: [{ name: 'Machining / CNC', trade_name: 'Machining / CNC', trade_code: 'CNC' }],
        },
      },
    });
    const trades = await getTradeCategories(true);
    expect(mockGet).toHaveBeenCalledWith(BLUE_ENDPOINTS.GET_TRADE_CATEGORIES);
    expect(trades).toHaveLength(1);

    mockGet.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Cities fetched',
          data: [{ name: 'Pune' }],
        },
      },
    });
    const cities = await getCities('Pune', 20);
    expect(mockGet).toHaveBeenCalledWith(BLUE_ENDPOINTS.GET_CITIES, {
      params: { search: 'Pune', limit: 20 },
    });
    expect(cities).toEqual([{ name: 'Pune' }]);
  });

  it('4.1 - 4.6: handles OTP, registration, login, FCM token, and logout', async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'OTP sent successfully',
          data: { mobile_no: '9876543210', expires_in_sec: 600 },
        },
      },
    });
    const otpRes = await sendRegistrationOtp('9876543210');
    expect(mockPost).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.SEND_OTP, {
      mobile_no: '9876543210',
    });
    expect(otpRes.expires_in_sec).toBe(600);

    mockPost.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Mobile number verified successfully',
          data: {
            mobile_no: '9876543210',
            verified: true,
            verified_token: 'tok-32',
            expires_in_sec: 600,
          },
        },
      },
    });
    const verifyRes = await verifyRegistrationOtp('9876543210', '123456');
    expect(mockPost).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.VERIFY_OTP, {
      mobile_no: '9876543210',
      otp: '123456',
    });
    expect(verifyRes.verified_token).toBe('tok-32');

    const authSession = {
      user: 'rajesh@example.com',
      worker_id: 'WP-000001',
      full_name: 'Rajesh Sharma',
      preferred_language: 'en',
      api_key: 'k1',
      api_secret: 's1',
    };

    mockPost.mockResolvedValueOnce({
      data: { message: { status: 'success', message: 'ok', data: authSession } },
    });
    const regRes = await registerWorker({
      first_name: 'Rajesh',
      mobile_no: '9876543210',
      verified_token: 'tok-32',
      password: 'Password@123',
      confirm_password: 'Password@123',
      primary_trade: 'Machining / CNC',
    });
    expect(mockPost).toHaveBeenLastCalledWith(
      BLUE_ENDPOINTS.REGISTER,
      expect.objectContaining({
        first_name: 'Rajesh',
        verified_token: 'tok-32',
      }),
    );
    expect(regRes.worker_id).toBe('WP-000001');

    mockPost.mockResolvedValueOnce({
      data: { message: { status: 'success', message: 'ok', data: authSession } },
    });
    const loginRes = await loginWorker('9876543210', 'Password@123');
    expect(mockPost).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.LOGIN, {
      usr: '9876543210',
      password: 'Password@123',
    });
    expect(loginRes.api_key).toBe('k1');

    mockPost.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Device token registered',
          data: { name: 'dev-1', platform: 'android' },
        },
      },
    });
    const devRes = await registerDeviceToken({
      fcm_token: 'fcm-xyz',
      platform: 'android',
      device_id: 'd1',
      device_info: 'Android 15',
    });
    expect(mockPost).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.REGISTER_DEVICE_TOKEN, {
      fcm_token: 'fcm-xyz',
      platform: 'android',
      device_id: 'd1',
      device_info: 'Android 15',
    });
    expect(devRes.platform).toBe('android');

    mockPost.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Logged out successfully',
          data: { revoked: false },
        },
      },
    });
    const logoutRes = await logoutWorker({ fcm_token: 'fcm-xyz', revoke_token: false });
    expect(mockPost).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.LOGOUT, {
      fcm_token: 'fcm-xyz',
      revoke_token: false,
    });
    expect(logoutRes.revoked).toBe(false);
  });

  it('5.1 - 5.6: handles profile, availability, language, location, and uploads', async () => {
    const profileStub = { name: 'WP-000001', full_name: 'Rajesh Sharma' };

    mockGet.mockResolvedValueOnce({
      data: { message: { status: 'success', message: 'Profile fetched', data: profileStub } },
    });
    const profile = await getWorkerProfile();
    expect(mockGet).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.GET_PROFILE);
    expect(profile.name).toBe('WP-000001');

    mockPost.mockResolvedValueOnce({
      data: { message: { status: 'success', message: 'Updated', data: profileStub } },
    });
    await updateWorkerProfile({ headline: 'Senior CNC Operator', max_travel_km: 25 });
    expect(mockPost).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.UPDATE_PROFILE, {
      headline: 'Senior CNC Operator',
      max_travel_km: 25,
    });

    mockPost.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Availability updated',
          data: { availability_status: 'Busy / On Assignment' },
        },
      },
    });
    const avail = await updateWorkerAvailability('Busy / On Assignment');
    expect(avail.availability_status).toBe('Busy / On Assignment');

    mockPost.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Language updated',
          data: { preferred_language: 'mr' },
        },
      },
    });
    const lang = await updateWorkerLanguage('mr');
    expect(lang.preferred_language).toBe('mr');

    mockPost.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Location updated',
          data: {
            location_mode: 'Manual City',
            city: 'Pune',
            district: null,
            state: null,
            area_locality: 'Chakan MIDC',
            latitude: null,
            longitude: null,
            max_travel_km: 25,
          },
        },
      },
    });
    const loc = await updateWorkerLocation({
      location_mode: 'Manual City',
      city: 'Pune',
      area_locality: 'Chakan MIDC',
      max_travel_km: 25,
    });
    expect(loc.city).toBe('Pune');

    // Multipart upload tests via fetch
    const originalFetch = globalThis.fetch;
    const mockFetch = jest.fn();
    (globalThis as unknown as { fetch: typeof fetch }).fetch = mockFetch as unknown as typeof fetch;

    mockFetch.mockResolvedValueOnce({
      ok: true,
      text: async () => JSON.stringify({ message: { file_url: '/private/files/resume.pdf' } }),
    });
    const fileUrl = await uploadFrappeFile({
      uri: 'file:///tmp/resume.pdf',
      name: 'resume.pdf',
      type: 'application/pdf',
    });
    expect(fileUrl).toBe('/private/files/resume.pdf');
    expect(mockFetch).toHaveBeenLastCalledWith(
      `${API_METHOD_BASE}${BLUE_ENDPOINTS.UPLOAD_FILE}`,
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'token key_123:sec_456',
        }),
      }),
    );

    mockFetch.mockResolvedValueOnce({
      ok: true,
      text: async () =>
        JSON.stringify({
          message: {
            status: 'success',
            message: 'Document uploaded to locker',
            data: [
              {
                name: 'doc-1',
                document_type: 'ITI Certificate',
                document_file: '/private/files/iti.pdf',
              },
            ],
          },
        }),
    });
    const docs = await uploadWorkerDocument({
      document_type: 'ITI Certificate',
      masked_number: 'ITI-1234',
      file: {
        uri: 'file:///tmp/iti.pdf',
        name: 'iti.pdf',
        type: 'application/pdf',
      },
    });
    expect(docs).toHaveLength(1);
    expect(mockFetch).toHaveBeenLastCalledWith(
      `${API_METHOD_BASE}${BLUE_ENDPOINTS.UPLOAD_DOCUMENT}`,
      expect.objectContaining({ method: 'POST' }),
    );

    (globalThis as unknown as { fetch: typeof fetch }).fetch = originalFetch;

    expect(isAllowedProfileFileExtension('/private/files/doc.pdf')).toBe(true);
    expect(isAllowedProfileFileExtension('/private/files/bad.exe')).toBe(false);
  });

  it('Phase 2 (3.1, 3.2, 5.1-5.5): fetches notifications, marks read, lists/filters jobs, recommends, details, toggles save, and fetches dashboard', async () => {
    mockGet.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Notifications fetched',
          data: {
            unread_count: 1,
            items: [
              {
                name: 'notif-1',
                title: 'New Job: CNC Milling Operator',
                body: 'Apex Precision is hiring in Pune',
                document_type: 'Industry Job Profile',
                document_name: 'CNC Milling Operator-Apex Precision',
                type: 'Alert',
                read: 0,
                creation: '2026-12-11 12:15:00',
              },
            ],
          },
        },
      },
    });
    const notifs = await getNotifications({ limit: 20, offset: 0, unread_only: 0 });
    expect(mockGet).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.GET_NOTIFICATIONS, {
      params: { limit: 20, offset: 0, unread_only: 0 },
    });
    expect(notifs.unread_count).toBe(1);
    const mappedNotif = mapBlueNotification(notifs.items[0]);
    expect(mappedNotif.documentName).toBe('CNC Milling Operator-Apex Precision');

    mockPost.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Notifications marked as read',
          data: { unread_count: 0 },
        },
      },
    });
    const readRes = await markNotificationsRead({ mark_all: true });
    expect(mockPost).toHaveBeenLastCalledWith(
      BLUE_ENDPOINTS.MARK_NOTIFICATIONS_READ,
      { mark_all: true },
    );
    expect(readRes.unread_count).toBe(0);

    const sampleJob = {
      name: 'CNC Milling Operator-Apex Precision',
      job_title: 'CNC Milling Operator',
      company_name: 'Apex Precision',
      trade_category: 'Machining / CNC',
      work_type: 'Contract',
      shift_type: 'Day Shift',
      salary_from: 28000,
      salary_to: 34000,
      pay_unit: 'Per Month',
      openings: 3,
      site_city: 'Pune',
      location: 'Chakan MIDC, Pune',
      distance_km: 8.5,
      is_saved: false,
      is_applied: false,
    };

    mockGet.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Jobs fetched',
          data: { total: 1, items: [sampleJob] },
        },
      },
    });
    const listed = await listJobs({ city: 'Pune', trade: 'Machining / CNC', limit: 20, offset: 0 });
    expect(mockGet).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.LIST_JOBS, {
      params: { city: 'Pune', trade: 'Machining / CNC', limit: 20, offset: 0 },
    });
    expect(listed.total).toBe(1);

    mockGet.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Recommended jobs fetched',
          data: [sampleJob],
        },
      },
    });
    const recs = await getRecommendedJobs(10);
    expect(mockGet).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.GET_RECOMMENDED_JOBS, {
      params: { limit: 10 },
    });
    expect(recs).toHaveLength(1);

    mockGet.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Job detail fetched',
          data: {
            ...sampleJob,
            job_description: 'Operate 3-axis and 4-axis VMCs',
            safety_requirements: 'Safety shoes mandatory',
            contact_person: 'HR Manager',
            contact_phone: '9876543210',
          },
        },
      },
    });
    const detail = await getJobDetail('CNC Milling Operator-Apex Precision');
    expect(mockGet).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.GET_JOB_DETAIL, {
      params: { job_profile: 'CNC Milling Operator-Apex Precision' },
    });
    const mappedJob = mapBlueJobToListing(detail);
    expect(mappedJob.contactPhone).toBe('9876543210');

    mockPost.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Job saved',
          data: { job_profile: 'CNC Milling Operator-Apex Precision', is_saved: true },
        },
      },
    });
    const saveRes = await toggleSaveJobApi('CNC Milling Operator-Apex Precision');
    expect(mockPost).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.TOGGLE_SAVE_JOB, {
      job_profile: 'CNC Milling Operator-Apex Precision',
    });
    expect(saveRes.is_saved).toBe(true);

    mockGet.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Dashboard fetched',
          data: {
            worker: {
              name: 'WP-000001',
              full_name: 'Rajesh Sharma',
              primary_trade: 'Machining / CNC',
              years_of_experience: 7,
              availability_status: 'Available for Work',
              preferred_language: 'en',
              location_mode: 'Manual City',
              city: 'Pune',
            },
            kpis: {
              pending_offers: 0,
              active_applications: 0,
              matching_jobs: 1,
              unread_notifications: 1,
            },
            pending_requests: [],
            recommended_jobs: [sampleJob],
          },
        },
      },
    });
    const dash = await getWorkerDashboard();
    expect(mockGet).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.GET_DASHBOARD);
    expect(dash.kpis.matching_jobs).toBe(1);
    expect(dash.recommended_jobs).toHaveLength(1);
  });

  it('supports deleting/replacing locker documents, clearing profile files with null, and resolving Frappe file URLs', async () => {
    mockPost.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Document removed from locker',
          data: [],
        },
      },
    });
    const remaining = await deleteWorkerDocument('doc-1');
    expect(mockPost).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.DELETE_DOCUMENT, {
      document_id: 'doc-1',
    });
    expect(remaining).toEqual([]);

    mockPost.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Document replaced in locker',
          data: [
            {
              name: 'doc-1',
              document_type: 'ID Proof',
              masked_number: 'XXXX-9999',
              document_file: '/private/files/id_v2.pdf',
            },
          ],
        },
      },
    });
    const replaced = await uploadWorkerDocument({
      document_id: 'doc-1',
      document_type: 'ID Proof',
      masked_number: 'XXXX-9999',
      document_file: '/private/files/id_v2.pdf',
    });
    expect(mockPost).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.UPLOAD_DOCUMENT, {
      document_id: 'doc-1',
      document_type: 'ID Proof',
      masked_number: 'XXXX-9999',
      document_file: '/private/files/id_v2.pdf',
    });
    expect(replaced).toHaveLength(1);
    expect(replaced[0].name).toBe('doc-1');

    mockPost.mockResolvedValueOnce({
      data: {
        message: {
          status: 'success',
          message: 'Profile updated',
          data: {
            name: 'WP-000001',
            full_name: 'Rajesh Sharma',
            profile_photo: '',
            resume: '',
          },
        },
      },
    });
    await updateWorkerProfile({
      profile_photo: null,
      resume: null,
    });
    expect(mockPost).toHaveBeenLastCalledWith(BLUE_ENDPOINTS.UPDATE_PROFILE, {
      profile_photo: null,
      resume: null,
    });

    expect(resolveFrappeFileUrl('/private/files/photo.jpg')).toBe(
      `${API_METHOD_BASE}download_file?file_url=${encodeURIComponent('/private/files/photo.jpg')}`,
    );
    expect(resolveFrappeFileUrl('/private/files/my photo.jpg')).toBe(
      `${API_METHOD_BASE}download_file?file_url=${encodeURIComponent('/private/files/my photo.jpg')}`,
    );
    expect(resolveFrappeFileUrl('https://devstridenex.quantcloud.in/private/files/a.png')).toBe(
      `${API_METHOD_BASE}download_file?file_url=${encodeURIComponent('/private/files/a.png')}`,
    );
    expect(resolveFrappeFileUrl('/files/public.jpg')).toBe(
      `${API_DOMAIN}/files/public.jpg`,
    );
    expect(resolveFrappeFileUrl('https://cdn.example.com/p.jpg')).toBe(
      'https://cdn.example.com/p.jpg',
    );
    expect(resolveFrappeFileUrl('')).toBe('');
  });
});
