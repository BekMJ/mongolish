import { StyleSheet, Text, View } from "react-native";
import { LessonAudioController } from "../audio/useLessonAudioController";
import type { MongolianScriptDisplayMode } from "../../curriculum/types/scriptPresentation";
import {
  ExerciseAnswer,
  LessonExercise,
} from "../types/exercise";
import { ConversationReplyExercise } from "./renderers/ConversationReplyExercise";
import { GrammarTipExercise } from "./renderers/GrammarTipExercise";
import { GuidedWritingExercise } from "./renderers/GuidedWritingExercise";
import { ListenSelectExercise } from "./renderers/ListenSelectExercise";
import { ListenTypeExercise } from "./renderers/ListenTypeExercise";
import { MultipleChoiceExercise } from "./renderers/MultipleChoiceExercise";
import { ShortTextExercise } from "./renderers/ShortTextExercise";
import { SpeakRepeatExercise } from "./renderers/SpeakRepeatExercise";
import { TapOrderExercise } from "./renderers/TapOrderExercise";
export {
  LessonActionRow,
  LessonAnswerSurface,
  LessonPrimaryActionButton,
  LessonPrompt,
  LessonSecondaryActionButton,
  LessonSupportCopy,
} from "./LessonExercisePresentation";

export type SpeakRepeatPermissionState = "unknown" | "granted" | "denied" | "unavailable";

export type ExerciseRendererBaseProps = {
  onSubmit: (answer: ExerciseAnswer) => void;
  disabled?: boolean;
  attemptCount: number;
  showTranscript?: boolean;
  listenSelectAudioController?: LessonAudioController;
  speakRepeatAudioController?: LessonAudioController;
  speakingPermissionState?: SpeakRepeatPermissionState;
  onRequestSpeakingPermission?: () => Promise<SpeakRepeatPermissionState>;
  mongolianScriptMode?: MongolianScriptDisplayMode;
};

export const EXERCISE_RENDERERS = {
  grammar_tip: GrammarTipExercise,
  multiple_choice: MultipleChoiceExercise,
  tap_order: TapOrderExercise,
  short_text: ShortTextExercise,
  listen_select: ListenSelectExercise,
  listen_type: ListenTypeExercise,
  speak_repeat: SpeakRepeatExercise,
  guided_writing: GuidedWritingExercise,
  conversation_reply: ConversationReplyExercise,
};

export const EXERCISE_RENDERER_TYPES = Object.keys(EXERCISE_RENDERERS).sort();

type Props = ExerciseRendererBaseProps & {
  exercise: LessonExercise;
};

export function ExerciseRenderer({
  exercise,
  onSubmit,
  disabled = false,
  attemptCount,
  showTranscript = false,
  listenSelectAudioController,
  speakRepeatAudioController,
  speakingPermissionState = "unknown",
  onRequestSpeakingPermission,
  mongolianScriptMode = "dual_script",
}: Props) {
  switch (exercise.type) {
    case "grammar_tip":
      return (
        <GrammarTipExercise
          disabled={disabled}
          exercise={exercise}
          onSubmit={onSubmit}
        />
      );
    case "multiple_choice":
      return (
        <MultipleChoiceExercise
          attemptCount={attemptCount}
          disabled={disabled}
          exercise={exercise}
          mongolianScriptMode={mongolianScriptMode}
          onSubmit={onSubmit}
        />
      );
    case "tap_order":
      return (
        <TapOrderExercise
          attemptCount={attemptCount}
          disabled={disabled}
          exercise={exercise}
          mongolianScriptMode={mongolianScriptMode}
          onSubmit={onSubmit}
        />
      );
    case "short_text":
      return (
        <ShortTextExercise
          attemptCount={attemptCount}
          disabled={disabled}
          exercise={exercise}
          mongolianScriptMode={mongolianScriptMode}
          onSubmit={onSubmit}
        />
      );
    case "listen_select":
      return (
        <ListenSelectExercise
          attemptCount={attemptCount}
          audioController={listenSelectAudioController}
          disabled={disabled}
          exercise={exercise}
          mongolianScriptMode={mongolianScriptMode}
          onSubmit={onSubmit}
          showTranscript={showTranscript}
        />
      );
    case "listen_type":
      return (
        <ListenTypeExercise
          audioController={listenSelectAudioController}
          disabled={disabled}
          exercise={exercise}
          mongolianScriptMode={mongolianScriptMode}
          onSubmit={onSubmit}
          showTranscript={showTranscript}
        />
      );
    case "speak_repeat":
      return (
        <SpeakRepeatExercise
          attemptCount={attemptCount}
          audioController={speakRepeatAudioController}
          disabled={disabled}
          exercise={exercise}
          mongolianScriptMode={mongolianScriptMode}
          onRequestPermission={onRequestSpeakingPermission}
          onSubmit={onSubmit}
          permissionState={speakingPermissionState}
        />
      );
    case "guided_writing":
      return (
        <GuidedWritingExercise
          disabled={disabled}
          exercise={exercise}
          onSubmit={onSubmit}
        />
      );
    case "conversation_reply":
      return (
        <ConversationReplyExercise
          disabled={disabled}
          exercise={exercise}
          onSubmit={onSubmit}
        />
      );
    default:
      return (
        <View style={styles.unsupported} testID="exercise-renderer-unsupported">
          <Text style={styles.unsupportedText}>Unsupported exercise type.</Text>
        </View>
      );
  }
}

const styles = StyleSheet.create({
  unsupported: {
    borderRadius: 10,
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  unsupportedText: {
    color: "#991B1B",
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
  },
});
