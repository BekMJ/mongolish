import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { LessonAudioController } from "../../audio/useLessonAudioController";
import { ScriptText } from "../../../curriculum/components/ScriptText";
import type { MongolianScriptDisplayMode } from "../../../curriculum/types/scriptPresentation";
import { ExerciseAnswer, SpeakRepeatExercise as SpeakRepeatExerciseContract } from "../../types/exercise";
import { AudioControls } from "../AudioControls";
import type { SpeakRepeatPermissionState } from "../ExerciseRenderer";
import {
  LessonActionRow,
  LessonAnswerSurface,
  LessonPrimaryActionButton,
  LessonPrompt,
  LessonSecondaryActionButton,
  LessonSupportCopy,
} from "../LessonExercisePresentation";

type Props = {
  exercise: SpeakRepeatExerciseContract;
  onSubmit: (answer: ExerciseAnswer) => void;
  onRequestPermission?: () => Promise<SpeakRepeatPermissionState>;
  permissionState?: SpeakRepeatPermissionState;
  disabled?: boolean;
  attemptCount?: number;
  audioController?: LessonAudioController;
  mongolianScriptMode?: MongolianScriptDisplayMode;
};

type RecordingDraft = {
  uri: string;
  durationMs: number;
};

const mapPermissionStatusToAnswer = (
  permissionState: SpeakRepeatPermissionState
): "permission_denied" | "unavailable" => {
  return permissionState === "denied" ? "permission_denied" : "unavailable";
};

