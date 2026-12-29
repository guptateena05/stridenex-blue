import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  CheckSquare,
  CircleCheck,
  FileText,
  Send,
  Square,
} from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import {
  ApplyToJobDocumentInput,
  FileUploadAsset,
  WorkerDocumentRow,
} from '@/types';
import { useApp } from '@/context/AppContext';
import { useResolvedGpsLabel } from '@/hooks/useResolvedGpsLabel';
import {
  translateCategory,
  translateDocType,
} from '@/localization';
import { pickUploadAsset } from '@/utils/filePicker';
import { AppAlert } from '@/utils/appAlert';
import { CategoryIcon } from '@/components/CategoryIcon';
import { FilePickerField } from '@/components/FilePickerField';
import { formatSalaryRange } from '@/components/JobCard';
import { ScreenHeader } from '@/components/ScreenHeader';
import { JobListing } from '@/types';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'ApplyJob'>;

type AvailabilityPreset = 'immediate' | 'threeDays' | 'nextWeek';

const DOC_TYPES: WorkerDocumentRow['document_type'][] = [
  'ID Proof',
  'ITI Certificate',
  'Police Verification',
  'Driving / Forklift License',
  'Other',
];

function addDaysIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const ApplyJobScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation(['jobs', 'profile', 'common']);
  const {
    jobs,
    recommendedJobs,
    savedJobs,
    userProfile,
    fetchJobDetail,
    submitJobApplication,
    uploadPrivateFile,
  } = useApp();

  const gpsLocationLabel = useResolvedGpsLabel(
    userProfile.locationMode,
    userProfile.latitude,
    userProfile.longitude,
    userProfile.areaLocality,
  );

  const requestedJobId = route.params?.jobId;
  const cachedJob = useMemo(
    () =>
      requestedJobId
        ? jobs.find(j => j.id === requestedJobId) ||
          recommendedJobs.find(j => j.id === requestedJobId) ||
          savedJobs.find(j => j.id === requestedJobId)
        : undefined,
    [jobs, recommendedJobs, savedJobs, requestedJobId],
  );
  const [fetchedJob, setFetchedJob] = useState<JobListing | null>(null);
  const [loadingJob, setLoadingJob] = useState<boolean>(
    () => Boolean(requestedJobId) && !cachedJob,
  );
  const [jobError, setJobError] = useState<string | null>(() =>
    requestedJobId ? null : t('jobs:apply.jobNotFound'),
  );

  const job = cachedJob || fetchedJob;

  useEffect(() => {
    if (!requestedJobId) {
      setLoadingJob(false);
      setJobError(t('jobs:apply.jobNotFound'));
      return;
    }
    if (cachedJob) {
      setLoadingJob(false);
      setJobError(null);
      return;
    }
    let active = true;
    setLoadingJob(true);
    setJobError(null);
    fetchJobDetail(requestedJobId)
      .then(detail => {
        if (active) {
          setFetchedJob(detail);
        }
      })
      .catch(err => {
        if (active) {
          setJobError(
            err instanceof Error
              ? err.message
              : t('jobs:details.notFound'),
          );
        }
      })
      .finally(() => {
        if (active) setLoadingJob(false);
      });
    return () => {
      active = false;
    };
  }, [cachedJob, fetchJobDetail, requestedJobId, t]);

  const [availability, setAvailability] =
    useState<AvailabilityPreset>('immediate');
  const [availableFrom, setAvailableFrom] = useState(() => addDaysIso(0));
  const [expectedPay, setExpectedPay] = useState(() =>
    userProfile.expectedSalary > 0
      ? String(Math.round(userProfile.expectedSalary))
      : job?.salaryMin && job.salaryMin > 0
      ? String(Math.round(job.salaryMin))
      : '',
  );
  useEffect(() => {
    if (!expectedPay && job?.salaryMin && job.salaryMin > 0) {
      setExpectedPay(String(Math.round(job.salaryMin)));
    }
  }, [expectedPay, job?.salaryMin]);
  const [selectedLockerIds, setSelectedLockerIds] = useState<string[]>([]);
  const [extraDocType, setExtraDocType] =
    useState<WorkerDocumentRow['document_type']>('ID Proof');
  const [extraDocNumber, setExtraDocNumber] = useState('');
  const [extraDocAsset, setExtraDocAsset] = useState<FileUploadAsset | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);

  if (loadingJob && !job) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScreenHeader
          title={t('jobs:apply.title')}
          onBack={() => navigation.goBack()}
        />
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
        </View>
      </SafeAreaView>
    );
  }

  if (!job || jobError) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScreenHeader
          title={t('jobs:apply.title')}
          onBack={() => navigation.goBack()}
        />
        <View style={styles.centerBox}>
          <AlertCircle size={36} color={colors.text.muted} />
          <Text style={[styles.emptyDocText, styles.errorTextCenter]}>
            {jobError || t('jobs:apply.jobNotFound')}
          </Text>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.goBackBtn}
            activeOpacity={0.85}
          >
            <Text style={styles.goBackBtnText}>{t('common:actions.goBack')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const jobTitle = job.titleEn || job.titleHi;
  const company = job.companyEn || job.companyHi;
  const lockerDocs = userProfile.documents || [];

  const handleSelectAvailability = (preset: AvailabilityPreset) => {
    setAvailability(preset);
    if (preset === 'immediate') setAvailableFrom(addDaysIso(0));
    else if (preset === 'threeDays') setAvailableFrom(addDaysIso(3));
    else setAvailableFrom(addDaysIso(7));
  };

  const toggleLockerDoc = (docId: string) => {
    setSelectedLockerIds(prev =>
      prev.includes(docId) ? prev.filter(id => id !== docId) : [...prev, docId],
    );
  };

  const handlePickExtraDoc = async () => {
    try {
      const asset = await pickUploadAsset('document');
      if (asset) setExtraDocAsset(asset);
    } catch (err) {
      AppAlert.alert(
        t('jobs:apply.extraDocsTitle'),
        err instanceof Error ? err.message : t('profile:edit.errDocPick'),
      );
    }
  };

  const performSubmit = async () => {
    if (submitting) return;
    const trimmedDate = availableFrom.trim();

    setSubmitting(true);
    try {
      const newDocs: ApplyToJobDocumentInput[] = [];
      if (extraDocAsset) {
        const uploadedUrl = await uploadPrivateFile(extraDocAsset);
        newDocs.push({
          document_type: extraDocType,
          masked_number: extraDocNumber.trim() || undefined,
          document_file: uploadedUrl,
        });
      }

      const numericPay = Number(expectedPay.replace(/[^0-9.]/g, ''));
      const app = await submitJobApplication({
        job_profile: job.id,
        expected_pay:
          Number.isFinite(numericPay) && numericPay > 0
            ? numericPay
            : undefined,
        available_from: trimmedDate || undefined,
        resume: userProfile.resumeUrl || undefined,
        locker_document_ids:
          selectedLockerIds.length > 0 ? selectedLockerIds : undefined,
        documents: newDocs.length > 0 ? newDocs : undefined,
      });

      navigation.replace('ApplicationSuccess', {
        applicationId: app.id,
        jobId: job.id,
        jobTitle,
        companyName: company,
      });
    } catch (err) {
      AppAlert.alert(
        t('jobs:apply.title'),
        err instanceof Error ? err.message : t('jobs:apply.errSubmitFailed'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    const trimmedDate = availableFrom.trim();
    if (trimmedDate && !/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
      AppAlert.alert(
        t('jobs:apply.title'),
        t('jobs:apply.errDateFormat'),
      );
      return;
    }

    if (selectedLockerIds.length === 0 && !extraDocAsset) {
      AppAlert.alert(
        t('jobs:apply.noDocsConfirmTitle'),
        t('jobs:apply.noDocsConfirmMsg'),
        [
          { text: t('common:actions.cancel'), style: 'cancel' },
          {
            text: t('jobs:apply.submitWithoutDocs'),
            onPress: () => {
              performSubmit().catch(() => {});
            },
          },
        ],
      );
      return;
    }

    await performSubmit();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={t('jobs:apply.title')}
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
            <CategoryIcon
              category={job.category}
              tradeName={job.tradeCategory}
              size={24}
              boxSize={48}
            />
            <View style={styles.jobSummaryBody}>
              <Text style={styles.company}>{company}</Text>
              <Text style={styles.title}>{jobTitle}</Text>
              <Text style={styles.salary}>
                {formatSalaryRange(
                  job,
                  t('common:labels.perMonth'),
                  t('common:labels.perDay'),
                )}
              </Text>
            </View>
          </View>

          {/* Pre-filled Worker Details */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('jobs:apply.workerHeader')}</Text>

            <View style={styles.detailLine}>
              <Text style={styles.detailLabel}>{t('jobs:apply.fullNameLabel')}</Text>
              <Text style={styles.detailVal}>
                {userProfile.firstName} {userProfile.lastName}
              </Text>
            </View>

            <View style={styles.detailLine}>
              <Text style={styles.detailLabel}>{t('jobs:apply.phoneLabel')}</Text>
              <Text style={styles.detailVal}>+91 {userProfile.mobile}</Text>
            </View>

            <View style={styles.detailLine}>
              <Text style={styles.detailLabel}>{t('jobs:apply.cityLabel')}</Text>
              <Text style={styles.detailVal}>
                {gpsLocationLabel || userProfile.city || '—'}
              </Text>
            </View>

            <View style={[styles.detailLine, styles.detailLineLast]}>
              <Text style={styles.detailLabel}>{t('jobs:apply.tradeLabel')}</Text>
              <Text style={styles.detailVal}>
                {userProfile.primaryTrade || translateCategory(userProfile.skill)}
              </Text>
            </View>
          </View>

          {/* Pay & Start Date */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('jobs:apply.availabilityTitle')}</Text>
            {(
              [
                { id: 'immediate', label: t('jobs:apply.availImmediate') },
                { id: 'threeDays', label: t('jobs:apply.availThreeDays') },
                { id: 'nextWeek', label: t('jobs:apply.availNextWeek') },
              ] as const
            ).map(option => {
              const selected = availability === option.id;
              return (
                <TouchableOpacity
                  key={option.id}
                  onPress={() => handleSelectAvailability(option.id)}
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

            <Text style={styles.fieldLabel}>
              {t('jobs:apply.availableFromLabel')}
            </Text>
            <TextInput
              value={availableFrom}
              onChangeText={setAvailableFrom}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.text.muted}
              style={styles.textInput}
            />

            <Text style={styles.fieldLabel}>{t('jobs:apply.expectedPayLabel')}</Text>
            <TextInput
              value={expectedPay}
              onChangeText={setExpectedPay}
              placeholder="28000"
              placeholderTextColor={colors.text.muted}
              keyboardType="numeric"
              style={styles.textInput}
            />
          </View>

          {/* Document Locker Selection */}
          <View style={styles.card}>
            <View style={styles.lockerHeaderRow}>
              <Text style={[styles.cardTitle, styles.lockerTitleFlex]}>
                {t('jobs:apply.docsSectionTitle')}
              </Text>
              {lockerDocs.length > 0 ? (
                <View style={styles.lockerBulkActions}>
                  <TouchableOpacity
                    onPress={() =>
                      setSelectedLockerIds(
                        lockerDocs
                          .map(d => d.name)
                          .filter((id): id is string => Boolean(id)),
                      )
                    }
                    style={styles.lockerBulkBtn}
                  >
                    <Text style={styles.lockerBulkBtnText}>
                      {t('jobs:apply.selectAllDocs')}
                    </Text>
                  </TouchableOpacity>
                  {selectedLockerIds.length > 0 ? (
                    <TouchableOpacity
                      onPress={() => setSelectedLockerIds([])}
                      style={styles.lockerBulkBtn}
                    >
                      <Text style={styles.lockerBulkBtnTextMuted}>
                        {t('jobs:apply.clearAllDocs')}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : null}
            </View>
            <Text style={styles.cardSub}>{t('jobs:apply.docsSectionHint')}</Text>
            {lockerDocs.length > 0 ? (
              lockerDocs.map((doc, idx) => {
                const docId = doc.name;
                const checked = docId
                  ? selectedLockerIds.includes(docId)
                  : false;
                return (
                  <TouchableOpacity
                    key={docId || `${doc.document_type}-${idx}`}
                    disabled={!docId}
                    onPress={() => docId && toggleLockerDoc(docId)}
                    activeOpacity={0.8}
                    style={[styles.docRow, checked && styles.docRowSelected]}
                  >
                    {checked ? (
                      <CheckSquare size={20} color={colors.primary.DEFAULT} />
                    ) : (
                      <Square size={20} color={colors.text.muted} />
                    )}
                    <FileText size={17} color={colors.primary.DEFAULT} />
                    <View style={styles.docTextCol}>
                      <Text style={styles.docTypeText}>
                        {translateDocType(doc.document_type)}
                      </Text>
                      {doc.masked_number ? (
                        <Text style={styles.docNumText}>
                          {doc.masked_number}
                        </Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })
            ) : (
              <Text style={styles.emptyDocText}>{t('jobs:apply.noDocsInLocker')}</Text>
            )}
          </View>

          {/* Optional Extra Document Attachment */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('jobs:apply.extraDocsTitle')}</Text>

            <View style={styles.chipWrap}>
              {DOC_TYPES.map(dt => {
                const active = extraDocType === dt;
                return (
                  <TouchableOpacity
                    key={dt}
                    onPress={() => setExtraDocType(dt)}
                    activeOpacity={0.8}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {translateDocType(dt)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TextInput
              value={extraDocNumber}
              onChangeText={setExtraDocNumber}
              placeholder={t('profile:edit.docNumberPh')}
              placeholderTextColor={colors.text.muted}
              style={styles.textInput}
            />

            <FilePickerField
              fileName={extraDocAsset?.name}
              placeholder={t('jobs:apply.addExtraDocBtn')}
              onPick={handlePickExtraDoc}
              onClear={() => setExtraDocAsset(null)}
              containerStyle={styles.pickerWrap}
            />
          </View>

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.88}
            style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={colors.text.inverse} />
            ) : (
              <Send size={19} color={colors.text.inverse} />
            )}
            <Text style={styles.submitBtnText}>
              {submitting
                ? t('jobs:apply.submittingBtn')
                : t('jobs:apply.submitBtn')}
            </Text>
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
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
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
    marginBottom: 8,
  },
  cardSub: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    marginBottom: 10,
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
    paddingVertical: 12,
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
  fieldLabel: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
    marginTop: 8,
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.primary,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#F8FAFC',
    borderRadius: borderRadius.xl,
    padding: 12,
    marginBottom: 8,
  },
  docRowSelected: {
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.primary.light,
  },
  docTextCol: {
    flex: 1,
  },
  docTypeText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  docNumText: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    marginTop: 2,
  },
  emptyDocText: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  chipText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.secondary,
  },
  chipTextActive: {
    color: colors.text.inverse,
  },
  pickerWrap: {
    marginTop: 10,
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
  submitBtnDisabled: {
    opacity: 0.65,
  },
  submitBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  errorTextCenter: {
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 14,
  },
  goBackBtn: {
    backgroundColor: colors.primary.DEFAULT,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: borderRadius.xl,
  },
  goBackBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },
  lockerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  lockerTitleFlex: {
    flex: 1,
    marginBottom: 0,
  },
  lockerBulkActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lockerBulkBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  lockerBulkBtnText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  lockerBulkBtnTextMuted: {
    fontSize: 11,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.secondary,
  },
});
