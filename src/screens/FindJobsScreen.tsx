import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CompositeNavigationProp,
  RouteProp,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { ArrowUpDown, Funnel, MapPin, Navigation, Search, X } from 'lucide-react-native';
import { MainStackParamList, MainTabParamList } from '@/navigation/types';
import { JobCategoryId, JobListing } from '@/types';
import { useApp } from '@/context/AppContext';
import { useCitySearch } from '@/hooks/useCitySearch';
import { translateShift, translateTradeCode } from '@/localization';
import { tradeOptionToCategoryId } from '@/utils/tradeCategories';
import { JobCard } from '@/components/JobCard';
import { LanguageToggle } from '@/components/LanguageToggle';
import { SearchableDropdown } from '@/components/SearchableDropdown';
import { borderRadius, colors, spacing, typography } from '@/theme';

type FindNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'FindJobsTab'>,
  NativeStackNavigationProp<MainStackParamList>
>;

type FindRouteProp = RouteProp<MainTabParamList, 'FindJobsTab'>;

type SalaryFilter = 0 | 15000 | 20000 | 25000;
type SortOption = 'newest' | 'salary' | 'nearby';
type WorkTypeFilter = 'all' | 'Full-Time' | 'Contract' | 'Daily Wage';
type ShiftFilter = 'all' | 'Day Shift' | 'Night Shift' | 'Rotational';

const PAGE_SIZE = 20;

const getMonthlyEquivalent = (job: JobListing): number => {
  const maxVal = job.salaryMax || job.salaryMin;
  return job.salaryPeriod === 'day' ? maxVal * 26 : maxVal;
};

