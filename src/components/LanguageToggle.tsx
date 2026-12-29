import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, Globe, Search, X } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { getLanguageOption, SUPPORTED_LANGUAGES } from '@/localization';
import { borderRadius, colors, spacing, typography } from '@/theme';

interface LanguageToggleProps {
  dark?: boolean;
  compactPill?: boolean;
  onPressPill?: () => void;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({
  dark = false,
  compactPill = false,
  onPressPill,
}) => {
  const { language, setLanguage } = useApp();
  const { t } = useTranslation(['settings', 'common']);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const currentOpt = getLanguageOption(language);

  const filteredLanguages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SUPPORTED_LANGUAGES;
    return SUPPORTED_LANGUAGES.filter(
      opt =>
        opt.nativeLabel.toLowerCase().includes(q) ||
        opt.englishLabel.toLowerCase().includes(q) ||
        opt.code.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const handleOpenPicker = () => {
    if (onPressPill) {
      onPressPill();
    } else {
      setSearchQuery('');
      setPickerVisible(true);
    }
  };

  return (
    <>
      <TouchableOpacity
        onPress={handleOpenPicker}
        activeOpacity={0.85}
        style={
          compactPill
            ? styles.pillBtn
            : [
                styles.barTriggerBtn,
                dark ? styles.wrapDark : styles.wrapLight,
              ]
        }
        accessibilityLabel={t('common:actions.changeLanguage')}
      >
        <Globe
          size={14}
          color={
            compactPill
              ? colors.primary.DEFAULT
              : dark
              ? colors.text.inverse
              : colors.primary.DEFAULT
          }
        />
        <Text
          style={[
            styles.pillText,
            !compactPill && dark && styles.pillTextInverse,
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {currentOpt.nativeLabel}
        </Text>
        <ChevronDown
          size={13}
          color={
            compactPill
              ? colors.primary.DEFAULT
              : dark
              ? colors.text.inverse
              : colors.primary.DEFAULT
          }
        />
      </TouchableOpacity>

      <Modal
        visible={pickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setPickerVisible(false)}
        >
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Globe size={18} color={colors.primary.DEFAULT} />
                <Text style={styles.modalTitle}>
                  {t('settings:languagePicker.modalTitle')}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setPickerVisible(false)}
                style={styles.modalCloseBtn}
              >
                <X size={18} color={colors.text.secondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchBox}>
              <Search size={16} color={colors.primary.DEFAULT} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={t('settings:languagePicker.searchPh')}
                placeholderTextColor={colors.text.muted}
                autoCorrect={false}
                style={styles.searchInput}
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={8}>
                  <X size={15} color={colors.text.muted} />
                </TouchableOpacity>
              ) : null}
            </View>

            <Text style={styles.countText}>
              {t('settings:languagePicker.allLanguagesCount', {
                count: filteredLanguages.length,
              })}
            </Text>

            <ScrollView
              style={styles.langScroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {filteredLanguages.length === 0 ? (
                <Text style={styles.emptyText}>
                  {t('common:labels.noMatchingResults')}
                </Text>
              ) : (
                filteredLanguages.map(opt => {
                  const active = opt.code === language;
                  return (
                    <TouchableOpacity
                      key={opt.code}
                      onPress={() => {
                        setLanguage(opt.code);
                        setPickerVisible(false);
                      }}
                      activeOpacity={0.8}
                      style={[styles.langRow, active && styles.langRowActive]}
                    >
                      <View style={styles.langMeta}>
                        <Text
                          style={[
                            styles.langNative,
                            active && styles.langNativeActive,
                          ]}
                        >
                          {opt.nativeLabel}
                        </Text>
                        <Text style={styles.langEnglish}>
                          {opt.englishLabel}
                        </Text>
                      </View>
                      {active ? (
                        <View style={styles.checkBadge}>
                          <Check size={15} color="#FFFFFF" />
                        </View>
                      ) : null}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    maxWidth: 130,
  },
  barTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    maxWidth: 140,
  },
  pillText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
    flexShrink: 1,
  },
  pillTextInverse: {
    color: colors.text.inverse,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: '82%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  modalTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    flexShrink: 1,
  },
  modalCloseBtn: {
    padding: 4,
    borderRadius: borderRadius.full,
    backgroundColor: '#F1F5F9',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 12,
    height: 42,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    color: colors.text.primary,
    paddingVertical: 0,
  },
  countText: {
    fontSize: typography.fontSize.xs,
    color: colors.text.muted,
    fontWeight: typography.fontWeight.semibold,
    marginBottom: 4,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
    paddingVertical: spacing.lg,
  },
  langScroll: {
    maxHeight: 380,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 8,
    backgroundColor: '#F8FAFC',
  },
  langRowActive: {
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.primary.light,
  },
  langMeta: {
    flex: 1,
    paddingEnd: 8,
  },
  langNative: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  langNativeActive: {
    color: colors.primary.DEFAULT,
  },
  langEnglish: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    marginTop: 1,
  },
  checkBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrapLight: {
    backgroundColor: '#E2E8F0',
  },
  wrapDark: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
});
