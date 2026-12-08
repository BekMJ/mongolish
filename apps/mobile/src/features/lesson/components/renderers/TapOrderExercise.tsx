import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { ScriptText } from "../../../curriculum/components/ScriptText";
import type { MongolianScriptDisplayMode } from "../../../curriculum/types/scriptPresentation";
import { appTheme } from "../../../../ui/theme/tokens";
import { ExerciseAnswer, TapOrderExercise as TapOrderExerciseContract } from "../../types/exercise";
import {
  LessonActionRow,
  LessonAnswerSurface,
  LessonPrimaryActionButton,
  LessonPrompt,
  LessonSecondaryActionButton,
  LessonSupportCopy,
} from "../LessonExercisePresentation";

type Props = {
  exercise: TapOrderExerciseContract;
  onSubmit: (answer: ExerciseAnswer) => void;
  disabled?: boolean;
  attemptCount?: number;
  mongolianScriptMode?: MongolianScriptDisplayMode;
};

export function TapOrderExercise({
  exercise,
  onSubmit,
  disabled = false,
  mongolianScriptMode = "dual_script",
}: Props) {
  const { t } = useTranslation("lesson");
  const [selectedTokenIds, setSelectedTokenIds] = useState<string[]>([]);

  const canSubmit = useMemo(() => {
    return !disabled && selectedTokenIds.length === exercise.tokens.length;
  }, [disabled, exercise.tokens.length, selectedTokenIds.length]);

  return (
    <View style={styles.container} testID="exercise-tap-order">
      {exercise.promptScriptText ? (
        <ScriptText
          mode={mongolianScriptMode}
          text={exercise.promptScriptText}
          testID="exercise-prompt-script"
        />
      ) : (
        <LessonPrompt>{t(exercise.promptKey)}</LessonPrompt>
      )}
      <LessonSupportCopy>{t("actions.tapInOrder")}</LessonSupportCopy>

      <LessonAnswerSurface>
        <View style={styles.tokenRow}>
          {exercise.tokens.map((token) => {
            const selected = selectedTokenIds.includes(token.id);

            return (
              <Pressable
                accessibilityRole="button"
                key={token.id}
                onPress={() => {
                  if (disabled || selected) {
                    return;
                  }
                  setSelectedTokenIds((previous) => [...previous, token.id]);
                }}
                style={({ pressed }) => [
                  styles.tokenButton,
                  selected && styles.tokenButtonSelected,
                  pressed && !disabled && styles.tokenButtonPressed,
                ]}
                testID={`exercise-token-${token.id}`}
              >
                {token.scriptText ? (
                  <ScriptText
                    mode={mongolianScriptMode}
                    text={token.scriptText}
                    testID={`exercise-token-${token.id}-script`}
                  />
                ) : (
                  <Text style={[styles.tokenLabel, selected && styles.tokenLabelSelected]}>
                    {t(token.labelKey)}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
        <View style={styles.sequenceWrapper}>
          <Text style={styles.sequenceLabel}>{t("actions.answer")}</Text>
          <Text style={styles.sequence} testID="exercise-tap-order-sequence">
            {selectedTokenIds
              .map((tokenId) => exercise.tokens.find((token) => token.id === tokenId))
              .filter((token): token is TapOrderExerciseContract["tokens"][number] => Boolean(token))
              .map((token) => token.scriptText?.cyrillic ?? t(token.labelKey))
              .join(" ")}
          </Text>
        </View>
      </LessonAnswerSurface>

      <LessonActionRow>
        <LessonSecondaryActionButton
          disabled={disabled || selectedTokenIds.length === 0}
          label={t("actions.clear")}
          onPress={() => setSelectedTokenIds([])}
          testID="exercise-reset-order"
        />
        <LessonPrimaryActionButton
          disabled={!canSubmit}
          label={t("actions.submit")}
          onPress={() => onSubmit(selectedTokenIds)}
          testID="exercise-submit"
        />
      </LessonActionRow>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: appTheme.spacing.md,
  },
  tokenRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: appTheme.spacing.xs,
  },
  tokenButton: {
    minHeight: 44,
    borderRadius: appTheme.radius.pill,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: appTheme.colors.border.subtle,
    borderBottomColor: appTheme.colors.border.strong,
    backgroundColor: appTheme.colors.background.canvas,
    paddingHorizontal: appTheme.spacing.md,
    paddingVertical: appTheme.spacing.xs,
    justifyContent: "center",
  },
  tokenButtonSelected: {
    borderColor: appTheme.colors.border.emphasis,
    borderBottomColor: appTheme.colors.action.primaryPressed,
    backgroundColor: appTheme.colors.surface.accentSoft,
  },
  tokenButtonPressed: {
    opacity: 0.9,
    transform: [{ translateY: 1 }],
  },
  tokenLabel: {
    color: appTheme.colors.text.primary,
    ...appTheme.typography.body,
  },
  tokenLabelSelected: {
    color: appTheme.colors.text.accent,
    ...appTheme.typography.bodyStrong,
  },
  sequenceWrapper: {
    marginTop: appTheme.spacing.sm,
    gap: appTheme.spacing.xs,
  },
  sequenceLabel: {
    color: appTheme.colors.text.accent,
    textTransform: "uppercase",
    ...appTheme.typography.caption,
  },
  sequence: {
    minHeight: 24,
    color: appTheme.colors.text.primary,
    backgroundColor: appTheme.colors.surface.secondary,
    borderRadius: appTheme.radius.md,
    paddingHorizontal: appTheme.spacing.sm,
    paddingVertical: appTheme.spacing.xs,
    ...appTheme.typography.bodyStrong,
  },
});
