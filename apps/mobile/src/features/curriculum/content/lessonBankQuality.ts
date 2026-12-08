import type { LearningDirectionId } from "../types/learningDirection";
import type { CurriculumCourse, CurriculumLesson } from "../types/curriculum";
import { beginnerCourse } from "./beginnerCourse";
import { englishToMongolianStarterCourse } from "./englishToMongolianStarterCourse";
import {
  getEnglishExpansionAuthoringLevel,
  getEnglishExpansionLessonContent,
} from "./englishCourseExpansion";
import { getCurriculumLessonPayload } from "../../lesson/content/lessonPayloadProvider";
import type { ExerciseType, LessonExercise } from "../../lesson/types/exercise";

export const requiredPracticalExerciseTypes = [
  "grammar_tip",
  "listen_select",
  "listen_type",
  "speak_repeat",
  "guided_writing",
  "conversation_reply",
] as const satisfies readonly ExerciseType[];

export const genericEnglishContentMarkers = [
  "I can talk about",
  "I need to use",
  "This lesson helps me with",
  "I should review",
  "Please help me practice",
] as const;

export const lessonBankSkillDimensions = [
  "grammar",
  "listening",
  "speaking",
  "writing",
  "conversation",
  "dialogue",
] as const;

export type LessonBankSkillDimension = (typeof lessonBankSkillDimensions)[number];
export type LessonBankAuthoringLevel = "authored" | "generated";
export type LessonBankReadiness = "ready" | "needs_authoring";

export type LessonBankCoverageRecord = {
  courseId: string;
  directionId: LearningDirectionId;
  lessonId: string;
  unitId: string;
  sectionId: string;
  cefrLevel: string;
  authoringLevel: LessonBankAuthoringLevel;
  readiness: LessonBankReadiness;
  exerciseTypes: ExerciseType[];
  missingRequiredExerciseTypes: ExerciseType[];
  skillDimensions: LessonBankSkillDimension[];
  hasGenericScaffoldText: boolean;
  hasPracticalDialogue: boolean;
  hasListeningSpeakingWriting: boolean;
};

export type CoursePackContentIssue = {
  courseId: string;
  directionId: LearningDirectionId;
  lessonId?: string;
  unitId?: string;
  code:
    | "missing_required_exercise"
    | "generic_scaffold_text"
    | "missing_review_node"
    | "missing_dual_script"
    | "missing_unit_metadata";
  message: string;
};

const getExpansionSlug = (lessonId: string): string | null => {
  const match = lessonId.match(/^lesson-en-(.+)-(input|production|review)$/u);
  return match?.[1] ?? null;
};

const getExerciseTypes = (lesson: CurriculumLesson): ExerciseType[] => {
  const payload = getCurriculumLessonPayload(lesson);
  return Array.from(new Set(payload.exercises.map((exercise) => exercise.type)));
};

const getMissingRequiredTypes = (exerciseTypes: readonly ExerciseType[]): ExerciseType[] =>
  requiredPracticalExerciseTypes.filter((type) => !exerciseTypes.includes(type));

const collectEnglishExpansionStrings = (lessonId: string): string[] => {
  const content = getEnglishExpansionLessonContent(lessonId, "en");

  if (!content) {
    return [];
  }

  return [
    ...Object.values(content.prompts),
    ...Object.values(content.choices),
    ...Object.values(content.transcript),
    ...Object.values(content.reference),
    ...Object.values(content.grammar),
    ...Object.values(content.writing),
    ...Object.values(content.conversation),
    ...content.acceptedAnswers,
  ];
};

const hasGenericScaffoldText = (lessonId: string): boolean =>
  collectEnglishExpansionStrings(lessonId).some((value) =>
    genericEnglishContentMarkers.some((marker) => value.includes(marker))
  );

const resolveSkillDimensions = (exerciseTypes: readonly ExerciseType[]): LessonBankSkillDimension[] => {
  const dimensions = new Set<LessonBankSkillDimension>();

  if (exerciseTypes.includes("grammar_tip")) {
    dimensions.add("grammar");
  }

  if (exerciseTypes.includes("listen_select") || exerciseTypes.includes("listen_type")) {
    dimensions.add("listening");
  }

  if (exerciseTypes.includes("speak_repeat")) {
    dimensions.add("speaking");
  }

  if (exerciseTypes.includes("guided_writing")) {
    dimensions.add("writing");
  }

  if (exerciseTypes.includes("conversation_reply")) {
    dimensions.add("conversation");
  }

  if (exerciseTypes.includes("conversation_reply") || exerciseTypes.includes("speak_repeat")) {
    dimensions.add("dialogue");
  }

  return Array.from(dimensions);
};

