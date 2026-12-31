import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  ChevronRight,
  ExternalLink,
  HelpCircle,
  MessageSquarePlus,
  Paperclip,
  Send,
  ShieldAlert,
  Ticket,
  X,
} from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import {
  formatLocalizedDate,
  translateTicketPriority,
  translateTicketStatus,
} from '@/localization';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  addTicketCommentApi,
  createTicketApi,
  getMyTicketsApi,
  getTicketDetailsApi,
  resolveFrappeFileUrl,
} from '@/api/blueApi';
import { pickUploadAsset } from '@/utils/filePicker';
import { AppAlert } from '@/utils/appAlert';
import {
  FileUploadAsset,
  TicketDetail,
  TicketPriority,
  TicketSummary,
} from '@/types';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'HelpSupport'>;

type HelpTab = 'raise' | 'tickets' | 'faqs';

const PRIORITIES: TicketPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

function formatTicketDate(raw?: string): string {
  if (!raw) return '';
  return formatLocalizedDate(raw) || raw;
}

function getStatusColors(status?: string): {
  bg: string;
  text: string;
  border: string;
} {
  const s = (status || '').toLowerCase();
  if (s === 'resolved' || s === 'closed') {
    return {
      bg: colors.status.successBg,
      text: colors.status.successText,
      border: colors.status.successBorder,
    };
  }
  if (s === 'replied' || s === 'in progress') {
    return {
      bg: colors.primary.light,
      text: colors.primary.DEFAULT,
      border: colors.primary.soft,
    };
  }
  return {
    bg: colors.status.warningBg,
    text: colors.status.warningText,
    border: colors.status.warningBorder,
  };
}

function getPriorityColors(priority?: string): { bg: string; text: string } {
  const p = (priority || '').toLowerCase();
  if (p === 'urgent' || p === 'high') {
    return { bg: colors.status.dangerBg, text: colors.status.dangerText };
  }
  if (p === 'medium') {
    return { bg: colors.status.warningBg, text: colors.status.warningText };
  }
  return { bg: '#F1F5F9', text: colors.text.secondary };
}

