import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, ChevronDown, Globe, X } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { SUPPORTED_LANGUAGES } from '@/i18n/translations';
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
  const { language, setLanguage, t } = useApp();
  const [pickerVisible, setPickerVisible] = useState(false);

  if (compactPill) {
    const currentOpt = SUPPORTED_LANGUAGES.find(l => l.code === language);

    return (
      <>
        <TouchableOpacity
          onPress={() => {
            if (onPressPill) {
              onPressPill();
            } else {
              setPickerVisible(true);
            }
          }}
          activeOpacity={0.85}
          style={styles.pillBtn}
        >
          <Globe size={14} color={colors.primary.DEFAULT} />
          <Text style={styles.pillText} numberOfLines={1}>
            {currentOpt?.nativeLabel || 'English'}
          </Text>
          <ChevronDown size={13} color={colors.primary.DEFAULT} />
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
                    {t.common.changeLanguage}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setPickerVisible(false)}
                  style={styles.modalCloseBtn}
                >
                  <X size={18} color={colors.text.secondary} />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.langScroll}
                showsVerticalScrollIndicator={false}
              >
                {SUPPORTED_LANGUAGES.map(opt => {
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
                      <View>
                        <Text
                          style={[
                            styles.langNative,
                            active && styles.langNativeActive,
                          ]}
                        >
                          {opt.nativeLabel}
                        </Text>
                        <Text style={styles.langEnglish}>{opt.englishLabel}</Text>
                      </View>
                      {active ? (
                        <View style={styles.checkBadge}>
                          <Check size={15} color="#FFFFFF" />
                        </View>
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>
      </>
    );
  }

  return (
    <View style={[styles.wrap, dark ? styles.wrapDark : styles.wrapLight]}>
      <TouchableOpacity
        onPress={() => setLanguage('en')}
        activeOpacity={0.85}
        style={[
          styles.btn,
          language === 'en' &&
            (dark ? styles.btnActiveDark : styles.btnActiveLight),
        ]}
      >
        <Text
          style={[
            styles.txt,
            dark ? styles.txtDark : styles.txtLight,
            language === 'en' &&
              (dark ? styles.txtActiveDark : styles.txtActiveLight),
          ]}
        >
          EN
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => setLanguage('hi')}
        activeOpacity={0.85}
        style={[
          styles.btn,
          language === 'hi' &&
            (dark ? styles.btnActiveDark : styles.btnActiveLight),
        ]}
      >
        <Text
          style={[
            styles.txt,
            dark ? styles.txtDark : styles.txtLight,
            language === 'hi' &&
              (dark ? styles.txtActiveDark : styles.txtActiveLight),
          ]}
        >
          हिन्दी
        </Text>
      </TouchableOpacity>
    </View>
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
  },
  pillText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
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
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  modalCloseBtn: {
    padding: 4,
    borderRadius: borderRadius.full,
    backgroundColor: '#F1F5F9',
  },
  langScroll: {
    maxHeight: 400,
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
  wrap: {
    flexDirection: 'row',
    borderRadius: borderRadius.full,
    padding: 3,
  },
  wrapLight: {
    backgroundColor: '#E2E8F0',
  },
  wrapDark: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  btn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
  },
  btnActiveLight: {
    backgroundColor: colors.primary.DEFAULT,
  },
  btnActiveDark: {
    backgroundColor: colors.surface,
  },
  txt: {
    fontSize: 12,
    fontWeight: typography.fontWeight.bold,
  },
  txtLight: {
    color: colors.text.secondary,
  },
  txtDark: {
    color: colors.text.inverse,
  },
  txtActiveLight: {
    color: colors.text.inverse,
  },
  txtActiveDark: {
    color: colors.primary.DEFAULT,
  },
});
