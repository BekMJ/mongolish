import { z } from "zod";
import {
  DEFAULT_LEARNING_DIRECTION_ID,
  LearningDirectionId,
  resolveLearningDirectionId,
} from "../../curriculum/types/learningDirection";
import { ExerciseType } from "../../lesson/types/exercise";
import type {
  MistakeLedger,
  MistakeLedgerRecord,
} from "./mistakeLedgerStorage";
import type { SpeakingAttemptEvent } from "../../speaking/storage/speakingAttemptStorage";

export const SHARED_PERSONALIZATION_SCHEMA_VERSION = 1 as const;

export type SharedPersonalizationLessonState = {
  lessonId: string;
  learningDirectionId: LearningDirectionId;
  totalMistakes: number;
  lastMistakeAt: string | null;
  byExerciseType: Partial<Record<ExerciseType, number>>;
  recentHintKeys: string[];
  needsWorkSpeakingAttempts: number;
  lastNeedsWorkAt: string | null;
};

export type SharedPersonalizationState = {
  version: typeof SHARED_PERSONALIZATION_SCHEMA_VERSION;
  lessons: Record<string, SharedPersonalizationLessonState>;
  updatedAt: string;
};

type SharedPersonalizationStateInput = {
  learningDirectionId?: LearningDirectionId;
  mistakeLedger: MistakeLedger;
  speakingAttempts: SpeakingAttemptEvent[];
};

const MAX_HINT_KEYS = 5;
const ISO_EPOCH = new Date(0).toISOString();

const isoDateTimeSchema = z.string().datetime({ offset: true });
const optionalIsoDateTimeSchema = isoDateTimeSchema.nullable();
const exerciseTypeCountsSchema: z.ZodType<Partial<Record<ExerciseType, number>>> = z
  .object({
    grammar_tip: z.number().int().nonnegative().optional(),
    multiple_choice: z.number().int().nonnegative().optional(),
    tap_order: z.number().int().nonnegative().optional(),
    short_text: z.number().int().nonnegative().optional(),
    listen_select: z.number().int().nonnegative().optional(),
    listen_type: z.number().int().nonnegative().optional(),
    speak_repeat: z.number().int().nonnegative().optional(),
    guided_writing: z.number().int().nonnegative().optional(),
    conversation_reply: z.number().int().nonnegative().optional(),
  })
  .strict();
const lessonStateSchema: z.ZodType<SharedPersonalizationLessonState> = z
  .object({
    lessonId: z.string().min(1),
    learningDirectionId: z.enum(["mn_to_en", "en_to_mn"]),
    totalMistakes: z.number().int().nonnegative(),
    lastMistakeAt: optionalIsoDateTimeSchema,
    byExerciseType: exerciseTypeCountsSchema,
    recentHintKeys: z.array(z.string().min(1)).max(MAX_HINT_KEYS),
    needsWorkSpeakingAttempts: z.number().int().nonnegative(),
    lastNeedsWorkAt: optionalIsoDateTimeSchema,
  })
  .strict();
const sharedPersonalizationStateSchema: z.ZodType<SharedPersonalizationState> = z
  .object({
    version: z.literal(SHARED_PERSONALIZATION_SCHEMA_VERSION),
    lessons: z.record(z.string().min(1), lessonStateSchema),
    updatedAt: isoDateTimeSchema,
  })
  .strict();

const normalizeCount = (value: number | undefined): number => {
  if (!Number.isFinite(value) || value === undefined || value < 0) {
    return 0;
  }

  return Math.round(value);
};

const normalizeIsoDateTime = (value: string | null | undefined): string | null => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  const parsed = Date.parse(trimmed);

  if (Number.isNaN(parsed)) {
    return null;
  }

  return new Date(parsed).toISOString();
};

const latestTimestamp = (
  left: string | null | undefined,
  right: string | null | undefined
): string | null => {
  const normalizedLeft = normalizeIsoDateTime(left);
  const normalizedRight = normalizeIsoDateTime(right);

  if (normalizedLeft && normalizedRight) {
    return Date.parse(normalizedLeft) >= Date.parse(normalizedRight)
      ? normalizedLeft
      : normalizedRight;
  }

  return normalizedLeft ?? normalizedRight ?? null;
};

