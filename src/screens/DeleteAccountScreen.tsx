import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  KeyboardAvoidingView,
  Modal,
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
  AlertTriangle,
  Check,
  CheckCircle2,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldAlert,
  Trash2,
  UserCheck,
} from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import {
  confirmAccountDeletion,
  getAccountDeletionPreview,
  requestWebDeletionOtp,
  verifyWebDeletionOtp,
} from '@/api/blueApi';
import { ScreenHeader } from '@/components/ScreenHeader';
import { AppAlert } from '@/utils/appAlert';
import { formatLocalizedDate, formatLocalizedNumber } from '@/localization';
import { AccountDeletionPreview } from '@/types';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'DeleteAccount'>;
type OtpChannel = 'mobile' | 'email';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DELETE_KEYWORD = 'DELETE';

function formatNestedValue(val: unknown): string {
  if (val == null || val === '' || val === false) return '';
  if (val === true) return '✓';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number') return String(val);
  if (Array.isArray(val)) {
    return val.map(formatNestedValue).filter(Boolean).join(', ');
  }
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    const direct =
      obj.message ||
      obj.description ||
      obj.summary ||
      obj.label ||
      obj.title ||
      obj.detail ||
      obj.note ||
      obj.reason ||
      obj.name;
    if (typeof direct === 'string' && direct.trim()) {
      const count = typeof obj.count === 'number' ? ` (${obj.count})` : '';
      return `${direct.trim()}${count}`;
    }
    return Object.entries(obj)
      .map(([subK, subV]) => {
        const subLabel = subK.replace(/_/g, ' ');
        if (subV == null || subV === '' || subV === false) return '';
        if (subV === true) return subLabel;
        const formattedSub = formatNestedValue(subV);
        return formattedSub ? `${subLabel}: ${formattedSub}` : '';
      })
      .filter(Boolean)
      .join(' • ');
  }
  return String(val);
}

function normalizeDisplayItems(value: unknown): string[] {
  if (!value) return [];
  if (typeof value === 'string') return value.trim() ? [value.trim()] : [];
  if (Array.isArray(value)) {
    return value.map(formatNestedValue).filter(Boolean);
  }
  if (typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .map(([k, v]) => {
        const label = k.replace(/_/g, ' ');
        if (v == null || v === false || v === '') return '';
        if (v === true) return label;
        if (Array.isArray(v)) {
          const joined = v.map(formatNestedValue).filter(Boolean).join(', ');
          return joined ? `${label}: ${joined}` : `${label}: ${v.length}`;
        }
        if (typeof v === 'object') {
          const nested = formatNestedValue(v);
          return nested ? `${label}: ${nested}` : label;
        }
        return `${label}: ${String(v)}`;
      })
      .filter(Boolean);
  }
  return [];
}

function normalizeMobileInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    return digits.slice(-10);
  }
  return digits.slice(0, 10);
}

