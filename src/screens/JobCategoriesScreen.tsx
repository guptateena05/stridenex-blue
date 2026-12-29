import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react-native';
import { MainStackParamList } from '@/navigation/types';
import { useApp } from '@/context/AppContext';
import { translateTradeCode } from '@/localization';
import { tradeOptionToCategoryId } from '@/utils/tradeCategories';
import { CategoryIcon } from '@/components/CategoryIcon';
import { ScreenHeader } from '@/components/ScreenHeader';
import { borderRadius, colors, spacing, typography } from '@/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'JobCategories'>;

export const JobCategoriesScreen: React.FC<Props> = ({ navigation }) => {
  const { tradeCategories, tradeCategoriesLoading } = useApp();
  const { t } = useTranslation(['jobs', 'common']);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={t('jobs:categories.title')}
        subtitle={t('jobs:categories.subtitle')}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {tradeCategoriesLoading && tradeCategories.length === 0 ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
          </View>
        ) : (
          <View style={styles.grid}>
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
                <TouchableOpacity
                  key={item.name}
                  onPress={() => {
                    navigation.navigate('MainTabs', {
                      screen: 'FindJobsTab',
                      params: {
                        initialTrade: item.name,
                        initialCategory: mappedCat,
                      },
                    } as never);
                  }}
                  activeOpacity={0.85}
                  style={styles.card}
                >
                  <CategoryIcon
                    category={mappedCat}
                    tradeName={tradeLabel}
                    tradeCode={item.trade_code}
                    size={26}
                    boxSize={54}
                  />
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {tradeLabel}
                  </Text>
                  <View style={styles.countRow}>
                    <Text style={styles.codeText} numberOfLines={1}>
                      {item.trade_code || ''}
                    </Text>
                    <ChevronRight size={16} color={colors.primary.DEFAULT} />
                  </View>
                </TouchableOpacity>
              );
            })}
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
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  loaderBox: {
    paddingVertical: spacing.xl * 2,
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    marginTop: 12,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  countRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.secondary,
  },
});