const dedupeHintKeys = (keys: string[]): string[] => {
  return Array.from(
    new Set(
      keys
        .map((key) => key.trim())
        .filter((key) => key.length > 0)
    )
  ).slice(0, MAX_HINT_KEYS);
};

const lessonActivityAt = (lesson: SharedPersonalizationLessonState | null | undefined): string | null => {
  if (!lesson) {
    return null;
  }

  return latestTimestamp(lesson.lastMistakeAt, lesson.lastNeedsWorkAt);
};

const sumExerciseTypeCounts = (
  left: Partial<Record<ExerciseType, number>> = {},
  right: Partial<Record<ExerciseType, number>> = {}
): Partial<Record<ExerciseType, number>> => {
  const exerciseTypes = new Set<ExerciseType>([
    ...Object.keys(left),
    ...Object.keys(right),
  ] as ExerciseType[]);

  return Object.fromEntries(
    Array.from(exerciseTypes)
      .sort((a, b) => a.localeCompare(b))
      .map((exerciseType) => {
        const total =
          normalizeCount(left[exerciseType]) + normalizeCount(right[exerciseType]);
        return [exerciseType, total] as const;
      })
      .filter((entry): entry is readonly [ExerciseType, number] => entry[1] > 0)
  );
};

const normalizeLessonState = (
  input: Partial<SharedPersonalizationLessonState> & { lessonId: string }
): SharedPersonalizationLessonState => {
  return lessonStateSchema.parse({
    lessonId: input.lessonId,
    learningDirectionId: resolveLearningDirectionId(input.learningDirectionId),
    totalMistakes: normalizeCount(input.totalMistakes),
    lastMistakeAt: normalizeIsoDateTime(input.lastMistakeAt),
    byExerciseType: sumExerciseTypeCounts(input.byExerciseType),
    recentHintKeys: dedupeHintKeys(input.recentHintKeys ?? []),
    needsWorkSpeakingAttempts: normalizeCount(input.needsWorkSpeakingAttempts),
    lastNeedsWorkAt: normalizeIsoDateTime(input.lastNeedsWorkAt),
  });
};

const buildStateUpdatedAt = (
  lessons: Record<string, SharedPersonalizationLessonState>
): string => {
  const latest = Object.values(lessons).reduce<string | null>((currentLatest, lesson) => {
    return latestTimestamp(currentLatest, lessonActivityAt(lesson));
  }, null);

  return latest ?? ISO_EPOCH;
};

const createEmptyState = (): SharedPersonalizationState => ({
  version: SHARED_PERSONALIZATION_SCHEMA_VERSION,
  lessons: {},
  updatedAt: ISO_EPOCH,
});

export const createEmptySharedPersonalizationState = (): SharedPersonalizationState => {
  return createEmptyState();
};

export const normalizeSharedPersonalizationState = (
  input: Partial<SharedPersonalizationState> | SharedPersonalizationState | undefined
): SharedPersonalizationState => {
  const lessonEntries = Object.entries(input?.lessons ?? {}).map(([lessonId, lesson]) => {
    return [lessonId, normalizeLessonState({ ...lesson, lessonId: lesson?.lessonId ?? lessonId })] as const;
  });
  const lessons = Object.fromEntries(
    lessonEntries.filter(([, lesson]) => {
      return lesson.totalMistakes > 0 || lesson.needsWorkSpeakingAttempts > 0;
    })
  );

  return sharedPersonalizationStateSchema.parse({
    version: SHARED_PERSONALIZATION_SCHEMA_VERSION,
    lessons,
    updatedAt: normalizeIsoDateTime(input?.updatedAt) ?? buildStateUpdatedAt(lessons),
  });
};

const toLessonStateFromMistakeRecord = (
  lessonId: string,
  record: MistakeLedgerRecord | undefined,
  learningDirectionId: LearningDirectionId
): SharedPersonalizationLessonState => {
  return normalizeLessonState({
    lessonId,
    learningDirectionId,
    totalMistakes: record?.totalMistakes ?? 0,
    lastMistakeAt: record?.lastMistakeAt ?? null,
    byExerciseType: record?.byExerciseType ?? {},
    recentHintKeys: record?.recentHintKeys ?? [],
    needsWorkSpeakingAttempts: 0,
    lastNeedsWorkAt: null,
  });
};

