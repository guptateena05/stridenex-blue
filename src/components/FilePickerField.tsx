import React from 'react';
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { FileText, Paperclip, X } from 'lucide-react-native';
import { borderRadius, colors, typography } from '@/theme';

interface FilePickerFieldProps {
  label?: string;
  fileName?: string | null;
  placeholder?: string;
  helperText?: string;
  loading?: boolean;
  onPick: () => void;
  onClear?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
}

export const FilePickerField: React.FC<FilePickerFieldProps> = ({
  label,
  fileName,
  placeholder,
  helperText,
  loading = false,
  onPick,
  onClear,
  containerStyle,
}) => {
  const { t } = useTranslation('common');
  const resolvedPlaceholder = placeholder || t('labels.chooseFile');
  const displayName = fileName?.trim()
    ? fileName.trim().split('/').pop() || fileName.trim()
    : '';

  return (
    <View style={containerStyle}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <View style={styles.row}>
        <TouchableOpacity
          onPress={onPick}
          disabled={loading}
          activeOpacity={0.8}
          style={[styles.pickerBtn, loading && styles.disabled]}
        >
          {loading ? (
            <ActivityIndicator size="small" color={colors.primary.DEFAULT} />
          ) : displayName ? (
            <FileText size={17} color={colors.primary.DEFAULT} />
          ) : (
            <Paperclip size={17} color={colors.primary.DEFAULT} />
          )}

          <Text
            style={[styles.btnText, !displayName && styles.placeholderText]}
            numberOfLines={1}
          >
            {loading ? t('actions.uploading') : displayName || resolvedPlaceholder}
          </Text>

          <View style={styles.browsePill}>
            <Text style={styles.browsePillText}>
              {displayName ? t('actions.change') : t('actions.browse')}
            </Text>
          </View>
        </TouchableOpacity>

        {displayName && onClear && !loading ? (
          <TouchableOpacity
            onPress={onClear}
            style={styles.clearBtn}
            activeOpacity={0.8}
          >
            <X size={16} color={colors.status.dangerText} />
          </TouchableOpacity>
        ) : null}
      </View>

      {helperText ? <Text style={styles.helperText}>{helperText}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  label: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginTop: 12,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderRadius: borderRadius.xl,
    paddingHorizontal: 12,
    minHeight: 48,
    paddingVertical: 8,
  },
  disabled: {
    opacity: 0.7,
  },
  btnText: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
  },
  placeholderText: {
    color: colors.text.muted,
    fontWeight: typography.fontWeight.normal,
  },
  browsePill: {
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.primary.soft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  browsePillText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  clearBtn: {
    width: 38,
    height: 46,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.status.dangerBg,
    borderWidth: 1,
    borderColor: colors.status.dangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperText: {
    marginTop: 4,
    fontSize: typography.fontSize.xs,
    color: colors.text.muted,
  },
});
