import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Calendar,
  ChevronRight,
  FileText,
  MapPin,
} from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import { ApplicationStatus, CityName } from '@/types';
import { useApp } from '@/context/AppContext';
import { CITY_LABELS, STATUS_LABELS } from '@/i18n/translations';
import { CategoryIcon } from '@/components/CategoryIcon';
import { formatSalaryRange } from '@/components/JobCard';
import { ScreenHeader } from '@/components/ScreenHeader';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'MyApplications'>;

const getStatusStyle = (status: ApplicationStatus) => {
  switch (status) {
    case 'hired':
      return {
        bg: colors.status.successBg,
        text: colors.status.successText,
        border: colors.status.successBorder,
      };
    case 'shortlisted':
    case 'interview':
      return {
        bg: colors.status.purpleBg,
        text: colors.status.purpleText,
        border: colors.status.purpleBorder,
      };
    case 'reviewing':
      return {
        bg: colors.status.warningBg,
        text: colors.status.warningText,
        border: colors.status.warningBorder,
      };
    default:
      return {
        bg: colors.status.infoBg,
        text: colors.status.infoText,
        border: colors.status.infoBorder,
      };
  }
};

export const MyApplicationsScreen: React.FC<Props> = ({ navigation }) => {
  const { language, t, jobs, applications } = useApp();
  const [filter, setFilter] = useState<'all' | ApplicationStatus>('all');

  const items = useMemo(() => {
    return applications
      .filter(a => filter === 'all' || a.status === filter)
      .map(app => ({
        app,
        job: jobs.find(j => j.id === app.jobId),
      }))
      .filter(pair => Boolean(pair.job));
  }, [applications, jobs, filter]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={`${t.myApplications.title} (${applications.length})`}
        onBack={() => navigation.goBack()}
      />

      {/* Status Filter Pills */}
      <View style={styles.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {(
            ['all', 'applied', 'shortlisted', 'hired'] as const
          ).map(key => {
            const active = filter === key;
            const label =
              key === 'all' ? t.common.all : STATUS_LABELS[language][key];
            return (
              <TouchableOpacity
                key={key}
                onPress={() => setFilter(key)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    active && styles.filterPillTextActive,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {items.length > 0 ? (
          items.map(({ app, job }) => {
            if (!job) return null;
            const badge = getStatusStyle(app.status);
            const title = language === 'hi' ? job.titleHi : job.titleEn;
            const company = language === 'hi' ? job.companyHi : job.companyEn;
            const area = language === 'hi' ? job.areaHi : job.areaEn;
            const cityLabel =
              CITY_LABELS[language][job.city as CityName] || job.city;

            return (
              <Pressable
                key={app.id}
                onPress={() =>
                  navigation.navigate('JobDetails', { jobId: job.id })
                }
                style={({ pressed }) => [
                  styles.card,
                  pressed && styles.cardPressed,
                ]}
              >
                <View style={styles.topRow}>
                  <CategoryIcon category={job.category} size={22} boxSize={44} />
                  <View style={styles.topBody}>
                    <View style={styles.refRow}>
                      <Text style={styles.refText}>{app.id}</Text>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: badge.bg,
                            borderColor: badge.border,
                          },
                        ]}
                      >
                        <Text
                          style={[styles.statusText, { color: badge.text }]}
                        >
                          {STATUS_LABELS[language][app.status]}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.jobTitle}>{title}</Text>
                    <Text style={styles.companyName}>{company}</Text>
                  </View>
                </View>

                <View style={styles.metaStrip}>
                  <View style={styles.metaItem}>
                    <MapPin size={14} color={colors.primary.DEFAULT} />
                    <Text style={styles.metaText}>
                      {area}, {cityLabel}
                    </Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Calendar size={14} color={colors.text.muted} />
                    <Text style={styles.metaText}>
                      {t.myApplications.appliedOn}: {app.appliedAt}
                    </Text>
                  </View>
                </View>

                <View style={styles.footerRow}>
                  <Text style={styles.salaryText}>
                    {formatSalaryRange(job, t.common.perMonth, t.common.perDay)}
                  </Text>
                  <View style={styles.viewBtn}>
                    <Text style={styles.viewBtnText}>
                      {t.common.viewDetails}
                    </Text>
                    <ChevronRight size={15} color={colors.primary.DEFAULT} />
                  </View>
                </View>
              </Pressable>
            );
          })
        ) : (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIcon}>
              <FileText size={34} color={colors.primary.DEFAULT} />
            </View>
            <Text style={styles.emptyTitle}>{t.myApplications.emptyTitle}</Text>
            <Text style={styles.emptySub}>{t.myApplications.emptySub}</Text>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('MainTabs', {
                  screen: 'FindJobsTab',
                } as never)
              }
              style={styles.browseBtn}
            >
              <Text style={styles.browseBtnText}>
                {t.myApplications.browseBtn}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.background.light,
  },
  filterBar: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 10,
  },
  filterScroll: {
    paddingHorizontal: spacing.md,
    gap: 8,
  },
  filterPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
  },
  filterPillActive: {
    backgroundColor: colors.primary.DEFAULT,
  },
  filterPillText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
  },
  filterPillTextActive: {
    color: colors.text.inverse,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  cardPressed: {
    opacity: 0.94,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  topBody: {
    flex: 1,
  },
  refRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  refText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.muted,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
  },
  jobTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  companyName: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    marginTop: 2,
  },
  metaStrip: {
    marginTop: 10,
    gap: 5,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
  },
  footerRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  salaryText: {
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  viewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewBtnText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  emptyBox: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: colors.primary.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  emptySub: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  browseBtn: {
    backgroundColor: colors.primary.DEFAULT,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: borderRadius.xl,
  },
  browseBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
  },
});
