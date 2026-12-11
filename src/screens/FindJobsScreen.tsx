import React, { useEffect, useMemo, useState } from 'react';
import {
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
import { ArrowUpDown, Funnel, Search, X } from 'lucide-react-native';
import { MainStackParamList, MainTabParamList } from '@/navigation/types';
import { CityName, JobCategoryId, JobListing } from '@/types';
import { useApp } from '@/context/AppContext';
import { CITIES } from '@/data/mockData';
import { CATEGORY_LABELS, CITY_LABELS } from '@/i18n/translations';
import { tradeOptionToCategoryId } from '@/utils/tradeCategories';
import { JobCard } from '@/components/JobCard';
import { LanguageToggle } from '@/components/LanguageToggle';
import { borderRadius, colors, spacing, typography } from '@/theme';

type FindNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'FindJobsTab'>,
  NativeStackNavigationProp<MainStackParamList>
>;

type FindRouteProp = RouteProp<MainTabParamList, 'FindJobsTab'>;

type SalaryFilter = 0 | 15000 | 20000 | 25000;
type SortOption = 'newest' | 'salary' | 'nearby';

const getMonthlyEquivalent = (job: JobListing): number =>
  job.salaryPeriod === 'day' ? job.salaryMax * 26 : job.salaryMax;

export const FindJobsScreen: React.FC = () => {
  const navigation = useNavigation<FindNavProp>();
  const route = useRoute<FindRouteProp>();
  const { language, t, jobs, tradeCategories } = useApp();

  const [query, setQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('All');
  const [selectedTrade, setSelectedTrade] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<
    JobCategoryId | 'all'
  >('all');
  const [minSalary, setMinSalary] = useState<SalaryFilter>(0);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [showFilters, setShowFilters] = useState(true);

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

  const filteredJobs = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = jobs.filter(job => {
      if (selectedCity !== 'All' && job.city !== selectedCity) {
        return false;
      }
      if (selectedCategory !== 'all' && job.category !== selectedCategory) {
        return false;
      }
      if (minSalary > 0 && getMonthlyEquivalent(job) < minSalary) {
        return false;
      }
      if (q) {
        const haystack = [
          job.titleEn,
          job.titleHi,
          job.companyEn,
          job.companyHi,
          job.city,
          job.areaEn,
          job.areaHi,
          CATEGORY_LABELS.en[job.category],
          CATEGORY_LABELS.hi[job.category],
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) {
          return false;
        }
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'newest') {
      sorted.sort((a, b) => a.postedDaysAgo - b.postedDaysAgo);
    } else if (sortBy === 'salary') {
      sorted.sort((a, b) => getMonthlyEquivalent(b) - getMonthlyEquivalent(a));
    } else if (sortBy === 'nearby') {
      sorted.sort((a, b) => Number(b.isNearby) - Number(a.isNearby));
    }

    return sorted;
  }, [jobs, query, selectedCity, selectedCategory, minSalary, sortBy]);

  const hasActiveFilters =
    query.trim() !== '' ||
    selectedCity !== 'All' ||
    selectedTrade !== 'all' ||
    selectedCategory !== 'all' ||
    minSalary !== 0;

  const clearAllFilters = () => {
    setQuery('');
    setSelectedCity('All');
    setSelectedTrade('all');
    setSelectedCategory('all');
    setMinSalary(0);
    setSortBy('newest');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Clean White Header + Search */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.headerTitle}>{t.findJobs.title}</Text>
          <View style={styles.headerActions}>
            <LanguageToggle compactPill />
            <TouchableOpacity
              onPress={() => setShowFilters(s => !s)}
              activeOpacity={0.8}
              style={styles.filterToggleBtn}
            >
              <Funnel size={15} color={colors.primary.DEFAULT} />
              <Text style={styles.filterToggleText}>
                {t.findJobs.categoryLabel}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <Search size={19} color={colors.primary.DEFAULT} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t.findJobs.searchPlaceholder}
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
      >
        {/* Expandable Filter Panel */}
        {showFilters ? (
          <View style={styles.filterPanel}>
            {/* City Filter */}
            <Text style={styles.filterHeading}>{t.findJobs.cityLabel}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {(['All', ...CITIES] as const).map(city => {
                const active = selectedCity === city;
                return (
                  <TouchableOpacity
                    key={city}
                    onPress={() => setSelectedCity(city)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {CITY_LABELS[language][city as CityName | 'All'] || city}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Category Filter */}
            <Text style={[styles.filterHeading, styles.filterHeadingGap]}>
              {t.findJobs.categoryLabel}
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
                  {t.common.all}
                </Text>
              </TouchableOpacity>

              {tradeCategories.map(item => {
                const tradeLabel = item.trade_name || item.name;
                const mappedCat = tradeOptionToCategoryId(
                  tradeLabel,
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

            {/* Salary Filter */}
            <Text style={[styles.filterHeading, styles.filterHeadingGap]}>
              {t.findJobs.salaryLabel}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {(
                [
                  { value: 0, label: t.findJobs.salaryAll },
                  { value: 15000, label: t.findJobs.salary15k },
                  { value: 20000, label: t.findJobs.salary20k },
                  { value: 25000, label: t.findJobs.salary25k },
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
                <Text style={styles.filterHeading}>{t.findJobs.sortLabel}</Text>
              </View>
              <View style={styles.sortPills}>
                {(
                  [
                    { id: 'newest', label: t.findJobs.sortNewest },
                    { id: 'salary', label: t.findJobs.sortSalaryHigh },
                    { id: 'nearby', label: t.findJobs.sortNearby },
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
            {t.findJobs.showing} {filteredJobs.length} {t.findJobs.jobsFound}
          </Text>
          {hasActiveFilters ? (
            <TouchableOpacity onPress={clearAllFilters}>
              <Text style={styles.clearText}>{t.findJobs.clearFilters}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Job Results */}
        <View style={styles.resultsList}>
          {filteredJobs.length > 0 ? (
            filteredJobs.map(job => (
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
              <Search size={36} color={colors.text.muted} />
              <Text style={styles.emptyTitle}>{t.findJobs.emptyTitle}</Text>
              <Text style={styles.emptySub}>{t.findJobs.emptySub}</Text>
              <TouchableOpacity
                onPress={clearAllFilters}
                style={styles.emptyBtn}
              >
                <Text style={styles.emptyBtnText}>
                  {t.findJobs.clearFilters}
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
});