export const FindJobsScreen: React.FC = () => {
  const navigation = useNavigation<FindNavProp>();
  const route = useRoute<FindRouteProp>();
  const { t } = useTranslation(['jobs', 'onboarding', 'common']);
  const { userProfile, tradeCategories, refreshJobs } = useApp();
  const cityDropdown = useCitySearch(t('common:labels.all'));

  const [query, setQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('All');
  const [selectedTrade, setSelectedTrade] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<
    JobCategoryId | 'all'
  >('all');
  const [workType, setWorkType] = useState<WorkTypeFilter>('all');
  const [shiftFilter, setShiftFilter] = useState<ShiftFilter>('all');
  const [useGpsRadius, setUseGpsRadius] = useState(false);
  const [minSalary, setMinSalary] = useState<SalaryFilter>(0);
  const [matchExpectedPay, setMatchExpectedPay] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [showFilters, setShowFilters] = useState(true);

  const [serverJobs, setServerJobs] = useState<JobListing[]>([]);
  const [totalJobs, setTotalJobs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fetchSeqRef = useRef(0);

  useEffect(() => {
    if (route.params?.initialTrade !== undefined) {
      setSelectedTrade(route.params.initialTrade);
      setSelectedCategory(
        route.params.initialTrade === 'all'
          ? 'all'
          : tradeOptionToCategoryId(route.params.initialTrade),
      );
    } else if (route.params?.initialCategory !== undefined) {
      setSelectedCategory(route.params.initialCategory);
      if (route.params.initialCategory === 'all') {
        setSelectedTrade('all');
      }
    }
    if (route.params?.initialCity !== undefined) {
      setSelectedCity(route.params.initialCity);
    }
    if (route.params?.initialSort !== undefined) {
      setSortBy(route.params.initialSort);
    }
  }, [
    route.params?.initialTrade,
    route.params?.initialCategory,
    route.params?.initialCity,
    route.params?.initialSort,
  ]);

  const hasGpsCoords =
    userProfile.latitude != null && userProfile.longitude != null;

  const loadJobsPage = useCallback(
    async (offset: number, append: boolean) => {
      const seq = ++fetchSeqRef.current;
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setErrorMsg(null);

      try {
        const res = await refreshJobs({
          trade: selectedTrade !== 'all' ? selectedTrade : undefined,
          work_type: workType !== 'all' ? workType : undefined,
          shift: shiftFilter !== 'all' ? shiftFilter : undefined,
          city: selectedCity !== 'All' ? selectedCity : undefined,
          lat:
            useGpsRadius && hasGpsCoords
              ? userProfile.latitude ?? undefined
              : undefined,
          lng:
            useGpsRadius && hasGpsCoords
              ? userProfile.longitude ?? undefined
              : undefined,
          radius_km:
            useGpsRadius && hasGpsCoords
              ? userProfile.maxTravelKm || 25
              : undefined,
          search: query.trim() || undefined,
          limit: PAGE_SIZE,
          offset,
        });
        if (fetchSeqRef.current !== seq) return;
        setTotalJobs(res.total);
        setServerJobs(prev => (append ? [...prev, ...res.items] : res.items));
      } catch (err) {
        if (fetchSeqRef.current === seq) {
          setErrorMsg(
            err instanceof Error ? err.message : t('common:errors.generic'),
          );
        }
      } finally {
        if (fetchSeqRef.current === seq) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [
      hasGpsCoords,
      query,
      refreshJobs,
      selectedCity,
      selectedTrade,
      shiftFilter,
      t,
      useGpsRadius,
      userProfile.latitude,
      userProfile.longitude,
      userProfile.maxTravelKm,
      workType,
    ],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadJobsPage(0, false);
    }, 220);
    return () => clearTimeout(timer);
  }, [loadJobsPage]);

  const expectedMonthlyPay = useMemo(
    () =>
      userProfile.expectedSalary > 0
        ? userProfile.expectedPayUnit === 'Per Day'
          ? userProfile.expectedSalary * 26
          : userProfile.expectedSalary
        : 0,
    [userProfile.expectedPayUnit, userProfile.expectedSalary],
  );

  const filteredJobs = useMemo(() => {
    const list = serverJobs.filter(job => {
      const monthly = getMonthlyEquivalent(job);
      if (minSalary > 0 && monthly < minSalary) {
        return false;
      }
      if (matchExpectedPay && expectedMonthlyPay > 0 && monthly < expectedMonthlyPay) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'newest') {
      sorted.sort((a, b) => a.postedDaysAgo - b.postedDaysAgo);
    } else if (sortBy === 'salary') {
      sorted.sort((a, b) => getMonthlyEquivalent(b) - getMonthlyEquivalent(a));
    } else if (sortBy === 'nearby') {
      sorted.sort((a, b) => {
        if (a.distanceKm != null && b.distanceKm != null) {
          return a.distanceKm - b.distanceKm;
        }
        return Number(b.isNearby) - Number(a.isNearby);
      });
    }

    return sorted;
  }, [serverJobs, minSalary, matchExpectedPay, expectedMonthlyPay, sortBy]);

  const hasActiveFilters =
    query.trim() !== '' ||
    selectedCity !== 'All' ||
    selectedTrade !== 'all' ||
    selectedCategory !== 'all' ||
    workType !== 'all' ||
    shiftFilter !== 'all' ||
    useGpsRadius ||
    minSalary !== 0 ||
    matchExpectedPay;

  const clearAllFilters = () => {
    setQuery('');
    setSelectedCity('All');
    setSelectedTrade('all');
    setSelectedCategory('all');
    setWorkType('all');
    setShiftFilter('all');
    setUseGpsRadius(false);
    setMinSalary(0);
    setMatchExpectedPay(false);
    setSortBy('newest');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Clean White Header + Search */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.headerTitle}>{t('jobs:findJobs.title')}</Text>
          <View style={styles.headerActions}>
            <LanguageToggle compactPill />
            <TouchableOpacity
              onPress={() => setShowFilters(s => !s)}
              activeOpacity={0.8}
              style={styles.filterToggleBtn}
            >
              <Funnel size={15} color={colors.primary.DEFAULT} />
              <Text style={styles.filterToggleText}>
                {t('common:actions.filter')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <Search size={19} color={colors.primary.DEFAULT} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('jobs:findJobs.searchPh')}
            placeholderTextColor={colors.text.muted}
            multiline={false}
            numberOfLines={1}
            style={styles.searchInput}
          />
          {query ? (
            <TouchableOpacity onPress={() => setQuery('')}>
              <X size={18} color={colors.text.muted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={loading && serverJobs.length > 0}
            onRefresh={() => loadJobsPage(0, false)}
            colors={[colors.primary.DEFAULT]}
          />
        }
      >
        {/* Expandable Filter Panel */}
        {showFilters ? (
          <View style={styles.filterPanel}>
            {/* City Filter (searchable dropdown from get_cities API) */}
            <Text style={styles.filterHeading}>{t('jobs:findJobs.filterCity')}</Text>
            <SearchableDropdown
              value={selectedCity}
              options={cityDropdown.options}
              onSelect={val => setSelectedCity(val)}
              onSearchChange={cityDropdown.onSearchChange}
              loading={cityDropdown.loading}
              placeholder={t('common:labels.all')}
              searchPlaceholder={t('onboarding:searchCityPh')}
              modalTitle={t('jobs:findJobs.filterCity')}
              leftIcon={<MapPin size={16} color={colors.primary.DEFAULT} />}
              allowClear={selectedCity !== 'All'}
              onClear={() => setSelectedCity('All')}
              containerStyle={styles.cityDropdownWrap}
            />

            {/* Category Filter */}
            <Text style={[styles.filterHeading, styles.filterHeadingGap]}>
              {t('jobs:findJobs.filterCategory')}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              <TouchableOpacity
                onPress={() => {
                  setSelectedTrade('all');
                  setSelectedCategory('all');
                }}
                style={[
                  styles.chip,
                  selectedTrade === 'all' &&
                    selectedCategory === 'all' &&
                    styles.chipActive,
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    selectedTrade === 'all' &&
                      selectedCategory === 'all' &&
                      styles.chipTextActive,
                  ]}
                >
                  {t('common:labels.all')}
                </Text>
              </TouchableOpacity>

              {tradeCategories.map(item => {
                const rawTradeLabel = item.trade_name || item.name;
                const tradeLabel = translateTradeCode(
                  item.trade_code || item.name,
                  rawTradeLabel,
                );
                const mappedCat = tradeOptionToCategoryId(
                  rawTradeLabel,
                  item.trade_code,
                );
                const active =
                  selectedTrade === item.name ||
                  (selectedTrade === 'all' && selectedCategory === mappedCat);
                return (
                  <TouchableOpacity
                    key={item.name}
                    onPress={() => {
                      setSelectedTrade(item.name);
                      setSelectedCategory(mappedCat);
                    }}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {tradeLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Work Type Filter (PDF 5.1) */}
            <Text style={[styles.filterHeading, styles.filterHeadingGap]}>
              {t('jobs:details.workTypeLabel')}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {(
                [
                  { value: 'all', label: t('common:labels.all') },
                  { value: 'Full-Time', label: t('jobs:findJobs.workTypeFullTime') },
                  { value: 'Contract', label: t('jobs:findJobs.workTypeContract') },
                  { value: 'Daily Wage', label: t('jobs:findJobs.workTypeDailyWage') },
                ] as const
              ).map(opt => {
                const active = workType === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => setWorkType(opt.value)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Shift Filter (PDF 5.1) */}
            <Text style={[styles.filterHeading, styles.filterHeadingGap]}>
              {t('jobs:findJobs.filterShift')}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {(
                [
                  { value: 'all', label: t('common:labels.all') },
                  { value: 'Day Shift', label: translateShift('Day Shift') },
                  { value: 'Night Shift', label: translateShift('Night Shift') },
                  { value: 'Rotational', label: translateShift('Rotational Shift') },
                ] as const
              ).map(opt => {
                const active = shiftFilter === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => setShiftFilter(opt.value)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              {hasGpsCoords ? (
                <TouchableOpacity
                  onPress={() => setUseGpsRadius(v => !v)}
                  style={[
                    styles.chip,
                    styles.gpsChip,
                    useGpsRadius && styles.chipActive,
                  ]}
                >
                  <Navigation
                    size={12}
                    color={
                      useGpsRadius ? colors.text.inverse : colors.primary.DEFAULT
                    }
                  />
                  <Text
                    style={[
                      styles.chipText,
                      useGpsRadius && styles.chipTextActive,
                    ]}
                  >
                    {t('jobs:findJobs.withinKm', { km: userProfile.maxTravelKm || 25 })}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </ScrollView>

            {/* Salary Filter */}
            <Text style={[styles.filterHeading, styles.filterHeadingGap]}>
              {t('jobs:findJobs.salaryLabel')}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {expectedMonthlyPay > 0 ? (
                <TouchableOpacity
                  onPress={() => setMatchExpectedPay(v => !v)}
                  style={[styles.chip, matchExpectedPay && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      matchExpectedPay && styles.chipTextActive,
                    ]}
                  >
                    {t('jobs:findJobs.matchMyPayChip', {
                      amount: expectedMonthlyPay.toLocaleString('en-IN'),
                    })}
                  </Text>
                </TouchableOpacity>
              ) : null}
              {(
                [
                  { value: 0, label: t('jobs:findJobs.salaryAll') },
                  { value: 15000, label: t('jobs:findJobs.salary15k') },
                  { value: 20000, label: t('jobs:findJobs.salary20k') },
                  { value: 25000, label: t('jobs:findJobs.salary25k') },
                ] as const
              ).map(opt => {
                const active = minSalary === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => setMinSalary(opt.value)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Sort Options */}
            <View style={styles.sortRow}>
              <View style={styles.sortLabelWrap}>
                <ArrowUpDown size={14} color={colors.text.secondary} />
                <Text style={styles.filterHeading}>{t('jobs:findJobs.sortLabel')}</Text>
              </View>
              <View style={styles.sortPills}>
                {(
                  [
                    { id: 'newest', label: t('jobs:findJobs.sortNewest') },
                    { id: 'salary', label: t('jobs:findJobs.sortSalaryHigh') },
                    { id: 'nearby', label: t('jobs:findJobs.sortNearby') },
                  ] as const
                ).map(opt => {
                  const active = sortBy === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      onPress={() => setSortBy(opt.id)}
                      style={[styles.sortChip, active && styles.sortChipActive]}
                    >
                      <Text
                        style={[
                          styles.sortChipText,
                          active && styles.sortChipTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        ) : null}

        {/* Results Count Bar */}
        <View style={styles.countBar}>
          <Text style={styles.countText}>
            {t('jobs:findJobs.showing')} {filteredJobs.length}
            {totalJobs > filteredJobs.length ? ` / ${totalJobs}` : ''}{' '}
            {t('jobs:findJobs.jobsFound')}
          </Text>
          {hasActiveFilters ? (
            <TouchableOpacity onPress={clearAllFilters}>
              <Text style={styles.clearText}>{t('jobs:findJobs.clearFilters')}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {errorMsg ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {/* Job Results */}
        <View style={styles.resultsList}>
          {loading && filteredJobs.length === 0 ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
            </View>
          ) : filteredJobs.length > 0 ? (
            <>
              {filteredJobs.map(job => (
                <JobCard
                  key={job.id}
                  job={job}
                  onPress={() =>
                    navigation.navigate('JobDetails', { jobId: job.id })
                  }
                />
              ))}
              {serverJobs.length < totalJobs ? (
                <TouchableOpacity
                  onPress={() => loadJobsPage(serverJobs.length, true)}
                  disabled={loadingMore}
                  style={styles.loadMoreBtn}
                >
                  {loadingMore ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.primary.DEFAULT}
                    />
                  ) : (
                    <Text style={styles.loadMoreText}>{t('jobs:findJobs.loadMoreBtn')}</Text>
                  )}
                </TouchableOpacity>
              ) : null}
            </>
          ) : (
            <View style={styles.emptyBox}>
              <Search size={36} color={colors.text.muted} />
              <Text style={styles.emptyTitle}>{t('jobs:findJobs.emptyTitle')}</Text>
              <Text style={styles.emptySub}>{t('jobs:findJobs.emptySubtitle')}</Text>
              <TouchableOpacity
                onPress={clearAllFilters}
                style={styles.emptyBtn}
              >
                <Text style={styles.emptyBtnText}>
                  {t('jobs:findJobs.clearFilters')}
                </Text>
              </TouchableOpacity>
            </View>
          )}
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
  header: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    color: colors.text.primary,
    fontSize: 21,
    fontWeight: typography.fontWeight.bold,
  },
  filterToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary.light,
    borderWidth: 1,
    borderColor: colors.primary.soft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
  },
  filterToggleText: {
    color: colors.primary.DEFAULT,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 14,
    paddingVertical: 3,
  },
  searchInput: {
    flex: 1,
    height: 42,
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.primary,
    paddingVertical: 0,
    textAlignVertical: 'center',
  },
  scrollContent: {
    backgroundColor: colors.background.light,
    paddingBottom: spacing.xl,
    minHeight: '100%',
  },
  filterPanel: {
    backgroundColor: colors.surface,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterHeading: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    paddingHorizontal: spacing.md,
    marginBottom: 8,
  },
  filterHeadingGap: {
    marginTop: 12,
  },
  cityDropdownWrap: {
    paddingHorizontal: spacing.md,
  },
  chipsRow: {
    paddingHorizontal: spacing.md,
    gap: 8,
  },
  chip: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
  },
  chipActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  chipText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
  },
  chipTextActive: {
    color: colors.text.inverse,
  },
  sortRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingHorizontal: spacing.md,
  },
  sortLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  sortPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sortChip: {
    backgroundColor: colors.primary.light,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: borderRadius.xl,
  },
  sortChipActive: {
    backgroundColor: colors.primary.DEFAULT,
  },
  sortChipText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  sortChipTextActive: {
    color: colors.text.inverse,
  },
  countBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  countText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  clearText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  resultsList: {
    paddingHorizontal: spacing.md,
  },
  emptyBox: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.sm,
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
    marginBottom: spacing.md,
  },
  emptyBtn: {
    backgroundColor: colors.primary.DEFAULT,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: borderRadius.xl,
  },
  emptyBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },
  gpsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  errorBanner: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.status.dangerBg,
    borderColor: colors.status.dangerBorder,
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    padding: 10,
  },
  errorText: {
    color: colors.status.dangerText,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  loadMoreBtn: {
    marginTop: 4,
    marginBottom: 8,
    backgroundColor: colors.primary.light,
    borderColor: colors.primary.soft,
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    paddingVertical: 12,
    alignItems: 'center',
  },
  loadMoreText: {
    color: colors.primary.DEFAULT,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
  },
});
