import { z } from "zod";
import {
  EXERCISE_DIFFICULTY_LEVELS,
  EXERCISE_DIFFICULTY_RANK,
  LessonExercise,
  LessonSessionPayload,
} from "../types/exercise";

const difficultySchema = z.enum(EXERCISE_DIFFICULTY_LEVELS);

const dualScriptTextSchema = z
  .object({
    cyrillic: z.string().trim().min(1),
    romanized: z.string().trim().min(1),
    audioAssetId: z.string().trim().min(1).nullable().optional(),
    meaningKey: z.string().trim().min(1).nullable().optional(),
  })
  .strict();

const choiceSchema = z
  .object({
    id: z.string().min(1),
    labelKey: z.string().min(1),
    scriptText: dualScriptTextSchema.optional(),
  })
  .strict();

const tokenSchema = z
  .object({
    id: z.string().min(1),
    labelKey: z.string().min(1),
    scriptText: dualScriptTextSchema.optional(),
  })
  .strict();

const baseExerciseSchema = z
  .object({
    id: z.string().min(1),
    sequenceOrder: z.number().int().positive(),
    difficulty: difficultySchema,
    promptKey: z.string().min(1),
    promptScriptText: dualScriptTextSchema.optional(),
    instructionKey: z.string().min(1),
    hintKey: z.string().min(1),
    reinforcementKey: z.string().min(1),
  })
  .strict();

const rubricSchema = z
  .object({
    minWords: z.number().int().min(1).max(120),
    requiredPhrases: z.array(z.string().trim().min(1)).min(1),
    targetGrammar: z.array(z.string().trim().min(1)).min(1),
    punctuationRequired: z.boolean().optional(),
  })
  .strict();

const addDuplicateIdIssues = (
  values: string[],
  path: Array<string | number>,
  messagePrefix: string,
  context: z.RefinementCtx
) => {
  const counts = new Map<string, number>();

  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  for (const [value, count] of counts.entries()) {
    if (count > 1) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path,
        message: `${messagePrefix}: ${value}`,
      });
    }
  }
};

const multipleChoiceExerciseSchema = baseExerciseSchema
  .extend({
    type: z.literal("multiple_choice"),
    choices: z.array(choiceSchema).min(2),
    correctChoiceId: z.string().min(1),
  })
  .superRefine((exercise, context) => {
    addDuplicateIdIssues(
      exercise.choices.map((choice) => choice.id),
      ["choices"],
      "Duplicate choice id",
      context
    );

    if (!exercise.choices.some((choice) => choice.id === exercise.correctChoiceId)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["correctChoiceId"],
        message: "correctChoiceId must reference an existing choice id.",
      });
    }
  });

const grammarTipExerciseSchema = baseExerciseSchema
  .extend({
    type: z.literal("grammar_tip"),
    ruleKey: z.string().min(1),
    explanationKey: z.string().min(1),
    exampleKeys: z.array(z.string().min(1)).min(2).max(4),
    mistakeKey: z.string().min(1),
    checkPromptKey: z.string().min(1),
    checkChoices: z.array(choiceSchema).min(2),
    correctChoiceId: z.string().min(1),
  })
  .superRefine((exercise, context) => {
    addDuplicateIdIssues(
      exercise.checkChoices.map((choice) => choice.id),
      ["checkChoices"],
      "Duplicate grammar check choice id",
      context
    );

    if (!exercise.checkChoices.some((choice) => choice.id === exercise.correctChoiceId)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["correctChoiceId"],
        message: "correctChoiceId must reference an existing grammar check choice id.",
      });
    }
  });

const tapOrderExerciseSchema = baseExerciseSchema
  .extend({
    type: z.literal("tap_order"),
    tokens: z.array(tokenSchema).min(2),
    expectedOrder: z.array(z.string().min(1)).min(2),
  })
  .superRefine((exercise, context) => {
    const tokenIds = exercise.tokens.map((token) => token.id);
    addDuplicateIdIssues(tokenIds, ["tokens"], "Duplicate token id", context);
    addDuplicateIdIssues(exercise.expectedOrder, ["expectedOrder"], "Duplicate expected token", context);

    if (exercise.expectedOrder.length !== tokenIds.length) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["expectedOrder"],
        message: "expectedOrder must include exactly one entry per token.",
      });
      return;
    }

    for (const tokenId of exercise.expectedOrder) {
      if (!tokenIds.includes(tokenId)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["expectedOrder"],
          message: `expectedOrder contains unknown token id "${tokenId}".`,
        });
      }
    }
  });

const shortTextExerciseSchema = baseExerciseSchema.extend({
  type: z.literal("short_text"),
  acceptedAnswers: z.array(z.string().min(1)).min(1),
  acceptedScriptAnswers: z.array(dualScriptTextSchema).optional(),
  caseSensitive: z.boolean().optional(),
});

