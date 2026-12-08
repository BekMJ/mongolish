import { beginnerCourse } from "../features/curriculum/content/beginnerCourse";
import { ProgressionLedger } from "../features/curriculum/progression/progressionLedger";
import {
  areLessonPrerequisitesPassed,
  buildUnlockableCoursePath,
  hasLessonPassed,
} from "../features/curriculum/progression/unlockSelectors";
import { buildPathJourneyModel } from "../features/curriculum/progression/pathJourneyModel";
import { getLessonById } from "../features/curriculum/selectors/curriculumSelectors";

const findLessonNode = (
  lessonId: string,
  ledger: ProgressionLedger = {}
) => {
  const units = buildUnlockableCoursePath(beginnerCourse, ledger);
  const allLessons = units.flatMap((unit) => unit.lessons);
  const lessonNode = allLessons.find((lesson) => lesson.id === lessonId);

  if (!lessonNode) {
    throw new Error(`Missing lesson node in test fixture: ${lessonId}`);
  }

  return lessonNode;
};

describe("CURR-03 progression selectors", () => {
  it("keeps next required lesson locked when prerequisite has no pass record", () => {
    const firstLesson = findLessonNode("lesson-greetings-hello");
    const secondLesson = findLessonNode("lesson-greetings-questions");

    expect(firstLesson.isLocked).toBe(false);
    expect(secondLesson.isLocked).toBe(true);
    expect(secondLesson.prerequisitesSatisfied).toBe(false);
  });

  it("keeps next required lesson locked when prerequisite is completed but below threshold", () => {
    const ledger: ProgressionLedger = {
      "lesson-greetings-hello": {
        attempts: 8,
        bestAccuracy: 0.79,
        passed: false,
        completedAt: "2026-03-06T03:10:00.000Z",
      },
    };
    const secondLessonRef = getLessonById("lesson-greetings-questions", beginnerCourse);
    const secondLesson = findLessonNode("lesson-greetings-questions", ledger);

    expect(secondLessonRef).not.toBeNull();
    expect(hasLessonPassed("lesson-greetings-hello", ledger)).toBe(false);
    expect(
      secondLessonRef ? areLessonPrerequisitesPassed(secondLessonRef, ledger) : false
    ).toBe(false);
    expect(secondLesson.isLocked).toBe(true);
  });

  it("unlocks next required lesson when prerequisite passes at threshold", () => {
    const ledger: ProgressionLedger = {
      "lesson-greetings-hello": {
        attempts: 8,
        bestAccuracy: 0.8,
        passed: true,
        completedAt: "2026-03-06T03:15:00.000Z",
      },
    };
    const secondLesson = findLessonNode("lesson-greetings-questions", ledger);

    expect(hasLessonPassed("lesson-greetings-hello", ledger)).toBe(true);
    expect(secondLesson.prerequisitesSatisfied).toBe(true);
    expect(secondLesson.isLocked).toBe(false);
  });

  it("unlocks a placement-based window without marking earlier lessons as passed", () => {
    const units = buildUnlockableCoursePath(beginnerCourse, {}, "basic_conversation");
    const allLessons = units.flatMap((unit) => unit.lessons);
    const classroomInput = allLessons.find(
      (lesson) => lesson.id === "lesson-en-classroom-language-input"
    );
    const classroomProduction = allLessons.find(
      (lesson) => lesson.id === "lesson-en-classroom-language-production"
    );

    expect(classroomInput?.isLocked).toBe(false);
    expect(classroomProduction?.isLocked).toBe(false);
    expect(classroomInput?.passed).toBe(false);
    expect(classroomProduction?.passed).toBe(false);
  });

  it("surfaces a current stage and future milestone previews from the same unlock state", () => {
    const model = buildPathJourneyModel({
      course: beginnerCourse,
      learningDirectionId: "en_to_mn",
      ledger: {},
      placementStage: "basic_conversation",
    });

    expect(model.learningDirectionId).toBe("en_to_mn");
    expect(model.sections[0]?.units[0]?.lessons[0]?.learningDirectionId).toBe("en_to_mn");
    expect(model.currentStageId).toBe("basic_conversation");
    expect(model.futureMilestones.map((stage) => stage.id)).toEqual([]);
  });
});
