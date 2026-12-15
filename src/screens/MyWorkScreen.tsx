import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useRoute } from '@react-navigation/native';
import {
  Briefcase,
  Building2,
  Calendar,
  Check,
  CircleCheck,
  Clock,
  IndianRupee,
  MapPin,
  MessageSquare,
  Phone,
  Sparkles,
  X,
} from 'lucide-react-native';
import { MainTabParamList } from '@/navigation/types';
import {
  CityName,
  DirectRequestItem,
  DirectRequestStatus,
  WorkStage,
} from '@/types';
import { useApp } from '@/context/AppContext';
import {
  CITY_LABELS,
  DIRECT_REQUEST_STATUS_LABELS,
  WORK_STAGE_LABELS,
} from '@/i18n/translations';
import { CategoryIcon } from '@/components/CategoryIcon';
import { LanguageToggle } from '@/components/LanguageToggle';
import { RequestMessagesModal } from '@/components/RequestMessagesModal';
import { AppAlert } from '@/utils/appAlert';
import { borderRadius, colors, spacing, typography } from '@/theme';

type StageOrOffers = 'offers' | WorkStage;

const REQUEST_STATUS_FILTERS: ReadonlyArray<'All' | DirectRequestStatus> = [
  'All',
  'Pending',
  'Accepted',
  'Declined',
  'Expired',
];

const getRequestBadgeStyle = (status: string) => {
  switch (status) {
    case 'Accepted':
      return {
        bg: colors.status.successBg,
        text: colors.status.successText,
        border: colors.status.successBorder,
      };
    case 'Declined':
    case 'Expired':
      return {
        bg: '#FEF2F2',
        text: '#DC2626',
        border: '#FECACA',
      };
    default:
      return {
        bg: colors.status.warningBg,
        text: colors.status.warningText,
        border: colors.status.warningBorder,
      };
  }
};