export const buildSharedPersonalizationState = ({
  learningDirectionId = DEFAULT_LEARNING_DIRECTION_ID,
  mistakeLedger,
  speakingAttempts,
}: SharedPersonalizationStateInput): SharedPersonalizationState => {
  const normalizedDirectionId = resolveLearningDirectionId(learningDirectionId);
  const lessonIds = new Set<string>(Object.keys(mistakeLedger));

  speakingAttempts.forEach((attempt) => {
    if (attempt.band === "needs_work") {
      lessonIds.add(attempt.lessonId);
    }
  });

  const lessons = Object.fromEntries(
    Array.from(lessonIds)
      .sort((left, right) => left.localeCompare(right))
      .map((lessonId) => {
        const base = toLessonStateFromMistakeRecord(
          lessonId,
          mistakeLedger[lessonId],
          normalizedDirectionId
        );
        const lessonAttempts = speakingAttempts.filter((attempt) => {
          return attempt.lessonId === lessonId && attempt.band === "needs_work";
        });
        const latestNeedsWorkAt = lessonAttempts.reduce<string | null>((currentLatest, attempt) => {
          return latestTimestamp(currentLatest, attempt.capturedAt);
        }, null);

        return [
          lessonId,
          normalizeLessonState({
            ...base,
            learningDirectionId: normalizedDirectionId,
            needsWorkSpeakingAttempts: lessonAttempts.length,
            lastNeedsWorkAt: latestNeedsWorkAt,
          }),
        ] as const;
      })
      .filter(([, lesson]) => {
        return lesson.totalMistakes > 0 || lesson.needsWorkSpeakingAttempts > 0;
      })
  );

  return normalizeSharedPersonalizationState({
    version: SHARED_PERSONALIZATION_SCHEMA_VERSION,
    lessons,
    updatedAt: buildStateUpdatedAt(lessons),
  });
};

export const hasSharedPersonalizationHistory = (
  state: SharedPersonalizationState
): boolean => {
  return Object.keys(state.lessons).length > 0;
};

export const mergeSharedPersonalizationLessonStates = (
  left?: SharedPersonalizationLessonState | null,
  right?: SharedPersonalizationLessonState | null
): SharedPersonalizationLessonState => {
  const fallbackLessonId = left?.lessonId ?? right?.lessonId ?? "";
  const leftDirectionId = resolveLearningDirectionId(left?.learningDirectionId);
  const rightDirectionId = resolveLearningDirectionId(right?.learningDirectionId);
  const resolvedDirectionId = left ? leftDirectionId : rightDirectionId;

  if (left && right && leftDirectionId !== rightDirectionId) {
    return normalizeLessonState(
      lessonActivityAt(right) && (!lessonActivityAt(left) || Date.parse(lessonActivityAt(right) as string) >= Date.parse(lessonActivityAt(left) as string))
        ? right
        : left
    );
  }

  const leftActivity = lessonActivityAt(left);
  const rightActivity = lessonActivityAt(right);
  const preferRight =
    Boolean(rightActivity) &&
    (!leftActivity || Date.parse(rightActivity as string) >= Date.parse(leftActivity));
  const primaryHints = preferRight ? right?.recentHintKeys ?? [] : left?.recentHintKeys ?? [];
  const secondaryHints = preferRight ? left?.recentHintKeys ?? [] : right?.recentHintKeys ?? [];

  return normalizeLessonState({
    lessonId: fallbackLessonId,
    learningDirectionId: resolvedDirectionId,
    totalMistakes: normalizeCount(left?.totalMistakes) + normalizeCount(right?.totalMistakes),
    lastMistakeAt: latestTimestamp(left?.lastMistakeAt, right?.lastMistakeAt),
    byExerciseType: sumExerciseTypeCounts(left?.byExerciseType, right?.byExerciseType),
    recentHintKeys: [...primaryHints, ...secondaryHints],
    needsWorkSpeakingAttempts:
      normalizeCount(left?.needsWorkSpeakingAttempts) +
      normalizeCount(right?.needsWorkSpeakingAttempts),
    lastNeedsWorkAt: latestTimestamp(left?.lastNeedsWorkAt, right?.lastNeedsWorkAt),
  });
};

