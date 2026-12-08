import { useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { ScriptText } from "../../../curriculum/components/ScriptText";
import type { MongolianScriptDisplayMode } from "../../../curriculum/types/scriptPresentation";
import { appTheme } from "../../../../ui/theme/tokens";
import { ExerciseAnswer, MultipleChoiceExercise as MultipleChoiceExerciseContract } from "../../types/exercise";
import {
  LessonAnswerSurface,
  LessonPrimaryActionButton,
  LessonPrompt,
} from "../LessonExercisePresentation";

type Props = {
  exercise: MultipleChoiceExerciseContract;
  onSubmit: (answer: ExerciseAnswer) => void;
  disabled?: boolean;
  attemptCount?: number;
  mongolianScriptMode?: MongolianScriptDisplayMode;
};

export function MultipleChoiceExercise({
  exercise,
  onSubmit,
  disabled = false,
  mongolianScriptMode = "dual_script",
}: Props) {
  const { t } = useTranslation("lesson");
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const selectedChoiceRef = useRef<string | null>(null);

  const handleSelectChoice = (choiceId: string) => {
    if (disabled) {
      return;
    }
    selectedChoiceRef.current = choiceId;
    setSelectedChoiceId(choiceId);
  };

  const canSubmit = useMemo(() => {
    return !disabled && Boolean(selectedChoiceId);
  }, [disabled, selectedChoiceId]);

  return (
    <View style={styles.container} testID="exercise-multiple-choice">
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
        <View style={styles.choiceList}>
          {exercise.choices.map((choice) => {
            const selected = selectedChoiceId === choice.id;

            return (
              <Pressable
                accessibilityRole="button"
                disabled={disabled}
                key={choice.id}
                onPress={() => handleSelectChoice(choice.id)}
                style={({ pressed }) => [
                  styles.choiceButton,
                  selected && styles.choiceButtonSelected,
                  pressed && styles.choiceButtonPressed,
                ]}
                testID={`exercise-choice-${choice.id}`}
              >
                {choice.scriptText ? (
                  <ScriptText
                    mode={mongolianScriptMode}
                    text={choice.scriptText}
                    testID={`exercise-choice-${choice.id}-script`}
                  />
                ) : (
                  <Text style={[styles.choiceLabel, selected && styles.choiceLabelSelected]}>
                    {t(choice.labelKey)}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </LessonAnswerSurface>
      <LessonPrimaryActionButton
        disabled={!canSubmit}
        label={t("actions.submit")}
        onPress={() => {
          const selectedId = selectedChoiceRef.current ?? selectedChoiceId;
          if (!selectedId) {
            return;
          }
          onSubmit(selectedId);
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
  choiceList: {
    gap: appTheme.spacing.sm,
  },
  choiceButton: {
    minHeight: 52,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: appTheme.colors.border.subtle,
    borderBottomColor: appTheme.colors.border.strong,
    borderRadius: appTheme.radius.md,
    backgroundColor: appTheme.colors.background.canvas,
    paddingHorizontal: appTheme.spacing.md,
    paddingVertical: appTheme.spacing.sm,
    justifyContent: "center",
  },
  choiceButtonSelected: {
    borderColor: appTheme.colors.border.emphasis,
    borderBottomColor: appTheme.colors.action.primaryPressed,
    backgroundColor: appTheme.colors.surface.accentSoft,
    ...appTheme.shadows.card,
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
