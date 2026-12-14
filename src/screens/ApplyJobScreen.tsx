import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CircleCheck, Send } from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import { CityName, JobApplication } from '@/types';
import { useApp } from '@/context/AppContext';
import { useResolvedGpsLabel } from '@/hooks/useResolvedGpsLabel';
import { CATEGORY_LABELS, CITY_LABELS } from '@/i18n/translations';
import { CategoryIcon } from '@/components/CategoryIcon';
import { formatSalaryRange } from '@/components/JobCard';
import { ScreenHeader } from '@/components/ScreenHeader';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'ApplyJob'>;

export const ApplyJobScreen: React.FC<Props> = ({ navigation, route }) => {
  const { language, t, jobs, userProfile, submitJobApplication } = useApp();
  const gpsLocationLabel = useResolvedGpsLabel(
    userProfile.locationMode,
    userProfile.latitude,
    userProfile.longitude,
    userProfile.areaLocality,
  );
  const job = jobs.find(j => j.id === route.params.jobId) || jobs[0];

  const [availability, setAvailability] =
    useState<JobApplication['availability']>('immediate');
  const [note, setNote] = useState('');

  const jobTitle = language === 'hi' ? job.titleHi : job.titleEn;
  const company = language === 'hi' ? job.companyHi : job.companyEn;

  const handleSubmit = () => {
    const app = submitJobApplication(job.id, availability, note);
    navigation.replace('ApplicationSuccess', {
      applicationId: app.id,
      jobId: job.id,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={t.applyJob.title}
        onBack={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Selected Job Summary */}
          <View style={styles.jobSummaryCard}>
            <CategoryIcon category={job.category} size={24} boxSize={48} />
            <View style={styles.jobSummaryBody}>
              <Text style={styles.company}>{company}</Text>
              <Text style={styles.title}>{jobTitle}</Text>
              <Text style={styles.salary}>
                {formatSalaryRange(job, t.common.perMonth, t.common.perDay)}
              </Text>
            </View>
          </View>

          {/* Pre-filled Worker Details */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t.applyJob.applicantCard}</Text>

            <View style={styles.detailLine}>
              <Text style={styles.detailLabel}>{t.applyJob.fullName}</Text>
              <Text style={styles.detailVal}>
                {userProfile.firstName} {userProfile.lastName}
              </Text>
            </View>

            <View style={styles.detailLine}>
              <Text style={styles.detailLabel}>{t.applyJob.mobile}</Text>
              <Text style={styles.detailVal}>+91 {userProfile.mobile}</Text>
            </View>

            <View style={styles.detailLine}>
              <Text style={styles.detailLabel}>{t.applyJob.city}</Text>
              <Text style={styles.detailVal}>
                {gpsLocationLabel ||
                  CITY_LABELS[language][userProfile.city as CityName] ||
                  userProfile.city}
              </Text>
            </View>

            <View style={[styles.detailLine, styles.detailLineLast]}>
              <Text style={styles.detailLabel}>{t.applyJob.skill}</Text>
              <Text style={styles.detailVal}>
                {userProfile.primaryTrade ||
                  CATEGORY_LABELS[language][userProfile.skill]}
              </Text>
            </View>
          </View>

          {/* Joining Availability */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t.applyJob.availabilityTitle}</Text>
            {(
              [
                { id: 'immediate', label: t.applyJob.availImmediate },
                { id: 'threeDays', label: t.applyJob.availThreeDays },
                { id: 'nextWeek', label: t.applyJob.availNextWeek },
              ] as const
            ).map(option => {
              const selected = availability === option.id;
              return (
                <TouchableOpacity
                  key={option.id}
                  onPress={() => setAvailability(option.id)}
                  activeOpacity={0.85}
                  style={[
                    styles.radioRow,
                    selected && styles.radioRowSelected,
                  ]}
                >
                  <CircleCheck
                    size={20}
                    color={
                      selected ? colors.primary.DEFAULT : colors.text.muted
                    }
                  />
                  <Text
                    style={[
                      styles.radioText,
                      selected && styles.radioTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Note Input */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t.applyJob.noteTitle}</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={t.applyJob.notePh}
              placeholderTextColor={colors.text.muted}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              style={styles.noteInput}
            />
          </View>

          <TouchableOpacity
            onPress={handleSubmit}
            activeOpacity={0.88}
            style={styles.submitBtn}
          >
            <Send size={19} color={colors.text.inverse} />
            <Text style={styles.submitBtnText}>{t.applyJob.submitBtn}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  flex: {
    flex: 1,
    backgroundColor: colors.background.light,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  jobSummaryCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: spacing.md,
  },
  jobSummaryBody: {
    flex: 1,
  },
  company: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.secondary,
  },
  title: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginTop: 2,
  },
  salary: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
    marginTop: 4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  cardTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginBottom: 12,
  },
  detailLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  detailLineLast: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  detailLabel: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
  },
  detailVal: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 8,
    backgroundColor: '#F8FAFC',
  },
  radioRowSelected: {
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.primary.light,
  },
  radioText: {
    flex: 1,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
  },
  radioTextSelected: {
    color: colors.primary.dark,
  },
  noteInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    padding: 12,
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.primary,
    minHeight: 88,
  },
  submitBtn: {
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 4,
  },
  submitBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
});
