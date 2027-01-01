import React, { useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, CircleCheck, Search, X } from 'lucide-react-native';
import circularLogo from '@/assets/images/circularLogo.jpg';
import Logo from '@/assets/images/Logo.png';
import { useApp } from '@/context/AppContext';
import { getLanguageOption, SUPPORTED_LANGUAGES } from '@/localization';
import {
  GradientSurface,
  InteractiveScaleCard,
} from '@/components/VisualKit';
import { borderRadius, colors, spacing, typography } from '@/theme';

interface LanguageSelectScreenProps {
  onContinue?: () => void;
  onBack?: () => void;
}

export const LanguageSelectScreen: React.FC<LanguageSelectScreenProps> = ({
  onContinue,
  onBack,
}) => {
  const { language, setLanguage, confirmInitialLanguage } = useApp();
  const { t } = useTranslation(['settings', 'common']);
  const [searchQuery, setSearchQuery] = useState('');

  const currentOpt = getLanguageOption(language);

  const filteredLanguages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SUPPORTED_LANGUAGES;
    return SUPPORTED_LANGUAGES.filter(
      opt =>
        opt.nativeLabel.toLowerCase().includes(q) ||
        opt.englishLabel.toLowerCase().includes(q) ||
        opt.code.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {onBack ? (
          <TouchableOpacity
            onPress={onBack}
            style={styles.backBtn}
            hitSlop={10}
            activeOpacity={0.8}
          >
            <ArrowLeft size={20} color={colors.text.primary} />
          </TouchableOpacity>
        ) : null}

        <View style={styles.topBrandRow}>
          <View style={styles.logoCircle}>
            <Image
              source={circularLogo}
              style={styles.logoAvatar}
              resizeMode="cover"
            />
          </View>
          <View style={styles.bannerRow}>
            <Image
              source={Logo}
              style={styles.logoBanner}
              resizeMode="contain"
            />
            <View style={styles.blueBadge}>
              <Text style={styles.blueBadgeText}>BLUE</Text>
            </View>
          </View>
        </View>

        <GradientSurface variant="blue" style={styles.heroCard}>
          <Text style={styles.badgeText}>
            {t('settings:languagePicker.badge')}
          </Text>
          <Text style={styles.title}>
            {t('settings:languagePicker.firstLaunchTitle')}
          </Text>
          <Text style={styles.subtitle}>
            {t('settings:languagePicker.firstLaunchSubtitle')}
          </Text>
        </GradientSurface>

        <View style={styles.listCard}>
          <View style={styles.searchBox}>
            <Search size={17} color={colors.primary.DEFAULT} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={t('settings:languagePicker.searchPh')}
              placeholderTextColor={colors.text.muted}
              autoCorrect={false}
              style={styles.searchInput}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={8}>
                <X size={16} color={colors.text.muted} />
              </TouchableOpacity>
            ) : null}
          </View>

          {filteredLanguages.length === 0 ? (
            <Text style={styles.emptyText}>
              {t('common:labels.noMatchingResults')}
            </Text>
          ) : (
            filteredLanguages.map(opt => {
              const active = language === opt.code;
              return (
                <TouchableOpacity
                  key={opt.code}
                  onPress={() => setLanguage(opt.code)}
                  activeOpacity={0.85}
                  style={[styles.langRow, active && styles.langRowActive]}
                >
                  <View style={styles.langLeft}>
                    <Text
                      style={[
                        styles.nativeLabel,
                        active && styles.nativeLabelActive,
                      ]}
                    >
                      {opt.nativeLabel}
                    </Text>
                    <Text style={styles.englishLabel}>{opt.englishLabel}</Text>
                  </View>

                  <View
                    style={[
                      styles.radioCircle,
                      active && styles.radioCircleActive,
                    ]}
                  >
                    {active ? (
                      <CircleCheck size={20} color={colors.primary.DEFAULT} />
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>

      <View style={styles.bottomFooter}>
        <View style={styles.noteBox}>
          <Text style={styles.noteText}>
            {t('settings:languagePicker.noteText')}
          </Text>
        </View>

        <InteractiveScaleCard
          onPress={() => {
            confirmInitialLanguage(language);
            onContinue?.();
          }}
          style={styles.continueBtn}
        >
          <Text
            style={styles.continueBtnText}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
          >
            {t('settings:languagePicker.continueBtn', {
              language: currentOpt.nativeLabel,
            })}
          </Text>
          <ArrowRight size={20} color={colors.text.inverse} />
        </InteractiveScaleCard>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.light,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.md,
  },
  backBtn: {
    alignSelf: 'flex-start',
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  topBrandRow: {
    alignItems: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  logoCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.primary.soft,
    marginBottom: 6,
    backgroundColor: colors.surface,
  },
  logoAvatar: {
    width: '100%',
    height: '100%',
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  logoBanner: {
    height: 34,
    width: 122,
  },
  blueBadge: {
    backgroundColor: colors.primary.light,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.primary.soft,
  },
  blueBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: colors.primary.DEFAULT,
    letterSpacing: 0.4,
  },
  heroCard: {
    borderRadius: borderRadius['2xl'],
    padding: spacing.md + 2,
    marginBottom: spacing.md,
    shadowColor: colors.primary.DEFAULT,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  badgeText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: '#DBEAFE',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 22,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
    marginTop: 5,
  },
  subtitle: {
    fontSize: typography.fontSize.sm,
    color: '#DBEAFE',
    marginTop: 5,
    lineHeight: 20,
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    color: colors.text.primary,
    paddingVertical: 0,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
    paddingVertical: spacing.md,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: borderRadius.xl,
    borderWidth: 1.3,
    borderColor: colors.border,
    backgroundColor: '#F8FAFC',
    marginBottom: 10,
  },
  langRowActive: {
    backgroundColor: colors.primary.light,
    borderColor: colors.primary.DEFAULT,
  },
  langLeft: {
    flex: 1,
    paddingEnd: 10,
  },
  nativeLabel: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  nativeLabelActive: {
    color: colors.primary.DEFAULT,
  },
  englishLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    marginTop: 2,
    fontWeight: typography.fontWeight.medium,
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.surface,
  },
  bottomFooter: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  noteBox: {
    marginBottom: spacing.sm,
  },
  noteText: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    fontWeight: typography.fontWeight.semibold,
    textAlign: 'center',
  },
  continueBtn: {
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  continueBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    flexShrink: 1,
  },
});
