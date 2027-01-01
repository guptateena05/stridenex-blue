import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CompositeNavigationProp,
  useNavigation,
} from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  Award,
  Bell,
  Bookmark,
  Briefcase,
  Camera,
  ChevronRight,
  CircleQuestionMark,
  Clock,
  Eye,
  FileText,
  FolderLock,
  GraduationCap,
  IndianRupee,
  Languages,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  Wrench,
} from 'lucide-react-native';
import { MainStackParamList, MainTabParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import {
  formatLocalizedNumber,
  translateAvailability,
  translateCategory,
  translateDocType,
  translateEmploymentStatus,
  translatePayUnit,
  translateProficiency,
} from '@/localization';
import { LanguageToggle } from '@/components/LanguageToggle';
import { AuthorizedImage } from '@/components/AuthorizedImage';
import { WorkerDocumentViewerModal } from '@/components/WorkerDocumentViewerModal';
import {
  ChangePasswordModal,
  UpdateEmailModal,
} from '@/components/AccountSecurityModals';
import {
  CircularProgressRing,
  GradientSurface,
  InteractiveScaleCard,
  PulseStatusDot,
} from '@/components/VisualKit';
import { pickUploadAsset } from '@/utils/filePicker';
import { AppAlert } from '@/utils/appAlert';
import { isUnsetOrDummyEmail } from '@/utils/email';
import { formatCoordsShort, hasValidGpsCoords } from '@/utils/geolocation';
import { useResolvedGpsLabel } from '@/hooks/useResolvedGpsLabel';
import { WorkerDocumentRow, WorkerDocumentViewParams } from '@/types';
import { borderRadius, colors, spacing, typography } from '@/theme';

type ProfileNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'ProfileTab'>,
  NativeStackNavigationProp<MainStackParamList>
>;

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<ProfileNavProp>();
  const { t } = useTranslation(['profile', 'settings', 'common']);
  const {
    authTokenHeader,
    userProfile,
    applications,
    savedJobIds,
    workItems,
    notifications,
    settings,
    refreshProfileFromServer,
    saveRemoteProfile,
    deleteDocumentFromLocker,
    toggleAvailabilityStatus,
    logout,
  } = useApp();

  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [updatingPhoto, setUpdatingPhoto] = useState(false);
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);
  const [emailModalVisible, setEmailModalVisible] = useState(false);
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);

  const hasUpdatedEmail = !isUnsetOrDummyEmail(userProfile.userEmail);

  useEffect(() => {
    refreshProfileFromServer();
  }, [refreshProfileFromServer]);

  const completedWorkCount = useMemo(
    () => workItems.filter(w => w.stage === 'completed').length,
    [workItems],
  );

  const profileCompleteness = useMemo(() => {
    const checks = [
      Boolean(userProfile.firstName?.trim()),
      Boolean(userProfile.primaryTrade?.trim()),
      Boolean(userProfile.city?.trim() || userProfile.areaLocality?.trim()),
      Boolean(userProfile.expectedSalary > 0),
      Boolean(userProfile.skills && userProfile.skills.length > 0),
      Boolean(userProfile.documents && userProfile.documents.length > 0),
      Boolean(userProfile.profilePhoto),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [
    userProfile.areaLocality,
    userProfile.city,
    userProfile.documents,
    userProfile.expectedSalary,
    userProfile.firstName,
    userProfile.primaryTrade,
    userProfile.profilePhoto,
    userProfile.skills,
  ]);

  const initials = `${userProfile.firstName.charAt(0)}${userProfile.lastName.charAt(0)}`.toUpperCase();

  const gpsLocationLabel = useResolvedGpsLabel(
    userProfile.locationMode,
    userProfile.latitude,
    userProfile.longitude,
    userProfile.areaLocality,
  );

  const cityDisplay =
    gpsLocationLabel ||
    userProfile.city ||
    '—';

  const personalLocationDetail =
    userProfile.locationMode === 'GPS Auto-Detect' &&
    hasValidGpsCoords(userProfile.latitude, userProfile.longitude) &&
    userProfile.latitude != null &&
    userProfile.longitude != null
      ? `${cityDisplay} (${formatCoordsShort(userProfile.latitude, userProfile.longitude)})`
      : cityDisplay;

  const tradeDisplay =
    userProfile.primaryTrade || translateCategory(userProfile.skill);

  const experienceLabel =
    userProfile.yearsOfExperience > 0
      ? t('common:labels.yrs', { count: userProfile.yearsOfExperience })
      : t('profile:edit.expFresher');

  const preferredCityValue =
    settings.preferredCity === 'All'
      ? cityDisplay
      : settings.preferredCity;

  const skillsText = useMemo(() => {
    if (userProfile.skills && userProfile.skills.length > 0) {
      return userProfile.skills
        .map(s =>
          s.proficiency
            ? `${s.skill_name} (${translateProficiency(s.proficiency)})`
            : s.skill_name,
        )
        .join(', ');
    }
    return userProfile.skillsListEn || userProfile.skillsListHi;
  }, [
    userProfile.skills,
    userProfile.skillsListEn,
    userProfile.skillsListHi,
  ]);

  const skillChips = useMemo(() => {
    if (userProfile.skills && userProfile.skills.length > 0) {
      return userProfile.skills
        .filter(s => Boolean(s.skill_name?.trim()))
        .map(s => ({
          label: s.skill_name.trim(),
          proficiency: s.proficiency
            ? translateProficiency(s.proficiency)
            : undefined,
        }));
    }
    const raw = userProfile.skillsListEn || userProfile.skillsListHi || '';
    return raw
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
      .map(label => ({ label, proficiency: undefined }));
  }, [userProfile.skills, userProfile.skillsListEn, userProfile.skillsListHi]);

  const secondaryTradeChips = useMemo(
    () =>
      (userProfile.secondaryTrades || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
    [userProfile.secondaryTrades],
  );

  const languageChips = useMemo(
    () =>
      (userProfile.languagesSpoken || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
    [userProfile.languagesSpoken],
  );

  const payUnitDisplay =
    translatePayUnit(userProfile.expectedPayUnit) ||
    t('common:labels.perMonth');

  const [viewerDoc, setViewerDoc] = useState<{
    title: string;
    subtitle?: string;
    viewParams: WorkerDocumentViewParams;
  } | null>(null);

  const formattedExpectedSalary =
    userProfile.expectedSalary > 0
      ? `₹${formatLocalizedNumber(userProfile.expectedSalary)} / ${payUnitDisplay}`
      : '—';

  const isAvailable = userProfile.availabilityStatus === 'Available for Work';

  const handleToggleAvailability = async () => {
    setTogglingAvailability(true);
    try {
      await toggleAvailabilityStatus();
    } catch (err) {
      AppAlert.alert(
        t('profile:sections.availability'),
        err instanceof Error ? err.message : t('common:errors.generic'),
      );
    } finally {
      setTogglingAvailability(false);
    }
  };

  const handleLogout = () => {
    AppAlert.alert(
      t('profile:logoutConfirmTitle'),
      t('profile:logoutConfirmMsg'),
      [
        { text: t('common:actions.cancel'), style: 'cancel' },
        {
          text: t('profile:menu.logout'),
          style: 'destructive',
          onPress: () => {
            logout();
          },
        },
      ],
    );
  };

  const pickAndUploadPhoto = async () => {
    try {
      const asset = await pickUploadAsset('image');
      if (!asset) return;
      setUpdatingPhoto(true);
      await saveRemoteProfile({ profilePhotoFile: asset });
    } catch (err) {
      AppAlert.alert(
        t('profile:edit.profilePhoto'),
        err instanceof Error ? err.message : t('profile:edit.errPhotoUpload'),
      );
    } finally {
      setUpdatingPhoto(false);
    }
  };

  const removeProfilePhoto = async () => {
    setUpdatingPhoto(true);
    try {
      await saveRemoteProfile({ profile_photo: null });
    } catch (err) {
      AppAlert.alert(
        t('profile:edit.profilePhoto'),
        err instanceof Error ? err.message : t('profile:edit.errPhotoRemove'),
      );
    } finally {
      setUpdatingPhoto(false);
    }
  };

  const handleAvatarPress = () => {
    if (updatingPhoto) return;
    if (!userProfile.profilePhoto) {
      pickAndUploadPhoto();
      return;
    }
    AppAlert.alert(
      t('profile:edit.profilePhoto'),
      t('profile:edit.photoActionsMsg'),
      [
        {
          text: t('common:actions.view'),
          onPress: () =>
            setViewerDoc({
              title: t('profile:edit.profilePhoto'),
              subtitle: `${userProfile.firstName} ${userProfile.lastName}`.trim(),
              viewParams: { file_type: 'profile_photo' },
            }),
        },
        { text: t('profile:edit.changePhoto'), onPress: pickAndUploadPhoto },
        {
          text: t('profile:edit.removePhoto'),
          style: 'destructive',
          onPress: removeProfilePhoto,
        },
        { text: t('common:actions.cancel'), style: 'cancel' },
      ],
    );
  };

  const handleDeleteDocument = (doc: WorkerDocumentRow) => {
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
            setDeletingDocId(docId);
            try {
              await deleteDocumentFromLocker(docId);
            } catch (err) {
              AppAlert.alert(
                t('profile:sections.documentLocker'),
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
      {/* Clean White Top Bar */}
      <View style={styles.topHeader}>
        <Text style={styles.topHeaderTitle}>{t('profile:title')}</Text>
        <LanguageToggle compactPill />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Featured Gradient Digital Profile Card */}
        <GradientSurface variant="blue" style={styles.blueCard}>
          <View style={styles.identityRow}>
            <TouchableOpacity
              onPress={handleAvatarPress}
              disabled={updatingPhoto}
              activeOpacity={0.85}
              style={styles.avatarWrapper}
              accessibilityLabel={t('profile:edit.profilePhoto')}
            >
              <View style={styles.avatarSquare}>
                {updatingPhoto ? (
                  <ActivityIndicator
                    size="small"
                    color={colors.primary.DEFAULT}
                  />
                ) : (
                  <AuthorizedImage
                    uri={userProfile.profilePhoto}
                    authHeader={authTokenHeader}
                    style={styles.avatarImage}
                    resizeMode="cover"
                    fallback={
                      <Text style={styles.avatarText}>{initials || 'U'}</Text>
                    }
                  />
                )}
              </View>
              <View style={styles.cameraBadge}>
                <Camera size={12} color="#FFFFFF" />
              </View>
            </TouchableOpacity>

            <View style={styles.identityBody}>
              <Text style={styles.workerName}>
                {userProfile.firstName} {userProfile.lastName}
              </Text>
              {userProfile.headline ? (
                <Text style={styles.workerHeadline} numberOfLines={1}>
                  {userProfile.headline}
                </Text>
              ) : null}
              <Text style={styles.workerPhone}>
                +91 {userProfile.mobile} • {cityDisplay}
              </Text>
              <View style={styles.verifiedRow}>
                <Award size={14} color="#FFFFFF" />
                <Text style={styles.verifiedText}>
                  {tradeDisplay} • {t('profile:verifiedWorker')}
                </Text>
              </View>
            </View>

            <CircularProgressRing
              percent={profileCompleteness}
              size={52}
              strokeWidth={5}
              fillColor="#34D399"
              trackColor="rgba(255,255,255,0.25)"
            />
          </View>

          <View style={styles.availRow}>
            {/* Interactive Availability Status Pill (PDF 5.3) */}
            <TouchableOpacity
              onPress={handleToggleAvailability}
              disabled={togglingAvailability}
              activeOpacity={0.85}
              style={[
                styles.availabilityPill,
                isAvailable ? styles.availOnline : styles.availBusy,
              ]}
            >
              {togglingAvailability ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <PulseStatusDot active={isAvailable} />
              )}
              <Text style={styles.availabilityText}>
                {translateAvailability(userProfile.availabilityStatus)}
              </Text>
            </TouchableOpacity>
            <Text style={styles.completenessLabel}>
              {t('profile:completeness', { percent: profileCompleteness })}
            </Text>
          </View>

          <View style={styles.blueDivider} />

          <View style={styles.statsRow}>
            <TouchableOpacity
              onPress={() => navigation.navigate('MyApplications')}
              style={styles.statCol}
              activeOpacity={0.8}
            >
              <Text style={styles.statNumber}>{applications.length}</Text>
              <Text style={styles.statLabel}>{t('profile:stats.applications')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate('SavedJobs')}
              style={styles.statCol}
              activeOpacity={0.8}
            >
              <Text style={styles.statNumber}>{savedJobIds.length}</Text>
              <Text style={styles.statLabel}>{t('profile:stats.saved')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate('WorkTab')}
              style={styles.statCol}
              activeOpacity={0.8}
            >
              <Text style={styles.statNumber}>{completedWorkCount}</Text>
              <Text style={styles.statLabel}>{t('profile:stats.completed')}</Text>
            </TouchableOpacity>
          </View>
        </GradientSurface>

        {/* Quick Graphical Action Row */}
        <View style={styles.quickActionRow}>
          <InteractiveScaleCard
            onPress={() => navigation.navigate('EditProfile')}
            style={styles.quickActionTileWrap}
          >
            <View style={styles.quickActionTile}>
              <View style={[styles.quickActionIcon, styles.iconHaloBlue]}>
                <Pencil size={17} color={colors.primary.DEFAULT} />
              </View>
              <Text style={styles.quickActionLabel} numberOfLines={2}>
                {t('profile:menu.editProfile')}
              </Text>
            </View>
          </InteractiveScaleCard>

          <InteractiveScaleCard
            onPress={() => navigation.navigate('Settings')}
            style={styles.quickActionTileWrap}
          >
            <View style={styles.quickActionTile}>
              <View style={[styles.quickActionIcon, styles.iconHaloPurple]}>
                <Settings size={17} color={colors.status.purpleText} />
              </View>
              <Text style={styles.quickActionLabel} numberOfLines={2}>
                {t('profile:menu.settings')}
              </Text>
            </View>
          </InteractiveScaleCard>

          <InteractiveScaleCard
            onPress={() => navigation.navigate('HelpSupport')}
            style={styles.quickActionTileWrap}
          >
            <View style={styles.quickActionTile}>
              <View style={[styles.quickActionIcon, styles.iconHaloAmber]}>
                <CircleQuestionMark size={17} color={colors.accent.DEFAULT} />
              </View>
              <Text style={styles.quickActionLabel} numberOfLines={2}>
                {t('profile:menu.help')}
              </Text>
            </View>
          </InteractiveScaleCard>
        </View>

        {/* Personal Information Card */}
        <View style={styles.infoCard}>
          <View style={styles.infoHeaderRow}>
            <View style={styles.sectionTitleGroup}>
              <View style={[styles.sectionIconBox, styles.iconHaloBlue]}>
                <User size={16} color={colors.primary.DEFAULT} />
              </View>
              <Text style={styles.infoCardTitle}>
                {t('profile:sections.personalInfo')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate('EditProfile')}
              activeOpacity={0.75}
              style={styles.editPillBtn}
            >
              <Pencil size={12} color={colors.primary.DEFAULT} />
              <Text style={styles.editLinkText}>
                {t('common:actions.edit')}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.cardDivider} />

          <View style={styles.tileGrid}>
            <View style={styles.subTile}>
              <Text style={styles.fieldLabel}>
                {t('profile:sections.firstName')}
              </Text>
              <Text style={styles.fieldValue} numberOfLines={1}>
                {userProfile.firstName}
              </Text>
            </View>
            <View style={styles.subTile}>
              <Text style={styles.fieldLabel}>
                {t('profile:sections.lastName')}
              </Text>
              <Text style={styles.fieldValue} numberOfLines={1}>
                {userProfile.lastName || '—'}
              </Text>
            </View>
          </View>

          <View style={[styles.tileGrid, styles.tileGridGap]}>
            <View style={styles.subTile}>
              <View style={styles.subTileIconRow}>
                <Phone size={12} color={colors.primary.DEFAULT} />
                <Text style={styles.fieldLabel}>
                  {t('profile:sections.mobile')}
                </Text>
              </View>
              <Text style={styles.fieldValue} numberOfLines={1}>
                +91 {userProfile.mobile}
              </Text>
            </View>
            <View style={styles.subTile}>
              <View style={styles.subTileIconRow}>
                <MapPin size={12} color={colors.primary.DEFAULT} />
                <Text style={styles.fieldLabel}>
                  {t('profile:sections.location')}
                </Text>
              </View>
              <Text style={styles.fieldValue} numberOfLines={2}>
                {personalLocationDetail}
              </Text>
            </View>
          </View>

          <View style={styles.emailStrip}>
            {hasUpdatedEmail ? (
              <View style={styles.emailInfoCol}>
                <View style={styles.docTitleRow}>
                  <Mail size={14} color={colors.primary.DEFAULT} />
                  <Text style={styles.fieldLabel}>
                    {t('settings:security.emailLabel')}
                  </Text>
                </View>
                <Text style={styles.fieldValue} numberOfLines={1}>
                  {userProfile.userEmail}
                </Text>
              </View>
            ) : (
              <View style={styles.docTitleRow}>
                <Mail size={15} color={colors.text.muted} />
                <Text style={styles.fieldLabel}>
                  {t('settings:security.emailLabel')}
                </Text>
              </View>
            )}
            <TouchableOpacity
              onPress={() => setEmailModalVisible(true)}
              activeOpacity={0.8}
              style={styles.emailActionBtn}
            >
              <Text style={styles.editLinkText}>
                {t('settings:security.updateEmailBtn')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Work Information Card */}
        <View style={styles.infoCard}>
          <View style={styles.sectionTitleGroup}>
            <View style={[styles.sectionIconBox, styles.iconHaloEmerald]}>
              <Briefcase size={16} color={colors.status.successText} />
            </View>
            <Text style={styles.infoCardTitle}>
              {t('profile:sections.workInfo')}
            </Text>
          </View>

          <View style={styles.cardDivider} />

          <View style={styles.tileGrid}>
            <View style={styles.subTile}>
              <View style={styles.subTileIconRow}>
                <GraduationCap size={12} color={colors.primary.DEFAULT} />
                <Text style={styles.fieldLabel}>
                  {t('onboarding:highestQualificationLabel')}
                </Text>
              </View>
              <Text style={styles.fieldValue} numberOfLines={2}>
                {userProfile.highestQualification || '—'}
              </Text>
            </View>
            {userProfile.specialization ? (
              <View style={styles.subTile}>
                <Text style={styles.fieldLabel}>
                  {t('onboarding:specializationLabel')}
                </Text>
                <Text style={styles.fieldValue} numberOfLines={2}>
                  {userProfile.specialization}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={[styles.tileGrid, styles.tileGridGap]}>
            <View style={styles.subTile}>
              <View style={styles.subTileIconRow}>
                <Wrench size={12} color={colors.accent.DEFAULT} />
                <Text style={styles.fieldLabel}>
                  {t('profile:sections.primaryTrade')}
                </Text>
              </View>
              <Text style={styles.fieldValue} numberOfLines={2}>
                {tradeDisplay}
              </Text>
            </View>
            <View style={styles.subTile}>
              <View style={styles.subTileIconRow}>
                <Clock size={12} color={colors.primary.DEFAULT} />
                <Text style={styles.fieldLabel}>
                  {t('profile:stats.experience')}
                </Text>
              </View>
              <Text style={styles.fieldValue} numberOfLines={1}>
                {experienceLabel}
              </Text>
            </View>
          </View>

          <View style={[styles.tileGrid, styles.tileGridGap]}>
            <View style={styles.subTile}>
              <View style={styles.subTileIconRow}>
                <MapPin size={12} color={colors.primary.DEFAULT} />
                <Text style={styles.fieldLabel}>
                  {t('profile:sections.preferredLocation')}
                </Text>
              </View>
              <Text style={styles.fieldValue} numberOfLines={2}>
                {preferredCityValue}
              </Text>
            </View>
            <View style={[styles.subTile, styles.salarySubTile]}>
              <View style={styles.subTileIconRow}>
                <IndianRupee size={12} color={colors.status.successText} />
                <Text style={styles.fieldLabel}>
                  {t('profile:stats.expectedPay')}
                </Text>
              </View>
              <Text style={styles.salaryValue} numberOfLines={2}>
                {formattedExpectedSalary}
              </Text>
            </View>
          </View>

          <View style={styles.skillsDivider} />
          <View style={styles.subTileIconRow}>
            <Sparkles size={13} color={colors.primary.DEFAULT} />
            <Text style={styles.fieldLabel}>
              {t('profile:sections.skills')}
            </Text>
          </View>
          {skillChips.length > 0 ? (
            <View style={styles.chipWrap}>
              {skillChips.map((chip, idx) => (
                <View key={`${chip.label}-${idx}`} style={styles.skillPill}>
                  <Text style={styles.skillPillText}>{chip.label}</Text>
                  {chip.proficiency ? (
                    <Text style={styles.skillPillSub}>
                      • {chip.proficiency}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.skillsValue}>{skillsText || '—'}</Text>
          )}

          {secondaryTradeChips.length > 0 ? (
            <>
              <View style={styles.skillsDivider} />
              <Text style={styles.fieldLabel}>
                {t('profile:sections.secondaryTrades')}
              </Text>
              <View style={styles.chipWrap}>
                {secondaryTradeChips.map((item, idx) => (
                  <View key={`${item}-${idx}`} style={styles.neutralPill}>
                    <Text style={styles.neutralPillText}>{item}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}

          {languageChips.length > 0 ? (
            <>
              <View style={styles.skillsDivider} />
              <View style={styles.subTileIconRow}>
                <Languages size={13} color={colors.status.purpleText} />
                <Text style={styles.fieldLabel}>
                  {t('profile:sections.languagesSpoken')}
                </Text>
              </View>
              <View style={styles.chipWrap}>
                {languageChips.map((lang, idx) => (
                  <View key={`${lang}-${idx}`} style={styles.langPill}>
                    <Text style={styles.langPillText}>{lang}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}

          {userProfile.resumeUrl ? (
            <>
              <View style={styles.skillsDivider} />
              <View style={styles.docItemTile}>
                <View style={[styles.docMiniIcon, styles.iconHaloBlue]}>
                  <FileText size={16} color={colors.primary.DEFAULT} />
                </View>
                <View style={styles.docInfoCol}>
                  <Text style={styles.fieldLabel}>
                    {t('profile:sections.resume')}
                  </Text>
                  <Text style={styles.docNum} numberOfLines={1}>
                    {userProfile.resumeUrl.split('/').pop() ||
                      userProfile.resumeUrl}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() =>
                    setViewerDoc({
                      title: t('profile:sections.resume'),
                      subtitle: userProfile.resumeUrl?.split('/').pop(),
                      viewParams: { file_type: 'resume' },
                    })
                  }
                  style={styles.docViewBtn}
                  activeOpacity={0.8}
                >
                  <Eye size={14} color={colors.primary.DEFAULT} />
                  <Text style={styles.docViewBtnText}>
                    {t('common:actions.view')}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          ) : null}
        </View>

        {/* Certifications Card (PDF 5.1 / 5.2) */}
        {userProfile.certifications.length > 0 ? (
          <View style={styles.infoCard}>
            <View style={styles.sectionTitleGroup}>
              <View style={[styles.sectionIconBox, styles.iconHaloAmber]}>
                <Award size={16} color={colors.accent.DEFAULT} />
              </View>
              <Text style={styles.infoCardTitle}>
                {t('profile:sections.certifications')}
              </Text>
            </View>
            <View style={styles.cardDivider} />
            {userProfile.certifications.map((cert, idx) => (
              <View
                key={`${cert.certificate_name}-${idx}`}
                style={styles.docItemTile}
              >
                <View style={[styles.docMiniIcon, styles.iconHaloAmber]}>
                  <ShieldCheck size={15} color={colors.accent.DEFAULT} />
                </View>
                <View style={styles.docInfoCol}>
                  <Text style={styles.docType}>{cert.certificate_name}</Text>
                  <Text style={styles.docNum}>
                    {cert.issuing_authority || t('common:labels.verified')}
                  </Text>
                </View>
                {cert.name || cert.certificate_file ? (
                  <TouchableOpacity
                    onPress={() =>
                      setViewerDoc({
                        title: cert.certificate_name,
                        subtitle:
                          cert.issuing_authority ||
                          cert.certificate_file?.split('/').pop(),
                        viewParams: cert.name
                          ? { certification_id: cert.name }
                          : { file_url: cert.certificate_file || '' },
                      })
                    }
                    style={styles.docViewBtn}
                    activeOpacity={0.8}
                  >
                    <Eye size={14} color={colors.primary.DEFAULT} />
                    <Text style={styles.docViewBtnText}>
                      {t('common:actions.view')}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}

        {/* Work History Card (PDF 5.1 / 5.2) */}
        {userProfile.workHistory.length > 0 ? (
          <View style={styles.infoCard}>
            <View style={styles.sectionTitleGroup}>
              <View style={[styles.sectionIconBox, styles.iconHaloPurple]}>
                <Clock size={16} color={colors.status.purpleText} />
              </View>
              <Text style={styles.infoCardTitle}>
                {t('profile:sections.workHistory')}
              </Text>
            </View>
            <View style={styles.cardDivider} />
            {userProfile.workHistory.map((item, idx) => (
              <View
                key={`${item.company_name}-${item.start_date}-${idx}`}
                style={styles.historyItemCard}
              >
                <View style={styles.historyTimelineDot} />
                <View style={styles.docInfoCol}>
                  <Text style={styles.docType}>
                    {item.role_title} • {item.company_name}
                  </Text>
                  <Text style={styles.docNum}>
                    {item.start_date} –{' '}
                    {item.employment_status === 'Currently Working'
                      ? translateEmploymentStatus('Currently Working')
                      : item.end_date || translateEmploymentStatus('Past Job')}
                    {item.location ? ` • ${item.location}` : ''}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {/* Document Locker Summary Card (PDF 5.6) */}
        <View style={styles.infoCard}>
          <View style={styles.infoHeaderRow}>
            <View style={styles.sectionTitleGroup}>
              <View style={[styles.sectionIconBox, styles.iconHaloBlue]}>
                <FolderLock size={16} color={colors.primary.DEFAULT} />
              </View>
              <Text style={styles.infoCardTitle}>
                {t('profile:sections.documentLocker')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate('EditProfile')}
              activeOpacity={0.75}
              style={styles.editPillBtn}
            >
              <Text style={styles.editLinkText}>
                {t('profile:sections.addDocumentBtn')}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.cardDivider} />

          {userProfile.documents.length > 0 ? (
            userProfile.documents.map((doc, idx) => {
              const isDeleting = Boolean(doc.name && deletingDocId === doc.name);
              const translatedDocType = translateDocType(doc.document_type);
              return (
                <View key={doc.name || idx} style={styles.docItemTile}>
                  <View style={[styles.docMiniIcon, styles.iconHaloEmerald]}>
                    <FileText size={15} color={colors.status.successText} />
                  </View>
                  <View style={styles.docInfoCol}>
                    <Text style={styles.docType}>{translatedDocType}</Text>
                    <Text style={styles.docNum} numberOfLines={1}>
                      {doc.masked_number ||
                        doc.uploaded_on ||
                        t('common:labels.verified')}
                    </Text>
                  </View>
                  <View style={styles.docActionsRow}>
                    {doc.name || doc.document_file ? (
                      <TouchableOpacity
                        onPress={() =>
                          setViewerDoc({
                            title: translatedDocType,
                            subtitle:
                              doc.masked_number ||
                              doc.document_file?.split('/').pop(),
                            viewParams: doc.name
                              ? { document_id: doc.name }
                              : { file_url: doc.document_file || '' },
                          })
                        }
                        style={styles.docViewBtn}
                        hitSlop={6}
                      >
                        <Eye size={14} color={colors.primary.DEFAULT} />
                        <Text style={styles.docViewBtnText}>
                          {t('common:actions.view')}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                    {doc.name ? (
                      <TouchableOpacity
                        onPress={() => handleDeleteDocument(doc)}
                        disabled={isDeleting}
                        style={styles.docDeleteBtn}
                        hitSlop={6}
                      >
                        {isDeleting ? (
                          <ActivityIndicator
                            size="small"
                            color={colors.status.dangerText}
                          />
                        ) : (
                          <Trash2 size={15} color={colors.status.dangerText} />
                        )}
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              );
            })
          ) : (
            <Text style={styles.emptyDocText}>
              {t('profile:sections.noDocumentsText')}
            </Text>
          )}
        </View>

        {/* Action Menu Card */}
        <View style={styles.menuCard}>
          <TouchableOpacity
            onPress={() => navigation.navigate('EditProfile')}
            style={styles.menuRow}
            activeOpacity={0.8}
          >
            <View style={styles.menuIconWrap}>
              <Pencil size={18} color={colors.primary.DEFAULT} />
            </View>
            <Text style={styles.menuTitle}>{t('profile:menu.editProfile')}</Text>
            <ChevronRight size={18} color={colors.text.muted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            onPress={() => navigation.navigate('SavedJobs')}
            style={styles.menuRow}
            activeOpacity={0.8}
          >
            <View style={styles.menuIconWrap}>
              <Bookmark size={18} color={colors.primary.DEFAULT} />
            </View>
            <Text style={styles.menuTitle}>{t('profile:menu.savedJobs')}</Text>
            <Text style={styles.menuCount}>{savedJobIds.length}</Text>
            <ChevronRight size={18} color={colors.text.muted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            onPress={() => navigation.navigate('MyApplications')}
            style={styles.menuRow}
            activeOpacity={0.8}
          >
            <View style={styles.menuIconWrap}>
              <FileText size={18} color={colors.primary.DEFAULT} />
            </View>
            <Text style={styles.menuTitle}>{t('profile:menu.applications')}</Text>
            <Text style={styles.menuCount}>{applications.length}</Text>
            <ChevronRight size={18} color={colors.text.muted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications')}
            style={styles.menuRow}
            activeOpacity={0.8}
          >
            <View style={styles.menuIconWrap}>
              <Bell size={18} color={colors.primary.DEFAULT} />
            </View>
            <Text style={styles.menuTitle}>{t('profile:menu.notifications')}</Text>
            <Text style={styles.menuCount}>{notifications.length}</Text>
            <ChevronRight size={18} color={colors.text.muted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            onPress={() => navigation.navigate('Settings')}
            style={styles.menuRow}
            activeOpacity={0.8}
          >
            <View style={styles.menuIconWrap}>
              <Settings size={18} color={colors.primary.DEFAULT} />
            </View>
            <Text style={styles.menuTitle}>{t('profile:menu.settings')}</Text>
            <ChevronRight size={18} color={colors.text.muted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            onPress={() => setPasswordModalVisible(true)}
            style={styles.menuRow}
            activeOpacity={0.8}
          >
            <View style={styles.menuIconWrap}>
              <Lock size={18} color={colors.primary.DEFAULT} />
            </View>
            <Text style={styles.menuTitle}>{t('profile:menu.changePassword')}</Text>
            <ChevronRight size={18} color={colors.text.muted} />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            onPress={() => navigation.navigate('HelpSupport')}
            style={styles.menuRow}
            activeOpacity={0.8}
          >
            <View style={styles.menuIconWrap}>
              <CircleQuestionMark size={18} color={colors.primary.DEFAULT} />
            </View>
            <Text style={styles.menuTitle}>{t('profile:menu.help')}</Text>
            <ChevronRight size={18} color={colors.text.muted} />
          </TouchableOpacity>
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          onPress={handleLogout}
          activeOpacity={0.85}
          style={styles.logoutBtn}
        >
          <LogOut size={18} color={colors.status.dangerText} />
          <Text style={styles.logoutText}>{t('profile:menu.logout')}</Text>
        </TouchableOpacity>
      </ScrollView>

      <WorkerDocumentViewerModal
        visible={Boolean(viewerDoc)}
        onClose={() => setViewerDoc(null)}
        title={viewerDoc?.title || t('profile:viewer.defaultTitle')}
        subtitle={viewerDoc?.subtitle}
        viewParams={viewerDoc?.viewParams || null}
      />

      <UpdateEmailModal
        visible={emailModalVisible}
        onClose={() => setEmailModalVisible(false)}
      />
      <ChangePasswordModal
        visible={passwordModalVisible}
        onClose={() => setPasswordModalVisible(false)}
      />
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
  topHeaderTitle: {
    fontSize: 21,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  scrollContent: {
    backgroundColor: colors.background.light,
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  blueCard: {
    borderRadius: borderRadius['2xl'],
    padding: spacing.md + 2,
    shadowColor: colors.primary.DEFAULT,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 14,
    elevation: 5,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarWrapper: {
    position: 'relative',
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarSquare: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 56,
    height: 56,
  },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#0F172A',
    borderWidth: 2,
    borderColor: colors.primary.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  identityBody: {
    flex: 1,
  },
  workerName: {
    fontSize: 19,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
  },
  workerHeadline: {
    fontSize: typography.fontSize.xs + 1,
    color: '#EFF6FF',
    marginTop: 1,
    fontWeight: typography.fontWeight.semibold,
  },
  workerPhone: {
    fontSize: typography.fontSize.xs + 1,
    color: '#DBEAFE',
    marginTop: 2,
    fontWeight: typography.fontWeight.medium,
  },
  verifiedRow: {
    marginTop: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  verifiedText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.inverse,
  },
  availRow: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  availabilityPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  completenessLabel: {
    fontSize: 11,
    color: '#DBEAFE',
    fontWeight: typography.fontWeight.bold,
  },
  availOnline: {
    backgroundColor: 'rgba(16, 185, 129, 0.28)',
  },
  availBusy: {
    backgroundColor: 'rgba(245, 158, 11, 0.28)',
  },
  availabilityText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
  },
  blueDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.22)',
    marginVertical: 14,
  },
  statsRow: {
    flexDirection: 'row',
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
  },
  statLabel: {
    fontSize: 12,
    color: '#DBEAFE',
    marginTop: 2,
    fontWeight: typography.fontWeight.medium,
  },
  infoCard: {
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  quickActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: spacing.md,
  },
  quickActionTileWrap: {
    flex: 1,
  },
  quickActionTile: {
    height: 92,
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  quickActionIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionLabel: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    textAlign: 'center',
    lineHeight: 14,
  },
  iconHaloBlue: {
    backgroundColor: colors.primary.light,
  },
  iconHaloEmerald: {
    backgroundColor: colors.status.successBg,
  },
  iconHaloAmber: {
    backgroundColor: colors.accent.light,
  },
  iconHaloPurple: {
    backgroundColor: colors.status.purpleBg,
  },
  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  sectionIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.primary.soft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
  },
  infoHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  docTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  infoCardTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  editLinkText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  cardDivider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: 12,
  },
  tileGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  tileGridGap: {
    marginTop: 10,
  },
  subTile: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#EEF2F6',
    borderRadius: borderRadius.xl,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  salarySubTile: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  subTileIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  emailStrip: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  emailInfoCol: {
    flex: 1,
    paddingRight: 10,
  },
  emailActionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary.light,
  },
  fieldLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.text.muted,
    fontWeight: typography.fontWeight.medium,
  },
  fieldValue: {
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginTop: 3,
  },
  salaryValue: {
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.status.successText,
    marginTop: 3,
  },
  skillsDivider: {
    height: 1,
    backgroundColor: colors.divider,
    marginTop: 14,
    marginBottom: 10,
  },
  skillsValue: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
    marginTop: 4,
    lineHeight: 20,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 8,
  },
  skillPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.primary.soft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
  },
  skillPillText: {
    fontSize: 12,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  skillPillSub: {
    fontSize: 11,
    fontWeight: typography.fontWeight.semibold,
    color: colors.primary.dark,
  },
  neutralPill: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
  },
  neutralPillText: {
    fontSize: 12,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
  },
  langPill: {
    backgroundColor: colors.status.purpleBg,
    borderWidth: 1,
    borderColor: colors.status.purpleBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
  },
  langPillText: {
    fontSize: 12,
    fontWeight: typography.fontWeight.semibold,
    color: colors.status.purpleText,
  },
  docItemTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#EEF2F6',
    borderRadius: borderRadius.xl,
    padding: 10,
    marginBottom: 8,
  },
  docMiniIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyItemCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#EEF2F6',
    borderRadius: borderRadius.xl,
    padding: 10,
    marginBottom: 8,
  },
  historyTimelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.status.purpleText,
    marginTop: 5,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    gap: 10,
  },
  docInfoCol: {
    flex: 1,
  },
  docType: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  docNum: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    marginTop: 1,
  },
  docActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  docViewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.border,
  },
  docViewBtnText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  docDeleteBtn: {
    padding: 6,
    borderRadius: borderRadius.md,
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: colors.status.dangerBorder,
  },
  historyRow: {
    paddingVertical: 6,
  },
  emptyDocText: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.muted,
  },
  menuCard: {
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  menuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.primary.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: {
    flex: 1,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  menuCount: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
    marginRight: 2,
  },
  menuDivider: {
    height: 1,
    backgroundColor: colors.divider,
  },
  logoutBtn: {
    marginTop: spacing.md,
    backgroundColor: '#FFF5F5',
    borderColor: colors.status.dangerBorder,
    borderWidth: 1,
    borderRadius: borderRadius['2xl'],
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: {
    color: colors.status.dangerText,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
});
