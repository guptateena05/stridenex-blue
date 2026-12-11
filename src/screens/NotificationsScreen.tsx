import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Bell, Briefcase, Check, FileText } from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { ScreenHeader } from '@/components/ScreenHeader';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'Notifications'>;

export const NotificationsScreen: React.FC<Props> = ({ navigation }) => {
  const {
    language,
    t,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useApp();

  const handleTapItem = (
    id: string,
    type: 'application' | 'job' | 'work',
  ) => {
    markNotificationRead(id);
    if (type === 'application') {
      navigation.navigate('MyApplications');
    } else if (type === 'work') {
      navigation.navigate('MainTabs', { screen: 'WorkTab' } as never);
    } else {
      navigation.navigate('MainTabs', { screen: 'FindJobsTab' } as never);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={t.notifications.title}
        subtitle={
          unreadCount > 0
            ? `${unreadCount} ${t.notifications.unreadLabel}`
            : t.notifications.allCaughtUp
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
                {t.notifications.markAllRead}
              </Text>
            </TouchableOpacity>
          ) : null
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {notifications.length > 0 ? (
          notifications.map(item => {
            const title = language === 'hi' ? item.titleHi : item.titleEn;
            const body = language === 'hi' ? item.bodyHi : item.bodyEn;
            const time = language === 'hi' ? item.timeHi : item.timeEn;

            const IconComponent =
              item.type === 'application'
                ? FileText
                : item.type === 'work'
                ? Briefcase
                : Bell;

            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => handleTapItem(item.id, item.type)}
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
          })
        ) : (
          <View style={styles.emptyBox}>
            <Bell size={34} color={colors.text.muted} />
            <Text style={styles.emptyTitle}>{t.notifications.emptyTitle}</Text>
            <Text style={styles.emptySub}>{t.notifications.emptySub}</Text>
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
  emptySub: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 6,
  },
});
