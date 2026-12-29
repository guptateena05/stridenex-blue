import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager } from 'react-native';
import { Language } from '@/types';
import {
  DEFAULT_LANGUAGE,
  isRtlLanguage,
  LocalizationNamespace,
  NAMESPACES,
  normalizeLanguage,
} from './languageConfig';

export const LANGUAGE_STORAGE_KEY = '@stridenex_blue_language';
export const LANGUAGE_SELECTED_KEY = '@stridenex_blue_lang_selected';

type NamespaceBundle = Record<LocalizationNamespace, Record<string, unknown>>;

let activeLanguage: Language = DEFAULT_LANGUAGE;
let initPromise: Promise<{ language: Language; hasSelectedLanguage: boolean }> | null =
  null;
const languageListeners = new Set<(lang: Language) => void>();

/**
 * Loads ONLY the requested language's 12 modular JSON namespace files on demand,
 * avoiding upfront parsing/loading of all 23 languages at application startup.
 */
function loadLanguageBundle(lang: Language): NamespaceBundle {
  switch (lang) {
    case 'hi':
      return {
        common: require('./locales/hi/common.json'),
        auth: require('./locales/hi/auth.json'),
        onboarding: require('./locales/hi/onboarding.json'),
        home: require('./locales/hi/home.json'),
        jobs: require('./locales/hi/jobs.json'),
        applications: require('./locales/hi/applications.json'),
        work: require('./locales/hi/work.json'),
        profile: require('./locales/hi/profile.json'),
        notifications: require('./locales/hi/notifications.json'),
        help: require('./locales/hi/help.json'),
        settings: require('./locales/hi/settings.json'),
        labels: require('./locales/hi/labels.json'),
      };
    case 'bn':
      return {
        common: require('./locales/bn/common.json'),
        auth: require('./locales/bn/auth.json'),
        onboarding: require('./locales/bn/onboarding.json'),
        home: require('./locales/bn/home.json'),
        jobs: require('./locales/bn/jobs.json'),
        applications: require('./locales/bn/applications.json'),
        work: require('./locales/bn/work.json'),
        profile: require('./locales/bn/profile.json'),
        notifications: require('./locales/bn/notifications.json'),
        help: require('./locales/bn/help.json'),
        settings: require('./locales/bn/settings.json'),
        labels: require('./locales/bn/labels.json'),
      };
    case 'mr':
      return {
        common: require('./locales/mr/common.json'),
        auth: require('./locales/mr/auth.json'),
        onboarding: require('./locales/mr/onboarding.json'),
        home: require('./locales/mr/home.json'),
        jobs: require('./locales/mr/jobs.json'),
        applications: require('./locales/mr/applications.json'),
        work: require('./locales/mr/work.json'),
        profile: require('./locales/mr/profile.json'),
        notifications: require('./locales/mr/notifications.json'),
        help: require('./locales/mr/help.json'),
        settings: require('./locales/mr/settings.json'),
        labels: require('./locales/mr/labels.json'),
      };
    case 'gu':
      return {
        common: require('./locales/gu/common.json'),
        auth: require('./locales/gu/auth.json'),
        onboarding: require('./locales/gu/onboarding.json'),
        home: require('./locales/gu/home.json'),
        jobs: require('./locales/gu/jobs.json'),
        applications: require('./locales/gu/applications.json'),
        work: require('./locales/gu/work.json'),
        profile: require('./locales/gu/profile.json'),
        notifications: require('./locales/gu/notifications.json'),
        help: require('./locales/gu/help.json'),
        settings: require('./locales/gu/settings.json'),
        labels: require('./locales/gu/labels.json'),
      };
    case 'pa':
      return {
        common: require('./locales/pa/common.json'),
        auth: require('./locales/pa/auth.json'),
        onboarding: require('./locales/pa/onboarding.json'),
        home: require('./locales/pa/home.json'),
        jobs: require('./locales/pa/jobs.json'),
        applications: require('./locales/pa/applications.json'),
        work: require('./locales/pa/work.json'),
        profile: require('./locales/pa/profile.json'),
        notifications: require('./locales/pa/notifications.json'),
        help: require('./locales/pa/help.json'),
        settings: require('./locales/pa/settings.json'),
        labels: require('./locales/pa/labels.json'),
      };
    case 'ta':
      return {
        common: require('./locales/ta/common.json'),
        auth: require('./locales/ta/auth.json'),
        onboarding: require('./locales/ta/onboarding.json'),
        home: require('./locales/ta/home.json'),
        jobs: require('./locales/ta/jobs.json'),
        applications: require('./locales/ta/applications.json'),
        work: require('./locales/ta/work.json'),
        profile: require('./locales/ta/profile.json'),
        notifications: require('./locales/ta/notifications.json'),
        help: require('./locales/ta/help.json'),
        settings: require('./locales/ta/settings.json'),
        labels: require('./locales/ta/labels.json'),
      };
    case 'te':
      return {
        common: require('./locales/te/common.json'),
        auth: require('./locales/te/auth.json'),
        onboarding: require('./locales/te/onboarding.json'),
        home: require('./locales/te/home.json'),
        jobs: require('./locales/te/jobs.json'),
        applications: require('./locales/te/applications.json'),
        work: require('./locales/te/work.json'),
        profile: require('./locales/te/profile.json'),
        notifications: require('./locales/te/notifications.json'),
        help: require('./locales/te/help.json'),
        settings: require('./locales/te/settings.json'),
        labels: require('./locales/te/labels.json'),
      };
    case 'kn':
      return {
        common: require('./locales/kn/common.json'),
        auth: require('./locales/kn/auth.json'),
        onboarding: require('./locales/kn/onboarding.json'),
        home: require('./locales/kn/home.json'),
        jobs: require('./locales/kn/jobs.json'),
        applications: require('./locales/kn/applications.json'),
        work: require('./locales/kn/work.json'),
        profile: require('./locales/kn/profile.json'),
        notifications: require('./locales/kn/notifications.json'),
        help: require('./locales/kn/help.json'),
        settings: require('./locales/kn/settings.json'),
        labels: require('./locales/kn/labels.json'),
      };
    case 'ml':
      return {
        common: require('./locales/ml/common.json'),
        auth: require('./locales/ml/auth.json'),
        onboarding: require('./locales/ml/onboarding.json'),
        home: require('./locales/ml/home.json'),
        jobs: require('./locales/ml/jobs.json'),
        applications: require('./locales/ml/applications.json'),
        work: require('./locales/ml/work.json'),
        profile: require('./locales/ml/profile.json'),
        notifications: require('./locales/ml/notifications.json'),
        help: require('./locales/ml/help.json'),
        settings: require('./locales/ml/settings.json'),
        labels: require('./locales/ml/labels.json'),
      };
    case 'or':
      return {
        common: require('./locales/or/common.json'),
        auth: require('./locales/or/auth.json'),
        onboarding: require('./locales/or/onboarding.json'),
        home: require('./locales/or/home.json'),
        jobs: require('./locales/or/jobs.json'),
        applications: require('./locales/or/applications.json'),
        work: require('./locales/or/work.json'),
        profile: require('./locales/or/profile.json'),
        notifications: require('./locales/or/notifications.json'),
        help: require('./locales/or/help.json'),
        settings: require('./locales/or/settings.json'),
        labels: require('./locales/or/labels.json'),
      };
    case 'as':
      return {
        common: require('./locales/as/common.json'),
        auth: require('./locales/as/auth.json'),
        onboarding: require('./locales/as/onboarding.json'),
        home: require('./locales/as/home.json'),
        jobs: require('./locales/as/jobs.json'),
        applications: require('./locales/as/applications.json'),
        work: require('./locales/as/work.json'),
        profile: require('./locales/as/profile.json'),
        notifications: require('./locales/as/notifications.json'),
        help: require('./locales/as/help.json'),
        settings: require('./locales/as/settings.json'),
        labels: require('./locales/as/labels.json'),
      };
    case 'ur':
      return {
        common: require('./locales/ur/common.json'),
        auth: require('./locales/ur/auth.json'),
        onboarding: require('./locales/ur/onboarding.json'),
        home: require('./locales/ur/home.json'),
        jobs: require('./locales/ur/jobs.json'),
        applications: require('./locales/ur/applications.json'),
        work: require('./locales/ur/work.json'),
        profile: require('./locales/ur/profile.json'),
        notifications: require('./locales/ur/notifications.json'),
        help: require('./locales/ur/help.json'),
        settings: require('./locales/ur/settings.json'),
        labels: require('./locales/ur/labels.json'),
      };
    case 'sa':
      return {
        common: require('./locales/sa/common.json'),
        auth: require('./locales/sa/auth.json'),
        onboarding: require('./locales/sa/onboarding.json'),
        home: require('./locales/sa/home.json'),
        jobs: require('./locales/sa/jobs.json'),
        applications: require('./locales/sa/applications.json'),
        work: require('./locales/sa/work.json'),
        profile: require('./locales/sa/profile.json'),
        notifications: require('./locales/sa/notifications.json'),
        help: require('./locales/sa/help.json'),
        settings: require('./locales/sa/settings.json'),
        labels: require('./locales/sa/labels.json'),
      };
    case 'ks':
      return {
        common: require('./locales/ks/common.json'),
        auth: require('./locales/ks/auth.json'),
        onboarding: require('./locales/ks/onboarding.json'),
        home: require('./locales/ks/home.json'),
        jobs: require('./locales/ks/jobs.json'),
        applications: require('./locales/ks/applications.json'),
        work: require('./locales/ks/work.json'),
        profile: require('./locales/ks/profile.json'),
        notifications: require('./locales/ks/notifications.json'),
        help: require('./locales/ks/help.json'),
        settings: require('./locales/ks/settings.json'),
        labels: require('./locales/ks/labels.json'),
      };
    case 'kok':
      return {
        common: require('./locales/kok/common.json'),
        auth: require('./locales/kok/auth.json'),
        onboarding: require('./locales/kok/onboarding.json'),
        home: require('./locales/kok/home.json'),
        jobs: require('./locales/kok/jobs.json'),
        applications: require('./locales/kok/applications.json'),
        work: require('./locales/kok/work.json'),
        profile: require('./locales/kok/profile.json'),
        notifications: require('./locales/kok/notifications.json'),
        help: require('./locales/kok/help.json'),
        settings: require('./locales/kok/settings.json'),
        labels: require('./locales/kok/labels.json'),
      };
    case 'mni':
      return {
        common: require('./locales/mni/common.json'),
        auth: require('./locales/mni/auth.json'),
        onboarding: require('./locales/mni/onboarding.json'),
        home: require('./locales/mni/home.json'),
        jobs: require('./locales/mni/jobs.json'),
        applications: require('./locales/mni/applications.json'),
        work: require('./locales/mni/work.json'),
        profile: require('./locales/mni/profile.json'),
        notifications: require('./locales/mni/notifications.json'),
        help: require('./locales/mni/help.json'),
        settings: require('./locales/mni/settings.json'),
        labels: require('./locales/mni/labels.json'),
      };
    case 'ne':
      return {
        common: require('./locales/ne/common.json'),
        auth: require('./locales/ne/auth.json'),
        onboarding: require('./locales/ne/onboarding.json'),
        home: require('./locales/ne/home.json'),
        jobs: require('./locales/ne/jobs.json'),
        applications: require('./locales/ne/applications.json'),
        work: require('./locales/ne/work.json'),
        profile: require('./locales/ne/profile.json'),
        notifications: require('./locales/ne/notifications.json'),
        help: require('./locales/ne/help.json'),
        settings: require('./locales/ne/settings.json'),
        labels: require('./locales/ne/labels.json'),
      };
    case 'sd':
      return {
        common: require('./locales/sd/common.json'),
        auth: require('./locales/sd/auth.json'),
        onboarding: require('./locales/sd/onboarding.json'),
        home: require('./locales/sd/home.json'),
        jobs: require('./locales/sd/jobs.json'),
        applications: require('./locales/sd/applications.json'),
        work: require('./locales/sd/work.json'),
        profile: require('./locales/sd/profile.json'),
        notifications: require('./locales/sd/notifications.json'),
        help: require('./locales/sd/help.json'),
        settings: require('./locales/sd/settings.json'),
        labels: require('./locales/sd/labels.json'),
      };
    case 'brx':
      return {
        common: require('./locales/brx/common.json'),
        auth: require('./locales/brx/auth.json'),
        onboarding: require('./locales/brx/onboarding.json'),
        home: require('./locales/brx/home.json'),
        jobs: require('./locales/brx/jobs.json'),
        applications: require('./locales/brx/applications.json'),
        work: require('./locales/brx/work.json'),
        profile: require('./locales/brx/profile.json'),
        notifications: require('./locales/brx/notifications.json'),
        help: require('./locales/brx/help.json'),
        settings: require('./locales/brx/settings.json'),
        labels: require('./locales/brx/labels.json'),
      };
    case 'doi':
      return {
        common: require('./locales/doi/common.json'),
        auth: require('./locales/doi/auth.json'),
        onboarding: require('./locales/doi/onboarding.json'),
        home: require('./locales/doi/home.json'),
        jobs: require('./locales/doi/jobs.json'),
        applications: require('./locales/doi/applications.json'),
        work: require('./locales/doi/work.json'),
        profile: require('./locales/doi/profile.json'),
        notifications: require('./locales/doi/notifications.json'),
        help: require('./locales/doi/help.json'),
        settings: require('./locales/doi/settings.json'),
        labels: require('./locales/doi/labels.json'),
      };
    case 'mai':
      return {
        common: require('./locales/mai/common.json'),
        auth: require('./locales/mai/auth.json'),
        onboarding: require('./locales/mai/onboarding.json'),
        home: require('./locales/mai/home.json'),
        jobs: require('./locales/mai/jobs.json'),
        applications: require('./locales/mai/applications.json'),
        work: require('./locales/mai/work.json'),
        profile: require('./locales/mai/profile.json'),
        notifications: require('./locales/mai/notifications.json'),
        help: require('./locales/mai/help.json'),
        settings: require('./locales/mai/settings.json'),
        labels: require('./locales/mai/labels.json'),
      };
    case 'sat':
      return {
        common: require('./locales/sat/common.json'),
        auth: require('./locales/sat/auth.json'),
        onboarding: require('./locales/sat/onboarding.json'),
        home: require('./locales/sat/home.json'),
        jobs: require('./locales/sat/jobs.json'),
        applications: require('./locales/sat/applications.json'),
        work: require('./locales/sat/work.json'),
        profile: require('./locales/sat/profile.json'),
        notifications: require('./locales/sat/notifications.json'),
        help: require('./locales/sat/help.json'),
        settings: require('./locales/sat/settings.json'),
        labels: require('./locales/sat/labels.json'),
      };
    case 'en':
    default:
      return {
        common: require('./locales/en/common.json'),
        auth: require('./locales/en/auth.json'),
        onboarding: require('./locales/en/onboarding.json'),
        home: require('./locales/en/home.json'),
        jobs: require('./locales/en/jobs.json'),
        applications: require('./locales/en/applications.json'),
        work: require('./locales/en/work.json'),
        profile: require('./locales/en/profile.json'),
        notifications: require('./locales/en/notifications.json'),
        help: require('./locales/en/help.json'),
        settings: require('./locales/en/settings.json'),
        labels: require('./locales/en/labels.json'),
      };
  }
}

