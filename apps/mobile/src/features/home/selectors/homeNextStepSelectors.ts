import type { ProficiencyStageId } from "../../curriculum/config/learningProgression";
import { resolvePlacementPathWindow } from "../../curriculum/progression/placementUnlocks";
import { getFirstLesson, getLessonById, getOrderedLessons } from "../../curriculum/selectors/curriculumSelectors";
import { areLessonPrerequisitesPassed } from "../../curriculum/progression/unlockSelectors";
import { ProgressionLedger } from "../../curriculum/progression/progressionLedger";
import { CurriculumCourse, CurriculumLesson } from "../../curriculum/types/curriculum";
import type { LearningDirectionId } from "../../curriculum/types/learningDirection";
import { PracticeRecommendation } from "../../personalization/selectors/recommendationSelectors";

export type HomeNextStepSource =
  | "first-lesson"
  | "placement-start"
  | "placement-continue"
  | "next-unlocked"
  | "recommendation"
  | "completed-path";

export type HomeNextStep = {
  badge: string;
  ctaLabel: string;
  lessonId: string | null;
  source: HomeNextStepSource;
  supportingCopy: string;
  titleFallback: string;
  titleKey: string | null;
};

const findNextUnlockedLesson = (
  course: CurriculumCourse,
  progressionLedger: ProgressionLedger
): CurriculumLesson | null => {
  const orderedLessons = getOrderedLessons(course);

  return (
    orderedLessons.find((lesson) => {
      return !progressionLedger[lesson.id]?.passed && areLessonPrerequisitesPassed(lesson, progressionLedger);
    }) ?? null
  );
};

const resolveRecommendedLesson = (
  course: CurriculumCourse,
  recommendations: PracticeRecommendation[]
): CurriculumLesson | null => {
  const recommendedLessonId = recommendations[0]?.lessonId;

  if (!recommendedLessonId) {
    return null;
  }

  return getLessonById(recommendedLessonId, course);
};

const findNextPlacementLesson = (
  course: CurriculumCourse,
  progressionLedger: ProgressionLedger,
  placementStage: ProficiencyStageId | null | undefined
): CurriculumLesson | null => {
  const placementWindow = resolvePlacementPathWindow(course, placementStage);

  if (!placementWindow) {
    return null;
  }

  const unlockedLessonIds = new Set(placementWindow.unlockedLessonIds);
  const entryLesson = getLessonById(placementWindow.entryLessonId, course);
  const unlockedLessons = getOrderedLessons(course).filter((lesson) => unlockedLessonIds.has(lesson.id));

  if (!entryLesson || unlockedLessons.length === 0) {
    return null;
  }

  const prioritizedLessons = unlockedLessons.filter(
    (lesson) => lesson.pathOrder >= entryLesson.pathOrder
  );

  return (
    prioritizedLessons.find((lesson) => !progressionLedger[lesson.id]?.passed) ??
    unlockedLessons.find((lesson) => !progressionLedger[lesson.id]?.passed) ??
    null
  );
};

