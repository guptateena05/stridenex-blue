import React from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, CircleCheck } from 'lucide-react-native';
import circularLogo from '@/assets/images/circularLogo.jpg';
import Logo from '@/assets/images/Logo.png';
import { useApp } from '@/context/AppContext';
import { SUPPORTED_LANGUAGES } from '@/i18n/translations';
import { borderRadius, colors, spacing, typography } from '@/theme';

export const LanguageSelectScreen: React.FC = () => {
  const { language, setLanguage, t, confirmInitialLanguage } = useApp();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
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

        <View style={styles.heroCard}>
          <Text style={styles.badgeText}>{t.languageSelect.badge}</Text>
          <Text style={styles.title}>{t.languageSelect.title}</Text>
          <Text style={styles.subtitle}>{t.languageSelect.subtitle}</Text>
        </View>

        <View style={styles.listCard}>
          {SUPPORTED_LANGUAGES.map(opt => {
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
          })}

          <View style={styles.noteBox}>
            <Text style={styles.noteText}>{t.languageSelect.inputNote}</Text>
          </View>

          <TouchableOpacity
            onPress={() => confirmInitialLanguage(language)}
            activeOpacity={0.88}
            style={styles.continueBtn}
          >
            <Text style={styles.continueBtnText}>
              {t.languageSelect.continueBtn}
            </Text>
            <ArrowRight size={20} color={colors.text.inverse} />
          </TouchableOpacity>
        </View>
      </ScrollView>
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
    paddingBottom: spacing.xl,
  },
  topBrandRow: {
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  logoCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.primary.soft,
    marginBottom: 8,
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
    height: 36,
    width: 126,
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
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius['2xl'],
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  badgeText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: '#DBEAFE',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 24,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
    marginTop: 6,
  },
  subtitle: {
    fontSize: typography.fontSize.sm,
    color: '#DBEAFE',
    marginTop: 6,
    lineHeight: 20,
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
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
  noteBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: borderRadius.xl,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 4,
    marginBottom: spacing.md,
  },
  noteText: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    fontWeight: typography.fontWeight.semibold,
    textAlign: 'center',
  },
  continueBtn: {
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  continueBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
});
