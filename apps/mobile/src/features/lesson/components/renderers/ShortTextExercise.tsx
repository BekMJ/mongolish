import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";
import { ScriptText } from "../../../curriculum/components/ScriptText";
import type { MongolianScriptDisplayMode } from "../../../curriculum/types/scriptPresentation";
import { appTheme } from "../../../../ui/theme/tokens";
import { ExerciseAnswer, ShortTextExercise as ShortTextExerciseContract } from "../../types/exercise";
import {
  LessonAnswerSurface,
  LessonPrimaryActionButton,
  LessonPrompt,
} from "../LessonExercisePresentation";

type Props = {
  exercise: ShortTextExerciseContract;
  onSubmit: (answer: ExerciseAnswer) => void;
  disabled?: boolean;
  attemptCount?: number;
  mongolianScriptMode?: MongolianScriptDisplayMode;
};

export function ShortTextExercise({
  exercise,
  onSubmit,
  disabled = false,
  mongolianScriptMode = "dual_script",
}: Props) {
  const { t } = useTranslation("lesson");
  const [answerText, setAnswerText] = useState("");

  const canSubmit = useMemo(() => {
    return !disabled && answerText.trim().length > 0;
  }, [answerText, disabled]);

  return (
    <View style={styles.container} testID="exercise-short-text">
      {exercise.promptScriptText ? (
        <ScriptText
          mode={mongolianScriptMode}
          text={exercise.promptScriptText}
          testID="exercise-prompt-script"
        />
      ) : (
        <LessonPrompt>{t(exercise.promptKey)}</LessonPrompt>
      )}
      <LessonAnswerSurface>
        <TextInput
          autoCapitalize="none"
          editable={!disabled}
          onChangeText={setAnswerText}
          placeholder={t("actions.shortTextPlaceholder")}
          placeholderTextColor="rgba(71, 85, 105, 0.7)"
          style={styles.input}
          testID="exercise-short-text-input"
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
  input: {
    minHeight: 54,
    borderRadius: appTheme.radius.md,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: appTheme.colors.border.subtle,
    borderBottomColor: appTheme.colors.border.strong,
    backgroundColor: appTheme.colors.background.canvas,
    paddingHorizontal: appTheme.spacing.md,
    paddingVertical: appTheme.spacing.sm,
    color: appTheme.colors.text.primary,
    ...appTheme.typography.bodyStrong,
  },
});
