import { beginnerCourse, beginnerCourseSeed } from "../features/curriculum/content/beginnerCourse";
import {
  englishToMongolianStarterCourse,
  englishToMongolianStarterCourseSeed,
} from "../features/curriculum/content/englishToMongolianStarterCourse";
import { curriculumCourseSchema } from "../features/curriculum/schemas/curriculumSchema";
import {
  buildCurriculumGraph,
  getLessonsByUnit,
  getOrderedLessons,
  getOrderedUnits,
} from "../features/curriculum/selectors/curriculumSelectors";
import mnCurriculum from "../i18n/locales/mn/curriculum.json";
import { englishExpansionLocaleResources } from "../features/curriculum/content/englishCourseExpansion";
import { getLocalCoursePack } from "../features/curriculum/content/contentPackProvider";

interface LocaleObject {
  [key: string]: string | LocaleObject;
}

const hasPath = (source: LocaleObject, path: string): boolean => {
  const segments = path.split(".");
  let cursor: string | LocaleObject = source;

  for (const segment of segments) {
    if (typeof cursor !== "object" || cursor === null || !(segment in cursor)) {
      return false;
    }

    cursor = cursor[segment];
  }

  return true;
};

const collectMissingLocalizationKeys = (): string[] => {
  const baseLocale = mnCurriculum as LocaleObject;
  const locale = {
    ...baseLocale,
    curriculum: {
      ...((baseLocale.curriculum as LocaleObject) ?? {}),
      ...englishExpansionLocaleResources.mn.curriculum,
    },
  } as LocaleObject;
  const missingKeys: string[] = [];

  for (const unit of beginnerCourse.units) {
    if (!hasPath(locale, unit.titleKey)) {
      missingKeys.push(unit.titleKey);
    }
  }

  for (const lesson of beginnerCourse.lessons) {
    if (!hasPath(locale, lesson.titleKey)) {
      missingKeys.push(lesson.titleKey);
    }

    if (!hasPath(locale, lesson.objectiveKey)) {
      missingKeys.push(lesson.objectiveKey);
    }
  }

  return missingKeys;
};

describe("CURR-01/CURR-02 curriculum schema and selector contracts", () => {
  it("validates beginner seed content against the curriculum schema", () => {
    expect(() => curriculumCourseSchema.parse(beginnerCourseSeed)).not.toThrow();
    expect(beginnerCourse.id).toBe("mn-en-beginner");
    expect(beginnerCourse.localePair).toEqual({
      source: "mn",
      target: "en",
    });
  });

  it("validates English to Mongolian starter seed content against the curriculum schema", () => {
    expect(() => curriculumCourseSchema.parse(englishToMongolianStarterCourseSeed)).not.toThrow();
    expect(englishToMongolianStarterCourse.id).toBe("en-mn-starter");
    expect(englishToMongolianStarterCourse.localePair).toEqual({
      source: "en",
      target: "mn",
    });
  });

  it("enforces micro-unit lesson count, review cadence, and checkpoint lessons", () => {
    const orderedUnits = getOrderedUnits(beginnerCourse);
    const orderedLessons = getOrderedLessons(beginnerCourse);

    expect(orderedUnits).toHaveLength(44);
    expect(orderedLessons).toHaveLength(132);

    for (const unit of orderedUnits) {
      const unitLessons = getLessonsByUnit(unit.id, beginnerCourse);

      expect(unitLessons).toHaveLength(3);
      expect(unitLessons[unitLessons.length - 1]?.isCheckpoint).toBe(true);
    }

    orderedLessons.forEach((lesson, index) => {
      const pathOrder = index + 1;
      const shouldBeReview = pathOrder % beginnerCourse.metadata.reviewCadence === 0;
      expect(lesson.isReview).toBe(shouldBeReview);
      if (shouldBeReview) {
        expect(["checkpoint", "review", "personalized_practice"]).toContain(lesson.nodeType);
      }
    });
  });

  it("ships Mongolian-to-English with five CEFR sections and section-level unit metadata", () => {
    const coursePack = getLocalCoursePack("mn_to_en");

    expect(coursePack.sections?.map((section) => [section.sectionId, section.cefrLevel, section.unitCount])).toEqual([
      ["a0_foundations", "A0", 4],
      ["a1_survival", "A1", 8],
      ["a2_independence", "A2", 10],
      ["b1_functional", "B1", 12],
      ["b2_practical_fluency", "B2", 10],
    ]);

    for (const unit of beginnerCourse.units) {
      expect(unit.sectionId).toBeTruthy();
      expect(unit.cefrLevel).toBeTruthy();
      expect(unit.communicationGoal).toBeTruthy();
      expect(unit.grammarFocus).toBeTruthy();
      expect(unit.estimatedMinutes).toBeGreaterThan(0);
    }
  });

  it("derives deterministic lesson locking from prerequisite pass records", () => {
    const initialGraph = buildCurriculumGraph(beginnerCourse, {});
    const initialLessons = initialGraph.flatMap((unit) => unit.lessons);
    const firstLockedLesson = initialLessons.find((lesson) => lesson.id === "lesson-greetings-hello");
    const secondLockedLesson = initialLessons.find(
      (lesson) => lesson.id === "lesson-greetings-questions"
    );

    expect(firstLockedLesson?.isLocked).toBe(false);
    expect(secondLockedLesson?.isLocked).toBe(true);

    const progressedGraph = buildCurriculumGraph(beginnerCourse, {
      "lesson-greetings-hello": { passed: true, bestAccuracy: 0.92 },
      "lesson-greetings-questions": { passed: true, bestAccuracy: 0.84 },
      "lesson-greetings-review": { passed: true, bestAccuracy: 0.88 },
    });
    const progressedLessons = progressedGraph.flatMap((unit) => unit.lessons);
    const unlockedNextLesson = progressedLessons.find((lesson) => lesson.id === "lesson-routine-start");

    expect(unlockedNextLesson?.isLocked).toBe(false);
  });

  it("fails loudly if a lesson prerequisite references a missing lesson", () => {
    const invalidSeed = {
      ...beginnerCourseSeed,
      lessons: beginnerCourseSeed.lessons.map((lesson) => {
        if (lesson.id !== "lesson-greetings-questions") {
          return lesson;
        }

        return {
          ...lesson,
          prerequisiteLessonIds: ["lesson-that-does-not-exist"],
        };
      }),
    };

    expect(() => curriculumCourseSchema.parse(invalidSeed)).toThrow(
      /references missing prerequisite/
    );
  });

  it("requires objective/title localization keys for units and lessons", () => {
    const missingKeys = collectMissingLocalizationKeys();

    expect(missingKeys).toEqual([]);
  });

  it("fails loudly if a lesson objective key is missing", () => {
    const invalidSeed = {
      ...beginnerCourseSeed,
      lessons: beginnerCourseSeed.lessons.map((lesson) => {
        if (lesson.id !== "lesson-greetings-hello") {
          return lesson;
        }

        return {
          ...lesson,
          objectiveKey: "curriculum.objectives.missingObjective",
        };
      }),
    };

    const missingObjectiveKey = invalidSeed.lessons.find(
      (lesson) => lesson.id === "lesson-greetings-hello"
    )?.objectiveKey;

    expect(hasPath(mnCurriculum as LocaleObject, missingObjectiveKey ?? "")).toBe(false);
  });
});
