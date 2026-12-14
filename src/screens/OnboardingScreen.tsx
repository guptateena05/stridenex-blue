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
import { CircleCheck, MapPin, Navigation } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { useCitySearch } from '@/hooks/useCitySearch';
import {
  PAY_UNIT_LABELS,
  SHIFT_LABELS,
} from '@/i18n/translations';
import { isAllowedProfileFileExtension } from '@/api/blueApi';
import { pickUploadAsset } from '@/utils/filePicker';
import {
  detectCurrentCoordinates,
  reverseGeocodeCoordinates,
} from '@/utils/geolocation';
import { FilePickerField } from '@/components/FilePickerField';
import { LanguageToggle } from '@/components/LanguageToggle';
import { SearchableDropdown } from '@/components/SearchableDropdown';
import { SkillsEditor } from '@/components/SkillsEditor';
import { LocationMode, PayUnit, WorkerSkillRow } from '@/types';
import { borderRadius, colors, spacing, typography } from '@/theme';

export const OnboardingScreen: React.FC = () => {
  const {
    language,
    t,
    userProfile,
    tradeCategories,
    tradeCategoriesLoading,
    saveRemoteProfile,
    saveRemoteLocation,
    uploadPrivateFile,
    completeOnboarding,
  } = useApp();
  const cityDropdown = useCitySearch();

  const [step, setStep] = useState<1 | 2>(1);

  // Step 1 state (Trade & Pay) - initialized cleanly from user's server profile
  const [primaryTrade, setPrimaryTrade] = useState(
    userProfile.primaryTrade || '',
  );
  const [headline, setHeadline] = useState(userProfile.headline || '');
  const [yearsExp, setYearsExp] = useState(
    userProfile.yearsOfExperience > 0
      ? String(userProfile.yearsOfExperience)
      : '',
  );
  const [expectedPay, setExpectedPay] = useState(
    userProfile.expectedSalary > 0 ? String(userProfile.expectedSalary) : '',
  );
  const [payUnit, setPayUnit] = useState<PayUnit>(
    userProfile.expectedPayUnit || 'Per Month',
  );
  const [preferredShift, setPreferredShift] = useState<
    'Day Shift' | 'Night Shift' | 'Rotational Shift'
  >(userProfile.preferredShift || 'Day Shift');
  const [skills, setSkills] = useState<WorkerSkillRow[]>(
    userProfile.skills || [],
  );
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(
    userProfile.profilePhoto || '',
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [resumeUrl, setResumeUrl] = useState(userProfile.resumeUrl || '');
  const [uploadingResume, setUploadingResume] = useState(false);

  // Step 2 state (Location: Manual City vs GPS Auto-Detect)
  const [locationMode, setLocationMode] = useState<LocationMode>('Manual City');
  const [selectedCity, setSelectedCity] = useState(userProfile.city || '');
  const [district, setDistrict] = useState(userProfile.district || '');
  const [stateName, setStateName] = useState(userProfile.state || '');
  const [areaLocality, setAreaLocality] = useState(
    userProfile.areaLocality || '',
  );
  const [maxTravelKm, setMaxTravelKm] = useState(
    String(userProfile.maxTravelKm || 25),
  );
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');

  const [detectingGps, setDetectingGps] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile.primaryTrade) {
      setPrimaryTrade(prev => prev || userProfile.primaryTrade);
    }
    if (userProfile.headline) {
      setHeadline(prev => prev || userProfile.headline);
    }
    if (userProfile.yearsOfExperience > 0) {
      setYearsExp(prev => prev || String(userProfile.yearsOfExperience));
    }
    if (userProfile.expectedSalary > 0) {
      setExpectedPay(prev => prev || String(userProfile.expectedSalary));
    }
    if (userProfile.city) {
      setSelectedCity(prev => prev || userProfile.city);
    }
    if (userProfile.skills && userProfile.skills.length > 0) {
      setSkills(prev => (prev.length > 0 ? prev : userProfile.skills));
    }
    if (userProfile.profilePhoto) {
      setProfilePhotoUrl(prev => prev || userProfile.profilePhoto || '');
    }
  }, [
    userProfile.workerId,
    userProfile.primaryTrade,
    userProfile.headline,
    userProfile.yearsOfExperience,
    userProfile.expectedSalary,
    userProfile.city,
    userProfile.skills,
    userProfile.profilePhoto,
  ]);

  const tradeOptions = tradeCategories.map(item => ({
    value: item.name,
    label: item.trade_name || item.name,
  }));

  const handlePickPhoto = async () => {
    setErrorMsg(null);
    try {
      const asset = await pickUploadAsset('image');
      if (!asset) return;
      setUploadingPhoto(true);
      const fileUrl = await uploadPrivateFile(asset);
      setProfilePhotoUrl(fileUrl);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed uploading profile photo',
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePickResume = async () => {
    setErrorMsg(null);
    try {
      const asset = await pickUploadAsset('document');
      if (!asset) return;
      setUploadingResume(true);
      const fileUrl = await uploadPrivateFile(asset);
      setResumeUrl(fileUrl);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed uploading resume',
      );
    } finally {
      setUploadingResume(false);
    }
  };

  const handleSaveStep1 = async () => {
    setErrorMsg(null);
    const cleanPhoto = profilePhotoUrl.trim();
    const cleanResume = resumeUrl.trim();
    if (cleanPhoto && !isAllowedProfileFileExtension(cleanPhoto)) {
      setErrorMsg(
        'Profile photo must be .pdf, .jpg, .jpeg, .png, .doc, or .docx',
      );
      return;
    }
    if (cleanResume && !isAllowedProfileFileExtension(cleanResume)) {
      setErrorMsg('Resume must be .pdf, .jpg, .jpeg, .png, .doc, or .docx');
      return;
    }
    setSaving(true);
    try {
      const skillRows = skills
        .map(s => ({
          skill_name: s.skill_name.trim(),
          proficiency: s.proficiency || 'Beginner',
        }))
        .filter(s => s.skill_name.length > 0);
      await saveRemoteProfile({
        primary_trade: primaryTrade || undefined,
        headline: headline.trim() || undefined,
        years_of_experience: yearsExp.trim() ? Number(yearsExp) || 0 : 0,
        expected_pay_amount: expectedPay.trim()
          ? Number(expectedPay) || 0
          : 0,
        expected_pay_unit: payUnit,
        preferred_shift: preferredShift,
        skills: skillRows.length > 0 ? skillRows : undefined,
        profile_photo: cleanPhoto || null,
        resume: cleanResume || null,
      });
      setStep(2);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed saving trade profile',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDetectGps = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setDetectingGps(true);
    try {
      const coords = await detectCurrentCoordinates();
      setLatitude(coords.latitude.toFixed(6));
      setLongitude(coords.longitude.toFixed(6));
      const place = await reverseGeocodeCoordinates(
        coords.latitude,
        coords.longitude,
      );
      if (place) {
        if (place.displayLabel) {
          setAreaLocality(place.displayLabel);
          setInfoMsg(`Current location detected: ${place.displayLabel}`);
        }
        if (place.district) {
          setDistrict(place.district);
        }
        if (place.state) {
          setStateName(place.state);
        }
      }
    } catch (err) {
      setInfoMsg(
        err instanceof Error ? err.message : t.onboarding.gpsFallbackMsg,
      );
    } finally {
      setDetectingGps(false);
    }
  };

  const handleSaveLocation = async () => {
    setErrorMsg(null);
    const parsedMaxKm = Number(maxTravelKm);
    const validMaxKm =
      Number.isFinite(parsedMaxKm) && parsedMaxKm > 0 ? parsedMaxKm : 25;
    setSaving(true);
    try {
      if (locationMode === 'GPS Auto-Detect') {
        const latNum = parseFloat(latitude);
        const lngNum = parseFloat(longitude);
        if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
          setErrorMsg(t.onboarding.gpsFallbackMsg);
          setSaving(false);
          return;
        }
        await saveRemoteLocation({
          location_mode: 'GPS Auto-Detect',
          latitude: latNum,
          longitude: lngNum,
          area_locality: areaLocality.trim() || undefined,
          max_travel_km: validMaxKm,
        });
      } else {
        if (!selectedCity.trim()) {
          setErrorMsg(t.onboarding.searchCityLabel);
          setSaving(false);
          return;
        }
        await saveRemoteLocation({
          location_mode: 'Manual City',
          city: selectedCity,
          district: district.trim() || undefined,
          state: stateName.trim() || undefined,
          area_locality: areaLocality.trim() || undefined,
          max_travel_km: validMaxKm,
        });
      }
      completeOnboarding();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed updating location',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topHeader}>
        <Text style={styles.stepText}>
          {t.onboarding.stepPrefix} {step} {t.onboarding.ofLabel} 2
        </Text>
        <View style={styles.topHeaderActions}>
          <LanguageToggle compactPill />
          <TouchableOpacity onPress={completeOnboarding}>
            <Text style={styles.skipText}>{t.common.skipForNow}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heroCard}>
            <Text style={styles.heroTitle}>
              {step === 1 ? t.onboarding.step1Title : t.onboarding.step2Title}
            </Text>
            <Text style={styles.heroSub}>
              {step === 1 ? t.onboarding.step1Sub : t.onboarding.step2Sub}
            </Text>
          </View>

          <View style={styles.formCard}>
            {errorMsg ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {infoMsg ? (
              <View style={styles.infoBanner}>
                <Text style={styles.infoText}>{infoMsg}</Text>
              </View>
            ) : null}

            {step === 1 ? (
              <>
                <Text style={styles.label}>{t.onboarding.tradeLabel}</Text>
                {tradeCategoriesLoading && tradeOptions.length === 0 ? (
                  <ActivityIndicator
                    size="small"
                    color={colors.primary.DEFAULT}
                    style={styles.inlineLoader}
                  />
                ) : (
                  <View style={styles.chipsWrap}>
                    {tradeOptions.map(opt => {
                      const active = primaryTrade === opt.value;
                      return (
                        <TouchableOpacity
                          key={opt.value}
                          onPress={() => setPrimaryTrade(opt.value)}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipTextActive,
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                <Text style={styles.label}>{t.onboarding.headlineLabel}</Text>
                <TextInput
                  value={headline}
                  onChangeText={setHeadline}
                  placeholder={t.onboarding.headlinePh}
                  placeholderTextColor={colors.text.muted}
                  multiline={false}
                  numberOfLines={1}
                  style={styles.input}
                />

                <View style={styles.row2}>
                  <View style={styles.col}>
                    <Text style={styles.label}>
                      {t.onboarding.experienceYearsLabel}
                    </Text>
                    <TextInput
                      value={yearsExp}
                      onChangeText={v => setYearsExp(v.replace(/\D/g, ''))}
                      placeholder="e.g. 2"
                      placeholderTextColor={colors.text.muted}
                      keyboardType="number-pad"
                      multiline={false}
                      numberOfLines={1}
                      style={styles.input}
                    />
                  </View>
                  <View style={styles.col}>
                    <Text style={styles.label}>
                      {t.onboarding.expectedPayLabel}
                    </Text>
                    <TextInput
                      value={expectedPay}
                      onChangeText={v => setExpectedPay(v.replace(/\D/g, ''))}
                      placeholder="e.g. 18000"
                      placeholderTextColor={colors.text.muted}
                      keyboardType="number-pad"
                      multiline={false}
                      numberOfLines={1}
                      style={styles.input}
                    />
                  </View>
                </View>

                <Text style={styles.label}>{t.onboarding.payUnitLabel}</Text>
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

                <Text style={styles.label}>{t.onboarding.shiftLabel}</Text>
                <View style={styles.chipsWrap}>
                  {(
                    [
                      { val: 'Day Shift', label: SHIFT_LABELS[language].day },
                      {
                        val: 'Night Shift',
                        label: SHIFT_LABELS[language].night,
                      },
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

                <SkillsEditor
                  label={t.editProfile.skillsInput}
                  skills={skills}
                  onChange={setSkills}
                  placeholder={t.editProfile.skillsPh}
                />

                <FilePickerField
                  label="Profile Photo (Optional)"
                  fileName={profilePhotoUrl}
                  placeholder="Select profile photo (.jpg, .png)"
                  loading={uploadingPhoto}
                  onPick={handlePickPhoto}
                  onClear={() => setProfilePhotoUrl('')}
                />

                <FilePickerField
                  label="Resume File (Optional)"
                  fileName={resumeUrl}
                  placeholder="Select resume (.pdf, .doc, .docx, image)"
                  loading={uploadingResume}
                  onPick={handlePickResume}
                  onClear={() => setResumeUrl('')}
                />

                <TouchableOpacity
                  onPress={handleSaveStep1}
                  disabled={saving}
                  style={[styles.primaryBtn, saving && styles.disabled]}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      {t.onboarding.saveContinueBtn}
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.modeRow}>
                  <TouchableOpacity
                    onPress={() => setLocationMode('Manual City')}
                    style={[
                      styles.modeBtn,
                      locationMode === 'Manual City' && styles.modeBtnActive,
                    ]}
                  >
                    <MapPin
                      size={16}
                      color={
                        locationMode === 'Manual City'
                          ? '#FFFFFF'
                          : colors.text.primary
                      }
                    />
                    <Text
                      style={[
                        styles.modeBtnText,
                        locationMode === 'Manual City' &&
                          styles.modeBtnTextActive,
                      ]}
                    >
                      {t.onboarding.manualMode}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setLocationMode('GPS Auto-Detect')}
                    style={[
                      styles.modeBtn,
                      locationMode === 'GPS Auto-Detect' &&
                        styles.modeBtnActive,
                    ]}
                  >
                    <Navigation
                      size={16}
                      color={
                        locationMode === 'GPS Auto-Detect'
                          ? '#FFFFFF'
                          : colors.text.primary
                      }
                    />
                    <Text
                      style={[
                        styles.modeBtnText,
                        locationMode === 'GPS Auto-Detect' &&
                          styles.modeBtnTextActive,
                      ]}
                    >
                      {t.onboarding.gpsMode}
                    </Text>
                  </TouchableOpacity>
                </View>

                {locationMode === 'Manual City' ? (
                  <>
                    <SearchableDropdown
                      label={t.onboarding.searchCityLabel}
                      value={selectedCity}
                      options={cityDropdown.options}
                      onSelect={val => setSelectedCity(val)}
                      onSearchChange={cityDropdown.onSearchChange}
                      loading={cityDropdown.loading}
                      placeholder={t.onboarding.searchCityPh}
                      searchPlaceholder={t.onboarding.searchCityPh}
                      modalTitle={t.onboarding.searchCityLabel}
                      leftIcon={
                        <MapPin size={16} color={colors.primary.DEFAULT} />
                      }
                    />

                    <View style={styles.row2}>
                      <View style={styles.col}>
                        <Text style={styles.label}>District (Optional)</Text>
                        <TextInput
                          value={district}
                          onChangeText={setDistrict}
                          placeholder="e.g. Pune"
                          placeholderTextColor={colors.text.muted}
                          multiline={false}
                          numberOfLines={1}
                          style={styles.input}
                        />
                      </View>
                      <View style={styles.col}>
                        <Text style={styles.label}>State (Optional)</Text>
                        <TextInput
                          value={stateName}
                          onChangeText={setStateName}
                          placeholder="e.g. Maharashtra"
                          placeholderTextColor={colors.text.muted}
                          multiline={false}
                          numberOfLines={1}
                          style={styles.input}
                        />
                      </View>
                    </View>
                  </>
                ) : (
                  <>
                    <TouchableOpacity
                      onPress={handleDetectGps}
                      disabled={detectingGps}
                      style={[styles.detectBtn, detectingGps && styles.disabled]}
                    >
                      {detectingGps ? (
                        <ActivityIndicator
                          size="small"
                          color={colors.primary.DEFAULT}
                        />
                      ) : (
                        <>
                          <Navigation size={17} color={colors.primary.DEFAULT} />
                          <Text style={styles.detectBtnText}>
                            {t.onboarding.detectGpsBtn}
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>

                    <View style={styles.row2}>
                      <View style={styles.col}>
                        <Text style={styles.label}>{t.onboarding.latLabel}</Text>
                        <TextInput
                          value={latitude}
                          onChangeText={setLatitude}
                          placeholder="18.5204"
                          placeholderTextColor={colors.text.muted}
                          keyboardType="decimal-pad"
                          multiline={false}
                          numberOfLines={1}
                          style={styles.input}
                        />
                      </View>
                      <View style={styles.col}>
                        <Text style={styles.label}>{t.onboarding.lngLabel}</Text>
                        <TextInput
                          value={longitude}
                          onChangeText={setLongitude}
                          placeholder="73.8567"
                          placeholderTextColor={colors.text.muted}
                          keyboardType="decimal-pad"
                          multiline={false}
                          numberOfLines={1}
                          style={styles.input}
                        />
                      </View>
                    </View>
                  </>
                )}

                <Text style={styles.label}>{t.onboarding.areaLabel}</Text>
                <TextInput
                  value={areaLocality}
                  onChangeText={setAreaLocality}
                  placeholder={t.onboarding.areaPh}
                  placeholderTextColor={colors.text.muted}
                  multiline={false}
                  numberOfLines={1}
                  style={styles.input}
                />

                <Text style={styles.label}>{t.onboarding.maxTravelLabel}</Text>
                <TextInput
                  value={maxTravelKm}
                  onChangeText={v => setMaxTravelKm(v.replace(/\D/g, ''))}
                  keyboardType="number-pad"
                  multiline={false}
                  numberOfLines={1}
                  style={styles.input}
                />

                <TouchableOpacity
                  onPress={handleSaveLocation}
                  disabled={saving}
                  style={[styles.primaryBtn, saving && styles.disabled]}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <View style={styles.btnInner}>
                      <CircleCheck size={19} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>
                        {t.onboarding.finishBtn}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </>
            )}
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
  topHeader: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  skipText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  flex: {
    flex: 1,
    backgroundColor: colors.background.light,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  heroCard: {
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md + 4,
    marginBottom: spacing.md,
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
  },
  heroSub: {
    fontSize: typography.fontSize.xs + 1,
    color: '#DBEAFE',
    marginTop: 4,
    lineHeight: 19,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  errorBanner: {
    backgroundColor: colors.status.dangerBg,
    borderColor: colors.status.dangerBorder,
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    padding: 10,
    marginBottom: 10,
  },
  errorText: {
    color: colors.status.dangerText,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  infoBanner: {
    backgroundColor: colors.primary.light,
    borderColor: colors.primary.soft,
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    padding: 10,
    marginBottom: 10,
  },
  infoText: {
    color: colors.primary.dark,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.semibold,
  },
  label: {
    fontSize: typography.fontSize.xs + 1,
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
    paddingHorizontal: 13,
    height: 46,
    paddingVertical: 0,
    textAlignVertical: 'center',
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.primary,
  },
  row2: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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
    fontSize: 12,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
  },
  chipTextActive: {
    color: colors.text.inverse,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: borderRadius.xl,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeBtnActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  modeBtnText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  modeBtnTextActive: {
    color: colors.text.inverse,
  },
  detectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary.light,
    borderColor: colors.primary.soft,
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    paddingVertical: 12,
    marginTop: 6,
  },
  detectBtnText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  primaryBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 15,
    alignItems: 'center',
  },
  disabled: {
    opacity: 0.6,
  },
  inlineLoader: {
    alignSelf: 'flex-start',
    marginVertical: 6,
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
});
