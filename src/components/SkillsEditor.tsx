import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react-native';
import { translateProficiency } from '@/localization';
import { SkillProficiency, WorkerSkillRow } from '@/types';
import { borderRadius, colors, typography } from '@/theme';

export const SKILL_PROFICIENCIES: readonly SkillProficiency[] = [
  'Beginner',
  'Intermediate',
  'Expert',
];

interface SkillsEditorProps {
  label?: string;
  skills: WorkerSkillRow[];
  onChange: (nextSkills: WorkerSkillRow[]) => void;
  placeholder?: string;
}

export const SkillsEditor: React.FC<SkillsEditorProps> = ({
  label,
  skills,
  onChange,
  placeholder,
}) => {
  const { t } = useTranslation(['onboarding', 'common']);
  const [newSkillName, setNewSkillName] = useState('');
  const [newProficiency, setNewProficiency] =
    useState<SkillProficiency>('Intermediate');

  const handleAddSkill = () => {
    const clean = newSkillName.trim();
    if (!clean) return;

    const existingIdx = skills.findIndex(
      s => s.skill_name.trim().toLowerCase() === clean.toLowerCase(),
    );
    if (existingIdx >= 0) {
      const updated = skills.map((s, idx) =>
        idx === existingIdx ? { ...s, proficiency: newProficiency } : s,
      );
      onChange(updated);
    } else {
      onChange([...skills, { skill_name: clean, proficiency: newProficiency }]);
    }
    setNewSkillName('');
  };

  const handleUpdateProficiency = (
    idx: number,
    proficiency: SkillProficiency,
  ) => {
    onChange(
      skills.map((s, i) => (i === idx ? { ...s, proficiency } : s)),
    );
  };

  const handleRemoveSkill = (idx: number) => {
    onChange(skills.filter((_, i) => i !== idx));
  };

  return (
    <View>
      <Text style={styles.label}>{label || t('onboarding:skillsLabel')}</Text>

      <View style={styles.addRow}>
        <TextInput
          value={newSkillName}
          onChangeText={setNewSkillName}
          placeholder={placeholder || t('onboarding:skillsPh')}
          placeholderTextColor={colors.text.muted}
          multiline={false}
          numberOfLines={1}
          onSubmitEditing={handleAddSkill}
          returnKeyType="done"
          style={styles.input}
        />
        <TouchableOpacity
          onPress={handleAddSkill}
          activeOpacity={0.85}
          style={[
            styles.addBtn,
            !newSkillName.trim() && styles.addBtnDisabled,
          ]}
        >
          <Plus size={16} color={colors.text.inverse} />
          <Text style={styles.addBtnText}>{t('common:actions.add')}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.proficiencyBar}>
        {SKILL_PROFICIENCIES.map(level => {
          const active = newProficiency === level;
          return (
            <TouchableOpacity
              key={level}
              onPress={() => setNewProficiency(level)}
              activeOpacity={0.8}
              style={[styles.levelChip, active && styles.levelChipActive]}
            >
              <Text
                style={[
                  styles.levelChipText,
                  active && styles.levelChipTextActive,
                ]}
              >
                {translateProficiency(level)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {skills.length > 0 ? (
        <View style={styles.listWrap}>
          {skills.map((skill, idx) => (
            <View key={`${skill.skill_name}-${idx}`} style={styles.skillCard}>
              <View style={styles.skillCardTop}>
                <Text style={styles.skillName} numberOfLines={1}>
                  {skill.skill_name}
                </Text>
                <TouchableOpacity
                  onPress={() => handleRemoveSkill(idx)}
                  hitSlop={8}
                >
                  <Trash2 size={16} color={colors.status.dangerText} />
                </TouchableOpacity>
              </View>

              <View style={styles.levelRow}>
                {SKILL_PROFICIENCIES.map(level => {
                  const active = skill.proficiency === level;
                  return (
                    <TouchableOpacity
                      key={level}
                      onPress={() => handleUpdateProficiency(idx, level)}
                      activeOpacity={0.8}
                      style={[
                        styles.rowLevelChip,
                        active && styles.rowLevelChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.rowLevelText,
                          active && styles.rowLevelTextActive,
                        ]}
                      >
                        {translateProficiency(level)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  label: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginTop: 12,
    marginBottom: 6,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 14,
    height: 46,
    paddingVertical: 0,
    textAlignVertical: 'center',
    fontSize: typography.fontSize.sm + 1,
    color: colors.text.primary,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingHorizontal: 14,
    height: 46,
    justifyContent: 'center',
  },
  addBtnDisabled: {
    opacity: 0.55,
  },
  addBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },
  proficiencyBar: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  levelChip: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
    alignItems: 'center',
  },
  levelChipActive: {
    backgroundColor: colors.primary.light,
    borderColor: colors.primary.DEFAULT,
  },
  levelChipText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.secondary,
  },
  levelChipTextActive: {
    color: colors.primary.DEFAULT,
    fontWeight: typography.fontWeight.bold,
  },
  listWrap: {
    marginTop: 10,
    gap: 8,
  },
  skillCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    padding: 10,
    gap: 8,
  },
  skillCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  skillName: {
    flex: 1,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  levelRow: {
    flexDirection: 'row',
    gap: 6,
  },
  rowLevelChip: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    alignItems: 'center',
  },
  rowLevelChipActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  rowLevelText: {
    fontSize: 11,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.secondary,
  },
  rowLevelTextActive: {
    color: colors.text.inverse,
  },
});