export const buildEnglishLessonBankCoverage = (
  course: CurriculumCourse = beginnerCourse
): LessonBankCoverageRecord[] =>
  course.lessons
    .filter((lesson) => lesson.id.startsWith("lesson-en-"))
    .map((lesson) => {
      const slug = getExpansionSlug(lesson.id);
      const exerciseTypes = getExerciseTypes(lesson);
      const missingRequiredExerciseTypes = getMissingRequiredTypes(exerciseTypes);
      const authoringLevel: LessonBankAuthoringLevel = slug
        ? getEnglishExpansionAuthoringLevel(slug)
        : "generated";
      const genericText = hasGenericScaffoldText(lesson.id);
      const hasListeningSpeakingWriting =
        exerciseTypes.includes("listen_select") &&
        exerciseTypes.includes("listen_type") &&
        exerciseTypes.includes("speak_repeat") &&
        exerciseTypes.includes("guided_writing");
      const hasPracticalDialogue = exerciseTypes.includes("conversation_reply");

      return {
        courseId: course.id,
        directionId: "mn_to_en",
        lessonId: lesson.id,
        unitId: lesson.unitId,
        sectionId: lesson.sectionId ?? "a0_foundations",
        cefrLevel: lesson.cefrLevel ?? "A0",
        authoringLevel,
        readiness:
          authoringLevel === "authored" &&
          missingRequiredExerciseTypes.length === 0 &&
          !genericText
            ? "ready"
            : "needs_authoring",
        exerciseTypes,
        missingRequiredExerciseTypes,
        skillDimensions: resolveSkillDimensions(exerciseTypes),
        hasGenericScaffoldText: genericText,
        hasPracticalDialogue,
        hasListeningSpeakingWriting,
      };
    });

export const selectEnglishLessonBankGaps = (
  course: CurriculumCourse = beginnerCourse
): CoursePackContentIssue[] =>
  buildEnglishLessonBankCoverage(course).flatMap((record) => {
    const issues: CoursePackContentIssue[] = [];

    for (const exerciseType of record.missingRequiredExerciseTypes) {
      issues.push({
        code: "missing_required_exercise",
        courseId: record.courseId,
        directionId: record.directionId,
        lessonId: record.lessonId,
        message: `${record.lessonId} is missing ${exerciseType}.`,
      });
    }

    if (record.hasGenericScaffoldText) {
      issues.push({
        code: "generic_scaffold_text",
        courseId: record.courseId,
        directionId: record.directionId,
        lessonId: record.lessonId,
        message: `${record.lessonId} still uses generated scaffold copy.`,
      });
    }

    return issues;
  });

const exerciseHasDualScript = (exercise: LessonExercise): boolean => {
  if (exercise.promptScriptText) {
    return true;
  }

  if (exercise.type === "multiple_choice" || exercise.type === "listen_select") {
    return exercise.choices.some((choice) => Boolean(choice.scriptText));
  }

  if (exercise.type === "tap_order") {
    return exercise.tokens.some((token) => Boolean(token.scriptText));
  }

  if (exercise.type === "short_text") {
    return Boolean(exercise.acceptedScriptAnswers?.length);
  }

  return exercise.type === "speak_repeat" && Boolean(exercise.referenceScriptText);
};

export const selectMongolianSurvivalCourseIssues = (
  course: CurriculumCourse = englishToMongolianStarterCourse
): CoursePackContentIssue[] => {
  const issues: CoursePackContentIssue[] = [];

  for (const unit of course.units) {
    if (!unit.sectionId || !unit.cefrLevel || !unit.communicationGoal || !unit.grammarFocus) {
      issues.push({
        code: "missing_unit_metadata",
        courseId: course.id,
        directionId: "en_to_mn",
        unitId: unit.id,
        message: `${unit.id} is missing A0-A2 section metadata.`,
      });
    }

    const unitLessons = course.lessons.filter((lesson) => lesson.unitId === unit.id);
    const finalLesson = unitLessons.find((lesson) => lesson.orderInUnit === 3);

    if (!finalLesson?.isReview) {
      issues.push({
        code: "missing_review_node",
        courseId: course.id,
        directionId: "en_to_mn",
        unitId: unit.id,
        message: `${unit.id} needs a review/checkpoint node in slot 3.`,
      });
    }
  }

  for (const lesson of course.lessons) {
    const payload = getCurriculumLessonPayload(lesson);

    if (!payload.exercises.every(exerciseHasDualScript)) {
      issues.push({
        code: "missing_dual_script",
        courseId: course.id,
        directionId: "en_to_mn",
        lessonId: lesson.id,
        message: `${lesson.id} has target-language content without romanized and Cyrillic support.`,
      });
    }
  }

  return issues;
};
