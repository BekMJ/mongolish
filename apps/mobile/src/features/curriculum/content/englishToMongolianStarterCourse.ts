import { parseCurriculumCourse } from "../schemas/curriculumSchema";
import {
  CurriculumCefrLevel,
  CurriculumCourse,
  CurriculumLesson,
  CurriculumSectionId,
} from "../types/curriculum";
import type { CoursePackSectionMetadata } from "./coursePackTypes";

type LessonSeed = Pick<
  CurriculumLesson,
  | "id"
  | "unitId"
  | "unitOrder"
  | "orderInUnit"
  | "pathOrder"
  | "sectionId"
  | "cefrLevel"
  | "nodeType"
  | "titleKey"
  | "objectiveKey"
  | "prerequisiteLessonIds"
  | "isReview"
  | "isCheckpoint"
  | "skillTags"
  | "introducedItemIds"
  | "reviewItemIds"
  | "difficultyBand"
  | "prioritizedIntents"
>;

type MongolianUnitSeed = {
  id: string;
  sectionId: CurriculumSectionId;
  cefrLevel: CurriculumCefrLevel;
  communicationGoal: string;
  grammarFocus: string;
  estimatedMinutes: number;
  titleKey: string;
  lessons: Array<{
    id: string;
    titleKey: string;
    objectiveKey: string;
    nodeType: CurriculumLesson["nodeType"];
    skillTags: string[];
    introducedItemIds: string[];
    reviewItemIds: string[];
    difficultyBand: CurriculumLesson["difficultyBand"];
    prioritizedIntents: CurriculumLesson["prioritizedIntents"];
  }>;
};

const lesson = (seed: LessonSeed): CurriculumLesson => ({
  ...seed,
  passRule: {
    minAccuracy: seed.isCheckpoint ? 0.85 : 0.8,
    minCorrectAnswers: seed.isCheckpoint ? 7 : 6,
  },
  rewardProfile: {
    baseXp: seed.isCheckpoint ? 24 : seed.nodeType === "personalized_practice" ? 16 : 14,
    bonusXp: seed.isCheckpoint ? 12 : 6,
    gems: seed.isCheckpoint ? 12 : seed.nodeType === "personalized_practice" ? 8 : 5,
    chestEligible: seed.isCheckpoint || seed.nodeType === "personalized_practice",
  },
});