export const selectHomeNextStep = ({
  course,
  isGuest,
  learningDirectionId,
  placementStage,
  progressionLedger,
  recommendations,
}: {
  course: CurriculumCourse;
  isGuest: boolean;
  learningDirectionId?: LearningDirectionId;
  placementStage?: ProficiencyStageId | null;
  progressionLedger: ProgressionLedger;
  recommendations: PracticeRecommendation[];
}): HomeNextStep => {
  const isMongolianTarget = learningDirectionId === "en_to_mn";
  const firstLesson = getFirstLesson(course);
  const placementWindow = resolvePlacementPathWindow(course, placementStage);
  const placementEntryLesson = placementWindow
    ? getLessonById(placementWindow.entryLessonId, course)
    : null;
  const placementNextLesson = findNextPlacementLesson(course, progressionLedger, placementStage);
  const recommendedLesson = resolveRecommendedLesson(course, recommendations);
  const nextUnlockedLesson = findNextUnlockedLesson(course, progressionLedger);
  const hasProgress = Object.values(progressionLedger).some((record) => Boolean(record?.completedAt));

  if (
    !hasProgress &&
    placementEntryLesson &&
    firstLesson &&
    placementEntryLesson.id !== firstLesson.id
  ) {
    return {
      badge: isGuest ? "Түвшинд тааруулсан эхлэл" : "Түвшний эхлэл",
      ctaLabel: isMongolianTarget ? "Start matched Mongolian level" : "Тохирсон түвшнээс эхлэх",
      lessonId: placementEntryLesson.id,
      source: "placement-start",
      supportingCopy: isMongolianTarget
        ? "Your answers will place you into the right Mongolian starting point."
        : "Таны хариултад тулгуурлаад энэ хэсгээс эхлэхийг санал болголоо.",
      titleFallback: isMongolianTarget ? "Matched Mongolian lesson" : "Таны түвшинд тохирсон хичээл",
      titleKey: placementEntryLesson.titleKey,
    };
  }

  if (!hasProgress && firstLesson) {
    return {
      badge: isMongolianTarget ? "Mongolian path" : isGuest ? "Эхлэхэд бэлэн" : "Шинэ эхлэл",
      ctaLabel: isMongolianTarget ? "Start first Mongolian lesson" : "Эхний хичээлээ эхлэх",
      lessonId: firstLesson.id,
      source: "first-lesson",
      supportingCopy: isMongolianTarget
        ? "Open the Mongolian path and start with beginner-friendly script support."
        : "Сургалтын замаа нээгээд анхны хичээлээ эхлүүлээрэй.",
      titleFallback: isMongolianTarget ? "Start your first Mongolian lesson" : "Эхний хичээлээ эхлүүлээрэй",
      titleKey: firstLesson.titleKey,
    };
  }

  if (placementNextLesson) {
    return {
      badge: "Түвшний зам",
      ctaLabel: "Энэ түвшнээ үргэлжлүүлэх",
      lessonId: placementNextLesson.id,
      source: "placement-continue",
      supportingCopy: "Таны сонгосон түвшний нээлттэй хичээлүүдийг үргэлжлүүлээрэй.",
      titleFallback: "Түвшний хичээлээ үргэлжлүүлээрэй",
      titleKey: placementNextLesson.titleKey,
    };
  }

  if (nextUnlockedLesson) {
    return {
      badge: "Дараагийн алхам",
      ctaLabel: "Дараагийн хичээл рүү",
      lessonId: nextUnlockedLesson.id,
      source: "next-unlocked",
      supportingCopy: "Нээгдсэн дараагийн хичээл тань бэлэн байна.",
      titleFallback: "Дараагийн хичээлээ үргэлжлүүлээрэй",
      titleKey: nextUnlockedLesson.titleKey,
    };
  }

  if (recommendedLesson) {
    const rationaleCopyByTag: Record<PracticeRecommendation["rationaleTag"], string> = {
      mistake: "Алдаагаа нөхөж, энэ хичээлээр ахицаа бататгаарай.",
      speaking: "Ярианы дасгалаа үргэлжлүүлэхэд хамгийн тохирох хичээл бэлэн байна.",
      intent: "Таны сонгосон зорилгод хамгийн нийцэх дараагийн хичээл энд байна.",
      progress: "Таны ахицад хамгийн ашигтай дараагийн алхмыг санал болгож байна.",
    };

    return {
      badge: "Өнөөдрийн санал",
      ctaLabel: "Санал болгосон хичээл рүү",
      lessonId: recommendedLesson.id,
      source: "recommendation",
      supportingCopy:
        rationaleCopyByTag[recommendations[0].rationaleTag] ??
        "Таны ахицад хамгийн ашигтай дараагийн алхмыг санал болгож байна.",
      titleFallback: "Давтлагаа үргэлжлүүлээрэй",
      titleKey: recommendedLesson.titleKey,
    };
  }

  return {
    badge: "Давтлага үргэлжилнэ",
    ctaLabel: "Сургалтын зам харах",
    lessonId: null,
    source: "completed-path",
    supportingCopy: "Нээсэн хичээлүүдээ дуусгасан байна. Давтлагаа сонгоод ахицаа бататгаарай.",
    titleFallback: "Давтлагаа үргэлжлүүлээрэй",
    titleKey: null,
  };
};
