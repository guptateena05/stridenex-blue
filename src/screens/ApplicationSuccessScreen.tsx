import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { CircleCheck, FileText, House, Search } from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { translateStatus } from '@/localization';
import { LanguageToggle } from '@/components/LanguageToggle';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'ApplicationSuccess'>;

export const ApplicationSuccessScreen: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const { t } = useTranslation(['jobs', 'common']);
  const { jobs, recommendedJobs, savedJobs, applications } = useApp();
  const matchedApp = applications.find(
    a => a.id === route.params.applicationId,
  );
  const targetJobId = route.params.jobId || matchedApp?.jobId;
  const job = targetJobId
    ? jobs.find(j => j.id === targetJobId) ||
      recommendedJobs.find(j => j.id === targetJobId) ||
      savedJobs.find(j => j.id === targetJobId)
    : undefined;

  const title =
    (job ? job.titleEn || job.titleHi : '') ||
    matchedApp?.jobTitle ||
    route.params.jobTitle ||
    t('jobs:success.jobFallback');
  const company =
    (job ? job.companyEn || job.companyHi : '') ||
    matchedApp?.companyName ||
    route.params.companyName ||
    t('jobs:success.companyFallback');

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.langBar}>
        <LanguageToggle compactPill />
      </View>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <View style={styles.checkCircle}>
            <CircleCheck size={52} color={colors.status.successText} />
          </View>

          <Text style={styles.title}>{t('jobs:success.title')}</Text>
          <Text style={styles.subtitle}>{t('jobs:success.subtitle')}</Text>

          <View style={styles.summaryBox}>
            <Text style={styles.jobTitle}>{title}</Text>
            <Text style={styles.companyName}>{company}</Text>

            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>{t('jobs:success.refLabel')}</Text>
              <Text style={styles.metaVal}>{route.params.applicationId}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>{t('jobs:success.statusLabel')}</Text>
              <View style={styles.statusPill}>
                <Text style={styles.statusPillText}>
                  {translateStatus('Applied')}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.tipBox}>
            <Text style={styles.tipText}>{t('jobs:success.nextStep1')}</Text>
          </View>

          <TouchableOpacity
            onPress={() => navigation.replace('MyApplications')}
            activeOpacity={0.85}
            style={styles.primaryBtn}
          >
            <FileText size={19} color={colors.text.inverse} />
            <Text style={styles.primaryBtnText}>
              {t('jobs:success.viewApplicationsBtn')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() =>
              navigation.navigate('MainTabs', {
                screen: 'FindJobsTab',
              } as never)
            }
            activeOpacity={0.85}
            style={styles.secondaryBtn}
          >
            <Search size={18} color={colors.primary.DEFAULT} />
            <Text style={styles.secondaryBtnText}>
              {t('jobs:success.findMoreJobsBtn')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() =>
              navigation.navigate('MainTabs', {
                screen: 'HomeTab',
              } as never)
            }
            style={styles.homeLinkBtn}
          >
            <House size={17} color={colors.text.secondary} />
            <Text style={styles.homeLinkText}>{t('jobs:success.homeBtn')}</Text>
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
  langBar: {
    alignItems: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingTop: 10,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  checkCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.status.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 24,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 21,
  },
  summaryBox: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: borderRadius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.lg,
  },
  jobTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  companyName: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    marginTop: 2,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  metaLabel: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
  },
  metaVal: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  statusPill: {
    backgroundColor: colors.primary.light,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  statusPillText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  tipBox: {
    width: '100%',
    backgroundColor: colors.primary.light,
    borderRadius: borderRadius.xl,
    padding: 12,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  tipText: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.primary.dark,
    fontWeight: typography.fontWeight.semibold,
    textAlign: 'center',
    lineHeight: 19,
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  secondaryBtn: {
    width: '100%',
    marginTop: 10,
    borderWidth: 1.5,
    borderColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    color: colors.primary.DEFAULT,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  homeLinkBtn: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  homeLinkText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
  },
});
