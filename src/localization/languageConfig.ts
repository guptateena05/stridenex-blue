import { Language } from '@/types';

export interface LanguageOption {
  code: Language;
  nativeLabel: string;
  englishLabel: string;
  shortLabel: string;
  intlLocale: string;
  isRTL: boolean;
  script: string;
}

/**
 * Complete registry of English + all 22 officially scheduled Indian languages
 * (Eighth Schedule of the Constitution of India).
 */
export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'en',
    nativeLabel: 'English',
    englishLabel: 'English',
    shortLabel: 'EN',
    intlLocale: 'en-IN',
    isRTL: false,
    script: 'Latin',
  },
  {
    code: 'hi',
    nativeLabel: 'हिन्दी',
    englishLabel: 'Hindi',
    shortLabel: 'हि',
    intlLocale: 'hi-IN',
    isRTL: false,
    script: 'Devanagari',
  },
  {
    code: 'bn',
    nativeLabel: 'বাংলা',
    englishLabel: 'Bengali',
    shortLabel: 'বা',
    intlLocale: 'bn-IN',
    isRTL: false,
    script: 'Bengali',
  },
  {
    code: 'mr',
    nativeLabel: 'मराठी',
    englishLabel: 'Marathi',
    shortLabel: 'म',
    intlLocale: 'mr-IN',
    isRTL: false,
    script: 'Devanagari',
  },
  {
    code: 'gu',
    nativeLabel: 'ગુજરાતી',
    englishLabel: 'Gujarati',
    shortLabel: 'ગુ',
    intlLocale: 'gu-IN',
    isRTL: false,
    script: 'Gujarati',
  },
  {
    code: 'pa',
    nativeLabel: 'ਪੰਜਾਬੀ',
    englishLabel: 'Punjabi',
    shortLabel: 'ਪੰ',
    intlLocale: 'pa-IN',
    isRTL: false,
    script: 'Gurmukhi',
  },
  {
    code: 'ta',
    nativeLabel: 'தமிழ்',
    englishLabel: 'Tamil',
    shortLabel: 'த',
    intlLocale: 'ta-IN',
    isRTL: false,
    script: 'Tamil',
  },
  {
    code: 'te',
    nativeLabel: 'తెలుగు',
    englishLabel: 'Telugu',
    shortLabel: 'తె',
    intlLocale: 'te-IN',
    isRTL: false,
    script: 'Telugu',
  },
  {
    code: 'kn',
    nativeLabel: 'ಕನ್ನಡ',
    englishLabel: 'Kannada',
    shortLabel: 'ಕ',
    intlLocale: 'kn-IN',
    isRTL: false,
    script: 'Kannada',
  },
  {
    code: 'ml',
    nativeLabel: 'മലയാളം',
    englishLabel: 'Malayalam',
    shortLabel: 'മ',
    intlLocale: 'ml-IN',
    isRTL: false,
    script: 'Malayalam',
  },
  {
    code: 'or',
    nativeLabel: 'ଓଡ଼ିଆ',
    englishLabel: 'Odia',
    shortLabel: 'ଓ',
    intlLocale: 'or-IN',
    isRTL: false,
    script: 'Odia',
  },
  {
    code: 'as',
    nativeLabel: 'অসমীয়া',
    englishLabel: 'Assamese',
    shortLabel: 'অ',
    intlLocale: 'as-IN',
    isRTL: false,
    script: 'Assamese',
  },
  {
    code: 'ur',
    nativeLabel: 'اردو',
    englishLabel: 'Urdu',
    shortLabel: 'ار',
    intlLocale: 'ur-IN',
    isRTL: true,
    script: 'Perso-Arabic',
  },
  {
    code: 'sa',
    nativeLabel: 'संस्कृतम्',
    englishLabel: 'Sanskrit',
    shortLabel: 'सं',
    intlLocale: 'sa-IN',
    isRTL: false,
    script: 'Devanagari',
  },
  {
    code: 'ks',
    nativeLabel: 'کٲشُر',
    englishLabel: 'Kashmiri',
    shortLabel: 'کٲ',
    intlLocale: 'ks-IN',
    isRTL: true,
    script: 'Perso-Arabic',
  },
  {
    code: 'kok',
    nativeLabel: 'कोंकणी',
    englishLabel: 'Konkani',
    shortLabel: 'कों',
    intlLocale: 'kok-IN',
    isRTL: false,
    script: 'Devanagari',
  },
  {
    code: 'mni',
    nativeLabel: 'মৈতৈলোন্',
    englishLabel: 'Manipuri',
    shortLabel: 'মৈ',
    intlLocale: 'mni-IN',
    isRTL: false,
    script: 'Bengali',
  },
  {
    code: 'ne',
    nativeLabel: 'नेपाली',
    englishLabel: 'Nepali',
    shortLabel: 'ने',
    intlLocale: 'ne-IN',
    isRTL: false,
    script: 'Devanagari',
  },
  {
    code: 'sd',
    nativeLabel: 'سنڌي',
    englishLabel: 'Sindhi',
    shortLabel: 'سن',
    intlLocale: 'sd-IN',
    isRTL: true,
    script: 'Perso-Arabic',
  },
  {
    code: 'brx',
    nativeLabel: 'बड़ो',
    englishLabel: 'Bodo',
    shortLabel: 'ब',
    intlLocale: 'brx-IN',
    isRTL: false,
    script: 'Devanagari',
  },
  {
    code: 'doi',
    nativeLabel: 'डोगरी',
    englishLabel: 'Dogri',
    shortLabel: 'डो',
    intlLocale: 'doi-IN',
    isRTL: false,
    script: 'Devanagari',
  },
  {
    code: 'mai',
    nativeLabel: 'मैथिली',
    englishLabel: 'Maithili',
    shortLabel: 'मै',
    intlLocale: 'mai-IN',
    isRTL: false,
    script: 'Devanagari',
  },
  {
    code: 'sat',
    nativeLabel: 'ᱥᱟᱱᱛᱟᱲᱤ',
    englishLabel: 'Santali',
    shortLabel: 'ᱥᱟ',
    intlLocale: 'sat-IN',
    isRTL: false,
    script: 'Ol Chiki',
  },
];

