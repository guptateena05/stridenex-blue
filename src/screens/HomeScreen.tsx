import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Bell,
  Bookmark,
  ChevronRight,
  FileText,
  MapPin,
  Search,
} from 'lucide-react-native';
import Logo from '@/assets/images/Logo.png';
import { MainStackParamList, MainTabParamList } from '@/navigation/types';
import { CityName } from '@/types';
import { useApp } from '@/context/AppContext';
import { CITY_LABELS } from '@/i18n/translations';
import { tradeOptionToCategoryId } from '@/utils/tradeCategories';
import { CategoryIcon } from '@/components/CategoryIcon';
import { JobCard } from '@/components/JobCard';
import { LanguageToggle } from '@/components/LanguageToggle';
import { borderRadius, colors, spacing, typography } from '@/theme';

type HomeNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'HomeTab'>,
  NativeStackNavigationProp<MainStackParamList>
>;

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavProp>();
  const {
    language,
    t,
    userProfile,
    tradeCategories,
    tradeCategoriesLoading,
    jobs,
    savedJobIds,
    applications,
    unreadCount,
  } = useApp();

  const nearbyJobs = useMemo(
    () => jobs.filter(j => j.isNearby || j.city === userProfile.city),
    [jobs, userProfile.city],
  );

  const recommendedJobs = useMemo(
    () =>
      jobs.filter(j => j.isRecommended || j.category === userProfile.skill),
    [jobs, userProfile.skill],
  );

  const recentJobs = useMemo(
    () =>
      [...jobs].sort((a, b) => a.postedDaysAgo - b.postedDaysAgo).slice(0, 6),
    [jobs],
  );

  const cityLabel =
    CITY_LABELS[language][userProfile.city as CityName] ||
    userProfile.city ||
    t.onboarding.manualMode;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Clean White App Top Bar matching status bar icons */}
      <View style={styles.topAppBar}>
        <View style={styles.brandCol}>
          <View style={styles.brandRow}>
            <Image
              source={Logo}
              style={styles.brandLogo}
              resizeMode="contain"
            />
            <View style={styles.blueBadge}>
              <Text style={styles.blueBadgeText}>BLUE</Text>
            </View>
          </View>
          <View style={styles.cityRow}>
            <MapPin size={11} color={colors.primary.DEFAULT} />
            <Text style={styles.cityText} numberOfLines={1}>
              {cityLabel}
            </Text>
          </View>
        </View>

        <View style={styles.topActions}>
          <LanguageToggle compactPill />
          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications')}
            style={styles.bellBtn}
            activeOpacity={0.8}
          >
            <Bell size={20} color={colors.text.primary} />
            {unreadCount > 0 ? (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Featured Blue Welcome & Search Card */}
        <View style={styles.heroCard}>
          <Text style={styles.welcomeTitle}>
            {t.home.welcomePrefix} {userProfile.firstName}!
          </Text>
          <Text style={styles.welcomeSub}>{t.home.readyToWork}</Text>

          <TouchableOpacity
            onPress={() => navigation.navigate('FindJobsTab')}
            activeOpacity={0.9}
            style={styles.searchBar}
          >
            <Search size={19} color={colors.primary.DEFAULT} />
            <Text style={styles.searchPlaceholder} numberOfLines={1}>
              {t.home.searchPlaceholder}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Quick Shortcuts Row */}
        <View style={styles.quickRow}>
          <TouchableOpacity
            onPress={() => navigation.navigate('SavedJobs')}
            activeOpacity={0.85}
            style={styles.quickCard}
          >
            <View style={[styles.quickIcon, styles.quickIconSaved]}>
              <Bookmark size={20} color={colors.primary.DEFAULT} />
            </View>
            <View style={styles.quickTextBlock}>
              <Text style={styles.quickCount}>{savedJobIds.length}</Text>
              <Text style={styles.quickLabel} numberOfLines={1}>
                {t.home.quickSaved}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.text.muted} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('MyApplications')}
            activeOpacity={0.85}
            style={styles.quickCard}
          >
            <View style={[styles.quickIcon, styles.quickIconApplied]}>
              <FileText size={20} color={colors.status.successText} />
            </View>
            <View style={styles.quickTextBlock}>
              <Text style={styles.quickCount}>{applications.length}</Text>
              <Text style={styles.quickLabel} numberOfLines={1}>
                {t.home.quickApplied}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.text.muted} />
          </TouchableOpacity>
        </View>

        {/* Job Categories Carousel */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t.home.categoriesTitle}</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('JobCategories')}
              style={styles.seeAllBtn}
            >
              <Text style={styles.seeAllText}>{t.common.seeAll}</Text>
              <ChevronRight size={16} color={colors.primary.DEFAULT} />
            </TouchableOpacity>
          </View>

          {tradeCategoriesLoading && tradeCategories.length === 0 ? (
            <ActivityIndicator
              size="small"
              color={colors.primary.DEFAULT}
              style={styles.categoriesLoader}
            />
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesScroll}
            >
              {tradeCategories.map(item => {
                const tradeLabel = item.trade_name || item.name;
                const mappedCat = tradeOptionToCategoryId(
                  tradeLabel,
                  item.trade_code,
                );
                return (
                  <TouchableOpacity
                    key={item.name}
                    onPress={() =>
                      navigation.navigate('FindJobsTab', {
                        initialTrade: item.name,
                        initialCategory: mappedCat,
                      })
                    }
                    activeOpacity={0.85}
                    style={styles.categoryCard}
                  >
                    <CategoryIcon
                      category={mappedCat}
                      tradeName={tradeLabel}
                      tradeCode={item.trade_code}
                      size={24}
                      boxSize={50}
                    />
                    <Text style={styles.categoryName} numberOfLines={2}>
                      {tradeLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Nearby Jobs Horizontal Carousel */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t.home.nearbyTitle}</Text>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('FindJobsTab', {
                  initialCity: userProfile.city,
                  initialSort: 'nearby',
                })
              }
              style={styles.seeAllBtn}
            >
              <Text style={styles.seeAllText}>{t.common.seeAll}</Text>
              <ChevronRight size={16} color={colors.primary.DEFAULT} />
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalJobs}
          >
            {nearbyJobs.map(job => (
              <JobCard
                key={job.id}
                job={job}
                compact
                onPress={() =>
                  navigation.navigate('JobDetails', { jobId: job.id })
                }
              />
            ))}
          </ScrollView>
        </View>

        {/* Recommended Jobs */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t.home.recommendedTitle}</Text>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('FindJobsTab', {
                  initialSort: 'salary',
                })
              }
              style={styles.seeAllBtn}
            >
              <Text style={styles.seeAllText}>{t.common.seeAll}</Text>
              <ChevronRight size={16} color={colors.primary.DEFAULT} />
            </TouchableOpacity>
          </View>

          <View style={styles.verticalJobs}>
            {recommendedJobs.slice(0, 3).map(job => (
              <JobCard
                key={job.id}
                job={job}
                onPress={() =>
                  navigation.navigate('JobDetails', { jobId: job.id })
                }
              />
            ))}
          </View>
        </View>

        {/* Recently Posted Jobs */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t.home.recentTitle}</Text>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('FindJobsTab', {
                  initialSort: 'newest',
                })
              }
              style={styles.seeAllBtn}
            >
              <Text style={styles.seeAllText}>{t.common.seeAll}</Text>
              <ChevronRight size={16} color={colors.primary.DEFAULT} />
            </TouchableOpacity>
          </View>

          <View style={styles.verticalJobs}>
            {recentJobs.slice(0, 4).map(job => (
              <JobCard
                key={job.id}
                job={job}
                onPress={() =>
                  navigation.navigate('JobDetails', { jobId: job.id })
                }
              />
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  topAppBar: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brandCol: {
    flex: 1,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandLogo: {
    height: 30,
    width: 110,
  },
  blueBadge: {
    backgroundColor: colors.primary.light,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.primary.soft,
  },
  blueBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: colors.primary.DEFAULT,
    letterSpacing: 0.4,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 1,
  },
  cityText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: 3,
    right: 3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.accent.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    color: colors.text.inverse,
    fontSize: 9,
    fontWeight: typography.fontWeight.bold,
  },
  scrollContent: {
    backgroundColor: colors.background.light,
    paddingBottom: spacing.xl,
  },
  heroCard: {
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md + 2,
    shadowColor: colors.primary.DEFAULT,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  welcomeTitle: {
    color: colors.text.inverse,
    fontSize: 22,
    fontWeight: typography.fontWeight.bold,
  },
  welcomeSub: {
    color: '#DBEAFE',
    fontSize: typography.fontSize.sm,
    marginTop: 4,
    marginBottom: 14,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    color: colors.text.muted,
    fontWeight: typography.fontWeight.medium,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
  },
  quickCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickIconSaved: {
    backgroundColor: '#EFF6FF',
  },
  quickIconApplied: {
    backgroundColor: '#ECFDF5',
  },
  quickTextBlock: {
    flex: 1,
  },
  quickCount: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  quickLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    fontWeight: typography.fontWeight.semibold,
  },
  section: {
    marginTop: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  categoriesScroll: {
    paddingHorizontal: spacing.md,
    gap: 10,
  },
  categoriesLoader: {
    marginLeft: spacing.md,
  },
  categoryCard: {
    width: 112,
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryName: {
    marginTop: 8,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    textAlign: 'center',
    lineHeight: 16,
  },
  horizontalJobs: {
    paddingHorizontal: spacing.md,
  },
  verticalJobs: {
    paddingHorizontal: spacing.md,
  },
});
