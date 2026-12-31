import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { useTranslation } from 'react-i18next';
import {
  ChevronLeft,
  CircleCheck,
  GraduationCap,
  IndianRupee,
  MapPin,
  Navigation,
  Plus,
  X,
} from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { useCitySearch } from '@/hooks/useCitySearch';
import { translateTradeCode } from '@/localization';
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
import { LocationMode, TradeCategoryOption, WorkerSkillRow } from '@/types';
import { borderRadius, colors, spacing, typography } from '@/theme';

const PRESET_EXPECTED_PAYS = ['10000', '15000', '20000', '25000', '30000'] as const;
const PRESET_MAX_KMS = ['5', '10', '15', '25', '50', '100'] as const;

export const OnboardingScreen: React.FC = () => {
  const {
    userProfile,
    educationOptions,
    educationOptionsLoading,
    tradeCategories,
    loadEducationOptions,
    loadTradeCategories,
    createCustomTrade,
    saveRemoteProfile,
    saveRemoteLocation,
    uploadPrivateFile,
    completeOnboarding,
  } = useApp();
  const { t } = useTranslation(['onboarding', 'profile', 'common']);
  const cityDropdown = useCitySearch();

  const [step, setStep] = useState<1 | 2>(1);

  // Step 1 state (Education, Trade & Experience)
  const [highestQualification, setHighestQualification] = useState(
    userProfile.highestQualification || '',
  );
  const [specialization, setSpecialization] = useState(
    userProfile.specialization || '',
  );
  const [primaryTrade, setPrimaryTrade] = useState(
    userProfile.primaryTrade || '',
  );
  const [scopedTrades, setScopedTrades] =
    useState<TradeCategoryOption[]>(tradeCategories);
  const [tradesLoading, setTradesLoading] = useState(false);
  const [customTrades, setCustomTrades] = useState<TradeCategoryOption[]>([]);
  const [showCustomTradeInput, setShowCustomTradeInput] = useState(false);
  const [customTradeName, setCustomTradeName] = useState('');
  const [creatingCustomTrade, setCreatingCustomTrade] = useState(false);
  const [headline, setHeadline] = useState(userProfile.headline || '');
  const [yearsExp, setYearsExp] = useState(
    userProfile.yearsOfExperience > 0
      ? String(userProfile.yearsOfExperience)
      : '',
  );
  const [expectedPay, setExpectedPay] = useState(
    userProfile.expectedSalary > 0 ? String(userProfile.expectedSalary) : '',
  );
  const [useCustomPay, setUseCustomPay] = useState(false);
  const expectedPayInputRef = useRef<TextInput>(null);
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
  const [useCustomTravelKm, setUseCustomTravelKm] = useState(false);
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');

  const [detectingGps, setDetectingGps] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (educationOptions.length === 0) {
      loadEducationOptions().catch(() => {});
    }
  }, [educationOptions.length, loadEducationOptions]);

  useEffect(() => {
    if (userProfile.highestQualification) {
      setHighestQualification(
        prev => prev || userProfile.highestQualification || '',
      );
    }
    if (userProfile.specialization) {
      setSpecialization(prev => prev || userProfile.specialization || '');
    }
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
    userProfile.highestQualification,
    userProfile.specialization,
    userProfile.primaryTrade,
    userProfile.headline,
    userProfile.yearsOfExperience,
    userProfile.expectedSalary,
    userProfile.city,
    userProfile.skills,
    userProfile.profilePhoto,
  ]);

  const activeEducationOption = useMemo(
    () =>
      educationOptions.find(opt => opt.qualification === highestQualification),
    [educationOptions, highestQualification],
  );

  const activeSpecializations = useMemo(
    () => activeEducationOption?.specializations || [],
    [activeEducationOption],
  );

  const qualificationDropdownOptions = useMemo(
    () =>
      educationOptions.map(opt => ({
        value: opt.qualification,
        label: opt.qualification,
      })),
    [educationOptions],
  );

  const specializationDropdownOptions = useMemo(
    () =>
      activeSpecializations.map(spec => ({
        value: spec,
        label: spec,
      })),
    [activeSpecializations],
  );

  useEffect(() => {
    if (
      highestQualification &&
      activeEducationOption &&
      activeSpecializations.length === 0 &&
      specialization !== ''
    ) {
      setSpecialization('');
    }
  }, [
    activeEducationOption,
    activeSpecializations.length,
    highestQualification,
    specialization,
  ]);

  useEffect(() => {
    let active = true;
    const fetchScopedTrades = async () => {
      setTradesLoading(true);
      try {
        const list = await loadTradeCategories({
          qualification: highestQualification.trim() || undefined,
          specialization:
            activeSpecializations.length > 0 && specialization.trim()
              ? specialization.trim()
              : undefined,
        });
        if (!active) return;
        setScopedTrades(list);
      } finally {
        if (active) setTradesLoading(false);
      }
    };
    fetchScopedTrades();
    return () => {
      active = false;
    };
  }, [
    activeSpecializations.length,
    highestQualification,
    loadTradeCategories,
    specialization,
  ]);

  const mergedTrades = useMemo(() => {
    const base = scopedTrades.length > 0 ? scopedTrades : tradeCategories;
    const seen = new Set(base.map(item => item.name.toLowerCase()));
    const merged = [...base];
    for (const c of customTrades) {
      if (!seen.has(c.name.toLowerCase())) {
        seen.add(c.name.toLowerCase());
        merged.push(c);
      }
    }
    return merged;
  }, [customTrades, scopedTrades, tradeCategories]);

  const tradeOptions = mergedTrades.map(item => ({
    value: item.name,
    label: translateTradeCode(item.name, item.trade_name || item.name),
  }));

  const handleSelectQualification = (val: string) => {
    if (val !== highestQualification) {
      setHighestQualification(val);
      setSpecialization('');
      setPrimaryTrade('');
    }
    setErrorMsg(null);
  };

  const handleSelectSpecialization = (val: string) => {
    if (val !== specialization) {
      setSpecialization(val);
      setPrimaryTrade('');
    }
    setErrorMsg(null);
  };

  const handleAddCustomTrade = async () => {
    const trimmed = customTradeName.trim();
    if (!trimmed) {
      setErrorMsg(t('onboarding:errCustomTradeEmpty'));
      return;
    }
    setErrorMsg(null);
    setCreatingCustomTrade(true);
    try {
      const created = await createCustomTrade(trimmed);
      setCustomTrades(prev => {
        if (
          prev.some(
            item => item.name.toLowerCase() === created.name.toLowerCase(),
          )
        ) {
          return prev;
        }
        return [...prev, created];
      });
      setPrimaryTrade(created.name);
      setCustomTradeName('');
      setShowCustomTradeInput(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t('common:errors.generic'),
      );
    } finally {
      setCreatingCustomTrade(false);
    }
  };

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
        err instanceof Error ? err.message : t('profile:edit.errPhotoUpload'),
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
        err instanceof Error ? err.message : t('profile:edit.errResumeUpload'),
      );
    } finally {
      setUploadingResume(false);
    }
  };

  const handleSaveStep1 = async () => {
    setErrorMsg(null);
    if (!highestQualification.trim()) {
      setErrorMsg(t('onboarding:errQualificationRequired'));
      return;
    }
    if (activeSpecializations.length > 0 && !specialization.trim()) {
      setErrorMsg(t('onboarding:errSpecializationRequired'));
      return;
    }
    if (!primaryTrade.trim()) {
      setErrorMsg(t('onboarding:errTradeRequired'));
      return;
    }
    const cleanPhoto = profilePhotoUrl.trim();
    const cleanResume = resumeUrl.trim();
    if (cleanPhoto && !isAllowedProfileFileExtension(cleanPhoto)) {
      setErrorMsg(t('profile:edit.errPhotoExt'));
      return;
    }
    if (cleanResume && !isAllowedProfileFileExtension(cleanResume)) {
      setErrorMsg(t('profile:edit.errResumeExt'));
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
        highest_qualification: highestQualification.trim(),
        specialization:
          activeSpecializations.length > 0 ? specialization.trim() : '',
        primary_trade: primaryTrade.trim(),
        headline: headline.trim() || undefined,
        years_of_experience: yearsExp.trim() ? Number(yearsExp) || 0 : 0,
        expected_pay_amount: expectedPay.trim()
          ? Number(expectedPay) || 0
          : 0,
        skills: skillRows.length > 0 ? skillRows : undefined,
        profile_photo: cleanPhoto || null,
        resume: cleanResume || null,
      });
      setStep(2);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t('profile:edit.errSaveFailed'),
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
          setInfoMsg(t('onboarding:gpsSuccess', { label: place.displayLabel }));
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
        err instanceof Error ? err.message : t('onboarding:gpsFallbackMsg'),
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
          setErrorMsg(t('onboarding:gpsFallbackMsg'));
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
          setErrorMsg(t('onboarding:errCityRequired'));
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
      await completeOnboarding();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t('common:errors.generic'),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topHeader}>
        <View style={styles.stepHeaderLeft}>
          {step === 2 ? (
            <TouchableOpacity
              onPress={() => {
                setErrorMsg(null);
                setStep(1);
              }}
              style={styles.backStepBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <ChevronLeft size={20} color={colors.text.primary} />
            </TouchableOpacity>
          ) : null}
          <Text style={styles.stepText}>
            {t('onboarding:stepCounter', { step, total: 2 })}
          </Text>
        </View>
        <View style={styles.topHeaderActions}>
          <LanguageToggle compactPill />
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
              {step === 1
                ? t('onboarding:step1Title')
                : t('onboarding:step2Title')}
            </Text>
            <Text style={styles.heroSub}>
              {step === 1
                ? t('onboarding:step1Subtitle')
                : t('onboarding:step2Subtitle')}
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
                <Text style={styles.label}>
                  {t('onboarding:highestQualificationLabel')} *
                </Text>
                <SearchableDropdown
                  value={highestQualification}
                  options={qualificationDropdownOptions}
                  onSelect={handleSelectQualification}
                  loading={educationOptionsLoading}
                  placeholder={t('onboarding:highestQualificationPh')}
                  searchPlaceholder={t('common:labels.searchPlaceholder')}
                  modalTitle={t('onboarding:highestQualificationLabel')}
                  leftIcon={
                    <GraduationCap size={16} color={colors.primary.DEFAULT} />
                  }
                />

                {activeSpecializations.length > 0 ? (
                  <>
                    <Text style={styles.label}>
                      {t('onboarding:specializationLabel')} *
                    </Text>
                    <SearchableDropdown
                      value={specialization}
                      options={specializationDropdownOptions}
                      onSelect={handleSelectSpecialization}
                      placeholder={t('onboarding:specializationPh')}
                      searchPlaceholder={t('common:labels.searchPlaceholder')}
                      modalTitle={t('onboarding:specializationLabel')}
                      leftIcon={
                        <GraduationCap
                          size={16}
                          color={colors.primary.DEFAULT}
                        />
                      }
                    />
                  </>
                ) : null}

                <Text style={styles.label}>
                  {t('onboarding:primaryTradeLabel')} *
                </Text>
                {tradesLoading && tradeOptions.length === 0 ? (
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
                          onPress={() => {
                            setPrimaryTrade(opt.value);
                            setErrorMsg(null);
                          }}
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

                    <TouchableOpacity
                      onPress={() => setShowCustomTradeInput(v => !v)}
                      style={[
                        styles.chip,
                        styles.customTradeChip,
                        showCustomTradeInput && styles.customTradeChipActive,
                      ]}
                    >
                      <Plus size={14} color={colors.primary.DEFAULT} />
                      <Text style={styles.customTradeChipText}>
                        {t('onboarding:addCustomTradeBtn')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                {showCustomTradeInput ? (
                  <View style={styles.customTradeRow}>
                    <TextInput
                      value={customTradeName}
                      onChangeText={setCustomTradeName}
                      placeholder={t('onboarding:customTradePh')}
                      placeholderTextColor={colors.text.muted}
                      multiline={false}
                      numberOfLines={1}
                      style={[styles.input, styles.customTradeInput]}
                    />
                    <TouchableOpacity
                      onPress={handleAddCustomTrade}
                      disabled={creatingCustomTrade}
                      style={[
                        styles.customTradeSaveBtn,
                        creatingCustomTrade && styles.disabled,
                      ]}
                    >
                      {creatingCustomTrade ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text style={styles.customTradeSaveText}>
                          {t('common:actions.add')}
                        </Text>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setShowCustomTradeInput(false);
                        setCustomTradeName('');
                      }}
                      style={styles.customTradeCancelBtn}
                    >
                      <X size={16} color={colors.text.muted} />
                    </TouchableOpacity>
                  </View>
                ) : null}

                <Text style={styles.label}>{t('onboarding:headlineLabel')}</Text>
                <TextInput
                  value={headline}
                  onChangeText={setHeadline}
                  placeholder={t('onboarding:headlinePh')}
                  placeholderTextColor={colors.text.muted}
                  multiline={false}
                  numberOfLines={1}
                  style={styles.input}
                />

                <Text style={styles.label}>
                  {t('onboarding:experienceLabel')}
                </Text>
                <TextInput
                  value={yearsExp}
                  onChangeText={v => setYearsExp(v.replace(/\D/g, ''))}
                  placeholder={t('onboarding:experiencePh')}
                  placeholderTextColor={colors.text.muted}
                  keyboardType="number-pad"
                  multiline={false}
                  numberOfLines={1}
                  style={styles.input}
                />

                <Text style={styles.label}>
                  {t('onboarding:expectedSalaryLabel')}
                </Text>
                <SearchableDropdown
                  value={
                    useCustomPay ||
                    (expectedPay.trim() !== '' &&
                      !PRESET_EXPECTED_PAYS.includes(
                        expectedPay.trim() as (typeof PRESET_EXPECTED_PAYS)[number],
                      ))
                      ? '__custom__'
                      : expectedPay.trim()
                  }
                  options={[
                    ...PRESET_EXPECTED_PAYS.map(amt => ({
                      value: amt,
                      label: `₹${Number(amt).toLocaleString('en-IN')}`,
                    })),
                    {
                      value: '__custom__',
                      label: t('onboarding:customPayBtn'),
                    },
                  ]}
                  onSelect={val => {
                    if (val === '__custom__') {
                      setUseCustomPay(true);
                      if (
                        PRESET_EXPECTED_PAYS.includes(
                          expectedPay.trim() as (typeof PRESET_EXPECTED_PAYS)[number],
                        )
                      ) {
                        setExpectedPay('');
                      }
                      setTimeout(() => expectedPayInputRef.current?.focus(), 60);
                    } else {
                      setUseCustomPay(false);
                      setExpectedPay(val);
                    }
                  }}
                  placeholder={t('onboarding:expectedSalaryPh')}
                  searchPlaceholder={t('common:labels.searchPlaceholder')}
                  modalTitle={t('onboarding:expectedSalaryLabel')}
                  leftIcon={
                    <IndianRupee size={16} color={colors.primary.DEFAULT} />
                  }
                />
                {useCustomPay ||
                (expectedPay.trim() !== '' &&
                  !PRESET_EXPECTED_PAYS.includes(
                    expectedPay.trim() as (typeof PRESET_EXPECTED_PAYS)[number],
                  )) ? (
                  <TextInput
                    ref={expectedPayInputRef}
                    value={expectedPay}
                    onChangeText={v => setExpectedPay(v.replace(/\D/g, ''))}
                    placeholder={t('onboarding:expectedSalaryPh')}
                    placeholderTextColor={colors.text.muted}
                    keyboardType="number-pad"
                    multiline={false}
                    numberOfLines={1}
                    style={[styles.input, styles.customFieldInput]}
                  />
                ) : null}

                <SkillsEditor
                  label={t('onboarding:skillsLabel')}
                  skills={skills}
                  onChange={setSkills}
                  placeholder={t('profile:edit.skillsPh')}
                />

                <FilePickerField
                  label={`${t('profile:edit.profilePhoto')} (${t('common:labels.optional')})`}
                  fileName={profilePhotoUrl}
                  placeholder={t('common:labels.chooseImage')}
                  loading={uploadingPhoto}
                  onPick={handlePickPhoto}
                  onClear={() => setProfilePhotoUrl('')}
                />

                <FilePickerField
                  label={t('profile:edit.resumeLabel')}
                  fileName={resumeUrl}
                  placeholder={t('profile:edit.resumePh')}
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
                      {t('onboarding:saveContinueBtn')}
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
                      {t('onboarding:manualMode')}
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
                      {t('onboarding:gpsMode')}
                    </Text>
                  </TouchableOpacity>
                </View>

                {locationMode === 'Manual City' ? (
                  <>
                    <SearchableDropdown
                      label={t('onboarding:searchCityLabel')}
                      value={selectedCity}
                      options={cityDropdown.options}
                      onSelect={val => setSelectedCity(val)}
                      onSearchChange={cityDropdown.onSearchChange}
                      loading={cityDropdown.loading}
                      placeholder={t('onboarding:searchCityPh')}
                      searchPlaceholder={t('onboarding:searchCityPh')}
                      modalTitle={t('onboarding:searchCityLabel')}
                      leftIcon={
                        <MapPin size={16} color={colors.primary.DEFAULT} />
                      }
                    />

                    <View style={styles.row2}>
                      <View style={styles.col}>
                        <Text style={styles.label}>{t('onboarding:districtLabel')}</Text>
                        <TextInput
                          value={district}
                          onChangeText={setDistrict}
                          placeholder={t('onboarding:districtPh')}
                          placeholderTextColor={colors.text.muted}
                          multiline={false}
                          numberOfLines={1}
                          style={styles.input}
                        />
                      </View>
                      <View style={styles.col}>
                        <Text style={styles.label}>{t('onboarding:stateLabel')}</Text>
                        <TextInput
                          value={stateName}
                          onChangeText={setStateName}
                          placeholder={t('onboarding:statePh')}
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
                            {t('onboarding:detectGpsBtn')}
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>

                    <View style={styles.row2}>
                      <View style={styles.col}>
                        <Text style={styles.label}>{t('onboarding:latLabel')}</Text>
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
                        <Text style={styles.label}>{t('onboarding:lngLabel')}</Text>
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

                <Text style={styles.label}>{t('onboarding:areaLabel')}</Text>
                <TextInput
                  value={areaLocality}
                  onChangeText={setAreaLocality}
                  placeholder={t('onboarding:areaPh')}
                  placeholderTextColor={colors.text.muted}
                  multiline={false}
                  numberOfLines={1}
                  style={styles.input}
                />

                <Text style={styles.label}>{t('onboarding:maxTravelLabel')}</Text>
                <SearchableDropdown
                  value={
                    useCustomTravelKm ||
                    (maxTravelKm.trim() !== '' &&
                      !PRESET_MAX_KMS.includes(
                        maxTravelKm.trim() as (typeof PRESET_MAX_KMS)[number],
                      ))
                      ? '__custom__'
                      : maxTravelKm
                  }
                  options={[
                    ...PRESET_MAX_KMS.map(km => ({
                      value: km,
                      label: t('onboarding:kmOption', { km }),
                    })),
                    {
                      value: '__custom__',
                      label: t('onboarding:customOption'),
                    },
                  ]}
                  onSelect={val => {
                    if (val === '__custom__') {
                      setUseCustomTravelKm(true);
                      if (
                        PRESET_MAX_KMS.includes(
                          maxTravelKm.trim() as (typeof PRESET_MAX_KMS)[number],
                        )
                      ) {
                        setMaxTravelKm('');
                      }
                    } else {
                      setUseCustomTravelKm(false);
                      setMaxTravelKm(val);
                    }
                  }}
                  placeholder={t('onboarding:maxTravelPh')}
                  searchPlaceholder={t('common:labels.searchPlaceholder')}
                  modalTitle={t('onboarding:maxTravelLabel')}
                  leftIcon={
                    <Navigation size={16} color={colors.primary.DEFAULT} />
                  }
                />
                {useCustomTravelKm ||
                (maxTravelKm.trim() !== '' &&
                  !PRESET_MAX_KMS.includes(
                    maxTravelKm.trim() as (typeof PRESET_MAX_KMS)[number],
                  )) ? (
                  <TextInput
                    value={maxTravelKm}
                    onChangeText={v => setMaxTravelKm(v.replace(/\D/g, ''))}
                    placeholder={t('onboarding:customMaxKmPh')}
                    placeholderTextColor={colors.text.muted}
                    keyboardType="number-pad"
                    multiline={false}
                    numberOfLines={1}
                    style={[styles.input, styles.customFieldInput]}
                  />
                ) : null}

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
                        {t('onboarding:completeSetup')}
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
  stepHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backStepBtn: {
    padding: 4,
    borderRadius: borderRadius.md,
    backgroundColor: '#F1F5F9',
  },
  stepText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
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
  customFieldInput: {
    marginTop: 8,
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
  customTradeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderStyle: 'dashed',
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.primary.light,
  },
  customTradeChipActive: {
    backgroundColor: '#DBEAFE',
  },
  customTradeChipText: {
    fontSize: 12,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  customTradeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  customTradeInput: {
    flex: 1,
  },
  customTradeSaveBtn: {
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 14,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customTradeSaveText: {
    color: colors.text.inverse,
    fontSize: 13,
    fontWeight: typography.fontWeight.bold,
  },
  customTradeCancelBtn: {
    width: 40,
    height: 46,
    borderRadius: borderRadius.xl,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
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
