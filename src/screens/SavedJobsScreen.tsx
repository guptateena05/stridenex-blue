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
import { Bookmark } from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { JobCard } from '@/components/JobCard';
import { ScreenHeader } from '@/components/ScreenHeader';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'SavedJobs'>;

export const SavedJobsScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation(['jobs', 'common']);
  const { savedJobs, savedJobsLoading, refreshSavedJobs } = useApp();
  const [totalSaved, setTotalSaved] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadPage = useCallback(
    async (offset = 0, append = false) => {
      if (append) setLoadingMore(true);
      try {
        const res = await refreshSavedJobs({ limit: 50, offset, append });
        setTotalSaved(res.total);
      } finally {
        if (append) setLoadingMore(false);
      }
    },
    [refreshSavedJobs],
  );

  useEffect(() => {
    loadPage(0, false).catch(() => {});
  }, [loadPage]);

  const hasMore = savedJobs.length < totalSaved;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={`${t('jobs:savedJobs.title')} (${totalSaved || savedJobs.length})`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={savedJobsLoading && !loadingMore}
            onRefresh={() => loadPage(0, false)}
            colors={[colors.primary.DEFAULT]}
          />
        }
      >
        {savedJobsLoading && savedJobs.length === 0 ? (
          <View style={styles.emptyBox}>
            <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
          </View>
        ) : savedJobs.length > 0 ? (
          <>
            {savedJobs.map(job => (
              <JobCard
                key={job.id}
                job={job}
                onPress={() =>
                  navigation.navigate('JobDetails', { jobId: job.id })
                }
              />
            ))}
            {hasMore ? (
              <TouchableOpacity
                onPress={() => loadPage(savedJobs.length, true)}
                disabled={loadingMore || savedJobsLoading}
                style={styles.loadMoreBtn}
                activeOpacity={0.85}
              >
                {loadingMore ? (
                  <ActivityIndicator
                    size="small"
                    color={colors.primary.DEFAULT}
                  />
                ) : (
                  <Text style={styles.loadMoreBtnText}>{t('jobs:savedJobs.loadMoreBtn')}</Text>
                )}
              </TouchableOpacity>
            ) : null}
          </>
        ) : (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIcon}>
              <Bookmark size={34} color={colors.primary.DEFAULT} />
            </View>
            <Text style={styles.emptyTitle}>{t('jobs:savedJobs.emptyTitle')}</Text>
            <Text style={styles.emptySub}>{t('jobs:savedJobs.emptySubtitle')}</Text>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('MainTabs', {
                  screen: 'FindJobsTab',
                } as never)
              }
              style={styles.browseBtn}
            >
              <Text style={styles.browseBtnText}>{t('jobs:savedJobs.browseBtn')}</Text>
            </TouchableOpacity>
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
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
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
