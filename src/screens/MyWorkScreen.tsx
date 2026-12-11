import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Briefcase,
  CircleCheck,
  Clock,
  IndianRupee,
  MapPin,
  Phone,
} from 'lucide-react-native';
import { WorkStage } from '@/types';
import { useApp } from '@/context/AppContext';
import { CITY_LABELS, WORK_STAGE_LABELS } from '@/i18n/translations';
import { CategoryIcon } from '@/components/CategoryIcon';
import { LanguageToggle } from '@/components/LanguageToggle';
import { borderRadius, colors, spacing, typography } from '@/theme';

export const MyWorkScreen: React.FC = () => {
  const {
    language,
    t,
    workItems,
    toggleWorkCheckIn,
    completeWorkItem,
  } = useApp();

  const [stage, setStage] = useState<WorkStage>('current');

  const filteredItems = useMemo(
    () => workItems.filter(w => w.stage === stage),
    [workItems, stage],
  );

  const stageCounts = useMemo(
    () => ({
      current: workItems.filter(w => w.stage === 'current').length,
      upcoming: workItems.filter(w => w.stage === 'upcoming').length,
      completed: workItems.filter(w => w.stage === 'completed').length,
    }),
    [workItems],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Clean White Header matching status bar */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.headerTitleCol}>
            <Text style={styles.headerTitle}>{t.myWork.title}</Text>
            <Text style={styles.headerSub}>{t.myWork.subtitle}</Text>
          </View>
          <LanguageToggle compactPill />
        </View>

        {/* Stage Tabs */}
        <View style={styles.tabsWrap}>
          {(['current', 'upcoming', 'completed'] as const).map(item => {
            const active = stage === item;
            return (
              <TouchableOpacity
                key={item}
                onPress={() => setStage(item)}
                activeOpacity={0.85}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
              >
                <Text
                  style={[styles.tabText, active && styles.tabTextActive]}
                  numberOfLines={1}
                >
                  {WORK_STAGE_LABELS[language][item]} ({stageCounts[item]})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredItems.length > 0 ? (
          filteredItems.map(item => {
            const title = language === 'hi' ? item.titleHi : item.titleEn;
            const company = language === 'hi' ? item.companyHi : item.companyEn;
            const area = language === 'hi' ? item.areaHi : item.areaEn;
            const shiftTime =
              language === 'hi' ? item.shiftTimeHi : item.shiftTimeEn;
            const dateLabel =
              language === 'hi' ? item.dateLabelHi : item.dateLabelEn;
            const payLabel = language === 'hi' ? item.payLabelHi : item.payLabelEn;
            const cityLabel = CITY_LABELS[language][item.city];

            return (
              <View key={item.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <CategoryIcon
                    category={item.category}
                    size={22}
                    boxSize={46}
                  />
                  <View style={styles.cardTopBody}>
                    <View style={styles.datePill}>
                      <Text style={styles.datePillText}>{dateLabel}</Text>
                    </View>
                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.company}>{company}</Text>
                  </View>
                </View>

                <View style={styles.infoGrid}>
                  <View style={styles.infoRow}>
                    <MapPin size={15} color={colors.primary.DEFAULT} />
                    <Text style={styles.infoText}>
                      {area}, {cityLabel}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Clock size={15} color={colors.text.secondary} />
                    <Text style={styles.infoText}>
                      {t.myWork.shiftTime}: {shiftTime}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <IndianRupee size={15} color={colors.status.successText} />
                    <Text style={styles.payText}>
                      {t.myWork.payRate}: {payLabel}
                    </Text>
                  </View>
                </View>

                {/* Supervisor Row */}
                <View style={styles.supervisorBar}>
                  <View>
                    <Text style={styles.supLabel}>{t.myWork.supervisor}</Text>
                    <Text style={styles.supName}>{item.supervisorName}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() =>
                      Alert.alert(
                        t.myWork.callAlertTitle,
                        `${item.supervisorName}\n${item.supervisorPhone}`,
                        [{ text: t.common.ok }],
                      )
                    }
                    style={styles.callBtn}
                  >
                    <Phone size={15} color={colors.primary.DEFAULT} />
                    <Text style={styles.callBtnText}>{t.common.call}</Text>
                  </TouchableOpacity>
                </View>

                {/* Actions for Current / Completed */}
                {item.stage === 'current' ? (
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      onPress={() => toggleWorkCheckIn(item.id)}
                      activeOpacity={0.85}
                      style={[
                        styles.checkInBtn,
                        item.checkedInToday && styles.checkedInBtn,
                      ]}
                    >
                      <CircleCheck
                        size={18}
                        color={
                          item.checkedInToday
                            ? colors.status.successText
                            : colors.text.inverse
                        }
                      />
                      <Text
                        style={[
                          styles.checkInBtnText,
                          item.checkedInToday && styles.checkedInBtnText,
                        ]}
                      >
                        {item.checkedInToday
                          ? t.myWork.checkedInBadge
                          : t.myWork.checkInBtn}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => completeWorkItem(item.id)}
                      activeOpacity={0.85}
                      style={styles.completeBtn}
                    >
                      <Text style={styles.completeBtnText}>
                        {t.myWork.markCompleteBtn}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                {item.stage === 'completed' ? (
                  <View style={styles.settledBadge}>
                    <CircleCheck size={16} color={colors.status.successText} />
                    <Text style={styles.settledText}>
                      {t.myWork.completedBadge}
                    </Text>
                  </View>
                ) : null}
              </View>
            );
          })
        ) : (
          <View style={styles.emptyBox}>
            <Briefcase size={36} color={colors.text.muted} />
            <Text style={styles.emptyText}>{t.myWork.emptyStage}</Text>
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
  header: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTitleCol: {
    flex: 1,
  },
  headerTitle: {
    color: colors.text.primary,
    fontSize: 21,
    fontWeight: typography.fontWeight.bold,
  },
  headerSub: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.xs + 1,
    marginTop: 3,
    marginBottom: 12,
  },
  tabsWrap: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: borderRadius.xl,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: colors.primary.DEFAULT,
  },
  tabText: {
    color: colors.text.secondary,
    fontSize: 12,
    fontWeight: typography.fontWeight.bold,
  },
  tabTextActive: {
    color: colors.text.inverse,
  },
  scrollContent: {
    backgroundColor: colors.background.light,
    padding: spacing.md,
    paddingBottom: spacing.xl,
    minHeight: '100%',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  cardTopBody: {
    flex: 1,
  },
  datePill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primary.light,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    marginBottom: 5,
  },
  datePillText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  title: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  company: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.secondary,
    marginTop: 2,
  },
  infoGrid: {
    marginTop: 12,
    gap: 6,
    backgroundColor: '#F8FAFC',
    borderRadius: borderRadius.xl,
    padding: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.text.primary,
    fontWeight: typography.fontWeight.medium,
  },
  payText: {
    fontSize: typography.fontSize.sm,
    color: colors.status.successText,
    fontWeight: typography.fontWeight.bold,
  },
  supervisorBar: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  supLabel: {
    fontSize: 11,
    color: colors.text.muted,
    fontWeight: typography.fontWeight.semibold,
  },
  supName: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary.light,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: borderRadius.xl,
  },
  callBtnText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary.DEFAULT,
  },
  actionRow: {
    marginTop: 12,
    gap: 8,
  },
  checkInBtn: {
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  checkedInBtn: {
    backgroundColor: colors.status.successBg,
    borderWidth: 1,
    borderColor: colors.status.successBorder,
  },
  checkInBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
  },
  checkedInBtnText: {
    color: colors.status.successText,
  },
  completeBtn: {
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingVertical: 11,
    alignItems: 'center',
  },
  completeBtnText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.secondary,
  },
  settledBadge: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.status.successBg,
    borderRadius: borderRadius.xl,
    paddingVertical: 9,
  },
  settledText: {
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.status.successText,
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
  emptyText: {
    marginTop: 10,
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.secondary,
    textAlign: 'center',
  },
});
