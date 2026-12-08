import {
  getPlayableCourseForDirection,
  isCoursePlayableForDirection,
} from "../features/curriculum/content/courseRegistry";
import {
  englishToMongolianStarterCourse,
  englishToMongolianStarterCourseSeed,
} from "../features/curriculum/content/englishToMongolianStarterCourse";
import { curriculumCourseSchema } from "../features/curriculum/schemas/curriculumSchema";
import {
  getLessonsByUnit,
  getOrderedLessons,
  getOrderedUnits,
} from "../features/curriculum/selectors/curriculumSelectors";
import { getCurriculumLessonPayload } from "../features/lesson/content/lessonPayloadProvider";
import { ENGLISH_TO_MONGOLIAN_STARTER_LESSON_IDS } from "../features/lesson/content/seedLessonCatalog";
import type { LessonExercise } from "../features/lesson/types/exercise";
import enCurriculum from "../i18n/locales/en/curriculum.json";
import mnCurriculum from "../i18n/locales/mn/curriculum.json";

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

const expectScriptPrompt = (exercise: LessonExercise) => {
  expect(exercise.promptScriptText?.cyrillic).toEqual(expect.any(String));
  expect(exercise.promptScriptText?.romanized).toEqual(expect.any(String));
};

const collectScriptTexts = (exercise: LessonExercise): string[] => {
  const values: string[] = [];

  if (exercise.promptScriptText) {
    values.push(exercise.promptScriptText.cyrillic, exercise.promptScriptText.romanized);
  }

  if (exercise.type === "multiple_choice" || exercise.type === "listen_select") {
    for (const choice of exercise.choices) {
      if (choice.scriptText) {
        values.push(choice.scriptText.cyrillic, choice.scriptText.romanized);
      }
    }
  }

  if (exercise.type === "tap_order") {
    for (const token of exercise.tokens) {
      if (token.scriptText) {
        values.push(token.scriptText.cyrillic, token.scriptText.romanized);
      }
    }
  }

  if (exercise.type === "listen_select" && exercise.audio.transcriptScriptText) {
    values.push(
      exercise.audio.transcriptScriptText.cyrillic,
      exercise.audio.transcriptScriptText.romanized
    );
  }

  if (exercise.type === "speak_repeat" && exercise.referenceScriptText) {
    values.push(exercise.referenceScriptText.cyrillic, exercise.referenceScriptText.romanized);
  }

  if (exercise.type === "short_text") {
    for (const answer of exercise.acceptedScriptAnswers ?? []) {
      values.push(answer.cyrillic, answer.romanized);
    }
  }

  return values;
};

