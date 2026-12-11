import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  ClipboardCheck,
  Cog,
  Droplets,
  Factory,
  Flame,
  Hammer,
  HardHat,
  Package,
  Paintbrush,
  Settings,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  Warehouse,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react-native';
import { JobCategoryId } from '@/types';
import { JOB_CATEGORIES } from '@/data/mockData';
import { TradeIconKey, getTradeVisualMeta } from '@/utils/tradeCategories';

interface CategoryIconProps {
  category?: JobCategoryId;
  tradeName?: string | null;
  tradeCode?: string | null;
  size?: number;
  boxSize?: number;
}

const LEGACY_ICON_MAP = {
  electrician: Zap,
  plumber: Droplets,
  driver: Truck,
  construction: HardHat,
  delivery: Package,
  security: ShieldCheck,
  factory: Factory,
  housekeeping: Sparkles,
  painter: Paintbrush,
  helper: Wrench,
};

const TRADE_ICON_MAP: Record<TradeIconKey, typeof Wrench> = {
  hammer: Hammer,
  truck: Truck,
  hardHat: HardHat,
  zap: Zap,
  wrench: Wrench,
  users: Users,
  wind: Wind,
  package: Package,
  settings: Settings,
  cog: Cog,
  droplets: Droplets,
  clipboardCheck: ClipboardCheck,
  shieldCheck: ShieldCheck,
  warehouse: Warehouse,
  flame: Flame,
  factory: Factory,
};

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  category = 'electrician',
  tradeName,
  tradeCode,
  size = 22,
  boxSize = 46,
}) => {
  const tradeMeta =
    tradeName || tradeCode
      ? getTradeVisualMeta(tradeName, tradeCode)
      : undefined;

  const legacyMeta =
    JOB_CATEGORIES.find(c => c.id === category) || JOB_CATEGORIES[0];

  const IconComponent = tradeMeta
    ? TRADE_ICON_MAP[tradeMeta.icon]
    : LEGACY_ICON_MAP[category] || Wrench;

  const bgColor = tradeMeta ? tradeMeta.bgColor : legacyMeta.bgColor;
  const accentColor = tradeMeta
    ? tradeMeta.accentColor
    : legacyMeta.accentColor;

  return (
    <View
      style={[
        styles.box,
        {
          width: boxSize,
          height: boxSize,
          borderRadius: Math.round(boxSize * 0.28),
          backgroundColor: bgColor,
        },
      ]}
    >
      <IconComponent size={size} color={accentColor} strokeWidth={2.2} />
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
