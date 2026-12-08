import { getLocalCoursePack } from "../features/curriculum/content/contentPackProvider";
import {
  authoredEnglishExpansionUnitSlugs,
  getEnglishExpansionAuthoringLevel,
} from "../features/curriculum/content/englishCourseExpansion";
import {
  buildEnglishLessonBankCoverage,
  selectEnglishLessonBankGaps,
  selectMongolianSurvivalCourseIssues,
} from "../features/curriculum/content/lessonBankQuality";
import { englishToMongolianStarterCourse } from "../features/curriculum/content/englishToMongolianStarterCourse";

describe("Phase 45 content expansion quality gates", () => {
  it("tracks authored practical English units separately from generated scaffolds", () => {
    expect(authoredEnglishExpansionUnitSlugs).toEqual(expect.arrayContaining([
      "appointments",
      "classroom-language",
      "job-interviews",
      "messages-email",
      "phone-calls",
    ]));
    expect(getEnglishExpansionAuthoringLevel("appointments")).toBe("authored");
    expect(getEnglishExpansionAuthoringLevel("abstract-topics")).toBe("generated");
  });

  it("marks newly authored A2/B1 practical English lessons ready and free of scaffold copy", () => {
    const coverage = buildEnglishLessonBankCoverage();
    const authoredLessonIds = [
      "lesson-en-appointments-input",
      "lesson-en-appointments-production",
      "lesson-en-appointments-review",
      "lesson-en-phone-calls-input",
      "lesson-en-messages-email-production",
      "lesson-en-job-interviews-review",
    ];

    for (const lessonId of authoredLessonIds) {
      const record = coverage.find((candidate) => candidate.lessonId === lessonId);

      expect(record).toBeTruthy();
      expect(record?.authoringLevel).toBe("authored");
      expect(record?.readiness).toBe("ready");
      expect(record?.hasGenericScaffoldText).toBe(false);
      expect(record?.hasPracticalDialogue).toBe(true);
      expect(record?.hasListeningSpeakingWriting).toBe(true);
      expect(record?.skillDimensions).toEqual(expect.arrayContaining([
        "grammar",
        "listening",
        "speaking",
        "writing",
        "conversation",
      ]));
    }
  });

  it("keeps generated English lesson-bank gaps explicit for future authoring", () => {
    const gaps = selectEnglishLessonBankGaps();

    expect(gaps).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "generic_scaffold_text",
          directionId: "mn_to_en",
          lessonId: "lesson-en-abstract-topics-input",
        }),
      ])
    );
    expect(gaps).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          lessonId: "lesson-en-appointments-input",
        }),
      ])
    );
  });

  it("exposes English-to-Mongolian as a sectioned A0-A2 survival pack", () => {
    const pack = getLocalCoursePack("en_to_mn");

    expect(pack.sections?.map((section) => section.sectionId)).toEqual([
      "a0_foundations",
      "a1_survival",
      "a2_independence",
    ]);
    expect(pack.sections?.map((section) => section.unitCount)).toEqual([2, 4, 2]);
    expect(selectMongolianSurvivalCourseIssues()).toEqual([]);

    for (const unit of englishToMongolianStarterCourse.units) {
      expect(unit.sectionId).toEqual(expect.any(String));
      expect(unit.cefrLevel).toMatch(/^A[0-2]$/u);
      expect(unit.communicationGoal).toEqual(expect.any(String));
      expect(unit.grammarFocus).toEqual(expect.any(String));
    }
  });
});
