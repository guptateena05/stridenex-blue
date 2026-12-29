import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, Search, X } from 'lucide-react-native';
import { borderRadius, colors, spacing, typography } from '@/theme';

export interface DropdownOption<T extends string = string> {
  value: T;
  label: string;
  subtitle?: string;
}

interface SearchableDropdownProps<T extends string = string> {
  label?: string;
  value?: T | null;
  options: DropdownOption<T>[];
  onSelect: (value: T, option: DropdownOption<T>) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  modalTitle?: string;
  loading?: boolean;
  onSearchChange?: (query: string) => void;
  searchDebounceMs?: number;
  leftIcon?: React.ReactNode;
  allowClear?: boolean;
  onClear?: () => void;
  emptyText?: string;
  disabled?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  triggerStyle?: StyleProp<ViewStyle>;
}

export function SearchableDropdown<T extends string = string>({
  label,
  value,
  options,
  onSelect,
  placeholder,
  searchPlaceholder,
  modalTitle,
  loading = false,
  onSearchChange,
  searchDebounceMs = 250,
  leftIcon,
  allowClear = false,
  onClear,
  emptyText,
  disabled = false,
  containerStyle,
  triggerStyle,
}: SearchableDropdownProps<T>) {
  const { t } = useTranslation('common');
  const resolvedPlaceholder = placeholder || t('labels.selectOption');
  const resolvedSearchPh = searchPlaceholder || t('labels.searchPlaceholder');
  const resolvedEmptyText = emptyText || t('labels.noMatchingResults');
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedOption = useMemo(
    () => options.find(opt => opt.value === value),
    [options, value],
  );

  const displayText = selectedOption?.label || (value ? String(value) : '');

  useEffect(() => {
    if (!open || !onSearchChange) return;
    const timer = setTimeout(() => {
      onSearchChange(query);
    }, searchDebounceMs);
    return () => clearTimeout(timer);
  }, [open, query, onSearchChange, searchDebounceMs]);

  const filteredOptions = useMemo(() => {
    if (onSearchChange) {
      return options;
    }
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      opt =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q) ||
        (opt.subtitle && opt.subtitle.toLowerCase().includes(q)),
    );
  }, [onSearchChange, options, query]);

  const handleOpen = () => {
    if (disabled) return;
    setQuery('');
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setQuery('');
    if (onSearchChange) {
      onSearchChange('');
    }
  };

  const handleSelectItem = (item: DropdownOption<T>) => {
    onSelect(item.value, item);
    handleClose();
  };

  return (
    <View style={containerStyle}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <TouchableOpacity
        onPress={handleOpen}
        disabled={disabled}
        activeOpacity={0.8}
        style={[
          styles.trigger,
          disabled && styles.triggerDisabled,
          triggerStyle,
        ]}
      >
        {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}

        <Text
          style={[
            styles.triggerText,
            !displayText && styles.placeholderText,
          ]}
          numberOfLines={1}
        >
          {displayText || resolvedPlaceholder}
        </Text>

        {allowClear && Boolean(value) && onClear ? (
          <TouchableOpacity
            onPress={onClear}
            hitSlop={8}
            style={styles.clearTriggerBtn}
          >
            <X size={16} color={colors.text.muted} />
          </TouchableOpacity>
        ) : null}

        <ChevronDown size={18} color={colors.text.secondary} />
      </TouchableOpacity>

      <Modal
        visible={open}
        animationType="slide"
        transparent
        onRequestClose={handleClose}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalRoot}
        >
          <Pressable style={styles.backdrop} onPress={handleClose} />

          <View style={styles.sheet}>
            <View style={styles.handleBar} />

            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {modalTitle || label || resolvedPlaceholder}
              </Text>
              <TouchableOpacity
                onPress={handleClose}
                style={styles.closeBtn}
                activeOpacity={0.8}
              >
                <X size={18} color={colors.text.primary} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchBox}>
              <Search size={17} color={colors.primary.DEFAULT} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={resolvedSearchPh}
                placeholderTextColor={colors.text.muted}
                autoCapitalize="none"
                autoCorrect={false}
                multiline={false}
                numberOfLines={1}
                style={styles.searchInput}
              />
              {query ? (
                <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
                  <X size={16} color={colors.text.muted} />
                </TouchableOpacity>
              ) : null}
            </View>

            {loading ? (
              <View style={styles.centerState}>
                <ActivityIndicator size="small" color={colors.primary.DEFAULT} />
              </View>
            ) : (
              <FlatList
                data={filteredOptions}
                keyExtractor={item => item.value}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                style={styles.list}
                contentContainerStyle={styles.listContent}
                ItemSeparatorComponent={ListSeparator}
                ListEmptyComponent={
                  <View style={styles.centerState}>
                    <Text style={styles.emptyText}>{resolvedEmptyText}</Text>
                  </View>
                }
                renderItem={({ item }) => {
                  const selected = item.value === value;
                  return (
                    <TouchableOpacity
                      onPress={() => handleSelectItem(item)}
                      activeOpacity={0.75}
                      style={[styles.optionRow, selected && styles.optionRowActive]}
                    >
                      <View style={styles.optionTextCol}>
                        <Text
                          style={[
                            styles.optionLabel,
                            selected && styles.optionLabelActive,
                          ]}
                          numberOfLines={1}
                        >
                          {item.label}
                        </Text>
                        {item.subtitle ? (
                          <Text style={styles.optionSubtitle} numberOfLines={1}>
                            {item.subtitle}
                          </Text>
                        ) : null}
                      </View>
                      {selected ? (
                        <View style={styles.checkBadge}>
                          <Check size={14} color={colors.text.inverse} />
                        </View>
                      ) : null}
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const ListSeparator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  label: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginTop: 12,
    marginBottom: 6,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 14,
    height: 46,
    gap: 8,
  },
  triggerDisabled: {
    opacity: 0.6,
  },
  leftIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerText: {
    flex: 1,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.primary,
  },
  placeholderText: {
    color: colors.text.muted,
    fontWeight: typography.fontWeight.normal,
  },
  clearTriggerBtn: {
    padding: 2,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    paddingBottom: spacing.lg,
    maxHeight: '78%',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 10,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetTitle: {
    flex: 1,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    height: 44,
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.primary,
    paddingVertical: 0,
  },
  list: {
    maxHeight: 360,
  },
  listContent: {
    paddingBottom: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: borderRadius.lg,
    gap: 10,
  },
  optionRowActive: {
    backgroundColor: colors.primary.light,
  },
  optionTextCol: {
    flex: 1,
  },
  optionLabel: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.primary,
  },
  optionLabelActive: {
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  optionSubtitle: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    marginTop: 2,
  },
  checkBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  separator: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: 2,
  },
  centerState: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: typography.fontSize.sm,
    color: colors.text.muted,
    fontWeight: typography.fontWeight.medium,
  },
});
