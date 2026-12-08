import { parseLessonSessionPayload } from "../features/lesson/schemas/exerciseSchema";
import {
  buildMongolianScriptSeedLessonPayload,
  buildSeedLessonPayload,
} from "../features/lesson/content/seedLessonCatalog";

describe("LESS-01 exercise schema contract", () => {
  const buildSpeakRepeatPayload = () => {
    return buildSeedLessonPayload({
      lessonId: "schema-contract-speaking",
      titleKey: "curriculum.lessons.greetingsHello.title",
      objectiveKey: "curriculum.objectives.greetingsHello",
    });
  };

  it("accepts a lesson payload with all required exercise types", () => {
    const payload = buildSpeakRepeatPayload();

    const parsed = parseLessonSessionPayload(payload);
    const renderedTypes = new Set(parsed.exercises.map((exercise) => exercise.type));

    expect(parsed.exercises.length).toBeGreaterThanOrEqual(8);
    expect(parsed.exercises.length).toBeLessThanOrEqual(12);
    expect(renderedTypes).toEqual(
      new Set([
        "grammar_tip",
        "multiple_choice",
        "tap_order",
        "short_text",
        "listen_select",
        "listen_type",
        "speak_repeat",
        "guided_writing",
        "conversation_reply",
      ])
    );
  });

  it("accepts optional dual-script Mongolian text without requiring course activation", () => {
    const payload = buildMongolianScriptSeedLessonPayload({
      lessonId: "schema-contract-mongolian-script",
      titleKey: "curriculum.lessons.greetingsHello.title",
      objectiveKey: "curriculum.objectives.greetingsHello",
    });

    const parsed = parseLessonSessionPayload(payload);
    const firstChoice =
      parsed.exercises[0]?.type === "multiple_choice"
        ? parsed.exercises[0].choices[0]
        : null;
    const shortTextExercise = parsed.exercises.find((exercise) => exercise.type === "short_text");

    expect(parsed.exercises[0]?.promptScriptText?.cyrillic).toBe("Сайн уу?");
    expect(firstChoice?.scriptText?.romanized).toBe("Sain uu");
    expect(shortTextExercise?.type === "short_text" ? shortTextExercise.acceptedScriptAnswers?.[0]?.cyrillic : null).toBe(
      "Сайн уу"
    );
  });

  it("rejects malformed dual-script text", () => {
    const payload = buildMongolianScriptSeedLessonPayload({
      lessonId: "schema-contract-bad-script",
      titleKey: "curriculum.lessons.greetingsHello.title",
      objectiveKey: "curriculum.objectives.greetingsHello",
    });

    const invalidPayload = {
      ...payload,
      exercises: payload.exercises.map((exercise, index) => {
        if (index !== 0) {
          return exercise;
        }

        return {
          ...exercise,
          promptScriptText: {
            cyrillic: "",
            romanized: "Sain uu?",
          },
        };
      }),
    };

    expect(() => parseLessonSessionPayload(invalidPayload)).toThrow();
  });

  it("rejects payloads with fewer than 8 interactions", () => {
    const payload = buildSeedLessonPayload({
      lessonId: "schema-contract-short",
      titleKey: "curriculum.lessons.greetingsHello.title",
      objectiveKey: "curriculum.objectives.greetingsHello",
    });

    const invalidPayload = {
      ...payload,
      exercises: payload.exercises.slice(0, 7),
    };

    expect(() => parseLessonSessionPayload(invalidPayload)).toThrow();
  });

  it("rejects regressive easy-to-hard difficulty ordering", () => {
    const payload = buildSeedLessonPayload({
      lessonId: "schema-contract-order",
      titleKey: "curriculum.lessons.greetingsHello.title",
      objectiveKey: "curriculum.objectives.greetingsHello",
    });

    const invalidPayload = {
      ...payload,
      exercises: payload.exercises.map((exercise, index) => {
        if (index === payload.exercises.length - 1) {
          return {
            ...exercise,
            difficulty: "easy",
          };
        }

        return exercise;
      }),
    };

    expect(() => parseLessonSessionPayload(invalidPayload)).toThrow();
  });

  it("rejects malformed speak-repeat metadata", () => {
    const payload = buildSpeakRepeatPayload();
    const invalidPayload = {
      ...payload,
      exercises: payload.exercises.map((exercise) => {
        if (exercise.type !== "speak_repeat") {
          return exercise;
        }

        return {
          ...exercise,
          attemptLimit: 0,
          hintPolicyKey: "",
          referenceAudio: {
            ...exercise.referenceAudio,
            assetId: "",
          },
        };
      }),
    };

    expect(() => parseLessonSessionPayload(invalidPayload)).toThrow();
  });
});
