import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { WebView } from 'react-native-webview';
import {
  Calendar,
  CheckSquare,
  ChevronRight,
  Eye,
  FileText,
  IndianRupee,
  MapPin,
  MessageSquare,
  Paperclip,
  Share2,
  Square,
  Trash2,
  X,
} from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import {
  BlueApplicationStatus,
  FileUploadAsset,
  JobApplication,
  WorkerDocumentRow,
} from '@/types';
import { resolveFrappeFileUrl } from '@/api/blueApi';
import { useApp } from '@/context/AppContext';
import {
  DOC_VERIFICATION_LABELS,
  STATUS_LABELS,
} from '@/i18n/translations';
import { pickUploadAsset } from '@/utils/filePicker';
import { AppAlert } from '@/utils/appAlert';
import { AuthorizedImage } from '@/components/AuthorizedImage';
import { CategoryIcon } from '@/components/CategoryIcon';
import { CustomAlertHost } from '@/components/CustomAlertHost';
import { FilePickerField } from '@/components/FilePickerField';
import { RequestMessagesModal } from '@/components/RequestMessagesModal';
import { ScreenHeader } from '@/components/ScreenHeader';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'MyApplications'>;

const FILTER_OPTIONS: ReadonlyArray<'All' | BlueApplicationStatus> = [
  'All',
  'Applied',
  'Under Review',
  'Shortlisted',
  'Site Trial / Call',
  'Offer',
  'Hired',
  'Rejected',
];

