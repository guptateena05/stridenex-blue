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
import {
  CompositeNavigationProp,
  RouteProp,
  useFocusEffect,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  Briefcase,
  Building2,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  IndianRupee,
  MapPin,
  MessageSquare,
  Sparkles,
  X,
} from 'lucide-react-native';
import { MainStackParamList, MainTabParamList } from '@/navigation/types';
import {
  DirectRequestItem,
  DirectRequestStatus,
  MessageReferenceDoctype,
  MyWorkJobOfferItem,
} from '@/types';
import { useApp } from '@/context/AppContext';
import {
  formatLocalizedNumber,
  translateDirectRequestStatus,
  translatePayUnit,
  translateShift,
  translateStatus,
  translateTradeCode,
} from '@/localization';
import { tradeOptionToCategoryId } from '@/utils/tradeCategories';
import { CategoryIcon } from '@/components/CategoryIcon';
import { LanguageToggle } from '@/components/LanguageToggle';
import { RequestMessagesModal } from '@/components/RequestMessagesModal';
import {
  EmptyStateArtwork,
  GradientSurface,
  InteractiveScaleCard,
  SpotlightVectorArtwork,
} from '@/components/VisualKit';
import { AppAlert } from '@/utils/appAlert';
import { borderRadius, colors, spacing, typography } from '@/theme';

type WorkMainTab = 'offers' | 'active';
type OffersSubTab = 'requests' | 'jobOffers';

type WorkNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'WorkTab'>,
  NativeStackNavigationProp<MainStackParamList>
>;

