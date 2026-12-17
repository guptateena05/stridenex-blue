import { GENERATED_ENV } from './env.generated';

export type AppEnvironment = 'development' | 'production';

const isDevRuntime = typeof __DEV__ !== 'undefined' ? __DEV__ : true;

export const APP_ENV: AppEnvironment =
  GENERATED_ENV.forcedMode ?? (isDevRuntime ? 'development' : 'production');

const active = GENERATED_ENV[APP_ENV];

function ensureTrailingSlash(url: string): string {
  const clean = url.trim();
  return clean.endsWith('/') ? clean : `${clean}/`;
}

function stripTrailingSlash(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function extractHost(url: string): string {
  return stripTrailingSlash(url).replace(/^https?:\/\//i, '').split('/')[0];
}

export const API_BASE_URL = ensureTrailingSlash(active.API_BASE_URL);
export const API_DOMAIN = stripTrailingSlash(API_BASE_URL).replace(
  /\/api$/i,
  '',
);
export const API_METHOD_BASE = `${API_DOMAIN}/api/method/`;
export const API_HOST = extractHost(API_DOMAIN);

export const SITE_URL = stripTrailingSlash(active.SITE_URL);
export const SITE_HOST = extractHost(SITE_URL);

export const ENV = {
  APP_ENV,
  API_BASE_URL,
  API_DOMAIN,
  API_METHOD_BASE,
  API_HOST,
  SITE_URL,
  SITE_HOST,
} as const;
