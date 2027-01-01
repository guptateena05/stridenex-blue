import React, { useState } from 'react';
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
import { CircleCheck, Eye, EyeOff } from 'lucide-react-native';
import Logo from '@/assets/images/Logo.png';
import { AuthStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { LanguageToggle } from '@/components/LanguageToggle';
import {
  GradientSurface,
  InteractiveScaleCard,
  SpotlightVectorArtwork,
} from '@/components/VisualKit';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const {
    loginWithPassword,
    postOnboardingLoginNotice,
    clearPostOnboardingLoginNotice,
  } = useApp();
  const { t } = useTranslation(['auth', 'common']);

  const [usr, setUsr] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async () => {
    setErrorMsg(null);
    if (!usr.trim()) {
      setErrorMsg(t('auth:login.errIdentifier'));
      return;
    }
    if (!password) {
      setErrorMsg(t('auth:login.errPassword'));
      return;
    }

    clearPostOnboardingLoginNotice();
    setLoading(true);
    try {
      await loginWithPassword(usr.trim(), password);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('auth:login.errLoginFailed'));
    } finally {
      setLoading(false);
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
          <GradientSurface variant="blue" style={styles.heroCard}>
            <View style={styles.heroRow}>
              <View style={styles.heroTextCol}>
                <Text style={styles.heroTitle}>
                  {t('auth:login.welcomeTitle')}
                </Text>
                <Text style={styles.heroSub}>
                  {t('auth:login.welcomeSubtitle')}
                </Text>
              </View>
              <SpotlightVectorArtwork kind="verified" size={60} />
            </View>
          </GradientSurface>

          <View style={styles.formCard}>
            {postOnboardingLoginNotice ? (
              <View style={styles.successBanner}>
                <CircleCheck size={17} color={colors.status.successText} />
                <Text style={styles.successBannerText}>
                  {t('auth:login.onboardingCompleteInfo')}
                </Text>
              </View>
            ) : null}

            {errorMsg ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>{t('auth:login.identifierLabel')}</Text>
            <TextInput
              value={usr}
              onChangeText={v => {
                setUsr(v);
                setErrorMsg(null);
              }}
              placeholder={t('auth:login.identifierPh')}
              placeholderTextColor={colors.text.muted}
              autoCapitalize="none"
              multiline={false}
              numberOfLines={1}
              style={styles.input}
            />

            <Text style={styles.label}>{t('auth:login.passwordLabel')}</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                value={password}
                onChangeText={v => {
                  setPassword(v);
                  setErrorMsg(null);
                }}
                placeholder={t('auth:login.passwordPh')}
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

            <TouchableOpacity
              onPress={() =>
                navigation.navigate('ForgotPassword', {
                  initialMobile: usr.trim(),
                })
              }
              activeOpacity={0.75}
              style={styles.forgotLinkWrap}
            >
              <Text style={styles.forgotLinkText}>
                {t('auth:login.forgotLink')}
              </Text>
            </TouchableOpacity>

            <InteractiveScaleCard
              onPress={handleLogin}
              disabled={loading}
              style={[styles.primaryBtn, loading && styles.disabled]}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>{t('auth:login.loginBtn')}</Text>
              )}
            </InteractiveScaleCard>

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>{t('auth:login.noAccount')}</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('RegisterLanguage')}
              >
                <Text style={styles.switchLink}>{t('auth:login.goToRegister')}</Text>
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
    borderRadius: borderRadius['2xl'],
    padding: spacing.lg,
    marginBottom: spacing.md,
    shadowColor: colors.primary.DEFAULT,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroTextCol: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
  },
  heroSub: {
    fontSize: typography.fontSize.sm,
    color: '#DBEAFE',
    marginTop: 4,
    lineHeight: 20,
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
  successBanner: {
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
  successBannerText: {
    flex: 1,
    color: colors.status.successText,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  errorText: {
    color: colors.status.dangerText,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  label: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginTop: 10,
    marginBottom: 6,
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
  forgotLinkWrap: {
    alignSelf: 'flex-end',
    marginTop: 8,
  },
  forgotLinkText: {
    fontSize: typography.fontSize.xs + 1,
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
  primaryBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  switchRow: {
    marginTop: spacing.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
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
