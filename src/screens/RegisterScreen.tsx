import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
  CircleCheck,
  Eye,
  EyeOff,
  Phone,
} from 'lucide-react-native';
import Logo from '@/assets/images/Logo.png';
import { AuthStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { translateTradeCode } from '@/localization';
import {
  sendRegistrationOtp,
  verifyRegistrationOtp,
} from '@/api/blueApi';
import { LanguageToggle } from '@/components/LanguageToggle';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const {
    tradeCategories,
    tradeCategoriesLoading,
    completeRegistration,
  } = useApp();
  const { t } = useTranslation(['auth', 'common']);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [verifiedToken, setVerifiedToken] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedTrade, setSelectedTrade] = useState('');

  const [otpCooldown, setOtpCooldown] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (tradeCategories.length > 0) {
      setSelectedTrade(prev => prev || tradeCategories[0].name);
    }
  }, [tradeCategories]);

  useEffect(() => {
    if (verifiedToken || otpCooldown <= 0) return;
    const id = setTimeout(() => setOtpCooldown(c => c - 1), 1000);
    return () => clearTimeout(id);
  }, [otpCooldown, verifiedToken]);

  const tradeOptions = tradeCategories.map(item => ({
    value: item.name,
    label: translateTradeCode(item.name, item.trade_name || item.name),
  }));

  const cleanMobile = mobile.replace(/\D/g, '');
  const isMobileValid = INDIAN_MOBILE_REGEX.test(cleanMobile);

  const handleSendOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!isMobileValid) {
      setErrorMsg(t('auth:signup.errMobile'));
      return;
    }
    setSendingOtp(true);
    try {
      await sendRegistrationOtp(cleanMobile);
      setOtpCooldown(60);
      setVerifiedToken('');
      setInfoMsg(t('auth:signup.otpSentInfo'));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('common:errors.generic'));
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!isMobileValid) {
      setErrorMsg(t('auth:signup.errMobile'));
      return;
    }
    if (otp.trim().length !== 6) {
      setErrorMsg(t('auth:signup.errOtp'));
      return;
    }
    setVerifyingOtp(true);
    try {
      const res = await verifyRegistrationOtp(cleanMobile, otp.trim());
      setVerifiedToken(res.verified_token);
      setOtpCooldown(0);
      setInfoMsg(t('auth:signup.otpVerifiedInfo'));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('auth:signup.errOtp'));
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleRegister = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!firstName.trim()) {
      setErrorMsg(t('auth:signup.errFirstName'));
      return;
    }
    if (!isMobileValid) {
      setErrorMsg(t('auth:signup.errMobile'));
      return;
    }
    if (!verifiedToken) {
      setErrorMsg(t('auth:signup.errOtpSendFirst'));
      return;
    }
    if (password.length < 8) {
      setErrorMsg(t('auth:signup.errPasswordLen'));
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg(t('auth:signup.errPasswordMatch'));
      return;
    }

    setRegistering(true);
    try {
      await completeRegistration({
        first_name: firstName.trim(),
        last_name: lastName.trim() || undefined,
        mobile_no: cleanMobile,
        verified_token: verifiedToken,
        email: email.trim() || undefined,
        password,
        confirm_password: confirmPassword,
        primary_trade: selectedTrade || tradeOptions[0]?.value,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('auth:signup.errSignupFailed'));
    } finally {
      setRegistering(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Clean White Header */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <Image
            source={Logo}
            style={styles.logoImage}
            resizeMode="contain"
          />
          <View style={styles.blueBadge}>
            <Text style={styles.blueBadgeText}>BLUE</Text>
          </View>
        </View>
        <LanguageToggle compactPill />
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
            <Text style={styles.heroTitle}>{t('auth:signup.title')}</Text>
            <Text style={styles.heroSub}>{t('auth:signup.subtitle')}</Text>
          </View>

          <View style={styles.formCard}>
            {errorMsg ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {infoMsg ? (
              <View style={styles.infoBanner}>
                <CircleCheck size={16} color={colors.status.successText} />
                <Text style={styles.infoText}>{infoMsg}</Text>
              </View>
            ) : null}

            {/* First & Last Name */}
            <View style={styles.row2}>
              <View style={styles.col}>
                <Text style={styles.label}>{t('auth:signup.firstNameLabel')}</Text>
                <TextInput
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder={t('auth:signup.firstNamePh')}
                  placeholderTextColor={colors.text.muted}
                  style={styles.input}
                  autoCapitalize="words"
                  multiline={false}
                  numberOfLines={1}
                />
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>{t('auth:signup.lastNameLabel')}</Text>
                <TextInput
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder={t('auth:signup.lastNamePh')}
                  placeholderTextColor={colors.text.muted}
                  style={styles.input}
                  autoCapitalize="words"
                  multiline={false}
                  numberOfLines={1}
                />
              </View>
            </View>

            {/* Mobile + Send OTP */}
            <Text style={styles.label}>{t('auth:signup.mobileLabel')}</Text>
            <View style={styles.inlineActionRow}>
              <View style={styles.phoneInputWrap}>
                <View style={styles.countryBadge}>
                  <Phone size={14} color={colors.primary.DEFAULT} />
                  <Text style={styles.countryCode}>+91</Text>
                </View>
                <TextInput
                  value={mobile}
                  onChangeText={v => {
                    setMobile(v.replace(/\D/g, '').slice(0, 10));
                    if (verifiedToken) {
                      setVerifiedToken('');
                      setOtp('');
                      setOtpCooldown(0);
                    }
                    setErrorMsg(null);
                  }}
                  placeholder={t('auth:signup.mobilePh')}
                  placeholderTextColor={colors.text.muted}
                  keyboardType="phone-pad"
                  maxLength={10}
                  multiline={false}
                  numberOfLines={1}
                  style={styles.phoneInput}
                />
              </View>

              {!verifiedToken ? (
                <TouchableOpacity
                  onPress={handleSendOtp}
                  disabled={sendingOtp || otpCooldown > 0}
                  style={[
                    styles.inlineBtn,
                    (sendingOtp || otpCooldown > 0) && styles.inlineBtnDisabled,
                  ]}
                >
                  {sendingOtp ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.inlineBtnText}>
                      {otpCooldown > 0
                        ? t('auth:signup.resendIn', { seconds: otpCooldown })
                        : t('auth:signup.sendOtpBtn')}
                    </Text>
                  )}
                </TouchableOpacity>
              ) : null}
            </View>

            {/* OTP + Verify OTP */}
            <Text style={styles.label}>{t('auth:signup.otpLabel')}</Text>
            <View style={styles.inlineActionRow}>
              <TextInput
                value={otp}
                onChangeText={v => setOtp(v.replace(/\D/g, '').slice(0, 6))}
                placeholder={t('auth:signup.otpPh')}
                placeholderTextColor={colors.text.muted}
                keyboardType="number-pad"
                maxLength={6}
                editable={!verifiedToken}
                multiline={false}
                numberOfLines={1}
                style={[
                  styles.input,
                  styles.otpField,
                  !otp && styles.otpFieldPlaceholder,
                ]}
              />
              {verifiedToken ? (
                <View style={styles.verifiedPill}>
                  <CircleCheck size={16} color={colors.status.successText} />
                  <Text style={styles.verifiedPillText}>
                    {t('auth:signup.otpVerifiedBadge')}
                  </Text>
                </View>
              ) : (
                <TouchableOpacity
                  onPress={handleVerifyOtp}
                  disabled={verifyingOtp || otp.length !== 6}
                  style={[
                    styles.inlineBtn,
                    (verifyingOtp || otp.length !== 6) &&
                      styles.inlineBtnDisabled,
                  ]}
                >
                  {verifyingOtp ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.inlineBtnText}>
                      {t('auth:signup.verifyOtpBtn')}
                    </Text>
                  )}
                </TouchableOpacity>
              )}
            </View>

            {/* Email (Optional) */}
            <Text style={styles.label}>{t('auth:signup.emailLabel')}</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder={t('auth:signup.emailPh')}
              placeholderTextColor={colors.text.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            {/* Password + Confirm Password */}
            <Text style={styles.label}>{t('auth:signup.passwordLabel')}</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder={t('auth:signup.passwordPh')}
                placeholderTextColor={colors.text.muted}
                secureTextEntry={!showPassword}
                multiline={false}
                numberOfLines={1}
                style={styles.passwordInput}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(s => !s)}
                style={styles.eyeBtn}
              >
                {showPassword ? (
                  <EyeOff size={19} color={colors.text.muted} />
                ) : (
                  <Eye size={19} color={colors.text.muted} />
                )}
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>{t('auth:signup.confirmPasswordLabel')}</Text>
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder={t('auth:signup.confirmPasswordPh')}
              placeholderTextColor={colors.text.muted}
              secureTextEntry={!showPassword}
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            {/* Primary Trade Selector */}
            <Text style={styles.label}>{t('auth:signup.primaryTrade')}</Text>
            {tradeCategoriesLoading && tradeOptions.length === 0 ? (
              <ActivityIndicator
                size="small"
                color={colors.primary.DEFAULT}
                style={styles.inlineLoader}
              />
            ) : (
              <View style={styles.tradeChipsWrap}>
                {tradeOptions.map(opt => {
                  const active = selectedTrade === opt.value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      onPress={() => setSelectedTrade(opt.value)}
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

            {/* Register Submit */}
            <TouchableOpacity
              onPress={handleRegister}
              disabled={registering}
              activeOpacity={0.85}
              style={[styles.primaryBtn, registering && styles.inlineBtnDisabled]}
            >
              {registering ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>{t('auth:signup.createBtn')}</Text>
              )}
            </TouchableOpacity>

            {/* Switch to Login */}
            <View style={styles.switchRow}>
              <Text style={styles.switchText}>{t('auth:signup.alreadyRegistered')}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.switchLink}>{t('auth:signup.goToLogin')}</Text>
              </TouchableOpacity>
            </View>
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
  topBar: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  logoImage: {
    height: 34,
    width: 118,
  },
  blueBadge: {
    backgroundColor: colors.primary.light,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.primary.soft,
  },
  blueBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: colors.primary.DEFAULT,
    letterSpacing: 0.4,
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
    fontSize: 22,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.status.successBg,
    borderColor: colors.status.successBorder,
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    padding: 10,
    marginBottom: 10,
  },
  infoText: {
    flex: 1,
    color: colors.status.successText,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  row2: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
  label: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginTop: 10,
    marginBottom: 5,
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
  inlineActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  phoneInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
  },
  countryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: '100%',
    paddingHorizontal: 10,
    backgroundColor: colors.primary.light,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  countryCode: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  phoneInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 10,
    paddingVertical: 0,
    textAlignVertical: 'center',
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  otpField: {
    flex: 1,
    fontWeight: typography.fontWeight.bold,
    letterSpacing: 3,
  },
  otpFieldPlaceholder: {
    fontWeight: typography.fontWeight.medium,
    letterSpacing: 0,
  },
  inlineBtn: {
    backgroundColor: colors.primary.DEFAULT,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: borderRadius.xl,
    minWidth: 102,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineBtnDisabled: {
    opacity: 0.55,
  },
  inlineBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.status.successBg,
    borderColor: colors.status.successBorder,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: borderRadius.xl,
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
    height: 46,
    paddingHorizontal: 13,
    paddingVertical: 0,
    textAlignVertical: 'center',
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.primary,
  },
  eyeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  tradeChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  inlineLoader: {
    alignSelf: 'flex-start',
    marginVertical: 8,
  },
  chip: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 11,
    paddingVertical: 7,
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
  primaryBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  switchRow: {
    marginTop: spacing.md,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  switchText: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
  },
  switchLink: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
});
