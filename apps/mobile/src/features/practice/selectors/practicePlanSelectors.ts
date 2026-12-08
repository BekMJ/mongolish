import { CurriculumCourse, CurriculumLesson } from "../../curriculum/types/curriculum";
import {
  ItemReviewState,
  ProgressionLedger,
  ReviewSkillDimension,
} from "../../curriculum/progression/progressionLedger";
import {
  PracticeRecommendation,
  RecommendationRationaleTag,
} from "../../personalization/selectors/recommendationSelectors";
import { RecommendationSignal } from "../../personalization/signals/recommendationSignals";

export type PracticeCategoryId =
  | "next_lesson"
  | "mistakes"
  | "weak_items"
  | "due_review"
  | "listening"
  | "speaking"
  | "grammar"
  | "general_review";

export type PracticeUrgency = "high" | "medium" | "low";

export type PracticeCategory = {
  id: PracticeCategoryId;
  labelKey: string;
  rationaleKey: string;
  lessonId: string | null;
  titleKey: string | null;
  objectiveKey: string | null;
  totalScore: number;
  urgency: PracticeUrgency;
  source: "recommendation" | "progression" | "item_review" | "fallback";
  skillDimension?: ReviewSkillDimension;
};

export type TodayLearningAction = {
  categoryId: PracticeCategoryId;
  lessonId: string | null;
  labelKey: string;
  rationaleKey: string;
  titleKey: string | null;
  objectiveKey: string | null;
};

export type TodayLearningPlan = {
  nextLesson: TodayLearningAction | null;
  reviewAction: TodayLearningAction | null;
  categories: PracticeCategory[];
};

export type SelectPracticeCategoriesInput = {
  course: CurriculumCourse;
  progressionLedger: ProgressionLedger;
  recommendations: PracticeRecommendation[];
  signals?: RecommendationSignal[];
  nowIso?: string;
  limit?: number;
};

const CATEGORY_COPY: Record<PracticeCategoryId, Pick<PracticeCategory, "labelKey" | "rationaleKey">> = {
  next_lesson: {
    labelKey: "home.practice.categoryNextLesson",
    rationaleKey: "home.practice.reasonNextLesson",
  },
  mistakes: {
    labelKey: "home.practice.categoryMistakes",
    rationaleKey: "home.practice.reasonMistakes",
  },
  weak_items: {
    labelKey: "home.practice.categoryWeakItems",
    rationaleKey: "home.practice.reasonWeakItems",
  },
  due_review: {
    labelKey: "home.practice.categoryDueReview",
    rationaleKey: "home.practice.reasonDueReview",
  },
  listening: {
    labelKey: "home.practice.categoryListening",
    rationaleKey: "home.practice.reasonListening",
  },
  speaking: {
    labelKey: "home.practice.categorySpeaking",
    rationaleKey: "home.practice.reasonSpeaking",
  },
  grammar: {
    labelKey: "home.practice.categoryGrammar",
    rationaleKey: "home.practice.reasonGrammar",
  },
  general_review: {
    labelKey: "home.practice.categoryGeneralReview",
    rationaleKey: "home.practice.reasonGeneralReview",
  },
};

const CATEGORY_ORDER: PracticeCategoryId[] = [
  "mistakes",
  "weak_items",
  "due_review",
  "speaking",
  "listening",
  "grammar",
  "general_review",
  "next_lesson",
];

const rationaleToCategory: Record<RecommendationRationaleTag, PracticeCategoryId> = {
  mistake: "mistakes",
  speaking: "speaking",
  intent: "next_lesson",
  progress: "next_lesson",
};

