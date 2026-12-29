import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronLeft } from 'lucide-react-native';
import { LanguageToggle } from '@/components/LanguageToggle';
import { colors, spacing, typography } from '@/theme';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  showLanguageToggle?: boolean;
  variant?: 'blue' | 'white';
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  subtitle,
  onBack,
  rightSlot,
  showLanguageToggle = true,
  variant = 'white',
}) => {
  const { t } = useTranslation('common');
  const isBlue = variant === 'blue';

  return (
    <View style={[styles.header, isBlue ? styles.blueHeader : styles.whiteHeader]}>
      <View style={styles.leftRow}>
        {onBack && (
          <TouchableOpacity
            onPress={onBack}
            style={[
              styles.backBtn,
              isBlue ? styles.backBtnBlue : styles.backBtnWhite,
            ]}
            activeOpacity={0.75}
            accessibilityLabel={t('actions.back')}
          >
            <ChevronLeft
              size={22}
              color={isBlue ? colors.text.inverse : colors.text.primary}
            />
          </TouchableOpacity>
        )}
        <View style={styles.titleBlock}>
          <Text
            style={[styles.title, isBlue ? styles.titleWhite : styles.titleDark]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                styles.subtitle,
                isBlue ? styles.subtitleLight : styles.subtitleMuted,
              ]}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {showLanguageToggle || rightSlot ? (
        <View style={styles.rightSlot}>
          {showLanguageToggle ? <LanguageToggle compactPill /> : null}
          {rightSlot}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    gap: 10,
  },
  blueHeader: {
    backgroundColor: colors.primary.DEFAULT,
  },
  whiteHeader: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnBlue: {
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  backBtnWhite: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontSize: 19,
    fontWeight: typography.fontWeight.bold,
  },
  titleWhite: {
    color: colors.text.inverse,
  },
  titleDark: {
    color: colors.text.primary,
  },
  subtitle: {
    fontSize: typography.fontSize.xs,
    marginTop: 2,
  },
  subtitleLight: {
    color: '#DBEAFE',
  },
  subtitleMuted: {
    color: colors.text.secondary,
  },
  rightSlot: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
