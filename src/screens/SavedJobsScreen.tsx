import React, { useEffect } from 'react';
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
import { Bookmark } from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { JobCard } from '@/components/JobCard';
import { ScreenHeader } from '@/components/ScreenHeader';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'SavedJobs'>;

export const SavedJobsScreen: React.FC<Props> = ({ navigation }) => {
  const { t, savedJobs, savedJobsLoading, refreshSavedJobs } = useApp();

  useEffect(() => {
    refreshSavedJobs().catch(() => {});
  }, [refreshSavedJobs]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={`${t.savedJobs.title} (${savedJobs.length})`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={savedJobsLoading}
            onRefresh={() => refreshSavedJobs()}
            colors={[colors.primary.DEFAULT]}
          />
        }
      >
        {savedJobsLoading && savedJobs.length === 0 ? (
          <View style={styles.emptyBox}>
            <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
          </View>
        ) : savedJobs.length > 0 ? (
          savedJobs.map(job => (
            <JobCard
              key={job.id}
              job={job}
              onPress={() =>
                navigation.navigate('JobDetails', { jobId: job.id })
              }
            />
          ))
        ) : (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIcon}>
              <Bookmark size={34} color={colors.primary.DEFAULT} />
            </View>
            <Text style={styles.emptyTitle}>{t.savedJobs.emptyTitle}</Text>
            <Text style={styles.emptySub}>{t.savedJobs.emptySub}</Text>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('MainTabs', {
                  screen: 'FindJobsTab',
                } as never)
              }
              style={styles.browseBtn}
            >
              <Text style={styles.browseBtnText}>{t.savedJobs.browseBtn}</Text>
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
});