const listenSelectExerciseSchema = baseExerciseSchema
  .extend({
    type: z.literal("listen_select"),
    audio: z
      .object({
        assetId: z.string().min(1),
        transcriptKey: z.string().min(1),
        transcriptScriptText: dualScriptTextSchema.optional(),
        autoplay: z.boolean(),
        replayEnabled: z.literal(true),
        speedOptions: z.array(z.number().positive()).min(1),
      })
      .strict(),
    choices: z.array(choiceSchema).min(2),
    correctChoiceId: z.string().min(1),
  })
  .superRefine((exercise, context) => {
    addDuplicateIdIssues(
      exercise.choices.map((choice) => choice.id),
      ["choices"],
      "Duplicate choice id",
      context
    );

    if (!exercise.choices.some((choice) => choice.id === exercise.correctChoiceId)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["correctChoiceId"],
        message: "correctChoiceId must reference an existing choice id.",
      });
    }
  });

const listenTypeExerciseSchema = baseExerciseSchema.extend({
  type: z.literal("listen_type"),
  audio: z
    .object({
      assetId: z.string().min(1),
      transcriptKey: z.string().min(1),
      transcriptScriptText: dualScriptTextSchema.optional(),
      autoplay: z.boolean(),
      replayEnabled: z.literal(true),
      speedOptions: z.array(z.number().positive()).min(1),
    })
    .strict(),
  acceptedAnswers: z.array(z.string().min(1)).min(1),
  minWords: z.number().int().min(1).max(40).optional(),
});

const speakRepeatExerciseSchema = baseExerciseSchema.extend({
  type: z.literal("speak_repeat"),
  referenceTextKey: z.string().min(1),
  referenceScriptText: dualScriptTextSchema.optional(),
  referenceAudio: z
    .object({
      assetId: z.string().min(1),
      autoplay: z.boolean(),
      replayEnabled: z.literal(true),
      speedOptions: z.array(z.number().positive()).min(1),
    })
    .strict(),
  attemptLimit: z.number().int().min(1).max(5),
  hintPolicyKey: z.string().min(1),
});

const guidedWritingExerciseSchema = baseExerciseSchema.extend({
  type: z.literal("guided_writing"),
  scenarioKey: z.string().min(1),
  modelAnswerKey: z.string().min(1),
  rubric: rubricSchema,
});

const conversationReplyExerciseSchema = baseExerciseSchema.extend({
  type: z.literal("conversation_reply"),
  scenarioKey: z.string().min(1),
  speakerLineKey: z.string().min(1),
  rubric: rubricSchema,
});

export const exerciseSchema = z.discriminatedUnion("type", [
  grammarTipExerciseSchema,
  multipleChoiceExerciseSchema,
  tapOrderExerciseSchema,
  shortTextExerciseSchema,
  listenSelectExerciseSchema,
  listenTypeExerciseSchema,
  speakRepeatExerciseSchema,
  guidedWritingExerciseSchema,
  conversationReplyExerciseSchema,
]);

export const lessonSessionPayloadSchema = z
  .object({
    lessonId: z.string().min(1),
    titleKey: z.string().min(1),
    objectiveKey: z.string().min(1),
    exercises: z.array(exerciseSchema).min(8).max(12),
  })
  .strict()
  .superRefine((payload, context) => {
    const orderedExercises = [...payload.exercises].sort(
      (left, right) => left.sequenceOrder - right.sequenceOrder
    );

    addDuplicateIdIssues(
      payload.exercises.map((exercise) => exercise.id),
      ["exercises", "id"],
      "Duplicate exercise id",
      context
    );

    orderedExercises.forEach((exercise, index) => {
      const expectedOrder = index + 1;
      if (exercise.sequenceOrder !== expectedOrder) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["exercises", index, "sequenceOrder"],
          message: `Exercise sequenceOrder must be sequential starting at 1. Expected ${expectedOrder}, received ${exercise.sequenceOrder}.`,
        });
      }

      const previous = orderedExercises[index - 1];
      if (!previous) {
        return;
      }

      const previousRank = EXERCISE_DIFFICULTY_RANK[previous.difficulty];
      const currentRank = EXERCISE_DIFFICULTY_RANK[exercise.difficulty];

      if (currentRank < previousRank) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["exercises", index, "difficulty"],
          message: `Difficulty cannot regress from ${previous.difficulty} to ${exercise.difficulty}.`,
        });
      }
    });
  });

export const parseExercise = (input: unknown): LessonExercise => {
  return exerciseSchema.parse(input);
};

export const parseLessonSessionPayload = (input: unknown): LessonSessionPayload => {
  return lessonSessionPayloadSchema.parse(input);
};
