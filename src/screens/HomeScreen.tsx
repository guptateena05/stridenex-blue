import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Bookmark,
  Briefcase,
  ChevronDown,
  ChevronRight,
  FileText,
  IndianRupee,
  MapPin,
  Navigation,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react-native';
import Logo from '@/assets/images/Logo.png';
import { MainStackParamList, MainTabParamList } from '@/navigation/types';
import { LocationMode } from '@/types';
import { useApp } from '@/context/AppContext';
import { useCitySearch } from '@/hooks/useCitySearch';
import {
  translateAvailability,
  translateTradeCode,
} from '@/localization';
import {
  detectCurrentCoordinates,
  isDefaultEmulatorCoords,
  reverseGeocodeCoordinates,
} from '@/utils/geolocation';
import { useResolvedGpsLabel } from '@/hooks/useResolvedGpsLabel';
import { tradeOptionToCategoryId } from '@/utils/tradeCategories';
import { AppAlert } from '@/utils/appAlert';
import { CategoryIcon } from '@/components/CategoryIcon';
import { AuthorizedImage } from '@/components/AuthorizedImage';
import { CustomAlertHost } from '@/components/CustomAlertHost';
import { JobCard } from '@/components/JobCard';
import { LanguageToggle } from '@/components/LanguageToggle';
import { SearchableDropdown } from '@/components/SearchableDropdown';
import {
  BannerVariant,
  CircularProgressRing,
  GradientSurface,
  InteractiveScaleCard,
  PulseStatusDot,
  SpotlightVectorArtwork,
} from '@/components/VisualKit';
import { borderRadius, colors, spacing, typography } from '@/theme';

type HomeNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'HomeTab'>,
  NativeStackNavigationProp<MainStackParamList>
