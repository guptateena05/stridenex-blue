import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage', () => {
  const store: Record<string, string> = {};
  return {
    setItem: jest.fn(async (k: string, v: string) => {
      store[k] = v;
    }),
    getItem: jest.fn(async (k: string) => (k in store ? store[k] : null)),
    removeItem: jest.fn(async (k: string) => {
      delete store[k];
    }),
    multiRemove: jest.fn(async (keys: string[]) => {
      keys.forEach(k => delete store[k]);
    }),
    clear: jest.fn(async () => {
      Object.keys(store).forEach(k => delete store[k]);
    }),
  };
});

import {
  BLUE_ENDPOINTS,
  CREDENTIAL_KEYS,
  blueApiClient,
  confirmAccountDeletion,
  getAccountDeletionPreview,
  requestWebDeletionOtp,
  verifyWebDeletionOtp,
} from '../src/api/blueApi';

describe('StrideNex Blue Account Deletion APIs', () => {
  const prevAdapter = blueApiClient.defaults.adapter;

  beforeEach(async () => {
    await AsyncStorage.clear();
    await AsyncStorage.setItem(CREDENTIAL_KEYS.API_KEY, 'test_key');
    await AsyncStorage.setItem(CREDENTIAL_KEYS.API_SECRET, 'test_secret');
  });

  afterAll(() => {
    blueApiClient.defaults.adapter = prevAdapter;
  });

  test('getAccountDeletionPreview calls authenticated preview endpoint and unwraps preview payload', async () => {
    let capturedConfig: any = null;
    blueApiClient.defaults.adapter = async config => {
      capturedConfig = config;
      return {
        data: {
          status: 200,
          message: 'OK',
          data: {
            user: {
              email: 'worker@example.com',
              full_name: 'Ramesh Patil',
              user_types: ['Stridenex Blue Worker'],
            },
            can_delete: true,
            blockers: [],
            warnings: [],
            will_be_deleted: { worker_saved_jobs: 3 },
            will_be_retained: { worker_job_applications: 2 },
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    const preview = await getAccountDeletionPreview();
    expect(capturedConfig.url).toBe(BLUE_ENDPOINTS.GET_ACCOUNT_DELETION_PREVIEW);
    expect(capturedConfig.headers.Authorization).toBe(
      'token test_key:test_secret',
    );
    expect(preview.can_delete).toBe(true);
    expect(preview.user?.user_types).toEqual(['Stridenex Blue Worker']);
  });

  test('requestWebDeletionOtp & verifyWebDeletionOtp run as guest without Authorization header for mobile_no and email', async () => {
    const capturedCalls: any[] = [];
    blueApiClient.defaults.adapter = async config => {
      capturedCalls.push(config);
      if (config.url === BLUE_ENDPOINTS.REQUEST_WEB_DELETION_OTP) {
        return {
          data: {
            status: 200,
            message: 'Verification OTP sent',
            data: { success: true, expires_in_minutes: 10 },
          },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        };
      }
      return {
        data: {
          status: 200,
          message: 'OTP verified',
          data: {
            success: true,
            deletion_token: 'del-tok-123',
            expires_in_seconds: 900,
            mobile_no: '9876543210',
            preview: { can_delete: true },
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    const otpRes = await requestWebDeletionOtp({ mobile_no: '9876543210' });
    expect(otpRes.success).toBe(true);
    expect(capturedCalls[0].headers.Authorization).toBeUndefined();
    expect(JSON.parse(capturedCalls[0].data)).toEqual({
      mobile_no: '9876543210',
    });

    const verifyRes = await verifyWebDeletionOtp({
      email: 'Worker@Example.com',
      otp: '123456',
    });
    expect(verifyRes.deletion_token).toBe('del-tok-123');
    expect(capturedCalls[1].headers.Authorization).toBeUndefined();
    expect(JSON.parse(capturedCalls[1].data)).toEqual({
      email: 'worker@example.com',
      otp: '123456',
    });
  });

  test('confirmAccountDeletion attaches auth for in-app calls and omits auth when deletion_token is present', async () => {
    const capturedCalls: any[] = [];
    blueApiClient.defaults.adapter = async config => {
      capturedCalls.push(config);
      return {
        data: {
          status: 200,
          message: 'Account deleted successfully',
          data: {
            success: true,
            user_types: ['Stridenex Blue Worker'],
            deleted_at: '2026-12-31T16:00:00',
            deleted_summary: { worker_saved_jobs: 2 },
            retained_summary: { worker_job_applications: 1 },
            retention_policy_note: 'Anonymized records retained.',
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    const inAppRes = await confirmAccountDeletion({
      confirm_text: 'DELETE',
      reason: 'No longer using StrideNex Blue',
    });
    expect(inAppRes.success).toBe(true);
    expect(capturedCalls[0].headers.Authorization).toBe(
      'token test_key:test_secret',
    );
    expect(JSON.parse(capturedCalls[0].data)).toEqual({
      confirm_text: 'DELETE',
      reason: 'No longer using StrideNex Blue',
    });

    const guestRes = await confirmAccountDeletion({
      mobile_no: '9876543210',
      deletion_token: 'del-tok-123',
      confirm_text: 'DELETE',
    });
    expect(guestRes.success).toBe(true);
    expect(capturedCalls[1].headers.Authorization).toBeUndefined();
    expect(JSON.parse(capturedCalls[1].data)).toEqual({
      mobile_no: '9876543210',
      deletion_token: 'del-tok-123',
      confirm_text: 'DELETE',
    });
  });
});
