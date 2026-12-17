import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Eye, EyeOff, Lock, Mail, X } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { AppAlert } from '@/utils/appAlert';
import { isUnsetOrDummyEmail } from '@/utils/email';
import { borderRadius, colors, spacing, typography } from '@/theme';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ChangePasswordModalProps {
  visible: boolean;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  visible,
  onClose,
}) => {
  const { t, changePassword } = useApp();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      setErrorMsg(null);
    }
  }, [visible]);

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!currentPassword) {
      setErrorMsg('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMsg(t.auth.errPasswordLen);
      return;
    }
    if (newPassword === currentPassword) {
      setErrorMsg('New password must differ from current password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg(t.auth.errPasswordMatch);
      return;
    }

    setSaving(true);
    try {
      const msg = await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      onClose();
      AppAlert.alert(
        t.settings.changePasswordBtn,
        `${msg || 'Password changed successfully.'} Please log in with your new password.`,
        [{ text: t.common.ok }],
        { tone: 'success' },
      );
    } catch (err) {
      setSaving(false);
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to change password',
      );
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.kbdWrap}
        >
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.header}>
              <View style={styles.titleRow}>
                <View style={styles.iconCircle}>
                  <Lock size={18} color={colors.primary.DEFAULT} />
                </View>
                <Text style={styles.title}>{t.settings.changePasswordBtn}</Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={styles.closeBtn}
                disabled={saving}
              >
                <X size={18} color={colors.text.secondary} />
              </TouchableOpacity>
            </View>

            {errorMsg ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>{t.settings.currentPasswordLabel}</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                value={currentPassword}
                onChangeText={v => {
                  setCurrentPassword(v);
                  setErrorMsg(null);
                }}
                placeholder="••••••••"
                placeholderTextColor={colors.text.muted}
                secureTextEntry={!showCurrent}
                style={styles.passwordInput}
              />
              <TouchableOpacity
                onPress={() => setShowCurrent(s => !s)}
                style={styles.eyeBtn}
              >
                {showCurrent ? (
                  <EyeOff size={18} color={colors.text.muted} />
                ) : (
                  <Eye size={18} color={colors.text.muted} />
                )}
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>{t.settings.newPasswordLabel}</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                value={newPassword}
                onChangeText={v => {
                  setNewPassword(v);
                  setErrorMsg(null);
                }}
                placeholder={t.auth.passwordPh}
                placeholderTextColor={colors.text.muted}
                secureTextEntry={!showNew}
                style={styles.passwordInput}
              />
              <TouchableOpacity
                onPress={() => setShowNew(s => !s)}
                style={styles.eyeBtn}
              >
                {showNew ? (
                  <EyeOff size={18} color={colors.text.muted} />
                ) : (
                  <Eye size={18} color={colors.text.muted} />
                )}
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>
              {t.settings.confirmPasswordLabel}
            </Text>
            <View style={styles.passwordWrap}>
              <TextInput
                value={confirmPassword}
                onChangeText={v => {
                  setConfirmPassword(v);
                  setErrorMsg(null);
                }}
                placeholder={t.auth.confirmPasswordPh}
                placeholderTextColor={colors.text.muted}
                secureTextEntry={!showConfirm}
                style={styles.passwordInput}
              />
              <TouchableOpacity
                onPress={() => setShowConfirm(s => !s)}
                style={styles.eyeBtn}
              >
                {showConfirm ? (
                  <EyeOff size={18} color={colors.text.muted} />
                ) : (
                  <Eye size={18} color={colors.text.muted} />
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.actionsRow}>
              <TouchableOpacity
                onPress={onClose}
                disabled={saving}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>{t.common.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={saving}
                style={[styles.primaryBtn, saving && styles.disabled]}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {t.common.saveChanges}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
};

interface UpdateEmailModalProps {
  visible: boolean;
  onClose: () => void;
}

export const UpdateEmailModal: React.FC<UpdateEmailModalProps> = ({
  visible,
  onClose,
}) => {
  const { t, userProfile, updateAccountEmail } = useApp();
  const isPlaceholder = isUnsetOrDummyEmail(userProfile.userEmail);

  const [email, setEmail] = useState(
    isPlaceholder ? '' : userProfile.userEmail || '',
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setEmail(isPlaceholder ? '' : userProfile.userEmail || '');
      setErrorMsg(null);
    }
  }, [visible, isPlaceholder, userProfile.userEmail]);

  const handleSave = async () => {
    setErrorMsg(null);
    const clean = email.trim().toLowerCase();
    if (!clean || !EMAIL_REGEX.test(clean)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (clean.endsWith('@blue.stridenex.local')) {
      setErrorMsg(
        'Placeholder @blue.stridenex.local addresses cannot be used. Enter your personal email.',
      );
      return;
    }
    if (
      !isPlaceholder &&
      clean === (userProfile.userEmail || '').trim().toLowerCase()
    ) {
      setErrorMsg('Please enter a new email address different from your current email.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateAccountEmail(clean);
      onClose();
      AppAlert.alert(
        t.settings.updateEmailBtn,
        res.message || 'Email updated successfully',
        [{ text: t.common.ok }],
        { tone: 'success' },
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to update email',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.kbdWrap}
        >
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.header}>
              <View style={styles.titleRow}>
                <View style={styles.iconCircle}>
                  <Mail size={18} color={colors.primary.DEFAULT} />
                </View>
                <Text style={styles.title}>{t.settings.updateEmailBtn}</Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={styles.closeBtn}
                disabled={saving}
              >
                <X size={18} color={colors.text.secondary} />
              </TouchableOpacity>
            </View>

            {isPlaceholder ? (
              <Text style={styles.hintText}>
                Link a personal email address for security alerts and account
                recovery.
              </Text>
            ) : null}

            {errorMsg ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>{t.settings.emailLabel}</Text>
            <TextInput
              value={email}
              onChangeText={v => {
                setEmail(v);
                setErrorMsg(null);
              }}
              placeholder={t.auth.emailPh}
              placeholderTextColor={colors.text.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />

            <View style={styles.actionsRow}>
              <TouchableOpacity
                onPress={onClose}
                disabled={saving}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>{t.common.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSave}
                disabled={saving}
                style={[styles.primaryBtn, saving && styles.disabled]}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {t.common.saveChanges}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  kbdWrap: {
    width: '100%',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  closeBtn: {
    padding: 6,
    borderRadius: borderRadius.full,
    backgroundColor: '#F1F5F9',
  },
  hintText: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    marginBottom: 8,
    lineHeight: 18,
  },
  errorBanner: {
    backgroundColor: colors.status.dangerBg,
    borderColor: colors.status.dangerBorder,
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    padding: 10,
    marginBottom: 8,
  },
  errorText: {
    color: colors.status.dangerText,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  label: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginTop: 8,
    marginBottom: 5,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 14,
    height: 46,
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
    height: 46,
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
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: spacing.md,
  },
  cancelBtn: {
    flex: 1,
    borderRadius: borderRadius.xl,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#F8FAFC',
  },
  cancelBtnText: {
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
  },
  primaryBtn: {
    flex: 1,
    borderRadius: borderRadius.xl,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: colors.primary.DEFAULT,
  },
  primaryBtnText: {
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
  },
  disabled: {
    opacity: 0.6,
  },
});