>;

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavProp>();
  const { t } = useTranslation(['home', 'jobs', 'onboarding', 'profile', 'common']);
  const {
    authTokenHeader,
    userProfile,
    tradeCategories,
    tradeCategoriesLoading,
    jobs,
    jobsLoading,
    recommendedJobs,
    dashboard,
    dashboardLoading,
    savedJobIds,
    applications,
    unreadCount,
    saveRemoteLocation,
    toggleAvailabilityStatus,
    refreshDashboard,
    refreshRecommendedJobs,
    refreshJobs,
    refreshNotifications,
    refreshApplications,
    refreshDirectRequests,
    refreshMyWork,
  } = useApp();
  const cityDropdown = useCitySearch();

  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [locationMode, setLocationMode] = useState<LocationMode>(
    userProfile.locationMode || 'Manual City',
  );
  const [selectedCity, setSelectedCity] = useState(userProfile.city || '');
  const [latitude, setLatitude] = useState(
    userProfile.latitude != null ? String(userProfile.latitude) : '',
  );
  const [longitude, setLongitude] = useState(
    userProfile.longitude != null ? String(userProfile.longitude) : '',
  );
  const [detectedPlaceLabel, setDetectedPlaceLabel] = useState('');

  const gpsLabel = useResolvedGpsLabel(
    userProfile.locationMode,
    userProfile.latitude,
    userProfile.longitude,
    userProfile.areaLocality,
  );

  const openCityModal = () => {
    setLocationMode(userProfile.locationMode || 'Manual City');
    setSelectedCity(userProfile.city || '');
    setLatitude(
      userProfile.latitude != null ? String(userProfile.latitude) : '',
    );
    setLongitude(
      userProfile.longitude != null ? String(userProfile.longitude) : '',
    );
    setDetectedPlaceLabel(
      userProfile.locationMode === 'GPS Auto-Detect' ? gpsLabel || '' : '',
    );
    setCityModalOpen(true);
  };

  const handleDetectGps = async () => {
    setDetectingGps(true);
    try {
      const coords = await detectCurrentCoordinates();
      setLatitude(coords.latitude.toFixed(6));
      setLongitude(coords.longitude.toFixed(6));
      const place = await reverseGeocodeCoordinates(
        coords.latitude,
        coords.longitude,
      );
      setDetectedPlaceLabel(place?.displayLabel || '');
    } catch (err) {
      AppAlert.alert(
        t('onboarding:gpsMode'),
        err instanceof Error ? err.message : t('onboarding:gpsFallbackMsg'),
      );
    } finally {
      setDetectingGps(false);
    }
  };

  const handleSaveCityModal = async () => {
    setSavingLocation(true);
    try {
      if (locationMode === 'GPS Auto-Detect') {
        const latNum = parseFloat(latitude);
        const lngNum = parseFloat(longitude);
        if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
          AppAlert.alert(t('onboarding:gpsMode'), t('onboarding:gpsFallbackMsg'));
          setSavingLocation(false);
          return;
        }
        await saveRemoteLocation({
          location_mode: 'GPS Auto-Detect',
          latitude: latNum,
          longitude: lngNum,
          area_locality: detectedPlaceLabel.trim() || undefined,
          max_travel_km: userProfile.maxTravelKm || 25,
        });
      } else {
        if (!selectedCity.trim()) {
          AppAlert.alert(t('onboarding:manualMode'), t('onboarding:searchCityLabel'));
          setSavingLocation(false);
          return;
        }
        await saveRemoteLocation({
          location_mode: 'Manual City',
          city: selectedCity.trim(),
          max_travel_km: userProfile.maxTravelKm || 25,
        });
      }
      setCityModalOpen(false);
    } catch (err) {
      AppAlert.alert(
        t('onboarding:manualMode'),
        err instanceof Error ? err.message : t('common:errors.generic'),
      );
    } finally {
      setSavingLocation(false);
    }
  };

  const handleToggleAvailability = async () => {
    setTogglingAvailability(true);
    try {
      await toggleAvailabilityStatus();
    } catch (err) {
      AppAlert.alert(
        t('profile:sections.availability'),
        err instanceof Error ? err.message : t('common:errors.generic'),
      );
    } finally {
      setTogglingAvailability(false);
    }
  };

  const [refreshing, setRefreshing] = useState(false);

  const buildHomeJobsParams = useCallback(
    () =>
      userProfile.locationMode === 'GPS Auto-Detect' &&
      userProfile.latitude != null &&
      userProfile.longitude != null
        ? {
            limit: 20,
            offset: 0,
            lat: userProfile.latitude,
            lng: userProfile.longitude,
            radius_km: userProfile.maxTravelKm || 25,
          }
        : { limit: 20, offset: 0 },
    [
      userProfile.latitude,
      userProfile.locationMode,
      userProfile.longitude,
      userProfile.maxTravelKm,
    ],
  );

  React.useEffect(() => {
    if (
      userProfile.locationMode === 'GPS Auto-Detect' &&
      userProfile.latitude != null &&
      userProfile.longitude != null
    ) {
      refreshJobs(buildHomeJobsParams()).catch(() => {});
    }
  }, [
    buildHomeJobsParams,
    refreshJobs,
    userProfile.latitude,
    userProfile.locationMode,
    userProfile.longitude,
    userProfile.maxTravelKm,
  ]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.allSettled([
        refreshDashboard(),
        refreshRecommendedJobs(10),
        refreshJobs(buildHomeJobsParams()),
        refreshNotifications(),
        refreshApplications('All'),
        refreshDirectRequests(),
        refreshMyWork(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [
    buildHomeJobsParams,
    refreshApplications,
    refreshDashboard,
    refreshDirectRequests,
    refreshJobs,
    refreshMyWork,
    refreshNotifications,
    refreshRecommendedJobs,
  ]);

  const nearbyJobs = useMemo(
    () =>
      jobs.filter(j => {
        if (userProfile.locationMode === 'GPS Auto-Detect') {
          const maxKm = userProfile.maxTravelKm || 25;
          return j.distanceKm != null && j.distanceKm <= maxKm;
        }
        return (
          j.isNearby ||
          (Boolean(userProfile.city) &&
            j.city.toLowerCase() === userProfile.city.toLowerCase())
        );
      }),
    [jobs, userProfile.city, userProfile.locationMode, userProfile.maxTravelKm],
  );

  const recentJobs = useMemo(
    () =>
      [...jobs].sort((a, b) => a.postedDaysAgo - b.postedDaysAgo).slice(0, 6),
    [jobs],
  );

  const kpis = dashboard?.kpis;
  const pendingRequests = dashboard?.pending_requests || [];
  const activeAppsCount = kpis?.active_applications ?? applications.length;
  const matchingJobsCount = kpis?.matching_jobs ?? jobs.length;
  const pendingOffersCount = kpis?.pending_offers ?? 0;

  const cityLabel =
    gpsLabel ||
    dashboard?.worker?.city ||
    userProfile.city ||
    t('onboarding:manualMode');
  const isAvailable = userProfile.availabilityStatus === 'Available for Work';
  const initials =
    `${userProfile.firstName.charAt(0)}${userProfile.lastName.charAt(0)}`.toUpperCase() ||
    'U';

  const { width: screenWidth } = useWindowDimensions();
  const spotlightWidth = Math.max(280, screenWidth - spacing.md * 2);
  const spotlightScrollRef = useRef<ScrollView>(null);
  const [spotlightIndex, setSpotlightIndex] = useState(0);

  const profileCompleteness = useMemo(() => {
    const checks = [
      Boolean(userProfile.firstName?.trim()),
      Boolean(userProfile.primaryTrade?.trim()),
      Boolean(userProfile.city?.trim() || gpsLabel),
      Boolean(userProfile.expectedSalary > 0),
      Boolean(userProfile.skills && userProfile.skills.length > 0),
      Boolean(userProfile.documents && userProfile.documents.length > 0),
      Boolean(userProfile.profilePhoto),
    ];
    return Math.round(
      (checks.filter(Boolean).length / checks.length) * 100,
    );
  }, [
    gpsLabel,
    userProfile.city,
    userProfile.documents,
    userProfile.expectedSalary,
    userProfile.firstName,
    userProfile.primaryTrade,
    userProfile.profilePhoto,
    userProfile.skills,
  ]);

  const spotlightSlides = useMemo(
    () => [
      {
        id: 'trust',
        variant: 'blue' as BannerVariant,
        art: 'verified' as const,
        title: t('home:carousel.trustTitle'),
        subtitle: t('home:carousel.trustSub'),
        cta: t('home:carousel.trustCta'),
        onPress: () => navigation.navigate('FindJobsTab'),
      },
      {
        id: 'nearby',
        variant: 'emerald' as BannerVariant,
        art: 'nearby' as const,
        title: t('home:carousel.nearbyTitle'),
        subtitle: t('home:carousel.nearbySub', { city: cityLabel }),
        cta: t('home:carousel.nearbyCta'),
        onPress: () =>
          navigation.navigate('FindJobsTab', {
            initialCity: userProfile.city,
            initialSort: 'nearby',
          }),
      },
      {
        id: 'profile',
        variant: 'violet' as BannerVariant,
        art: 'profile' as const,
        title: t('home:carousel.profileTitle', { percent: profileCompleteness }),
        subtitle: t('home:carousel.profileSub'),
        cta: t('home:carousel.profileCta'),
        progressPercent: profileCompleteness,
        onPress: () => navigation.navigate('EditProfile'),
      },
      {
        id: 'salary',
        variant: 'amber' as BannerVariant,
        art: 'salary' as const,
        title: t('home:carousel.salaryTitle'),
        subtitle: t('home:carousel.salarySub'),
        cta: t('home:carousel.salaryCta'),
        onPress: () =>
          navigation.navigate('FindJobsTab', {
            initialSort: 'salary',
          }),
      },
    ],
    [cityLabel, navigation, profileCompleteness, t, userProfile.city],
  );

  const handleSpotlightScroll = (
    e: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    const x = e.nativeEvent.contentOffset.x;
    const step = spotlightWidth + 12;
    const idx = Math.round(x / step);
    if (idx >= 0 && idx < spotlightSlides.length && idx !== spotlightIndex) {
      setSpotlightIndex(idx);
    }
  };

  const jumpToSlide = (idx: number) => {
    setSpotlightIndex(idx);
    spotlightScrollRef.current?.scrollTo({
      x: idx * (spotlightWidth + 12),
      animated: true,
    });
  };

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
          <TouchableOpacity
            onPress={openCityModal}
            activeOpacity={0.75}
            style={styles.cityRow}
          >
            <MapPin size={11} color={colors.primary.DEFAULT} />
            <Text style={styles.cityText} numberOfLines={1}>
              {cityLabel}
            </Text>
            <ChevronDown size={12} color={colors.primary.DEFAULT} />
          </TouchableOpacity>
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing || dashboardLoading}
            onRefresh={handleRefresh}
            colors={[colors.primary.DEFAULT]}
          />
        }
      >
        {/* Featured Gradient Welcome & Search Card */}
        <GradientSurface variant="blue" style={styles.heroCard}>
          <View style={styles.heroHeaderRow}>
            <TouchableOpacity
              onPress={() => navigation.navigate('ProfileTab')}
              activeOpacity={0.85}
              style={styles.heroAvatarBox}
              accessibilityLabel={t('home:quickActions.profile')}
            >
              <AuthorizedImage
                uri={userProfile.profilePhoto}
                authHeader={authTokenHeader}
                style={styles.heroAvatarImage}
                resizeMode="cover"
                fallback={<Text style={styles.heroAvatarText}>{initials}</Text>}
              />
            </TouchableOpacity>
            <View style={styles.heroTitleCol}>
              <Text style={styles.welcomeTitle} numberOfLines={1}>
                {t('home:greeting', { name: userProfile.firstName })}
              </Text>
              <Text style={styles.welcomeSub} numberOfLines={2}>
                {userProfile.headline || t('home:readyToWork')}
              </Text>
              <TouchableOpacity
                onPress={handleToggleAvailability}
                disabled={togglingAvailability}
                activeOpacity={0.85}
                style={[
                  styles.availPill,
                  isAvailable ? styles.availPillOnline : styles.availPillBusy,
                ]}
              >
                {togglingAvailability ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <PulseStatusDot active={isAvailable} />
                )}
                <Text style={styles.availPillText} numberOfLines={1}>
                  {translateAvailability(userProfile.availabilityStatus)}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <InteractiveScaleCard
            onPress={() => navigation.navigate('FindJobsTab')}
            style={styles.searchBar}
          >
            <Search size={19} color={colors.primary.DEFAULT} />
            <Text style={styles.searchPlaceholder} numberOfLines={1}>
              {t('home:searchBarPh')}
            </Text>
            <View style={styles.searchActionCircle}>
              <ArrowRight size={15} color={colors.text.inverse} />
            </View>
          </InteractiveScaleCard>
        </GradientSurface>

        {/* Trust Highlights Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.trustStripScroll}
        >
          <View style={styles.trustPill}>
            <ShieldCheck size={14} color={colors.status.successText} />
            <Text style={styles.trustPillText}>
              {t('home:trustStrip.verified')}
            </Text>
          </View>
          <View style={styles.trustPill}>
            <BadgeCheck size={14} color={colors.primary.DEFAULT} />
            <Text style={styles.trustPillText}>
              {t('home:trustStrip.freeApply')}
            </Text>
          </View>
          <View style={styles.trustPill}>
            <Sparkles size={14} color={colors.accent.DEFAULT} />
            <Text style={styles.trustPillText}>
              {t('home:trustStrip.directCalls')}
            </Text>
          </View>
        </ScrollView>

        {/* Interactive Spotlight Carousel (Internshala / WorkIndia Style) */}
        <View style={styles.carouselSection}>
          <ScrollView
            ref={spotlightScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={spotlightWidth + 12}
            decelerationRate="fast"
            onMomentumScrollEnd={handleSpotlightScroll}
            onScrollEndDrag={handleSpotlightScroll}
            contentContainerStyle={styles.carouselScrollContent}
          >
            {spotlightSlides.map(slide => (
              <InteractiveScaleCard
                key={slide.id}
                onPress={slide.onPress}
                style={{ width: spotlightWidth, marginRight: 12 }}
              >
                <GradientSurface
                  variant={slide.variant}
                  style={styles.spotlightCard}
                >
                  <View style={styles.spotlightTextCol}>
                    <Text style={styles.spotlightTitle} numberOfLines={2}>
                      {slide.title}
                    </Text>
                    <Text style={styles.spotlightSub} numberOfLines={2}>
                      {slide.subtitle}
                    </Text>
                    <View style={styles.spotlightCtaPill}>
                      <Text style={styles.spotlightCtaText}>{slide.cta}</Text>
                      <ArrowRight size={13} color={colors.text.primary} />
                    </View>
                  </View>
                  <View style={styles.spotlightArtCol}>
                    {typeof slide.progressPercent === 'number' ? (
                      <CircularProgressRing
                        percent={slide.progressPercent}
                        size={64}
                        strokeWidth={6}
                        fillColor="#FFFFFF"
                        trackColor="rgba(255,255,255,0.28)"
                      />
                    ) : (
                      <SpotlightVectorArtwork kind={slide.art} size={66} />
                    )}
                  </View>
                </GradientSurface>
              </InteractiveScaleCard>
            ))}
          </ScrollView>

          <View style={styles.carouselDotsRow}>
            {spotlightSlides.map((slide, idx) => {
              const active = idx === spotlightIndex;
              return (
                <TouchableOpacity
                  key={slide.id}
                  onPress={() => jumpToSlide(idx)}
                  hitSlop={8}
                  style={[
                    styles.carouselDot,
                    active && styles.carouselDotActive,
                  ]}
                />
              );
            })}
          </View>
        </View>

        {/* Quick Shortcuts Row */}
        <View style={styles.quickRow}>
          <InteractiveScaleCard
            onPress={() => navigation.navigate('SavedJobs')}
            style={styles.quickCardWrap}
          >
            <View style={styles.quickCard}>
              <View style={[styles.quickIcon, styles.quickIconSaved]}>
                <Bookmark size={20} color={colors.primary.DEFAULT} />
              </View>
              <View style={styles.quickTextBlock}>
                <Text style={styles.quickCount}>{savedJobIds.length}</Text>
                <Text style={styles.quickLabel} numberOfLines={1}>
                  {t('home:quickStats.saved')}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.text.muted} />
            </View>
          </InteractiveScaleCard>

          <InteractiveScaleCard
            onPress={() => navigation.navigate('MyApplications')}
            style={styles.quickCardWrap}
          >
            <View style={styles.quickCard}>
              <View style={[styles.quickIcon, styles.quickIconApplied]}>
                <FileText size={20} color={colors.status.successText} />
              </View>
              <View style={styles.quickTextBlock}>
                <Text style={styles.quickCount}>{activeAppsCount}</Text>
                <Text style={styles.quickLabel} numberOfLines={1}>
                  {t('home:quickStats.applied')}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.text.muted} />
            </View>
          </InteractiveScaleCard>
        </View>

        {/* Phase 2 Dashboard KPIs Strip (PDF 5.5) */}
        <View style={styles.kpiStrip}>
          <TouchableOpacity
            onPress={() => navigation.navigate('FindJobsTab')}
            activeOpacity={0.85}
            style={styles.kpiChip}
          >
            <View style={styles.kpiTopRow}>
              <View style={[styles.kpiMiniIcon, styles.kpiMiniBlue]}>
                <Briefcase size={12} color={colors.primary.DEFAULT} />
              </View>
              <Text style={styles.kpiValue}>{matchingJobsCount}</Text>
            </View>
            <Text style={styles.kpiLabel} numberOfLines={1}>
              {t('home:quickStats.matchingJobs')}
            </Text>
          </TouchableOpacity>
          <View style={styles.kpiDivider} />
          <TouchableOpacity
            onPress={() =>
              navigation.navigate('WorkTab', { initialStage: 'offers' })
            }
            activeOpacity={0.85}
            style={styles.kpiChip}
          >
            <View style={styles.kpiTopRow}>
              <View style={[styles.kpiMiniIcon, styles.kpiMiniAmber]}>
                <IndianRupee size={12} color={colors.status.warningText} />
              </View>
              <Text style={styles.kpiValue}>{pendingOffersCount}</Text>
            </View>
            <Text style={styles.kpiLabel} numberOfLines={1}>
              {t('home:quickStats.pendingOffers')}
            </Text>
          </TouchableOpacity>
          <View style={styles.kpiDivider} />
          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications')}
            activeOpacity={0.85}
            style={styles.kpiChip}
          >
            <View style={styles.kpiTopRow}>
              <View style={[styles.kpiMiniIcon, styles.kpiMiniOrange]}>
                <Bell size={12} color={colors.accent.DEFAULT} />
              </View>
              <Text style={styles.kpiValue}>{unreadCount}</Text>
            </View>
            <Text style={styles.kpiLabel} numberOfLines={1}>
              {t('home:quickStats.unreadAlerts')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Pending Direct Requests (PDF 5.5) */}
        {pendingRequests.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('home:quickStats.pendingOffers')}</Text>
            </View>
            <View style={styles.verticalJobs}>
              {pendingRequests.slice(0, 2).map((req, idx) => (
                <TouchableOpacity
                  key={req.name || idx}
                  onPress={() =>
                    navigation.navigate('WorkTab', { initialStage: 'offers' })
                  }
                  activeOpacity={0.85}
                  style={styles.pendingReqCard}
                >
                  <Text style={styles.pendingReqTitle}>
                    {req.job_title || req.job_profile || t('home:quickStats.pendingOffers')}
                  </Text>
                  <Text style={styles.pendingReqSub} numberOfLines={2}>
                    {req.company_name || req.message || req.status || t('common:actions.viewDetails')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : null}

        {/* Job Categories Carousel */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('home:sections.categories')}</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('JobCategories')}
              style={styles.seeAllBtn}
            >
              <Text style={styles.seeAllText}>{t('home:sections.seeAll')}</Text>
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
                const rawTradeLabel = item.trade_name || item.name;
                const tradeLabel = translateTradeCode(
                  item.trade_code || item.name,
                  rawTradeLabel,
                );
                const mappedCat = tradeOptionToCategoryId(
                  rawTradeLabel,
                  item.trade_code,
                );
                return (
                  <InteractiveScaleCard
                    key={item.name}
                    onPress={() =>
                      navigation.navigate('FindJobsTab', {
                        initialTrade: item.name,
                        initialCategory: mappedCat,
                      })
                    }
                    style={styles.categoryCard}
                  >
                    <CategoryIcon
                      category={mappedCat}
                      tradeName={tradeLabel}
                      tradeCode={item.trade_code}
                      size={24}
                      boxSize={54}
                    />
                    <Text style={styles.categoryName} numberOfLines={2}>
                      {tradeLabel}
                    </Text>
                  </InteractiveScaleCard>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Nearby Jobs Horizontal Carousel */}
        {nearbyJobs.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('home:sections.nearbyJobs')}</Text>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('FindJobsTab', {
                    initialCity: userProfile.city,
                    initialSort: 'nearby',
                  })
                }
                style={styles.seeAllBtn}
              >
                <Text style={styles.seeAllText}>{t('home:sections.seeAll')}</Text>
                <ChevronRight size={16} color={colors.primary.DEFAULT} />
              </TouchableOpacity>
            </View>

            {nearbyJobs.length === 1 ? (
              <View style={styles.verticalJobs}>
                <JobCard
                  job={nearbyJobs[0]}
                  onPress={() =>
                    navigation.navigate('JobDetails', {
                      jobId: nearbyJobs[0].id,
                    })
                  }
                />
              </View>
            ) : (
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
            )}
          </View>
        ) : null}

        {/* Recommended Jobs (PDF 5.2 & 5.5) */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('home:sections.recommended')}</Text>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('FindJobsTab', {
                  initialSort: 'salary',
                })
              }
              style={styles.seeAllBtn}
            >
              <Text style={styles.seeAllText}>{t('home:sections.seeAll')}</Text>
              <ChevronRight size={16} color={colors.primary.DEFAULT} />
            </TouchableOpacity>
          </View>

          <View style={styles.verticalJobs}>
            {recommendedJobs.length > 0 ? (
              recommendedJobs.slice(0, 3).map(job => (
                <JobCard
                  key={job.id}
                  job={job}
                  onPress={() =>
                    navigation.navigate('JobDetails', { jobId: job.id })
                  }
                />
              ))
            ) : jobsLoading ? (
              <ActivityIndicator
                size="small"
                color={colors.primary.DEFAULT}
                style={styles.categoriesLoader}
              />
            ) : (
              <Text style={styles.emptySectionText}>
                {t('home:empty.noRecommended')}
              </Text>
            )}
          </View>
        </View>

        {/* Recently Posted Jobs (PDF 5.1) */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('home:sections.recentJobs')}</Text>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('FindJobsTab', {
                  initialSort: 'newest',
                })
              }
              style={styles.seeAllBtn}
            >
              <Text style={styles.seeAllText}>{t('home:sections.seeAll')}</Text>
              <ChevronRight size={16} color={colors.primary.DEFAULT} />
            </TouchableOpacity>
          </View>

          <View style={styles.verticalJobs}>
            {recentJobs.length > 0 ? (
              recentJobs.slice(0, 4).map(job => (
                <JobCard
                  key={job.id}
                  job={job}
                  onPress={() =>
                    navigation.navigate('JobDetails', { jobId: job.id })
                  }
                />
              ))
            ) : !jobsLoading ? (
              <Text style={styles.emptySectionText}>
                {t('jobs:findJobs.emptyTitle')}
              </Text>
            ) : null}
          </View>
        </View>
      </ScrollView>

      {/* City & Location Picker Modal (get_cities + update_location APIs) */}
      <Modal
        visible={cityModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setCityModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {t('onboarding:searchCityLabel')}
              </Text>
              <TouchableOpacity onPress={() => setCityModalOpen(false)}>
                <X size={20} color={colors.text.primary} />
              </TouchableOpacity>
            </View>

            <View style={styles.modeRow}>
              {(['Manual City', 'GPS Auto-Detect'] as const).map(mode => {
                const active = locationMode === mode;
                return (
                  <TouchableOpacity
                    key={mode}
                    onPress={() => setLocationMode(mode)}
                    style={[styles.modeBtn, active && styles.modeBtnActive]}
                  >
                    <Text
                      style={[
                        styles.modeBtnText,
                        active && styles.modeBtnTextActive,
                      ]}
                    >
                      {mode === 'Manual City'
                        ? t('onboarding:manualMode')
                        : t('onboarding:gpsMode')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {locationMode === 'Manual City' ? (
              <SearchableDropdown
                value={selectedCity}
                options={cityDropdown.options}
                onSelect={val => setSelectedCity(val)}
                onSearchChange={cityDropdown.onSearchChange}
                loading={cityDropdown.loading}
                placeholder={t('onboarding:searchCityPh')}
                searchPlaceholder={t('onboarding:searchCityPh')}
                modalTitle={t('onboarding:searchCityLabel')}
                leftIcon={<MapPin size={16} color={colors.primary.DEFAULT} />}
              />
            ) : (
              <View style={styles.gpsBox}>
                <TouchableOpacity
                  onPress={handleDetectGps}
                  disabled={detectingGps}
                  style={styles.gpsDetectBtn}
                >
                  {detectingGps ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.primary.DEFAULT}
                    />
                  ) : (
                    <>
                      <Navigation size={16} color={colors.primary.DEFAULT} />
                      <Text style={styles.gpsDetectText}>
                        {t('onboarding:detectGpsBtn')}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
                <View style={styles.gpsRow}>
                  <TextInput
                    value={latitude}
                    onChangeText={setLatitude}
                    placeholder={t('onboarding:latLabel')}
                    placeholderTextColor={colors.text.muted}
                    keyboardType="decimal-pad"
                    style={styles.gpsInput}
                  />
                  <TextInput
                    value={longitude}
                    onChangeText={setLongitude}
                    placeholder={t('onboarding:lngLabel')}
                    placeholderTextColor={colors.text.muted}
                    keyboardType="decimal-pad"
                    style={styles.gpsInput}
                  />
                </View>
                {detectedPlaceLabel ? (
                  <View style={styles.detectedPlacePill}>
                    <MapPin size={13} color={colors.primary.DEFAULT} />
                    <Text style={styles.detectedPlaceText} numberOfLines={1}>
                      {detectedPlaceLabel}
                    </Text>
                  </View>
                ) : null}
                {isDefaultEmulatorCoords(
                  parseFloat(latitude),
                  parseFloat(longitude),
                ) ? (
                  <Text style={styles.emulatorHintText}>
                    {t('onboarding:gpsEmulatorHint')}
                  </Text>
                ) : null}
              </View>
            )}

            <TouchableOpacity
              onPress={handleSaveCityModal}
              disabled={savingLocation}
              style={[
                styles.modalSaveBtn,
                savingLocation && styles.modalSaveDisabled,
              ]}
            >
              {savingLocation ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.modalSaveText}>{t('common:actions.saveChanges')}</Text>
              )}
            </TouchableOpacity>
          </View>
          {cityModalOpen ? <CustomAlertHost inline /> : null}
        </View>
      </Modal>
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
    borderRadius: borderRadius['2xl'],
    padding: spacing.md + 2,
    shadowColor: colors.primary.DEFAULT,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 14,
    elevation: 5,
  },
  searchActionCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trustStripScroll: {
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    gap: 8,
  },
  trustPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.full,
    paddingHorizontal: 11,
    paddingVertical: 6,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  trustPillText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  carouselSection: {
    marginTop: spacing.md,
  },
  carouselScrollContent: {
    paddingHorizontal: spacing.md,
  },
  spotlightCard: {
    borderRadius: borderRadius['2xl'],
    padding: spacing.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 132,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 4,
  },
  spotlightTextCol: {
    flex: 1,
  },
  spotlightTitle: {
    fontSize: typography.fontSize.base + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
    lineHeight: 22,
  },
  spotlightSub: {
    fontSize: typography.fontSize.xs + 1,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
    lineHeight: 17,
  },
  spotlightCtaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    marginTop: 10,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  spotlightCtaText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  spotlightArtCol: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  carouselDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  carouselDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#CBD5E1',
  },
  carouselDotActive: {
    width: 22,
    backgroundColor: colors.primary.DEFAULT,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  heroAvatarBox: {
    width: 52,
    height: 52,
    borderRadius: 15,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroAvatarImage: {
    width: 52,
    height: 52,
  },
  heroAvatarText: {
    fontSize: 18,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  heroTitleCol: {
    flex: 1,
  },
  availPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    marginTop: 8,
  },
  availPillOnline: {
    backgroundColor: 'rgba(16, 185, 129, 0.22)',
    borderColor: 'rgba(167, 243, 208, 0.5)',
  },
  availPillBusy: {
    backgroundColor: 'rgba(245, 158, 11, 0.24)',
    borderColor: 'rgba(253, 230, 138, 0.55)',
  },
  availPillText: {
    color: colors.text.inverse,
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    maxWidth: 130,
  },
  welcomeTitle: {
    color: colors.text.inverse,
    fontSize: 20,
    fontWeight: typography.fontWeight.bold,
  },
  welcomeSub: {
    color: '#DBEAFE',
    fontSize: typography.fontSize.sm,
    marginTop: 2,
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
  quickCardWrap: {
    flex: 1,
  },
  quickCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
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
    alignItems: 'stretch',
  },
  categoriesLoader: {
    marginLeft: spacing.md,
  },
  categoryCard: {
    width: 112,
    height: 114,
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'flex-start',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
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
  kpiStrip: {
    marginHorizontal: spacing.md,
    marginTop: 10,
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  kpiChip: {
    flex: 1,
    alignItems: 'center',
  },
  kpiTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  kpiMiniIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiMiniBlue: {
    backgroundColor: '#EFF6FF',
  },
  kpiMiniAmber: {
    backgroundColor: '#FFFBEB',
  },
  kpiMiniOrange: {
    backgroundColor: '#FFF3E6',
  },
  kpiValue: {
    fontSize: typography.fontSize.base + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  kpiLabel: {
    fontSize: 11,
    color: colors.text.secondary,
    fontWeight: typography.fontWeight.medium,
    marginTop: 2,
  },
  kpiDivider: {
    width: 1,
    height: 26,
    backgroundColor: colors.divider,
  },
  pendingReqCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.primary.soft,
    padding: spacing.md,
    marginBottom: 8,
  },
  pendingReqTitle: {
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  pendingReqSub: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    marginTop: 3,
  },
  emptySectionText: {
    fontSize: typography.fontSize.sm,
    color: colors.text.muted,
    paddingVertical: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.md,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: borderRadius.xl,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  modeBtnText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  modeBtnTextActive: {
    color: colors.text.inverse,
  },
  gpsBox: {
    gap: 10,
    marginBottom: 8,
  },
  gpsDetectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary.light,
    borderColor: colors.primary.soft,
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    paddingVertical: 11,
  },
  gpsDetectText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  gpsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  gpsInput: {
    flex: 1,
    height: 44,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 12,
    fontSize: typography.fontSize.sm,
    color: colors.text.primary,
  },
  detectedPlacePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: colors.primary.soft,
    borderRadius: borderRadius.lg,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  detectedPlaceText: {
    flex: 1,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.semibold,
    color: colors.primary.DEFAULT,
  },
  emulatorHintText: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    lineHeight: 16,
  },
  modalSaveBtn: {
    marginTop: 14,
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalSaveDisabled: {
    opacity: 0.6,
  },
  modalSaveText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
});