describe("CURR-06/CURR-08 English to Mongolian starter course", () => {
  it("registers English to Mongolian as a playable starter course", () => {
    expect(isCoursePlayableForDirection("en_to_mn")).toBe(true);
    expect(getPlayableCourseForDirection("en_to_mn").id).toBe("en-mn-starter");
    expect(getPlayableCourseForDirection("mn_to_en").id).toBe("mn-en-beginner");
  });

  it("validates the starter course seed and preserves the A0-A2 path shape", () => {
    expect(() => curriculumCourseSchema.parse(englishToMongolianStarterCourseSeed)).not.toThrow();
    expect(englishToMongolianStarterCourse.localePair).toEqual({
      source: "en",
      target: "mn",
    });

    const orderedUnits = getOrderedUnits(englishToMongolianStarterCourse);
    const orderedLessons = getOrderedLessons(englishToMongolianStarterCourse);

    expect(orderedUnits).toHaveLength(8);
    expect(orderedLessons).toHaveLength(24);
    expect(orderedLessons.map((lesson) => lesson.id)).toEqual(
      ENGLISH_TO_MONGOLIAN_STARTER_LESSON_IDS
    );

    for (const unit of orderedUnits) {
      const unitLessons = getLessonsByUnit(unit.id, englishToMongolianStarterCourse);

      expect(unitLessons).toHaveLength(3);
      expect(unitLessons[unitLessons.length - 1]?.isReview).toBe(true);
      expect(["checkpoint", "personalized_practice"]).toContain(
        unitLessons[unitLessons.length - 1]?.nodeType
      );
    }
  });

  it("has English and Mongolian localization for all starter labels", () => {
    const missingKeys: string[] = [];
    const locales = [enCurriculum, mnCurriculum] as LocaleObject[];

    for (const locale of locales) {
      for (const unit of englishToMongolianStarterCourse.units) {
        if (!hasPath(locale, unit.titleKey)) {
          missingKeys.push(unit.titleKey);
        }
      }

      for (const lesson of englishToMongolianStarterCourse.lessons) {
        if (!hasPath(locale, lesson.titleKey)) {
          missingKeys.push(lesson.titleKey);
        }

        if (!hasPath(locale, lesson.objectiveKey)) {
          missingKeys.push(lesson.objectiveKey);
        }
      }
    }

    expect(missingKeys).toEqual([]);
  });

  it("returns script-aware payloads for every starter lesson", () => {
    for (const lesson of englishToMongolianStarterCourse.lessons) {
      const payload = getCurriculumLessonPayload(lesson);

      expect(payload.lessonId).toBe(lesson.id);
      expect(payload.exercises).toHaveLength(8);

      for (const exercise of payload.exercises) {
        expectScriptPrompt(exercise);
      }

      const multipleChoice = payload.exercises.find((exercise) => exercise.type === "multiple_choice");
      const shortText = payload.exercises.find((exercise) => exercise.type === "short_text");
      const listenSelect = payload.exercises.find((exercise) => exercise.type === "listen_select");
      const speakRepeat = payload.exercises.find((exercise) => exercise.type === "speak_repeat");

      expect(
        multipleChoice?.type === "multiple_choice"
          ? multipleChoice.choices.every((choice) => choice.scriptText)
          : false
      ).toBe(true);
      expect(
        shortText?.type === "short_text"
          ? shortText.acceptedScriptAnswers?.[0]?.cyrillic
          : null
      ).toEqual(expect.any(String));
      expect(
        listenSelect?.type === "listen_select"
          ? listenSelect.audio.transcriptScriptText?.romanized
          : null
      ).toEqual(expect.any(String));
      expect(
        speakRepeat?.type === "speak_repeat" ? speakRepeat.referenceScriptText?.cyrillic : null
      ).toEqual(expect.any(String));
    }
  });

  it("covers practical A0-A2 phrases across sounds, greetings, questions, needs, food, places, and dialogue repair", () => {
    const allScriptText = englishToMongolianStarterCourse.lessons.flatMap((lesson) => {
      const payload = getCurriculumLessonPayload(lesson);
      const listenSelects = payload.exercises.filter((exercise) => exercise.type === "listen_select");
      const speakRepeats = payload.exercises.filter((exercise) => exercise.type === "speak_repeat");
      const shortTexts = payload.exercises.filter((exercise) => exercise.type === "short_text");

      expect(listenSelects).toHaveLength(2);
      expect(speakRepeats).toHaveLength(1);
      expect(shortTexts).toHaveLength(1);
      expect(
        shortTexts.every((exercise) =>
          exercise.type === "short_text"
            ? Boolean(exercise.acceptedScriptAnswers?.[0]?.romanized)
            : false
        )
      ).toBe(true);

      return payload.exercises.flatMap(collectScriptTexts);
    });

    expect(allScriptText).toEqual(expect.arrayContaining([
      "Сайн уу",
      "Баярлалаа",
      "Надад туслаач",
      "Автобус хаана вэ?",
      "Энэ хэд вэ?",
      "Англиар ярьдаг уу?",
      "Би өвчтэй байна",
      "Дэлгүүр",
      "Удаан хэлнэ үү",
      "Sain uu",
      "Bayarlalaa",
      "Nadad tuslaach",
      "Avtobus haana ve?",
      "Ene hed ve?",
      "Angliar yaridag uu?",
      "Bi uvchtei baina",
      "Delguur",
      "Udaan helne uu",
    ]));
  });
});
