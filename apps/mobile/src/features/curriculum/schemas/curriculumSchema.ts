import { z } from "zod";
import { ONBOARDING_INTENT_VALUES } from "../../onboarding/types/onboardingIntent";
import { CurriculumCourse } from "../types/curriculum";

const localeCodeSchema = z.enum(["mn", "en"]);

const passRuleSchema = z
  .object({
    minAccuracy: z.number().min(0).max(1),
    minCorrectAnswers: z.number().int().positive(),
  })
  .strict();

const nodeTypeSchema = z.enum(["lesson", "review", "checkpoint", "personalized_practice"]);
const difficultyBandSchema = z.enum(["intro", "easy", "medium", "hard", "adaptive"]);
const cefrLevelSchema = z.enum(["A0", "A1", "A2", "B1", "B2"]);
const sectionIdSchema = z.enum([
  "a0_foundations",
  "a1_survival",
  "a2_independence",
  "b1_functional",
  "b2_practical_fluency",
]);

const rewardProfileSchema = z
  .object({
    baseXp: z.number().int().nonnegative(),
    bonusXp: z.number().int().nonnegative(),
    gems: z.number().int().nonnegative(),
    chestEligible: z.boolean(),
  })
  .strict();

const curriculumUnitSchema = z
  .object({
    id: z.string().min(1),
    order: z.number().int().positive(),
    sectionId: sectionIdSchema.optional(),
    cefrLevel: cefrLevelSchema.optional(),
    communicationGoal: z.string().min(1).optional(),
    grammarFocus: z.string().min(1).optional(),
    estimatedMinutes: z.number().int().positive().optional(),
    titleKey: z.string().min(1),
    lessonIds: z.array(z.string().min(1)).min(2).max(3),
  })
  .strict();

const curriculumLessonSchema = z
  .object({
    id: z.string().min(1),
    unitId: z.string().min(1),
    unitOrder: z.number().int().positive(),
    orderInUnit: z.number().int().positive(),
    pathOrder: z.number().int().positive(),
    sectionId: sectionIdSchema.optional(),
    cefrLevel: cefrLevelSchema.optional(),
    nodeType: nodeTypeSchema,
    titleKey: z.string().min(1),
    objectiveKey: z.string().min(1),
    prerequisiteLessonIds: z.array(z.string().min(1)),
    passRule: passRuleSchema,
    isReview: z.boolean(),
    isCheckpoint: z.boolean(),
    skillTags: z.array(z.string().min(1)).min(1),
    introducedItemIds: z.array(z.string().min(1)),
    reviewItemIds: z.array(z.string().min(1)),
    difficultyBand: difficultyBandSchema,
    rewardProfile: rewardProfileSchema,
    prioritizedIntents: z.array(z.enum(ONBOARDING_INTENT_VALUES)).min(1),
  })
  .strict();

const addDuplicateIssues = (
  values: string[],
  collectionPath: "units" | "lessons",
  field: "id",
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
        path: [collectionPath, field],
        message: `Duplicate ${collectionPath}.${field} value: ${value}`,
      });
    }
  }
};

const addSequentialOrderIssues = (
  values: number[],
  pathPrefix: Array<string | number>,
  label: string,
  context: z.RefinementCtx
) => {
  values.forEach((orderValue, index) => {
    const expected = index + 1;

    if (orderValue !== expected) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [...pathPrefix, index],
        message: `${label} must be sequential starting at 1. Expected ${expected}, received ${orderValue}.`,
      });
    }
  });
};