export const HelpSupportScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation(['help', 'common']);

  const [activeTab, setActiveTab] = useState<HelpTab>('raise');

  // Raise Ticket State (4.1)
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('Medium');
  const [createAttachments, setCreateAttachments] = useState<FileUploadAsset[]>(
    [],
  );
  const [submittingTicket, setSubmittingTicket] = useState(false);

  // My Tickets State (4.2)
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [refreshingTickets, setRefreshingTickets] = useState(false);
  const [ticketsError, setTicketsError] = useState<string | null>(null);

  // Ticket Detail & Reply Modal State (4.3 & 4.4)
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [ticketDetail, setTicketDetail] = useState<TicketDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyAttachments, setReplyAttachments] = useState<FileUploadAsset[]>(
    [],
  );
  const [sendingReply, setSendingReply] = useState(false);

  const loadTickets = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshingTickets(true);
    } else {
      setLoadingTickets(true);
    }
    setTicketsError(null);
    try {
      const list = await getMyTicketsApi();
      setTickets(list);
    } catch (err: unknown) {
      setTicketsError(
        err instanceof Error ? err.message : t('help:tickets.loadFailed'),
      );
    } finally {
      setLoadingTickets(false);
      setRefreshingTickets(false);
    }
  }, [t]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleTabChange = (tab: HelpTab) => {
    setActiveTab(tab);
    if (tab === 'tickets') {
      loadTickets(true);
    }
  };

  const handlePickFile = async (target: 'create' | 'reply') => {
    try {
      const asset = await pickUploadAsset('document');
      if (!asset) return;
      if (target === 'create') {
        setCreateAttachments(prev => [...prev, asset]);
      } else {
        setReplyAttachments(prev => [...prev, asset]);
      }
    } catch (err: unknown) {
      AppAlert.alert(
        t('common:labels.error'),
        err instanceof Error ? err.message : t('help:tickets.attachFailed'),
      );
    }
  };

  const handleSubmitTicket = async () => {
    if (!subject.trim()) {
      AppAlert.alert(t('common:labels.error'), t('help:form.errSubject'));
      return;
    }
    if (!description.trim()) {
      AppAlert.alert(t('common:labels.error'), t('help:form.errDesc'));
      return;
    }

    setSubmittingTicket(true);
    try {
      const result = await createTicketApi({
        subject: subject.trim(),
        description: description.trim(),
        priority,
        attachments: createAttachments,
      });

      setSubject('');
      setDescription('');
      setPriority('Medium');
      setCreateAttachments([]);

      const idLabel = result.ticket_id ? ` (#${result.ticket_id})` : '';
      AppAlert.alert(
        t('help:form.successTitle'),
        result.message
          ? `${result.message}${idLabel}`
          : t('help:form.successMsg', { id: result.ticket_id || '' }),
        undefined,
        { tone: 'success' },
      );
      setActiveTab('tickets');
      loadTickets();
    } catch (err: unknown) {
      AppAlert.alert(
        t('common:labels.error'),
        err instanceof Error ? err.message : t('common:errors.generic'),
      );
    } finally {
      setSubmittingTicket(false);
    }
  };

  const openTicketDetail = useCallback(async (ticketId: string) => {
    setSelectedTicketId(ticketId);
    setTicketDetail(null);
    setDetailError(null);
    setReplyText('');
    setReplyAttachments([]);
    setLoadingDetail(true);

    try {
      const detail = await getTicketDetailsApi(ticketId);
      setTicketDetail(detail);
    } catch (err: unknown) {
      setDetailError(
        err instanceof Error ? err.message : t('help:tickets.loadFailed'),
      );
    } finally {
      setLoadingDetail(false);
    }
  }, [t]);

  const handleSendReply = async () => {
    if (!selectedTicketId) return;
    if (!replyText.trim() && replyAttachments.length === 0) {
      AppAlert.alert(t('common:labels.error'), t('help:tickets.emptyReplyErr'));
      return;
    }

    setSendingReply(true);
    try {
      await addTicketCommentApi({
        ticket_id: selectedTicketId,
        message: replyText.trim() || t('help:tickets.attachmentFallback'),
        attachments: replyAttachments,
      });
      setReplyText('');
      setReplyAttachments([]);
      const updated = await getTicketDetailsApi(selectedTicketId);
      setTicketDetail(updated);
      loadTickets(true);
    } catch (err: unknown) {
      AppAlert.alert(
        t('common:labels.error'),
        err instanceof Error ? err.message : t('help:tickets.sendReplyFailed'),
      );
    } finally {
      setSendingReply(false);
    }
  };

  const handleOpenAttachment = async (fileUrl: string) => {
    const fullUrl = resolveFrappeFileUrl(fileUrl);
    if (!fullUrl) return;
    try {
      await Linking.openURL(fullUrl);
    } catch {
      AppAlert.alert(
        t('common:labels.error'),
        t('help:tickets.openAttachFailed'),
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={t('help:title')}
        onBack={() => navigation.goBack()}
      />

      {/* Dynamic Helpdesk Tab Switcher */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          onPress={() => handleTabChange('raise')}
          activeOpacity={0.85}
          style={[styles.tabPill, activeTab === 'raise' && styles.tabPillActive]}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'raise' && styles.tabTextActive,
            ]}
            numberOfLines={1}
          >
            {t('help:tabs.newTicket')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleTabChange('tickets')}
          activeOpacity={0.85}
          style={[
            styles.tabPill,
            activeTab === 'tickets' && styles.tabPillActive,
          ]}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'tickets' && styles.tabTextActive,
            ]}
            numberOfLines={2}
          >
            {`${t('help:tabs.myTickets')}${tickets.length > 0 ? ` (${tickets.length})` : ''}`}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleTabChange('faqs')}
          activeOpacity={0.85}
          style={[styles.tabPill, activeTab === 'faqs' && styles.tabPillActive]}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'faqs' && styles.tabTextActive,
            ]}
            numberOfLines={2}
          >
            {t('help:tabs.faqs')}
          </Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        {activeTab === 'raise' ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.formCard}>
              <Text style={styles.sectionTitle}>{t('help:form.sectionTitle')}</Text>

              <Text style={styles.fieldLabel}>{t('help:form.subjectLabel')}</Text>
              <TextInput
                value={subject}
                onChangeText={setSubject}
                placeholder={t('help:form.subjectPh')}
                placeholderTextColor={colors.text.muted}
                multiline={false}
                numberOfLines={1}
                style={[styles.input, styles.singleInput]}
              />

              <Text style={styles.fieldLabel}>{t('help:form.priorityLabel')}</Text>
              <View style={styles.priorityRow}>
                {PRIORITIES.map(item => {
                  const active = priority === item;
                  return (
                    <TouchableOpacity
                      key={item}
                      onPress={() => setPriority(item)}
                      activeOpacity={0.85}
                      style={[
                        styles.priorityChip,
                        active && styles.priorityChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.priorityChipText,
                          active && styles.priorityChipTextActive,
                        ]}
                      >
                        {translateTicketPriority(item)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>{t('help:form.descLabel')}</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder={t('help:form.descPh')}
                placeholderTextColor={colors.text.muted}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                style={[styles.input, styles.textArea]}
              />

              <View style={styles.attachHeaderRow}>
                <Text style={styles.fieldLabel}>{t('help:form.attachmentsLabel')}</Text>
                <TouchableOpacity
                  onPress={() => handlePickFile('create')}
                  activeOpacity={0.8}
                  style={styles.attachChipBtn}
                >
                  <Paperclip size={14} color={colors.primary.DEFAULT} />
                  <Text style={styles.attachChipText}>{t('help:form.attachFileBtn')}</Text>
                </TouchableOpacity>
              </View>

              {createAttachments.length > 0 ? (
                <View style={styles.attachList}>
                  {createAttachments.map((file, idx) => (
                    <View
                      key={`${file.name}-${idx}`}
                      style={styles.attachedPill}
                    >
                      <Text style={styles.attachedName} numberOfLines={1}>
                        {file.name}
                      </Text>
                      <TouchableOpacity
                        onPress={() =>
                          setCreateAttachments(prev =>
                            prev.filter((_, i) => i !== idx),
                          )
                        }
                        hitSlop={8}
                      >
                        <X size={14} color={colors.status.dangerText} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              ) : null}

              <TouchableOpacity
                onPress={handleSubmitTicket}
                disabled={submittingTicket}
                activeOpacity={0.85}
                style={[
                  styles.sendBtn,
                  submittingTicket && styles.sendBtnDisabled,
                ]}
              >
                {submittingTicket ? (
                  <ActivityIndicator size="small" color={colors.text.inverse} />
                ) : (
                  <>
                    <Send size={18} color={colors.text.inverse} />
                    <Text style={styles.sendBtnText} numberOfLines={1}>
                      {t('help:form.submitBtn')}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        ) : null}

        {activeTab === 'tickets' ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshingTickets}
                onRefresh={() => loadTickets(true)}
                colors={[colors.primary.DEFAULT]}
              />
            }
            showsVerticalScrollIndicator={false}
          >
            {loadingTickets && tickets.length === 0 ? (
              <View style={styles.centerCard}>
                <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
              </View>
            ) : ticketsError ? (
              <View style={styles.centerCard}>
                <Text style={styles.errorText}>{ticketsError}</Text>
                <TouchableOpacity
                  onPress={() => loadTickets()}
                  style={styles.retryBtn}
                >
                  <Text style={styles.retryText}>{t('common:actions.retry')}</Text>
                </TouchableOpacity>
              </View>
            ) : tickets.length === 0 ? (
              <View style={styles.centerCard}>
                <View style={styles.emptyIconWrap}>
                  <Ticket size={28} color={colors.primary.DEFAULT} />
                </View>
                <Text style={styles.emptyTitle}>{t('help:tickets.emptyTitle')}</Text>
                <Text style={styles.emptySub}>{t('help:tickets.emptySubtitle')}</Text>
                <TouchableOpacity
                  onPress={() => handleTabChange('raise')}
                  activeOpacity={0.85}
                  style={styles.emptyActionBtn}
                >
                  <MessageSquarePlus size={16} color={colors.text.inverse} />
                  <Text style={styles.emptyActionText}>
                    {t('help:tabs.newTicket')}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              tickets.map(ticket => {
                const statusTheme = getStatusColors(ticket.status);
                const priorityTheme = getPriorityColors(ticket.priority);
                return (
                  <TouchableOpacity
                    key={String(ticket.ticket_id)}
                    onPress={() => openTicketDetail(String(ticket.ticket_id))}
                    activeOpacity={0.85}
                    style={styles.ticketCard}
                  >
                    <View style={styles.ticketTopRow}>
                      <Text style={styles.ticketIdText}>
                        #{ticket.ticket_id}
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: statusTheme.bg,
                            borderColor: statusTheme.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            { color: statusTheme.text },
                          ]}
                        >
                          {translateTicketStatus(ticket.status || 'Open')}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.ticketSubject} numberOfLines={2}>
                      {ticket.subject}
                    </Text>

                    <View style={styles.ticketBottomRow}>
                      <View
                        style={[
                          styles.priorityBadge,
                          { backgroundColor: priorityTheme.bg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.priorityBadgeText,
                            { color: priorityTheme.text },
                          ]}
                        >
                          {translateTicketPriority(ticket.priority || 'Medium')}
                        </Text>
                      </View>
                      <Text style={styles.ticketDate}>
                        {formatTicketDate(ticket.creation)}
                      </Text>
                      <ChevronRight size={17} color={colors.text.muted} />
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        ) : null}
        {activeTab === 'faqs' ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.sectionTitle}>{t('help:faqs.title')}</Text>

            {[
              {
                id: 'q1',
                category: t('help:faqs.categoryPlatform'),
                q: t('help:faqs.q1'),
                a: t('help:faqs.a1'),
              },
              {
                id: 'q2',
                category: t('help:faqs.categoryPlatform'),
                q: t('help:faqs.q2'),
                a: t('help:faqs.a2'),
              },
              {
                id: 'q3',
                category: t('help:faqs.categoryPlatform'),
                q: t('help:faqs.q3'),
                a: t('help:faqs.a3'),
              },
              {
                id: 'acc-del',
                category: t('help:faqs.categorySecurity'),
                q: t('help:faqs.qAccountDelete'),
                a: t('help:faqs.aAccountDelete'),
                isAccountDelete: true,
              },
            ].map(item => (
              <View key={item.id} style={styles.faqCard}>
                <View style={styles.faqHeaderRow}>
                  <View
                    style={[
                      styles.faqCategoryPill,
                      item.isAccountDelete && styles.faqCategoryPillDanger,
                    ]}
                  >
                    <Text
                      style={[
                        styles.faqCategoryText,
                        item.isAccountDelete && styles.faqCategoryTextDanger,
                      ]}
                    >
                      {item.category}
                    </Text>
                  </View>
                  {item.isAccountDelete ? (
                    <ShieldAlert size={16} color="#DC2626" />
                  ) : (
                    <HelpCircle size={16} color={colors.primary.DEFAULT} />
                  )}
                </View>

                <Text style={styles.faqQuestion}>{item.q}</Text>
                <Text style={styles.faqAnswer}>{item.a}</Text>

                {item.isAccountDelete ? (
                  <TouchableOpacity
                    onPress={() => navigation.navigate('DeleteAccount')}
                    activeOpacity={0.85}
                    style={styles.faqActionBtn}
                  >
                    <Text style={styles.faqActionText}>
                      {t('help:faqs.deleteAccountBtn')}
                    </Text>
                    <ChevronRight size={15} color="#DC2626" />
                  </TouchableOpacity>
                ) : null}
              </View>
            ))}
          </ScrollView>
        ) : null}
      </KeyboardAvoidingView>

      {/* Ticket Detail & Comments Modal (4.3 & 4.4) */}
      <Modal
        visible={Boolean(selectedTicketId)}
        animationType="slide"
        onRequestClose={() => setSelectedTicketId(null)}
      >
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderTitleWrap}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {selectedTicketId
                  ? `${t('help:tickets.detailsTitle')} #${selectedTicketId}`
                  : t('help:tickets.detailsTitle')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setSelectedTicketId(null)}
              style={styles.modalCloseBtn}
            >
              <X size={20} color={colors.text.primary} />
            </TouchableOpacity>
          </View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.flex}
          >
            {loadingDetail ? (
              <View style={styles.detailLoadingWrap}>
                <ActivityIndicator
                  size="large"
                  color={colors.primary.DEFAULT}
                />
              </View>
            ) : detailError ? (
              <View style={styles.detailLoadingWrap}>
                <Text style={styles.errorText}>{detailError}</Text>
                <TouchableOpacity
                  onPress={() =>
                    selectedTicketId && openTicketDetail(selectedTicketId)
                  }
                  style={styles.retryBtn}
                >
                  <Text style={styles.retryText}>{t('common:actions.retry')}</Text>
                </TouchableOpacity>
              </View>
            ) : ticketDetail ? (
              <>
                <ScrollView
                  style={styles.flex}
                  contentContainerStyle={styles.detailScrollContent}
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.detailSummaryCard}>
                    <View style={styles.ticketTopRow}>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: getStatusColors(
                              ticketDetail.status,
                            ).bg,
                            borderColor: getStatusColors(ticketDetail.status)
                              .border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            {
                              color: getStatusColors(ticketDetail.status).text,
                            },
                          ]}
                        >
                          {translateTicketStatus(ticketDetail.status)}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.priorityBadge,
                          {
                            backgroundColor: getPriorityColors(
                              ticketDetail.priority,
                            ).bg,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.priorityBadgeText,
                            {
                              color: getPriorityColors(ticketDetail.priority)
                                .text,
                            },
                          ]}
                        >
                          {translateTicketPriority(ticketDetail.priority)}
                        </Text>
                      </View>
                      <Text style={styles.detailDateText}>
                        {formatTicketDate(ticketDetail.created_at)}
                      </Text>
                    </View>

                    <Text style={styles.detailSubject}>
                      {ticketDetail.subject}
                    </Text>
                    <Text style={styles.detailDesc}>
                      {ticketDetail.description}
                    </Text>

                    {ticketDetail.attachments &&
                    ticketDetail.attachments.length > 0 ? (
                      <View style={styles.detailAttachWrap}>
                        {ticketDetail.attachments.map((att, idx) => (
                          <TouchableOpacity
                            key={`${att.file_url}-${idx}`}
                            onPress={() => handleOpenAttachment(att.file_url)}
                            style={styles.attachmentLinkChip}
                          >
                            <Paperclip
                              size={13}
                              color={colors.primary.DEFAULT}
                            />
                            <Text
                              style={styles.attachmentLinkText}
                              numberOfLines={1}
                            >
                              {att.file_name}
                            </Text>
                            <ExternalLink
                              size={12}
                              color={colors.primary.DEFAULT}
                            />
                          </TouchableOpacity>
                        ))}
                      </View>
                    ) : null}
                  </View>

                  <Text style={styles.commentsHeading}>
                    {t('help:tickets.conversation', {
                      count: ticketDetail.comments?.length || 0,
                    })}
                  </Text>

                  {(ticketDetail.comments || []).length === 0 ? (
                    <View style={styles.noCommentsCard}>
                      <Text style={styles.noCommentsText}>
                        {t('help:tickets.noReplies')}
                      </Text>
                    </View>
                  ) : (
                    ticketDetail.comments.map(comment => (
                      <View
                        key={String(comment.comment_id)}
                        style={[
                          styles.commentBubble,
                          comment.is_user
                            ? styles.commentUser
                            : styles.commentSupport,
                        ]}
                      >
                        <View style={styles.commentMetaRow}>
                          <Text style={styles.commentAuthor}>
                            {comment.comment_by}
                          </Text>
                          <Text style={styles.commentTime}>
                            {formatTicketDate(comment.created_at)}
                          </Text>
                        </View>
                        <Text style={styles.commentMessage}>
                          {comment.message}
                        </Text>

                        {comment.attachments &&
                        comment.attachments.length > 0 ? (
                          <View style={styles.detailAttachWrap}>
                            {comment.attachments.map((att, idx) => (
                              <TouchableOpacity
                                key={`${att.file_url}-${idx}`}
                                onPress={() =>
                                  handleOpenAttachment(att.file_url)
                                }
                                style={styles.attachmentLinkChip}
                              >
                                <Paperclip
                                  size={12}
                                  color={colors.primary.DEFAULT}
                                />
                                <Text
                                  style={styles.attachmentLinkText}
                                  numberOfLines={1}
                                >
                                  {att.file_name}
                                </Text>
                                <ExternalLink
                                  size={11}
                                  color={colors.primary.DEFAULT}
                                />
                              </TouchableOpacity>
                            ))}
                          </View>
                        ) : null}
                      </View>
                    ))
                  )}
                </ScrollView>

                {/* Reply Composer */}
                <View style={styles.replyComposer}>
                  {replyAttachments.length > 0 ? (
                    <View style={styles.replyAttachList}>
                      {replyAttachments.map((file, idx) => (
                        <View
                          key={`${file.name}-${idx}`}
                          style={styles.attachedPill}
                        >
                          <Text style={styles.attachedName} numberOfLines={1}>
                            {file.name}
                          </Text>
                          <TouchableOpacity
                            onPress={() =>
                              setReplyAttachments(prev =>
                                prev.filter((_, i) => i !== idx),
                              )
                            }
                            hitSlop={8}
                          >
                            <X size={14} color={colors.status.dangerText} />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  <View style={styles.replyInputRow}>
                    <TouchableOpacity
                      onPress={() => handlePickFile('reply')}
                      style={styles.replyAttachIconBtn}
                      activeOpacity={0.8}
                    >
                      <Paperclip size={18} color={colors.primary.DEFAULT} />
                    </TouchableOpacity>

                    <TextInput
                      value={replyText}
                      onChangeText={setReplyText}
                      placeholder={t('help:tickets.replyPh')}
                      placeholderTextColor={colors.text.muted}
                      multiline
                      style={styles.replyInput}
                    />

                    <TouchableOpacity
                      onPress={handleSendReply}
                      disabled={sendingReply}
                      activeOpacity={0.85}
                      style={[
                        styles.replySendBtn,
                        sendingReply && styles.sendBtnDisabled,
                      ]}
                    >
                      {sendingReply ? (
                        <ActivityIndicator
                          size="small"
                          color={colors.text.inverse}
                        />
                      ) : (
                        <Send size={16} color={colors.text.inverse} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            ) : null}
            {activeTab === 'faqs' ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.sectionTitle}>{t('help:faqs.title')}</Text>

            {[
              {
                id: 'q1',
                category: t('help:faqs.categoryPlatform'),
                q: t('help:faqs.q1'),
                a: t('help:faqs.a1'),
              },
              {
                id: 'q2',
                category: t('help:faqs.categoryPlatform'),
                q: t('help:faqs.q2'),
                a: t('help:faqs.a2'),
              },
              {
                id: 'q3',
                category: t('help:faqs.categoryPlatform'),
                q: t('help:faqs.q3'),
                a: t('help:faqs.a3'),
              },
              {
                id: 'acc-del',
                category: t('help:faqs.categorySecurity'),
                q: t('help:faqs.qAccountDelete'),
                a: t('help:faqs.aAccountDelete'),
                isAccountDelete: true,
              },
            ].map(item => (
              <View key={item.id} style={styles.faqCard}>
                <View style={styles.faqHeaderRow}>
                  <View
                    style={[
                      styles.faqCategoryPill,
                      item.isAccountDelete && styles.faqCategoryPillDanger,
                    ]}
                  >
                    <Text
                      style={[
                        styles.faqCategoryText,
                        item.isAccountDelete && styles.faqCategoryTextDanger,
                      ]}
                    >
                      {item.category}
                    </Text>
                  </View>
                  {item.isAccountDelete ? (
                    <ShieldAlert size={16} color="#DC2626" />
                  ) : (
                    <HelpCircle size={16} color={colors.primary.DEFAULT} />
                  )}
                </View>

                <Text style={styles.faqQuestion}>{item.q}</Text>
                <Text style={styles.faqAnswer}>{item.a}</Text>

                {item.isAccountDelete ? (
                  <TouchableOpacity
                    onPress={() => navigation.navigate('DeleteAccount')}
                    activeOpacity={0.85}
                    style={styles.faqActionBtn}
                  >
                    <Text style={styles.faqActionText}>
                      {t('help:faqs.deleteAccountBtn')}
                    </Text>
                    <ChevronRight size={15} color="#DC2626" />
                  </TouchableOpacity>
                ) : null}
              </View>
            ))}
          </ScrollView>
        ) : null}
      </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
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
  tabBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: borderRadius.full,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabPillActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  tabText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  tabTextActive: {
    color: colors.text.inverse,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginBottom: 12,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fieldLabel: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginBottom: 6,
  },
  priorityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  priorityChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  priorityChipActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  priorityChipText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.secondary,
  },
  priorityChipTextActive: {
    color: colors.text.inverse,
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
    marginBottom: 12,
  },
  singleInput: {
    height: 46,
    paddingVertical: 0,
    textAlignVertical: 'center',
  },
  textArea: {
    minHeight: 110,
  },
  attachHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  attachChipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.primary.soft,
  },
  attachChipText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  attachList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  attachedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
    maxWidth: '100%',
  },
  attachedName: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
    maxWidth: 200,
  },
  sendBtn: {
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  sendBtnDisabled: {
    opacity: 0.65,
  },
  sendBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  centerCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  emptySub: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 20,
  },
  emptyActionBtn: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  emptyActionText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },
  errorText: {
    color: colors.status.dangerText,
    fontSize: typography.fontSize.sm,
    textAlign: 'center',
    marginBottom: 12,
  },
  retryBtn: {
    backgroundColor: colors.primary.light,
    borderRadius: borderRadius.lg,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  retryText: {
    color: colors.primary.DEFAULT,
    fontWeight: typography.fontWeight.bold,
    fontSize: typography.fontSize.sm,
  },
  ticketCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: 10,
  },
  ticketTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ticketIdText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.muted,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
  },
  ticketSubject: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginTop: 8,
    marginBottom: 10,
  },
  ticketBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.md,
  },
  priorityBadgeText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
  },
  ticketDate: {
    flex: 1,
    fontSize: typography.fontSize.xs,
    color: colors.text.muted,
    textAlign: 'right',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalHeaderTitleWrap: {
    flex: 1,
    paddingRight: 10,
  },
  modalTitle: {
    fontSize: typography.fontSize.base + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailLoadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  detailScrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  detailSummaryCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  detailDateText: {
    flex: 1,
    fontSize: typography.fontSize.xs,
    color: colors.text.muted,
    textAlign: 'right',
  },
  detailSubject: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginTop: 10,
  },
  detailDesc: {
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.secondary,
    marginTop: 8,
    lineHeight: 21,
  },
  detailAttachWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  attachmentLinkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.primary.soft,
    borderRadius: borderRadius.lg,
    paddingHorizontal: 10,
    paddingVertical: 6,
    maxWidth: '100%',
  },
  attachmentLinkText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
    maxWidth: 180,
  },
  commentsHeading: {
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginBottom: 10,
  },
  noCommentsCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  noCommentsText: {
    fontSize: typography.fontSize.sm,
    color: colors.text.muted,
    textAlign: 'center',
  },
  commentBubble: {
    borderRadius: borderRadius['2xl'],
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
  },
  commentUser: {
    backgroundColor: colors.primary.light,
    borderColor: colors.primary.soft,
    marginLeft: 24,
  },
  commentSupport: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    marginRight: 24,
  },
  commentMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 8,
  },
  commentAuthor: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  commentTime: {
    fontSize: 11,
    color: colors.text.muted,
  },
  commentMessage: {
    fontSize: typography.fontSize.sm,
    color: colors.text.primary,
    lineHeight: 19,
  },
  replyComposer: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing.sm + 2,
  },
  replyAttachList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  replyInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  replyAttachIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replyInput: {
    flex: 1,
    minHeight: 42,
    maxHeight: 100,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: typography.fontSize.sm,
    color: colors.text.primary,
  },
  replySendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faqCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  faqHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  faqCategoryPill: {
    backgroundColor: colors.primary.light,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  faqCategoryPillDanger: {
    backgroundColor: '#FEF2F2',
  },
  faqCategoryText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  faqCategoryTextDanger: {
    color: '#DC2626',
  },
  faqQuestion: {
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginBottom: 6,
    lineHeight: 20,
  },
  faqAnswer: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    lineHeight: 19,
  },
  faqActionBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: borderRadius.xl,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  faqActionText: {
    flex: 1,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: '#DC2626',
  },
});
