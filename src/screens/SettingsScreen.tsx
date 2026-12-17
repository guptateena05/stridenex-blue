import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Bell,
  ChevronRight,
  Globe,
  Lock,
  LogOut,
  Mail,
  MapPin,
  ShieldCheck,
} from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { useCitySearch } from '@/hooks/useCitySearch';
import { SUPPORTED_LANGUAGES } from '@/i18n/translations';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SearchableDropdown } from '@/components/SearchableDropdown';
import {
  ChangePasswordModal,
  UpdateEmailModal,
} from '@/components/AccountSecurityModals';
import { AppAlert } from '@/utils/appAlert';
import { isUnsetOrDummyEmail } from '@/utils/email';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'Settings'>;

export const SettingsScreen: React.FC<Props> = ({ navigation }) => {
  const {
    language,
    setLanguage,
    t,
    userProfile,
    settings,
    updateSettings,
    logout,
  } = useApp();
  const cityDropdown = useCitySearch(t.common.all);
  const [emailModalVisible, setEmailModalVisible] = useState(false);
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);

  const hasUpdatedEmail = !isUnsetOrDummyEmail(userProfile.userEmail);

  const handleLogout = () => {
    AppAlert.alert(t.profile.logoutConfirmTitle, t.profile.logoutConfirmMsg, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.profile.logout, style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={t.settings.title}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Instant Language Switcher */}
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Globe size={20} color={colors.primary.DEFAULT} />
            <Text style={styles.cardTitle}>{t.settings.languageCard}</Text>
          </View>
          <Text style={styles.cardDesc}>{t.settings.languageDesc}</Text>

          <View style={styles.chipsWrap}>
            {SUPPORTED_LANGUAGES.map(opt => {
              const active = language === opt.code;
              return (
                <TouchableOpacity
                  key={opt.code}
                  onPress={() => setLanguage(opt.code)}
                  activeOpacity={0.85}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      active && styles.chipTextActive,
                    ]}
                  >
                    {opt.nativeLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Notifications Toggles */}
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Bell size={20} color={colors.primary.DEFAULT} />
            <Text style={styles.cardTitle}>
              {t.settings.notificationsCard}
            </Text>
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>{t.settings.pushLabel}</Text>
            <Switch
              value={settings.pushNotifications}
              onValueChange={val =>
                updateSettings({ pushNotifications: val })
              }
              trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
              thumbColor={
                settings.pushNotifications ? colors.primary.DEFAULT : '#F8FAFC'
              }
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>{t.settings.alertsLabel}</Text>
            <Switch
              value={settings.jobAlerts}
              onValueChange={val => updateSettings({ jobAlerts: val })}
              trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
              thumbColor={
                settings.jobAlerts ? colors.primary.DEFAULT : '#F8FAFC'
              }
            />
          </View>
        </View>

        {/* Preferred City (searchable dropdown from get_cities API) */}
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <MapPin size={20} color={colors.primary.DEFAULT} />
            <Text style={styles.cardTitle}>{t.settings.cityCard}</Text>
          </View>

          <SearchableDropdown
            value={settings.preferredCity}
            options={cityDropdown.options}
            onSelect={val => updateSettings({ preferredCity: val })}
            onSearchChange={cityDropdown.onSearchChange}
            loading={cityDropdown.loading}
            placeholder={t.common.all}
            searchPlaceholder={t.onboarding.searchCityPh}
            modalTitle={t.settings.cityCard}
            leftIcon={<MapPin size={16} color={colors.primary.DEFAULT} />}
            allowClear={settings.preferredCity !== 'All'}
            onClear={() => updateSettings({ preferredCity: 'All' })}
            containerStyle={styles.cityDropdown}
          />
        </View>

        {/* Account & Security (Phase 4: Update Email & Change Password) */}
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <ShieldCheck size={20} color={colors.primary.DEFAULT} />
            <Text style={styles.cardTitle}>{t.settings.securityCard}</Text>
          </View>

          <TouchableOpacity
            onPress={() => setEmailModalVisible(true)}
            activeOpacity={0.85}
            style={styles.securityRow}
          >
            <View style={styles.securityIconWrap}>
              <Mail size={18} color={colors.primary.DEFAULT} />
            </View>
            {hasUpdatedEmail ? (
              <>
                <View style={styles.securityBody}>
                  <Text style={styles.securityLabel}>
                    {t.settings.emailLabel}
                  </Text>
                  <Text style={styles.securityValue} numberOfLines={1}>
                    {userProfile.userEmail}
                  </Text>
                </View>
                <View style={styles.securityActionBadge}>
                  <Text style={styles.securityActionText}>
                    {t.settings.updateEmailBtn}
                  </Text>
                </View>
              </>
            ) : (
              <>
                <View style={styles.securityBody}>
                  <Text style={styles.securityRowTitle}>
                    {t.settings.updateEmailBtn}
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.text.muted} />
              </>
            )}
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            onPress={() => setPasswordModalVisible(true)}
            activeOpacity={0.85}
            style={styles.securityRow}
          >
            <View style={styles.securityIconWrap}>
              <Lock size={18} color={colors.primary.DEFAULT} />
            </View>
            <View style={styles.securityBody}>
              <Text style={styles.securityRowTitle}>
                {t.settings.changePasswordBtn}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.text.muted} />
          </TouchableOpacity>
        </View>

        {/* Logout */}
        <TouchableOpacity
          onPress={handleLogout}
          activeOpacity={0.85}
          style={styles.logoutBtn}
        >
          <LogOut size={18} color={colors.status.dangerText} />
          <Text style={styles.logoutText}>{t.profile.logout}</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>{t.settings.versionLabel}</Text>
      </ScrollView>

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
  scroll: {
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
    marginBottom: spacing.md,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  cardDesc: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    marginBottom: 12,
  },
  langBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  langBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  langBtnActive: {
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.primary.DEFAULT,
  },
  langBtnText: {
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  langBtnTextActive: {
    color: colors.text.inverse,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    gap: 12,
  },
  switchLabel: {
    flex: 1,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.primary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: 4,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  chip: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 13,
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
  logoutBtn: {
    backgroundColor: colors.status.dangerBg,
    borderColor: colors.status.dangerBorder,
    borderWidth: 1,
    borderRadius: borderRadius['2xl'],
    paddingVertical: 14,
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
  versionText: {
    textAlign: 'center',
    fontSize: typography.fontSize.xs,
    color: colors.text.muted,
    marginTop: spacing.lg,
  },
  cityDropdown: {
    marginTop: 4,
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 12,
  },
  securityIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.primary.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  securityBody: {
    flex: 1,
  },
  securityLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.text.muted,
    fontWeight: typography.fontWeight.medium,
  },
  securityValue: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
    marginTop: 2,
  },
  securityRowTitle: {
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  securityActionBadge: {
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.primary.soft,
    borderRadius: borderRadius.lg,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  securityActionText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
});
