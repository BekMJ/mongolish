import { useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";
import { appTheme } from "../../../../ui/theme/tokens";
import { ExerciseAnswer, GuidedWritingExercise as GuidedWritingExerciseContract } from "../../types/exercise";
import {
  LessonAnswerSurface,
  LessonPrimaryActionButton,
  LessonPrompt,
  LessonSupportCopy,
} from "../LessonExercisePresentation";

type Props = {
  exercise: GuidedWritingExerciseContract;
  onSubmit: (answer: ExerciseAnswer) => void;
  disabled?: boolean;
};

export function GuidedWritingExercise({ exercise, onSubmit, disabled = false }: Props) {
  const { t } = useTranslation("lesson");
  const [answerText, setAnswerText] = useState("");

  const canSubmit = useMemo(() => !disabled && answerText.trim().length > 0, [answerText, disabled]);

  return (
    <View style={styles.container} testID="exercise-guided-writing">
      <LessonPrompt>{t(exercise.promptKey)}</LessonPrompt>
      <LessonAnswerSurface style={styles.scenarioSurface}>
        <Text style={styles.scenarioLabel}>{t("writing.scenarioLabel")}</Text>
        <LessonSupportCopy testID="exercise-guided-writing-scenario">{t(exercise.scenarioKey)}</LessonSupportCopy>
        <Text style={styles.rubricText}>
          {t("writing.rubricHint", {
            minWords: exercise.rubric.minWords,
            phrases: exercise.rubric.requiredPhrases.join(", "),
          })}
        </Text>
      </LessonAnswerSurface>
      <LessonAnswerSurface>
        <TextInput
          editable={!disabled}
          multiline
          onChangeText={setAnswerText}
          placeholder={t("actions.writingPlaceholder")}
          placeholderTextColor="rgba(71, 85, 105, 0.7)"
          style={styles.input}
          testID="exercise-guided-writing-input"
          textAlignVertical="top"
          value={answerText}
        />
      </LessonAnswerSurface>
      <LessonPrimaryActionButton
        disabled={!canSubmit}
        label={t("actions.submit")}
        onPress={() => onSubmit(answerText)}
        testID="exercise-submit"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: appTheme.spacing.md,
  },
  scenarioSurface: {
    gap: appTheme.spacing.xs,
  },
  scenarioLabel: {
    color: appTheme.colors.text.accent,
    textTransform: "uppercase",
    ...appTheme.typography.caption,
  },
  rubricText: {
    color: appTheme.colors.text.secondary,
    ...appTheme.typography.caption,
  },
  input: {
    minHeight: 132,
    borderRadius: appTheme.radius.md,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: appTheme.colors.border.subtle,
    borderBottomColor: appTheme.colors.border.strong,
    backgroundColor: appTheme.colors.background.canvas,
    paddingHorizontal: appTheme.spacing.md,
    paddingVertical: appTheme.spacing.sm,
    color: appTheme.colors.text.primary,
    ...appTheme.typography.body,
  },
});
