import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { LessonAudioController } from "../audio/useLessonAudioController";
import { LessonActionRow, LessonSecondaryActionButton } from "./LessonExercisePresentation";

type Props = {
  controller?: LessonAudioController;
  disabled?: boolean;
};

const isSlowPlaybackRate = (rate: number): boolean => {
  return rate <= 0.75;
};

export function AudioControls({ controller, disabled = false }: Props) {
  const { t } = useTranslation("lesson");

  const isReady = Boolean(controller?.canReplay);
  const playbackState = controller?.playbackState ?? "idle";
  const speedLabel = isSlowPlaybackRate(controller?.playbackRate ?? 1)
    ? t("audio.controls.speedSlow")
    : t("audio.controls.speedNormal");
  const statusKey = `audio.status.${playbackState}`;

  return (
    <View style={styles.container}>
      <View style={styles.statusRow}>
        <Text style={styles.statusLabel} testID="exercise-listen-audio-status">
          {t(statusKey)}
        </Text>
        {controller && controller.replayCount > 0 ? (
          <Text style={styles.replayCount} testID="exercise-listen-replay-count">
            {t("status.replayCount", { count: controller.replayCount })}
          </Text>
        ) : null}
      </View>
      <LessonActionRow testID="lesson-audio-controls">
        <LessonSecondaryActionButton
          disabled={!isReady || disabled}
          label={t("audio.controls.replay")}
          onPress={() => {
            void controller?.replay();
          }}
          testID="exercise-listen-replay"
        />
        <LessonSecondaryActionButton
          disabled={!isReady || disabled}
          label={t("audio.controls.speedToggle", { speed: speedLabel })}
          onPress={() => {
            void controller?.togglePlaybackRate();
          }}
          testID="exercise-listen-speed"
        />
        {controller?.canRetry ? (
          <LessonSecondaryActionButton
            disabled={disabled}
            label={t("audio.controls.retry")}
            onPress={() => {
              controller.retryLoad();
            }}
            testID="exercise-listen-audio-retry"
          />
        ) : null}
      </LessonActionRow>
      {controller?.errorKey ? (
        <Text style={styles.errorLabel} testID="exercise-listen-audio-error">
          {t(controller.errorKey)}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  statusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusLabel: {
    fontSize: 12,
    lineHeight: 18,
    color: "#334155",
    fontWeight: "800",
  },
  replayCount: {
    fontSize: 12,
    lineHeight: 18,
    color: "#475569",
    fontWeight: "700",
  },
  errorLabel: {
    fontSize: 12,
    lineHeight: 18,
    color: "#B91C1C",
  },
});
