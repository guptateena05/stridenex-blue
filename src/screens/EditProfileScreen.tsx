import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  Camera,
  CircleCheck,
  GraduationCap,
  MapPin,
  Navigation,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import {
  FileUploadAsset,
  LocationMode,
  PayUnit,
  TradeCategoryOption,
  WorkerCertificationRow,
  WorkerDocumentRow,
  WorkerHistoryRow,
  WorkerSkillRow,
} from '@/types';
import { useApp } from '@/context/AppContext';
import { useCitySearch } from '@/hooks/useCitySearch';
import {
  translateDocType,
  translateEmploymentStatus,
  translatePayUnit,
  translateShift,
  translateTradeCode,
} from '@/localization';
import { isAllowedProfileFileExtension } from '@/api/blueApi';
import { pickUploadAsset } from '@/utils/filePicker';
import { AppAlert } from '@/utils/appAlert';
import {
  detectCurrentCoordinates,
  reverseGeocodeCoordinates,
} from '@/utils/geolocation';
import { FilePickerField } from '@/components/FilePickerField';
import { AuthorizedImage } from '@/components/AuthorizedImage';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SearchableDropdown } from '@/components/SearchableDropdown';
import { SkillsEditor } from '@/components/SkillsEditor';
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
  const { t } = useTranslation(['profile', 'onboarding', 'auth', 'common']);
  const {
    authTokenHeader,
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
    uploadDocumentToLocker,
    deleteDocumentFromLocker,
  } = useApp();
  const cityDropdown = useCitySearch();

  const [firstName, setFirstName] = useState(userProfile.firstName);
  const [lastName, setLastName] = useState(userProfile.lastName);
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
  const [secondaryTrades, setSecondaryTrades] = useState(
    userProfile.secondaryTrades || '',
  );
  const [headline, setHeadline] = useState(userProfile.headline || '');
  const [yearsExp, setYearsExp] = useState(
    String(userProfile.yearsOfExperience || 0),
  );
  const [expectedSalary, setExpectedSalary] = useState(
    String(userProfile.expectedSalary || 0),
  );
  const [payUnit, setPayUnit] = useState<PayUnit>(
    userProfile.expectedPayUnit || 'Per Month',
  );
  const [preferredShift, setPreferredShift] = useState<
    'Day Shift' | 'Night Shift' | 'Rotational Shift'
  >(userProfile.preferredShift || 'Day Shift');
  const [languagesSpoken, setLanguagesSpoken] = useState(
    userProfile.languagesSpoken || '',
  );
  const [skills, setSkills] = useState<WorkerSkillRow[]>(() => {
    if (userProfile.skills && userProfile.skills.length > 0) {
      return userProfile.skills;
    }
    const raw = userProfile.skillsListEn || userProfile.skillsListHi;
    return raw
      ? raw
          .split(',')
          .map(s => s.trim())
          .filter(Boolean)
          .map(skill_name => ({
            skill_name,
            proficiency: 'Beginner' as const,
          }))
      : [];
  });
  const [certifications, setCertifications] = useState<
    WorkerCertificationRow[]
  >(userProfile.certifications || []);
  const [workHistory, setWorkHistory] = useState<WorkerHistoryRow[]>(
    userProfile.workHistory || [],
  );

  const [locationMode, setLocationMode] = useState<LocationMode>(
    userProfile.locationMode || 'Manual City',
  );
  const [city, setCity] = useState(userProfile.city || 'Pune');
  const [district, setDistrict] = useState(userProfile.district || '');
  const [stateName, setStateName] = useState(userProfile.state || '');
  const [areaLocality, setAreaLocality] = useState(
    userProfile.areaLocality || '',
  );
  const [latitude, setLatitude] = useState(
    userProfile.latitude != null ? String(userProfile.latitude) : '',
  );
  const [longitude, setLongitude] = useState(
    userProfile.longitude != null ? String(userProfile.longitude) : '',
  );
  const [maxTravelKm, setMaxTravelKm] = useState(
    String(userProfile.maxTravelKm || 25),
  );
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(
    userProfile.profilePhoto || '',
  );
  const [resumeUrl, setResumeUrl] = useState(userProfile.resumeUrl || '');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadingCertIdx, setUploadingCertIdx] = useState<number | null>(null);

  // Document Locker upload state
  const [docType, setDocType] =
    useState<WorkerDocumentRow['document_type']>('ID Proof');
  const [docNumber, setDocNumber] = useState('');
  const [docPickedFile, setDocPickedFile] = useState<FileUploadAsset | null>(
    null,
  );
  const [replacingDocId, setReplacingDocId] = useState<string | null>(null);
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);

  const [detectingGps, setDetectingGps] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [docErrorMsg, setDocErrorMsg] = useState<string | null>(null);
  const [docSavedMsg, setDocSavedMsg] = useState<string | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  const scrollToTop = useCallback(() => {
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  }, []);

  useEffect(() => {
    if (errorMsg || savedMsg) {
      scrollToTop();
    }
  }, [errorMsg, savedMsg, scrollToTop]);

  useEffect(() => {
    if (educationOptions.length === 0) {
      loadEducationOptions().catch(() => {});
    }
  }, [educationOptions.length, loadEducationOptions]);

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
    if (primaryTrade && !seen.has(primaryTrade.toLowerCase())) {
      seen.add(primaryTrade.toLowerCase());
      merged.push({ name: primaryTrade, trade_name: primaryTrade });
    }
    for (const c of customTrades) {
      if (!seen.has(c.name.toLowerCase())) {
        seen.add(c.name.toLowerCase());
        merged.push(c);
      }
    }
    return merged;
  }, [customTrades, primaryTrade, scopedTrades, tradeCategories]);

  const tradeOptions = mergedTrades.map(item => ({
    value: item.name,
    label: translateTradeCode(
      item.trade_code || item.name,
      item.trade_name || item.name,
    ),
  }));

  const handleSelectQualification = (val: string) => {
    if (val !== highestQualification) {
      setHighestQualification(val);
      setSpecialization('');
    }
  };

  const handleSelectSpecialization = (val: string) => {
    if (val !== specialization) {
      setSpecialization(val);
    }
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

  const handleDetectGps = async () => {
    setErrorMsg(null);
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
        }
        if (place.district) {
          setDistrict(place.district);
        }
        if (place.state) {
          setStateName(place.state);
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t('onboarding:gpsFallbackMsg'),
      );
    } finally {
      setDetectingGps(false);
    }
  };

  const addCertificationRow = () => {
    setCertifications(prev => [
      ...prev,
      { certificate_name: '', issuing_authority: '', certificate_file: '' },
    ]);
  };

  const updateCertificationRow = (
    idx: number,
    patch: Partial<WorkerCertificationRow>,
  ) => {
    setCertifications(prev =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
    );
  };

  const removeCertificationRow = (idx: number) => {
    setCertifications(prev => prev.filter((_, i) => i !== idx));
  };

  const addWorkHistoryRow = () => {
    setWorkHistory(prev => [
      ...prev,
      {
        company_name: '',
        role_title: '',
        employment_status: 'Currently Working',
        start_date: '',
        end_date: '',
        location: '',
        work_summary: '',
      },
    ]);
  };

  const updateWorkHistoryRow = (
    idx: number,
    patch: Partial<WorkerHistoryRow>,
  ) => {
    setWorkHistory(prev =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
    );
  };

  const removeWorkHistoryRow = (idx: number) => {
    setWorkHistory(prev => prev.filter((_, i) => i !== idx));
  };

  const showValidationError = (msg: string) => {
    setSavedMsg(null);
    setErrorMsg(msg);
    scrollToTop();
  };

  const handleSave = async () => {
    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    if (!cleanFirst) {
      showValidationError(t('auth:signup.errFirstName'));
      return;
    }

    const parsedMaxKm = Number(maxTravelKm);
    if (!Number.isFinite(parsedMaxKm) || parsedMaxKm <= 0) {
      showValidationError(t('profile:edit.errMaxTravel'));
      return;
    }

    const cleanPhotoUrl = profilePhotoUrl.trim();
    const cleanResumeUrl = resumeUrl.trim();
    if (cleanPhotoUrl && !isAllowedProfileFileExtension(cleanPhotoUrl)) {
      showValidationError(t('profile:edit.errPhotoExt'));
      return;
    }
    if (cleanResumeUrl && !isAllowedProfileFileExtension(cleanResumeUrl)) {
      showValidationError(t('profile:edit.errResumeExt'));
      return;
    }

    const cleanCerts = certifications
      .filter(c => c.certificate_name.trim())
      .map(c => ({
        certificate_name: c.certificate_name.trim(),
        issuing_authority: c.issuing_authority?.trim() || undefined,
        certificate_file: c.certificate_file?.trim() || null,
      }));
    for (const cert of cleanCerts) {
      if (
        cert.certificate_file &&
        !isAllowedProfileFileExtension(cert.certificate_file)
      ) {
        showValidationError(t('profile:edit.errCertExt'));
        return;
      }
    }

    const cleanWorkHistory: WorkerHistoryRow[] = [];
    for (const row of workHistory) {
      if (!row.company_name.trim() && !row.role_title.trim()) continue;
      if (!row.company_name.trim() || !row.role_title.trim() || !row.start_date.trim()) {
        showValidationError(t('profile:edit.errWorkFields'));
        return;
      }
      const start = row.start_date.trim();
      const end =
        row.employment_status === 'Currently Working'
          ? undefined
          : row.end_date?.trim() || undefined;
      if (end && end < start) {
        showValidationError(t('profile:edit.errWorkEndDate'));
        return;
      }
      cleanWorkHistory.push({
        company_name: row.company_name.trim(),
        role_title: row.role_title.trim(),
        employment_status: row.employment_status,
        start_date: start,
        end_date: end,
        location: row.location?.trim() || undefined,
        work_summary: row.work_summary?.trim() || undefined,
      });
    }

    if (locationMode === 'GPS Auto-Detect') {
      const latNum = parseFloat(latitude);
      const lngNum = parseFloat(longitude);
      if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
        showValidationError(t('onboarding:gpsFallbackMsg'));
        return;
      }
    } else if (!city.trim()) {
      showValidationError(t('onboarding:errCityRequired'));
      return;
    }

    setErrorMsg(null);
    setSavedMsg(null);
    setSaving(true);
    try {
      const fullName = `${cleanFirst} ${cleanLast}`.trim();
      const skillRows = skills
        .map(s => ({
          skill_name: s.skill_name.trim(),
          proficiency: s.proficiency || 'Beginner',
        }))
        .filter(s => s.skill_name.length > 0);

      await saveRemoteProfile({
        full_name: fullName,
        highest_qualification: highestQualification.trim() || undefined,
        specialization:
          activeSpecializations.length > 0 ? specialization.trim() : '',
        primary_trade: primaryTrade || undefined,
        secondary_trades: secondaryTrades.trim() || undefined,
        headline: headline.trim() || undefined,
        years_of_experience: Number(yearsExp) || 0,
        expected_pay_amount: Number(expectedSalary) || 0,
        expected_pay_unit: payUnit,
        preferred_shift: preferredShift,
        max_travel_km: parsedMaxKm,
        languages_spoken: languagesSpoken.trim() || undefined,
        profile_photo: cleanPhotoUrl || null,
        resume: cleanResumeUrl || null,
        skills: skillRows,
        certifications: cleanCerts,
        work_history: cleanWorkHistory,
      });

      if (locationMode === 'GPS Auto-Detect') {
        await saveRemoteLocation({
          location_mode: 'GPS Auto-Detect',
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          area_locality: areaLocality.trim() || undefined,
          max_travel_km: parsedMaxKm,
        });
      } else {
        await saveRemoteLocation({
          location_mode: 'Manual City',
          city: city.trim(),
          district: district.trim() || undefined,
          state: stateName.trim() || undefined,
          area_locality: areaLocality.trim() || undefined,
          max_travel_km: parsedMaxKm,
        });
      }

      setSavedMsg(t('profile:edit.savedSuccess'));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t('profile:edit.errSaveFailed'),
      );
    } finally {
      setSaving(false);
    }
  };

  const initials = `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.toUpperCase() || 'U';

  const handlePickPhoto = async () => {
    setErrorMsg(null);
    setSavedMsg(null);
    try {
      const asset = await pickUploadAsset('image');
      if (!asset) return;
      setUploadingPhoto(true);
      const fileUrl = await uploadPrivateFile(asset);
      setProfilePhotoUrl(fileUrl);
      await saveRemoteProfile({ profile_photo: fileUrl });
      setSavedMsg(t('profile:edit.photoUpdated'));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t('profile:edit.errPhotoUpload'),
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    setErrorMsg(null);
    setSavedMsg(null);
    setUploadingPhoto(true);
    try {
      setProfilePhotoUrl('');
      await saveRemoteProfile({ profile_photo: null });
      setSavedMsg(t('profile:edit.photoRemoved'));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t('profile:edit.errPhotoRemove'),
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

  const handlePickCertFile = async (idx: number) => {
    setErrorMsg(null);
    try {
      const asset = await pickUploadAsset('document');
      if (!asset) return;
      setUploadingCertIdx(idx);
      const fileUrl = await uploadPrivateFile(asset);
      updateCertificationRow(idx, { certificate_file: fileUrl });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t('profile:edit.errCertUpload'),
      );
    } finally {
      setUploadingCertIdx(null);
    }
  };

  const handlePickDocFile = async () => {
    setDocErrorMsg(null);
    setDocSavedMsg(null);
    try {
      const asset = await pickUploadAsset('document');
      if (asset) {
        setDocPickedFile(asset);
      }
    } catch (err) {
      setDocErrorMsg(
        err instanceof Error ? err.message : t('profile:edit.errDocPick'),
      );
    }
  };

  const startReplaceDoc = (doc: WorkerDocumentRow) => {
    if (!doc.name) return;
    setDocErrorMsg(null);
    setDocSavedMsg(null);
    setReplacingDocId(doc.name);
    setDocType(doc.document_type);
    setDocNumber(doc.masked_number || '');
    setDocPickedFile(null);
  };

  const cancelReplaceDoc = () => {
    setReplacingDocId(null);
    setDocNumber('');
    setDocPickedFile(null);
    setDocErrorMsg(null);
  };

  const handleUploadDoc = async () => {
    if (!docPickedFile) {
      setDocErrorMsg(t('profile:edit.errChooseDoc'));
      return;
    }
    const editingDocId = replacingDocId;
    setDocErrorMsg(null);
    setDocSavedMsg(null);
    setUploadingDoc(true);
    try {
      await uploadDocumentToLocker({
        document_id: editingDocId || undefined,
        document_type: docType,
        masked_number: docNumber.trim() || undefined,
        file: docPickedFile,
      });
      setReplacingDocId(null);
      setDocNumber('');
      setDocPickedFile(null);
      setDocSavedMsg(
        editingDocId
          ? t('profile:edit.docReplaced')
          : t('profile:edit.docSuccess'),
      );
    } catch (err) {
      setDocErrorMsg(err instanceof Error ? err.message : t('common:errors.generic'));
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteDoc = (doc: WorkerDocumentRow) => {
    const docId = doc.name;
    if (!docId) return;
    const translatedType = translateDocType(doc.document_type);
    AppAlert.alert(
      t('profile:edit.removeDocTitle'),
      t('profile:edit.removeDocMsg', { type: translatedType }),
      [
        { text: t('common:actions.cancel'), style: 'cancel' },
        {
          text: t('common:actions.remove'),
          style: 'destructive',
          onPress: async () => {
            setDocErrorMsg(null);
            setDocSavedMsg(null);
            setDeletingDocId(docId);
            try {
              await deleteDocumentFromLocker(docId);
              if (replacingDocId === docId) {
                cancelReplaceDoc();
              }
              setDocSavedMsg(t('profile:edit.docRemoved'));
            } catch (err) {
              setDocErrorMsg(
                err instanceof Error ? err.message : t('common:errors.generic'),
              );
            } finally {
              setDeletingDocId(null);
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={t('profile:edit.title')}
        onBack={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          ref={scrollViewRef}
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

            {/* Profile Photo Preview & Upload */}
            <View style={styles.photoRow}>
              <View style={styles.photoPreviewBox}>
                {uploadingPhoto ? (
                  <ActivityIndicator
                    size="small"
                    color={colors.primary.DEFAULT}
                  />
                ) : (
                  <AuthorizedImage
                    uri={profilePhotoUrl}
                    authHeader={authTokenHeader}
                    style={styles.photoPreviewImage}
                    resizeMode="cover"
                    fallback={
                      <Text style={styles.photoFallbackText}>{initials}</Text>
                    }
                  />
                )}
              </View>
              <View style={styles.photoMetaCol}>
                <Text style={styles.photoTitle}>{t('profile:edit.profilePhoto')}</Text>
                <Text style={styles.photoSubtitle}>
                  {t('profile:edit.photoHint')}
                </Text>
                <View style={styles.photoActionsRow}>
                  <TouchableOpacity
                    onPress={handlePickPhoto}
                    disabled={uploadingPhoto}
                    style={[
                      styles.photoUploadBtn,
                      uploadingPhoto && styles.disabled,
                    ]}
                    activeOpacity={0.85}
                  >
                    <Camera size={14} color={colors.primary.DEFAULT} />
                    <Text style={styles.photoUploadBtnText}>
                      {profilePhotoUrl
                        ? t('profile:edit.changePhoto')
                        : t('profile:edit.uploadPhoto')}
                    </Text>
                  </TouchableOpacity>
                  {profilePhotoUrl ? (
                    <TouchableOpacity
                      onPress={handleRemovePhoto}
                      disabled={uploadingPhoto}
                      style={[
                        styles.photoRemoveBtn,
                        uploadingPhoto && styles.disabled,
                      ]}
                      activeOpacity={0.85}
                    >
                      <Trash2 size={14} color={colors.status.dangerText} />
                      <Text style={styles.photoRemoveBtnText}>
                        {t('profile:edit.removePhoto')}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </View>

            <Text style={styles.label}>{t('profile:edit.firstName')}</Text>
            <TextInput
              value={firstName}
              onChangeText={setFirstName}
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t('profile:edit.lastName')}</Text>
            <TextInput
              value={lastName}
              onChangeText={setLastName}
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t('profile:edit.headline')}</Text>
            <TextInput
              value={headline}
              onChangeText={setHeadline}
              placeholder={t('onboarding:headlinePh')}
              placeholderTextColor={colors.text.muted}
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t('profile:edit.experience')}</Text>
            <TextInput
              value={yearsExp}
              onChangeText={v => setYearsExp(v.replace(/\D/g, ''))}
              keyboardType="number-pad"
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t('profile:edit.expectedSalary')}</Text>
            <TextInput
              value={expectedSalary}
              onChangeText={v => setExpectedSalary(v.replace(/\D/g, ''))}
              keyboardType="number-pad"
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t('profile:edit.payUnit')}</Text>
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
                      {translatePayUnit(unit)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>{t('profile:edit.shiftLabel')}</Text>
            <View style={styles.chipsWrap}>
              {(
                [
                  'Day Shift',
                  'Night Shift',
                  'Rotational Shift',
                ] as const
              ).map(s => {
                const active = preferredShift === s;
                return (
                  <TouchableOpacity
                    key={s}
                    onPress={() => setPreferredShift(s)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {translateShift(s)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <SkillsEditor
              label={t('profile:edit.skillsInput')}
              skills={skills}
              onChange={setSkills}
              placeholder={t('profile:edit.skillsPh')}
            />

            <Text style={styles.label}>
              {t('onboarding:highestQualificationLabel')}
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
                  {t('onboarding:specializationLabel')}
                </Text>
                <SearchableDropdown
                  value={specialization}
                  options={specializationDropdownOptions}
                  onSelect={handleSelectSpecialization}
                  placeholder={t('onboarding:specializationPh')}
                  searchPlaceholder={t('common:labels.searchPlaceholder')}
                  modalTitle={t('onboarding:specializationLabel')}
                  leftIcon={
                    <GraduationCap size={16} color={colors.primary.DEFAULT} />
                  }
                />
              </>
            ) : null}

            <Text style={styles.label}>{t('profile:edit.skill')}</Text>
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
                <TouchableOpacity
                  onPress={() => setShowCustomTradeInput(v => !v)}
                  style={[styles.chip, styles.customTradeChip]}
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
                  style={styles.customTradeSaveBtn}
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

            <Text style={styles.label}>{t('profile:edit.secondaryTrades')}</Text>
            <TextInput
              value={secondaryTrades}
              onChangeText={setSecondaryTrades}
              placeholder={t('profile:edit.secondaryTradesPh')}
              placeholderTextColor={colors.text.muted}
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t('profile:edit.languagesSpoken')}</Text>
            <TextInput
              value={languagesSpoken}
              onChangeText={setLanguagesSpoken}
              placeholder={t('profile:edit.languagesSpokenPh')}
              placeholderTextColor={colors.text.muted}
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t('profile:edit.locationMode')}</Text>
            <View style={styles.chipsWrap}>
              {(['Manual City', 'GPS Auto-Detect'] as const).map(mode => {
                const active = locationMode === mode;
                return (
                  <TouchableOpacity
                    key={mode}
                    onPress={() => setLocationMode(mode)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {mode === 'Manual City'
                        ? t('onboarding:manualMode')
                        : t('onboarding:gpsMode')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {locationMode === 'Manual City' ? (
              <>
                <SearchableDropdown
                  label={t('profile:edit.city')}
                  value={city}
                  options={cityDropdown.options}
                  onSelect={val => setCity(val)}
                  onSearchChange={cityDropdown.onSearchChange}
                  loading={cityDropdown.loading}
                  placeholder={t('onboarding:searchCityPh')}
                  searchPlaceholder={t('onboarding:searchCityPh')}
                  modalTitle={t('profile:edit.city')}
                  leftIcon={
                    <MapPin size={16} color={colors.primary.DEFAULT} />
                  }
                />

                <View style={styles.row2}>
                  <View style={styles.col}>
                    <Text style={styles.label}>{t('profile:edit.district')}</Text>
                    <TextInput
                      value={district}
                      onChangeText={setDistrict}
                      placeholder={t('profile:edit.districtPh')}
                      placeholderTextColor={colors.text.muted}
                      multiline={false}
                      numberOfLines={1}
                      style={styles.input}
                    />
                  </View>
                  <View style={styles.col}>
                    <Text style={styles.label}>{t('profile:edit.state')}</Text>
                    <TextInput
                      value={stateName}
                      onChangeText={setStateName}
                      placeholder={t('profile:edit.statePh')}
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
                  style={[styles.docBtn, detectingGps && styles.disabled]}
                  activeOpacity={0.85}
                >
                  {detectingGps ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.primary.DEFAULT}
                    />
                  ) : (
                    <>
                      <Navigation size={16} color={colors.primary.DEFAULT} />
                      <Text style={styles.docBtnText}>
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

            <View style={styles.row2}>
              <View style={styles.col}>
                <Text style={styles.label}>{t('profile:edit.areaLabel')}</Text>
                <TextInput
                  value={areaLocality}
                  onChangeText={setAreaLocality}
                  placeholder={t('onboarding:areaPh')}
                  placeholderTextColor={colors.text.muted}
                  multiline={false}
                  numberOfLines={1}
                  style={styles.input}
                />
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>{t('onboarding:maxTravelLabel')}</Text>
                <TextInput
                  value={maxTravelKm}
                  onChangeText={v => setMaxTravelKm(v.replace(/\D/g, ''))}
                  placeholder="25"
                  placeholderTextColor={colors.text.muted}
                  keyboardType="number-pad"
                  multiline={false}
                  numberOfLines={1}
                  style={styles.input}
                />
              </View>
            </View>

            <FilePickerField
              label={t('profile:edit.resumeLabel')}
              fileName={resumeUrl}
              placeholder={t('profile:edit.resumePh')}
              loading={uploadingResume}
              onPick={handlePickResume}
              onClear={() => setResumeUrl('')}
            />

            {/* Certifications (PDF 5.2) */}
            <View style={styles.subHeaderRow}>
              <Text style={styles.label}>{t('profile:sections.certifications')}</Text>
              <TouchableOpacity
                onPress={addCertificationRow}
                style={styles.addMiniBtn}
                activeOpacity={0.8}
              >
                <Plus size={14} color={colors.primary.DEFAULT} />
                <Text style={styles.addMiniBtnText}>{t('common:actions.add')}</Text>
              </TouchableOpacity>
            </View>
            {certifications.map((cert, idx) => (
              <View key={idx} style={styles.childBox}>
                <View style={styles.childBoxHeader}>
                  <Text style={styles.childBoxTitle}>
                    {t('profile:edit.certItemTitle', { num: idx + 1 })}
                  </Text>
                  <TouchableOpacity onPress={() => removeCertificationRow(idx)}>
                    <Trash2 size={16} color={colors.status.dangerText} />
                  </TouchableOpacity>
                </View>
                <TextInput
                  value={cert.certificate_name}
                  onChangeText={v =>
                    updateCertificationRow(idx, { certificate_name: v })
                  }
                  placeholder={t('profile:edit.certNamePh')}
                  placeholderTextColor={colors.text.muted}
                  multiline={false}
                  numberOfLines={1}
                  style={styles.input}
                />
                <TextInput
                  value={cert.issuing_authority || ''}
                  onChangeText={v =>
                    updateCertificationRow(idx, { issuing_authority: v })
                  }
                  placeholder={t('profile:edit.certAuthPh')}
                  placeholderTextColor={colors.text.muted}
                  multiline={false}
                  numberOfLines={1}
                  style={[styles.input, styles.docInputGap]}
                />
                <FilePickerField
                  fileName={cert.certificate_file}
                  placeholder={t('profile:edit.certFilePh')}
                  loading={uploadingCertIdx === idx}
                  onPick={() => handlePickCertFile(idx)}
                  onClear={() =>
                    updateCertificationRow(idx, { certificate_file: '' })
                  }
                  containerStyle={styles.docInputGap}
                />
              </View>
            ))}

            {/* Work History (PDF 5.2) */}
            <View style={styles.subHeaderRow}>
              <Text style={styles.label}>{t('profile:sections.workHistory')}</Text>
              <TouchableOpacity
                onPress={addWorkHistoryRow}
                style={styles.addMiniBtn}
                activeOpacity={0.8}
              >
                <Plus size={14} color={colors.primary.DEFAULT} />
                <Text style={styles.addMiniBtnText}>{t('common:actions.add')}</Text>
              </TouchableOpacity>
            </View>
            {workHistory.map((item, idx) => (
              <View key={idx} style={styles.childBox}>
                <View style={styles.childBoxHeader}>
                  <Text style={styles.childBoxTitle}>
                    {t('profile:edit.workItemTitle', { num: idx + 1 })}
                  </Text>
                  <TouchableOpacity onPress={() => removeWorkHistoryRow(idx)}>
                    <Trash2 size={16} color={colors.status.dangerText} />
                  </TouchableOpacity>
                </View>
                <TextInput
                  value={item.company_name}
                  onChangeText={v =>
                    updateWorkHistoryRow(idx, { company_name: v })
                  }
                  placeholder={t('profile:edit.companyPh')}
                  placeholderTextColor={colors.text.muted}
                  multiline={false}
                  numberOfLines={1}
                  style={styles.input}
                />
                <TextInput
                  value={item.role_title}
                  onChangeText={v =>
                    updateWorkHistoryRow(idx, { role_title: v })
                  }
                  placeholder={t('profile:edit.rolePh')}
                  placeholderTextColor={colors.text.muted}
                  multiline={false}
                  numberOfLines={1}
                  style={[styles.input, styles.docInputGap]}
                />
                <View style={[styles.chipsWrap, styles.docInputGap]}>
                  {(['Currently Working', 'Past Job'] as const).map(st => {
                    const active = item.employment_status === st;
                    return (
                      <TouchableOpacity
                        key={st}
                        onPress={() =>
                          updateWorkHistoryRow(idx, {
                            employment_status: st,
                            end_date:
                              st === 'Currently Working' ? '' : item.end_date,
                          })
                        }
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {translateEmploymentStatus(st)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <View style={styles.row2}>
                  <View style={styles.col}>
                    <TextInput
                      value={item.start_date}
                      onChangeText={v =>
                        updateWorkHistoryRow(idx, { start_date: v })
                      }
                      placeholder={t('profile:edit.startDatePh')}
                      placeholderTextColor={colors.text.muted}
                      multiline={false}
                      numberOfLines={1}
                      style={[styles.input, styles.docInputGap]}
                    />
                  </View>
                  {item.employment_status === 'Past Job' ? (
                    <View style={styles.col}>
                      <TextInput
                        value={item.end_date || ''}
                        onChangeText={v =>
                          updateWorkHistoryRow(idx, { end_date: v })
                        }
                        placeholder={t('profile:edit.endDatePh')}
                        placeholderTextColor={colors.text.muted}
                        multiline={false}
                        numberOfLines={1}
                        style={[styles.input, styles.docInputGap]}
                      />
                    </View>
                  ) : null}
                </View>
                <TextInput
                  value={item.location || ''}
                  onChangeText={v =>
                    updateWorkHistoryRow(idx, { location: v })
                  }
                  placeholder={t('profile:edit.workLocationPh')}
                  placeholderTextColor={colors.text.muted}
                  multiline={false}
                  numberOfLines={1}
                  style={[styles.input, styles.docInputGap]}
                />
                <TextInput
                  value={item.work_summary || ''}
                  onChangeText={v =>
                    updateWorkHistoryRow(idx, { work_summary: v })
                  }
                  placeholder={t('profile:edit.workSummaryPh')}
                  placeholderTextColor={colors.text.muted}
                  multiline={false}
                  numberOfLines={1}
                  style={[styles.input, styles.docInputGap]}
                />
              </View>
            ))}

            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.85}
              style={[styles.saveBtn, saving && styles.disabled]}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>{t('common:actions.saveChanges')}</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Document Locker Card (PDF 5.6) */}
          <View style={[styles.card, styles.docCard]}>
            <Text style={styles.sectionHeading}>
              {t('profile:edit.docSectionTitle')}
            </Text>

            {docErrorMsg ? (
              <View style={[styles.errorBanner, styles.docBannerGap]}>
                <Text style={styles.errorText}>{docErrorMsg}</Text>
              </View>
            ) : null}

            {docSavedMsg ? (
              <View style={[styles.successBanner, styles.docBannerGap]}>
                <CircleCheck size={18} color={colors.status.successText} />
                <Text style={styles.successText}>{docSavedMsg}</Text>
              </View>
            ) : null}

            {replacingDocId ? (
              <View style={styles.replaceBanner}>
                <Text style={styles.replaceBannerText}>
                  {t('profile:edit.replacingBanner', {
                    type: translateDocType(docType),
                  })}
                </Text>
                <TouchableOpacity onPress={cancelReplaceDoc} hitSlop={8}>
                  <Text style={styles.replaceCancelText}>
                    {t('common:actions.cancel')}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

            <Text style={styles.label}>{t('profile:edit.docTypeLabel')}</Text>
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
                      {translateDocType(dt)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TextInput
              value={docNumber}
              onChangeText={setDocNumber}
              placeholder={t('profile:edit.docNumberPh')}
              placeholderTextColor={colors.text.muted}
              multiline={false}
              numberOfLines={1}
              style={[styles.input, styles.docInputGap]}
            />

            <FilePickerField
              label={t('profile:edit.docFileLabel')}
              fileName={docPickedFile?.name}
              placeholder={t('common:labels.chooseFile')}
              onPick={handlePickDocFile}
              onClear={() => setDocPickedFile(null)}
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
                    {replacingDocId
                      ? t('profile:edit.replaceDocBtn')
                      : t('profile:edit.uploadDocBtn')}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {userProfile.documents.length > 0 ? (
              <View style={styles.uploadedDocsList}>
                <Text style={styles.uploadedDocsTitle}>
                  {t('profile:edit.uploadedDocsTitle', {
                    count: userProfile.documents.length,
                  })}
                </Text>
                {userProfile.documents.map((doc, idx) => {
                  const isDeleting = Boolean(
                    doc.name && deletingDocId === doc.name,
                  );
                  return (
                    <View key={doc.name || idx} style={styles.uploadedDocRow}>
                      <View style={styles.uploadedDocInfo}>
                        <Text style={styles.uploadedDocType}>
                          {translateDocType(doc.document_type)}
                        </Text>
                        <Text style={styles.uploadedDocMeta} numberOfLines={1}>
                          {doc.masked_number ||
                            doc.document_file ||
                            doc.uploaded_on ||
                            t('common:labels.verified')}
                        </Text>
                      </View>
                      {doc.name ? (
                        <View style={styles.docRowActions}>
                          <TouchableOpacity
                            onPress={() => startReplaceDoc(doc)}
                            disabled={isDeleting || uploadingDoc}
                            style={styles.docActionBtn}
                            hitSlop={6}
                          >
                            <RefreshCw
                              size={15}
                              color={colors.primary.DEFAULT}
                            />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => handleDeleteDoc(doc)}
                            disabled={isDeleting || uploadingDoc}
                            style={styles.docActionBtn}
                            hitSlop={6}
                          >
                            {isDeleting ? (
                              <ActivityIndicator
                                size="small"
                                color={colors.status.dangerText}
                              />
                            ) : (
                              <Trash2
                                size={15}
                                color={colors.status.dangerText}
                              />
                            )}
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <CircleCheck
                          size={16}
                          color={colors.status.successText}
                        />
                      )}
                    </View>
                  );
                })}
              </View>
            ) : null}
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
  docBannerGap: {
    marginTop: 10,
    marginBottom: 4,
  },
  uploadedDocsList: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    gap: 8,
  },
  uploadedDocsTitle: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
  },
  uploadedDocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  uploadedDocInfo: {
    flex: 1,
  },
  uploadedDocType: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  uploadedDocMeta: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    marginTop: 2,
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
  row2: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
  subHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  addMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.primary.soft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    marginTop: 8,
  },
  addMiniBtnText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  childBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    padding: 10,
    marginTop: 6,
  },
  childBoxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  childBoxTitle: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
  },
  replaceBanner: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.primary.soft,
    borderRadius: borderRadius.lg,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  replaceBannerText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
    flex: 1,
  },
  replaceCancelText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.status.dangerText,
    marginLeft: 8,
  },
  docRowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  docActionBtn: {
    padding: 6,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingBottom: 14,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  photoPreviewBox: {
    width: 68,
    height: 68,
    borderRadius: 18,
    backgroundColor: colors.primary.light,
    borderWidth: 1.5,
    borderColor: colors.primary.soft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoPreviewImage: {
    width: 68,
    height: 68,
  },
  photoFallbackText: {
    fontSize: 22,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  photoMetaCol: {
    flex: 1,
  },
  photoTitle: {
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  photoSubtitle: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    marginTop: 2,
  },
  photoActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  photoUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.primary.soft,
    borderRadius: borderRadius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  photoUploadBtnText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  photoRemoveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.status.dangerBg,
    borderWidth: 1,
    borderColor: colors.status.dangerBorder,
    borderRadius: borderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  photoRemoveBtnText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.status.dangerText,
  },
  customTradeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderStyle: 'dashed',
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.primary.light,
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
});
