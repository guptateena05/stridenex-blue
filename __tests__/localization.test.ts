import AsyncStorage from '@react-native-async-storage/async-storage';
import { I18nManager } from 'react-native';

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
    clear: jest.fn(async () => {
      Object.keys(store).forEach(k => delete store[k]);
    }),
  };
});

import {
  i18n,
  LANGUAGE_SELECTED_KEY,
  LANGUAGE_STORAGE_KEY,
  NAMESPACES,
  SUPPORTED_LANGUAGES,
  changeAppLanguage,
  ensureLanguageResourcesLoaded,
  getActiveLanguage,
  getLanguageOption,
  initI18n,
  isActiveLanguageRTL,
  isRtlLanguage,
  markLanguageSelected,
  normalizeLanguage,
  translateCategory,
  translateShift,
  translateStatus,
} from '../src/localization';
import {
  BLUE_ENDPOINTS,
  blueApiClient,
  listJobs,
  updateWorkerLanguage,
} from '../src/api/blueApi';

describe('StrideNex Blue Multilingual Localization System', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  test('configures all 22 scheduled Indian languages plus English (23 total)', () => {
    expect(SUPPORTED_LANGUAGES).toHaveLength(23);
    const expectedCodes = [
      'en',
      'hi',
      'bn',
      'mr',
      'gu',
      'pa',
      'ta',
      'te',
      'kn',
      'ml',
      'or',
      'as',
      'ur',
      'sa',
      'ks',
      'kok',
      'mni',
      'ne',
      'sd',
      'brx',
      'doi',
      'mai',
      'sat',
    ];
    expect(SUPPORTED_LANGUAGES.map(l => l.code)).toEqual(expectedCodes);
    expect(NAMESPACES).toHaveLength(12);
    expect(normalizeLanguage('bho')).toBe('hi');
  });

  test('loads only English initially unless saved language differs, and switches cleanly to Marathi & Bengali without English/Hindi fallback', async () => {
    const initResult = await initI18n();
    expect(initResult.language).toBe('en');
    expect(getActiveLanguage()).toBe('en');
    expect(i18n.t('common:tabs.jobs')).toBe('Find Jobs');

    await changeAppLanguage('mr');
    expect(getActiveLanguage()).toBe('mr');
    expect(i18n.t('common:tabs.jobs')).not.toBe('Find Jobs');
    expect(i18n.t('common:tabs.jobs')).toBe('नोकऱ्या');
    expect(translateShift('Day Shift')).not.toBe('Day Shift');
    expect(translateStatus('Applied')).not.toBe('Applied');
    expect(translateCategory('electrician')).not.toBe('Electrician');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(LANGUAGE_STORAGE_KEY, 'mr');

    await changeAppLanguage('bn');
    expect(getActiveLanguage()).toBe('bn');
    expect(i18n.t('common:tabs.jobs')).not.toBe('Find Jobs');
    expect(i18n.t('common:tabs.jobs')).toBe('চাকরি খুঁজুন');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(LANGUAGE_STORAGE_KEY, 'bn');
  });

  test('loads every one of the 23 languages cleanly across all 12 namespaces', async () => {
    for (const lang of SUPPORTED_LANGUAGES) {
      ensureLanguageResourcesLoaded(lang.code);
      for (const ns of NAMESPACES) {
        expect(i18n.hasResourceBundle(lang.code, ns)).toBe(true);
      }
      const opt = getLanguageOption(lang.code);
      expect(opt.nativeLabel.length).toBeGreaterThan(0);
    }
  });

  test('detects RTL locales (ur, ks, sd) and updates I18nManager on switch', async () => {
    const forceSpy = jest.spyOn(I18nManager, 'forceRTL');
    expect(isRtlLanguage('ur')).toBe(true);
    expect(isRtlLanguage('ks')).toBe(true);
    expect(isRtlLanguage('sd')).toBe(true);
    expect(isRtlLanguage('mr')).toBe(false);

    await changeAppLanguage('ur');
    expect(isActiveLanguageRTL()).toBe(true);
    expect(forceSpy).toHaveBeenCalledWith(true);

    await changeAppLanguage('en');
    expect(isActiveLanguageRTL()).toBe(false);
    expect(forceSpy).toHaveBeenCalledWith(false);
  });

  test('markLanguageSelected persists first-launch selection flag', async () => {
    await markLanguageSelected();
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      LANGUAGE_SELECTED_KEY,
      'true',
    );
  });

  test('blueApi attaches active locale as ?language= query param and Accept-Language header', async () => {
    let capturedConfig: any = null;
    const prevAdapter = blueApiClient.defaults.adapter;
    blueApiClient.defaults.adapter = async config => {
      capturedConfig = config;
      return {
        data: {
          message: {
            status: 'success',
            message: 'ok',
            data: { items: [], total_count: 0 },
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    try {
      await changeAppLanguage('ta');
      await listJobs({ limit: 10, offset: 0 });
      expect(capturedConfig).not.toBeNull();
      expect(capturedConfig.params.language).toBe('ta');
      expect(capturedConfig.headers['Accept-Language']).toBe('ta');
    } finally {
      blueApiClient.defaults.adapter = prevAdapter;
    }
  });

  test('updateWorkerLanguage posts lowercase preferred_language to update_language endpoint', async () => {
    let capturedConfig: any = null;
    const prevAdapter = blueApiClient.defaults.adapter;
    blueApiClient.defaults.adapter = async config => {
      capturedConfig = config;
      return {
        data: {
          message: {
            status: 'success',
            message: 'Language updated',
            data: { preferred_language: 'mr' },
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    try {
      const result = await updateWorkerLanguage('MR' as any);
      expect(capturedConfig).not.toBeNull();
      expect(capturedConfig.method?.toLowerCase()).toBe('post');
      expect(capturedConfig.url).toBe(BLUE_ENDPOINTS.UPDATE_LANGUAGE);
      expect(JSON.parse(capturedConfig.data)).toEqual({
        preferred_language: 'mr',
      });
      expect(result.preferred_language).toBe('mr');
    } finally {
      blueApiClient.defaults.adapter = prevAdapter;
    }
  });
});
