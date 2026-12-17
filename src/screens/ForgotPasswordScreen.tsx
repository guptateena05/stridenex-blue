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
import { CircleCheck, Eye, EyeOff, KeyRound, Phone } from 'lucide-react-native';
import { AuthStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import {
  forgotPasswordSendOtpApi,
  forgotPasswordVerifyOtpApi,
  resetPasswordApi,
} from '@/api/blueApi';
import { ScreenHeader } from '@/components/ScreenHeader';
import { AppAlert } from '@/utils/appAlert';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

export const ForgotPasswordScreen: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const { t } = useApp();
  const initialMobile = (route.params?.initialMobile || '').replace(/\D/g, '');

  const [mobile, setMobile] = useState(
    initialMobile.length <= 10 ? initialMobile : '',
  );
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [otpCooldown, setOtpCooldown] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (resetToken || otpCooldown <= 0) return;
    const id = setTimeout(() => setOtpCooldown(c => c - 1), 1000);
    return () => clearTimeout(id);
  }, [otpCooldown, resetToken]);

  const cleanMobile = mobile.replace(/\D/g, '');
  const isMobileValid = INDIAN_MOBILE_REGEX.test(cleanMobile);

  const handleSendOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!isMobileValid) {
      setErrorMsg(t.auth.errMobile);
      return;
    }

    setSendingOtp(true);
    try {
      const res = await forgotPasswordSendOtpApi(cleanMobile);
      setOtpSent(true);
      setResetToken('');
      setOtp('');
      setOtpCooldown(60);
      setInfoMsg(res.message || t.auth.otpSentInfo);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!isMobileValid) {
      setErrorMsg(t.auth.errMobile);
      return;
    }
    if (otp.trim().length !== 6) {
      setErrorMsg(t.auth.errOtpLength);
      return;
    }

    setVerifyingOtp(true);
    try {
      const res = await forgotPasswordVerifyOtpApi(cleanMobile, otp.trim());
      setResetToken(res.verified_token);
      setOtpCooldown(0);
      setInfoMsg(res.message || t.auth.otpVerifiedInfo);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid OTP');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleResetPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!resetToken) {
      setErrorMsg(t.auth.errOtpSendFirst);
      return;
    }
    if (newPassword.length < 8) {
      setErrorMsg(t.auth.errPasswordLen);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg(t.auth.errPasswordMatch);
      return;
    }

    setResetting(true);
    try {
      const msg = await resetPasswordApi({
        mobile_no: cleanMobile,
        reset_token: resetToken,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      AppAlert.alert(
        t.auth.resetSuccessTitle,
        msg || t.auth.resetSuccessMsg,
        [
          {
            text: t.common.ok,
            onPress: () => navigation.navigate('Login'),
          },
        ],
        { tone: 'success' },
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to reset password',
      );
    } finally {
      setResetting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={t.auth.forgotTitle}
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
          <View style={styles.heroCard}>
            <View style={styles.heroIconWrap}>
              <KeyRound size={22} color={colors.primary.DEFAULT} />
            </View>
            <View style={styles.heroBody}>
              <Text style={styles.heroTitle}>{t.auth.forgotTitle}</Text>
              <Text style={styles.heroSub}>{t.auth.forgotSubtitle}</Text>
            </View>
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

            {/* Step 1: Registered Mobile Number + Send OTP */}
            <Text style={styles.label}>{t.auth.mobile}</Text>
            <View style={styles.rowGap}>
              <View style={styles.mobilePrefixBox}>
                <Phone size={15} color={colors.primary.DEFAULT} />
                <Text style={styles.mobilePrefixText}>+91</Text>
              </View>
              <TextInput
                value={mobile}
                onChangeText={val => {
                  const digits = val.replace(/\D/g, '').slice(0, 10);
                  setMobile(digits);
                  setOtpSent(false);
                  setResetToken('');
                  setOtp('');
                  setOtpCooldown(0);
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                placeholder={t.auth.mobilePh}
                placeholderTextColor={colors.text.muted}
                keyboardType="phone-pad"
                maxLength={10}
                editable={!resetToken}
                style={[styles.input, styles.flexInput]}
              />
              {!resetToken ? (
                <TouchableOpacity
                  onPress={handleSendOtp}
                  disabled={sendingOtp || otpCooldown > 0 || !isMobileValid}
                  activeOpacity={0.85}
                  style={[
                    styles.otpBtn,
                    (sendingOtp || otpCooldown > 0 || !isMobileValid) &&
                      styles.disabled,
                  ]}
                >
                  {sendingOtp ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.otpBtnText}>
                      {otpCooldown > 0
                        ? `${t.auth.resendIn} ${otpCooldown}s`
                        : t.auth.sendOtp}
                    </Text>
                  )}
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Step 2: Verify 6-digit OTP */}
            {otpSent || resetToken ? (
              <>
                <Text style={styles.label}>{t.auth.otpLabel}</Text>
                <View style={styles.rowGap}>
                  <TextInput
                    value={otp}
                    onChangeText={val => {
                      setOtp(val.replace(/\D/g, '').slice(0, 6));
                      setErrorMsg(null);
                    }}
                    placeholder={t.auth.otpPh}
                    placeholderTextColor={colors.text.muted}
                    keyboardType="number-pad"
                    maxLength={6}
                    editable={!resetToken}
                    style={[styles.input, styles.flexInput]}
                  />
                  {resetToken ? (
                    <View style={styles.verifiedPill}>
                      <CircleCheck
                        size={16}
                        color={colors.status.successText}
                      />
                      <Text style={styles.verifiedPillText}>
                        {t.auth.otpVerifiedBadge}
                      </Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      onPress={handleVerifyOtp}
                      disabled={verifyingOtp || otp.trim().length !== 6}
                      activeOpacity={0.85}
                      style={[
                        styles.verifyBtn,
                        (verifyingOtp || otp.trim().length !== 6) &&
                          styles.disabled,
                      ]}
                    >
                      {verifyingOtp ? (
                        <ActivityIndicator
                          size="small"
                          color={colors.primary.DEFAULT}
                        />
                      ) : (
                        <Text style={styles.verifyBtnText}>
                          {t.auth.verifyOtp}
                        </Text>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              </>
            ) : null}

            {/* Step 3: Set New Password (visible after OTP verified) */}
            {resetToken ? (
              <>
                <Text style={styles.label}>{t.auth.newPasswordLabel}</Text>
                <View style={styles.passwordWrap}>
                  <TextInput
                    value={newPassword}
                    onChangeText={v => {
                      setNewPassword(v);
                      setErrorMsg(null);
                    }}
                    placeholder={t.auth.passwordPh}
                    placeholderTextColor={colors.text.muted}
                    secureTextEntry={!showNewPassword}
                    multiline={false}
                    numberOfLines={1}
                    style={styles.passwordInput}
                  />
                  <TouchableOpacity
                    onPress={() => setShowNewPassword(s => !s)}
                    style={styles.eyeBtn}
                  >
                    {showNewPassword ? (
                      <EyeOff size={19} color={colors.text.muted} />
                    ) : (
                      <Eye size={19} color={colors.text.muted} />
                    )}
                  </TouchableOpacity>
                </View>

                <Text style={styles.label}>{t.auth.confirmNewPasswordLabel}</Text>
                <View style={styles.passwordWrap}>
                  <TextInput
                    value={confirmPassword}
                    onChangeText={v => {
                      setConfirmPassword(v);
                      setErrorMsg(null);
                    }}
                    placeholder={t.auth.confirmPasswordPh}
                    placeholderTextColor={colors.text.muted}
                    secureTextEntry={!showConfirmPassword}
                    multiline={false}
                    numberOfLines={1}
                    style={styles.passwordInput}
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(s => !s)}
                    style={styles.eyeBtn}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} color={colors.text.muted} />
                    ) : (
                      <Eye size={19} color={colors.text.muted} />
                    )}
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  onPress={handleResetPassword}
                  disabled={resetting}
                  activeOpacity={0.85}
                  style={[styles.primaryBtn, resetting && styles.disabled]}
                >
                  {resetting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      {t.auth.resetPasswordBtn}
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            ) : null}

            <TouchableOpacity
              onPress={() => navigation.navigate('Login')}
              style={styles.backToLoginBtn}
            >
              <Text style={styles.backToLoginText}>{t.auth.goToLogin}</Text>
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
  heroCard: {
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBody: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 19,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
  },
  heroSub: {
    fontSize: typography.fontSize.xs + 1,
    color: '#DBEAFE',
    marginTop: 2,
    lineHeight: 18,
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
    backgroundColor: colors.status.infoBg,
    borderColor: '#BFDBFE',
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    padding: 10,
    marginBottom: 10,
  },
  infoText: {
    color: colors.status.infoText,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.semibold,
  },
  label: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginTop: 10,
    marginBottom: 6,
  },
  rowGap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mobilePrefixBox: {
    height: 48,
    paddingHorizontal: 10,
    borderRadius: borderRadius.xl,
    borderWidth: 1.2,
    borderColor: colors.border,
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mobilePrefixText: {
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 14,
    height: 48,
    paddingVertical: 0,
    textAlignVertical: 'center',
    fontSize: typography.fontSize.base,
    color: colors.text.primary,
  },
  flexInput: {
    flex: 1,
  },
  otpBtn: {
    height: 48,
    paddingHorizontal: 14,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.primary.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  verifyBtn: {
    height: 48,
    paddingHorizontal: 14,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.primary.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyBtnText: {
    color: colors.primary.DEFAULT,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  verifiedPill: {
    height: 48,
    paddingHorizontal: 12,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.status.successBg,
    borderWidth: 1,
    borderColor: colors.status.successBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  verifiedPillText: {
    color: colors.status.successText,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
  },
  passwordInput: {
    flex: 1,
    height: 48,
    paddingHorizontal: 14,
    paddingVertical: 0,
    textAlignVertical: 'center',
    fontSize: typography.fontSize.base,
    color: colors.text.primary,
  },
  eyeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  primaryBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 15,
    alignItems: 'center',
  },
  disabled: {
    opacity: 0.55,
  },
  primaryBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  backToLoginBtn: {
    marginTop: spacing.md,
    alignItems: 'center',
    paddingVertical: 6,
  },
  backToLoginText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
});
