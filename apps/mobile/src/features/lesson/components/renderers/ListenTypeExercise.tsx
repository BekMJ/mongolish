import { useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";
import { LessonAudioController } from "../../audio/useLessonAudioController";
import { ScriptText } from "../../../curriculum/components/ScriptText";
import type { MongolianScriptDisplayMode } from "../../../curriculum/types/scriptPresentation";
import { appTheme } from "../../../../ui/theme/tokens";
import { AudioControls } from "../AudioControls";
import { ExerciseAnswer, ListenTypeExercise as ListenTypeExerciseContract } from "../../types/exercise";
import {
  LessonAnswerSurface,
  LessonPrimaryActionButton,
  LessonPrompt,
  LessonSupportCopy,
} from "../LessonExercisePresentation";

type Props = {
  exercise: ListenTypeExerciseContract;
  onSubmit: (answer: ExerciseAnswer) => void;
  disabled?: boolean;
  showTranscript?: boolean;
  audioController?: LessonAudioController;
  mongolianScriptMode?: MongolianScriptDisplayMode;
};

export function ListenTypeExercise({
  exercise,
  onSubmit,
  disabled = false,
  showTranscript = false,
  audioController,
  mongolianScriptMode = "dual_script",
}: Props) {
  const { t } = useTranslation("lesson");
  const [answerText, setAnswerText] = useState("");

  const canSubmit = useMemo(() => !disabled && answerText.trim().length > 0, [answerText, disabled]);

  return (
    <View style={styles.container} testID="exercise-listen-type">
      {exercise.promptScriptText ? (
        <ScriptText mode={mongolianScriptMode} text={exercise.promptScriptText} testID="exercise-prompt-script" />
      ) : (
        <LessonPrompt>{t(exercise.promptKey)}</LessonPrompt>
      )}
      <LessonSupportCopy testID="exercise-listen-instruction">{t("audio.typeInstructions")}</LessonSupportCopy>

      <LessonAnswerSurface>
        <AudioControls controller={audioController} disabled={disabled} />
        {showTranscript ? (
          <View style={styles.transcriptBlock}>
            <Text style={styles.transcriptLabel}>{t("audio.transcriptLabel")}</Text>
            {exercise.audio.transcriptScriptText ? (
              <ScriptText mode={mongolianScriptMode} text={exercise.audio.transcriptScriptText} />
            ) : (
              <Text style={styles.transcript}>{t(exercise.audio.transcriptKey)}</Text>
            )}
          </View>
        ) : null}
      </LessonAnswerSurface>

      <LessonAnswerSurface>
        <TextInput
          autoCapitalize="none"
          editable={!disabled}
          onChangeText={setAnswerText}
          placeholder={t("actions.listenTypePlaceholder")}
          placeholderTextColor="rgba(71, 85, 105, 0.7)"
          style={styles.input}
          testID="exercise-listen-type-input"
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
  transcriptBlock: {
    marginTop: appTheme.spacing.sm,
    gap: appTheme.spacing.xs,
  },
  transcriptLabel: {
    color: appTheme.colors.text.accent,
    textTransform: "uppercase",
    ...appTheme.typography.caption,
  },
  transcript: {
    color: appTheme.colors.text.primary,
    ...appTheme.typography.bodyStrong,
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
