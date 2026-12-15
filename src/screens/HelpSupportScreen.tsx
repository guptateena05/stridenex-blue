import React, { useState } from 'react';
import {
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
import {
  ChevronDown,
  ChevronUp,
  CircleCheck,
  Phone,
  Send,
} from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { FAQS_DATA } from '@/data/mockData';
import { ScreenHeader } from '@/components/ScreenHeader';
import { AppAlert } from '@/utils/appAlert';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'HelpSupport'>;

export const HelpSupportScreen: React.FC<Props> = ({ navigation }) => {
  const { language, t } = useApp();
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQS_DATA[0].id);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSend = () => {
    if (!subject.trim() && !message.trim()) return;
    setSubject('');
    setMessage('');
    setSent(true);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={t.help.title}
        onBack={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Helpline Card */}
          <View style={styles.helplineCard}>
            <Text style={styles.helplineTitle}>{t.help.helplineTitle}</Text>
            <Text style={styles.helplineSub}>{t.help.helplineSub}</Text>
            <TouchableOpacity
              onPress={() =>
                AppAlert.alert(
                  t.help.helplineTitle,
                  '1800-120-4545 (Toll Free)',
                  [{ text: t.common.ok }],
                  { tone: 'phone' },
                )
              }
              activeOpacity={0.85}
              style={styles.callNowBtn}
            >
              <Phone size={18} color={colors.primary.DEFAULT} />
              <Text style={styles.callNowText}>{t.help.callNowBtn}</Text>
            </TouchableOpacity>
          </View>

          {/* FAQs */}
          <Text style={styles.sectionTitle}>{t.help.faqTitle}</Text>
          {FAQS_DATA.map(faq => {
            const isOpen = openFaqId === faq.id;
            return (
              <TouchableOpacity
                key={faq.id}
                onPress={() => setOpenFaqId(isOpen ? null : faq.id)}
                activeOpacity={0.85}
                style={styles.faqCard}
              >
                <View style={styles.faqHeader}>
                  <Text style={styles.faqQuestion}>
                    {language === 'hi' ? faq.qHi : faq.qEn}
                  </Text>
                  {isOpen ? (
                    <ChevronUp size={19} color={colors.primary.DEFAULT} />
                  ) : (
                    <ChevronDown size={19} color={colors.text.muted} />
                  )}
                </View>
                {isOpen ? (
                  <Text style={styles.faqAnswer}>
                    {language === 'hi' ? faq.aHi : faq.aEn}
                  </Text>
                ) : null}
              </TouchableOpacity>
            );
          })}

          {/* Message Form */}
          <Text style={styles.sectionTitle}>{t.help.contactTitle}</Text>
          <View style={styles.formCard}>
            {sent ? (
              <View style={styles.sentBanner}>
                <CircleCheck size={20} color={colors.status.successText} />
                <View style={styles.sentBody}>
                  <Text style={styles.sentTitle}>{t.help.sentTitle}</Text>
                  <Text style={styles.sentSub}>{t.help.sentSub}</Text>
                </View>
              </View>
            ) : null}

            <TextInput
              value={subject}
              onChangeText={v => {
                setSubject(v);
                setSent(false);
              }}
              placeholder={t.help.subjectPh}
              placeholderTextColor={colors.text.muted}
              multiline={false}
              numberOfLines={1}
              style={[styles.input, styles.singleInput]}
            />
            <TextInput
              value={message}
              onChangeText={v => {
                setMessage(v);
                setSent(false);
              }}
              placeholder={t.help.messagePh}
              placeholderTextColor={colors.text.muted}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              style={[styles.input, styles.textArea]}
            />
            <TouchableOpacity
              onPress={handleSend}
              activeOpacity={0.85}
              style={styles.sendBtn}
            >
              <Send size={18} color={colors.text.inverse} />
              <Text style={styles.sendBtnText}>{t.help.sendBtn}</Text>
            </TouchableOpacity>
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
  flex: {
    flex: 1,
    backgroundColor: colors.background.light,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  helplineCard: {
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  helplineTitle: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
  },
  helplineSub: {
    color: '#DBEAFE',
    fontSize: typography.fontSize.sm,
    marginTop: 4,
    marginBottom: 14,
    lineHeight: 20,
  },
  callNowBtn: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  callNowText: {
    color: colors.primary.DEFAULT,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  sectionTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginBottom: 10,
    marginTop: 4,
  },
  faqCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  faqQuestion: {
    flex: 1,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  faqAnswer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.status.successBg,
    borderColor: colors.status.successBorder,
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    padding: 12,
    marginBottom: 12,
  },
  sentBody: {
    flex: 1,
  },
  sentTitle: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.status.successText,
  },
  sentSub: {
    fontSize: typography.fontSize.xs,
    color: colors.status.successText,
    marginTop: 2,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.primary,
    marginBottom: 10,
  },
  singleInput: {
    height: 46,
    paddingVertical: 0,
    textAlignVertical: 'center',
  },
  textArea: {
    minHeight: 86,
  },
  sendBtn: {
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  sendBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
});
