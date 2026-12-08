import type { DualScriptText } from "../../curriculum/types/scriptPresentation";

export const EXERCISE_TYPES = [
  "grammar_tip",
  "multiple_choice",
  "tap_order",
  "short_text",
  "listen_select",
  "listen_type",
  "speak_repeat",
  "guided_writing",
  "conversation_reply",
] as const;

export type ExerciseType = (typeof EXERCISE_TYPES)[number];

export const EXERCISE_DIFFICULTY_LEVELS = ["easy", "medium", "hard"] as const;

export type ExerciseDifficultyLevel = (typeof EXERCISE_DIFFICULTY_LEVELS)[number];

export const EXERCISE_DIFFICULTY_RANK: Record<ExerciseDifficultyLevel, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

export type ExerciseChoice = {
  id: string;
  labelKey: string;
  scriptText?: DualScriptText;
};

export type ExerciseToken = {
  id: string;
  labelKey: string;
  scriptText?: DualScriptText;
};

export type ExerciseBase = {
  id: string;
  type: ExerciseType;
  sequenceOrder: number;
  difficulty: ExerciseDifficultyLevel;
  promptKey: string;
  promptScriptText?: DualScriptText;
  instructionKey: string;
  hintKey: string;
  reinforcementKey: string;
};

export type GrammarTipExercise = ExerciseBase & {
  type: "grammar_tip";
  ruleKey: string;
  explanationKey: string;
  exampleKeys: string[];
  mistakeKey: string;
  checkPromptKey: string;
  checkChoices: ExerciseChoice[];
  correctChoiceId: string;
};

export type MultipleChoiceExercise = ExerciseBase & {
  type: "multiple_choice";
  choices: ExerciseChoice[];
  correctChoiceId: string;
};

export type TapOrderExercise = ExerciseBase & {
  type: "tap_order";
  tokens: ExerciseToken[];
  expectedOrder: string[];
};

export type ShortTextExercise = ExerciseBase & {
  type: "short_text";
  acceptedAnswers: string[];
  acceptedScriptAnswers?: DualScriptText[];
  caseSensitive?: boolean;
};

export type ListenSelectAudioMetadata = {
  assetId: string;
  transcriptKey: string;
  transcriptScriptText?: DualScriptText;
  autoplay: boolean;
  replayEnabled: boolean;
  speedOptions: number[];
};

export type ListenSelectExercise = ExerciseBase & {
  type: "listen_select";
  audio: ListenSelectAudioMetadata;
  choices: ExerciseChoice[];
  correctChoiceId: string;
};

export type ListenTypeExercise = ExerciseBase & {
  type: "listen_type";
  audio: ListenSelectAudioMetadata;
  acceptedAnswers: string[];
  minWords?: number;
};

export type SpeakRepeatAudioMetadata = {
  assetId: string;
  autoplay: boolean;
  replayEnabled: boolean;
  speedOptions: number[];
};

export type SpeakRepeatExercise = ExerciseBase & {
  type: "speak_repeat";
  referenceTextKey: string;
  referenceScriptText?: DualScriptText;
  referenceAudio: SpeakRepeatAudioMetadata;
  attemptLimit: number;
  hintPolicyKey: string;
};

export type LocalRubric = {
  minWords: number;
  requiredPhrases: string[];
  targetGrammar: string[];
  punctuationRequired?: boolean;
};

export type GuidedWritingExercise = ExerciseBase & {
  type: "guided_writing";
  scenarioKey: string;
  modelAnswerKey: string;
  rubric: LocalRubric;
};

export type ConversationReplyExercise = ExerciseBase & {
  type: "conversation_reply";
  scenarioKey: string;
  speakerLineKey: string;
  rubric: LocalRubric;
};

export type LessonExercise =
  | GrammarTipExercise
  | MultipleChoiceExercise
  | TapOrderExercise
  | ShortTextExercise
  | ListenSelectExercise
  | ListenTypeExercise
  | SpeakRepeatExercise
  | GuidedWritingExercise
  | ConversationReplyExercise;

export type LessonSessionPayload = {
  lessonId: string;
  titleKey: string;
  objectiveKey: string;
  exercises: LessonExercise[];
};

export type ExerciseByType<T extends ExerciseType> = Extract<LessonExercise, { type: T }>;

export type SpeakRepeatAnswerStatus = "recorded" | "permission_denied" | "unavailable";

export type SpeakRepeatAnswer = {
  status: SpeakRepeatAnswerStatus;
  attemptIndex: number;
  recordingUri: string | null;
  durationMs: number | null;
};

export type ExerciseAnswerMap = {
  grammar_tip: string;
  multiple_choice: string;
  tap_order: string[];
  short_text: string;
  listen_select: string;
  listen_type: string;
  speak_repeat: SpeakRepeatAnswer;
  guided_writing: string;
  conversation_reply: string;
};

export type ExerciseAnswer = ExerciseAnswerMap[ExerciseType];

export type ExerciseAnswerFor<T extends ExerciseType> = ExerciseAnswerMap[T];
