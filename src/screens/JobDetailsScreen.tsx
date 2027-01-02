import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  Award,
  Bookmark,
  Briefcase,
  CircleCheck,
  Clock,
  IndianRupee,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import { JobListing } from '@/types';
import { useApp } from '@/context/AppContext';
import {
  translateCategory,
  translateShift,
  translateStatus,
} from '@/localization';
import { CategoryIcon } from '@/components/CategoryIcon';
import { formatSalaryRange } from '@/components/JobCard';
import { ScreenHeader } from '@/components/ScreenHeader';
import { GradientSurface, InteractiveScaleCard } from '@/components/VisualKit';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'JobDetails'>;

export const JobDetailsScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation(['jobs', 'common']);
  const {
    jobs,
    recommendedJobs,
    savedJobs,
    isJobSaved,
    toggleSaveJob,
    fetchJobDetail,
    getApplicationForJob,
  } = useApp();

  const cachedJob =
    jobs.find(j => j.id === route.params.jobId) ||
    recommendedJobs.find(j => j.id === route.params.jobId) ||
    savedJobs.find(j => j.id === route.params.jobId);

  const [detailJob, setDetailJob] = useState<JobListing | undefined>(cachedJob);
  const [loading, setLoading] = useState(!cachedJob);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const hasCachedRef = useRef(Boolean(cachedJob));
  hasCachedRef.current = Boolean(cachedJob || detailJob);

  useEffect(() => {
    let active = true;
    setErrorMsg(null);
    if (!hasCachedRef.current) {
      setLoading(true);
    }
    fetchJobDetail(route.params.jobId)
      .then(full => {
        if (active) setDetailJob(full);
      })
      .catch(err => {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : t('jobs:details.notFound'),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchJobDetail, route.params.jobId, t]);

  const job = detailJob || cachedJob;
  if (!job) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScreenHeader
          title={t('jobs:details.title')}
          onBack={() => navigation.goBack()}
        />
        <View style={styles.loaderBox}>
          {loading ? (
            <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
          ) : (
            <Text style={styles.errorText}>
              {errorMsg || t('jobs:details.notFound')}
            </Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const saved = isJobSaved(job.id) || Boolean(job.isSaved);
  const existingApp = getApplicationForJob(job.id);
  const isApplied = Boolean(existingApp) || Boolean(job.isApplied);

  const title = job.titleEn || job.titleHi;
  const company = job.companyEn || job.companyHi;
  const area = job.areaEn || job.areaHi;
  const cityLabel = job.city;
  const categoryLabel =
    job.tradeCategory || translateCategory(job.category);
  const workingHours = job.workingHoursEn || job.workingHoursHi;
  const shiftLabel = translateShift(job.shift);
  const experience = job.experienceEn || job.experienceHi;
  const description = job.descriptionEn || job.descriptionHi;
  const requirements =
    job.requirementsEn.length > 0 ? job.requirementsEn : job.requirementsHi;
  const locationDisplay =
    area && cityLabel && area.toLowerCase() !== cityLabel.toLowerCase()
      ? area.toLowerCase().includes(cityLabel.toLowerCase())
        ? area
        : `${area}, ${cityLabel}`
      : area || cityLabel || '—';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={t('jobs:details.title')}
        onBack={() => navigation.goBack()}
        rightSlot={
          <TouchableOpacity
            onPress={() => toggleSaveJob(job.id)}
            style={styles.headerBookmarkBtn}
          >
            <Bookmark
              size={20}
              color={saved ? colors.primary.DEFAULT : colors.text.primary}
              fill={saved ? colors.primary.DEFAULT : 'transparent'}
            />
          </TouchableOpacity>
        }
      />

      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Gradient Overview Card */}
        <GradientSurface variant="blue" style={styles.heroCard}>
          <View style={styles.heroTop}>
            <CategoryIcon
              category={job.category}
              tradeName={job.tradeCategory}
              size={28}
              boxSize={58}
            />
            <View style={styles.heroTextCol}>
              <Text style={styles.companyName}>{company}</Text>
              <Text style={styles.jobTitle}>{title}</Text>
              <View style={styles.badgeRow}>
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryBadgeText}>{categoryLabel}</Text>
                </View>
                <View style={styles.vacanciesBadge}>
                  <Text style={styles.vacanciesText}>
                    {t('common:labels.vacancies', { count: job.vacancies })}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Verified Strip */}
          <View style={styles.verifiedStrip}>
            <ShieldCheck size={16} color="#A7F3D0" />
            <Text style={styles.verifiedStripText}>
              {t('jobs:details.verifiedNote')}
            </Text>
          </View>
        </GradientSurface>

        {/* Salary Highlight */}
        <View style={styles.salaryCard}>
          <View style={styles.salaryIconWrap}>
            <IndianRupee size={22} color={colors.primary.DEFAULT} />
          </View>
          <View>
            <Text style={styles.salaryLabel}>{t('jobs:details.salaryLabel')}</Text>
            <Text style={styles.salaryValue}>
              {formatSalaryRange(
                job,
                t('common:labels.perMonth'),
                t('common:labels.perDay'),
              )}
            </Text>
          </View>
        </View>

        {/* Key Fact Grid */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={styles.infoIcon}>
              <MapPin size={19} color={colors.primary.DEFAULT} />
            </View>
            <View style={styles.infoBody}>
              <Text style={styles.infoLabel}>{t('jobs:details.locationLabel')}</Text>
              <Text style={styles.infoValue}>
                {locationDisplay}
                {job.distanceKm != null
                  ? ` (${job.distanceKm.toFixed(1)} ${t('common:labels.km')})`
                  : ''}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <View style={styles.infoIcon}>
              <Clock size={19} color={colors.primary.DEFAULT} />
            </View>
            <View style={styles.infoBody}>
              <Text style={styles.infoLabel}>{t('jobs:details.hoursLabel')}</Text>
              <Text style={styles.infoValue}>{workingHours || shiftLabel}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <View style={styles.infoIcon}>
              <Briefcase size={19} color={colors.primary.DEFAULT} />
            </View>
            <View style={styles.infoBody}>
              <Text style={styles.infoLabel}>{t('jobs:details.shiftLabel')}</Text>
              <Text style={styles.infoValue}>
                {job.workType ? `${job.workType} • ${shiftLabel}` : shiftLabel}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <View style={styles.infoIcon}>
              <Award size={19} color={colors.primary.DEFAULT} />
            </View>
            <View style={styles.infoBody}>
              <Text style={styles.infoLabel}>
                {t('jobs:details.experienceLabel')}
              </Text>
              <Text style={styles.infoValue}>
                {experience || t('common:labels.notSpecified')}
              </Text>
            </View>
          </View>
        </View>

        {/* Work Description */}
        {description ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>
              {t('jobs:details.descriptionTitle')}
            </Text>
            <Text style={styles.descriptionText}>{description}</Text>
          </View>
        ) : null}

        {/* Facilities & Safety Requirements (PDF 5.3) */}
        {requirements.length > 0 ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>
              {t('jobs:details.requirementsTitle')}
            </Text>
            {requirements.map((req, index) => (
              <View key={index} style={styles.reqItem}>
                <CircleCheck size={17} color={colors.status.successText} />
                <Text style={styles.reqText}>{req}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Employer Contact Details (PDF 5.3) */}
        {job.contactPerson || job.contactPhone || job.contactEmail ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>{t('jobs:details.employerContact')}</Text>
            {job.contactPerson ? (
              <View style={styles.contactRow}>
                <User size={16} color={colors.primary.DEFAULT} />
                <Text style={styles.contactText}>{job.contactPerson}</Text>
              </View>
            ) : null}
            {job.contactPhone ? (
              <TouchableOpacity
                onPress={() => Linking.openURL(`tel:${job.contactPhone}`)}
                style={styles.contactRow}
              >
                <Phone size={16} color={colors.primary.DEFAULT} />
                <Text style={styles.contactLink}>{job.contactPhone}</Text>
              </TouchableOpacity>
            ) : null}
            {job.contactEmail ? (
              <TouchableOpacity
                onPress={() => Linking.openURL(`mailto:${job.contactEmail}`)}
                style={styles.contactRow}
              >
                <Mail size={16} color={colors.primary.DEFAULT} />
                <Text style={styles.contactLink}>{job.contactEmail}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      {/* Fixed Bottom Action Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          onPress={() => toggleSaveJob(job.id)}
          activeOpacity={0.85}
          style={[styles.saveBtn, saved && styles.saveBtnActive]}
        >
          <Bookmark
            size={20}
            color={colors.primary.DEFAULT}
            fill={saved ? colors.primary.DEFAULT : 'transparent'}
          />
          <Text style={styles.saveBtnText}>
            {saved ? t('common:actions.saved') : t('common:actions.saveJob')}
          </Text>
        </TouchableOpacity>

        {isApplied ? (
          <TouchableOpacity
            onPress={() => navigation.navigate('MyApplications')}
            activeOpacity={0.85}
            style={styles.appliedBtn}
          >
            <CircleCheck size={20} color={colors.status.successText} />
            <Text style={styles.appliedBtnText}>
              {existingApp
                ? translateStatus(existingApp.status)
                : t('common:actions.applied')}
            </Text>
          </TouchableOpacity>
        ) : (
          <InteractiveScaleCard
            onPress={() => navigation.navigate('ApplyJob', { jobId: job.id })}
            style={styles.applyBtnWrap}
          >
            <View style={styles.applyBtn}>
              <Text style={styles.applyBtnText}>{t('common:actions.applyNow')}</Text>
            </View>
          </InteractiveScaleCard>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  scrollContainer: {
    flex: 1,
    backgroundColor: colors.background.light,
  },
  headerBookmarkBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 100,
  },
  heroCard: {
    borderRadius: borderRadius['2xl'],
    padding: spacing.md + 2,
    shadowColor: colors.primary.DEFAULT,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  heroTextCol: {
    flex: 1,
  },
  companyName: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: '#DBEAFE',
  },
  jobTitle: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
    marginTop: 4,
    lineHeight: 26,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  categoryBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.lg,
  },
  categoryBadgeText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
  },
  vacanciesBadge: {
    backgroundColor: 'rgba(255,122,0,0.9)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.lg,
  },
  vacanciesText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
  },
  verifiedStrip: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(16,185,129,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(167,243,208,0.4)',
    borderRadius: borderRadius.xl,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  verifiedStripText: {
    flex: 1,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.inverse,
  },
  salaryCard: {
    marginTop: spacing.md,
    backgroundColor: colors.primary.light,
    borderColor: colors.primary.soft,
    borderWidth: 1,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  salaryIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  salaryLabel: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.dark,
  },
  salaryValue: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
    marginTop: 2,
  },
  infoCard: {
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primary.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBody: {
    flex: 1,
  },
  infoLabel: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.muted,
  },
  infoValue: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: 8,
  },
  sectionCard: {
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.secondary,
    lineHeight: 22,
  },
  reqItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  reqText: {
    flex: 1,
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.primary,
    fontWeight: typography.fontWeight.medium,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    flexDirection: 'row',
    gap: 12,
  },
  saveBtn: {
    flex: 1,
    borderRadius: borderRadius.xl,
    borderWidth: 1.5,
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.surface,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveBtnActive: {
    backgroundColor: colors.primary.light,
  },
  saveBtnText: {
    color: colors.primary.DEFAULT,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
  },
  applyBtnWrap: {
    flex: 1.4,
  },
  applyBtn: {
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary.DEFAULT,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  applyBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  appliedBtn: {
    flex: 1.4,
    backgroundColor: colors.status.successBg,
    borderColor: colors.status.successBorder,
    borderWidth: 1.5,
    borderRadius: borderRadius.xl,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  appliedBtnText: {
    color: colors.status.successText,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
  },
  loaderBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background.light,
  },
  errorText: {
    color: colors.status.dangerText,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.semibold,
    textAlign: 'center',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  contactText: {
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.primary,
    fontWeight: typography.fontWeight.medium,
  },
  contactLink: {
    fontSize: typography.fontSize.sm + 1,
    color: colors.primary.DEFAULT,
    fontWeight: typography.fontWeight.bold,
  },
});