export const VALID_LANGUAGE_CODES: readonly Language[] =
  SUPPORTED_LANGUAGES.map(l => l.code);

export const LANGUAGE_MAP: Record<Language, LanguageOption> =
  SUPPORTED_LANGUAGES.reduce(
    (acc, item) => {
      acc[item.code] = item;
      return acc;
    },
    {} as Record<Language, LanguageOption>,
  );

export const DEFAULT_LANGUAGE: Language = 'en';

export const RTL_LANGUAGES: ReadonlySet<Language> = new Set(
  SUPPORTED_LANGUAGES.filter(l => l.isRTL).map(l => l.code),
);

export const NAMESPACES = [
  'common',
  'auth',
  'onboarding',
  'home',
  'jobs',
  'applications',
  'work',
  'profile',
  'notifications',
  'help',
  'settings',
  'labels',
] as const;

export type LocalizationNamespace = (typeof NAMESPACES)[number];

export function isValidLanguage(val: unknown): val is Language {
  return (
    typeof val === 'string' &&
    VALID_LANGUAGE_CODES.includes(val as Language)
  );
}

/**
 * Normalizes persisted or remote language codes into one of the 23 supported codes.
 * Maps legacy 'bho' (from earlier versions) cleanly to 'hi'.
 */
export function normalizeLanguage(val: unknown): Language {
  if (typeof val !== 'string') return DEFAULT_LANGUAGE;
  const clean = val.trim().toLowerCase();
  if (clean === 'bho') return 'hi';
  if (isValidLanguage(clean)) return clean;
  const prefix = clean.split(/[-_]/)[0];
  if (isValidLanguage(prefix)) return prefix;
  return DEFAULT_LANGUAGE;
}

export function isRtlLanguage(lang?: string | null): boolean {
  return RTL_LANGUAGES.has(normalizeLanguage(lang));
}

export function getLanguageOption(lang?: string | null): LanguageOption {
  return LANGUAGE_MAP[normalizeLanguage(lang)];
}

export function getIntlLocale(lang?: string | null): string {
  return getLanguageOption(lang).intlLocale;
}

export function formatLocalizedNumber(
  value: number,
  lang?: string | null,
  options?: Intl.NumberFormatOptions,
): string {
  if (!Number.isFinite(value)) return '0';
  try {
    return new Intl.NumberFormat(getIntlLocale(lang), options).format(value);
  } catch {
    return new Intl.NumberFormat('en-IN', options).format(value);
  }
}

export function formatLocalizedDate(
  input: string | number | Date | null | undefined,
  lang?: string | null,
  options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  },
): string {
  if (input == null || input === '') return '';
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return typeof input === 'string' ? input : '';
  }
  try {
    return new Intl.DateTimeFormat(getIntlLocale(lang), options).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-IN', options).format(date);
  }
}