export function ensureLanguageResourcesLoaded(lang: Language): void {
  const normalized = normalizeLanguage(lang);
  const alreadyLoaded = NAMESPACES.every(ns =>
    i18n.hasResourceBundle(normalized, ns),
  );
  if (alreadyLoaded) return;

  const bundle = loadLanguageBundle(normalized);
  for (const ns of NAMESPACES) {
    if (!i18n.hasResourceBundle(normalized, ns)) {
      i18n.addResourceBundle(normalized, ns, bundle[ns], true, true);
    }
  }
}

function applyNativeRtlPreference(lang: Language): void {
  const rtl = isRtlLanguage(lang);
  try {
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(rtl);
  } catch {
    // Safe fallback in Jest / non-native environments
  }
}

function isDevMode(): boolean {
  return typeof __DEV__ !== 'undefined' && Boolean(__DEV__);
}

if (!i18n.isInitialized) {
  const initialBundle = loadLanguageBundle(DEFAULT_LANGUAGE);
  i18n.use(initReactI18next).init({
    resources: {
      [DEFAULT_LANGUAGE]: initialBundle,
    },
    lng: DEFAULT_LANGUAGE,
    // Do NOT silently fall back to Hindi or English when a selected language is missing a translation.
    fallbackLng: false,
    ns: [...NAMESPACES],
    defaultNS: 'common',
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
    saveMissing: isDevMode(),
    missingKeyHandler: (lngs, ns, key) => {
      if (isDevMode()) {
        console.warn(
          `[i18n] Missing translation key "${ns}:${key}" for language(s): ${lngs.join(', ')}`,
        );
      }
    },
    parseMissingKeyHandler: (key: string) =>
      isDevMode() ? `[MISSING:${key}]` : key,
  });
}

