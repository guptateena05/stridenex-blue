import React, { useEffect, useState } from 'react';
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
import { CircleCheck, Search, Upload } from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import { CityOption, PayUnit, WorkerDocumentRow } from '@/types';
import { useApp } from '@/context/AppContext';
import {
  PAY_UNIT_LABELS,
  SHIFT_LABELS,
} from '@/i18n/translations';
import { getCities, isAllowedProfileFileExtension } from '@/api/blueApi';
import { ScreenHeader } from '@/components/ScreenHeader';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'EditProfile'>;

const DOC_TYPES: WorkerDocumentRow['document_type'][] = [
  'ID Proof',
  'ITI Certificate',
  'Police Verification',
  'Driving / Forklift License',
  'Other',
];

export const EditProfileScreen: React.FC<Props> = ({ navigation }) => {
  const {
    language,
    t,
    userProfile,
    tradeCategories,
    tradeCategoriesLoading,
    saveRemoteProfile,
    saveRemoteLocation,
    uploadDocumentToLocker,
  } = useApp();

  const [firstName, setFirstName] = useState(userProfile.firstName);
  const [lastName, setLastName] = useState(userProfile.lastName);
  const [primaryTrade, setPrimaryTrade] = useState(
    userProfile.primaryTrade || '',
  );
  const [headline, setHeadline] = useState(userProfile.headline || '');
  const [yearsExp, setYearsExp] = useState(
    String(userProfile.yearsOfExperience || 3),
  );
  const [expectedSalary, setExpectedSalary] = useState(
    String(userProfile.expectedSalary || 22000),
  );
  const [payUnit, setPayUnit] = useState<PayUnit>(
    userProfile.expectedPayUnit || 'Per Month',
  );
  const [preferredShift, setPreferredShift] = useState<
    'Day Shift' | 'Night Shift' | 'Rotational Shift'
  >(userProfile.preferredShift || 'Day Shift');
  const [skillsInput, setSkillsInput] = useState(
    language === 'hi' ? userProfile.skillsListHi : userProfile.skillsListEn,
  );

  const [cityQuery, setCityQuery] = useState('');
  const [cityOptions, setCityOptions] = useState<CityOption[]>([]);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [city, setCity] = useState(userProfile.city || 'Pune');
  const [areaLocality, setAreaLocality] = useState(
    userProfile.areaLocality || '',
  );
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(
    userProfile.profilePhoto || '',
  );
  const [resumeUrl, setResumeUrl] = useState(userProfile.resumeUrl || '');

  // Document Locker upload state
  const [docType, setDocType] =
    useState<WorkerDocumentRow['document_type']>('ID Proof');
  const [docNumber, setDocNumber] = useState('');
  const [docFileUrl, setDocFileUrl] = useState('');

  const [saving, setSaving] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setCitiesLoading(true);
      getCities(cityQuery, 20)
        .then(list => {
          if (active) setCityOptions(list);
        })
        .catch(() => {
          if (active) setCityOptions([]);
        })
        .finally(() => {
          if (active) setCitiesLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [cityQuery]);

  const tradeList = tradeCategories.map(item => item.trade_name || item.name);

  const handleSave = async () => {
    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    if (!cleanFirst) {
      setErrorMsg(t.signup.errFirstName);
      return;
    }

    const cleanPhotoUrl = profilePhotoUrl.trim();
    const cleanResumeUrl = resumeUrl.trim();
    if (cleanPhotoUrl && !isAllowedProfileFileExtension(cleanPhotoUrl)) {
      setErrorMsg(
        'Profile photo must be .pdf, .jpg, .jpeg, .png, .doc, or .docx',
      );
      return;
    }
    if (cleanResumeUrl && !isAllowedProfileFileExtension(cleanResumeUrl)) {
      setErrorMsg('Resume must be .pdf, .jpg, .jpeg, .png, .doc, or .docx');
      return;
    }

    setErrorMsg(null);
    setSavedMsg(null);
    setSaving(true);
    try {
      const fullName = `${cleanFirst} ${cleanLast}`.trim();
      const skillRows = skillsInput
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
        .map(skill_name => ({ skill_name, proficiency: 'Experienced' }));

      await saveRemoteProfile({
        full_name: fullName,
        primary_trade: primaryTrade,
        headline: headline.trim() || undefined,
        years_of_experience: Number(yearsExp) || 0,
        expected_pay_amount: Number(expectedSalary) || 22000,
        expected_pay_unit: payUnit,
        preferred_shift: preferredShift,
        profile_photo: cleanPhotoUrl || undefined,
        resume: cleanResumeUrl || undefined,
        skills: skillRows,
      });

      await saveRemoteLocation({
        location_mode: 'Manual City',
        city,
        area_locality: areaLocality.trim() || undefined,
      });

      setSavedMsg(t.editProfile.savedSuccess);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadDoc = async () => {
    if (!docFileUrl.trim()) {
      setErrorMsg('Please enter document file path or URL.');
      return;
    }
    setErrorMsg(null);
    setSavedMsg(null);
    setUploadingDoc(true);
    try {
      await uploadDocumentToLocker({
        document_type: docType,
        masked_number: docNumber.trim() || undefined,
        document_file: docFileUrl.trim(),
      });
      setDocNumber('');
      setDocFileUrl('');
      setSavedMsg(t.editProfile.docSuccess);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingDoc(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={t.editProfile.title}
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
          <View style={styles.card}>
            {errorMsg ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {savedMsg ? (
              <View style={styles.successBanner}>
                <CircleCheck size={18} color={colors.status.successText} />
                <Text style={styles.successText}>{savedMsg}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>{t.editProfile.firstName}</Text>
            <TextInput
              value={firstName}
              onChangeText={setFirstName}
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t.editProfile.lastName}</Text>
            <TextInput
              value={lastName}
              onChangeText={setLastName}
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t.editProfile.headline}</Text>
            <TextInput
              value={headline}
              onChangeText={setHeadline}
              placeholder={t.onboarding.headlinePh}
              placeholderTextColor={colors.text.muted}
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t.editProfile.experience}</Text>
            <TextInput
              value={yearsExp}
              onChangeText={v => setYearsExp(v.replace(/\D/g, ''))}
              keyboardType="number-pad"
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t.editProfile.expectedSalary}</Text>
            <TextInput
              value={expectedSalary}
              onChangeText={v => setExpectedSalary(v.replace(/\D/g, ''))}
              keyboardType="number-pad"
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t.editProfile.payUnit}</Text>
            <View style={styles.chipsWrap}>
              {(['Per Month', 'Per Day'] as const).map(unit => {
                const active = payUnit === unit;
                return (
                  <TouchableOpacity
                    key={unit}
                    onPress={() => setPayUnit(unit)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {PAY_UNIT_LABELS[language][unit]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>{t.editProfile.shiftLabel}</Text>
            <View style={styles.chipsWrap}>
              {(
                [
                  { val: 'Day Shift', label: SHIFT_LABELS[language].day },
                  { val: 'Night Shift', label: SHIFT_LABELS[language].night },
                  {
                    val: 'Rotational Shift',
                    label: SHIFT_LABELS[language].rotational,
                  },
                ] as const
              ).map(s => {
                const active = preferredShift === s.val;
                return (
                  <TouchableOpacity
                    key={s.val}
                    onPress={() => setPreferredShift(s.val)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>{t.editProfile.skillsInput}</Text>
            <TextInput
              value={skillsInput}
              onChangeText={setSkillsInput}
              placeholder={t.editProfile.skillsPh}
              placeholderTextColor={colors.text.muted}
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t.editProfile.skill}</Text>
            {tradeCategoriesLoading && tradeList.length === 0 ? (
              <ActivityIndicator
                size="small"
                color={colors.primary.DEFAULT}
                style={styles.inlineLoader}
              />
            ) : (
              <View style={styles.chipsWrap}>
                {tradeList.map(tr => {
                  const active = primaryTrade === tr;
                  return (
                    <TouchableOpacity
                      key={tr}
                      onPress={() => setPrimaryTrade(tr)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {tr}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <Text style={styles.label}>{t.editProfile.city}</Text>
            <View style={styles.searchWrap}>
              <Search size={17} color={colors.primary.DEFAULT} />
              <TextInput
                value={cityQuery}
                onChangeText={setCityQuery}
                placeholder={t.onboarding.searchCityPh}
                placeholderTextColor={colors.text.muted}
                multiline={false}
                numberOfLines={1}
                style={styles.searchInput}
              />
            </View>
            {citiesLoading ? (
              <ActivityIndicator
                size="small"
                color={colors.primary.DEFAULT}
                style={styles.inlineLoader}
              />
            ) : (
              <View style={styles.chipsWrap}>
                {cityOptions.map(item => {
                  const active = city === item.name;
                  return (
                    <TouchableOpacity
                      key={item.name}
                      onPress={() => setCity(item.name)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <Text style={styles.label}>{t.editProfile.areaLabel}</Text>
            <TextInput
              value={areaLocality}
              onChangeText={setAreaLocality}
              placeholder={t.onboarding.areaPh}
              placeholderTextColor={colors.text.muted}
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t.editProfile.profilePhotoLabel}</Text>
            <TextInput
              value={profilePhotoUrl}
              onChangeText={setProfilePhotoUrl}
              placeholder={t.editProfile.profilePhotoPh}
              placeholderTextColor={colors.text.muted}
              autoCapitalize="none"
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t.editProfile.resumeLabel}</Text>
            <TextInput
              value={resumeUrl}
              onChangeText={setResumeUrl}
              placeholder={t.editProfile.resumePh}
              placeholderTextColor={colors.text.muted}
              autoCapitalize="none"
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.85}
              style={[styles.saveBtn, saving && styles.disabled]}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>{t.common.saveChanges}</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Document Locker Card (PDF 5.6) */}
          <View style={[styles.card, styles.docCard]}>
            <Text style={styles.sectionHeading}>
              {t.editProfile.docSectionTitle}
            </Text>

            <Text style={styles.label}>{t.editProfile.docTypeLabel}</Text>
            <View style={styles.chipsWrap}>
              {DOC_TYPES.map(dt => {
                const active = docType === dt;
                return (
                  <TouchableOpacity
                    key={dt}
                    onPress={() => setDocType(dt)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {dt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TextInput
              value={docNumber}
              onChangeText={setDocNumber}
              placeholder={t.editProfile.docNumberPh}
              placeholderTextColor={colors.text.muted}
              multiline={false}
              numberOfLines={1}
              style={[styles.input, styles.docInputGap]}
            />
            <TextInput
              value={docFileUrl}
              onChangeText={setDocFileUrl}
              placeholder={t.editProfile.docFilePh}
              placeholderTextColor={colors.text.muted}
              autoCapitalize="none"
              multiline={false}
              numberOfLines={1}
              style={[styles.input, styles.docInputGap]}
            />

            <TouchableOpacity
              onPress={handleUploadDoc}
              disabled={uploadingDoc}
              style={[styles.docBtn, uploadingDoc && styles.disabled]}
            >
              {uploadingDoc ? (
                <ActivityIndicator size="small" color={colors.primary.DEFAULT} />
              ) : (
                <>
                  <Upload size={17} color={colors.primary.DEFAULT} />
                  <Text style={styles.docBtnText}>
                    {t.editProfile.uploadDocBtn}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  docCard: {
    marginTop: spacing.md,
  },
  sectionHeading: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  errorBanner: {
    backgroundColor: colors.status.dangerBg,
    borderColor: colors.status.dangerBorder,
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    padding: 10,
    marginBottom: spacing.md,
  },
  errorText: {
    color: colors.status.dangerText,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.status.successBg,
    borderColor: colors.status.successBorder,
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    padding: 12,
    marginBottom: spacing.md,
  },
  successText: {
    flex: 1,
    color: colors.status.successText,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },
  label: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 14,
    height: 46,
    paddingVertical: 0,
    textAlignVertical: 'center',
    fontSize: typography.fontSize.base,
    color: colors.text.primary,
  },
  docInputGap: {
    marginTop: 10,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    height: 44,
    paddingVertical: 0,
    textAlignVertical: 'center',
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.primary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  chip: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
  },
  chipActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  chipText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
  },
  chipTextActive: {
    color: colors.text.inverse,
  },
  saveBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 15,
    alignItems: 'center',
  },
  saveBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  docBtn: {
    marginTop: 12,
    backgroundColor: colors.primary.light,
    borderColor: colors.primary.soft,
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  docBtnText: {
    color: colors.primary.DEFAULT,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
  },
  disabled: {
    opacity: 0.6,
  },
  inlineLoader: {
    alignSelf: 'flex-start',
    marginVertical: 6,
  },
});
