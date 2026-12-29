import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { RefreshCw, Send, X } from 'lucide-react-native';
import { MessageReferenceDoctype, RequestMessageItem } from '@/types';
import { useApp } from '@/context/AppContext';
import { AppAlert } from '@/utils/appAlert';
import { CustomAlertHost } from '@/components/CustomAlertHost';
import { borderRadius, colors, spacing, typography } from '@/theme';

interface RequestMessagesModalProps {
  visible: boolean;
  onClose: () => void;
  referenceDoctype: MessageReferenceDoctype;
  referenceName: string;
  title: string;
  subtitle?: string;
}

export const RequestMessagesModal: React.FC<RequestMessagesModalProps> = ({
  visible,
  onClose,
  referenceDoctype,
  referenceName,
  title,
  subtitle,
}) => {
  const { t } = useTranslation('applications');
  const { fetchRequestMessages, sendMessageOnThread } = useApp();
  const [messages, setMessages] = useState<RequestMessageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState('');

  const loadSeqRef = useRef(0);

  const loadMessages = useCallback(async () => {
    if (!referenceName) return;
    const seq = ++loadSeqRef.current;
    setLoading(true);
    try {
      const list = await fetchRequestMessages({
        reference_doctype: referenceDoctype,
        reference_name: referenceName,
        limit: 100,
        offset: 0,
      });
      if (loadSeqRef.current !== seq) return;
      setMessages(list);
    } catch (err) {
      if (loadSeqRef.current !== seq) return;
      AppAlert.alert(
        t('chat.title'),
        err instanceof Error ? err.message : t('chat.loadFailed'),
      );
    } finally {
      if (loadSeqRef.current === seq) {
        setLoading(false);
      }
    }
  }, [fetchRequestMessages, referenceDoctype, referenceName, t]);

  useEffect(() => {
    if (visible && referenceName) {
      setMessages([]);
      loadMessages().catch(() => {});
    } else {
      loadSeqRef.current += 1;
      setMessages([]);
      setDraft('');
      setLoading(false);
    }
  }, [visible, referenceDoctype, referenceName, loadMessages]);

  const handleSend = async () => {
    const text = draft.trim();
    if (!text || sending || !referenceName) return;
    setSending(true);
    try {
      const created = await sendMessageOnThread({
        reference_doctype: referenceDoctype,
        reference_name: referenceName,
        message_text: text,
      });
      setMessages(prev => [...prev, created]);
      setDraft('');
    } catch (err) {
      AppAlert.alert(
        t('chat.title'),
        err instanceof Error ? err.message : t('chat.sendFailed'),
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={styles.sheet}>
          <View style={styles.dragHandle} />

          <View style={styles.header}>
            <View style={styles.headerTextCol}>
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <TouchableOpacity
              onPress={loadMessages}
              disabled={loading}
              style={styles.iconBtn}
              activeOpacity={0.8}
            >
              <RefreshCw size={16} color={colors.primary.DEFAULT} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onClose}
              style={styles.iconBtn}
              activeOpacity={0.8}
            >
              <X size={18} color={colors.text.secondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.threadScroll}
            contentContainerStyle={styles.threadContent}
            showsVerticalScrollIndicator={false}
          >
            {loading && messages.length === 0 ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
              </View>
            ) : messages.length === 0 ? (
              <View style={styles.centerBox}>
                <Text style={styles.emptyText}>{t('chat.emptyTitle')}</Text>
              </View>
            ) : (
              messages.map(msg => {
                const isWorker = msg.sender_type === 'Worker';
                return (
                  <View
                    key={msg.name}
                    style={[
                      styles.bubbleWrap,
                      isWorker ? styles.bubbleWrapRight : styles.bubbleWrapLeft,
                    ]}
                  >
                    <View
                      style={[
                        styles.bubble,
                        isWorker ? styles.bubbleWorker : styles.bubbleIndustry,
                      ]}
                    >
                      <Text
                        style={[
                          styles.senderLabel,
                          isWorker && styles.senderLabelWorker,
                        ]}
                      >
                        {isWorker ? t('chat.youLabel') : t('chat.employerLabel')}
                      </Text>
                      <Text
                        style={[
                          styles.msgText,
                          isWorker && styles.msgTextWorker,
                        ]}
                      >
                        {msg.message_text}
                      </Text>
                      <Text
                        style={[
                          styles.timeText,
                          isWorker && styles.timeTextWorker,
                        ]}
                      >
                        {msg.sent_at}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>

          <View style={styles.composerRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={t('chat.inputPh')}
              placeholderTextColor={colors.text.muted}
              multiline
              style={styles.input}
            />
            <TouchableOpacity
              onPress={handleSend}
              disabled={!draft.trim() || sending}
              activeOpacity={0.85}
              style={[
                styles.sendBtn,
                (!draft.trim() || sending) && styles.sendBtnDisabled,
              ]}
            >
              {sending ? (
                <ActivityIndicator size="small" color={colors.text.inverse} />
              ) : (
                <Send size={18} color={colors.text.inverse} />
              )}
            </TouchableOpacity>
          </View>
        </View>
        {visible ? <CustomAlertHost inline /> : null}
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '82%',
    backgroundColor: colors.background.light,
    borderTopLeftRadius: borderRadius['2xl'],
    borderTopRightRadius: borderRadius['2xl'],
    overflow: 'hidden',
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTextCol: {
    flex: 1,
  },
  title: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  subtitle: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    marginTop: 2,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  threadScroll: {
    flex: 1,
  },
  threadContent: {
    padding: spacing.md,
    gap: 10,
    flexGrow: 1,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    fontSize: typography.fontSize.sm,
    color: colors.text.muted,
    textAlign: 'center',
  },
  bubbleWrap: {
    flexDirection: 'row',
  },
  bubbleWrapRight: {
    justifyContent: 'flex-end',
  },
  bubbleWrapLeft: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: borderRadius.xl,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderWidth: 1,
  },
  bubbleWorker: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
    borderBottomRightRadius: 4,
  },
  bubbleIndustry: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },
  senderLabel: {
    fontSize: 10,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
    marginBottom: 3,
  },
  senderLabelWorker: {
    color: 'rgba(255, 255, 255, 0.85)',
  },
  msgText: {
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.primary,
    lineHeight: 20,
  },
  msgTextWorker: {
    color: colors.text.inverse,
  },
  timeText: {
    fontSize: 10,
    color: colors.text.muted,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  timeTextWorker: {
    color: 'rgba(255, 255, 255, 0.78)',
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.primary,
    maxHeight: 96,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.primary.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
});