export async function initI18n(): Promise<{
  language: Language;
  hasSelectedLanguage: boolean;
}> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    let savedLang: Language = DEFAULT_LANGUAGE;
    let hasSelected = false;
    try {
      const [rawLang, rawFlag] = await Promise.all([
        AsyncStorage.getItem(LANGUAGE_STORAGE_KEY),
        AsyncStorage.getItem(LANGUAGE_SELECTED_KEY),
      ]);
      if (rawLang) {
        savedLang = normalizeLanguage(rawLang);
      }
      hasSelected = rawFlag === 'true' || rawFlag === '1' || Boolean(rawLang);
    } catch {
      savedLang = DEFAULT_LANGUAGE;
    }

    ensureLanguageResourcesLoaded(savedLang);
    activeLanguage = savedLang;
    applyNativeRtlPreference(savedLang);
    if (i18n.language !== savedLang) {
      await i18n.changeLanguage(savedLang);
    }
    return { language: savedLang, hasSelectedLanguage: hasSelected };
  })();
  return initPromise;
}

export async function changeAppLanguage(
  lang: Language,
  options: { persist?: boolean; markSelected?: boolean } = {},
): Promise<Language> {
  const { persist = true, markSelected = true } = options;
  const normalized = normalizeLanguage(lang);

  ensureLanguageResourcesLoaded(normalized);
  activeLanguage = normalized;
  applyNativeRtlPreference(normalized);

  if (i18n.language !== normalized) {
    await i18n.changeLanguage(normalized);
  }

  if (persist) {
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
      if (markSelected) {
        await AsyncStorage.setItem(LANGUAGE_SELECTED_KEY, 'true');
      }
    } catch {
      // Non-fatal storage write failure
    }
  }

  languageListeners.forEach(fn => {
    try {
      fn(normalized);
    } catch {
      // Ignore listener error
    }
  });

  return normalized;
}

