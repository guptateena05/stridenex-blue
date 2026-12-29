import React, { useEffect, useId, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
  Phone,
} from 'lucide-react-native';
import {
  AppAlert,
  AppAlertButton,
  AppAlertPayload,
  AppAlertTone,
  getActiveInlineHostId,
  registerInlineAlertHost,
  subscribeAlert,
  subscribeInlineHosts,
} from '@/utils/appAlert';
import { borderRadius, colors, spacing, typography } from '@/theme';

interface CustomAlertHostProps {
  /**
   * Place `inline` inside an open React Native <Modal> so alerts triggered
   * while that Modal is visible render inside its own overlay layer above it.
   */
  inline?: boolean;
}

function getToneVisual(tone: AppAlertTone) {
  switch (tone) {
    case 'danger':
      return {
        circleBg: '#FEE2E2',
        iconColor: '#DC2626',
        Icon: AlertTriangle,
      };
    case 'error':
      return {
        circleBg: '#FEF2F2',
        iconColor: '#DC2626',
        Icon: AlertCircle,
      };
    case 'success':
      return {
        circleBg: '#DCFCE7',
        iconColor: '#16A34A',
        Icon: CheckCircle2,
      };
    case 'phone':
      return {
        circleBg: colors.primary.light,
        iconColor: colors.primary.DEFAULT,
        Icon: Phone,
      };
    case 'confirm':
      return {
        circleBg: colors.primary.light,
        iconColor: colors.primary.DEFAULT,
        Icon: HelpCircle,
      };
    default:
      return {
        circleBg: colors.primary.light,
        iconColor: colors.primary.DEFAULT,
        Icon: Info,
      };
  }
}

