import {
  buildLessonSequence,
  resolveLessonSequenceStage,
  selectCurrentLessonSequenceEntry,
} from "../features/lesson/sequencing/lessonSequence";
import type { LessonExercise } from "../features/lesson/types/exercise";

const exercise = (
  id: string,
  type: LessonExercise["type"],
  sequenceOrder: number
): LessonExercise => {
  const base = {
    id,
    type,
    sequenceOrder,
    difficulty: "easy" as const,
    promptKey: `prompts.${id}`,
    instructionKey: "instructions.multipleChoice",
    hintKey: "feedback.hints.greetingChoice",
    reinforcementKey: "feedback.reinforcement.greetingChoice",
  };

  switch (type) {
    case "grammar_tip":
      return {
        ...base,
        type,
        explanationKey: "grammar.default.explanation",
        ruleKey: "grammar.default.rule",
        exampleKeys: ["grammar.default.exampleOne"],
        mistakeKey: "grammar.default.commonMistake",
        checkPromptKey: "grammar.default.checkPrompt",
        checkChoices: [
          { id: "a", labelKey: "grammar.default.correct" },
          { id: "b", labelKey: "grammar.default.distractorOne" },
        ],
        correctChoiceId: "a",
      };
    case "multiple_choice":
      return {
        ...base,
        type,
        choices: [
          { id: "a", labelKey: "choices.a" },
          { id: "b", labelKey: "choices.b" },
        ],
        correctChoiceId: "a",
      };
    case "listen_select":
      return {
        ...base,
        type,
        audio: {
          assetId: "audio.a",
          autoplay: false,
          replayEnabled: true,
          speedOptions: [1, 0.75],
          transcriptKey: "transcript.a",
        },
        choices: [
          { id: "a", labelKey: "choices.a" },
          { id: "b", labelKey: "choices.b" },
        ],
        correctChoiceId: "a",
      };
    case "listen_type":
      return {
        ...base,
        type,
        audio: {
          assetId: "audio.a",
          autoplay: false,
          replayEnabled: true,
          speedOptions: [1, 0.75],
          transcriptKey: "transcript.a",
        },
        acceptedAnswers: ["hello"],
      };
    case "speak_repeat":
      return {
        ...base,
        type,
        referenceTextKey: "reference.hello",
        referenceAudio: {
          assetId: "audio.hello",
          autoplay: false,
          replayEnabled: true,
          speedOptions: [1, 0.75],
        },
        attemptLimit: 2,
        hintPolicyKey: "speaking.default",
      };
    case "tap_order":
      return {
        ...base,
        type,
        tokens: [
          { id: "hello", labelKey: "tokens.hello" },
          { id: "there", labelKey: "tokens.there" },
        ],
        expectedOrder: ["hello", "there"],
      };
    case "short_text":
      return {
        ...base,
        type,
        acceptedAnswers: ["hello"],
      };
    case "guided_writing":
      return {
        ...base,
        type,
        scenarioKey: "writing.default.scenario",
        modelAnswerKey: "writing.default.modelAnswer",
        rubric: {
          minWords: 3,
          requiredPhrases: ["hello"],
          targetGrammar: ["simple-present"],
        },
      };
    case "conversation_reply":
      return {
        ...base,
        type,
        scenarioKey: "conversation.default.scenario",
        speakerLineKey: "conversation.default.speakerLine",
        rubric: {
          minWords: 2,
          requiredPhrases: ["hello"],
          targetGrammar: ["simple-present"],
        },
      };
    default:
      return base as LessonExercise;
  }
};

describe("lesson sequencing", () => {
  it("maps each exercise type to a learner-facing stage", () => {
    expect(resolveLessonSequenceStage({ type: "grammar_tip" })).toBe("learn");
    expect(resolveLessonSequenceStage({ type: "multiple_choice" })).toBe("recognize");
    expect(resolveLessonSequenceStage({ type: "listen_select" })).toBe("listen");
    expect(resolveLessonSequenceStage({ type: "listen_type" })).toBe("listen");
    expect(resolveLessonSequenceStage({ type: "speak_repeat" })).toBe("speak");
    expect(resolveLessonSequenceStage({ type: "tap_order" })).toBe("build");
    expect(resolveLessonSequenceStage({ type: "short_text" })).toBe("type");
    expect(resolveLessonSequenceStage({ type: "guided_writing" })).toBe("write");
    expect(resolveLessonSequenceStage({ type: "conversation_reply" })).toBe("conversation");
  });

  it("builds stable sequence entries with total and repeated-stage counts", () => {
    const sequence = buildLessonSequence([
      exercise("learn", "grammar_tip", 1),
      exercise("choice", "multiple_choice", 2),
      exercise("listen-a", "listen_select", 3),
      exercise("listen-b", "listen_type", 4),
      exercise("speak", "speak_repeat", 5),
    ]);

    expect(sequence.map((entry) => entry.stageId)).toEqual([
      "learn",
      "recognize",
      "listen",
      "listen",
      "speak",
    ]);
    expect(sequence[0]).toMatchObject({
      exerciseId: "learn",
      stepNumber: 1,
      totalSteps: 5,
      stageOccurrence: 1,
      stageTotal: 1,
      labelKey: "sequence.stages.learn.label",
      descriptionKey: "sequence.stages.learn.description",
    });
    expect(sequence[2]).toMatchObject({
      stageId: "listen",
      stageOccurrence: 1,
      stageTotal: 2,
    });
    expect(sequence[3]).toMatchObject({
      stageId: "listen",
      stageOccurrence: 2,
      stageTotal: 2,
    });
  });

  it("selects the current sequence entry safely", () => {
    const exercises = [
      exercise("build", "tap_order", 1),
      exercise("type", "short_text", 2),
      exercise("write", "guided_writing", 3),
      exercise("reply", "conversation_reply", 4),
    ];

    expect(selectCurrentLessonSequenceEntry(exercises, 1)).toMatchObject({
      exerciseId: "type",
      stageId: "type",
      stepNumber: 2,
      totalSteps: 4,
    });
    expect(selectCurrentLessonSequenceEntry(exercises, -1)).toBeNull();
    expect(selectCurrentLessonSequenceEntry(exercises, 99)).toBeNull();
    expect(selectCurrentLessonSequenceEntry([], 0)).toBeNull();
  });
});
