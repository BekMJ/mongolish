import { useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";
import { appTheme } from "../../../../ui/theme/tokens";
import { ConversationReplyExercise as ConversationReplyExerciseContract, ExerciseAnswer } from "../../types/exercise";
import {
  LessonAnswerSurface,
  LessonPrimaryActionButton,
  LessonPrompt,
  LessonSupportCopy,
} from "../LessonExercisePresentation";

type Props = {
  exercise: ConversationReplyExerciseContract;
  onSubmit: (answer: ExerciseAnswer) => void;
  disabled?: boolean;
};

export function ConversationReplyExercise({ exercise, onSubmit, disabled = false }: Props) {
  const { t } = useTranslation("lesson");
  const [answerText, setAnswerText] = useState("");

  const canSubmit = useMemo(() => !disabled && answerText.trim().length > 0, [answerText, disabled]);

  return (
    <View style={styles.container} testID="exercise-conversation-reply">
      <LessonPrompt>{t(exercise.promptKey)}</LessonPrompt>
      <LessonAnswerSurface style={styles.dialogueSurface}>
        <Text style={styles.scenarioLabel}>{t("conversation.scenarioLabel")}</Text>
        <LessonSupportCopy testID="exercise-conversation-scenario">{t(exercise.scenarioKey)}</LessonSupportCopy>
        <View style={styles.speakerBubble}>
          <Text style={styles.speakerLine} testID="exercise-conversation-speaker-line">
            {t(exercise.speakerLineKey)}
          </Text>
        </View>
      </LessonAnswerSurface>
      <LessonAnswerSurface>
        <TextInput
          editable={!disabled}
          multiline
          onChangeText={setAnswerText}
          placeholder={t("actions.conversationPlaceholder")}
          placeholderTextColor="rgba(71, 85, 105, 0.7)"
          style={styles.input}
          testID="exercise-conversation-reply-input"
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
  dialogueSurface: {
    gap: appTheme.spacing.sm,
  },
  scenarioLabel: {
    color: appTheme.colors.text.accent,
    textTransform: "uppercase",
    ...appTheme.typography.caption,
  },
  speakerBubble: {
    alignSelf: "flex-start",
    borderRadius: appTheme.radius.lg,
    backgroundColor: appTheme.colors.surface.accentSoft,
    paddingHorizontal: appTheme.spacing.md,
    paddingVertical: appTheme.spacing.sm,
  },
  speakerLine: {
    color: appTheme.colors.text.primary,
    ...appTheme.typography.bodyStrong,
  },
  input: {
    minHeight: 104,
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