export const curriculumCourseSchema = z
  .object({
    id: z.string().min(1),
    version: z.string().min(1).optional(),
    localePair: z
      .object({
        source: localeCodeSchema,
        target: localeCodeSchema,
      })
      .strict(),
    contentSource: z.enum(["local_pack", "remote_pack"]).optional(),
    metadata: z
      .object({
        onboardingIntentPolicy: z.literal("single_path_prioritized_examples"),
        reviewCadence: z.number().int().positive(),
        unitLessonCount: z
          .object({
            min: z.number().int().positive(),
            max: z.number().int().positive(),
          })
          .strict(),
        checkpointLessonAtUnitEnd: z.literal(true),
      })
      .strict(),
    units: z.array(curriculumUnitSchema).min(1),
    lessons: z.array(curriculumLessonSchema).min(1),
  })
  .strict()
  .superRefine((course, context) => {
    if (course.metadata.unitLessonCount.min > course.metadata.unitLessonCount.max) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["metadata", "unitLessonCount"],
        message: "unitLessonCount.min cannot be greater than unitLessonCount.max.",
      });
      return;
    }

    addDuplicateIssues(
      course.units.map((unit) => unit.id),
      "units",
      "id",
      context
    );
    addDuplicateIssues(
      course.lessons.map((lesson) => lesson.id),
      "lessons",
      "id",
      context
    );

    const orderedUnits = [...course.units].sort((left, right) => left.order - right.order);
    addSequentialOrderIssues(
      orderedUnits.map((unit) => unit.order),
      ["units", "order"],
      "Unit order",
      context
    );

    const lessonById = new Map(course.lessons.map((lesson) => [lesson.id, lesson]));
    const unitById = new Map(course.units.map((unit) => [unit.id, unit]));
    const orderedLessons = [...course.lessons].sort((left, right) => left.pathOrder - right.pathOrder);
    addSequentialOrderIssues(
      orderedLessons.map((lesson) => lesson.pathOrder),
      ["lessons", "pathOrder"],
      "Lesson path order",
      context
    );

    orderedLessons.forEach((lesson, lessonIndex) => {
      const unit = unitById.get(lesson.unitId);

      if (!unit) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["lessons", lessonIndex, "unitId"],
          message: `Lesson "${lesson.id}" references unknown unit "${lesson.unitId}".`,
        });
        return;
      }

      if (lesson.unitOrder !== unit.order) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["lessons", lessonIndex, "unitOrder"],
          message: `Lesson "${lesson.id}" unitOrder must match unit "${unit.id}" order.`,
        });
      }

      const expectedReviewState = lesson.pathOrder % course.metadata.reviewCadence === 0;
      if (lesson.isReview !== expectedReviewState) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["lessons", lessonIndex, "isReview"],
          message: `Lesson "${lesson.id}" review flag must match review cadence (${course.metadata.reviewCadence}).`,
        });
      }

      if (lesson.nodeType === "checkpoint" && !lesson.isCheckpoint) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["lessons", lessonIndex, "nodeType"],
          message: `Lesson "${lesson.id}" checkpoint nodeType must have isCheckpoint=true.`,
        });
      }

      if (lesson.nodeType === "personalized_practice" && !lesson.isReview) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["lessons", lessonIndex, "nodeType"],
          message: `Lesson "${lesson.id}" personalized practice nodes must have isReview=true.`,
        });
      }

      lesson.prerequisiteLessonIds.forEach((prerequisiteId, prereqIndex) => {
        const prerequisiteLesson = lessonById.get(prerequisiteId);

        if (!prerequisiteLesson) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["lessons", lessonIndex, "prerequisiteLessonIds", prereqIndex],
            message: `Lesson "${lesson.id}" references missing prerequisite "${prerequisiteId}".`,
          });
          return;
        }

        if (prerequisiteLesson.pathOrder >= lesson.pathOrder) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["lessons", lessonIndex, "prerequisiteLessonIds", prereqIndex],
            message: `Lesson "${lesson.id}" prerequisite "${prerequisiteId}" must come before it in the path.`,
          });
        }
      });
    });

    orderedUnits.forEach((unit, unitIndex) => {
      const unitLessons = orderedLessons.filter((lesson) => lesson.unitId === unit.id);
      const expectedLessonCount = course.metadata.unitLessonCount;

      if (
        unitLessons.length < expectedLessonCount.min ||
        unitLessons.length > expectedLessonCount.max
      ) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["units", unitIndex, "lessonIds"],
          message: `Unit "${unit.id}" must contain ${expectedLessonCount.min}-${expectedLessonCount.max} lessons.`,
        });
      }

      addSequentialOrderIssues(
        unitLessons.map((lesson) => lesson.orderInUnit),
        ["units", unitIndex, "lessons", "orderInUnit"],
        `Unit "${unit.id}" lesson order`,
        context
      );

      const orderedLessonIds = unitLessons.map((lesson) => lesson.id);
      if (
        orderedLessonIds.length !== unit.lessonIds.length ||
        orderedLessonIds.some((lessonId, index) => lessonId !== unit.lessonIds[index])
      ) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["units", unitIndex, "lessonIds"],
          message: `Unit "${unit.id}" lessonIds must match ordered lesson records.`,
        });
      }

      if (course.metadata.checkpointLessonAtUnitEnd) {
        const checkpointLessons = unitLessons.filter((lesson) => lesson.isCheckpoint);
        if (checkpointLessons.length !== 1) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["units", unitIndex],
            message: `Unit "${unit.id}" must have exactly one checkpoint lesson.`,
          });
        }

        const lastLesson = unitLessons.at(-1);
        if (!lastLesson || !lastLesson.isCheckpoint) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["units", unitIndex],
            message: `Unit "${unit.id}" checkpoint lesson must be the final lesson.`,
          });
        }
      }
    });
  });

export const parseCurriculumCourse = (input: unknown): CurriculumCourse => {
  return curriculumCourseSchema.parse(input);
};
