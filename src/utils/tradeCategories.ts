import { JobCategoryId } from '@/types';

export type TradeIconKey =
  | 'hammer'
  | 'truck'
  | 'hardHat'
  | 'zap'
  | 'wrench'
  | 'users'
  | 'wind'
  | 'package'
  | 'settings'
  | 'cog'
  | 'droplets'
  | 'clipboardCheck'
  | 'shieldCheck'
  | 'warehouse'
  | 'flame'
  | 'factory';

export interface TradeVisualMeta {
  icon: TradeIconKey;
  accentColor: string;
  bgColor: string;
  categoryId: JobCategoryId;
}

const CODE_META: Record<string, TradeVisualMeta> = {
  CIVL: { icon: 'hammer', accentColor: '#EA580C', bgColor: '#FFEDD5', categoryId: 'construction' },
  DRVR: { icon: 'truck', accentColor: '#2563EB', bgColor: '#DBEAFE', categoryId: 'driver' },
  CRNE: { icon: 'hardHat', accentColor: '#D97706', bgColor: '#FEF3C7', categoryId: 'construction' },
  ELEC: { icon: 'zap', accentColor: '#D97706', bgColor: '#FEF3C7', categoryId: 'electrician' },
  FITR: { icon: 'wrench', accentColor: '#7C3AED', bgColor: '#EDE9FE', categoryId: 'factory' },
  HELP: { icon: 'users', accentColor: '#475569', bgColor: '#E2E8F0', categoryId: 'helper' },
  HVAC: { icon: 'wind', accentColor: '#0284C7', bgColor: '#E0F2FE', categoryId: 'electrician' },
  LOGI: { icon: 'package', accentColor: '#059669', bgColor: '#D1FAE5', categoryId: 'delivery' },
  MNTN: { icon: 'settings', accentColor: '#6D28D9', bgColor: '#EDE9FE', categoryId: 'factory' },
  CNC: { icon: 'cog', accentColor: '#4338CA', bgColor: '#E0E7FF', categoryId: 'factory' },
  PLMB: { icon: 'droplets', accentColor: '#0284C7', bgColor: '#E0F2FE', categoryId: 'plumber' },
  QUAL: { icon: 'clipboardCheck', accentColor: '#0D9488', bgColor: '#CCFBF1', categoryId: 'factory' },
  SAFE: { icon: 'shieldCheck', accentColor: '#4F46E5', bgColor: '#E0E7FF', categoryId: 'security' },
  WHSE: { icon: 'warehouse', accentColor: '#059669', bgColor: '#D1FAE5', categoryId: 'delivery' },
  WELD: { icon: 'flame', accentColor: '#DC2626', bgColor: '#FEE2E2', categoryId: 'construction' },
};

export function resolveTradeCode(
  tradeName?: string | null,
  tradeCode?: string | null,
): string {
  const code = (tradeCode || '').trim().toUpperCase();
  if (code && CODE_META[code]) return code;

  const lower = (tradeName || '').toLowerCase();
  if (lower.includes('carpenter') || lower.includes('civil')) return 'CIVL';
  if (lower.includes('driver') || lower.includes('commercial')) return 'DRVR';
  if (lower.includes('crane') || lower.includes('heavy')) return 'CRNE';
  if (lower.includes('electr')) return 'ELEC';
  if (lower.includes('fitter') || lower.includes('assembly')) return 'FITR';
  if (lower.includes('helper')) return 'HELP';
  if (lower.includes('hvac')) return 'HVAC';
  if (lower.includes('logistic') || lower.includes('forklift') || lower.includes('deliv')) return 'LOGI';
  if (lower.includes('mainten')) return 'MNTN';
  if (lower.includes('cnc') || lower.includes('machin') || lower.includes('factory')) return 'CNC';
  if (lower.includes('plumb')) return 'PLMB';
  if (lower.includes('quality') || lower.includes('inspect')) return 'QUAL';
  if (lower.includes('safety') || lower.includes('secur') || lower.includes('guard')) return 'SAFE';
  if (lower.includes('warehouse') || lower.includes('packing') || lower.includes('loading')) return 'WHSE';
  if (lower.includes('weld')) return 'WELD';
  if (lower.includes('constr')) return 'CIVL';
  return 'ELEC';
}

export function getTradeVisualMeta(
  tradeName?: string | null,
  tradeCode?: string | null,
): TradeVisualMeta {
  const resolved = resolveTradeCode(tradeName, tradeCode);
  return CODE_META[resolved] || CODE_META.ELEC;
}

export function tradeOptionToCategoryId(
  tradeName?: string | null,
  tradeCode?: string | null,
): JobCategoryId {
  return getTradeVisualMeta(tradeName, tradeCode).categoryId;
}

export const LEGACY_CATEGORY_COLORS: Record<
  JobCategoryId,
  { accentColor: string; bgColor: string }
> = {
  electrician: { accentColor: '#D97706', bgColor: '#FEF3C7' },
  plumber: { accentColor: '#0284C7', bgColor: '#E0F2FE' },
  driver: { accentColor: '#2563EB', bgColor: '#DBEAFE' },
  construction: { accentColor: '#EA580C', bgColor: '#FFEDD5' },
  delivery: { accentColor: '#059669', bgColor: '#D1FAE5' },
  security: { accentColor: '#4F46E5', bgColor: '#E0E7FF' },
  factory: { accentColor: '#7C3AED', bgColor: '#EDE9FE' },
  housekeeping: { accentColor: '#0D9488', bgColor: '#CCFBF1' },
  painter: { accentColor: '#DB2777', bgColor: '#FCE7F3' },
  helper: { accentColor: '#475569', bgColor: '#E2E8F0' },
};