const normalizeTimestamp = (value: string | undefined): number => {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const lessonSupportsDimension = (
  lesson: CurriculumLesson,
  dimension: "grammar" | "listening" | "speaking"
): boolean => {
  const markers = [
    ...lesson.skillTags,
    ...lesson.introducedItemIds,
    ...lesson.reviewItemIds,
  ].map((value) => value.toLowerCase());

  if (dimension === "grammar") {
    return markers.some((value) => value.includes("grammar") || value.includes("pattern"));
  }

  if (dimension === "listening") {
    return markers.some((value) => value.includes("listen") || value.includes("audio"));
  }

  return markers.some((value) => value.includes("speak") || value.includes("pronunciation"));
};

const prerequisitesSatisfied = (
  lesson: CurriculumLesson,
  progressionLedger: ProgressionLedger
): boolean => {
  return lesson.prerequisiteLessonIds.every((lessonId) => progressionLedger[lessonId]?.passed === true);
};

const findNextLesson = (
  course: CurriculumCourse,
  progressionLedger: ProgressionLedger
): CurriculumLesson | null => {
  return (
    [...course.lessons]
      .sort((left, right) => left.pathOrder - right.pathOrder || left.id.localeCompare(right.id))
      .find((lesson) => {
        const record = progressionLedger[lesson.id];
        return record?.passed !== true && prerequisitesSatisfied(lesson, progressionLedger);
      }) ?? null
  );
};

const lessonForItem = (
  itemId: string,
  lessons: CurriculumLesson[]
): CurriculumLesson | null => {
  return (
    lessons.find((lesson) => {
      return lesson.introducedItemIds.includes(itemId) || lesson.reviewItemIds.includes(itemId);
    }) ?? null
  );
};

const collectItemStates = (progressionLedger: ProgressionLedger): ItemReviewState[] => {
  return Object.values(progressionLedger).flatMap((record) => {
    return Object.values(record?.itemReviewState ?? {});
  });
};

const buildCategory = ({
  id,
  lesson,
  score,
  source,
  skillDimension,
}: {
  id: PracticeCategoryId;
  lesson: CurriculumLesson | PracticeRecommendation | null;
  score: number;
  source: PracticeCategory["source"];
  skillDimension?: ReviewSkillDimension;
}): PracticeCategory => {
  const copy = CATEGORY_COPY[id];
  const urgency: PracticeUrgency = score >= 30 ? "high" : score >= 12 ? "medium" : "low";
  const lessonId = lesson ? ("lessonId" in lesson ? lesson.lessonId : lesson.id) : null;

  return {
    id,
    labelKey: copy.labelKey,
    rationaleKey: copy.rationaleKey,
    lessonId,
    titleKey: lesson?.titleKey ?? null,
    objectiveKey: lesson?.objectiveKey ?? null,
    totalScore: score,
    urgency,
    source,
    skillDimension,
  };
};

export const selectPracticeCategories = ({
  course,
  progressionLedger,
  recommendations,
  signals = [],
  nowIso = new Date().toISOString(),
  limit = 6,
}: SelectPracticeCategoriesInput): PracticeCategory[] => {
  const lessons = [...course.lessons].sort(
    (left, right) => left.pathOrder - right.pathOrder || left.id.localeCompare(right.id)
  );
  const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  const signalByLessonId = new Map(signals.map((signal) => [signal.lessonId, signal]));
  const categoriesById = new Map<PracticeCategoryId, PracticeCategory>();
  const upsertCategory = (category: PracticeCategory) => {
    const current = categoriesById.get(category.id);
    if (!current || category.totalScore > current.totalScore) {
      categoriesById.set(category.id, category);
    }
  };

  recommendations.forEach((recommendation) => {
    const categoryId = rationaleToCategory[recommendation.rationaleTag];
    const signal = signalByLessonId.get(recommendation.lessonId);
    const score =
      categoryId === "mistakes"
        ? signal?.mistakeScore ?? recommendation.totalScore
        : categoryId === "speaking"
          ? signal?.speakingScore ?? recommendation.totalScore
          : recommendation.totalScore;

    upsertCategory(
      buildCategory({
        id: categoryId,
        lesson: recommendation,
        score,
        source: "recommendation",
        skillDimension: categoryId === "speaking" ? "speaking" : undefined,
      })
    );
  });

  const nowMs = normalizeTimestamp(nowIso);
  const itemStates = collectItemStates(progressionLedger);

  itemStates.forEach((itemState) => {
    const lesson = lessonForItem(itemState.itemId, lessons);
    if (!lesson) return;

    if (itemState.strength < 0.65) {
      upsertCategory(
        buildCategory({
          id: "weak_items",
          lesson,
          score: Math.round((0.65 - itemState.strength) * 100) + itemState.mistakeCount * 6,
          source: "item_review",
          skillDimension: itemState.skillDimension,
        })
      );
    }

    if (normalizeTimestamp(itemState.dueAt) <= nowMs) {
      upsertCategory(
        buildCategory({
          id: "due_review",
          lesson,
          score: 16 + itemState.mistakeCount * 4,
          source: "item_review",
          skillDimension: itemState.skillDimension,
        })
      );
    }

    if (itemState.skillDimension === "listening" && (itemState.strength < 0.75 || normalizeTimestamp(itemState.dueAt) <= nowMs)) {
      upsertCategory(
        buildCategory({
          id: "listening",
          lesson,
          score: 14 + itemState.mistakeCount * 4,
          source: "item_review",
          skillDimension: "listening",
        })
      );
    }

    if (itemState.skillDimension === "grammar" && (itemState.strength < 0.75 || normalizeTimestamp(itemState.dueAt) <= nowMs)) {
      upsertCategory(
        buildCategory({
          id: "grammar",
          lesson,
          score: 14 + itemState.mistakeCount * 4,
          source: "item_review",
          skillDimension: "grammar",
        })
      );
    }
  });

  const completedLessons = lessons
    .filter((lesson) => progressionLedger[lesson.id]?.passed === true)
    .sort((left, right) => {
      return (
        normalizeTimestamp(progressionLedger[left.id]?.completedAt) -
          normalizeTimestamp(progressionLedger[right.id]?.completedAt) ||
        left.pathOrder - right.pathOrder
      );
    });

  if (!categoriesById.has("listening")) {
    const listeningLesson = completedLessons.find((lesson) => lessonSupportsDimension(lesson, "listening"));
    if (listeningLesson) {
      upsertCategory(
        buildCategory({ id: "listening", lesson: listeningLesson, score: 10, source: "progression", skillDimension: "listening" })
      );
    }
  }

  if (!categoriesById.has("speaking")) {
    const speakingLesson = completedLessons.find((lesson) => lessonSupportsDimension(lesson, "speaking"));
    if (speakingLesson) {
      upsertCategory(
        buildCategory({ id: "speaking", lesson: speakingLesson, score: 10, source: "progression", skillDimension: "speaking" })
      );
    }
  }

  if (!categoriesById.has("grammar")) {
    const grammarLesson = completedLessons.find((lesson) => lessonSupportsDimension(lesson, "grammar"));
    if (grammarLesson) {
      upsertCategory(
        buildCategory({ id: "grammar", lesson: grammarLesson, score: 10, source: "progression", skillDimension: "grammar" })
      );
    }
  }

  if (!categoriesById.has("general_review") && completedLessons.length > 0) {
    upsertCategory(
      buildCategory({
        id: "general_review",
        lesson: completedLessons[0],
        score: 8,
        source: "progression",
      })
    );
  }

  const nextLesson = findNextLesson(course, progressionLedger);
  if (nextLesson) {
    upsertCategory(
      buildCategory({
        id: "next_lesson",
        lesson: nextLesson,
        score: 6,
        source: "progression",
      })
    );
  }

  if (categoriesById.size === 0) {
    upsertCategory(
      buildCategory({
        id: "general_review",
        lesson: lessons[0] ?? null,
        score: 1,
        source: "fallback",
      })
    );
  }

  return [...categoriesById.values()]
    .sort((left, right) => {
      return (
        CATEGORY_ORDER.indexOf(left.id) - CATEGORY_ORDER.indexOf(right.id) ||
        right.totalScore - left.totalScore ||
        (left.lessonId ?? "").localeCompare(right.lessonId ?? "")
      );
    })
    .slice(0, Math.max(1, limit));
};

const toAction = (category: PracticeCategory | null): TodayLearningAction | null => {
  if (!category) return null;

  return {
    categoryId: category.id,
    lessonId: category.lessonId,
    labelKey: category.labelKey,
    rationaleKey: category.rationaleKey,
    titleKey: category.titleKey,
    objectiveKey: category.objectiveKey,
  };
};

export const selectTodayLearningPlan = (
  input: SelectPracticeCategoriesInput
): TodayLearningPlan => {
  const categories = selectPracticeCategories(input);
  const nextLesson = categories.find((category) => category.id === "next_lesson") ?? null;
  const reviewAction =
    categories.find((category) => {
      return category.id !== "next_lesson" && category.lessonId !== nextLesson?.lessonId;
    }) ??
    categories.find((category) => category.id !== "next_lesson") ??
    null;

  return {
    nextLesson: toAction(nextLesson),
    reviewAction: toAction(reviewAction),
    categories,
  };
};
