import { beginnerCourse } from "../features/curriculum/content/beginnerCourse";
import { englishToMongolianStarterCourse } from "../features/curriculum/content/englishToMongolianStarterCourse";
import { buildPathJourneyModel } from "../features/curriculum/progression/pathJourneyModel";
import { ProgressionLedger } from "../features/curriculum/progression/progressionLedger";

describe("PATH-01/PATH-02 path journey model", () => {
  it("groups the current beginner course into stage-backed journey sections", () => {
    const model = buildPathJourneyModel({
      course: beginnerCourse,
      ledger: {},
      placementStage: null,
    });

    expect(model.sections.map((section) => section.id)).toEqual([
      "survival_basics",
      "basic_conversation",
      "functional_independence",
      "confident_interaction",
      "advanced_fluency",
    ]);
    expect(model.sections[0]?.units[0]?.id).toBe("unit-basics-connection");
    expect(model.sections[1]?.units[0]?.id).toBe("unit-en-classroom-language");
  });

  it("promotes review and checkpoint lessons into explicit node kinds", () => {
    const model = buildPathJourneyModel({
      course: beginnerCourse,
      ledger: {},
      placementStage: null,
    });
    const nodes = model.sections.flatMap((section) => section.units.flatMap((unit) => unit.lessons));

    expect(nodes.find((node) => node.id === "lesson-greetings-review")?.kind).toBe("checkpoint");
    expect(nodes.find((node) => node.id === "lesson-routine-review")?.kind).toBe("personalized_practice");
    expect(nodes.find((node) => node.id === "lesson-food-time-review")?.kind).toBe("checkpoint");
    expect(nodes.find((node) => node.id === "lesson-greetings-questions")?.kind).toBe("lesson");
  });

  it("groups the English to Mongolian starter course into its A0-A2 staged journey model", () => {
    const model = buildPathJourneyModel({
      course: englishToMongolianStarterCourse,
      learningDirectionId: "en_to_mn",
      ledger: {},
      placementStage: null,
    });

    expect(model.sections.map((section) => section.id)).toEqual([
      "survival_basics",
      "basic_conversation",
      "functional_independence",
    ]);
    expect(model.sections[0]?.units[0]?.id).toBe("unit-mn-sounds-greetings");
    expect(model.sections[0]?.units[1]?.id).toBe("unit-mn-politeness-intros");
    expect(model.sections[1]?.units[0]?.id).toBe("unit-mn-basic-questions");
    expect(model.sections[2]?.units[1]?.id).toBe("unit-mn-directions-dialogues");
    expect(model.currentNodeId).toBe("lesson-mn-sounds-vowels");
  });

  it("marks a placement-aligned current node and current stage for later-starting learners", () => {
    const model = buildPathJourneyModel({
      course: beginnerCourse,
      ledger: {},
      placementStage: "basic_conversation",
    });

    expect(model.currentNodeId).toBe("lesson-en-classroom-language-input");
    expect(model.currentStageId).toBe("basic_conversation");
    expect(
      model.sections
        .flatMap((section) => section.units.flatMap((unit) => unit.lessons))
        .find((node) => node.id === "lesson-en-classroom-language-input")?.isPlacementEntry
    ).toBe(true);
  });

  it("advances to A1 after the A0 section is completed", () => {
    const ledger: ProgressionLedger = Object.fromEntries(
      beginnerCourse.lessons.slice(0, 12).map((lesson, index) => [
        lesson.id,
        {
          attempts: 8,
          bestAccuracy: 0.92,
          passed: true,
          completedAt: `2026-04-06T12:${String(index).padStart(2, "0")}:00.000Z`,
        },
      ])
    );

    const model = buildPathJourneyModel({
      course: beginnerCourse,
      ledger,
      placementStage: null,
    });

    expect(model.currentNodeId).toBe("lesson-en-classroom-language-input");
    expect(model.currentStageId).toBe("basic_conversation");
    expect(model.sections[0]?.state).toBe("completed");
    expect(model.sections[1]?.state).toBe("current");
  });
});