const mongolianUnits: MongolianUnitSeed[] = [
  {
    id: "unit-mn-sounds-greetings",
    sectionId: "a0_foundations",
    cefrLevel: "A0",
    communicationGoal: "Hear core Mongolian sounds and use first greetings.",
    grammarFocus: "Romanized pronunciation, greeting particles, basic intonation",
    estimatedMinutes: 45,
    titleKey: "curriculum.units.mnSoundsGreetings.title",
    lessons: [
      {
        id: "lesson-mn-sounds-vowels",
        titleKey: "curriculum.lessons.mnSoundsVowels.title",
        objectiveKey: "curriculum.objectives.mnSoundsVowels",
        nodeType: "lesson",
        skillTags: ["sounds", "vowels", "romanization"],
        introducedItemIds: ["mn:a-e-i", "mn:o-u-oe-ue"],
        reviewItemIds: [],
        difficultyBand: "intro",
        prioritizedIntents: ["daily_conversation", "travel"],
      },
      {
        id: "lesson-mn-greetings-hello",
        titleKey: "curriculum.lessons.mnGreetingsHello.title",
        objectiveKey: "curriculum.objectives.mnGreetingsHello",
        nodeType: "lesson",
        skillTags: ["greeting", "script"],
        introducedItemIds: ["mn:sain-uu", "mn:sain-baina-uu"],
        reviewItemIds: ["mn:a-e-i"],
        difficultyBand: "intro",
        prioritizedIntents: ["daily_conversation", "travel"],
      },
      {
        id: "lesson-mn-greetings-checkpoint",
        titleKey: "curriculum.lessons.mnGreetingsCheckpoint.title",
        objectiveKey: "curriculum.objectives.mnGreetingsCheckpoint",
        nodeType: "checkpoint",
        skillTags: ["review", "greeting", "sounds"],
        introducedItemIds: [],
        reviewItemIds: ["mn:sain-uu", "mn:sain-baina-uu", "mn:a-e-i"],
        difficultyBand: "medium",
        prioritizedIntents: ["daily_conversation", "travel"],
      },
    ],
  },
  {
    id: "unit-mn-politeness-intros",
    sectionId: "a0_foundations",
    cefrLevel: "A0",
    communicationGoal: "Use polite words and introduce your name.",
    grammarFocus: "Polite formulae and simple identity phrases",
    estimatedMinutes: 45,
    titleKey: "curriculum.units.mnPolitenessIntros.title",
    lessons: [
      {
        id: "lesson-mn-polite-basics",
        titleKey: "curriculum.lessons.mnPoliteBasics.title",
        objectiveKey: "curriculum.objectives.mnPoliteBasics",
        nodeType: "lesson",
        skillTags: ["polite", "script"],
        introducedItemIds: ["mn:bayarlalaa", "mn:uuchlaarai", "mn:bayartai"],
        reviewItemIds: ["mn:sain-uu"],
        difficultyBand: "easy",
        prioritizedIntents: ["daily_conversation", "school_exams"],
      },
      {
        id: "lesson-mn-introduce-name",
        titleKey: "curriculum.lessons.mnIntroduceName.title",
        objectiveKey: "curriculum.objectives.mnIntroduceName",
        nodeType: "lesson",
        skillTags: ["introductions", "identity"],
        introducedItemIds: ["mn:namaig-gedeg", "mn:taniltsaya"],
        reviewItemIds: ["mn:sain-baina-uu"],
        difficultyBand: "easy",
        prioritizedIntents: ["daily_conversation", "work_tech"],
      },
      {
        id: "lesson-mn-intro-politeness-review",
        titleKey: "curriculum.lessons.mnIntroPolitenessReview.title",
        objectiveKey: "curriculum.objectives.mnIntroPolitenessReview",
        nodeType: "personalized_practice",
        skillTags: ["review", "polite", "introductions"],
        introducedItemIds: [],
        reviewItemIds: ["mn:bayarlalaa", "mn:uuchlaarai", "mn:namaig-gedeg"],
        difficultyBand: "adaptive",
        prioritizedIntents: ["daily_conversation", "work_tech"],
      },
    ],
  },
  {
    id: "unit-mn-basic-questions",
    sectionId: "a1_survival",
    cefrLevel: "A1",
    communicationGoal: "Ask basic questions and talk about language ability.",
    grammarFocus: "Question words, yes/no questions, ability phrases",
    estimatedMinutes: 55,
    titleKey: "curriculum.units.mnBasicQuestions.title",
    lessons: [
      {
        id: "lesson-mn-language-ability",
        titleKey: "curriculum.lessons.mnLanguageAbility.title",
        objectiveKey: "curriculum.objectives.mnLanguageAbility",
        nodeType: "lesson",
        skillTags: ["questions", "language-ability"],
        introducedItemIds: ["mn:angliar-yaridag-uu", "mn:bi-baga-medne"],
        reviewItemIds: ["mn:namaig-gedeg"],
        difficultyBand: "medium",
        prioritizedIntents: ["daily_conversation", "school_exams"],
      },
      {
        id: "lesson-mn-question-words",
        titleKey: "curriculum.lessons.mnQuestionWords.title",
        objectiveKey: "curriculum.objectives.mnQuestionWords",
        nodeType: "lesson",
        skillTags: ["questions", "who-where-when"],
        introducedItemIds: ["mn:haana", "mn:hezee", "mn:yagaad"],
        reviewItemIds: ["mn:angliar-yaridag-uu"],
        difficultyBand: "medium",
        prioritizedIntents: ["travel", "daily_conversation"],
      },
      {
        id: "lesson-mn-question-checkpoint",
        titleKey: "curriculum.lessons.mnQuestionCheckpoint.title",
        objectiveKey: "curriculum.objectives.mnQuestionCheckpoint",
        nodeType: "checkpoint",
        skillTags: ["checkpoint", "questions"],
        introducedItemIds: [],
        reviewItemIds: ["mn:haana", "mn:hezee", "mn:angliar-yaridag-uu"],
        difficultyBand: "hard",
        prioritizedIntents: ["travel", "daily_conversation"],
      },
    ],
  },
  {
    id: "unit-mn-needs-help",
    sectionId: "a1_survival",
    cefrLevel: "A1",
    communicationGoal: "Ask for help and explain simple needs or feelings.",
    grammarFocus: "Need/help phrases and present-state expressions",
    estimatedMinutes: 55,
    titleKey: "curriculum.units.mnNeedsHelp.title",
    lessons: [
      {
        id: "lesson-mn-help-needs",
        titleKey: "curriculum.lessons.mnHelpNeeds.title",
        objectiveKey: "curriculum.objectives.mnHelpNeeds",
        nodeType: "lesson",
        skillTags: ["help", "needs"],
        introducedItemIds: ["mn:nadad-tuslaach", "mn:nadad-us-heregtei"],
        reviewItemIds: ["mn:uuchlaarai"],
        difficultyBand: "easy",
        prioritizedIntents: ["travel", "work_tech"],
      },
      {
        id: "lesson-mn-feelings-health",
        titleKey: "curriculum.lessons.mnFeelingsHealth.title",
        objectiveKey: "curriculum.objectives.mnFeelingsHealth",
        nodeType: "lesson",
        skillTags: ["feelings", "health"],
        introducedItemIds: ["mn:bi-yadarch-baina", "mn:bi-uvchtei-baina"],
        reviewItemIds: ["mn:nadad-us-heregtei"],
        difficultyBand: "medium",
        prioritizedIntents: ["travel", "daily_conversation"],
      },
      {
        id: "lesson-mn-needs-help-review",
        titleKey: "curriculum.lessons.mnNeedsHelpReview.title",
        objectiveKey: "curriculum.objectives.mnNeedsHelpReview",
        nodeType: "personalized_practice",
        skillTags: ["review", "needs", "health"],
        introducedItemIds: [],
        reviewItemIds: ["mn:nadad-tuslaach", "mn:bi-yadarch-baina", "mn:bi-uvchtei-baina"],
        difficultyBand: "adaptive",
        prioritizedIntents: ["travel", "daily_conversation"],
      },
    ],
  },
  {
    id: "unit-mn-food-market",
    sectionId: "a1_survival",
    cefrLevel: "A1",
    communicationGoal: "Buy food, drinks, and ask simple market questions.",
    grammarFocus: "Request phrases, prices, and object words",
    estimatedMinutes: 55,
    titleKey: "curriculum.units.mnFoodMarketExpanded.title",
    lessons: [
      {
        id: "lesson-mn-food-market",
        titleKey: "curriculum.lessons.mnFoodMarket.title",
        objectiveKey: "curriculum.objectives.mnFoodMarket",
        nodeType: "lesson",
        skillTags: ["food", "market"],
        introducedItemIds: ["mn:tsai-avya", "mn:ene-hed-ve", "mn:talh"],
        reviewItemIds: ["mn:bayarlalaa"],
        difficultyBand: "medium",
        prioritizedIntents: ["travel", "daily_conversation"],
      },
      {
        id: "lesson-mn-drinks-food",
        titleKey: "curriculum.lessons.mnDrinksFood.title",
        objectiveKey: "curriculum.objectives.mnDrinksFood",
        nodeType: "lesson",
        skillTags: ["food", "drinks"],
        introducedItemIds: ["mn:us-avya", "mn:coffee-avya", "mn:hool-avya"],
        reviewItemIds: ["mn:tsai-avya"],
        difficultyBand: "medium",
        prioritizedIntents: ["travel", "daily_conversation"],
      },
      {
        id: "lesson-mn-food-market-checkpoint",
        titleKey: "curriculum.lessons.mnFoodMarketCheckpoint.title",
        objectiveKey: "curriculum.objectives.mnFoodMarketCheckpoint",
        nodeType: "checkpoint",
        skillTags: ["checkpoint", "food", "market"],
        introducedItemIds: [],
        reviewItemIds: ["mn:tsai-avya", "mn:ene-hed-ve", "mn:hool-avya"],
        difficultyBand: "hard",
        prioritizedIntents: ["travel", "daily_conversation"],
      },
    ],
  },
  {
    id: "unit-mn-numbers-time",
    sectionId: "a1_survival",
    cefrLevel: "A1",
    communicationGoal: "Use numbers, money, and basic time phrases.",
    grammarFocus: "Counting, time questions, and amount phrases",
    estimatedMinutes: 55,
    titleKey: "curriculum.units.mnNumbersTimeExpanded.title",
    lessons: [
      {
        id: "lesson-mn-numbers-time",
        titleKey: "curriculum.lessons.mnNumbersTime.title",
        objectiveKey: "curriculum.objectives.mnNumbersTime",
        nodeType: "lesson",
        skillTags: ["numbers", "time"],
        introducedItemIds: ["mn:neg-hoyor-gurav", "mn:heden-tsag", "mn:doloon-tsag"],
        reviewItemIds: ["mn:ene-hed-ve"],
        difficultyBand: "medium",
        prioritizedIntents: ["school_exams", "travel"],
      },
      {
        id: "lesson-mn-money-counting",
        titleKey: "curriculum.lessons.mnMoneyCounting.title",
        objectiveKey: "curriculum.objectives.mnMoneyCounting",
        nodeType: "lesson",
        skillTags: ["money", "numbers"],
        introducedItemIds: ["mn:tavan-myanga", "mn:zuun-tugrug"],
        reviewItemIds: ["mn:heden-tsag"],
        difficultyBand: "medium",
        prioritizedIntents: ["travel", "daily_conversation"],
      },
      {
        id: "lesson-mn-number-time-review",
        titleKey: "curriculum.lessons.mnNumberTimeReview.title",
        objectiveKey: "curriculum.objectives.mnNumberTimeReview",
        nodeType: "personalized_practice",
        skillTags: ["review", "numbers", "time"],
        introducedItemIds: [],
        reviewItemIds: ["mn:neg-hoyor-gurav", "mn:doloon-tsag", "mn:tavan-myanga"],
        difficultyBand: "adaptive",
        prioritizedIntents: ["travel", "school_exams"],
      },
    ],
  },
  {
    id: "unit-mn-people-places",
    sectionId: "a2_independence",
    cefrLevel: "A2",
    communicationGoal: "Talk about people and practical places around town.",
    grammarFocus: "Possession, people/place nouns, and location phrases",
    estimatedMinutes: 65,
    titleKey: "curriculum.units.mnPeoplePlaces.title",
    lessons: [
      {
        id: "lesson-mn-family-people",
        titleKey: "curriculum.lessons.mnFamilyPeople.title",
        objectiveKey: "curriculum.objectives.mnFamilyPeople",
        nodeType: "lesson",
        skillTags: ["family", "people"],
        introducedItemIds: ["mn:mini-ger-bul", "mn:naiz", "mn:ter-minii-eej"],
        reviewItemIds: ["mn:namaig-gedeg"],
        difficultyBand: "medium",
        prioritizedIntents: ["daily_conversation", "school_exams"],
      },
      {
        id: "lesson-mn-places-around-town",
        titleKey: "curriculum.lessons.mnPlacesAroundTown.title",
        objectiveKey: "curriculum.objectives.mnPlacesAroundTown",
        nodeType: "lesson",
        skillTags: ["places", "town"],
        introducedItemIds: ["mn:delguur", "mn:surguuli", "mn:jorlon"],
        reviewItemIds: ["mn:mini-ger-bul"],
        difficultyBand: "medium",
        prioritizedIntents: ["travel", "daily_conversation"],
      },
      {
        id: "lesson-mn-people-places-checkpoint",
        titleKey: "curriculum.lessons.mnPeoplePlacesCheckpoint.title",
        objectiveKey: "curriculum.objectives.mnPeoplePlacesCheckpoint",
        nodeType: "checkpoint",
        skillTags: ["checkpoint", "people", "places"],
        introducedItemIds: [],
        reviewItemIds: ["mn:mini-ger-bul", "mn:delguur", "mn:naiz"],
        difficultyBand: "hard",
        prioritizedIntents: ["travel", "daily_conversation"],
      },
    ],
  },
  {
    id: "unit-mn-directions-dialogues",
    sectionId: "a2_independence",
    cefrLevel: "A2",
    communicationGoal: "Handle directions and repair short conversations.",
    grammarFocus: "Where questions, directional phrases, and repair requests",
    estimatedMinutes: 65,
    titleKey: "curriculum.units.mnDirectionsDialogues.title",
    lessons: [
      {
        id: "lesson-mn-directions-places",
        titleKey: "curriculum.lessons.mnDirectionsPlaces.title",
        objectiveKey: "curriculum.objectives.mnDirectionsPlaces",
        nodeType: "lesson",
        skillTags: ["directions", "places"],
        introducedItemIds: ["mn:zochid-buudal-haana", "mn:zuun-tiish", "mn:banknii-hajuud"],
        reviewItemIds: ["mn:avtobus-haana-ve"],
        difficultyBand: "hard",
        prioritizedIntents: ["travel", "work_tech"],
      },
      {
        id: "lesson-mn-short-dialogues",
        titleKey: "curriculum.lessons.mnShortDialogues.title",
        objectiveKey: "curriculum.objectives.mnShortDialogues",
        nodeType: "lesson",
        skillTags: ["dialogue", "conversation"],
        introducedItemIds: ["mn:udaan-helne-uu", "mn:dahin-helne-uu"],
        reviewItemIds: ["mn:zochid-buudal-haana", "mn:nadad-tuslaach"],
        difficultyBand: "hard",
        prioritizedIntents: ["daily_conversation", "travel"],
      },
      {
        id: "lesson-mn-conversation-checkpoint",
        titleKey: "curriculum.lessons.mnConversationCheckpoint.title",
        objectiveKey: "curriculum.objectives.mnConversationCheckpoint",
        nodeType: "checkpoint",
        skillTags: ["checkpoint", "conversation"],
        introducedItemIds: [],
        reviewItemIds: ["mn:mini-ger-bul", "mn:zochid-buudal-haana", "mn:tsai-avya", "mn:nadad-tuslaach"],
        difficultyBand: "adaptive",
        prioritizedIntents: ["travel", "daily_conversation"],
      },
    ],
  },
];