export async function markLanguageSelected(): Promise<void> {
  try {
    await AsyncStorage.setItem(LANGUAGE_SELECTED_KEY, 'true');
  } catch {
    // Non-fatal
  }
}

export function getActiveLanguage(): Language {
  return normalizeLanguage(i18n.language || activeLanguage);
}

export function isActiveLanguageRTL(): boolean {
  return isRtlLanguage(getActiveLanguage());
}

export function subscribeLanguageChange(
  listener: (lang: Language) => void,
): () => void {
  languageListeners.add(listener);
  return () => {
    languageListeners.delete(listener);
  };
}

// =========================================================================
// Localized lookup helpers (domain labels with clean namespace isolation)
// =========================================================================

function lookupLabel(group: string, key: string | undefined | null, fallback?: string): string {
  const clean = (key || '').trim();
  if (!clean) return fallback || '';
  const fullKey = `labels:${group}.${clean}`;
  if (i18n.exists(fullKey)) {
    return i18n.t(fullKey);
  }
  return fallback || clean;
}

export function translateCategory(categoryIdOrName?: string | null): string {
  if (!categoryIdOrName) return '';
  return lookupLabel('categories', categoryIdOrName.toLowerCase(), categoryIdOrName);
}

export function translateTradeCode(code?: string | null, fallback?: string): string {
  if (!code) return fallback || '';
  return lookupLabel('tradeCodes', code.toUpperCase(), fallback || code);
}

