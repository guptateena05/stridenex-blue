import React from 'react';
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
  Globe,
  LogOut,
  MapPin,
  RotateCcw,
} from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { useCitySearch } from '@/hooks/useCitySearch';
import { SUPPORTED_LANGUAGES } from '@/i18n/translations';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SearchableDropdown } from '@/components/SearchableDropdown';
import { AppAlert } from '@/utils/appAlert';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'Settings'>;

export const SettingsScreen: React.FC<Props> = ({ navigation }) => {
  const {
    language,
    setLanguage,
    t,
    settings,
    updateSettings,
    resetDemoData,
    logout,
  } = useApp();
  const cityDropdown = useCitySearch(t.common.all);

  const handleReset = () => {
    AppAlert.alert(t.settings.resetConfirmTitle, t.settings.resetConfirmMsg, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.reset,
        onPress: () => {
          resetDemoData();
          AppAlert.alert(t.common.ok, t.settings.resetDone, undefined, {
            tone: 'success',
          });
        },
      },
    ]);
  };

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

        {/* Reset & Logout */}
        <TouchableOpacity
          onPress={handleReset}
          activeOpacity={0.85}
          style={styles.resetBtn}
        >
          <RotateCcw size={18} color={colors.primary.DEFAULT} />
          <Text style={styles.resetText}>{t.settings.resetBtn}</Text>
        </TouchableOpacity>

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
  resetBtn: {
    backgroundColor: colors.primary.light,
    borderColor: colors.primary.soft,
    borderWidth: 1,
    borderRadius: borderRadius['2xl'],
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  resetText: {
    color: colors.primary.DEFAULT,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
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
});