export const MyWorkScreen: React.FC = () => {
  const route = useRoute<RouteProp<MainTabParamList, 'WorkTab'>>();
  const {
    language,
    t,
    workItems,
    directRequests,
    directRequestsLoading,
    refreshDirectRequests,
    respondToDirectRequest,
    toggleWorkCheckIn,
    completeWorkItem,
  } = useApp();

  const [stage, setStage] = useState<StageOrOffers>(
    route.params?.initialStage || 'offers',
  );
  const [reqFilter, setReqFilter] = useState<'All' | DirectRequestStatus>(
    'All',
  );
  const [filteredRequests, setFilteredRequests] =
    useState<DirectRequestItem[]>(directRequests);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [chatTarget, setChatTarget] = useState<DirectRequestItem | null>(null);

  useEffect(() => {
    if (route.params?.initialStage) {
      setStage(route.params.initialStage);
    }
  }, [route.params?.initialStage]);

  const loadRequests = useCallback(
    async (statusFilter: 'All' | DirectRequestStatus) => {
      const list = await refreshDirectRequests(
        statusFilter === 'All' ? undefined : statusFilter,
      );
      setFilteredRequests(list);
    },
    [refreshDirectRequests],
  );

  useEffect(() => {
    if (stage === 'offers') {
      loadRequests(reqFilter).catch(() => {});
    }
  }, [stage, reqFilter, loadRequests]);

  useEffect(() => {
    if (reqFilter === 'All') {
      setFilteredRequests(directRequests);
    }
  }, [directRequests, reqFilter]);

  const filteredItems = useMemo(
    () =>
      stage === 'offers'
        ? []
        : workItems.filter(w => w.stage === (stage as WorkStage)),
    [workItems, stage],
  );

  const stageCounts = useMemo(
    () => ({
      offers: directRequests.filter(r => r.status === 'Pending').length,
      current: workItems.filter(w => w.stage === 'current').length,
      upcoming: workItems.filter(w => w.stage === 'upcoming').length,
      completed: workItems.filter(w => w.stage === 'completed').length,
    }),
    [directRequests, workItems],
  );

  const handleRespond = (
    req: DirectRequestItem,
    action: 'Accepted' | 'Declined',
  ) => {
    const label =
      action === 'Accepted'
        ? t.directRequests.acceptBtn
        : t.directRequests.declineBtn;
    AppAlert.alert(label, `${req.role_title} — ${req.company_name || ''}`, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: label,
        style: action === 'Declined' ? 'destructive' : 'default',
        onPress: async () => {
          setRespondingId(req.name);
          try {
            await respondToDirectRequest(req.name, action);
            setFilteredRequests(prev =>
              reqFilter === 'All'
                ? prev.map(item =>
                    item.name === req.name ? { ...item, status: action } : item,
                  )
                : prev.filter(item => item.name !== req.name),
            );
          } catch (err) {
            AppAlert.alert(
              t.directRequests.title,
              err instanceof Error
                ? err.message
                : 'Could not update request status',
            );
          } finally {
            setRespondingId(null);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Clean White Header matching status bar */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.headerTitleCol}>
            <Text style={styles.headerTitle}>{t.myWork.title}</Text>
            <Text style={styles.headerSub}>{t.myWork.subtitle}</Text>
          </View>
          <LanguageToggle compactPill />
        </View>

        {/* Stage + Offers Tabs */}
        <View style={styles.tabsBg}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsWrap}
          >
            {(
              [
                {
                  id: 'offers' as const,
                  label: `${t.directRequests.pendingTab} (${stageCounts.offers})`,
                },
                {
                  id: 'current' as const,
                  label: `${WORK_STAGE_LABELS[language].current} (${stageCounts.current})`,
                },
                {
                  id: 'upcoming' as const,
                  label: `${WORK_STAGE_LABELS[language].upcoming} (${stageCounts.upcoming})`,
                },
                {
                  id: 'completed' as const,
                  label: `${WORK_STAGE_LABELS[language].completed} (${stageCounts.completed})`,
                },
              ] as const
            ).map(item => {
              const active = stage === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => setStage(item.id)}
                  activeOpacity={0.85}
                  style={[styles.tabBtn, active && styles.tabBtnActive]}
                >
                  <Text
                    style={[styles.tabText, active && styles.tabTextActive]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Request Status Sub-Filters when Direct Offers tab is active */}
        {stage === 'offers' ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.reqFilterRow}
          >
            {REQUEST_STATUS_FILTERS.map(f => {
              const active = reqFilter === f;
              const label =
                f === 'All'
                  ? t.common.all
                  : DIRECT_REQUEST_STATUS_LABELS[language][f];
              return (
                <TouchableOpacity
                  key={f}
                  onPress={() => setReqFilter(f)}
                  style={[styles.reqChip, active && styles.reqChipActive]}
                >
                  <Text
                    style={[
                      styles.reqChipText,
                      active && styles.reqChipTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          stage === 'offers' ? (
            <RefreshControl
              refreshing={directRequestsLoading}
              onRefresh={() => loadRequests(reqFilter)}
              colors={[colors.primary.DEFAULT]}
            />
          ) : undefined
        }
      >
        {stage === 'offers' ? (
          directRequestsLoading && filteredRequests.length === 0 ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
            </View>
          ) : filteredRequests.length > 0 ? (
            filteredRequests.map(req => {
              const badge = getRequestBadgeStyle(req.status);
              const statusLabel =
                DIRECT_REQUEST_STATUS_LABELS[language][
                  req.status as DirectRequestStatus
                ] || req.status;
              const isPending = req.status === 'Pending';
              const busy = respondingId === req.name;

              return (
                <View key={req.name} style={styles.card}>
                  <View style={styles.reqTopRow}>
                    <View style={styles.reqKindBadge}>
                      <Sparkles size={12} color={colors.primary.DEFAULT} />
                      <Text style={styles.reqKindText}>
                        {req.request_kind}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: badge.bg,
                          borderColor: badge.border,
                        },
                      ]}
                    >
                      <Text style={[styles.statusText, { color: badge.text }]}>
                        {statusLabel}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.title}>{req.role_title}</Text>
                  <View style={styles.companyRow}>
                    <Building2 size={14} color={colors.text.secondary} />
                    <Text style={styles.companyInline}>
                      {req.company_name || req.industry || 'Verified Employer'}
                      {req.industry_city ? ` • ${req.industry_city}` : ''}
                    </Text>
                  </View>

                  <View style={styles.infoGrid}>
                    {req.offered_pay_display || req.offered_pay_amount ? (
                      <View style={styles.infoRow}>
                        <IndianRupee
                          size={15}
                          color={colors.status.successText}
                        />
                        <Text style={styles.payText}>
                          {req.offered_pay_display ||
                            `₹${Math.round(
                              Number(req.offered_pay_amount),
                            ).toLocaleString('en-IN')} ${req.pay_unit || ''}`}
                        </Text>
                      </View>
                    ) : null}

                    {req.work_site ? (
                      <View style={styles.infoRow}>
                        <MapPin size={15} color={colors.primary.DEFAULT} />
                        <Text style={styles.infoText}>
                          {t.directRequests.workSite}: {req.work_site}
                        </Text>
                      </View>
                    ) : null}

                    {req.start_date ? (
                      <View style={styles.infoRow}>
                        <Calendar size={15} color={colors.text.secondary} />
                        <Text style={styles.infoText}>
                          {t.directRequests.startDate}: {req.start_date}
                          {req.duration_text ? ` (${req.duration_text})` : ''}
                        </Text>
                      </View>
                    ) : null}

                    {req.expires_on ? (
                      <View style={styles.infoRow}>
                        <Clock size={15} color={colors.text.muted} />
                        <Text style={styles.infoText}>
                          {t.directRequests.expiresOn}: {req.expires_on}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {req.supervisor_note ? (
                    <View style={styles.noteBox}>
                      <Text style={styles.noteTitle}>
                        {t.directRequests.supervisorNote}
                      </Text>
                      <Text style={styles.noteBody}>{req.supervisor_note}</Text>
                    </View>
                  ) : null}

                  {req.reporting_instructions ? (
                    <View style={styles.noteBox}>
                      <Text style={styles.noteTitle}>
                        {t.directRequests.reportingInfo}
                      </Text>
                      <Text style={styles.noteBody}>
                        {req.reporting_instructions}
                      </Text>
                    </View>
                  ) : null}

                  <View style={styles.reqActions}>
                    {isPending ? (
                      <>
                        <TouchableOpacity
                          onPress={() => handleRespond(req, 'Accepted')}
                          disabled={busy}
                          style={styles.acceptBtn}
                          activeOpacity={0.85}
                        >
                          {busy ? (
                            <ActivityIndicator
                              size="small"
                              color={colors.text.inverse}
                            />
                          ) : (
                            <Check size={16} color={colors.text.inverse} />
                          )}
                          <Text style={styles.acceptBtnText}>
                            {t.directRequests.acceptBtn}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => handleRespond(req, 'Declined')}
                          disabled={busy}
                          style={styles.declineBtn}
                          activeOpacity={0.85}
                        >
                          <X size={16} color="#DC2626" />
                          <Text style={styles.declineBtnText}>
                            {t.directRequests.declineBtn}
                          </Text>
                        </TouchableOpacity>
                      </>
                    ) : null}

                    <TouchableOpacity
                      onPress={() => setChatTarget(req)}
                      style={styles.chatBtn}
                      activeOpacity={0.85}
                    >
                      <MessageSquare
                        size={16}
                        color={colors.primary.DEFAULT}
                      />
                      <Text style={styles.chatBtnText}>
                        {t.directRequests.chatBtn}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyBox}>
              <Sparkles size={36} color={colors.primary.DEFAULT} />
              <Text style={styles.emptyTitle}>
                {t.directRequests.emptyTitle}
              </Text>
              <Text style={styles.emptyText}>{t.directRequests.emptySub}</Text>
            </View>
          )
        ) : filteredItems.length > 0 ? (
          filteredItems.map(item => {
            const title = language === 'hi' ? item.titleHi : item.titleEn;
            const company = language === 'hi' ? item.companyHi : item.companyEn;
            const area = language === 'hi' ? item.areaHi : item.areaEn;
            const shiftTime =
              language === 'hi' ? item.shiftTimeHi : item.shiftTimeEn;
            const dateLabel =
              language === 'hi' ? item.dateLabelHi : item.dateLabelEn;
            const payLabel = language === 'hi' ? item.payLabelHi : item.payLabelEn;
            const cityLabel =
              (item.city
                ? CITY_LABELS[language][item.city as CityName] || item.city
                : '') || '';
            const locationDisplay = [area, cityLabel].filter(Boolean).join(', ');

            return (
              <View key={item.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <CategoryIcon
                    category={item.category}
                    size={22}
                    boxSize={46}
                  />
                  <View style={styles.cardTopBody}>
                    <View style={styles.datePill}>
                      <Text style={styles.datePillText}>{dateLabel}</Text>
                    </View>
                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.company}>{company}</Text>
                  </View>
                </View>

                <View style={styles.infoGrid}>
                  {locationDisplay ? (
                    <View style={styles.infoRow}>
                      <MapPin size={15} color={colors.primary.DEFAULT} />
                      <Text style={styles.infoText}>{locationDisplay}</Text>
                    </View>
                  ) : null}
                  <View style={styles.infoRow}>
                    <Clock size={15} color={colors.text.secondary} />
                    <Text style={styles.infoText}>
                      {t.myWork.shiftTime}: {shiftTime}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <IndianRupee size={15} color={colors.status.successText} />
                    <Text style={styles.payText}>
                      {t.myWork.payRate}: {payLabel}
                    </Text>
                  </View>
                </View>

                {/* Supervisor Row */}
                <View style={styles.supervisorBar}>
                  <View>
                    <Text style={styles.supLabel}>{t.myWork.supervisor}</Text>
                    <Text style={styles.supName}>{item.supervisorName}</Text>
                  </View>
                  {item.supervisorPhone ? (
                    <TouchableOpacity
                      onPress={() =>
                        AppAlert.alert(
                          t.myWork.callAlertTitle,
                          `${item.supervisorName}\n${item.supervisorPhone}`,
                          [{ text: t.common.ok }],
                          { tone: 'phone' },
                        )
                      }
                      style={styles.callBtn}
                    >
                      <Phone size={15} color={colors.primary.DEFAULT} />
                      <Text style={styles.callBtnText}>{t.common.call}</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                {/* Actions for Current / Completed */}
                {item.stage === 'current' ? (
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      onPress={() => toggleWorkCheckIn(item.id)}
                      activeOpacity={0.85}
                      style={[
                        styles.checkInBtn,
                        item.checkedInToday && styles.checkedInBtn,
                      ]}
                    >
                      <CircleCheck
                        size={18}
                        color={
                          item.checkedInToday
                            ? colors.status.successText
                            : colors.text.inverse
                        }
                      />
                      <Text
                        style={[
                          styles.checkInBtnText,
                          item.checkedInToday && styles.checkedInBtnText,
                        ]}
                      >
                        {item.checkedInToday
                          ? t.myWork.checkedInBadge
                          : t.myWork.checkInBtn}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => completeWorkItem(item.id)}
                      activeOpacity={0.85}
                      style={styles.completeBtn}
                    >
                      <Text style={styles.completeBtnText}>
                        {t.myWork.markCompleteBtn}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                {item.stage === 'completed' ? (
                  <View style={styles.settledBadge}>
                    <CircleCheck size={16} color={colors.status.successText} />
                    <Text style={styles.settledText}>
                      {t.myWork.completedBadge}
                    </Text>
                  </View>
                ) : null}
              </View>
            );
          })
        ) : (
          <View style={styles.emptyBox}>
            <Briefcase size={36} color={colors.text.muted} />
            <Text style={styles.emptyText}>{t.myWork.emptyStage}</Text>
          </View>
        )}
      </ScrollView>

      {/* 2-Way Messages Modal for Industry Direct Request (6.3, 6.4) */}
      <RequestMessagesModal
        visible={Boolean(chatTarget)}
        onClose={() => setChatTarget(null)}
        referenceDoctype="Industry Direct Request"
        referenceName={chatTarget?.name || ''}
        title={chatTarget?.role_title || t.messages.title}
        subtitle={chatTarget?.company_name || chatTarget?.industry || undefined}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTitleCol: {
    flex: 1,
  },
  headerTitle: {
    color: colors.text.primary,
    fontSize: 21,
    fontWeight: typography.fontWeight.bold,
  },
  headerSub: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.xs + 1,
    marginTop: 3,
    marginBottom: 12,
  },
  tabsBg: {
    backgroundColor: '#F1F5F9',
    borderRadius: borderRadius.xl,
    padding: 4,
  },
  tabsWrap: {
    flexDirection: 'row',
    flexGrow: 1,
    gap: 4,
  },
  tabBtn: {
    flexGrow: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: colors.primary.DEFAULT,
  },
  tabText: {
    color: colors.text.secondary,
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
  },
  tabTextActive: {
    color: colors.text.inverse,
  },
  reqFilterRow: {
    paddingTop: 10,
    gap: 8,
  },
  reqChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: '#F1F5F9',
  },
  reqChipActive: {
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.primary.DEFAULT,
  },
  reqChipText: {
    fontSize: 12,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
  },
  reqChipTextActive: {
    color: colors.primary.DEFAULT,
  },
  scrollContent: {
    backgroundColor: colors.background.light,
    padding: spacing.md,
    paddingBottom: spacing.xl,
    minHeight: '100%',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  reqTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  reqKindBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary.light,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  reqKindText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
  },
  companyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  companyInline: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    flex: 1,
  },
  noteBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: borderRadius.lg,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  noteTitle: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
    marginBottom: 3,
  },
  noteBody: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.primary,
    lineHeight: 18,
  },
  reqActions: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  acceptBtn: {
    flex: 1,
    minWidth: 110,
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  acceptBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  declineBtn: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: borderRadius.xl,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  declineBtnText: {
    color: '#DC2626',
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  chatBtn: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.primary.light,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chatBtnText: {
    color: colors.primary.DEFAULT,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  cardTopBody: {
    flex: 1,
  },
  datePill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primary.light,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    marginBottom: 5,
  },
  datePillText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  title: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  company: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    marginTop: 2,
  },
  infoGrid: {
    marginTop: 12,
    gap: 6,
    backgroundColor: '#F8FAFC',
    borderRadius: borderRadius.xl,
    padding: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.primary,
    fontWeight: typography.fontWeight.medium,
    flex: 1,
  },
  payText: {
    fontSize: typography.fontSize.sm,
    color: colors.status.successText,
    fontWeight: typography.fontWeight.bold,
  },
  supervisorBar: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  supLabel: {
    fontSize: 11,
    color: colors.text.muted,
    fontWeight: typography.fontWeight.semibold,
  },
  supName: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary.light,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: borderRadius.xl,
  },
  callBtnText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  actionRow: {
    marginTop: 12,
    gap: 8,
  },
  checkInBtn: {
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  checkedInBtn: {
    backgroundColor: colors.status.successBg,
    borderWidth: 1,
    borderColor: colors.status.successBorder,
  },
  checkInBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
  },
  checkedInBtnText: {
    color: colors.status.successText,
  },
  completeBtn: {
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingVertical: 11,
    alignItems: 'center',
  },
  completeBtnText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
  },
  settledBadge: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.status.successBg,
    borderRadius: borderRadius.xl,
    paddingVertical: 9,
  },
  settledText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.status.successText,
  },
  emptyBox: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  emptyTitle: {
    marginTop: 10,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  emptyText: {
    marginTop: 6,
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.secondary,
    textAlign: 'center',
  },
});