export function translateStatus(status?: string | null): string {
  return lookupLabel('statuses', status, status || '');
}

export function translateDirectRequestStatus(status?: string | null): string {
  return lookupLabel('directRequestStatuses', status, status || '');
}

export function translateWorkStage(stage?: string | null): string {
  return lookupLabel('workStages', stage, stage || '');
}

export function translateShift(shift?: string | null): string {
  return lookupLabel('shifts', shift, shift || '');
}

export function translateAvailability(avail?: string | null): string {
  return lookupLabel('availability', avail, avail || '');
}

export function translatePayUnit(unit?: string | null): string {
  return lookupLabel('payUnits', unit, unit || '');
}

export function translateDocVerification(status?: string | null): string {
  return lookupLabel('docVerification', status, status || '');
}

export function translateDocType(docType?: string | null): string {
  return lookupLabel('docTypes', docType, docType || '');
}

export function translateProficiency(level?: string | null): string {
  return lookupLabel('proficiency', level, level || '');
}

export function translateEmploymentStatus(status?: string | null): string {
  return lookupLabel('employmentStatus', status, status || '');
}

export function translateTicketPriority(priority?: string | null): string {
  return lookupLabel('ticketPriority', priority, priority || '');
}

export function translateTicketStatus(status?: string | null): string {
  return lookupLabel('ticketStatus', status, status || '');
}

export default i18n;