const lessons = mongolianUnits.flatMap((unit, unitIndex) =>
  unit.lessons.map((seed, lessonIndex) => {
    const pathOrder = unitIndex * 3 + lessonIndex + 1;
    const previousLessonId =
      pathOrder === 1 ? null : mongolianUnits[Math.floor((pathOrder - 2) / 3)]?.lessons[(pathOrder - 2) % 3]?.id;
    const isReviewNode = seed.nodeType === "checkpoint" || seed.nodeType === "personalized_practice";

    return lesson({
      ...seed,
      unitId: unit.id,
      unitOrder: unitIndex + 1,
      orderInUnit: lessonIndex + 1,
      pathOrder,
      sectionId: unit.sectionId,
      cefrLevel: unit.cefrLevel,
      prerequisiteLessonIds: previousLessonId ? [previousLessonId] : [],
      isReview: isReviewNode,
      isCheckpoint: isReviewNode,
    });
  })
);

export const englishToMongolianStarterCourseSeed: CurriculumCourse = {
  id: "en-mn-starter",
  version: "3.0.0",
  contentSource: "local_pack",
  localePair: {
    source: "en",
    target: "mn",
  },
  metadata: {
    onboardingIntentPolicy: "single_path_prioritized_examples",
    reviewCadence: 3,
    unitLessonCount: {
      min: 3,
      max: 3,
    },
    checkpointLessonAtUnitEnd: true,
  },
  units: mongolianUnits.map((unit, index) => ({
    id: unit.id,
    order: index + 1,
    sectionId: unit.sectionId,
    cefrLevel: unit.cefrLevel,
    communicationGoal: unit.communicationGoal,
    grammarFocus: unit.grammarFocus,
    estimatedMinutes: unit.estimatedMinutes,
    titleKey: unit.titleKey,
    lessonIds: unit.lessons.map((seed) => seed.id),
  })),
  lessons,
};

