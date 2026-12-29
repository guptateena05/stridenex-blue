import React, { useCallback, useEffect, useState } from 'react';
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
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Bell, Briefcase, Check, FileText } from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import { AppNotification } from '@/types';
import { useApp } from '@/context/AppContext';
import { formatLocalizedDate } from '@/localization';
import i18n from '@/localization/i18n';
import { ScreenHeader } from '@/components/ScreenHeader';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'Notifications'>;

function formatNotificationTime(raw?: string | null): string {
  const clean = (raw || '').trim();
  if (!clean) return '';
  const iso = clean.includes('T') ? clean : clean.replace(' ', 'T');
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return clean;
  const diffMs = Date.now() - dt.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return i18n.t('notifications:justNow');
  if (mins < 60) return i18n.t('notifications:minutesAgo', { count: mins });
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return i18n.t('notifications:hoursAgo', { count: hrs });
  const days = Math.floor(hrs / 24);
  if (days < 7) return i18n.t('notifications:daysAgo', { count: days });
  return formatLocalizedDate(dt);
}

export const NotificationsScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation(['notifications', 'common']);
  const {
    notifications,
    notificationsLoading,
    unreadCount,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useApp();

  const [unreadOnly, setUnreadOnly] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const PAGE_SIZE = 50;

  const loadNotifications = useCallback(
    async (offset = 0, append = false) => {
      if (append) setLoadingMore(true);
      try {
        const list = await refreshNotifications(unreadOnly ? 1 : 0, {
          limit: PAGE_SIZE,
          offset,
          append,
        });
        setHasMore(list.length >= PAGE_SIZE);
      } finally {
        if (append) setLoadingMore(false);
      }
    },
    [refreshNotifications, unreadOnly],
  );

  useEffect(() => {
    loadNotifications(0, false).catch(() => {});
  }, [loadNotifications]);

  const handleTapItem = (item: AppNotification) => {
    if (!item.read) {
      markNotificationRead(item.id);
    }
    if (item.documentType === 'Industry Job Profile' && item.documentName) {
      navigation.navigate('JobDetails', { jobId: item.documentName });
      return;
    }
    if (item.documentType === 'Industry Direct Request') {
      navigation.navigate('MainTabs', {
        screen: 'WorkTab',
        params: { initialStage: 'offers' },
      } as never);
      return;
    }
    if (
      item.documentType === 'Worker Job Application' ||
      item.type === 'application'
    ) {
      navigation.navigate('MyApplications');
    } else if (item.type === 'work') {
      navigation.navigate('MainTabs', { screen: 'WorkTab' } as never);
    } else {
      navigation.navigate('MainTabs', { screen: 'FindJobsTab' } as never);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={t('notifications:title')}
        subtitle={
          unreadCount > 0
            ? `${unreadCount} ${t('notifications:unreadLabel')}`
            : t('notifications:allCaughtUp')
        }
        onBack={() => navigation.goBack()}
        rightSlot={
          unreadCount > 0 ? (
            <TouchableOpacity
              onPress={markAllNotificationsRead}
              style={styles.markAllBtn}
            >
              <Check size={14} color={colors.primary.DEFAULT} />
              <Text style={styles.markAllText}>
                {t('notifications:markAllRead')}
              </Text>
            </TouchableOpacity>
          ) : null
        }
      />

      <View style={styles.filterBar}>
        <TouchableOpacity
          onPress={() => setUnreadOnly(false)}
          style={[styles.filterPill, !unreadOnly && styles.filterPillActive]}
        >
          <Text
            style={[
              styles.filterPillText,
              !unreadOnly && styles.filterPillTextActive,
            ]}
          >
            {t('common:labels.all')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setUnreadOnly(true)}
          style={[styles.filterPill, unreadOnly && styles.filterPillActive]}
        >
          <Text
            style={[
              styles.filterPillText,
              unreadOnly && styles.filterPillTextActive,
            ]}
          >
            {t('notifications:unreadLabel')} ({unreadCount})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={notificationsLoading && !loadingMore}
            onRefresh={() => loadNotifications(0, false)}
            colors={[colors.primary.DEFAULT]}
          />
        }
      >
        {notificationsLoading && notifications.length === 0 ? (
          <View style={styles.emptyBox}>
            <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
          </View>
        ) : notifications.length > 0 ? (
          <>
            {notifications.map(item => {
              const title = item.titleEn || item.titleHi;
              const body = item.bodyEn || item.bodyHi;
              const time = formatNotificationTime(item.timeEn || item.timeHi);

              const IconComponent =
                item.type === 'application'
                  ? FileText
                  : item.type === 'work'
                  ? Briefcase
                  : Bell;

              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => handleTapItem(item)}
                  activeOpacity={0.85}
                  style={[styles.card, !item.read && styles.unreadCard]}
                >
                  <View style={styles.iconBox}>
                    <IconComponent size={20} color={colors.primary.DEFAULT} />
                  </View>

                  <View style={styles.bodyCol}>
                    <View style={styles.titleRow}>
                      <Text style={styles.title}>{title}</Text>
                      {!item.read ? <View style={styles.unreadDot} /> : null}
                    </View>
                    <Text style={styles.bodyText}>{body}</Text>
                    <Text style={styles.timeText}>{time}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
            {hasMore ? (
              <TouchableOpacity
                onPress={() => loadNotifications(notifications.length, true)}
                disabled={loadingMore || notificationsLoading}
                style={styles.loadMoreBtn}
                activeOpacity={0.85}
              >
                {loadingMore ? (
                  <ActivityIndicator
                    size="small"
                    color={colors.primary.DEFAULT}
                  />
                ) : (
                  <Text style={styles.loadMoreBtnText}>{t('notifications:loadMoreBtn')}</Text>
                )}
              </TouchableOpacity>
            ) : null}
          </>
        ) : (
          <View style={styles.emptyBox}>
            <Bell size={34} color={colors.text.muted} />
            <Text style={styles.emptyTitle}>{t('notifications:emptyTitle')}</Text>
            <Text style={styles.emptySub}>{t('notifications:emptySubtitle')}</Text>
          </View>
        )}
      </ScrollView>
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
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.primary.soft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
  },
  markAllText: {
    color: colors.primary.DEFAULT,
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
  },
  filterBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterPill: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
  },
  filterPillActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  filterPillText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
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
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 10,
  },
  unreadCard: {
    backgroundColor: '#F8FBFF',
    borderColor: colors.primary.soft,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.primary.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyCol: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.primary.DEFAULT,
  },
  bodyText: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    marginTop: 4,
    lineHeight: 19,
  },
  timeText: {
    fontSize: 11,
    color: colors.text.muted,
    marginTop: 6,
    fontWeight: typography.fontWeight.semibold,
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
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginTop: 12,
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
  emptySub: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 6,
  },
});