export const CustomAlertHost: React.FC<CustomAlertHostProps> = ({
  inline = false,
}) => {
  const { t } = useTranslation('common');
  const hostId = useId();
  const [alert, setAlert] = useState<AppAlertPayload | null>(null);
  const [activeInlineId, setActiveInlineId] = useState<string | null>(
    getActiveInlineHostId,
  );

  useEffect(() => {
    return subscribeAlert(setAlert);
  }, []);

  useEffect(() => {
    const unsub = subscribeInlineHosts(() => {
      setActiveInlineId(getActiveInlineHostId());
    });
    if (inline) {
      const unreg = registerInlineAlertHost(hostId);
      return () => {
        unreg();
        unsub();
      };
    }
    return unsub;
  }, [hostId, inline]);

  const shouldRender = inline
    ? Boolean(alert) && activeInlineId === hostId
    : Boolean(alert) && activeInlineId === null;

  if (!shouldRender || !alert) {
    return null;
  }

  const { circleBg, iconColor, Icon } = getToneVisual(alert.tone);
  const buttons = alert.buttons;
  const isTwoBtnRow = buttons.length === 2;

  const handlePressButton = (btn: AppAlertButton) => {
    AppAlert.dismiss();
    if (btn.onPress) {
      // Allow dismissal animation/state commit cleanly before follow-up action
      setTimeout(() => {
        btn.onPress?.();
      }, 20);
    }
  };

  const handleBackdropDismiss = () => {
    if (buttons.length === 1) {
      handlePressButton(buttons[0]);
      return;
    }
    const cancelBtn = buttons.find(b => b.style === 'cancel');
    if (cancelBtn) {
      handlePressButton(cancelBtn);
    }
  };

  const renderButtons = () => {
    if (isTwoBtnRow) {
      // Put cancel on the left and primary/destructive on the right
      const ordered =
        buttons[1]?.style === 'cancel' ? [buttons[1], buttons[0]] : buttons;
      return (
        <View style={styles.btnRow}>
          {ordered.map((btn, idx) => {
            const label = btn.text || t('actions.ok');
            const isCancel = btn.style === 'cancel';
            const isDestructive = btn.style === 'destructive';
            const isCompactText = label.length > 12;
            const otherLabel = ordered[idx === 0 ? 1 : 0]?.text || '';
            const widenFlex = !isCancel && label.length > otherLabel.length + 4;
            return (
              <TouchableOpacity
                key={`${label}-${idx}`}
                onPress={() => handlePressButton(btn)}
                activeOpacity={0.85}
                style={[
                  styles.btnHalf,
                  widenFlex && styles.btnHalfWide,
                  isCancel
                    ? styles.btnCancel
                    : isDestructive
                    ? styles.btnDangerSolid
                    : styles.btnPrimarySolid,
                ]}
              >
                <Text
                  style={[
                    styles.btnText,
                    isCompactText && styles.btnTextCompact,
                    isCancel ? styles.btnTextCancel : styles.btnTextInverse,
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.72}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      );
    }

    return (
      <View style={styles.btnStack}>
        {buttons.map((btn, idx) => {
          const isCancel = btn.style === 'cancel';
          const isDestructive = btn.style === 'destructive';
          const isSinglePrimary = buttons.length === 1 && !isDestructive;
          return (
            <TouchableOpacity
              key={`${btn.text || 'btn'}-${idx}`}
              onPress={() => handlePressButton(btn)}
              activeOpacity={0.85}
              style={[
                styles.btnFull,
                isCancel
                  ? styles.btnCancel
                  : isDestructive
                  ? buttons.length === 1
                    ? styles.btnDangerSolid
                    : styles.btnDangerOutline
                  : isSinglePrimary || idx === 0
                  ? styles.btnPrimarySolid
                  : styles.btnSecondarySoft,
              ]}
            >
              <Text
                style={[
                  styles.btnText,
                  isCancel
                    ? styles.btnTextCancel
                    : isDestructive
                    ? buttons.length === 1
                      ? styles.btnTextInverse
                      : styles.btnTextDanger
                    : isSinglePrimary || idx === 0
                    ? styles.btnTextInverse
                    : styles.btnTextPrimary,
                ]}
              >
                {btn.text || t('actions.ok')}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  const cardBody = (
    <Pressable style={styles.backdrop} onPress={handleBackdropDismiss}>
      <Pressable style={styles.card} onPress={e => e.stopPropagation()}>
        <View style={[styles.iconCircle, { backgroundColor: circleBg }]}>
          <Icon size={26} color={iconColor} />
        </View>

        <Text style={styles.title}>{alert.title}</Text>

        {alert.message ? (
          <Text style={styles.message}>{alert.message}</Text>
        ) : null}

        {renderButtons()}
      </Pressable>
    </Pressable>
  );

  if (inline) {
    return <View style={styles.inlineWrap}>{cardBody}</View>;
  }

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleBackdropDismiss}
    >
      {cardBody}
    </Modal>
  );
};

const styles = StyleSheet.create({
  inlineWrap: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    elevation: 30,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.surface,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 14,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    textAlign: 'center',
    lineHeight: 24,
  },
  message: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 20,
  },
  btnStack: {
    width: '100%',
    gap: 9,
    marginTop: 20,
  },
  btnHalf: {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 10,
    paddingVertical: 11,
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnHalfWide: {
    flex: 1.45,
  },
  btnFull: {
    width: '100%',
    minHeight: 46,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimarySolid: {
    backgroundColor: colors.primary.DEFAULT,
  },
  btnSecondarySoft: {
    backgroundColor: colors.primary.light,
  },
  btnDangerSolid: {
    backgroundColor: '#DC2626',
  },
  btnDangerOutline: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  btnCancel: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnText: {
    fontSize: typography.fontSize.sm + 0.5,
    fontWeight: typography.fontWeight.bold,
    textAlign: 'center',
  },
  btnTextCompact: {
    fontSize: typography.fontSize.xs + 1,
  },
  btnTextInverse: {
    color: colors.text.inverse,
  },
  btnTextCancel: {
    color: colors.text.secondary,
  },
  btnTextDanger: {
    color: '#DC2626',
  },
  btnTextPrimary: {
    color: colors.primary.DEFAULT,
  },
});
