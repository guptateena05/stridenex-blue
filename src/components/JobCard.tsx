import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Bookmark,
  CircleCheck,
  Clock,
  IndianRupee,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react-native';
import { JobListing } from '@/types';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { useApp } from '@/context/AppContext';
import {
  formatLocalizedNumber,
  i18n,
  translateCategory,
  translateShift,
} from '@/localization';
import { CategoryIcon } from './CategoryIcon';
import { InteractiveScaleCard } from './VisualKit';

interface JobCardProps {
  job: JobListing;
  onPress: () => void;
  compact?: boolean;
}

export const formatSalaryRange = (
  job: JobListing,
  perMonthText: string,
  perDayText: string,
): string => {
  if (job.salaryMin <= 0 && job.salaryMax <= 0) {
    return i18n.t('common:labels.asPerCompanyNorms');
  }
  const suffix = job.salaryPeriod === 'day' ? perDayText : perMonthText;
  if (job.salaryMin === job.salaryMax || job.salaryMin <= 0) {
    const val = (job.salaryMax || job.salaryMin).toLocaleString('en-IN');
    return `₹${val} ${suffix}`;
  }
  const min = job.salaryMin.toLocaleString('en-IN');
  const max = job.salaryMax.toLocaleString('en-IN');
  return `₹${min} - ₹${max} ${suffix}`;
};

