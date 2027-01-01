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
import {
  LEGACY_CATEGORY_COLORS,
  TradeIconKey,
  getTradeVisualMeta,
} from '@/utils/tradeCategories';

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
    LEGACY_CATEGORY_COLORS[category] || LEGACY_CATEGORY_COLORS.electrician;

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
          borderRadius: Math.round(boxSize * 0.3),
          backgroundColor: bgColor,
          borderColor: `${accentColor}26`,
        },
      ]}
    >
      <View
        style={[
          styles.innerHighlight,
          {
            width: Math.round(boxSize * 0.78),
            height: Math.round(boxSize * 0.78),
            borderRadius: Math.round(boxSize * 0.24),
          },
        ]}
      >
        <IconComponent size={size} color={accentColor} strokeWidth={2.2} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  innerHighlight: {
    backgroundColor: 'rgba(255, 255, 255, 0.52)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