export const mergeSharedPersonalizationStates = (
  left: SharedPersonalizationState = createEmptyState(),
  right: SharedPersonalizationState = createEmptyState()
): SharedPersonalizationState => {
  const normalizedLeft = normalizeSharedPersonalizationState(left);
  const normalizedRight = normalizeSharedPersonalizationState(right);
  const lessonIds = Array.from(
    new Set([
      ...Object.keys(normalizedLeft.lessons),
      ...Object.keys(normalizedRight.lessons),
    ])
  ).sort((a, b) => a.localeCompare(b));
  const lessons = Object.fromEntries(
    lessonIds
      .flatMap((lessonId) => {
        const leftLesson = normalizedLeft.lessons[lessonId];
        const rightLesson = normalizedRight.lessons[lessonId];
        const leftDirectionId = leftLesson ? resolveLearningDirectionId(leftLesson.learningDirectionId) : null;
        const rightDirectionId = rightLesson ? resolveLearningDirectionId(rightLesson.learningDirectionId) : null;

        if (leftLesson && rightLesson && leftDirectionId !== rightDirectionId) {
          return [
            [`${leftDirectionId}:${lessonId}`, leftLesson],
            [`${rightDirectionId}:${lessonId}`, rightLesson],
          ] as const;
        }

        return [
          [
            lessonId,
            mergeSharedPersonalizationLessonStates(leftLesson, rightLesson),
          ] as const,
        ];
      })
      .filter(([, lesson]) => {
        return lesson.totalMistakes > 0 || lesson.needsWorkSpeakingAttempts > 0;
      })
  );

  return normalizeSharedPersonalizationState({
    version: SHARED_PERSONALIZATION_SCHEMA_VERSION,
    lessons,
    updatedAt: latestTimestamp(normalizedLeft.updatedAt, normalizedRight.updatedAt) ?? buildStateUpdatedAt(lessons),
  });
};

export const buildUnsyncedSharedPersonalizationState = (
  local: SharedPersonalizationState,
  confirmed: SharedPersonalizationState
): SharedPersonalizationState => {
  const normalizedLocal = normalizeSharedPersonalizationState(local);
  const normalizedConfirmed = normalizeSharedPersonalizationState(confirmed);
  const lessonIds = Object.keys(normalizedLocal.lessons).sort((a, b) => a.localeCompare(b));
  const lessons = Object.fromEntries(
    lessonIds
      .map((lessonId) => {
        const localLesson = normalizedLocal.lessons[lessonId];
        const confirmedLesson = normalizedConfirmed.lessons[lessonId];
        const deltaByExerciseType = Object.fromEntries(
          Object.keys(localLesson.byExerciseType)
            .sort((a, b) => a.localeCompare(b))
            .map((exerciseType) => {
              const delta =
                normalizeCount(
                  localLesson.byExerciseType[exerciseType as ExerciseType]
                ) -
                normalizeCount(
                  confirmedLesson?.byExerciseType[exerciseType as ExerciseType]
                );

              return [exerciseType, Math.max(delta, 0)] as const;
            })
            .filter(
              (entry): entry is readonly [string, number] => entry[1] > 0
            )
        ) as Partial<Record<ExerciseType, number>>;
        const deltaLesson = normalizeLessonState({
          lessonId,
          learningDirectionId: localLesson.learningDirectionId,
          totalMistakes: Math.max(
            localLesson.totalMistakes - normalizeCount(confirmedLesson?.totalMistakes),
            0
          ),
          lastMistakeAt: localLesson.lastMistakeAt,
          byExerciseType: deltaByExerciseType,
          recentHintKeys: localLesson.recentHintKeys,
          needsWorkSpeakingAttempts: Math.max(
            localLesson.needsWorkSpeakingAttempts -
              normalizeCount(confirmedLesson?.needsWorkSpeakingAttempts),
            0
          ),
          lastNeedsWorkAt: localLesson.lastNeedsWorkAt,
        });

        return [lessonId, deltaLesson] as const;
      })
      .filter(([, lesson]) => {
        return lesson.totalMistakes > 0 || lesson.needsWorkSpeakingAttempts > 0;
      })
  );

  return normalizeSharedPersonalizationState({
    version: SHARED_PERSONALIZATION_SCHEMA_VERSION,
    lessons,
    updatedAt: buildStateUpdatedAt(lessons),
  });
};