export const DeleteAccountScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation(['settings', 'common']);
  const {
    isAuthenticated,
    userProfile,
    scrubAuthCredentialsOnly,
    clearDeletedAccountSession,
  } = useApp();

  // In-app preview state
  const [preview, setPreview] = useState<AccountDeletionPreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  // Guest OTP fallback state (supports Mobile Number or Email)
  const [otpChannel, setOtpChannel] = useState<OtpChannel>('mobile');
  const [mobileNo, setMobileNo] = useState(() =>
    normalizeMobileInput(userProfile.mobile || ''),
  );
  const [email, setEmail] = useState(() =>
    userProfile.userEmail && userProfile.userEmail.includes('@')
      ? userProfile.userEmail.trim()
      : '',
  );
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpExpiresSecondsLeft, setOtpExpiresSecondsLeft] = useState(0);
  const [otpSentBanner, setOtpSentBanner] = useState<string | null>(null);
  const [otpVerifiedBanner, setOtpVerifiedBanner] = useState<string | null>(
    null,
  );
  const [deletionToken, setDeletionToken] = useState('');

  // Shared deletion confirmation state
  const [reason, setReason] = useState('');
  const [acknowledgedTerms, setAcknowledgedTerms] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [statusFeedback, setStatusFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletionReceipt, setDeletionReceipt] = useState<{
    message: string;
    receipt: Record<string, unknown>;
  } | null>(null);

  const deletionReasons = useMemo(
    () => [
      t('settings:deleteAccount.reason1'),
      t('settings:deleteAccount.reason2'),
      t('settings:deleteAccount.reason3'),
      t('settings:deleteAccount.reason4'),
      t('settings:deleteAccount.reason5'),
    ],
    [t],
  );

  const loadAuthenticatedPreview = useCallback(async () => {
    setLoadingPreview(true);
    setPreviewError(null);
    try {
      const res = await getAccountDeletionPreview();
      const raw = res as unknown as Record<string, unknown>;
      const normalizedPreview: AccountDeletionPreview =
        raw?.preview && typeof raw.preview === 'object'
          ? (raw.preview as AccountDeletionPreview)
          : res;
      setPreview(normalizedPreview);
      if (normalizedPreview?.user?.email) {
        setEmail(normalizedPreview.user.email);
      }
      if (normalizedPreview?.user?.mobile_no) {
        setMobileNo(normalizeMobileInput(normalizedPreview.user.mobile_no));
      }
    } catch (err: unknown) {
      setPreviewError(
        err instanceof Error && err.message.trim()
          ? err.message
          : t('settings:deleteAccount.previewLoadFailed'),
      );
    } finally {
      setLoadingPreview(false);
    }
  }, [t]);

  useEffect(() => {
    if (isAuthenticated && !deletionReceipt) {
      void loadAuthenticatedPreview();
    }
  }, [isAuthenticated, deletionReceipt, loadAuthenticatedPreview]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (otpExpiresSecondsLeft <= 0) return;
    const timer = setInterval(() => {
      setOtpExpiresSecondsLeft(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpExpiresSecondsLeft]);

  const resetGuestOtpState = () => {
    if (otpSent || otpVerified || otp || deletionToken || preview) {
      setOtpSent(false);
      setOtpVerified(false);
      setOtp('');
      setResendCooldown(0);
      setOtpExpiresSecondsLeft(0);
      setOtpSentBanner(null);
      setOtpVerifiedBanner(null);
      setDeletionToken('');
      setPreview(null);
    }
    setStatusFeedback(null);
  };

  const handleChannelChange = (nextChannel: OtpChannel) => {
    if (nextChannel === otpChannel || deleting) return;
    setOtpChannel(nextChannel);
    resetGuestOtpState();
  };

  const handleMobileChange = (value: string) => {
    setMobileNo(normalizeMobileInput(value));
    resetGuestOtpState();
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    resetGuestOtpState();
  };

  const handleOtpChange = (value: string) => {
    const cleaned = value.replace(/\D/g, '').slice(0, 6);
    setOtp(cleaned);
    if (otpVerified) {
      setOtpVerified(false);
      setOtpVerifiedBanner(null);
      setDeletionToken('');
      setPreview(null);
    }
    setStatusFeedback(null);
  };

  const handleSendOtp = async () => {
    const cleanMobile = normalizeMobileInput(mobileNo);
    const cleanEmail = email.trim().toLowerCase();

    if (otpChannel === 'mobile') {
      if (!/^\d{10}$/.test(cleanMobile)) {
        setStatusFeedback({
          type: 'error',
          text: t('settings:deleteAccount.errValidMobile'),
        });
        return;
      }
    } else if (!cleanEmail || !EMAIL_PATTERN.test(cleanEmail)) {
      setStatusFeedback({
        type: 'error',
        text: t('settings:deleteAccount.errValidEmail'),
      });
      return;
    }

    setSendingOtp(true);
    setStatusFeedback(null);
    setOtpVerified(false);
    setOtp('');
    setOtpSentBanner(null);
    setOtpVerifiedBanner(null);
    setOtpExpiresSecondsLeft(0);
    setDeletionToken('');
    setPreview(null);

    try {
      const response = await requestWebDeletionOtp(
        otpChannel === 'mobile'
          ? { mobile_no: cleanMobile }
          : { email: cleanEmail },
      );
      const expirySeconds =
        typeof response?.expires_in_seconds === 'number' &&
        response.expires_in_seconds > 0
          ? response.expires_in_seconds
          : typeof response?.expires_in_minutes === 'number' &&
              response.expires_in_minutes > 0
            ? response.expires_in_minutes * 60
            : 600;
      const target = otpChannel === 'mobile' ? cleanMobile : cleanEmail;
      const sentMsg =
        response?.message ||
        t('settings:deleteAccount.otpSentDefault', { target });
      setOtpSent(true);
      setResendCooldown(60);
      setOtpExpiresSecondsLeft(expirySeconds);
      setOtpSentBanner(sentMsg);
    } catch (err: unknown) {
      setStatusFeedback({
        type: 'error',
        text:
          err instanceof Error && err.message.trim()
            ? err.message
            : t('settings:deleteAccount.errSendOtp'),
      });
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    const cleanMobile = normalizeMobileInput(mobileNo);
    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.trim();

    if (otpChannel === 'mobile' && !/^\d{10}$/.test(cleanMobile)) {
      setStatusFeedback({
        type: 'error',
        text: t('settings:deleteAccount.errValidMobile'),
      });
      return;
    }
    if (
      otpChannel === 'email' &&
      (!cleanEmail || !EMAIL_PATTERN.test(cleanEmail))
    ) {
      setStatusFeedback({
        type: 'error',
        text: t('settings:deleteAccount.errValidEmail'),
      });
      return;
    }
    if (!/^\d{6}$/.test(cleanOtp)) {
      setStatusFeedback({
        type: 'error',
        text: t('settings:deleteAccount.errOtpDigits'),
      });
      return;
    }

    setVerifyingOtp(true);
    setStatusFeedback(null);

    try {
      const response = await verifyWebDeletionOtp(
        otpChannel === 'mobile'
          ? { mobile_no: cleanMobile, otp: cleanOtp }
          : { email: cleanEmail, otp: cleanOtp },
      );
      if (!response?.success || !response?.deletion_token) {
        throw new Error(
          response?.message || t('settings:deleteAccount.errInvalidOtp'),
        );
      }
      setDeletionToken(response.deletion_token);
      setPreview(
        response.preview || ({ can_delete: true } as AccountDeletionPreview),
      );
      setOtpVerified(true);
      setOtpExpiresSecondsLeft(0);
      setOtpVerifiedBanner(
        response.message || t('settings:deleteAccount.otpVerifiedDefault'),
      );
    } catch (err: unknown) {
      setOtpVerified(false);
      setDeletionToken('');
      setPreview(null);
      setStatusFeedback({
        type: 'error',
        text:
          err instanceof Error && err.message.trim()
            ? err.message
            : t('settings:deleteAccount.errVerifyOtp'),
      });
    } finally {
      setVerifyingOtp(false);
    }
  };

  const blockers = useMemo(
    () => normalizeDisplayItems(preview?.blockers),
    [preview],
  );
  const warnings = useMemo(
    () => normalizeDisplayItems(preview?.warnings),
    [preview],
  );
  const willBeDeleted = useMemo(
    () => normalizeDisplayItems(preview?.will_be_deleted),
    [preview],
  );
  const willBeRetained = useMemo(
    () => normalizeDisplayItems(preview?.will_be_retained),
    [preview],
  );

  const blockedByBackend = preview
    ? preview.can_delete === false || blockers.length > 0
    : false;
  const identityReady = isAuthenticated
    ? Boolean(preview && !loadingPreview && !previewError)
    : Boolean(otpVerified && deletionToken);
  const canDelete =
    identityReady &&
    !blockedByBackend &&
    acknowledgedTerms &&
    !deleting &&
    !deletionReceipt;

  const finalizeSessionCleanup = useCallback(async () => {
    if (isAuthenticated || deletionReceipt) {
      await clearDeletedAccountSession();
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [clearDeletedAccountSession, deletionReceipt, isAuthenticated, navigation]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (deletionReceipt) {
        void finalizeSessionCleanup();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [deletionReceipt, finalizeSessionCleanup]);

  const handleConfirmDelete = async () => {
    if (!identityReady || confirmText.trim().toUpperCase() !== DELETE_KEYWORD) {
      return;
    }
    setDeleting(true);
    setStatusFeedback(null);

    try {
      const payload = isAuthenticated
        ? {
            confirm_text: DELETE_KEYWORD,
            reason: reason || undefined,
          }
        : otpChannel === 'mobile'
          ? {
              mobile_no: normalizeMobileInput(mobileNo),
              deletion_token: deletionToken,
              confirm_text: DELETE_KEYWORD,
              reason: reason || undefined,
            }
          : {
              email: email.trim().toLowerCase(),
              deletion_token: deletionToken,
              confirm_text: DELETE_KEYWORD,
              reason: reason || undefined,
            };

      const res = await confirmAccountDeletion(payload);
      setShowConfirmModal(false);

      if (res?.success === false) {
        throw new Error(
          res?.message || t('settings:deleteAccount.errGenericDelete'),
        );
      }

      // Immediately clear credentials so reopening the app cannot resume a deleted session
      await scrubAuthCredentialsOnly();

      const successMsg =
        (typeof res?.message === 'string' && res.message.trim()) ||
        t('settings:deleteAccount.receiptDefaultMsg');

      setDeletionReceipt({
        message: successMsg,
        receipt:
          (res?.receipt as Record<string, unknown> | undefined) ||
          (res as unknown as Record<string, unknown>),
      });

      AppAlert.alert(t('settings:deleteAccount.deletedAlertTitle'), successMsg, [
        { text: t('common:actions.ok') },
      ]);
    } catch (err: unknown) {
      setShowConfirmModal(false);
      setStatusFeedback({
        type: 'error',
        text:
          err instanceof Error && err.message.trim()
            ? err.message
            : t('settings:deleteAccount.errGenericDelete'),
      });
    } finally {
      setDeleting(false);
    }
  };

  const displayAccount =
    preview?.user?.email ||
    preview?.user?.mobile_no ||
    email ||
    mobileNo ||
    userProfile.mobile ||
    userProfile.userEmail ||
    t('settings:deleteAccount.defaultAccountName');

  const deletedSummaryEntries = useMemo(() => {
    const raw = deletionReceipt?.receipt?.deleted_summary;
    if (!raw || typeof raw !== 'object') return [];
    return Object.entries(raw as Record<string, unknown>).filter(
      ([, v]) => Number(v) > 0,
    );
  }, [deletionReceipt]);

  const retainedSummaryEntries = useMemo(() => {
    const raw = deletionReceipt?.receipt?.retained_summary;
    if (!raw || typeof raw !== 'object') return [];
    return Object.entries(raw as Record<string, unknown>).filter(
      ([, v]) => Number(v) > 0,
    );
  }, [deletionReceipt]);

  const handleBackPress = () => {
    if (deletionReceipt) {
      void finalizeSessionCleanup();
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScreenHeader
        title={t('settings:deleteAccount.title')}
        subtitle={t('settings:deleteAccount.subtitle')}
        onBack={handleBackPress}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Terms Banner */}
          <View style={styles.warningCard}>
            <View style={styles.warningIconWrap}>
              <AlertTriangle size={20} color="#DC2626" />
            </View>
            <View style={styles.warningBody}>
              <Text style={styles.warningTitle}>
                {t('settings:deleteAccount.termsTitle')}
              </Text>
              <Text style={styles.warningDesc}>
                {t('settings:deleteAccount.termsDesc')}
              </Text>
            </View>
          </View>

          {/* In-App Preview Loading / Error */}
          {isAuthenticated && loadingPreview && !deletionReceipt ? (
            <View style={styles.card}>
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
                <Text style={styles.loadingText}>
                  {t('settings:deleteAccount.loadingPreview')}
                </Text>
              </View>
            </View>
          ) : null}

          {isAuthenticated && previewError && !loadingPreview && !deletionReceipt ? (
            <View style={styles.card}>
              <View style={[styles.feedbackBox, styles.feedbackError]}>
                <Text style={styles.feedbackErrorText}>{previewError}</Text>
              </View>
              <TouchableOpacity
                style={styles.retryBtn}
                onPress={loadAuthenticatedPreview}
                activeOpacity={0.8}
              >
                <RefreshCw size={15} color={colors.text.inverse} />
                <Text style={styles.retryBtnText}>
                  {t('settings:deleteAccount.retryPreview')}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Guest OTP Fallback Card (when not authenticated) */}
          {!isAuthenticated && !deletionReceipt ? (
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <ShieldAlert size={18} color="#DC2626" />
                <Text style={styles.cardTitle}>
                  {t('settings:deleteAccount.verifyHeading')}
                </Text>
              </View>

              <View style={styles.channelRow}>
                <TouchableOpacity
                  onPress={() => handleChannelChange('mobile')}
                  activeOpacity={0.8}
                  style={[
                    styles.channelTab,
                    otpChannel === 'mobile' && styles.channelTabActive,
                  ]}
                >
                  <Phone
                    size={14}
                    color={
                      otpChannel === 'mobile'
                        ? colors.text.inverse
                        : colors.text.secondary
                    }
                  />
                  <Text
                    style={[
                      styles.channelTabText,
                      otpChannel === 'mobile' && styles.channelTabTextActive,
                    ]}
                  >
                    {t('settings:deleteAccount.mobileMode')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleChannelChange('email')}
                  activeOpacity={0.8}
                  style={[
                    styles.channelTab,
                    otpChannel === 'email' && styles.channelTabActive,
                  ]}
                >
                  <Mail
                    size={14}
                    color={
                      otpChannel === 'email'
                        ? colors.text.inverse
                        : colors.text.secondary
                    }
                  />
                  <Text
                    style={[
                      styles.channelTabText,
                      otpChannel === 'email' && styles.channelTabTextActive,
                    ]}
                  >
                    {t('settings:deleteAccount.emailMode')}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>
                {otpChannel === 'mobile'
                  ? t('settings:deleteAccount.mobileLabel')
                  : t('settings:deleteAccount.emailLabel')}
              </Text>
              <Text style={styles.fieldHint}>
                {otpChannel === 'mobile'
                  ? t('settings:deleteAccount.mobileHint')
                  : t('settings:deleteAccount.emailHint')}
              </Text>

              <View style={styles.inputActionRow}>
                <View
                  style={[
                    styles.inputWrap,
                    otpVerified && styles.inputWrapVerified,
                  ]}
                >
                  {otpChannel === 'mobile' ? (
                    <>
                      <Text style={styles.countryPrefix}>+91</Text>
                      <TextInput
                        style={styles.textInput}
                        value={mobileNo}
                        onChangeText={handleMobileChange}
                        placeholder={t('settings:deleteAccount.mobilePh')}
                        placeholderTextColor={colors.text.muted}
                        keyboardType="phone-pad"
                        maxLength={10}
                        editable={!deleting}
                      />
                    </>
                  ) : (
                    <>
                      <Mail size={16} color={colors.text.muted} />
                      <TextInput
                        style={styles.textInput}
                        value={email}
                        onChangeText={handleEmailChange}
                        placeholder={t('settings:deleteAccount.emailPh')}
                        placeholderTextColor={colors.text.muted}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        editable={!deleting}
                      />
                    </>
                  )}
                </View>

                <TouchableOpacity
                  style={[
                    styles.sendOtpBtn,
                    (sendingOtp || deleting || resendCooldown > 0) &&
                      styles.btnDisabled,
                  ]}
                  onPress={handleSendOtp}
                  disabled={sendingOtp || deleting || resendCooldown > 0}
                  activeOpacity={0.8}
                >
                  {sendingOtp ? (
                    <ActivityIndicator size="small" color={colors.text.inverse} />
                  ) : (
                    <Text style={styles.sendOtpBtnText}>
                      {otpSent
                        ? resendCooldown > 0
                          ? `${resendCooldown}s`
                          : t('settings:deleteAccount.resendBtn')
                        : t('settings:deleteAccount.sendOtpBtn')}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>

              {otpSent && otpSentBanner && !otpVerified ? (
                <View style={styles.inlineOtpSentBox}>
                  <CheckCircle2 size={15} color="#059669" />
                  <Text style={styles.inlineOtpSentText}>{otpSentBanner}</Text>
                  <Text style={styles.inlineOtpTimerText}>
                    {otpExpiresSecondsLeft > 0
                      ? `${Math.floor(otpExpiresSecondsLeft / 60)}:${String(
                          otpExpiresSecondsLeft % 60,
                        ).padStart(2, '0')}`
                      : t('settings:deleteAccount.expiredLabel')}
                  </Text>
                </View>
              ) : null}

              <View
                style={[
                  styles.otpBox,
                  otpVerified && styles.otpBoxVerified,
                  !otpSent && !otpVerified && styles.otpBoxInactive,
                ]}
              >
                <View style={styles.otpHeaderRow}>
                  <Text style={styles.fieldLabel}>
                    {t('settings:deleteAccount.otpLabel')}
                  </Text>
                  {otpVerified ? (
                    <View style={styles.verifiedBadge}>
                      <CheckCircle2 size={13} color="#059669" />
                      <Text style={styles.verifiedBadgeText}>
                        {t('settings:deleteAccount.verifiedBadge')}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.inputActionRow}>
                  <TextInput
                    style={[styles.otpInput, !otpSent && styles.otpInputDisabled]}
                    value={otp}
                    onChangeText={handleOtpChange}
                    placeholder={t('settings:deleteAccount.otpPh')}
                    placeholderTextColor={colors.text.muted}
                    keyboardType="number-pad"
                    maxLength={6}
                    editable={otpSent && !otpVerified && !deleting}
                  />
                  <TouchableOpacity
                    style={[
                      styles.verifyOtpBtn,
                      (!otpSent ||
                        otpVerified ||
                        verifyingOtp ||
                        deleting ||
                        otp.trim().length !== 6) &&
                        styles.verifyBtnDisabled,
                    ]}
                    onPress={handleVerifyOtp}
                    disabled={
                      !otpSent ||
                      otpVerified ||
                      verifyingOtp ||
                      deleting ||
                      otp.trim().length !== 6
                    }
                    activeOpacity={0.8}
                  >
                    {verifyingOtp ? (
                      <ActivityIndicator
                        size="small"
                        color={colors.text.inverse}
                      />
                    ) : (
                      <Text
                        style={[
                          styles.verifyOtpBtnText,
                          (!otpSent ||
                            otpVerified ||
                            otp.trim().length !== 6) &&
                            styles.verifyOtpBtnTextDisabled,
                        ]}
                      >
                        {otpVerified
                          ? t('settings:deleteAccount.verifiedBadge')
                          : t('settings:deleteAccount.verifyOtpBtn')}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>

                {otpVerified && otpVerifiedBanner ? (
                  <View style={styles.inlineOtpVerifiedBox}>
                    <CheckCircle2 size={15} color="#047857" />
                    <Text style={styles.inlineOtpVerifiedText}>
                      {otpVerifiedBanner}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* Account Deletion Preview Card */}
          {preview && !deletionReceipt ? (
            <View style={styles.card}>
              <View style={styles.userBanner}>
                <View style={styles.userIconBox}>
                  <UserCheck size={20} color={colors.primary.DEFAULT} />
                </View>
                <View style={styles.userBannerBody}>
                  <Text style={styles.userNameTxt}>
                    {preview.user?.full_name ||
                      `${userProfile.firstName} ${userProfile.lastName}`.trim() ||
                      t('settings:deleteAccount.defaultAccountName')}
                  </Text>
                  <Text style={styles.userEmailTxt} numberOfLines={2}>
                    {displayAccount}
                  </Text>
                  {Array.isArray(preview.user?.user_types) &&
                  preview.user.user_types.length > 0 ? (
                    <View style={styles.userTypesRow}>
                      {preview.user.user_types.map((userType, idx) => (
                        <View key={`${userType}-${idx}`} style={styles.userTypeChip}>
                          <Text style={styles.userTypeChipText}>
                            {userType}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              </View>

              {blockers.length > 0 ? (
                <View style={styles.blockerBox}>
                  <View style={styles.boxHeadingRow}>
                    <AlertCircle size={16} color="#DC2626" />
                    <Text style={styles.blockerHeading}>
                      {t('settings:deleteAccount.blockersTitle')}
                    </Text>
                  </View>
                  {blockers.map((item, idx) => (
                    <Text key={idx} style={styles.blockerText}>
                      • {item}
                    </Text>
                  ))}
                </View>
              ) : null}

              {warnings.length > 0 ? (
                <View style={styles.amberBox}>
                  <View style={styles.boxHeadingRow}>
                    <AlertTriangle size={16} color="#B45309" />
                    <Text style={styles.amberHeading}>
                      {t('settings:deleteAccount.warningsTitle')}
                    </Text>
                  </View>
                  {warnings.map((item, idx) => (
                    <Text key={idx} style={styles.amberText}>
                      • {item}
                    </Text>
                  ))}
                </View>
              ) : null}

              {willBeDeleted.length > 0 ? (
                <View style={styles.impactSection}>
                  <Text style={styles.impactRedTitle}>
                    {t('settings:deleteAccount.willDeleteTitle')}
                  </Text>
                  {willBeDeleted.map((item, idx) => (
                    <View key={idx} style={styles.termRow}>
                      <View style={styles.bulletDot} />
                      <Text style={styles.termText}>{item}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {willBeRetained.length > 0 ? (
                <View style={styles.impactSection}>
                  <Text style={styles.impactSlateTitle}>
                    {t('settings:deleteAccount.willRetainTitle')}
                  </Text>
                  {willBeRetained.map((item, idx) => (
                    <View key={idx} style={styles.termRow}>
                      <View style={[styles.bulletDot, styles.bulletDotMuted]} />
                      <Text style={styles.termText}>{item}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Summary of Consequences */}
          {!deletionReceipt ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                {t('settings:deleteAccount.whatHappensTitle')}
              </Text>
              <View style={styles.termList}>
                <View style={styles.termRow}>
                  <View style={styles.bulletDot} />
                  <Text style={styles.termText}>
                    <Text style={styles.termBold}>
                      {t('settings:deleteAccount.whatHappensPiiTitle')}{' '}
                    </Text>
                    {t('settings:deleteAccount.whatHappensPiiBody')}
                  </Text>
                </View>
                <View style={styles.termRow}>
                  <View style={styles.bulletDot} />
                  <Text style={styles.termText}>
                    <Text style={styles.termBold}>
                      {t('settings:deleteAccount.whatHappensRetainTitle')}{' '}
                    </Text>
                    {t('settings:deleteAccount.whatHappensRetainBody')}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          {/* Reason, Acknowledgement & Delete CTA */}
          {!deletionReceipt ? (
            <View style={styles.card}>
              <Text style={styles.fieldLabel}>
                {t('settings:deleteAccount.reasonLabel')}
              </Text>
              <View style={styles.reasonChipsWrap}>
                {deletionReasons.map(item => {
                  const selected = reason === item;
                  return (
                    <TouchableOpacity
                      key={item}
                      style={[
                        styles.reasonChip,
                        selected && styles.reasonChipSelected,
                      ]}
                      onPress={() => setReason(selected ? '' : item)}
                      disabled={deleting}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.reasonChipText,
                          selected && styles.reasonChipTextSelected,
                        ]}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setAcknowledgedTerms(prev => !prev)}
                disabled={deleting}
                activeOpacity={0.75}
              >
                <View
                  style={[
                    styles.checkboxBox,
                    acknowledgedTerms && styles.checkboxBoxChecked,
                  ]}
                >
                  {acknowledgedTerms ? (
                    <Check size={14} color={colors.text.inverse} />
                  ) : null}
                </View>
                <Text style={styles.checkboxLabel}>
                  {t('settings:deleteAccount.acknowledgeLabel')}
                </Text>
              </TouchableOpacity>

              {statusFeedback ? (
                <View
                  style={[
                    styles.feedbackBox,
                    statusFeedback.type === 'success'
                      ? styles.feedbackSuccess
                      : statusFeedback.type === 'error'
                        ? styles.feedbackError
                        : styles.feedbackInfo,
                  ]}
                >
                  <Text
                    style={[
                      styles.feedbackText,
                      statusFeedback.type === 'success'
                        ? styles.feedbackSuccessText
                        : statusFeedback.type === 'error'
                          ? styles.feedbackErrorText
                          : styles.feedbackInfoText,
                    ]}
                  >
                    {statusFeedback.text}
                  </Text>
                </View>
              ) : null}

              <TouchableOpacity
                style={[
                  styles.deleteButton,
                  !canDelete && styles.deleteButtonDisabled,
                ]}
                onPress={() => {
                  setConfirmText('');
                  setShowConfirmModal(true);
                }}
                disabled={!canDelete}
                activeOpacity={0.85}
              >
                {identityReady && !blockedByBackend ? (
                  <Trash2
                    size={18}
                    color={canDelete ? colors.text.inverse : colors.text.muted}
                  />
                ) : (
                  <Lock size={18} color={colors.text.muted} />
                )}
                <Text
                  style={[
                    styles.deleteButtonText,
                    !canDelete && styles.deleteButtonTextDisabled,
                  ]}
                >
                  {deleting
                    ? t('settings:deleteAccount.processingBtn')
                    : t('settings:deleteAccount.deleteBtn')}
                </Text>
              </TouchableOpacity>

              {blockedByBackend ? (
                <Text style={[styles.helperCaption, styles.helperCaptionDanger]}>
                  {t('settings:deleteAccount.resolveBlockersHint')}
                </Text>
              ) : !identityReady ? (
                <Text style={styles.helperCaption}>
                  {isAuthenticated
                    ? t('settings:deleteAccount.waitingPreviewHint')
                    : t('settings:deleteAccount.verifyOtpHint')}
                </Text>
              ) : !acknowledgedTerms ? (
                <Text style={styles.helperCaption}>
                  {t('settings:deleteAccount.acknowledgeHint')}
                </Text>
              ) : null}
            </View>
          ) : (
            /* Deletion Receipt View */
            <View style={styles.receiptCard}>
              <View style={styles.receiptHeader}>
                <CheckCircle2 size={24} color="#059669" />
                <View style={styles.receiptHeaderBody}>
                  <Text style={styles.receiptTitle}>
                    {t('settings:deleteAccount.receiptTitle')}
                  </Text>
                  <Text style={styles.receiptSub}>
                    {deletionReceipt.message}
                  </Text>
                </View>
              </View>

              <View style={styles.receiptSections}>
                <View style={styles.receiptDetailsBox}>
                  {deletionReceipt.receipt?.deleted_at ? (
                    <View style={styles.receiptRow}>
                      <Text style={styles.receiptKey}>
                        {t('settings:deleteAccount.deletedAtLabel')}
                      </Text>
                      <Text style={styles.receiptVal}>
                        {formatLocalizedDate(
                          String(deletionReceipt.receipt.deleted_at),
                        ) || String(deletionReceipt.receipt.deleted_at)}
                      </Text>
                    </View>
                  ) : null}

                  {Array.isArray(deletionReceipt.receipt?.user_types) &&
                  (deletionReceipt.receipt.user_types as unknown[]).length > 0 ? (
                    <View style={styles.receiptRow}>
                      <Text style={styles.receiptKey}>
                        {t('settings:deleteAccount.accountTypesLabel')}
                      </Text>
                      <Text style={styles.receiptVal}>
                        {(deletionReceipt.receipt.user_types as string[]).join(
                          ', ',
                        )}
                      </Text>
                    </View>
                  ) : null}

                  {deletedSummaryEntries.length > 0 ? (
                    <View style={styles.receiptSubGroup}>
                      <Text style={styles.receiptKey}>
                        {t('settings:deleteAccount.removedSummaryTitle')}
                      </Text>
                      {deletedSummaryEntries.map(([k, v]) => (
                        <View key={k} style={styles.receiptRow}>
                          <Text style={styles.receiptItemKey}>
                            • {k.replace(/_/g, ' ')}
                          </Text>
                          <Text style={styles.receiptVal}>
                            {formatLocalizedNumber(Number(v)) || String(v)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {retainedSummaryEntries.length > 0 ? (
                    <View style={styles.receiptSubGroup}>
                      <Text style={styles.receiptKey}>
                        {t('settings:deleteAccount.retainedSummaryTitle')}
                      </Text>
                      {retainedSummaryEntries.map(([k, v]) => (
                        <View key={k} style={styles.receiptRow}>
                          <Text style={styles.receiptItemKey}>
                            • {k.replace(/_/g, ' ')}
                          </Text>
                          <Text style={styles.receiptVal}>
                            {formatLocalizedNumber(Number(v)) || String(v)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>

                {deletionReceipt.receipt?.retention_policy_note ? (
                  <View style={styles.receiptDetailsBox}>
                    <Text style={styles.retentionPolicyHeading}>
                      {t('settings:deleteAccount.retentionPolicyTitle')}
                    </Text>
                    <Text style={styles.retentionPolicyBody}>
                      {String(deletionReceipt.receipt.retention_policy_note)}
                    </Text>
                  </View>
                ) : null}
              </View>

              <TouchableOpacity
                style={styles.doneBtn}
                onPress={() => {
                  void finalizeSessionCleanup();
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.doneBtnText}>
                  {t('settings:deleteAccount.continueBtn')}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Final Confirmation Modal requiring DELETE */}
      <Modal
        visible={showConfirmModal}
        transparent
        animationType="fade"
        onRequestClose={() => !deleting && setShowConfirmModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconCircle}>
              <Trash2 size={28} color="#DC2626" />
            </View>
            <Text style={styles.modalTitle}>
              {t('settings:deleteAccount.modalTitle')}
            </Text>
            <Text style={styles.modalMessage}>
              {t('settings:deleteAccount.modalMsg', { account: displayAccount })}
            </Text>

            <View style={styles.modalInputWrap}>
              <Text style={styles.modalInputLabel}>
                {t('settings:deleteAccount.modalTypeKeyword', {
                  keyword: DELETE_KEYWORD,
                })}
              </Text>
              <TextInput
                style={styles.modalConfirmInput}
                value={confirmText}
                onChangeText={setConfirmText}
                placeholder={DELETE_KEYWORD}
                placeholderTextColor={colors.text.muted}
                autoCapitalize="characters"
                autoCorrect={false}
                editable={!deleting}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowConfirmModal(false)}
                disabled={deleting}
                activeOpacity={0.8}
              >
                <Text style={styles.modalCancelText}>
                  {t('settings:deleteAccount.cancelBtn')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalDeleteBtn,
                  (confirmText.trim().toUpperCase() !== DELETE_KEYWORD ||
                    deleting) &&
                    styles.modalDeleteBtnDisabled,
                ]}
                onPress={handleConfirmDelete}
                disabled={
                  confirmText.trim().toUpperCase() !== DELETE_KEYWORD ||
                  deleting
                }
                activeOpacity={0.85}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color={colors.text.inverse} />
                ) : (
                  <Text style={styles.modalDeleteText}>
                    {t('settings:deleteAccount.confirmDeleteBtn')}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#FEF2F2',
    borderRadius: borderRadius['2xl'],
    borderWidth: 1,
    borderColor: '#FECACA',
    borderLeftWidth: 4,
    borderLeftColor: '#DC2626',
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  warningIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningBody: {
    flex: 1,
  },
  warningTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: '#991B1B',
    marginBottom: 4,
  },
  warningDesc: {
    fontSize: typography.fontSize.xs + 1,
    color: '#7F1D1D',
    lineHeight: 19,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  loadingBox: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 10,
  },
  loadingText: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary.DEFAULT,
    paddingVertical: 12,
    borderRadius: borderRadius.xl,
    marginTop: 8,
  },
  retryBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  cardTitle: {
    flex: 1,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  channelRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  channelTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: borderRadius.xl,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  channelTabActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  channelTabText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
  },
  channelTabTextActive: {
    color: colors.text.inverse,
  },
  fieldLabel: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginBottom: 4,
  },
  fieldHint: {
    fontSize: typography.fontSize.xs,
    color: colors.text.muted,
    marginBottom: 10,
    lineHeight: 17,
  },
  inputActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  inputWrapVerified: {
    borderColor: '#10B981',
    backgroundColor: '#ECFDF5',
  },
  countryPrefix: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  textInput: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    color: colors.text.primary,
    paddingVertical: 10,
  },
  sendOtpBtn: {
    backgroundColor: colors.primary.DEFAULT,
    paddingHorizontal: 14,
    minHeight: 46,
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendOtpBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  btnDisabled: {
    opacity: 0.55,
  },
  inlineOtpSentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: borderRadius.lg,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 10,
  },
  inlineOtpSentText: {
    flex: 1,
    fontSize: typography.fontSize.xs,
    color: '#065F46',
    fontWeight: typography.fontWeight.medium,
  },
  inlineOtpTimerText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: '#047857',
  },
  otpBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#F8FAFC',
  },
  otpBoxInactive: {
    opacity: 0.7,
  },
  otpBoxVerified: {
    borderColor: '#10B981',
    backgroundColor: '#ECFDF5',
  },
  otpHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  verifiedBadgeText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: '#047857',
  },
  otpInput: {
    flex: 1,
    minHeight: 44,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 12,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    letterSpacing: 3,
  },
  otpInputDisabled: {
    backgroundColor: '#F1F5F9',
  },
  verifyOtpBtn: {
    backgroundColor: '#059669',
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyBtnDisabled: {
    backgroundColor: '#E2E8F0',
  },
  verifyOtpBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  verifyOtpBtnTextDisabled: {
    color: '#64748B',
  },
  inlineOtpVerifiedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#D1FAE5',
    borderRadius: borderRadius.lg,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 10,
  },
  inlineOtpVerifiedText: {
    flex: 1,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: '#065F46',
  },
  userBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    marginBottom: 12,
  },
  userIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.primary.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userBannerBody: {
    flex: 1,
  },
  userNameTxt: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  userEmailTxt: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    marginTop: 2,
  },
  userTypesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  userTypeChip: {
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.primary.soft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  userTypeChipText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  blockerBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: borderRadius.xl,
    padding: 12,
    marginBottom: 10,
  },
  boxHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  blockerHeading: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: '#991B1B',
  },
  blockerText: {
    fontSize: typography.fontSize.xs + 1,
    color: '#7F1D1D',
    lineHeight: 19,
  },
  amberBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: borderRadius.xl,
    padding: 12,
    marginBottom: 10,
  },
  amberHeading: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: '#92400E',
  },
  amberText: {
    fontSize: typography.fontSize.xs + 1,
    color: '#78350F',
    lineHeight: 19,
  },
  impactSection: {
    marginTop: 8,
  },
  impactRedTitle: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: '#B91C1C',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  impactSlateTitle: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  termList: {
    gap: 10,
    marginTop: 8,
  },
  termRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 4,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#DC2626',
    marginTop: 7,
  },
  bulletDotMuted: {
    backgroundColor: '#64748B',
  },
  termText: {
    flex: 1,
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    lineHeight: 19,
  },
  termBold: {
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  reasonChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
    marginBottom: 14,
  },
  reasonChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  reasonChipSelected: {
    backgroundColor: colors.primary.light,
    borderColor: colors.primary.DEFAULT,
  },
  reasonChipText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.secondary,
  },
  reasonChipTextSelected: {
    color: colors.primary.DEFAULT,
    fontWeight: typography.fontWeight.bold,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 14,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxBoxChecked: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.primary,
    lineHeight: 19,
  },
  feedbackBox: {
    borderRadius: borderRadius.xl,
    padding: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  feedbackSuccess: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  feedbackError: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  feedbackInfo: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  feedbackText: {
    fontSize: typography.fontSize.xs + 1,
    lineHeight: 18,
  },
  feedbackSuccessText: {
    color: '#065F46',
  },
  feedbackErrorText: {
    color: '#991B1B',
  },
  feedbackInfoText: {
    color: '#1E3A8A',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#DC2626',
    borderRadius: borderRadius['2xl'],
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  deleteButtonDisabled: {
    backgroundColor: '#E2E8F0',
  },
  deleteButtonText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  deleteButtonTextDisabled: {
    color: colors.text.muted,
  },
  helperCaption: {
    marginTop: 8,
    fontSize: typography.fontSize.xs,
    color: colors.text.muted,
    textAlign: 'center',
    lineHeight: 17,
  },
  helperCaptionDanger: {
    color: '#B91C1C',
  },
  receiptCard: {
    backgroundColor: '#ECFDF5',
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  receiptHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
  },
  receiptHeaderBody: {
    flex: 1,
  },
  receiptTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: '#065F46',
  },
  receiptSub: {
    fontSize: typography.fontSize.xs + 1,
    color: '#047857',
    marginTop: 2,
    lineHeight: 18,
  },
  receiptSections: {
    gap: 10,
  },
  receiptDetailsBox: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: 12,
    borderWidth: 1,
    borderColor: '#D1FAE5',
    gap: 6,
  },
  receiptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  receiptKey: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
  },
  receiptItemKey: {
    flex: 1,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.secondary,
  },
  receiptVal: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  receiptSubGroup: {
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 4,
  },
  retentionPolicyHeading: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  retentionPolicyBody: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    lineHeight: 18,
  },
  doneBtn: {
    marginTop: 14,
    backgroundColor: '#059669',
    borderRadius: borderRadius.xl,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.lg,
    alignItems: 'center',
  },
  modalIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  modalMessage: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 16,
  },
  modalInputWrap: {
    width: '100%',
    marginBottom: 18,
  },
  modalInputLabel: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginBottom: 6,
  },
  modalConfirmInput: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    textAlign: 'center',
    letterSpacing: 2,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: borderRadius.xl,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
  },
  modalDeleteBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: borderRadius.xl,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDeleteBtnDisabled: {
    opacity: 0.45,
  },
  modalDeleteText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
    textAlign: 'center',
  },
});

export default DeleteAccountScreen;