function formatDateTimeLabel(raw?: string | null): string {
  const clean = (raw || '').trim();
  if (!clean) return '—';

  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const dt = new Date(`${clean}T00:00:00`);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
    return clean;
  }

  const normalized = clean.slice(0, 19).replace(' ', 'T');
  const dt = new Date(normalized);
  if (!Number.isNaN(dt.getTime())) {
    const datePart = dt.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const timePart = dt.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${datePart}, ${timePart}`;
  }
  return clean;
}

function getFileName(path?: string | null): string {
  if (!path) return '';
  const clean = path.split('?')[0];
  return clean.split('/').pop() || clean;
}

function isImagePath(path?: string | null): boolean {
  if (!path) return false;
  return /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(path.trim());
}

const getStatusStyle = (status: BlueApplicationStatus) => {
  switch (status) {
    case 'Hired':
      return {
        bg: colors.status.successBg,
        text: colors.status.successText,
        border: colors.status.successBorder,
      };
    case 'Shortlisted':
    case 'Site Trial / Call':
    case 'Offer':
      return {
        bg: colors.status.purpleBg,
        text: colors.status.purpleText,
        border: colors.status.purpleBorder,
      };
    case 'Under Review':
      return {
        bg: colors.status.warningBg,
        text: colors.status.warningText,
        border: colors.status.warningBorder,
      };
    case 'Rejected':
    case 'Withdrawn':
      return {
        bg: '#FEF2F2',
        text: '#DC2626',
        border: '#FECACA',
      };
    default:
      return {
        bg: colors.status.infoBg,
        text: colors.status.infoText,
        border: colors.status.infoBorder,
      };
  }
};

const getDocBadgeStyle = (status: string) => {
  switch (status) {
    case 'Verified':
      return {
        bg: colors.status.successBg,
        text: colors.status.successText,
      };
    case 'Rejected':
      return { bg: '#FEF2F2', text: '#DC2626' };
    case 'Under Review':
      return {
        bg: colors.status.warningBg,
        text: colors.status.warningText,
      };
    default:
      return { bg: colors.status.infoBg, text: colors.status.infoText };
  }
};

export const MyApplicationsScreen: React.FC<Props> = ({ navigation }) => {
  const {
    language,
    t,
    authTokenHeader,
    jobs,
    userProfile,
    applications,
    applicationsLoading,
    refreshApplications,
    fetchApplicationDetail,
    withdrawJobApplication,
    shareDocsOnApplication,
    uploadPrivateFile,
  } = useApp();

  const [filter, setFilter] = useState<'All' | BlueApplicationStatus>('All');
  const [filteredItems, setFilteredItems] =
    useState<JobApplication[]>(applications);

  const [selectedApp, setSelectedApp] = useState<JobApplication | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  const [shareLockerIds, setShareLockerIds] = useState<string[]>([]);
  const [extraDocAsset, setExtraDocAsset] = useState<FileUploadAsset | null>(
    null,
  );
  const [extraDocType, setExtraDocType] =
    useState<WorkerDocumentRow['document_type']>('ID Proof');
  const [sharingDocs, setSharingDocs] = useState(false);

  const [chatTarget, setChatTarget] = useState<JobApplication | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    filePath: string;
  } | null>(null);

  const loadList = useCallback(
    async (statusFilter: 'All' | BlueApplicationStatus) => {
      const list = await refreshApplications(statusFilter);
      setFilteredItems(list);
    },
    [refreshApplications],
  );

  useEffect(() => {
    loadList(filter).catch(() => {});
  }, [filter, loadList]);

  useEffect(() => {
    if (filter === 'All') {
      setFilteredItems(applications);
    }
  }, [applications, filter]);

  const openDetailModal = async (app: JobApplication) => {
    setSelectedApp(app);
    setShareLockerIds([]);
    setExtraDocAsset(null);
    setPreviewDoc(null);
    setDetailLoading(true);
    try {
      const full = await fetchApplicationDetail(app.id);
      setSelectedApp(full);
    } catch (err) {
      AppAlert.alert(
        t.myApplications.title,
        err instanceof Error
          ? err.message
          : 'Could not load application details',
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleWithdraw = (app: JobApplication) => {
    AppAlert.alert(
      t.myApplications.withdrawConfirmTitle,
      t.myApplications.withdrawConfirmBody,
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.myApplications.withdrawBtn,
          style: 'destructive',
          onPress: async () => {
            setWithdrawing(true);
            try {
              await withdrawJobApplication(app.id);
              setPreviewDoc(null);
              setSelectedApp(null);
              setFilteredItems(prev => prev.filter(item => item.id !== app.id));
            } catch (err) {
              AppAlert.alert(
                t.myApplications.title,
                err instanceof Error
                  ? err.message
                  : 'Failed withdrawing application',
              );
            } finally {
              setWithdrawing(false);
            }
          },
        },
      ],
    );
  };

  const handlePickExtraDoc = async () => {
    try {
      const asset = await pickUploadAsset('document');
      if (asset) setExtraDocAsset(asset);
    } catch (err) {
      AppAlert.alert(
        t.myApplications.shareDocsBtn,
        err instanceof Error ? err.message : 'Could not pick file',
      );
    }
  };

  const handleShareMoreDocs = async () => {
    if (!selectedApp) return;
    if (shareLockerIds.length === 0 && !extraDocAsset) {
      AppAlert.alert(
        t.myApplications.shareDocsBtn,
        'Select at least one locker document or attach a file.',
      );
      return;
    }

    setSharingDocs(true);
    try {
      const docsPayload = [];
      if (extraDocAsset) {
        const uploadedUrl = await uploadPrivateFile(extraDocAsset);
        docsPayload.push({
          document_type: extraDocType,
          document_file: uploadedUrl,
        });
      }

      const updated = await shareDocsOnApplication({
        application_id: selectedApp.id,
        locker_document_ids:
          shareLockerIds.length > 0 ? shareLockerIds : undefined,
        documents: docsPayload.length > 0 ? docsPayload : undefined,
      });
      setSelectedApp(updated);
      setShareLockerIds([]);
      setExtraDocAsset(null);
    } catch (err) {
      AppAlert.alert(
        t.myApplications.shareDocsBtn,
        err instanceof Error ? err.message : 'Failed sharing documents',
      );
    } finally {
      setSharingDocs(false);
    }
  };

  const toggleLockerShare = (docId: string) => {
    setShareLockerIds(prev =>
      prev.includes(docId) ? prev.filter(id => id !== docId) : [...prev, docId],
    );
  };

  const resolvedPreviewUrl = previewDoc
    ? resolveFrappeFileUrl(previewDoc.filePath)
    : '';
  const previewIsImage = previewDoc ? isImagePath(previewDoc.filePath) : false;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={`${t.myApplications.title} (${applications.length})`}
        onBack={() => navigation.goBack()}
      />

      {/* Status Filter Pills */}
      <View style={styles.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {FILTER_OPTIONS.map(key => {
            const active = filter === key;
            const label =
              key === 'All'
                ? t.common.all
                : STATUS_LABELS[language][key] || key;
            return (
              <TouchableOpacity
                key={key}
                onPress={() => setFilter(key)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    active && styles.filterPillTextActive,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={applicationsLoading}
            onRefresh={() => loadList(filter)}
            colors={[colors.primary.DEFAULT]}
          />
        }
      >
        {applicationsLoading && filteredItems.length === 0 ? (
          <View style={styles.emptyBox}>
            <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
          </View>
        ) : filteredItems.length > 0 ? (
          filteredItems.map(app => {
            const linkedJob = jobs.find(j => j.id === app.jobId);
            const badge = getStatusStyle(app.status);
            return (
              <Pressable
                key={app.id}
                onPress={() => openDetailModal(app)}
                style={({ pressed }) => [
                  styles.card,
                  pressed && styles.cardPressed,
                ]}
              >
                <View style={styles.topRow}>
                  <CategoryIcon
                    category={linkedJob?.category || 'helper'}
                    tradeName={linkedJob?.tradeCategory}
                    size={22}
                    boxSize={44}
                  />
                  <View style={styles.topBody}>
                    <View style={styles.refRow}>
                      <Text style={styles.refText}>{app.id}</Text>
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
                          {STATUS_LABELS[language][app.status] || app.status}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.jobTitle}>{app.jobTitle}</Text>
                    <Text style={styles.companyName}>{app.companyName}</Text>
                  </View>
                </View>

                <View style={styles.metaStrip}>
                  {app.jobLocation ? (
                    <View style={styles.metaItem}>
                      <MapPin size={14} color={colors.primary.DEFAULT} />
                      <Text style={styles.metaText}>{app.jobLocation}</Text>
                    </View>
                  ) : null}
                  <View style={styles.metaItem}>
                    <Calendar size={14} color={colors.text.muted} />
                    <Text style={styles.metaText}>
                      {t.myApplications.appliedOn}:{' '}
                      {formatDateTimeLabel(app.appliedAt)}
                    </Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Paperclip size={14} color={colors.text.muted} />
                    <Text style={styles.metaText}>
                      {app.sharedDocumentsCount} {t.myApplications.docsShared}
                    </Text>
                  </View>
                </View>

                <View style={styles.footerRow}>
                  <Text style={styles.salaryText}>
                    {app.expectedPay
                      ? `₹${Math.round(app.expectedPay).toLocaleString('en-IN')}`
                      : '—'}
                  </Text>
                  <View style={styles.footerActions}>
                    <TouchableOpacity
                      onPress={() => setChatTarget(app)}
                      style={styles.chatChip}
                      activeOpacity={0.8}
                    >
                      <MessageSquare
                        size={13}
                        color={colors.primary.DEFAULT}
                      />
                      <Text style={styles.chatChipText}>
                        {t.myApplications.messagesBtn}
                      </Text>
                    </TouchableOpacity>
                    <View style={styles.viewBtn}>
                      <Text style={styles.viewBtnText}>
                        {t.common.viewDetails}
                      </Text>
                      <ChevronRight size={15} color={colors.primary.DEFAULT} />
                    </View>
                  </View>
                </View>
              </Pressable>
            );
          })
        ) : (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIcon}>
              <FileText size={34} color={colors.primary.DEFAULT} />
            </View>
            <Text style={styles.emptyTitle}>{t.myApplications.emptyTitle}</Text>
            <Text style={styles.emptySub}>{t.myApplications.emptySub}</Text>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('MainTabs', {
                  screen: 'FindJobsTab',
                } as never)
              }
              style={styles.browseBtn}
            >
              <Text style={styles.browseBtnText}>
                {t.myApplications.browseBtn}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Application Detail Modal (3.3, 3.4, 3.5) */}
      <Modal
        visible={Boolean(selectedApp)}
        animationType="slide"
        transparent
        onRequestClose={() => {
          setPreviewDoc(null);
          setSelectedApp(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.dragHandle} />
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderText}>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  {selectedApp?.jobTitle}
                </Text>
                <Text style={styles.modalSub} numberOfLines={1}>
                  {selectedApp?.companyName} • {selectedApp?.id}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setPreviewDoc(null);
                  setSelectedApp(null);
                }}
                style={styles.closeBtn}
              >
                <X size={18} color={colors.text.secondary} />
              </TouchableOpacity>
            </View>

            {selectedApp ? (
              <ScrollView
                style={styles.modalScroll}
                contentContainerStyle={styles.modalScrollContent}
                showsVerticalScrollIndicator={false}
              >
                {detailLoading ? (
                  <ActivityIndicator
                    size="small"
                    color={colors.primary.DEFAULT}
                    style={styles.detailLoader}
                  />
                ) : null}

                {/* Status & Core Summary */}
                <View style={styles.detailCard}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>
                      {t.applySuccess.statusLabel}
                    </Text>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: getStatusStyle(selectedApp.status)
                            .bg,
                          borderColor: getStatusStyle(selectedApp.status)
                            .border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          { color: getStatusStyle(selectedApp.status).text },
                        ]}
                      >
                        {STATUS_LABELS[language][selectedApp.status] ||
                          selectedApp.status}
                      </Text>
                    </View>
                  </View>

                  {selectedApp.jobLocation ? (
                    <View style={styles.detailRow}>
                      <View style={styles.metaItem}>
                        <MapPin size={14} color={colors.primary.DEFAULT} />
                        <Text style={styles.detailLabel}>
                          {t.jobDetails.locationTitle}
                        </Text>
                      </View>
                      <Text style={styles.detailVal}>
                        {selectedApp.jobLocation}
                      </Text>
                    </View>
                  ) : null}

                  {selectedApp.expectedPay ? (
                    <View style={styles.detailRow}>
                      <View style={styles.metaItem}>
                        <IndianRupee
                          size={14}
                          color={colors.primary.DEFAULT}
                        />
                        <Text style={styles.detailLabel}>
                          {t.myApplications.expectedPay}
                        </Text>
                      </View>
                      <Text style={styles.detailVal}>
                        ₹
                        {Math.round(selectedApp.expectedPay).toLocaleString(
                          'en-IN',
                        )}
                      </Text>
                    </View>
                  ) : null}

                  {selectedApp.availableFrom ? (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>
                        {t.myApplications.availableFrom}
                      </Text>
                      <Text style={styles.detailVal}>
                        {formatDateTimeLabel(selectedApp.availableFrom)}
                      </Text>
                    </View>
                  ) : null}

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>
                      {t.myApplications.appliedOn}
                    </Text>
                    <Text style={styles.detailVal}>
                      {formatDateTimeLabel(selectedApp.appliedAt)}
                    </Text>
                  </View>

                  {selectedApp.statusUpdatedOn ? (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Status Updated</Text>
                      <Text style={styles.detailVal}>
                        {formatDateTimeLabel(selectedApp.statusUpdatedOn)}
                      </Text>
                    </View>
                  ) : null}

                  {selectedApp.resume ? (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Resume</Text>
                      <TouchableOpacity
                        onPress={() =>
                          setPreviewDoc({
                            title: 'Resume',
                            filePath: selectedApp.resume || '',
                          })
                        }
                        style={styles.inlineViewBtn}
                        activeOpacity={0.8}
                      >
                        <Eye size={13} color={colors.primary.DEFAULT} />
                        <Text style={styles.inlineViewText}>
                          {getFileName(selectedApp.resume) || 'View Resume'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}

                  {selectedApp.industryRemarks ? (
                    <View style={styles.remarksBox}>
                      <Text style={styles.remarksLabel}>
                        {t.myApplications.industryRemarks}
                      </Text>
                      <Text style={styles.remarksBody}>
                        {selectedApp.industryRemarks}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* Shared Documents & Per-Document Verification Status + File Preview */}
                <View style={styles.detailCard}>
                  <Text style={styles.sectionTitle}>
                    {t.myApplications.sharedDocuments} (
                    {selectedApp.applicationDocuments?.length ??
                      selectedApp.sharedDocumentsCount}
                    )
                  </Text>
                  {selectedApp.applicationDocuments &&
                  selectedApp.applicationDocuments.length > 0 ? (
                    selectedApp.applicationDocuments.map(doc => {
                      const dBadge = getDocBadgeStyle(doc.verification_status);
                      const vLabel =
                        DOC_VERIFICATION_LABELS[language][
                          doc.verification_status as keyof (typeof DOC_VERIFICATION_LABELS)['en']
                        ] || doc.verification_status;
                      const fileUrl = doc.document_file || '';
                      const fileName = getFileName(fileUrl);
                      const isImg = isImagePath(fileUrl);

                      return (
                        <TouchableOpacity
                          key={doc.name}
                          activeOpacity={fileUrl ? 0.8 : 1}
                          disabled={!fileUrl}
                          onPress={() =>
                            fileUrl &&
                            setPreviewDoc({
                              title: doc.document_type,
                              filePath: fileUrl,
                            })
                          }
                          style={styles.sharedDocItem}
                        >
                          <View style={styles.sharedDocRow}>
                            <View style={styles.docThumbBox}>
                              {fileUrl && isImg ? (
                                <AuthorizedImage
                                  uri={fileUrl}
                                  authHeader={authTokenHeader}
                                  style={styles.docThumbImg}
                                  resizeMode="cover"
                                  fallback={
                                    <FileText
                                      size={22}
                                      color={colors.primary.DEFAULT}
                                    />
                                  }
                                />
                              ) : (
                                <FileText
                                  size={22}
                                  color={colors.primary.DEFAULT}
                                />
                              )}
                            </View>

                            <View style={styles.docBodyCol}>
                              <View style={styles.sharedDocTop}>
                                <Text
                                  style={styles.sharedDocType}
                                  numberOfLines={1}
                                >
                                  {doc.document_type}
                                </Text>
                                <View
                                  style={[
                                    styles.docStatusBadge,
                                    { backgroundColor: dBadge.bg },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.docStatusText,
                                      { color: dBadge.text },
                                    ]}
                                  >
                                    {vLabel}
                                  </Text>
                                </View>
                              </View>

                              {fileName ? (
                                <Text
                                  style={styles.sharedDocFileName}
                                  numberOfLines={1}
                                >
                                  {fileName}
                                </Text>
                              ) : null}

                              {doc.masked_number ? (
                                <Text style={styles.sharedDocMeta}>
                                  #{doc.masked_number}
                                </Text>
                              ) : null}

                              {doc.verification_remarks ? (
                                <Text style={styles.sharedDocRemark}>
                                  {doc.verification_remarks}
                                </Text>
                              ) : null}

                              {doc.verified_by_user ? (
                                <Text style={styles.sharedDocMeta}>
                                  Reviewed by {doc.verified_by_user}
                                  {doc.verified_on
                                    ? ` • ${formatDateTimeLabel(doc.verified_on)}`
                                    : ''}
                                </Text>
                              ) : null}

                              {fileUrl ? (
                                <View style={styles.viewDocPill}>
                                  <Eye
                                    size={12}
                                    color={colors.primary.DEFAULT}
                                  />
                                  <Text style={styles.viewDocPillText}>
                                    View Document
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                          </View>
                        </TouchableOpacity>
                      );
                    })
                  ) : (
                    <Text style={styles.emptySmall}>
                      {t.myApplications.noDocsShared}
                    </Text>
                  )}
                </View>

                {/* Share More Documents on Application (3.5) */}
                {selectedApp.status !== 'Withdrawn' &&
                selectedApp.status !== 'Rejected' ? (
                  <View style={styles.detailCard}>
                    <Text style={styles.sectionTitle}>
                      {t.myApplications.shareDocsBtn}
                    </Text>
                    {userProfile.documents.map((doc, idx) => {
                      const docId = doc.name;
                      const checked = docId
                        ? shareLockerIds.includes(docId)
                        : false;
                      return (
                        <TouchableOpacity
                          key={docId || `${doc.document_type}-${idx}`}
                          disabled={!docId}
                          onPress={() => docId && toggleLockerShare(docId)}
                          style={[
                            styles.lockerRow,
                            checked && styles.lockerRowActive,
                          ]}
                        >
                          {checked ? (
                            <CheckSquare
                              size={18}
                              color={colors.primary.DEFAULT}
                            />
                          ) : (
                            <Square size={18} color={colors.text.muted} />
                          )}
                          <Text style={styles.lockerText}>
                            {doc.document_type}
                            {doc.masked_number ? ` (${doc.masked_number})` : ''}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}

                    <View style={styles.chipWrap}>
                      {(
                        [
                          'ID Proof',
                          'ITI Certificate',
                          'Police Verification',
                          'Driving / Forklift License',
                          'Other',
                        ] as const
                      ).map(dt => (
                        <TouchableOpacity
                          key={dt}
                          onPress={() => setExtraDocType(dt)}
                          style={[
                            styles.typeChip,
                            extraDocType === dt && styles.typeChipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.typeChipText,
                              extraDocType === dt && styles.typeChipTextActive,
                            ]}
                          >
                            {dt}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    <FilePickerField
                      fileName={extraDocAsset?.name}
                      placeholder={t.applyJob.addExtraDocBtn}
                      onPick={handlePickExtraDoc}
                      onClear={() => setExtraDocAsset(null)}
                    />

                    <TouchableOpacity
                      onPress={handleShareMoreDocs}
                      disabled={sharingDocs}
                      style={[
                        styles.shareBtn,
                        sharingDocs && styles.disabledBtn,
                      ]}
                    >
                      {sharingDocs ? (
                        <ActivityIndicator
                          size="small"
                          color={colors.text.inverse}
                        />
                      ) : (
                        <Share2 size={16} color={colors.text.inverse} />
                      )}
                      <Text style={styles.shareBtnText}>
                        {t.myApplications.shareDocsBtn}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                {/* Action Row: Messages, Withdraw / Re-apply */}
                <View style={styles.modalActions}>
                  <TouchableOpacity
                    onPress={() => {
                      const target = selectedApp;
                      setSelectedApp(null);
                      setChatTarget(target);
                    }}
                    style={styles.msgActionBtn}
                  >
                    <MessageSquare size={17} color={colors.text.inverse} />
                    <Text style={styles.msgActionText}>
                      {t.myApplications.messagesBtn}
                    </Text>
                  </TouchableOpacity>

                  {selectedApp.status === 'Withdrawn' ? (
                    <TouchableOpacity
                      onPress={() => {
                        const jobId = selectedApp.jobId;
                        setSelectedApp(null);
                        navigation.navigate('ApplyJob', { jobId });
                      }}
                      style={styles.reapplyBtn}
                    >
                      <Text style={styles.reapplyText}>
                        {t.myApplications.reapplyBtn}
                      </Text>
                    </TouchableOpacity>
                  ) : selectedApp.status !== 'Hired' ? (
                    <TouchableOpacity
                      onPress={() => handleWithdraw(selectedApp)}
                      disabled={withdrawing}
                      style={styles.withdrawBtn}
                    >
                      {withdrawing ? (
                        <ActivityIndicator size="small" color="#DC2626" />
                      ) : (
                        <Trash2 size={16} color="#DC2626" />
                      )}
                      <Text style={styles.withdrawText}>
                        {t.myApplications.withdrawBtn}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </ScrollView>
            ) : null}

            {/* In-Modal Document Preview Viewer (avoids nested native Modal issues) */}
            {previewDoc ? (
              <View style={styles.previewOverlay}>
                <View style={styles.previewHeader}>
                  <View style={styles.previewHeaderText}>
                    <Text style={styles.previewTitle} numberOfLines={1}>
                      {previewDoc.title}
                    </Text>
                    <Text style={styles.previewSub} numberOfLines={1}>
                      {getFileName(previewDoc.filePath)}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setPreviewDoc(null)}
                    style={styles.closeBtn}
                  >
                    <X size={18} color={colors.text.primary} />
                  </TouchableOpacity>
                </View>

                <View style={styles.previewBody}>
                  {previewIsImage ? (
                    <AuthorizedImage
                      uri={previewDoc.filePath}
                      authHeader={authTokenHeader}
                      style={styles.previewFullImage}
                      resizeMode="contain"
                      fallback={
                        <View style={styles.previewFallback}>
                          <FileText size={40} color={colors.text.muted} />
                          <Text style={styles.previewFallbackText}>
                            Could not load image preview.
                          </Text>
                        </View>
                      }
                    />
                  ) : resolvedPreviewUrl ? (
                    <WebView
                      source={{
                        uri: resolvedPreviewUrl,
                        headers: authTokenHeader
                          ? { Authorization: authTokenHeader }
                          : undefined,
                      }}
                      style={styles.previewWebView}
                      startInLoadingState
                    />
                  ) : null}
                </View>

                {resolvedPreviewUrl ? (
                  <View style={styles.previewFooter}>
                    <TouchableOpacity
                      onPress={() =>
                        Linking.openURL(resolvedPreviewUrl).catch(() => {})
                      }
                      style={styles.openExternalBtn}
                    >
                      <Text style={styles.openExternalText}>
                        Open in Browser
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
          {selectedApp ? <CustomAlertHost inline /> : null}
        </View>
      </Modal>

      {/* 2-Way Messages Modal on Worker Job Application (6.3, 6.4) */}
      <RequestMessagesModal
        visible={Boolean(chatTarget)}
        onClose={() => setChatTarget(null)}
        referenceDoctype="Worker Job Application"
        referenceName={chatTarget?.id || ''}
        title={chatTarget?.jobTitle || t.messages.title}
        subtitle={chatTarget?.companyName}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.background.light,
  },
  filterBar: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 10,
  },
  filterScroll: {
    paddingHorizontal: spacing.md,
    gap: 8,
  },
  filterPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
  },
  filterPillActive: {
    backgroundColor: colors.primary.DEFAULT,
  },
  filterPillText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
  },
  filterPillTextActive: {
    color: colors.text.inverse,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  cardPressed: {
    opacity: 0.94,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  topBody: {
    flex: 1,
  },
  refRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 8,
  },
  refText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.muted,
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
  jobTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  companyName: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    marginTop: 2,
  },
  metaStrip: {
    marginTop: 10,
    gap: 5,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
  },
  footerRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  salaryText: {
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chatChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary.light,
  },
  chatChipText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  viewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewBtnText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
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
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: colors.primary.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  emptySub: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  browseBtn: {
    backgroundColor: colors.primary.DEFAULT,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: borderRadius.xl,
  },
  browseBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    height: '90%',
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
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalHeaderText: {
    flex: 1,
  },
  modalTitle: {
    fontSize: typography.fontSize.base + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  modalSub: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    flex: 1,
  },
  modalScrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  detailLoader: {
    marginBottom: spacing.sm,
  },
  detailCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 8,
  },
  detailLabel: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
  },
  detailVal: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    flexShrink: 1,
    textAlign: 'right',
  },
  inlineViewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary.light,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
  },
  inlineViewText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  remarksBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: borderRadius.lg,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  remarksLabel: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
    marginBottom: 4,
  },
  remarksBody: {
    fontSize: typography.fontSize.sm,
    color: colors.text.primary,
    lineHeight: 19,
  },
  sectionTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginBottom: 10,
  },
  sharedDocItem: {
    padding: 10,
    borderRadius: borderRadius.xl,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  sharedDocRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  docThumbBox: {
    width: 54,
    height: 54,
    borderRadius: 10,
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  docThumbImg: {
    width: '100%',
    height: '100%',
  },
  docBodyCol: {
    flex: 1,
  },
  sharedDocTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sharedDocType: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  docStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  docStatusText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
  },
  sharedDocFileName: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.secondary,
    marginTop: 3,
  },
  sharedDocMeta: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    marginTop: 3,
  },
  sharedDocRemark: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    fontStyle: 'italic',
    marginTop: 3,
  },
  viewDocPill: {
    alignSelf: 'flex-start',
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary.light,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  viewDocPillText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  emptySmall: {
    fontSize: typography.fontSize.sm,
    color: colors.text.muted,
  },
  lockerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#F8FAFC',
    marginBottom: 8,
  },
  lockerRowActive: {
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.primary.light,
  },
  lockerText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
    flex: 1,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  typeChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeChipActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  typeChipText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.secondary,
  },
  typeChipTextActive: {
    color: colors.text.inverse,
  },
  shareBtn: {
    marginTop: 10,
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  disabledBtn: {
    opacity: 0.65,
  },
  shareBtnText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  msgActionBtn: {
    flex: 1,
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  msgActionText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
  },
  withdrawBtn: {
    flex: 1,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: borderRadius.xl,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  withdrawText: {
    color: '#DC2626',
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
  },
  reapplyBtn: {
    flex: 1,
    backgroundColor: colors.status.successBg,
    borderWidth: 1,
    borderColor: colors.status.successBorder,
    borderRadius: borderRadius.xl,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reapplyText: {
    color: colors.status.successText,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
  },
  previewOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.surface,
    zIndex: 20,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
    gap: 10,
  },
  previewHeaderText: {
    flex: 1,
  },
  previewTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  previewSub: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    marginTop: 2,
  },
  previewBody: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewFullImage: {
    width: '100%',
    height: '100%',
  },
  previewWebView: {
    flex: 1,
    width: '100%',
  },
  previewFallback: {
    alignItems: 'center',
    gap: 8,
    padding: spacing.lg,
  },
  previewFallbackText: {
    color: '#E2E8F0',
    fontSize: typography.fontSize.sm,
  },
  previewFooter: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  openExternalBtn: {
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 12,
    alignItems: 'center',
  },
  openExternalText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },
});