export const englishToMongolianStarterCourse = parseCurriculumCourse(
  englishToMongolianStarterCourseSeed
);

export const mongolianSurvivalSectionMetadata: CoursePackSectionMetadata[] = [
  {
    sectionId: "a0_foundations",
    cefrLevel: "A0",
    unitCount: mongolianUnits.filter((unit) => unit.sectionId === "a0_foundations").length,
    communicationGoal: "Build first Mongolian sounds, greetings, and identity phrases.",
    grammarFocus: "Romanized pronunciation, greetings, politeness, and simple identity phrases.",
    estimatedMinutes: 90,
  },
  {
    sectionId: "a1_survival",
    cefrLevel: "A1",
    unitCount: mongolianUnits.filter((unit) => unit.sectionId === "a1_survival").length,
    communicationGoal: "Survive common travel, help, food, number, and time situations.",
    grammarFocus: "Question words, request phrases, needs, numbers, prices, and time.",
    estimatedMinutes: 220,
  },
  {
    sectionId: "a2_independence",
    cefrLevel: "A2",
    unitCount: mongolianUnits.filter((unit) => unit.sectionId === "a2_independence").length,
    communicationGoal: "Manage people, places, directions, and short conversation repair.",
    grammarFocus: "Possession, location, direction, and repair phrases.",
    estimatedMinutes: 130,
  },
];