export function SpeakRepeatExercise({
  exercise,
  onSubmit,
  onRequestPermission,
  permissionState = "unknown",
  disabled = false,
  attemptCount = 0,
  audioController,
  mongolianScriptMode = "dual_script",
}: Props) {
  const { t } = useTranslation("lesson");
  const [recordingDraft, setRecordingDraft] = useState<RecordingDraft | null>(null);
  const attemptIndex = attemptCount + 1;
  const hasReachedAttemptLimit = attemptCount >= exercise.attemptLimit;
  const canRecord = !disabled && permissionState === "granted" && !hasReachedAttemptLimit;
  const canSubmitRecorded = !disabled && recordingDraft !== null;
  const permissionCopyKey =
    permissionState === "denied"
      ? "speaking.permission.denied"
      : permissionState === "unavailable"
        ? "speaking.permission.unavailable"
        : "speaking.permission.prompt";

  const canContinueWithoutMic = useMemo(() => !disabled, [disabled]);

  useEffect(() => {
    setRecordingDraft(null);
  }, [attemptCount, exercise.id]);

  return (
    <View style={styles.container} testID="exercise-speak-repeat">
      {exercise.promptScriptText ? (
        <ScriptText
          mode={mongolianScriptMode}
          text={exercise.promptScriptText}
          testID="exercise-prompt-script"
        />
      ) : (
        <LessonPrompt>{t(exercise.promptKey)}</LessonPrompt>
      )}
      <LessonSupportCopy>{t(exercise.instructionKey)}</LessonSupportCopy>

      <LessonAnswerSurface style={styles.referenceSurface}>
        <Text style={styles.referenceLabel}>{t("speaking.referenceLabel")}</Text>
        {exercise.referenceScriptText ? (
          <ScriptText
            mode={mongolianScriptMode}
            text={exercise.referenceScriptText}
            testID="exercise-speak-reference-script"
          />
        ) : (
          <Text style={styles.referenceText}>{t(exercise.referenceTextKey)}</Text>
        )}
      </LessonAnswerSurface>

      <LessonAnswerSurface>
        <AudioControls controller={audioController} disabled={disabled} />
        <Text style={styles.attemptLabel} testID="exercise-speak-attempt">
          {t("speaking.attempt", {
            current: Math.min(attemptIndex, exercise.attemptLimit),
            total: exercise.attemptLimit,
          })}
        </Text>
      </LessonAnswerSurface>

      {permissionState !== "granted" ? (
        <LessonAnswerSurface style={styles.permissionSurface}>
          <Text style={styles.permissionCopy} testID="exercise-speak-permission-copy">
            {t(permissionCopyKey)}
          </Text>
          <LessonActionRow>
            <LessonSecondaryActionButton
              disabled={disabled}
              label={t("speaking.actions.requestPermission")}
              onPress={() => {
                void onRequestPermission?.();
              }}
              testID="exercise-speak-request-permission"
            />
            <LessonPrimaryActionButton
              disabled={!canContinueWithoutMic}
              label={t("speaking.actions.continueWithoutMic")}
              onPress={() =>
                onSubmit({
                  status: mapPermissionStatusToAnswer(permissionState),
                  attemptIndex,
                  recordingUri: null,
                  durationMs: null,
                })
              }
              testID="exercise-speak-continue-without-mic"
            />
          </LessonActionRow>
        </LessonAnswerSurface>
      ) : (
        <View style={styles.recordingBlock}>
          <Pressable
            accessibilityRole="button"
            disabled={!canRecord}
            onPress={() =>
              setRecordingDraft({
                uri: `memory://speak-repeat/${exercise.id}/${attemptIndex}`,
                durationMs: 1800,
              })
            }
            style={({ pressed }) => [
              styles.recordButton,
              !canRecord && styles.buttonDisabled,
              pressed && canRecord && styles.buttonPressed,
            ]}
            testID="exercise-speak-record"
          >
            <Text style={styles.recordButtonText}>{t("speaking.actions.record")}</Text>
          </Pressable>

          {hasReachedAttemptLimit && recordingDraft === null ? (
            <Text style={styles.attemptLimitLabel} testID="exercise-speak-attempt-limit">
              {t("speaking.attemptLimitReached", { limit: exercise.attemptLimit })}
            </Text>
          ) : null}

          {recordingDraft ? (
            <LessonAnswerSurface style={styles.recordingReadySurface}>
              <Text style={styles.recordingReady} testID="exercise-speak-recording-ready">
                {t("speaking.recordingReady")}
              </Text>
              <LessonSecondaryActionButton
                disabled={disabled}
                label={t("speaking.actions.retryRecording")}
                onPress={() => setRecordingDraft(null)}
                testID="exercise-speak-recording-retry"
              />
            </LessonAnswerSurface>
          ) : null}

          <LessonPrimaryActionButton
            disabled={!canSubmitRecorded}
            label={t("actions.submit")}
            onPress={() =>
              onSubmit({
                status: "recorded",
                attemptIndex,
                recordingUri: recordingDraft?.uri ?? null,
                durationMs: recordingDraft?.durationMs ?? null,
              })
            }
            testID="exercise-submit"
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  referenceSurface: {
    backgroundColor: "rgba(224, 231, 255, 0.4)",
    borderColor: "rgba(99, 102, 241, 0.35)",
  },
  referenceLabel: {
    color: "#334155",
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "800",
    letterSpacing: 0.2,
    textTransform: "uppercase",
  },
  referenceText: {
    color: "#0F172A",
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "800",
  },
  attemptLabel: {
    marginTop: 10,
    fontSize: 12,
    lineHeight: 18,
    color: "#475569",
    fontWeight: "700",
  },
  permissionSurface: {
    backgroundColor: "rgba(226, 232, 240, 0.75)",
  },
  permissionCopy: {
    fontSize: 13,
    lineHeight: 18,
    color: "#334155",
    fontWeight: "700",
  },
  recordingBlock: {
    gap: 10,
  },
  recordingReadySurface: {
    gap: 10,
    paddingVertical: 10,
    backgroundColor: "rgba(224, 231, 255, 0.35)",
    borderColor: "rgba(99, 102, 241, 0.35)",
  },
  recordingReady: {
    fontSize: 13,
    lineHeight: 18,
    color: "#1E1B4B",
    fontWeight: "800",
  },
  attemptLimitLabel: {
    fontSize: 13,
    lineHeight: 18,
    color: "#B45309",
    fontWeight: "800",
  },
  recordButton: {
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(79, 70, 229, 0.55)",
    backgroundColor: "rgba(224, 231, 255, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  recordButtonText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "900",
    color: "#1E1B4B",
    letterSpacing: 0.1,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonPressed: {
    opacity: 0.86,
    transform: [{ scale: 0.99 }],
  },
});
