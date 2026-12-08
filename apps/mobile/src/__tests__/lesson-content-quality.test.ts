import { beginnerCourse } from "../features/curriculum/content/beginnerCourse";
import { englishToMongolianStarterCourse } from "../features/curriculum/content/englishToMongolianStarterCourse";
import { getCurriculumLessonPayload } from "../features/lesson/content/lessonPayloadProvider";
import { englishExpansionLocaleResources } from "../features/curriculum/content/englishCourseExpansion";

const buildLessonSignature = (lesson: { id: string; titleKey: string; objectiveKey: string }) => {
  const payload = getCurriculumLessonPayload(lesson);

  return payload.exercises
    .map((exercise) => {
      if (exercise.type === "multiple_choice" || exercise.type === "listen_select") {
        return `${exercise.promptKey}:${exercise.correctChoiceId}`;
      }

      if (exercise.type === "tap_order") {
        return `${exercise.promptKey}:${exercise.expectedOrder.join("|")}`;
      }

      if (exercise.type === "short_text") {
        return `${exercise.promptKey}:${exercise.acceptedAnswers.join("|")}`;
      }

      if (exercise.type === "speak_repeat") {
        return `${exercise.promptKey}:${exercise.referenceTextKey}`;
      }

      return `${exercise.promptKey}:${exercise.id}`;
    })
    .join("::");
};

describe("lesson content quality", () => {
  it("uses distinct exercise sets for each Mongolian-to-English starter lesson", () => {
    const signatures = beginnerCourse.lessons.map(buildLessonSignature);

    expect(new Set(signatures).size).toBe(beginnerCourse.lessons.length);
  });

  it("uses topic-specific prompt keys for generated English expansion lessons", () => {
    const expansionLesson = beginnerCourse.lessons.find(
      (lesson) => lesson.id === "lesson-en-classroom-language-input"
    );

    expect(expansionLesson).toBeTruthy();

    const payload = getCurriculumLessonPayload(expansionLesson!);
    const promptKeys = payload.exercises.map((exercise) => exercise.promptKey);

    expect(promptKeys).toContain("englishExpansion.prompts.classroomLanguage1.primary");
    expect(promptKeys).not.toContain("englishExpansion.prompts.primary");
  });

  it("hardens A1 Survival English lessons with practical real-life sentences", () => {
    const a1LessonIds = beginnerCourse.lessons
      .filter((lesson) => lesson.sectionId === "a1_survival")
      .map((lesson) => lesson.id);

    expect(a1LessonIds).toHaveLength(24);

    for (const lessonId of a1LessonIds) {
      const lesson = beginnerCourse.lessons.find((candidate) => candidate.id === lessonId);

      expect(lesson).toBeTruthy();

      const payload = getCurriculumLessonPayload(lesson!);
      const firstContentExercise = payload.exercises.find((exercise) => exercise.type === "multiple_choice");

      expect(firstContentExercise?.promptKey).toMatch(/^englishExpansion\.prompts\.[a-zA-Z0-9]+\.primary$/u);
      expect(buildLessonSignature(lesson!)).not.toContain(
        "I can talk about"
      );
    }
  });

  it("localizes hardened A1 content in Mongolian and English resource trees", () => {
    expect(
      englishExpansionLocaleResources.mn.lesson.englishExpansion.prompts.classroomLanguage1.primary
    ).toBe("Ангид хэрэглэх хүсэлтийг сонгоно уу.");
    expect(
      englishExpansionLocaleResources.en.lesson.englishExpansion.choices.futureArrangements3.target
    ).toBe("I can make plans for later.");
  });

  it("adds A0-A2 English practice for grammar, listening, speaking, writing, and conversation", () => {
    const a0ToA2Lessons = beginnerCourse.lessons.filter((lesson) =>
      ["a0_foundations", "a1_survival", "a2_independence"].includes(lesson.sectionId ?? "")
    );

    expect(a0ToA2Lessons.length).toBeGreaterThanOrEqual(60);

    for (const lesson of a0ToA2Lessons) {
      const payload = getCurriculumLessonPayload(lesson);
      const exerciseTypes = new Set(payload.exercises.map((exercise) => exercise.type));
      const audioAssetIds = payload.exercises.flatMap((exercise) => {
        if (exercise.type === "listen_select" || exercise.type === "listen_type") {
          return [exercise.audio.assetId];
        }

        if (exercise.type === "speak_repeat") {
          return [exercise.referenceAudio.assetId];
        }

        return [];
      });

      expect(Array.from(exerciseTypes)).toEqual(expect.arrayContaining([
          "grammar_tip",
          "listen_select",
          "listen_type",
          "speak_repeat",
          "guided_writing",
          "conversation_reply",
      ]));
      expect(audioAssetIds.every((assetId) => assetId.includes(lesson.id))).toBe(true);
    }
  });

  it("keeps English-to-Mongolian lessons dual-script for target-language content", () => {
    for (const lesson of englishToMongolianStarterCourse.lessons) {
      const payload = getCurriculumLessonPayload(lesson);
      const dualScriptExerciseCount = payload.exercises.filter((exercise) => {
        if (exercise.promptScriptText) {
          return true;
        }

        if (exercise.type === "multiple_choice" || exercise.type === "listen_select") {
          return exercise.choices.some((choice) => choice.scriptText);
        }

        if (exercise.type === "tap_order") {
          return exercise.tokens.some((token) => token.scriptText);
        }

        return exercise.type === "speak_repeat" && Boolean(exercise.referenceScriptText);
      }).length;

      expect(dualScriptExerciseCount).toBeGreaterThanOrEqual(6);
    }
  });
});