export const JobCard: React.FC<JobCardProps> = ({
  job,
  onPress,
  compact = false,
}) => {
  const {
    t,
  } = useTranslation(['common', 'jobs']);
  const { language, userProfile, isJobSaved, toggleSaveJob, hasAppliedToJob } =
    useApp();
  const saved = isJobSaved(job.id) || Boolean(job.isSaved);
  const applied = hasAppliedToJob(job.id) || Boolean(job.isApplied);

  const expectedMonthly =
    userProfile.expectedSalary > 0
      ? userProfile.expectedPayUnit === 'Per Day'
        ? userProfile.expectedSalary * 26
        : userProfile.expectedSalary
      : 0;
  const rawMax = job.salaryMax || job.salaryMin;
  const jobMonthly = job.salaryPeriod === 'day' ? rawMax * 26 : rawMax;
  const matchesUserPay =
    expectedMonthly > 0 && jobMonthly > 0 && jobMonthly >= expectedMonthly;

  const title = job.titleEn || job.titleHi;
  const company = job.companyEn || job.companyHi;
  const area = job.areaEn || job.areaHi;
  const cityLabel = job.city || '';
  const categoryLabel =
    translateCategory(job.tradeCategory) || translateCategory(job.category);
  const shiftLabel = translateShift(job.shift);
  const experience = job.experienceEn || job.experienceHi;
  const locationText =
    area && cityLabel && area.toLowerCase() !== cityLabel.toLowerCase()
      ? area.toLowerCase().includes(cityLabel.toLowerCase())
        ? area
        : `${area}, ${cityLabel}`
      : area || cityLabel;

  const postedLabel =
    job.postedDaysAgo === 0
      ? t('labels.today')
      : job.postedDaysAgo === 1
      ? t('labels.yesterday')
      : `${formatLocalizedNumber(job.postedDaysAgo, language)} ${t('labels.daysAgo')}`;

  return (
    <InteractiveScaleCard
      onPress={onPress}
      style={[styles.card, compact && styles.compactCard]}
    >
      <View style={styles.topRow}>
        <CategoryIcon
          category={job.category}
          tradeName={job.tradeCategory}
          size={22}
          boxSize={48}
        />

        <View style={styles.headerMeta}>
          <View style={styles.companyRow}>
            <Text style={styles.companyName} numberOfLines={1}>
              {company}
            </Text>
            {job.verified && (
              <View style={styles.verifiedBadge}>
                <ShieldCheck size={12} color={colors.status.successText} />
                <Text style={styles.verifiedText}>{t('labels.verified')}</Text>
              </View>
            )}
          </View>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => toggleSaveJob(job.id)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={[styles.bookmarkBtn, saved && styles.bookmarkBtnActive]}
          accessibilityLabel={saved ? t('actions.saved') : t('actions.saveJob')}
        >
          <Bookmark
            size={18}
            color={saved ? colors.primary.DEFAULT : colors.text.muted}
            fill={saved ? colors.primary.DEFAULT : 'transparent'}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.salaryBox}>
        <View style={styles.salaryLeft}>
          <View style={styles.rupeeHalo}>
            <IndianRupee size={13} color={colors.primary.DEFAULT} />
          </View>
          <Text
            style={[styles.salaryText, compact && styles.salaryTextCompact]}
          >
            {formatSalaryRange(job, t('labels.perMonth'), t('labels.perDay'))}
          </Text>
        </View>
        <View style={styles.postedPill}>
          <Text style={styles.postedText}>{postedLabel}</Text>
        </View>
      </View>

      <View style={styles.detailsRow}>
        <View style={styles.detailChip}>
          <MapPin size={13} color={colors.primary.DEFAULT} />
          <Text style={styles.detailChipText} numberOfLines={1}>
            {locationText || '—'}
            {job.distanceKm != null
              ? ` (${job.distanceKm.toFixed(1)} ${t('labels.km')})`
              : ''}
          </Text>
        </View>
        <View style={styles.detailChip}>
          <Clock size={13} color={colors.accent.DEFAULT} />
          <Text style={styles.detailChipText} numberOfLines={1}>
            {job.workType ? `${job.workType} • ${shiftLabel}` : shiftLabel}
          </Text>
        </View>
      </View>

      <View style={styles.footerRow}>
        <View style={styles.tagRow}>
          <View style={styles.categoryTag}>
            <Text style={styles.categoryTagText}>{categoryLabel}</Text>
          </View>
          {experience?.trim() ? (
            <View style={styles.expTag}>
              <Text style={styles.expTagText}>{experience.trim()}</Text>
            </View>
          ) : null}
          {matchesUserPay ? (
            <View style={styles.payMatchTag}>
              <Sparkles size={11} color={colors.status.successText} />
              <Text style={styles.payMatchTagText}>
                {t('jobs:findJobs.salaryMatchBadge')}
              </Text>
            </View>
          ) : null}
        </View>

        {applied ? (
          <View style={styles.appliedPill}>
            <CircleCheck size={14} color={colors.status.successText} />
            <Text style={styles.appliedPillText}>{t('actions.applied')}</Text>
          </View>
        ) : (
          <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.85}
            style={styles.applyPill}
          >
            <Text style={styles.applyPillText}>{t('actions.applyNow')}</Text>
            <ArrowRight size={13} color={colors.text.inverse} />
          </TouchableOpacity>
        )}
      </View>
    </InteractiveScaleCard>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 3.5,
    borderLeftColor: colors.primary.DEFAULT,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
    marginBottom: spacing.sm + 4,
  },
  compactCard: {
    width: 312,
    marginRight: spacing.sm + 4,
    marginBottom: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerMeta: {
    flex: 1,
  },
  companyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  companyName: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.secondary,
    maxWidth: '72%',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.status.successBg,
    borderRadius: borderRadius.full,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: typography.fontWeight.bold,
    color: colors.status.successText,
  },
  title: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    lineHeight: 22,
  },
  bookmarkBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.light,
  },
  bookmarkBtnActive: {
    backgroundColor: colors.primary.light,
  },
  salaryBox: {
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: borderRadius.xl,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 8,
    rowGap: 4,
  },
  salaryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  rupeeHalo: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primary.soft,
  },
  salaryText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
    flexShrink: 1,
  },
  salaryTextCompact: {
    fontSize: typography.fontSize.sm + 1,
  },
  postedPill: {
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  postedText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.semibold,
    color: colors.primary.dark,
    flexShrink: 0,
  },
  detailsRow: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  detailChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '100%',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#EEF2F6',
    borderRadius: borderRadius.full,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  detailChipText: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    fontWeight: typography.fontWeight.medium,
  },
  footerRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  categoryTag: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: borderRadius.md,
  },
  categoryTagText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
  },
  expTag: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.md,
  },
  expTagText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.secondary,
  },
  payMatchTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.status.successBg,
    borderWidth: 1,
    borderColor: colors.status.successBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.md,
  },
  payMatchTagText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.status.successText,
  },
  applyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary.DEFAULT,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: borderRadius.xl,
    shadowColor: colors.primary.DEFAULT,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  applyPillText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
  },
  appliedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.status.successBg,
    borderColor: colors.status.successBorder,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: borderRadius.xl,
  },
  appliedPillText: {
    color: colors.status.successText,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
  },
});
