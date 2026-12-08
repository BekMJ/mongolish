import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { appTheme } from "../../../../ui/theme/tokens";
import { ExerciseAnswer, GrammarTipExercise as GrammarTipExerciseContract } from "../../types/exercise";
import {
  LessonAnswerSurface,
  LessonPrimaryActionButton,
  LessonPrompt,
  LessonSupportCopy,
} from "../LessonExercisePresentation";

type Props = {
  exercise: GrammarTipExerciseContract;
  onSubmit: (answer: ExerciseAnswer) => void;
  disabled?: boolean;
};

export function GrammarTipExercise({ exercise, onSubmit, disabled = false }: Props) {
  const { t } = useTranslation("lesson");
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);

  const canSubmit = useMemo(() => !disabled && Boolean(selectedChoiceId), [disabled, selectedChoiceId]);

  return (
    <View style={styles.container} testID="exercise-grammar-tip">
      <LessonPrompt>{t(exercise.promptKey)}</LessonPrompt>
      <LessonAnswerSurface style={styles.tipSurface}>
        <Text style={styles.ruleLabel}>{t("grammar.ruleLabel")}</Text>
        <Text style={styles.ruleText} testID="exercise-grammar-rule">
          {t(exercise.ruleKey)}
        </Text>
        <LessonSupportCopy testID="exercise-grammar-explanation">{t(exercise.explanationKey)}</LessonSupportCopy>
        <View style={styles.exampleList}>
          {exercise.exampleKeys.map((exampleKey) => (
            <Text key={exampleKey} style={styles.exampleText}>
              {t(exampleKey)}
            </Text>
          ))}
        </View>
        <Text style={styles.mistakeText} testID="exercise-grammar-mistake">
          {t(exercise.mistakeKey)}
        </Text>
      </LessonAnswerSurface>

      <LessonAnswerSurface>
        <Text style={styles.checkPrompt}>{t(exercise.checkPromptKey)}</Text>
        <View style={styles.choiceList}>
          {exercise.checkChoices.map((choice) => {
            const selected = selectedChoiceId === choice.id;

            return (
              <Pressable
                accessibilityRole="button"
                disabled={disabled}
                key={choice.id}
                onPress={() => setSelectedChoiceId(choice.id)}
                style={({ pressed }) => [
                  styles.choiceButton,
                  selected && styles.choiceButtonSelected,
                  pressed && !disabled && styles.choiceButtonPressed,
                ]}
                testID={`exercise-choice-${choice.id}`}
              >
                <Text style={[styles.choiceLabel, selected && styles.choiceLabelSelected]}>{t(choice.labelKey)}</Text>
              </Pressable>
            );
          })}
        </View>
      </LessonAnswerSurface>

      <LessonPrimaryActionButton
        disabled={!canSubmit}
        label={t("actions.submit")}
        onPress={() => {
          if (selectedChoiceId) {
            onSubmit(selectedChoiceId);
          }
        }}
        testID="exercise-submit"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: appTheme.spacing.md,
  },
  tipSurface: {
    gap: appTheme.spacing.sm,
  },
  ruleLabel: {
    color: appTheme.colors.text.accent,
    textTransform: "uppercase",
    ...appTheme.typography.caption,
  },
  ruleText: {
    color: appTheme.colors.text.primary,
    ...appTheme.typography.bodyStrong,
  },
  exampleList: {
    gap: appTheme.spacing.xs,
  },
  exampleText: {
    borderRadius: appTheme.radius.sm,
    backgroundColor: appTheme.colors.surface.accentSoft,
    color: appTheme.colors.text.primary,
    paddingHorizontal: appTheme.spacing.sm,
    paddingVertical: appTheme.spacing.xs,
    ...appTheme.typography.body,
  },
  mistakeText: {
    color: appTheme.colors.status.warning,
    ...appTheme.typography.caption,
  },
  checkPrompt: {
    color: appTheme.colors.text.primary,
    marginBottom: appTheme.spacing.sm,
    ...appTheme.typography.bodyStrong,
  },
  choiceList: {
    gap: appTheme.spacing.sm,
  },
  choiceButton: {
    minHeight: 50,
    borderRadius: appTheme.radius.md,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: appTheme.colors.border.subtle,
    borderBottomColor: appTheme.colors.border.strong,
    backgroundColor: appTheme.colors.background.canvas,
    justifyContent: "center",
    paddingHorizontal: appTheme.spacing.md,
    paddingVertical: appTheme.spacing.sm,
  },
  choiceButtonSelected: {
    borderColor: appTheme.colors.border.emphasis,
    borderBottomColor: appTheme.colors.action.primaryPressed,
    backgroundColor: appTheme.colors.surface.accentSoft,
  },
  choiceButtonPressed: {
    opacity: 0.9,
    transform: [{ translateY: 1 }],
  },
  choiceLabel: {
    color: appTheme.colors.text.primary,
    ...appTheme.typography.body,
  },
  choiceLabelSelected: {
    color: appTheme.colors.text.accent,
    ...appTheme.typography.bodyStrong,
  },
});