interface ChatTargetState {
  referenceDoctype: MessageReferenceDoctype;
  referenceName: string;
  title: string;
  subtitle?: string;
}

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
    case 'Hired':
      return {
        bg: colors.status.successBg,
        text: colors.status.successText,
        border: colors.status.successBorder,
      };
    case 'Offer':
      return {
        bg: colors.primary.light,
        text: colors.primary.DEFAULT,
        border: colors.primary.soft,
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

const formatSalaryRange = (
  salaryFrom?: number | null,
  salaryTo?: number | null,
  payUnit?: string | null,
): string | null => {
  const fromVal = Number(salaryFrom ?? 0);
  const toVal = Number(salaryTo ?? 0);
  if (fromVal <= 0 && toVal <= 0) return null;
  const unitLabel = payUnit ? translatePayUnit(payUnit) : '';
  if (fromVal > 0 && toVal > 0 && fromVal !== toVal) {
    return `₹${formatLocalizedNumber(Math.round(fromVal))} - ₹${formatLocalizedNumber(Math.round(toVal))} ${unitLabel}`.trim();
  }
  const single = Math.round(toVal || fromVal);
  return `₹${formatLocalizedNumber(single)} ${unitLabel}`.trim();
};

export const MyWorkScreen: React.FC = () => {
  const navigation = useNavigation<WorkNavProp>();
  const route = useRoute<RouteProp<MainTabParamList, 'WorkTab'>>();
  const { t } = useTranslation(['work', 'applications', 'jobs', 'common']);
  const {
    directRequests,
    directRequestsLoading,
    myWorkOffers,
    activeWorkItems,
    myWorkLoading,
    refreshDirectRequests,
    respondToDirectRequest,
    refreshMyWork,
    respondToJobOffer,
  } = useApp();

  const resolveInitialMainTab = (
    initialStage?: 'offers' | 'active' | 'current' | 'upcoming' | 'completed',
  ): WorkMainTab => {
    if (
      initialStage === 'active' ||
      initialStage === 'current' ||
      initialStage === 'upcoming' ||
      initialStage === 'completed'
    ) {
      return 'active';
    }
    return 'offers';
  };

  const [mainTab, setMainTab] = useState<WorkMainTab>(() =>
    resolveInitialMainTab(route.params?.initialStage),
  );
  const [offerSubTab, setOfferSubTab] = useState<OffersSubTab>(
    route.params?.initialOfferSubTab || 'requests',
  );
  const [reqFilter, setReqFilter] = useState<'All' | DirectRequestStatus>(
    'All',
  );
  const [filteredRequests, setFilteredRequests] =
    useState<DirectRequestItem[]>(directRequests);
  const [reqHasMore, setReqHasMore] = useState(false);
  const [loadingMoreReqs, setLoadingMoreReqs] = useState(false);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [respondingOfferId, setRespondingOfferId] = useState<string | null>(
    null,
  );
  const [chatTarget, setChatTarget] = useState<ChatTargetState | null>(null);

  useEffect(() => {
    if (route.params?.initialStage) {
      setMainTab(resolveInitialMainTab(route.params.initialStage));
    }
    if (route.params?.initialOfferSubTab) {
      setOfferSubTab(route.params.initialOfferSubTab);
    }
  }, [route.params?.initialStage, route.params?.initialOfferSubTab]);

  const PAGE_SIZE = 50;

  const loadRequests = useCallback(
    async (
      statusFilter: 'All' | DirectRequestStatus,
      offset = 0,
      append = false,
    ) => {
      if (append) setLoadingMoreReqs(true);
      try {
        const list = await refreshDirectRequests(
          statusFilter === 'All' ? undefined : statusFilter,
          { limit: PAGE_SIZE, offset, append },
        );
        setReqHasMore(list.length >= PAGE_SIZE);
        setFilteredRequests(prev => {
          if (!append) return list;
          const seen = new Set(prev.map(r => r.name));
          const additions = list.filter(r => !seen.has(r.name));
          return [...prev, ...additions];
        });
      } finally {
        if (append) setLoadingMoreReqs(false);
      }
    },
    [refreshDirectRequests],
  );

  useFocusEffect(
    useCallback(() => {
      refreshMyWork().catch(() => {});
      if (mainTab === 'offers' && offerSubTab === 'requests') {
        loadRequests(reqFilter, 0, false).catch(() => {});
      }
    }, [loadRequests, mainTab, offerSubTab, refreshMyWork, reqFilter]),
  );

  useEffect(() => {
    if (reqFilter === 'All') {
      setFilteredRequests(directRequests);
    }
  }, [directRequests, reqFilter]);

  const pendingDirectCount = useMemo(
    () => directRequests.filter(r => r.status === 'Pending').length,
    [directRequests],
  );

  const totalOffersCount = pendingDirectCount + myWorkOffers.length;

  const handleRespondDirectRequest = (
    req: DirectRequestItem,
    action: 'Accepted' | 'Declined',
  ) => {
    const label =
      action === 'Accepted'
        ? t('work:offers.acceptBtn')
        : t('work:offers.declineBtn');
    AppAlert.alert(label, `${req.role_title} — ${req.company_name || ''}`, [
      { text: t('common:actions.cancel'), style: 'cancel' },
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
              t('work:tabs.offers'),
              err instanceof Error
                ? err.message
                : t('work:offers.actionFailed'),
            );
          } finally {
            setRespondingId(null);
          }
        },
      },
    ]);
  };

  const handleRespondJobOffer = (
    offer: MyWorkJobOfferItem,
    action: 'Accept' | 'Decline',
  ) => {
    const title =
      action === 'Accept'
        ? t('work:offers.acceptConfirmTitle')
        : t('work:offers.declineConfirmTitle');
    const msg =
      action === 'Accept'
        ? t('work:offers.acceptConfirmMsg', {
            title: offer.job_title,
            company: offer.company_name || offer.industry || '',
          })
        : t('work:offers.declineConfirmMsg', {
            company: offer.company_name || offer.industry || '',
          });
    const btnText =
      action === 'Accept'
        ? t('work:offers.acceptBtn')
        : t('work:offers.declineBtn');

    AppAlert.alert(title, msg, [
      { text: t('common:actions.cancel'), style: 'cancel' },
      {
        text: btnText,
        style: action === 'Decline' ? 'destructive' : 'default',
        onPress: async () => {
          setRespondingOfferId(offer.reference_name);
          try {
            await respondToJobOffer(offer.reference_name, action);
            AppAlert.alert(
              t('work:tabs.jobOffers'),
              action === 'Accept'
                ? t('work:offers.acceptedMsg')
                : t('work:offers.declinedMsg'),
            );
          } catch (err) {
            AppAlert.alert(
              t('work:tabs.jobOffers'),
              err instanceof Error
                ? err.message
                : t('work:offers.actionFailed'),
            );
          } finally {
            setRespondingOfferId(null);
          }
        },
      },
    ]);
  };

  const handlePullRefresh = useCallback(() => {
    refreshMyWork().catch(() => {});
    if (mainTab === 'offers' && offerSubTab === 'requests') {
      loadRequests(reqFilter, 0, false).catch(() => {});
    }
  }, [loadRequests, mainTab, offerSubTab, refreshMyWork, reqFilter]);

  const isRefreshing =
    mainTab === 'offers' && offerSubTab === 'requests'
      ? directRequestsLoading || myWorkLoading
      : myWorkLoading;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Clean White Header */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.headerTitleCol}>
            <Text style={styles.headerTitle}>{t('work:title')}</Text>
            <Text style={styles.headerSub}>{t('work:subtitle')}</Text>
          </View>
          <LanguageToggle compactPill />
        </View>

        {/* 2 Main Tabs: Offers & Invites | Selected / Active Work */}
        <View style={styles.tabsBg}>
          <View style={styles.tabsWrap}>
            {(
              [
                {
                  id: 'offers' as const,
                  label: `${t('work:tabs.offersAndInvites')} (${totalOffersCount})`,
                },
                {
                  id: 'active' as const,
                  label: `${t('work:tabs.activeWork')} (${activeWorkItems.length})`,
                },
              ] as const
            ).map(item => {
              const active = mainTab === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => setMainTab(item.id)}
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
          </View>
        </View>

        {/* Sub-tabs inside Offers & Invites: Direct Requests | Job Offers */}
        {mainTab === 'offers' ? (
          <>
            <View style={styles.subTabsRow}>
              <TouchableOpacity
                onPress={() => setOfferSubTab('requests')}
                activeOpacity={0.85}
                style={[
                  styles.subTabBtn,
                  offerSubTab === 'requests' && styles.subTabBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.subTabText,
                    offerSubTab === 'requests' && styles.subTabTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {t('work:tabs.directRequests')} ({pendingDirectCount})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setOfferSubTab('jobOffers')}
                activeOpacity={0.85}
                style={[
                  styles.subTabBtn,
                  offerSubTab === 'jobOffers' && styles.subTabBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.subTabText,
                    offerSubTab === 'jobOffers' && styles.subTabTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {t('work:tabs.jobOffers')} ({myWorkOffers.length})
                </Text>
              </TouchableOpacity>
            </View>

            {/* Request Status Sub-Filters when Direct Requests sub-tab is active */}
            {offerSubTab === 'requests' ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.reqFilterRow}
              >
                {REQUEST_STATUS_FILTERS.map(f => {
                  const active = reqFilter === f;
                  const label =
                    f === 'All'
                      ? t('common:labels.all')
                      : translateDirectRequestStatus(f);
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
          </>
        ) : null}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handlePullRefresh}
            colors={[colors.primary.DEFAULT]}
          />
        }
      >
        <GradientSurface variant="indigo" style={styles.workHeroBanner}>
          <View style={styles.workHeroTextCol}>
            <Text style={styles.workHeroTitle}>{t('work:title')}</Text>
            <Text style={styles.workHeroSub} numberOfLines={2}>
              {t('work:subtitle')}
            </Text>
            <View style={styles.workHeroStatsRow}>
              <View style={styles.workHeroStatPill}>
                <Sparkles size={12} color="#FDE68A" />
                <Text style={styles.workHeroStatText}>
                  {t('work:tabs.offersAndInvites')}: {totalOffersCount}
                </Text>
              </View>
              <View style={styles.workHeroStatPill}>
                <Briefcase size={12} color="#A7F3D0" />
                <Text style={styles.workHeroStatText}>
                  {t('work:tabs.activeWork')}: {activeWorkItems.length}
                </Text>
              </View>
            </View>
          </View>
          <SpotlightVectorArtwork kind="verified" size={56} />
        </GradientSurface>

        {mainTab === 'offers' && offerSubTab === 'requests' ? (
          <>
            {directRequestsLoading && filteredRequests.length === 0 ? (
              <View style={styles.emptyBox}>
                <ActivityIndicator
                  size="large"
                  color={colors.primary.DEFAULT}
                />
              </View>
            ) : filteredRequests.length > 0 ? (
              filteredRequests.map(req => {
                const badge = getRequestBadgeStyle(req.status);
                const statusLabel = translateDirectRequestStatus(req.status);
                const isPending = req.status === 'Pending';
                const busy = respondingId === req.name;

                return (
                  <View
                    key={req.name}
                    style={[styles.card, { borderLeftColor: badge.text }]}
                  >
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
                        {req.company_name ||
                          req.industry ||
                          t('jobs:success.companyFallback')}
                        {req.industry_city ? ` • ${req.industry_city}` : ''}
                      </Text>
                    </View>

                    {req.offered_pay_display || req.offered_pay_amount ? (
                      <View style={styles.payHighlightBox}>
                        <View style={styles.payHalo}>
                          <IndianRupee
                            size={14}
                            color={colors.status.successText}
                          />
                        </View>
                        <Text style={styles.payHighlightText}>
                          {req.offered_pay_display ||
                            `₹${formatLocalizedNumber(
                              Math.round(Number(req.offered_pay_amount)),
                            )} ${req.pay_unit ? translatePayUnit(req.pay_unit) : ''}`}
                        </Text>
                      </View>
                    ) : null}

                    <View style={styles.metaPillsWrap}>
                      {req.work_site ? (
                        <View style={styles.metaPillChip}>
                          <MapPin size={13} color={colors.primary.DEFAULT} />
                          <Text style={styles.metaPillText}>
                            {t('work:offers.workSite')}: {req.work_site}
                          </Text>
                        </View>
                      ) : null}

                      {req.start_date ? (
                        <View style={styles.metaPillChip}>
                          <Calendar size={13} color={colors.text.secondary} />
                          <Text style={styles.metaPillText}>
                            {t('work:offers.startDate')}: {req.start_date}
                            {req.duration_text ? ` (${req.duration_text})` : ''}
                          </Text>
                        </View>
                      ) : null}

                      {req.expires_on ? (
                        <View style={styles.metaPillChip}>
                          <Clock size={13} color={colors.text.muted} />
                          <Text style={styles.metaPillText}>
                            {t('work:offers.expiresOn', {
                              date: req.expires_on,
                            })}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    {req.supervisor_note ? (
                      <View style={styles.noteBox}>
                        <Text style={styles.noteTitle}>
                          {t('work:offers.supervisorNote')}
                        </Text>
                        <Text style={styles.noteBody}>
                          {req.supervisor_note}
                        </Text>
                      </View>
                    ) : null}

                    {req.reporting_instructions ? (
                      <View style={styles.noteBox}>
                        <Text style={styles.noteTitle}>
                          {t('work:offers.reportingInfo')}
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
                            onPress={() =>
                              handleRespondDirectRequest(req, 'Accepted')
                            }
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
                              {t('work:offers.acceptBtn')}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() =>
                              handleRespondDirectRequest(req, 'Declined')
                            }
                            disabled={busy}
                            style={styles.declineBtn}
                            activeOpacity={0.85}
                          >
                            <X size={16} color="#DC2626" />
                            <Text style={styles.declineBtnText}>
                              {t('work:offers.declineBtn')}
                            </Text>
                          </TouchableOpacity>
                        </>
                      ) : null}

                      <TouchableOpacity
                        onPress={() =>
                          setChatTarget({
                            referenceDoctype: 'Industry Direct Request',
                            referenceName: req.name,
                            title:
                              req.role_title || t('applications:chat.title'),
                            subtitle:
                              req.company_name || req.industry || undefined,
                          })
                        }
                        style={styles.chatBtn}
                        activeOpacity={0.85}
                      >
                        <MessageSquare
                          size={16}
                          color={colors.primary.DEFAULT}
                        />
                        <Text style={styles.chatBtnText}>
                          {t('work:offers.messagesBtn')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            ) : (
              <View style={styles.emptyBox}>
                <EmptyStateArtwork kind="offers" size={86} />
                <Text style={styles.emptyTitle}>
                  {t('work:offers.emptyTitle')}
                </Text>
                <Text style={styles.emptyText}>
                  {t('work:offers.emptySubtitle')}
                </Text>
                <InteractiveScaleCard
                  onPress={() => navigation.navigate('FindJobsTab')}
                  style={styles.emptyCtaBtn}
                >
                  <Text style={styles.emptyCtaText}>
                    {t('jobs:savedJobs.browseBtn')}
                  </Text>
                </InteractiveScaleCard>
              </View>
            )}
            {reqHasMore ? (
              <TouchableOpacity
                onPress={() =>
                  loadRequests(reqFilter, filteredRequests.length, true)
                }
                disabled={loadingMoreReqs || directRequestsLoading}
                style={styles.loadMoreBtn}
                activeOpacity={0.85}
              >
                {loadingMoreReqs ? (
                  <ActivityIndicator
                    size="small"
                    color={colors.primary.DEFAULT}
                  />
                ) : (
                  <Text style={styles.loadMoreBtnText}>
                    {t('work:offers.loadMoreBtn')}
                  </Text>
                )}
              </TouchableOpacity>
            ) : null}
          </>
        ) : null}

        {mainTab === 'offers' && offerSubTab === 'jobOffers' ? (
          myWorkLoading && myWorkOffers.length === 0 ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
            </View>
          ) : myWorkOffers.length > 0 ? (
            myWorkOffers.map(offer => {
              const badge = getRequestBadgeStyle(offer.status);
              const payDisplay = formatSalaryRange(
                offer.salary_from,
                offer.salary_to,
                offer.pay_unit,
              );
              const locationDisplay = [offer.location, offer.site_city]
                .filter(Boolean)
                .join(', ');
              const busy = respondingOfferId === offer.reference_name;

              return (
                <View key={offer.reference_name} style={styles.card}>
                  <View style={styles.reqTopRow}>
                    <View style={styles.reqKindBadge}>
                      <Briefcase size={12} color={colors.primary.DEFAULT} />
                      <Text style={styles.reqKindText}>
                        {t('work:tabs.jobOffers')}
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
                        {translateStatus(offer.status)}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.title}>{offer.job_title}</Text>
                  <View style={styles.companyRow}>
                    <Building2 size={14} color={colors.text.secondary} />
                    <Text style={styles.companyInline}>
                      {offer.company_name ||
                        offer.industry ||
                        t('jobs:success.companyFallback')}
                      {offer.trade_category
                        ? ` • ${translateTradeCode(offer.trade_category, offer.trade_category)}`
                        : ''}
                    </Text>
                  </View>

                  <View style={styles.infoGrid}>
                    {payDisplay ? (
                      <View style={styles.infoRow}>
                        <IndianRupee
                          size={15}
                          color={colors.status.successText}
                        />
                        <Text style={styles.payText}>{payDisplay}</Text>
                      </View>
                    ) : null}

                    {locationDisplay ? (
                      <View style={styles.infoRow}>
                        <MapPin size={15} color={colors.primary.DEFAULT} />
                        <Text style={styles.infoText}>{locationDisplay}</Text>
                      </View>
                    ) : null}

                    {offer.shift_timing || offer.shift_type || offer.work_type ? (
                      <View style={styles.infoRow}>
                        <Clock size={15} color={colors.text.secondary} />
                        <Text style={styles.infoText}>
                          {[
                            offer.work_type,
                            offer.shift_type
                              ? translateShift(offer.shift_type)
                              : null,
                            offer.shift_timing,
                          ]
                            .filter(Boolean)
                            .join(' • ')}
                        </Text>
                      </View>
                    ) : null}

                    {offer.start_date ? (
                      <View style={styles.infoRow}>
                        <Calendar size={15} color={colors.text.secondary} />
                        <Text style={styles.infoText}>
                          {t('work:offers.startDate')}: {offer.start_date}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.reqActions}>
                    <TouchableOpacity
                      onPress={() => handleRespondJobOffer(offer, 'Accept')}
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
                        {t('work:offers.acceptBtn')}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleRespondJobOffer(offer, 'Decline')}
                      disabled={busy}
                      style={styles.declineBtn}
                      activeOpacity={0.85}
                    >
                      <X size={16} color="#DC2626" />
                      <Text style={styles.declineBtnText}>
                        {t('work:offers.declineBtn')}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        setChatTarget({
                          referenceDoctype: 'Worker Job Application',
                          referenceName: offer.reference_name,
                          title: offer.job_title,
                          subtitle:
                            offer.company_name || offer.industry || undefined,
                        })
                      }
                      style={styles.chatBtn}
                      activeOpacity={0.85}
                    >
                      <MessageSquare
                        size={16}
                        color={colors.primary.DEFAULT}
                      />
                      <Text style={styles.chatBtnText}>
                        {t('work:current.messagesBtn')}
                      </Text>
                    </TouchableOpacity>
                    {offer.job_profile ? (
                      <TouchableOpacity
                        onPress={() =>
                          navigation.navigate('JobDetails', {
                            jobId: offer.job_profile,
                          })
                        }
                        style={styles.chatBtn}
                        activeOpacity={0.85}
                      >
                        <ExternalLink
                          size={15}
                          color={colors.primary.DEFAULT}
                        />
                        <Text style={styles.chatBtnText}>
                          {t('work:current.viewDetails')}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyBox}>
              <EmptyStateArtwork kind="offers" size={86} />
              <Text style={styles.emptyTitle}>
                {t('work:jobOffers.emptyTitle')}
              </Text>
              <Text style={styles.emptyText}>
                {t('work:jobOffers.emptySubtitle')}
              </Text>
              <InteractiveScaleCard
                onPress={() => navigation.navigate('FindJobsTab')}
                style={styles.emptyCtaBtn}
              >
                <Text style={styles.emptyCtaText}>
                  {t('jobs:savedJobs.browseBtn')}
                </Text>
              </InteractiveScaleCard>
            </View>
          )
        ) : null}

        {mainTab === 'active' ? (
          myWorkLoading && activeWorkItems.length === 0 ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
            </View>
          ) : activeWorkItems.length > 0 ? (
            activeWorkItems.map(item => {
              const badge = getRequestBadgeStyle(item.status);
              const payDisplay =
                item.offered_pay_display ||
                formatSalaryRange(
                  item.salary_from,
                  item.salary_to,
                  item.pay_unit,
                );
              const locationDisplay = [item.location, item.site_city]
                .filter(Boolean)
                .join(', ');
              const category = tradeOptionToCategoryId(item.trade_category);
              const referenceDoctype: MessageReferenceDoctype =
                item.source_type === 'Job Application'
                  ? 'Worker Job Application'
                  : 'Industry Direct Request';

              return (
                <View
                  key={`${item.source_type}-${item.reference_name}`}
                  style={[styles.card, { borderLeftColor: badge.text }]}
                >
                  <View style={styles.cardTop}>
                    <CategoryIcon category={category} size={22} boxSize={46} />
                    <View style={styles.cardTopBody}>
                      <View style={styles.reqTopRowCompact}>
                        <View style={styles.datePill}>
                          <Text style={styles.datePillText}>
                            {item.source_type}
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
                          <Text
                            style={[styles.statusText, { color: badge.text }]}
                          >
                            {item.status === 'Hired'
                              ? translateStatus('Hired')
                              : translateDirectRequestStatus(item.status)}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.title}>{item.job_title}</Text>
                      <Text style={styles.company}>
                        {item.company_name ||
                          item.industry ||
                          t('jobs:success.companyFallback')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.infoGrid}>
                    {locationDisplay ? (
                      <View style={styles.infoRow}>
                        <MapPin size={15} color={colors.primary.DEFAULT} />
                        <Text style={styles.infoText}>{locationDisplay}</Text>
                      </View>
                    ) : null}

                    {item.shift_timing || item.shift_type || item.work_type ? (
                      <View style={styles.infoRow}>
                        <Clock size={15} color={colors.text.secondary} />
                        <Text style={styles.infoText}>
                          {[
                            item.work_type,
                            item.shift_type
                              ? translateShift(item.shift_type)
                              : null,
                            item.shift_timing,
                          ]
                            .filter(Boolean)
                            .join(' • ')}
                        </Text>
                      </View>
                    ) : null}

                    {payDisplay ? (
                      <View style={styles.infoRow}>
                        <IndianRupee
                          size={15}
                          color={colors.status.successText}
                        />
                        <Text style={styles.payText}>
                          {t('work:current.payRate')}: {payDisplay}
                        </Text>
                      </View>
                    ) : null}

                    {item.start_date ? (
                      <View style={styles.infoRow}>
                        <Calendar size={15} color={colors.text.secondary} />
                        <Text style={styles.infoText}>
                          {t('work:offers.startDate')}: {item.start_date}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.reqActions}>
                    <TouchableOpacity
                      onPress={() =>
                        setChatTarget({
                          referenceDoctype,
                          referenceName: item.reference_name,
                          title: item.job_title,
                          subtitle:
                            item.company_name || item.industry || undefined,
                        })
                      }
                      style={styles.chatBtn}
                      activeOpacity={0.85}
                    >
                      <MessageSquare
                        size={16}
                        color={colors.primary.DEFAULT}
                      />
                      <Text style={styles.chatBtnText}>
                        {t('work:current.messagesBtn')}
                      </Text>
                    </TouchableOpacity>

                    {item.job_profile ? (
                      <TouchableOpacity
                        onPress={() =>
                          navigation.navigate('JobDetails', {
                            jobId: item.job_profile!,
                          })
                        }
                        style={styles.chatBtn}
                        activeOpacity={0.85}
                      >
                        <ExternalLink
                          size={15}
                          color={colors.primary.DEFAULT}
                        />
                        <Text style={styles.chatBtnText}>
                          {t('work:current.viewDetails')}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyBox}>
              <EmptyStateArtwork kind="apps" size={86} />
              <Text style={styles.emptyTitle}>
                {t('work:current.emptyTitle')}
              </Text>
              <Text style={styles.emptyText}>
                {t('work:current.emptySubtitle')}
              </Text>
              <InteractiveScaleCard
                onPress={() => navigation.navigate('FindJobsTab')}
                style={styles.emptyCtaBtn}
              >
                <Text style={styles.emptyCtaText}>
                  {t('jobs:savedJobs.browseBtn')}
                </Text>
              </InteractiveScaleCard>
            </View>
          )
        ) : null}
      </ScrollView>

      {/* 2-Way Messages Modal */}
      <RequestMessagesModal
        visible={Boolean(chatTarget)}
        onClose={() => setChatTarget(null)}
        referenceDoctype={
          chatTarget?.referenceDoctype || 'Industry Direct Request'
        }
        referenceName={chatTarget?.referenceName || ''}
        title={chatTarget?.title || t('applications:chat.title')}
        subtitle={chatTarget?.subtitle}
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
  subTabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  subTabBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: borderRadius.lg,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  subTabBtnActive: {
    backgroundColor: colors.primary.light,
    borderColor: colors.primary.DEFAULT,
  },
  subTabText: {
    fontSize: 12,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
  },
  subTabTextActive: {
    color: colors.primary.DEFAULT,
  },
  reqTopRowCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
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
  workHeroBanner: {
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 4,
  },
  workHeroTextCol: {
    flex: 1,
  },
  workHeroTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
  },
  workHeroSub: {
    fontSize: typography.fontSize.xs + 1,
    color: 'rgba(255,255,255,0.88)',
    marginTop: 2,
    lineHeight: 17,
  },
  workHeroStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  workHeroStatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    borderRadius: borderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  workHeroStatText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
  },
  payHighlightBox: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: borderRadius.xl,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  payHalo: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payHighlightText: {
    flex: 1,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.status.successText,
  },
  metaPillsWrap: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaPillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#EEF2F6',
    borderRadius: borderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: '100%',
  },
  metaPillText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.secondary,
    flexShrink: 1,
  },
  emptyCtaBtn: {
    marginTop: 14,
    backgroundColor: colors.primary.DEFAULT,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: borderRadius.xl,
    shadowColor: colors.primary.DEFAULT,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 2,
  },
  emptyCtaText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 3.5,
    borderLeftColor: colors.primary.DEFAULT,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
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
  loadMoreBtn: {
    marginTop: spacing.md,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.surface,
  },
  loadMoreBtnText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
});
