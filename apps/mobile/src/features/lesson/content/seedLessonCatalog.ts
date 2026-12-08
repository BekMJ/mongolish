import { parseLessonSessionPayload } from "../schemas/exerciseSchema";
import type { DualScriptText } from "../../curriculum/types/scriptPresentation";
import { LessonSessionPayload } from "../types/exercise";
import { getEnglishExpansionLessonContent } from "../../curriculum/content/englishCourseExpansion";

export type SeedLessonPayloadInput = {
  lessonId: string;
  titleKey: string;
  objectiveKey: string;
};

type StarterTextChoice = {
  id: string;
  labelKey: string;
};

type StarterTextToken = {
  id: string;
  labelKey: string;
};

type EnglishStarterLessonConfig = {
  primaryPromptKey: string;
  target: StarterTextChoice;
  distractors: StarterTextChoice[];
  orderPromptKey: string;
  orderTokens: StarterTextToken[];
  shortPromptKey: string;
  shortAcceptedAnswers: string[];
  secondaryPromptKey: string;
  secondaryTarget: StarterTextChoice;
  secondaryDistractors: StarterTextChoice[];
  listenPromptKey: string;
  listenTarget: StarterTextChoice;
  listenDistractors: StarterTextChoice[];
  transcriptKey: string;
  speakPromptKey: string;
  referenceTextKey: string;
  supportPromptKey: string;
  supportTokens: StarterTextToken[];
  supportListenPromptKey: string;
  supportListenTarget: StarterTextChoice;
  supportListenDistractors: StarterTextChoice[];
  supportTranscriptKey: string;
};

const textChoice = (id: string, labelKey: string): StarterTextChoice => ({
  id,
  labelKey,
});

const textToken = (id: string, labelKey: string): StarterTextToken => ({
  id,
  labelKey,
});

const englishCourseKey = (
  lessonKey: string,
  section: "prompts" | "choices" | "tokens" | "transcript" | "reference" | "grammar" | "writing" | "conversation",
  key: string
): string => `englishCourse.${lessonKey}.${section}.${key}`;

const buildEnglishStarterConfig = ({
  lessonKey,
  primary,
  order,
  short,
  secondary,
  listen,
  speak,
  supportOrder,
  supportListen,
}: {
  lessonKey: string;
  primary: { prompt: string; target: string; distractors: string[] };
  order: { prompt: string; tokens: string[] };
  short: { prompt: string; acceptedAnswers: string[] };
  secondary: { prompt: string; target: string; distractors: string[] };
  listen: { prompt: string; target: string; distractors: string[]; transcript: string };
  speak: { prompt: string; reference: string };
  supportOrder: { prompt: string; tokens: string[] };
  supportListen: { prompt: string; target: string; distractors: string[]; transcript: string };
}): EnglishStarterLessonConfig => ({
  primaryPromptKey: englishCourseKey(lessonKey, "prompts", primary.prompt),
  target: textChoice(`choice-${primary.target}`, englishCourseKey(lessonKey, "choices", primary.target)),
  distractors: primary.distractors.map((key) =>
    textChoice(`choice-${key}`, englishCourseKey(lessonKey, "choices", key))
  ),
  orderPromptKey: englishCourseKey(lessonKey, "prompts", order.prompt),
  orderTokens: order.tokens.map((key) =>
    textToken(`token-${key}`, englishCourseKey(lessonKey, "tokens", key))
  ),
  shortPromptKey: englishCourseKey(lessonKey, "prompts", short.prompt),
  shortAcceptedAnswers: short.acceptedAnswers,
  secondaryPromptKey: englishCourseKey(lessonKey, "prompts", secondary.prompt),
  secondaryTarget: textChoice(
    `choice-${secondary.target}`,
    englishCourseKey(lessonKey, "choices", secondary.target)
  ),
  secondaryDistractors: secondary.distractors.map((key) =>
    textChoice(`choice-${key}`, englishCourseKey(lessonKey, "choices", key))
  ),
  listenPromptKey: englishCourseKey(lessonKey, "prompts", listen.prompt),
  listenTarget: textChoice(`choice-${listen.target}`, englishCourseKey(lessonKey, "choices", listen.target)),
  listenDistractors: listen.distractors.map((key) =>
    textChoice(`choice-${key}`, englishCourseKey(lessonKey, "choices", key))
  ),
  transcriptKey: englishCourseKey(lessonKey, "transcript", listen.transcript),
  speakPromptKey: englishCourseKey(lessonKey, "prompts", speak.prompt),
  referenceTextKey: englishCourseKey(lessonKey, "reference", speak.reference),
  supportPromptKey: englishCourseKey(lessonKey, "prompts", supportOrder.prompt),
  supportTokens: supportOrder.tokens.map((key) =>
    textToken(`token-${key}`, englishCourseKey(lessonKey, "tokens", key))
  ),
  supportListenPromptKey: englishCourseKey(lessonKey, "prompts", supportListen.prompt),
  supportListenTarget: textChoice(
    `choice-${supportListen.target}`,
    englishCourseKey(lessonKey, "choices", supportListen.target)
  ),
  supportListenDistractors: supportListen.distractors.map((key) =>
    textChoice(`choice-${key}`, englishCourseKey(lessonKey, "choices", key))
  ),
  supportTranscriptKey: englishCourseKey(lessonKey, "transcript", supportListen.transcript),
});

const DEFAULT_ENGLISH_STARTER_LESSON_CONFIG: EnglishStarterLessonConfig = {
  primaryPromptKey: "prompts.greetingChoice",
  target: textChoice("choice-hello", "choices.hello"),
  distractors: [textChoice("choice-thanks", "choices.thanks"), textChoice("choice-bye", "choices.goodbye")],
  orderPromptKey: "prompts.orderGreeting",
  orderTokens: [
    textToken("token-hello", "tokens.hello"),
    textToken("token-how", "tokens.how"),
    textToken("token-are-you", "tokens.areYou"),
  ],
  shortPromptKey: "prompts.shortGreeting",
  shortAcceptedAnswers: ["hello", "hello!"],
  secondaryPromptKey: "prompts.routineChoice",
  secondaryTarget: textChoice("choice-morning", "choices.goodMorning"),
  secondaryDistractors: [textChoice("choice-night", "choices.goodNight"), textChoice("choice-sorry", "choices.sorry")],
  listenPromptKey: "prompts.listenGreeting",
  listenTarget: textChoice("choice-hello-there", "choices.helloThere"),
  listenDistractors: [textChoice("choice-see-you", "choices.seeYou"), textChoice("choice-thank-you", "choices.thankYou")],
  transcriptKey: "transcript.greeting1",
  speakPromptKey: "prompts.speakingGreeting",
  referenceTextKey: "reference.speakingGreeting",
  supportPromptKey: "prompts.orderSupport",
  supportTokens: [
    textToken("token-can", "tokens.can"),
    textToken("token-you", "tokens.you"),
    textToken("token-help-me", "tokens.helpMe"),
  ],
  supportListenPromptKey: "prompts.listenSupport",
  supportListenTarget: textChoice("choice-help-me-please", "choices.helpMePlease"),
  supportListenDistractors: [textChoice("choice-where-bus", "choices.whereBus"), textChoice("choice-good-evening", "choices.goodEvening")],
  supportTranscriptKey: "transcript.support1",
};

const ENGLISH_STARTER_LESSON_CONFIGS: Record<string, EnglishStarterLessonConfig> = {
  "lesson-greetings-hello": buildEnglishStarterConfig({
    lessonKey: "greetingsHello",
    primary: { prompt: "chooseHello", target: "hello", distractors: ["thanks", "goodbye"] },
    order: { prompt: "buildMyName", tokens: ["my", "name", "is", "sara"] },
    short: { prompt: "typeHello", acceptedAnswers: ["hello", "hello!"] },
    secondary: { prompt: "chooseNiceMeet", target: "niceMeet", distractors: ["goodNight", "whereBus"] },
    listen: { prompt: "listenNiceMeet", target: "niceMeet", distractors: ["goodbye", "thankYou"], transcript: "niceMeet" },
    speak: { prompt: "speakIntroduction", reference: "helloMyNameSara" },
    supportOrder: { prompt: "buildFromMongolia", tokens: ["i", "am", "from", "mongolia"] },
    supportListen: { prompt: "listenFromMongolia", target: "fromMongolia", distractors: ["goodMorning", "helpMePlease"], transcript: "fromMongolia" },
  }),
  "lesson-greetings-questions": buildEnglishStarterConfig({
    lessonKey: "greetingsQuestions",
    primary: { prompt: "chooseNameQuestion", target: "whatName", distractors: ["goodMorning", "thankYou"] },
    order: { prompt: "buildWhereFrom", tokens: ["where", "are", "you", "from"] },
    short: { prompt: "typeNameQuestion", acceptedAnswers: ["what is your name?", "what is your name"] },
    secondary: { prompt: "chooseFromMongolia", target: "fromMongolia", distractors: ["goodbye", "sorry"] },
    listen: { prompt: "listenWhereFrom", target: "whereFrom", distractors: ["niceMeet", "goodNight"], transcript: "whereFrom" },
    speak: { prompt: "speakNameQuestion", reference: "whatName" },
    supportOrder: { prompt: "buildLiveUlaanbaatar", tokens: ["i", "live", "in", "ulaanbaatar"] },
    supportListen: { prompt: "listenLiveUlaanbaatar", target: "liveUlaanbaatar", distractors: ["whereBus", "thankYou"], transcript: "liveUlaanbaatar" },
  }),
  "lesson-greetings-review": buildEnglishStarterConfig({
    lessonKey: "greetingsReview",
    primary: { prompt: "chooseIntro", target: "helloMyNameSara", distractors: ["whereBus", "goodNight"] },
    order: { prompt: "buildNiceMeet", tokens: ["nice", "to", "meet", "you"] },
    short: { prompt: "typeFromMongolia", acceptedAnswers: ["i am from mongolia", "i'm from mongolia"] },
    secondary: { prompt: "chooseWhereFrom", target: "whereFrom", distractors: ["goodbye", "thanks"] },
    listen: { prompt: "listenIntro", target: "helloMyNameSara", distractors: ["helpMePlease", "goodMorning"], transcript: "helloMyNameSara" },
    speak: { prompt: "speakWhereFrom", reference: "whereFrom" },
    supportOrder: { prompt: "buildMyName", tokens: ["my", "name", "is", "bold"] },
    supportListen: { prompt: "listenMyNameBold", target: "myNameBold", distractors: ["goodEvening", "thankYou"], transcript: "myNameBold" },
  }),
  "lesson-routine-start": buildEnglishStarterConfig({
    lessonKey: "routineStart",
    primary: { prompt: "chooseWakeUp", target: "wakeUp", distractors: ["goodbye", "sorry"] },
    order: { prompt: "buildEatBreakfast", tokens: ["i", "eat", "breakfast"] },
    short: { prompt: "typeWakeUp", acceptedAnswers: ["i wake up"] },
    secondary: { prompt: "chooseGoWork", target: "goWork", distractors: ["goodNight", "thankYou"] },
    listen: { prompt: "listenBreakfast", target: "eatBreakfast", distractors: ["whereFrom", "goodbye"], transcript: "eatBreakfast" },
    speak: { prompt: "speakWakeUp", reference: "wakeUp" },
    supportOrder: { prompt: "buildGoSchool", tokens: ["i", "go", "to", "school"] },
    supportListen: { prompt: "listenGoSchool", target: "goSchool", distractors: ["niceMeet", "whereBus"], transcript: "goSchool" },
  }),
  "lesson-routine-support": buildEnglishStarterConfig({
    lessonKey: "routineSupport",
    primary: { prompt: "chooseHelp", target: "canHelp", distractors: ["goodMorning", "goodbye"] },
    order: { prompt: "buildNeedWater", tokens: ["i", "need", "water"] },
    short: { prompt: "typeHelp", acceptedAnswers: ["can you help me?", "can you help me"] },
    secondary: { prompt: "chooseSpeakSlowly", target: "speakSlowly", distractors: ["goodNight", "niceMeet"] },
    listen: { prompt: "listenNeedWater", target: "needWater", distractors: ["fromMongolia", "thankYou"], transcript: "needWater" },
    speak: { prompt: "speakHelp", reference: "canHelp" },
    supportOrder: { prompt: "buildBusStop", tokens: ["where", "is", "the", "busStop"] },
    supportListen: { prompt: "listenBusStop", target: "whereBus", distractors: ["hello", "sorry"], transcript: "whereBus" },
  }),
  "lesson-routine-review": buildEnglishStarterConfig({
    lessonKey: "routineReview",
    primary: { prompt: "chooseDailyNeed", target: "needWater", distractors: ["goodbye", "goodNight"] },
    order: { prompt: "buildCanHelp", tokens: ["can", "you", "help", "me"] },
    short: { prompt: "typeBusStop", acceptedAnswers: ["where is the bus stop?", "where is the bus stop"] },
    secondary: { prompt: "chooseMorning", target: "goodMorning", distractors: ["sorry", "goodbye"] },
    listen: { prompt: "listenCanHelp", target: "canHelp", distractors: ["wakeUp", "fromMongolia"], transcript: "canHelp" },
    speak: { prompt: "speakNeedWater", reference: "needWater" },
    supportOrder: { prompt: "buildPleaseSlowly", tokens: ["please", "speak", "slowly"] },
    supportListen: { prompt: "listenSpeakSlowly", target: "speakSlowly", distractors: ["niceMeet", "goodEvening"], transcript: "speakSlowly" },
  }),
};

Object.assign(ENGLISH_STARTER_LESSON_CONFIGS, {
  "lesson-food-order": buildEnglishStarterConfig({
    lessonKey: "foodOrder",
    primary: { prompt: "chooseTea", target: "wantTea", distractors: ["goodbye", "wakeUp"] },
    order: { prompt: "buildWantTea", tokens: ["i", "want", "tea"] },
    short: { prompt: "typeWantTea", acceptedAnswers: ["i want tea"] },
    secondary: { prompt: "chooseHowMuch", target: "howMuch", distractors: ["whereFrom", "goodNight"] },
    listen: { prompt: "listenMenu", target: "menuPlease", distractors: ["canHelp", "goodMorning"], transcript: "menuPlease" },
    speak: { prompt: "speakWantTea", reference: "wantTea" },
    supportOrder: { prompt: "buildHowMuch", tokens: ["how", "much", "is", "this"] },
    supportListen: { prompt: "listenHowMuch", target: "howMuch", distractors: ["needWater", "niceMeet"], transcript: "howMuch" },
  }),
  "lesson-numbers-time": buildEnglishStarterConfig({
    lessonKey: "numbersTime",
    primary: { prompt: "chooseThree", target: "three", distractors: ["tea", "friend"] },
    order: { prompt: "buildWhatTime", tokens: ["what", "time", "is", "it"] },
    short: { prompt: "typeSeven", acceptedAnswers: ["seven", "7"] },
    secondary: { prompt: "chooseAtSeven", target: "atSeven", distractors: ["fromMongolia", "goodbye"] },
    listen: { prompt: "listenWhatTime", target: "whatTime", distractors: ["whereBus", "thankYou"], transcript: "whatTime" },
    speak: { prompt: "speakAtSeven", reference: "atSeven" },
    supportOrder: { prompt: "buildIHaveTwo", tokens: ["i", "have", "two", "tickets"] },
    supportListen: { prompt: "listenTwoTickets", target: "twoTickets", distractors: ["wakeUp", "sorry"], transcript: "twoTickets" },
  }),
  "lesson-food-time-review": buildEnglishStarterConfig({
    lessonKey: "foodTimeReview",
    primary: { prompt: "chooseOrder", target: "wantTea", distractors: ["goodNight", "whereFrom"] },
    order: { prompt: "buildMenuPlease", tokens: ["menu", "please"] },
    short: { prompt: "typeHowMuch", acceptedAnswers: ["how much is this?", "how much is this"] },
    secondary: { prompt: "chooseTime", target: "whatTime", distractors: ["hello", "helpMePlease"] },
    listen: { prompt: "listenAtSeven", target: "atSeven", distractors: ["goodbye", "niceMeet"], transcript: "atSeven" },
    speak: { prompt: "speakHowMuch", reference: "howMuch" },
    supportOrder: { prompt: "buildAtSeven", tokens: ["at", "seven"] },
    supportListen: { prompt: "listenWantTea", target: "wantTea", distractors: ["canHelp", "goodMorning"], transcript: "wantTea" },
  }),
  "lesson-family-people": buildEnglishStarterConfig({
    lessonKey: "familyPeople",
    primary: { prompt: "chooseFamily", target: "myFamily", distractors: ["tea", "busStop"] },
    order: { prompt: "buildSheMother", tokens: ["she", "is", "my", "mother"] },
    short: { prompt: "typeFriend", acceptedAnswers: ["friend", "a friend"] },
    secondary: { prompt: "chooseFriend", target: "myFriend", distractors: ["whereBus", "goodNight"] },
    listen: { prompt: "listenFamily", target: "myFamily", distractors: ["needWater", "goodbye"], transcript: "myFamily" },
    speak: { prompt: "speakMyFamily", reference: "myFamily" },
    supportOrder: { prompt: "buildMyFriend", tokens: ["this", "is", "my", "friend"] },
    supportListen: { prompt: "listenMyFriend", target: "myFriend", distractors: ["thankYou", "whatTime"], transcript: "myFriend" },
  }),
  "lesson-travel-places": buildEnglishStarterConfig({
    lessonKey: "travelPlaces",
    primary: { prompt: "chooseHotel", target: "whereHotel", distractors: ["myFamily", "goodMorning"] },
    order: { prompt: "buildGoLeft", tokens: ["go", "left"] },
    short: { prompt: "typeNearBank", acceptedAnswers: ["near the bank"] },
    secondary: { prompt: "chooseNearBank", target: "nearBank", distractors: ["wantTea", "sorry"] },
    listen: { prompt: "listenHotel", target: "whereHotel", distractors: ["myFriend", "goodbye"], transcript: "whereHotel" },
    speak: { prompt: "speakWhereHotel", reference: "whereHotel" },
    supportOrder: { prompt: "buildNearBank", tokens: ["near", "the", "bank"] },
    supportListen: { prompt: "listenGoLeft", target: "goLeft", distractors: ["twoTickets", "niceMeet"], transcript: "goLeft" },
  }),
  "lesson-basic-conversation-checkpoint": buildEnglishStarterConfig({
    lessonKey: "basicConversationCheckpoint",
    primary: { prompt: "chooseUsefulQuestion", target: "whereHotel", distractors: ["goodNight", "tea"] },
    order: { prompt: "buildNeedWater", tokens: ["i", "need", "water"] },
    short: { prompt: "typeCanHelp", acceptedAnswers: ["can you help me?", "can you help me"] },
    secondary: { prompt: "chooseFamilySentence", target: "myFamily", distractors: ["whereFrom", "sorry"] },
    listen: { prompt: "listenMixed", target: "canHelp", distractors: ["atSeven", "goodbye"], transcript: "canHelp" },
    speak: { prompt: "speakFinal", reference: "whereHotel" },
    supportOrder: { prompt: "buildPleaseSlowly", tokens: ["please", "speak", "slowly"] },
    supportListen: { prompt: "listenFinal", target: "speakSlowly", distractors: ["wantTea", "myFriend"], transcript: "speakSlowly" },
  }),
});

const expansionKey = (
  contentKey: string,
  section: "prompts" | "choices" | "tokens" | "transcript" | "reference" | "grammar" | "writing" | "conversation",
  key: string
): string => `englishExpansion.${section}.${contentKey}.${key}`;

const resolveLessonExtensionKey = (
  lessonId: string,
  section: "grammar" | "writing" | "conversation",
  key: string
): string => {
  const expansionContent = lessonId.startsWith("lesson-en-")
    ? getEnglishExpansionLessonContent(lessonId)
    : null;

  if (expansionContent) {
    return expansionKey(expansionContent.contentKey, section, key);
  }

  return `${section}.default.${key}`;
};

const buildRubric = (requiredPhrases: string[], targetGrammar: string[]) => ({
  minWords: 4,
  requiredPhrases,
  targetGrammar,
  punctuationRequired: true,
});

const buildGeneratedEnglishExpansionConfig = (lessonId: string): EnglishStarterLessonConfig => {
  const content = getEnglishExpansionLessonContent(lessonId);

  if (!content) {
    return DEFAULT_ENGLISH_STARTER_LESSON_CONFIG;
  }

  const { contentKey } = content;

  return {
    primaryPromptKey: expansionKey(contentKey, "prompts", "primary"),
    target: textChoice(`choice-${lessonId}-target`, expansionKey(contentKey, "choices", "target")),
    distractors: [
      textChoice(`choice-${lessonId}-distractor-1`, expansionKey(contentKey, "choices", "distractorOne")),
      textChoice(`choice-${lessonId}-distractor-2`, expansionKey(contentKey, "choices", "distractorTwo")),
    ],
    orderPromptKey: expansionKey(contentKey, "prompts", "order"),
    orderTokens: content.primaryTokenKeys.map((key) =>
      textToken(`token-${lessonId}-${key}`, expansionKey(contentKey, "tokens", key))
    ),
    shortPromptKey: expansionKey(contentKey, "prompts", "short"),
    shortAcceptedAnswers: content.acceptedAnswers,
    secondaryPromptKey: expansionKey(contentKey, "prompts", "secondary"),
    secondaryTarget: textChoice(
      `choice-${lessonId}-secondary-target`,
      expansionKey(contentKey, "choices", "secondaryTarget")
    ),
    secondaryDistractors: [
      textChoice(
        `choice-${lessonId}-secondary-distractor-1`,
        expansionKey(contentKey, "choices", "secondaryDistractorOne")
      ),
      textChoice(
        `choice-${lessonId}-secondary-distractor-2`,
        expansionKey(contentKey, "choices", "secondaryDistractorTwo")
      ),
    ],
    listenPromptKey: expansionKey(contentKey, "prompts", "listen"),
    listenTarget: textChoice(
      `choice-${lessonId}-listen-target`,
      expansionKey(contentKey, "choices", "listenTarget")
    ),
    listenDistractors: [
      textChoice(
        `choice-${lessonId}-listen-distractor-1`,
        expansionKey(contentKey, "choices", "listenDistractorOne")
      ),
      textChoice(
        `choice-${lessonId}-listen-distractor-2`,
        expansionKey(contentKey, "choices", "listenDistractorTwo")
      ),
    ],
    transcriptKey: expansionKey(contentKey, "transcript", "listenTarget"),
    speakPromptKey: expansionKey(contentKey, "prompts", "speak"),
    referenceTextKey: expansionKey(contentKey, "reference", "speakTarget"),
    supportPromptKey: expansionKey(contentKey, "prompts", "supportOrder"),
    supportTokens: content.supportTokenKeys.map((key) =>
      textToken(`token-${lessonId}-${key}`, expansionKey(contentKey, "tokens", key))
    ),
    supportListenPromptKey: expansionKey(contentKey, "prompts", "supportListen"),
    supportListenTarget: textChoice(
      `choice-${lessonId}-support-listen-target`,
      expansionKey(contentKey, "choices", "supportListenTarget")
    ),
    supportListenDistractors: [
      textChoice(
        `choice-${lessonId}-support-listen-distractor-1`,
        expansionKey(contentKey, "choices", "supportListenDistractorOne")
      ),
      textChoice(
        `choice-${lessonId}-support-listen-distractor-2`,
        expansionKey(contentKey, "choices", "supportListenDistractorTwo")
      ),
    ],
    supportTranscriptKey: expansionKey(contentKey, "transcript", "supportListenTarget"),
  };
};

export const buildSeedLessonPayload = ({
  lessonId,
  titleKey,
  objectiveKey,
}: SeedLessonPayloadInput): LessonSessionPayload => {
  const config =
    ENGLISH_STARTER_LESSON_CONFIGS[lessonId] ??
    (lessonId.startsWith("lesson-en-")
      ? buildGeneratedEnglishExpansionConfig(lessonId)
      : DEFAULT_ENGLISH_STARTER_LESSON_CONFIG);

  return parseLessonSessionPayload({
    lessonId,
    titleKey,
    objectiveKey,
    exercises: [
      {
        id: `${lessonId}-grammar-1`,
        type: "grammar_tip",
        sequenceOrder: 1,
        difficulty: "easy",
        instructionKey: "instructions.grammarTip",
        promptKey: resolveLessonExtensionKey(lessonId, "grammar", "rule"),
        hintKey: "feedback.hints.grammarTip",
        reinforcementKey: "feedback.reinforcement.grammarTip",
        ruleKey: resolveLessonExtensionKey(lessonId, "grammar", "rule"),
        explanationKey: resolveLessonExtensionKey(lessonId, "grammar", "explanation"),
        exampleKeys: [
          resolveLessonExtensionKey(lessonId, "grammar", "exampleOne"),
          resolveLessonExtensionKey(lessonId, "grammar", "exampleTwo"),
        ],
        mistakeKey: resolveLessonExtensionKey(lessonId, "grammar", "commonMistake"),
        checkPromptKey: resolveLessonExtensionKey(lessonId, "grammar", "checkPrompt"),
        checkChoices: [
          textChoice(`choice-${lessonId}-grammar-correct`, resolveLessonExtensionKey(lessonId, "grammar", "correct")),
          textChoice(`choice-${lessonId}-grammar-distractor-1`, resolveLessonExtensionKey(lessonId, "grammar", "distractorOne")),
          textChoice(`choice-${lessonId}-grammar-distractor-2`, resolveLessonExtensionKey(lessonId, "grammar", "distractorTwo")),
        ],
        correctChoiceId: `choice-${lessonId}-grammar-correct`,
      },
      {
        id: `${lessonId}-mc-1`,
        type: "multiple_choice",
        sequenceOrder: 2,
        difficulty: "easy",
        instructionKey: "instructions.multipleChoice",
        promptKey: config.primaryPromptKey,
        hintKey: "feedback.hints.greetingChoice",
        reinforcementKey: "feedback.reinforcement.greetingChoice",
        choices: [config.target, ...config.distractors],
        correctChoiceId: config.target.id,
      },
      {
        id: `${lessonId}-order-1`,
        type: "tap_order",
        sequenceOrder: 3,
        difficulty: "easy",
        instructionKey: "instructions.tapOrder",
        promptKey: config.orderPromptKey,
        hintKey: "feedback.hints.orderGreeting",
        reinforcementKey: "feedback.reinforcement.orderGreeting",
        tokens: config.orderTokens,
        expectedOrder: config.orderTokens.map((token) => token.id),
      },
      {
        id: `${lessonId}-short-1`,
        type: "short_text",
        sequenceOrder: 4,
        difficulty: "easy",
        instructionKey: "instructions.shortText",
        promptKey: config.shortPromptKey,
        hintKey: "feedback.hints.shortGreeting",
        reinforcementKey: "feedback.reinforcement.shortGreeting",
        acceptedAnswers: config.shortAcceptedAnswers,
      },
      {
        id: `${lessonId}-mc-2`,
        type: "multiple_choice",
        sequenceOrder: 5,
        difficulty: "medium",
        instructionKey: "instructions.multipleChoice",
        promptKey: config.secondaryPromptKey,
        hintKey: "feedback.hints.routineChoice",
        reinforcementKey: "feedback.reinforcement.routineChoice",
        choices: [config.secondaryTarget, ...config.secondaryDistractors],
        correctChoiceId: config.secondaryTarget.id,
      },
      {
        id: `${lessonId}-listen-1`,
        type: "listen_select",
        sequenceOrder: 6,
        difficulty: "medium",
        instructionKey: "instructions.listenSelect",
        promptKey: config.listenPromptKey,
        hintKey: "feedback.hints.listenGreeting",
        reinforcementKey: "feedback.reinforcement.listenGreeting",
        audio: {
          assetId: `audio-${lessonId}-listen-1`,
          transcriptKey: config.transcriptKey,
          autoplay: true,
          replayEnabled: true,
          speedOptions: [1, 0.75],
        },
        choices: [config.listenTarget, ...config.listenDistractors],
        correctChoiceId: config.listenTarget.id,
      },
      {
        id: `${lessonId}-listen-type-1`,
        type: "listen_type",
        sequenceOrder: 7,
        difficulty: "medium",
        instructionKey: "instructions.listenType",
        promptKey: config.listenPromptKey,
        hintKey: "feedback.hints.listenType",
        reinforcementKey: "feedback.reinforcement.listenType",
        audio: {
          assetId: `audio-${lessonId}-listen-type-1`,
          transcriptKey: config.transcriptKey,
          autoplay: true,
          replayEnabled: true,
          speedOptions: [1, 0.75],
        },
        acceptedAnswers: config.shortAcceptedAnswers,
        minWords: 1,
      },
      {
        id: `${lessonId}-speak-1`,
        type: "speak_repeat",
        sequenceOrder: 8,
        difficulty: "medium",
        instructionKey: "instructions.speakRepeat",
        promptKey: config.speakPromptKey,
        hintKey: "feedback.hints.speakingGreeting",
        reinforcementKey: "feedback.reinforcement.speakingGreeting",
        referenceTextKey: config.referenceTextKey,
        referenceAudio: {
          assetId: `audio-${lessonId}-speak-1`,
          autoplay: false,
          replayEnabled: true,
          speedOptions: [1, 0.75],
        },
        attemptLimit: 3,
        hintPolicyKey: "speaking.greeting.basic",
      },
      {
        id: `${lessonId}-order-2`,
        type: "tap_order",
        sequenceOrder: 9,
        difficulty: "hard",
        instructionKey: "instructions.tapOrder",
        promptKey: config.supportPromptKey,
        hintKey: "feedback.hints.orderSupport",
        reinforcementKey: "feedback.reinforcement.orderSupport",
        tokens: config.supportTokens,
        expectedOrder: config.supportTokens.map((token) => token.id),
      },
      {
        id: `${lessonId}-guided-writing-1`,
        type: "guided_writing",
        sequenceOrder: 10,
        difficulty: "hard",
        instructionKey: "instructions.guidedWriting",
        promptKey: resolveLessonExtensionKey(lessonId, "writing", "scenario"),
        hintKey: "feedback.hints.guidedWriting",
        reinforcementKey: "feedback.reinforcement.guidedWriting",
        scenarioKey: resolveLessonExtensionKey(lessonId, "writing", "scenario"),
        modelAnswerKey: resolveLessonExtensionKey(lessonId, "writing", "modelAnswer"),
        rubric: buildRubric(["I"], ["I"]),
      },
      {
        id: `${lessonId}-conversation-1`,
        type: "conversation_reply",
        sequenceOrder: 11,
        difficulty: "hard",
        instructionKey: "instructions.conversationReply",
        promptKey: resolveLessonExtensionKey(lessonId, "conversation", "scenario"),
        hintKey: "feedback.hints.conversationReply",
        reinforcementKey: "feedback.reinforcement.conversationReply",
        scenarioKey: resolveLessonExtensionKey(lessonId, "conversation", "scenario"),
        speakerLineKey: resolveLessonExtensionKey(lessonId, "conversation", "speakerLine"),
        rubric: buildRubric(["I"], ["I"]),
      },
      {
        id: `${lessonId}-listen-2`,
        type: "listen_select",
        sequenceOrder: 12,
        difficulty: "hard",
        instructionKey: "instructions.listenSelect",
        promptKey: config.supportListenPromptKey,
        hintKey: "feedback.hints.listenSupport",
        reinforcementKey: "feedback.reinforcement.listenSupport",
        audio: {
          assetId: `audio-${lessonId}-listen-2`,
          transcriptKey: config.supportTranscriptKey,
          autoplay: true,
          replayEnabled: true,
          speedOptions: [1, 0.75],
        },
        choices: [config.supportListenTarget, ...config.supportListenDistractors],
        correctChoiceId: config.supportListenTarget.id,
      },
    ],
  });
};

type StarterScriptChoice = {
  id: string;
  labelKey: string;
  scriptText: DualScriptText;
};

type StarterScriptToken = {
  id: string;
  labelKey: string;
  scriptText: DualScriptText;
};

type MongolianStarterLessonConfig = {
  audioSlug: string;
  primaryPrompt: DualScriptText;
  target: StarterScriptChoice;
  distractors: StarterScriptChoice[];
  orderPrompt: DualScriptText;
  orderTokens: StarterScriptToken[];
  shortPrompt: DualScriptText;
  secondaryPrompt: DualScriptText;
  secondaryTarget: StarterScriptChoice;
  secondaryDistractors: StarterScriptChoice[];
  listenPrompt: DualScriptText;
  listenTarget: StarterScriptChoice;
  listenDistractors: StarterScriptChoice[];
  speakPrompt: DualScriptText;
  speakTarget: DualScriptText;
  supportPrompt: DualScriptText;
  supportTokens: StarterScriptToken[];
  supportListenPrompt: DualScriptText;
  supportListenTarget: StarterScriptChoice;
  supportListenDistractors: StarterScriptChoice[];
};

const scriptText = (
  cyrillic: string,
  romanized: string,
  meaningKey?: string
): DualScriptText => ({
  cyrillic,
  romanized,
  ...(meaningKey ? { meaningKey } : {}),
});

const scriptChoice = (
  id: string,
  labelKey: string,
  cyrillic: string,
  romanized: string
): StarterScriptChoice => ({
  id,
  labelKey,
  scriptText: scriptText(cyrillic, romanized),
});

const scriptToken = (
  id: string,
  labelKey: string,
  cyrillic: string,
  romanized: string
): StarterScriptToken => ({
  id,
  labelKey,
  scriptText: scriptText(cyrillic, romanized),
});

const MONGOLIAN_STARTER_LESSON_CONFIGS: Record<string, MongolianStarterLessonConfig> = {
  "lesson-mn-greetings-hello": {
    audioSlug: "mn-greetings-hello",
    primaryPrompt: scriptText("Сайн уу?", "Sain uu?", "mongolian.meanings.hello"),
    target: scriptChoice("choice-sain-uu", "choices.hello", "Сайн уу", "Sain uu"),
    distractors: [
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
    ],
    orderPrompt: scriptText("Сайн байна уу гэж дарааллаар нь сонго.", "Sain baina uu gej daraallaar ni songo."),
    orderTokens: [
      scriptToken("token-sain", "tokens.hello", "Сайн", "Sain"),
      scriptToken("token-baina", "tokens.how", "байна", "baina"),
      scriptToken("token-uu", "tokens.areYou", "уу", "uu"),
    ],
    shortPrompt: scriptText("Сайн уу гэж бич.", "Sain uu gej bich."),
    secondaryPrompt: scriptText("Өглөөний мэндийг сонго.", "Ugluunii mendiig songo."),
    secondaryTarget: scriptChoice("choice-ugluunii-mend", "choices.goodMorning", "Өглөөний мэнд", "Ugluunii mend"),
    secondaryDistractors: [
      scriptChoice("choice-saihan-amraarai", "choices.goodNight", "Сайхан амраарай", "Saihan amraarai"),
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
    ],
    listenPrompt: scriptText("Сонссон мэндчилгээгээ сонго.", "Sonsson mendchilgeegee songo."),
    listenTarget: scriptChoice("choice-sain-baina-uu", "choices.helloThere", "Сайн байна уу?", "Sain baina uu?"),
    listenDistractors: [
      scriptChoice("choice-daraa-uulzii", "choices.seeYou", "Дараа уулзъя", "Daraa uulzii"),
      scriptChoice("choice-bayarlalaa-listen", "choices.thankYou", "Баярлалаа", "Bayarlalaa"),
    ],
    speakPrompt: scriptText("Дагаж хэлээрэй.", "Dagaj heleerei."),
    speakTarget: scriptText("Сайн байна уу?", "Sain baina uu?"),
    supportPrompt: scriptText("Надад туслаач гэж дарааллаар нь сонго.", "Nadad tuslaach gej daraallaar ni songo."),
    supportTokens: [
      scriptToken("token-nadad", "tokens.can", "Надад", "Nadad"),
      scriptToken("token-tuslaach", "tokens.helpMe", "туслаач", "tuslaach"),
    ],
    supportListenPrompt: scriptText("Тусламж хүссэн өгүүлбэрийг сонго.", "Tuslamj hussen uguulberiig songo."),
    supportListenTarget: scriptChoice("choice-nadad-tuslaach", "choices.helpMePlease", "Надад туслаач", "Nadad tuslaach"),
    supportListenDistractors: [
      scriptChoice("choice-avtobus-haana", "choices.whereBus", "Автобус хаана вэ?", "Avtobus haana ve?"),
      scriptChoice("choice-oroin-mend", "choices.goodEvening", "Оройн мэнд", "Oroin mend"),
    ],
  },
  "lesson-mn-polite-basics": {
    audioSlug: "mn-polite-basics",
    primaryPrompt: scriptText("Баярлалаа гэдэг үгийг сонго.", "Bayarlalaa gedeg ugiig songo."),
    target: scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
    distractors: [
      scriptChoice("choice-sain-uu", "choices.hello", "Сайн уу", "Sain uu"),
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
    ],
    orderPrompt: scriptText("Маш их баярлалаа гэж дарааллаар нь сонго.", "Mash ih bayarlalaa gej daraallaar ni songo."),
    orderTokens: [
      scriptToken("token-mash", "tokens.can", "Маш", "Mash"),
      scriptToken("token-ih", "tokens.you", "их", "ih"),
      scriptToken("token-bayarlalaa", "choices.thanks", "баярлалаа", "bayarlalaa"),
    ],
    shortPrompt: scriptText("Баярлалаа гэж бич.", "Bayarlalaa gej bich."),
    secondaryPrompt: scriptText("Уучлаарай гэдэг үгийг сонго.", "Uuchlaarai gedeg ugiig songo."),
    secondaryTarget: scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
    secondaryDistractors: [
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
      scriptChoice("choice-ugluunii-mend", "choices.goodMorning", "Өглөөний мэнд", "Ugluunii mend"),
    ],
    listenPrompt: scriptText("Сонссон эелдэг үгээ сонго.", "Sonsson eyeldeg ugee songo."),
    listenTarget: scriptChoice("choice-mash-ih-bayarlalaa", "choices.thankYou", "Маш их баярлалаа", "Mash ih bayarlalaa"),
    listenDistractors: [
      scriptChoice("choice-saihan-amraarai", "choices.goodNight", "Сайхан амраарай", "Saihan amraarai"),
      scriptChoice("choice-daraa-uulzii", "choices.seeYou", "Дараа уулзъя", "Daraa uulzii"),
    ],
    speakPrompt: scriptText("Талархлаа дагаж хэлээрэй.", "Talarkhlaa dagaj heleerei."),
    speakTarget: scriptText("Баярлалаа", "Bayarlalaa"),
    supportPrompt: scriptText("Уучлаарай, туслаач гэж дарааллаар нь сонго.", "Uuchlaarai, tuslaach gej daraallaar ni songo."),
    supportTokens: [
      scriptToken("token-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
      scriptToken("token-tuslaach", "tokens.helpMe", "туслаач", "tuslaach"),
    ],
    supportListenPrompt: scriptText("Эелдэг тусламж хүссэн өгүүлбэрийг сонго.", "Eyeldeg tuslamj hussen uguulberiig songo."),
    supportListenTarget: scriptChoice("choice-uuchlaarai-tuslaach", "choices.helpMePlease", "Уучлаарай, туслаач", "Uuchlaarai, tuslaach"),
    supportListenDistractors: [
      scriptChoice("choice-sain-baina-uu", "choices.helloThere", "Сайн байна уу?", "Sain baina uu?"),
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
    ],
  },
  "lesson-mn-greetings-checkpoint": {
    audioSlug: "mn-greetings-checkpoint",
    primaryPrompt: scriptText("Танилцах мэндчилгээг сонго.", "Taniltsakh mendchilgeeg songo."),
    target: scriptChoice("choice-namaig", "choices.helloThere", "Намайг ... гэдэг", "Namaig ... gedeg"),
    distractors: [
      scriptChoice("choice-haana-ve", "choices.whereBus", "Хаана вэ?", "Haana ve?"),
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
    ],
    orderPrompt: scriptText("Намайг Болд гэдэг гэж дарааллаар нь сонго.", "Namaig Bold gedeg gej daraallaar ni songo."),
    orderTokens: [
      scriptToken("token-namaig", "tokens.you", "Намайг", "Namaig"),
      scriptToken("token-bold", "choices.hello", "Болд", "Bold"),
      scriptToken("token-gedeg", "tokens.areYou", "гэдэг", "gedeg"),
    ],
    shortPrompt: scriptText("Сайн байна уу гэж бич.", "Sain baina uu gej bich."),
    secondaryPrompt: scriptText("Баяртай гэдэг үгийг сонго.", "Bayartai gedeg ugiig songo."),
    secondaryTarget: scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
    secondaryDistractors: [
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
      scriptChoice("choice-oroin-mend", "choices.goodEvening", "Оройн мэнд", "Oroin mend"),
    ],
    listenPrompt: scriptText("Сонссон танилцах өгүүлбэрийг сонго.", "Sonsson taniltsakh uguulberiig songo."),
    listenTarget: scriptChoice("choice-namaig-saraa", "choices.helloThere", "Намайг Сараа гэдэг", "Namaig Saraa gedeg"),
    listenDistractors: [
      scriptChoice("choice-avtobus-haana", "choices.whereBus", "Автобус хаана вэ?", "Avtobus haana ve?"),
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
    ],
    speakPrompt: scriptText("Өөрийгөө танилцуулах хэллэгийг дагаж хэлээрэй.", "Uuriigu taniltsuulakh hellegiig dagaj heleerei."),
    speakTarget: scriptText("Намайг Сараа гэдэг", "Namaig Saraa gedeg"),
    supportPrompt: scriptText("Дараа уулзъя гэж дарааллаар нь сонго.", "Daraa uulzii gej daraallaar ni songo."),
    supportTokens: [
      scriptToken("token-daraa", "choices.seeYou", "Дараа", "Daraa"),
      scriptToken("token-uulzii", "choices.seeYou", "уулзъя", "uulzii"),
    ],
    supportListenPrompt: scriptText("Салах ёсны өгүүлбэрийг сонго.", "Salakh yosnii uguulberiig songo."),
    supportListenTarget: scriptChoice("choice-daraa-uulzii", "choices.seeYou", "Дараа уулзъя", "Daraa uulzii"),
    supportListenDistractors: [
      scriptChoice("choice-sain-uu", "choices.hello", "Сайн уу", "Sain uu"),
      scriptChoice("choice-mash-ih-bayarlalaa", "choices.thankYou", "Маш их баярлалаа", "Mash ih bayarlalaa"),
    ],
  },
  "lesson-mn-help-needs": {
    audioSlug: "mn-help-needs",
    primaryPrompt: scriptText("Тусламж хүсэх хэллэгийг сонго.", "Tuslamj husekh hellegiig songo."),
    target: scriptChoice("choice-nadad-tuslaach", "choices.helpMePlease", "Надад туслаач", "Nadad tuslaach"),
    distractors: [
      scriptChoice("choice-sain-uu", "choices.hello", "Сайн уу", "Sain uu"),
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
    ],
    orderPrompt: scriptText("Надад ус хэрэгтэй гэж дарааллаар нь сонго.", "Nadad us heregtei gej daraallaar ni songo."),
    orderTokens: [
      scriptToken("token-nadad", "tokens.can", "Надад", "Nadad"),
      scriptToken("token-us", "choices.thankYou", "ус", "us"),
      scriptToken("token-heregtei", "tokens.helpMe", "хэрэгтэй", "heregtei"),
    ],
    shortPrompt: scriptText("Надад туслаач гэж бич.", "Nadad tuslaach gej bich."),
    secondaryPrompt: scriptText("Надад ус хэрэгтэй гэдгийг сонго.", "Nadad us heregtei gedgiig songo."),
    secondaryTarget: scriptChoice("choice-nadad-us-heregtei", "choices.helpMePlease", "Надад ус хэрэгтэй", "Nadad us heregtei"),
    secondaryDistractors: [
      scriptChoice("choice-ugluunii-mend", "choices.goodMorning", "Өглөөний мэнд", "Ugluunii mend"),
      scriptChoice("choice-daraa-uulzii", "choices.seeYou", "Дараа уулзъя", "Daraa uulzii"),
    ],
    listenPrompt: scriptText("Хэрэгцээ хэлсэн өгүүлбэрийг сонго.", "Heregtsee helsen uguulberiig songo."),
    listenTarget: scriptChoice("choice-nadad-us-heregtei-listen", "choices.helpMePlease", "Надад ус хэрэгтэй", "Nadad us heregtei"),
    listenDistractors: [
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
      scriptChoice("choice-oroin-mend", "choices.goodEvening", "Оройн мэнд", "Oroin mend"),
    ],
    speakPrompt: scriptText("Тусламж хүсэх хэллэгийг дагаж хэлээрэй.", "Tuslamj husekh hellegiig dagaj heleerei."),
    speakTarget: scriptText("Надад туслаач", "Nadad tuslaach"),
    supportPrompt: scriptText("Надад эмч хэрэгтэй гэж дарааллаар нь сонго.", "Nadad emch heregtei gej daraallaar ni songo."),
    supportTokens: [
      scriptToken("token-nadad", "tokens.can", "Надад", "Nadad"),
      scriptToken("token-emch", "choices.sorry", "эмч", "emch"),
      scriptToken("token-heregtei", "tokens.helpMe", "хэрэгтэй", "heregtei"),
    ],
    supportListenPrompt: scriptText("Яаралтай хэрэгцээний өгүүлбэрийг сонго.", "Yaaraltai heregtseenii uguulberiig songo."),
    supportListenTarget: scriptChoice("choice-nadad-emch-heregtei", "choices.helpMePlease", "Надад эмч хэрэгтэй", "Nadad emch heregtei"),
    supportListenDistractors: [
      scriptChoice("choice-saihan-amraarai", "choices.goodNight", "Сайхан амраарай", "Saihan amraarai"),
      scriptChoice("choice-sain-baina-uu", "choices.helloThere", "Сайн байна уу?", "Sain baina uu?"),
    ],
  },
  "lesson-mn-travel-basics": {
    audioSlug: "mn-travel-basics",
    primaryPrompt: scriptText("Автобус хаана вэ гэдгийг сонго.", "Avtobus haana ve gedgiig songo."),
    target: scriptChoice("choice-avtobus-haana", "choices.whereBus", "Автобус хаана вэ?", "Avtobus haana ve?"),
    distractors: [
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
      scriptChoice("choice-nadad-tuslaach", "choices.helpMePlease", "Надад туслаач", "Nadad tuslaach"),
    ],
    orderPrompt: scriptText("Автобус хаана вэ гэж дарааллаар нь сонго.", "Avtobus haana ve gej daraallaar ni songo."),
    orderTokens: [
      scriptToken("token-avtobus", "choices.whereBus", "Автобус", "Avtobus"),
      scriptToken("token-haana", "choices.whereBus", "хаана", "haana"),
      scriptToken("token-ve", "tokens.areYou", "вэ", "ve"),
    ],
    shortPrompt: scriptText("Автобус хаана вэ гэж бич.", "Avtobus haana ve gej bich."),
    secondaryPrompt: scriptText("Энэ хэд вэ гэдгийг сонго.", "Ene hed ve gedgiig songo."),
    secondaryTarget: scriptChoice("choice-ene-hed-ve", "choices.whereBus", "Энэ хэд вэ?", "Ene hed ve?"),
    secondaryDistractors: [
      scriptChoice("choice-sain-uu", "choices.hello", "Сайн уу", "Sain uu"),
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
    ],
    listenPrompt: scriptText("Чиглэл асуусан өгүүлбэрийг сонго.", "Chiglel asuusan uguulberiig songo."),
    listenTarget: scriptChoice("choice-avtobus-haana-listen", "choices.whereBus", "Автобус хаана вэ?", "Avtobus haana ve?"),
    listenDistractors: [
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
      scriptChoice("choice-oroin-mend", "choices.goodEvening", "Оройн мэнд", "Oroin mend"),
    ],
    speakPrompt: scriptText("Чиглэл асуух хэллэгийг дагаж хэлээрэй.", "Chiglel asuukh hellegiig dagaj heleerei."),
    speakTarget: scriptText("Автобус хаана вэ?", "Avtobus haana ve?"),
    supportPrompt: scriptText("Буудал хаана вэ гэж дарааллаар нь сонго.", "Buudal haana ve gej daraallaar ni songo."),
    supportTokens: [
      scriptToken("token-buudal", "choices.whereBus", "Буудал", "Buudal"),
      scriptToken("token-haana", "choices.whereBus", "хаана", "haana"),
      scriptToken("token-ve", "tokens.areYou", "вэ", "ve"),
    ],
    supportListenPrompt: scriptText("Аяллын асуултыг сонго.", "Ayallyn asuultiig songo."),
    supportListenTarget: scriptChoice("choice-buudal-haana", "choices.whereBus", "Буудал хаана вэ?", "Buudal haana ve?"),
    supportListenDistractors: [
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
      scriptChoice("choice-saihan-amraarai", "choices.goodNight", "Сайхан амраарай", "Saihan amraarai"),
    ],
  },
  "lesson-mn-survival-checkpoint": {
    audioSlug: "mn-survival-checkpoint",
    primaryPrompt: scriptText("Өдрийн ярианд хэрэгтэй асуултыг сонго.", "Udriin yariand heregtei asuultiig songo."),
    target: scriptChoice("choice-ene-hed-ve", "choices.whereBus", "Энэ хэд вэ?", "Ene hed ve?"),
    distractors: [
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
      scriptChoice("choice-sain-uu", "choices.hello", "Сайн уу", "Sain uu"),
    ],
    orderPrompt: scriptText("Надад туслаач гэж дарааллаар нь сонго.", "Nadad tuslaach gej daraallaar ni songo."),
    orderTokens: [
      scriptToken("token-nadad", "tokens.can", "Надад", "Nadad"),
      scriptToken("token-tuslaach", "tokens.helpMe", "туслаач", "tuslaach"),
    ],
    shortPrompt: scriptText("Баярлалаа гэж бич.", "Bayarlalaa gej bich."),
    secondaryPrompt: scriptText("Автобус хаана вэ гэдгийг сонго.", "Avtobus haana ve gedgiig songo."),
    secondaryTarget: scriptChoice("choice-avtobus-haana", "choices.whereBus", "Автобус хаана вэ?", "Avtobus haana ve?"),
    secondaryDistractors: [
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
      scriptChoice("choice-ugluunii-mend", "choices.goodMorning", "Өглөөний мэнд", "Ugluunii mend"),
    ],
    listenPrompt: scriptText("Амьдралд хэрэгтэй өгүүлбэрийг сонго.", "Amdrald heregtei uguulberiig songo."),
    listenTarget: scriptChoice("choice-nadad-tuslaach", "choices.helpMePlease", "Надад туслаач", "Nadad tuslaach"),
    listenDistractors: [
      scriptChoice("choice-daraa-uulzii", "choices.seeYou", "Дараа уулзъя", "Daraa uulzii"),
      scriptChoice("choice-saihan-amraarai", "choices.goodNight", "Сайхан амраарай", "Saihan amraarai"),
    ],
    speakPrompt: scriptText("Амьд үлдэх хэллэгийг дагаж хэлээрэй.", "Amid uldekh hellegiig dagaj heleerei."),
    speakTarget: scriptText("Надад туслаач", "Nadad tuslaach"),
    supportPrompt: scriptText("Энэ хэд вэ гэж дарааллаар нь сонго.", "Ene hed ve gej daraallaar ni songo."),
    supportTokens: [
      scriptToken("token-ene", "choices.whereBus", "Энэ", "Ene"),
      scriptToken("token-hed", "choices.whereBus", "хэд", "hed"),
      scriptToken("token-ve", "tokens.areYou", "вэ", "ve"),
    ],
    supportListenPrompt: scriptText("Төгсгөлийн шалгалтын өгүүлбэрийг сонго.", "Tugsguliin shalgaltyn uguulberiig songo."),
    supportListenTarget: scriptChoice("choice-ene-hed-ve-listen", "choices.whereBus", "Энэ хэд вэ?", "Ene hed ve?"),
    supportListenDistractors: [
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
      scriptChoice("choice-oroin-mend", "choices.goodEvening", "Оройн мэнд", "Oroin mend"),
    ],
  },
  "lesson-mn-food-market": {
    audioSlug: "mn-food-market",
    primaryPrompt: scriptText("Цай авъя гэдгийг сонго.", "Tsai avya gedgiig songo."),
    target: scriptChoice("choice-tsai-avya", "choices.helpMePlease", "Цай авъя", "Tsai avya"),
    distractors: [
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
      scriptChoice("choice-sain-uu", "choices.hello", "Сайн уу", "Sain uu"),
    ],
    orderPrompt: scriptText("Цай авъя гэж дарааллаар нь сонго.", "Tsai avya gej daraallaar ni songo."),
    orderTokens: [
      scriptToken("token-tsai", "choices.thankYou", "Цай", "Tsai"),
      scriptToken("token-avya", "tokens.helpMe", "авъя", "avya"),
    ],
    shortPrompt: scriptText("Цай авъя гэж бич.", "Tsai avya gej bich."),
    secondaryPrompt: scriptText("Энэ хэд вэ гэдгийг сонго.", "Ene hed ve gedgiig songo."),
    secondaryTarget: scriptChoice("choice-ene-hed-ve", "choices.whereBus", "Энэ хэд вэ?", "Ene hed ve?"),
    secondaryDistractors: [
      scriptChoice("choice-ugluunii-mend", "choices.goodMorning", "Өглөөний мэнд", "Ugluunii mend"),
      scriptChoice("choice-daraa-uulzii", "choices.seeYou", "Дараа уулзъя", "Daraa uulzii"),
    ],
    listenPrompt: scriptText("Захиалгын өгүүлбэрийг сонго.", "Zahialgyn uguulberiig songo."),
    listenTarget: scriptChoice("choice-tsai-avya-listen", "choices.helpMePlease", "Цай авъя", "Tsai avya"),
    listenDistractors: [
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
    ],
    speakPrompt: scriptText("Захиалгын хэллэгийг дагаж хэлээрэй.", "Zahialgyn hellegiig dagaj heleerei."),
    speakTarget: scriptText("Цай авъя", "Tsai avya"),
    supportPrompt: scriptText("Талх авъя гэж дарааллаар нь сонго.", "Talkh avya gej daraallaar ni songo."),
    supportTokens: [
      scriptToken("token-talh", "choices.thanks", "Талх", "Talkh"),
      scriptToken("token-avya", "tokens.helpMe", "авъя", "avya"),
    ],
    supportListenPrompt: scriptText("Зах дээр хэрэгтэй асуултыг сонго.", "Zah deer heregtei asuultiig songo."),
    supportListenTarget: scriptChoice("choice-ene-hed-ve-listen", "choices.whereBus", "Энэ хэд вэ?", "Ene hed ve?"),
    supportListenDistractors: [
      scriptChoice("choice-sain-baina-uu", "choices.helloThere", "Сайн байна уу?", "Sain baina uu?"),
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
    ],
  },
  "lesson-mn-numbers-time": {
    audioSlug: "mn-numbers-time",
    primaryPrompt: scriptText("Гурав гэсэн тоог сонго.", "Gurav gesen toog songo."),
    target: scriptChoice("choice-gurav", "choices.thankYou", "Гурав", "Gurav"),
    distractors: [
      scriptChoice("choice-tsai", "choices.helpMePlease", "Цай", "Tsai"),
      scriptChoice("choice-naiz", "choices.helloThere", "Найз", "Naiz"),
    ],
    orderPrompt: scriptText("Цаг хэд болж байна гэж дарааллаар нь сонго.", "Tsag hed bolj baina gej daraallaar ni songo."),
    orderTokens: [
      scriptToken("token-tsag", "choices.whereBus", "Цаг", "Tsag"),
      scriptToken("token-hed", "choices.whereBus", "хэд", "hed"),
      scriptToken("token-bolj", "tokens.you", "болж", "bolj"),
      scriptToken("token-baina", "tokens.areYou", "байна", "baina"),
    ],
    shortPrompt: scriptText("Долоо гэж бич.", "Doloo gej bich."),
    secondaryPrompt: scriptText("Долоон цагт гэдгийг сонго.", "Doloon tsagt gedgiig songo."),
    secondaryTarget: scriptChoice("choice-doloon-tsagt", "choices.whereBus", "Долоон цагт", "Doloon tsagt"),
    secondaryDistractors: [
      scriptChoice("choice-nadad-tuslaach", "choices.helpMePlease", "Надад туслаач", "Nadad tuslaach"),
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
    ],
    listenPrompt: scriptText("Цаг асуусан өгүүлбэрийг сонго.", "Tsag asuusan uguulberiig songo."),
    listenTarget: scriptChoice("choice-tsag-hed-ve", "choices.whereBus", "Цаг хэд болж байна?", "Tsag hed bolj baina?"),
    listenDistractors: [
      scriptChoice("choice-avtobus-haana", "choices.whereBus", "Автобус хаана вэ?", "Avtobus haana ve?"),
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
    ],
    speakPrompt: scriptText("Цагийн хэллэгийг дагаж хэлээрэй.", "Tsagiin hellegiig dagaj heleerei."),
    speakTarget: scriptText("Долоон цагт", "Doloon tsagt"),
    supportPrompt: scriptText("Надад хоёр тасалбар байна гэж дарааллаар нь сонго.", "Nadad hoyor tasalbar baina gej daraallaar ni songo."),
    supportTokens: [
      scriptToken("token-nadad", "tokens.can", "Надад", "Nadad"),
      scriptToken("token-hoyor", "choices.thankYou", "хоёр", "hoyor"),
      scriptToken("token-tasalbar", "choices.whereBus", "тасалбар", "tasalbar"),
      scriptToken("token-baina", "tokens.areYou", "байна", "baina"),
    ],
    supportListenPrompt: scriptText("Тасалбарын өгүүлбэрийг сонго.", "Tasalbaryn uguulberiig songo."),
    supportListenTarget: scriptChoice("choice-hoyor-tasalbar", "choices.whereBus", "Надад хоёр тасалбар байна", "Nadad hoyor tasalbar baina"),
    supportListenDistractors: [
      scriptChoice("choice-sain-uu", "choices.hello", "Сайн уу", "Sain uu"),
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
    ],
  },
  "lesson-mn-food-time-checkpoint": {
    audioSlug: "mn-food-time-checkpoint",
    primaryPrompt: scriptText("Захиалгын хэллэгийг сонго.", "Zahialgyn hellegiig songo."),
    target: scriptChoice("choice-tsai-avya", "choices.helpMePlease", "Цай авъя", "Tsai avya"),
    distractors: [
      scriptChoice("choice-saihan-amraarai", "choices.goodNight", "Сайхан амраарай", "Saihan amraarai"),
      scriptChoice("choice-haanaas-ve", "choices.whereBus", "Хаанаас вэ?", "Haanaas ve?"),
    ],
    orderPrompt: scriptText("Энэ хэд вэ гэж дарааллаар нь сонго.", "Ene hed ve gej daraallaar ni songo."),
    orderTokens: [
      scriptToken("token-ene", "choices.whereBus", "Энэ", "Ene"),
      scriptToken("token-hed", "choices.whereBus", "хэд", "hed"),
      scriptToken("token-ve", "tokens.areYou", "вэ", "ve"),
    ],
    shortPrompt: scriptText("Энэ хэд вэ гэж бич.", "Ene hed ve gej bich."),
    secondaryPrompt: scriptText("Цаг асуух хэллэгийг сонго.", "Tsag asuukh hellegiig songo."),
    secondaryTarget: scriptChoice("choice-tsag-hed-ve", "choices.whereBus", "Цаг хэд болж байна?", "Tsag hed bolj baina?"),
    secondaryDistractors: [
      scriptChoice("choice-sain-uu", "choices.hello", "Сайн уу", "Sain uu"),
      scriptChoice("choice-nadad-tuslaach", "choices.helpMePlease", "Надад туслаач", "Nadad tuslaach"),
    ],
    listenPrompt: scriptText("Цагийн хэллэгийг сонго.", "Tsagiin hellegiig songo."),
    listenTarget: scriptChoice("choice-doloon-tsagt", "choices.whereBus", "Долоон цагт", "Doloon tsagt"),
    listenDistractors: [
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
      scriptChoice("choice-taniltsayaa", "choices.helloThere", "Танилцъя", "Taniltsaya"),
    ],
    speakPrompt: scriptText("Үнэ асуух асуултыг дагаж хэлээрэй.", "Une asuukh asuultiig dagaj heleerei."),
    speakTarget: scriptText("Энэ хэд вэ?", "Ene hed ve?"),
    supportPrompt: scriptText("Долоон цагт гэж дарааллаар нь сонго.", "Doloon tsagt gej daraallaar ni songo."),
    supportTokens: [
      scriptToken("token-doloon", "choices.whereBus", "Долоон", "Doloon"),
      scriptToken("token-tsagt", "choices.whereBus", "цагт", "tsagt"),
    ],
    supportListenPrompt: scriptText("Давтлагын өгүүлбэрийг сонго.", "Davtlagyn uguulberiig songo."),
    supportListenTarget: scriptChoice("choice-tsai-avya-listen", "choices.helpMePlease", "Цай авъя", "Tsai avya"),
    supportListenDistractors: [
      scriptChoice("choice-nadad-tuslaach", "choices.helpMePlease", "Надад туслаач", "Nadad tuslaach"),
      scriptChoice("choice-ugluunii-mend", "choices.goodMorning", "Өглөөний мэнд", "Ugluunii mend"),
    ],
  },
  "lesson-mn-family-people": {
    audioSlug: "mn-family-people",
    primaryPrompt: scriptText("Гэр бүлийн хэллэгийг сонго.", "Ger buliin hellegiig songo."),
    target: scriptChoice("choice-mini-ger-bul", "choices.helloThere", "Миний гэр бүл", "Minii ger bul"),
    distractors: [
      scriptChoice("choice-tsai", "choices.thankYou", "Цай", "Tsai"),
      scriptChoice("choice-buudal", "choices.whereBus", "Буудал", "Buudal"),
    ],
    orderPrompt: scriptText("Тэр миний ээж гэж дарааллаар нь сонго.", "Ter minii eej gej daraallaar ni songo."),
    orderTokens: [
      scriptToken("token-ter", "tokens.you", "Тэр", "Ter"),
      scriptToken("token-minii", "tokens.can", "миний", "minii"),
      scriptToken("token-eej", "choices.helloThere", "ээж", "eej"),
    ],
    shortPrompt: scriptText("Найз гэж бич.", "Naiz gej bich."),
    secondaryPrompt: scriptText("Миний найз гэдгийг сонго.", "Minii naiz gedgiig songo."),
    secondaryTarget: scriptChoice("choice-minii-naiz", "choices.helloThere", "Миний найз", "Minii naiz"),
    secondaryDistractors: [
      scriptChoice("choice-avtobus-haana", "choices.whereBus", "Автобус хаана вэ?", "Avtobus haana ve?"),
      scriptChoice("choice-saihan-amraarai", "choices.goodNight", "Сайхан амраарай", "Saihan amraarai"),
    ],
    listenPrompt: scriptText("Гэр бүлийн өгүүлбэрийг сонго.", "Ger buliin uguulberiig songo."),
    listenTarget: scriptChoice("choice-mini-ger-bul-listen", "choices.helloThere", "Миний гэр бүл", "Minii ger bul"),
    listenDistractors: [
      scriptChoice("choice-nadad-us", "choices.helpMePlease", "Надад ус хэрэгтэй", "Nadad us heregtei"),
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
    ],
    speakPrompt: scriptText("Гэр бүлийн хэллэгийг дагаж хэлээрэй.", "Ger buliin hellegiig dagaj heleerei."),
    speakTarget: scriptText("Миний гэр бүл", "Minii ger bul"),
    supportPrompt: scriptText("Энэ миний найз гэж дарааллаар нь сонго.", "Ene minii naiz gej daraallaar ni songo."),
    supportTokens: [
      scriptToken("token-ene", "choices.whereBus", "Энэ", "Ene"),
      scriptToken("token-minii", "tokens.can", "миний", "minii"),
      scriptToken("token-naiz", "choices.helloThere", "найз", "naiz"),
    ],
    supportListenPrompt: scriptText("Найзын тухай өгүүлбэрийг сонго.", "Naizyn tuhai uguulberiig songo."),
    supportListenTarget: scriptChoice("choice-minii-naiz-listen", "choices.helloThere", "Миний найз", "Minii naiz"),
    supportListenDistractors: [
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
      scriptChoice("choice-tsag-hed-ve", "choices.whereBus", "Цаг хэд болж байна?", "Tsag hed bolj baina?"),
    ],
  },
  "lesson-mn-directions-places": {
    audioSlug: "mn-directions-places",
    primaryPrompt: scriptText("Зочид буудал асуух хэллэгийг сонго.", "Zochid buudal asuukh hellegiig songo."),
    target: scriptChoice("choice-zochid-buudal-haana", "choices.whereBus", "Зочид буудал хаана вэ?", "Zochid buudal haana ve?"),
    distractors: [
      scriptChoice("choice-mini-ger-bul", "choices.helloThere", "Миний гэр бүл", "Minii ger bul"),
      scriptChoice("choice-ugluunii-mend", "choices.goodMorning", "Өглөөний мэнд", "Ugluunii mend"),
    ],
    orderPrompt: scriptText("Зүүн тийш яв гэж дарааллаар нь сонго.", "Zuun tiish yav gej daraallaar ni songo."),
    orderTokens: [
      scriptToken("token-zuun", "choices.whereBus", "Зүүн", "Zuun"),
      scriptToken("token-tiish", "choices.whereBus", "тийш", "tiish"),
      scriptToken("token-yav", "tokens.helpMe", "яв", "yav"),
    ],
    shortPrompt: scriptText("Банкны хажууд гэж бич.", "Banknii hajuud gej bich."),
    secondaryPrompt: scriptText("Банкны хажууд гэдгийг сонго.", "Banknii hajuud gedgiig songo."),
    secondaryTarget: scriptChoice("choice-banknii-hajuud", "choices.whereBus", "Банкны хажууд", "Banknii hajuud"),
    secondaryDistractors: [
      scriptChoice("choice-tsai-avya", "choices.helpMePlease", "Цай авъя", "Tsai avya"),
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
    ],
    listenPrompt: scriptText("Газар асуусан асуултыг сонго.", "Gazar asuusan asuultiig songo."),
    listenTarget: scriptChoice("choice-zochid-buudal-haana-listen", "choices.whereBus", "Зочид буудал хаана вэ?", "Zochid buudal haana ve?"),
    listenDistractors: [
      scriptChoice("choice-minii-naiz", "choices.helloThere", "Миний найз", "Minii naiz"),
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
    ],
    speakPrompt: scriptText("Газар асуух асуултыг дагаж хэлээрэй.", "Gazar asuukh asuultiig dagaj heleerei."),
    speakTarget: scriptText("Зочид буудал хаана вэ?", "Zochid buudal haana ve?"),
    supportPrompt: scriptText("Банкны хажууд гэж дарааллаар нь сонго.", "Banknii hajuud gej daraallaar ni songo."),
    supportTokens: [
      scriptToken("token-banknii", "choices.whereBus", "Банкны", "Banknii"),
      scriptToken("token-hajuud", "choices.whereBus", "хажууд", "hajuud"),
    ],
    supportListenPrompt: scriptText("Чиглэлийн хэллэгийг сонго.", "Chigleliin hellegiig songo."),
    supportListenTarget: scriptChoice("choice-zuun-tiish-yav", "choices.whereBus", "Зүүн тийш яв", "Zuun tiish yav"),
    supportListenDistractors: [
      scriptChoice("choice-hoyor-tasalbar", "choices.whereBus", "Надад хоёр тасалбар байна", "Nadad hoyor tasalbar baina"),
      scriptChoice("choice-taniltsaya", "choices.helloThere", "Танилцъя", "Taniltsaya"),
    ],
  },
  "lesson-mn-conversation-checkpoint": {
    audioSlug: "mn-conversation-checkpoint",
    primaryPrompt: scriptText("Аялалд хэрэгтэй асуултыг сонго.", "Ayald heregtei asuultiig songo."),
    target: scriptChoice("choice-zochid-buudal-haana", "choices.whereBus", "Зочид буудал хаана вэ?", "Zochid buudal haana ve?"),
    distractors: [
      scriptChoice("choice-saihan-amraarai", "choices.goodNight", "Сайхан амраарай", "Saihan amraarai"),
      scriptChoice("choice-tsai", "choices.thankYou", "Цай", "Tsai"),
    ],
    orderPrompt: scriptText("Надад ус хэрэгтэй гэж дарааллаар нь сонго.", "Nadad us heregtei gej daraallaar ni songo."),
    orderTokens: [
      scriptToken("token-nadad", "tokens.can", "Надад", "Nadad"),
      scriptToken("token-us", "choices.helpMePlease", "ус", "us"),
      scriptToken("token-heregtei", "tokens.helpMe", "хэрэгтэй", "heregtei"),
    ],
    shortPrompt: scriptText("Надад туслаач гэж бич.", "Nadad tuslaach gej bich."),
    secondaryPrompt: scriptText("Гэр бүлийн хэллэгийг сонго.", "Ger buliin hellegiig songo."),
    secondaryTarget: scriptChoice("choice-mini-ger-bul", "choices.helloThere", "Миний гэр бүл", "Minii ger bul"),
    secondaryDistractors: [
      scriptChoice("choice-haanaas-ve", "choices.whereBus", "Хаанаас вэ?", "Haanaas ve?"),
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
    ],
    listenPrompt: scriptText("Тусламжийн асуултыг сонго.", "Tuslamjiin asuultiig songo."),
    listenTarget: scriptChoice("choice-nadad-tuslaach", "choices.helpMePlease", "Надад туслаач", "Nadad tuslaach"),
    listenDistractors: [
      scriptChoice("choice-doloon-tsagt", "choices.whereBus", "Долоон цагт", "Doloon tsagt"),
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
    ],
    speakPrompt: scriptText("Төгсгөлийн аяллын асуултыг дагаж хэлээрэй.", "Tugsguliin ayallyn asuultiig dagaj heleerei."),
    speakTarget: scriptText("Зочид буудал хаана вэ?", "Zochid buudal haana ve?"),
    supportPrompt: scriptText("Удаан хэлнэ үү гэж дарааллаар нь сонго.", "Udaan helne uu gej daraallaar ni songo."),
    supportTokens: [
      scriptToken("token-udaan", "tokens.can", "Удаан", "Udaan"),
      scriptToken("token-helne", "tokens.helpMe", "хэлнэ", "helne"),
      scriptToken("token-uu", "tokens.areYou", "үү", "uu"),
    ],
    supportListenPrompt: scriptText("Удаан ярих хүсэлтийг сонго.", "Udaan yarih huseltiig songo."),
    supportListenTarget: scriptChoice("choice-udaan-helne-uu", "choices.helpMePlease", "Удаан хэлнэ үү", "Udaan helne uu"),
    supportListenDistractors: [
      scriptChoice("choice-tsai-avya", "choices.helpMePlease", "Цай авъя", "Tsai avya"),
      scriptChoice("choice-minii-naiz", "choices.helloThere", "Миний найз", "Minii naiz"),
    ],
  },
};

const buildMongolianExpansionConfig = ({
  audioSlug,
  primary,
  target,
  distractors,
  order,
  short,
  secondary,
  secondaryTarget,
  secondaryDistractors,
  listen,
  listenTarget,
  listenDistractors,
  speak,
  support,
  supportListen,
}: {
  audioSlug: string;
  primary: DualScriptText;
  target: StarterScriptChoice;
  distractors: StarterScriptChoice[];
  order: { prompt: DualScriptText; tokens: StarterScriptToken[] };
  short: DualScriptText;
  secondary: DualScriptText;
  secondaryTarget: StarterScriptChoice;
  secondaryDistractors: StarterScriptChoice[];
  listen: DualScriptText;
  listenTarget: StarterScriptChoice;
  listenDistractors: StarterScriptChoice[];
  speak: DualScriptText;
  support: { prompt: DualScriptText; tokens: StarterScriptToken[] };
  supportListen: DualScriptText;
}): MongolianStarterLessonConfig => ({
  audioSlug,
  primaryPrompt: primary,
  target,
  distractors,
  orderPrompt: order.prompt,
  orderTokens: order.tokens,
  shortPrompt: short,
  secondaryPrompt: secondary,
  secondaryTarget,
  secondaryDistractors,
  listenPrompt: listen,
  listenTarget,
  listenDistractors,
  speakPrompt: scriptText("Дагаж хэлээрэй.", "Dagaj heleerei."),
  speakTarget: speak,
  supportPrompt: support.prompt,
  supportTokens: support.tokens,
  supportListenPrompt: supportListen,
  supportListenTarget: listenTarget,
  supportListenDistractors: listenDistractors,
});

Object.assign(MONGOLIAN_STARTER_LESSON_CONFIGS, {
  "lesson-mn-sounds-vowels": buildMongolianExpansionConfig({
    audioSlug: "mn-sounds-vowels",
    primary: scriptText("Авиаг тань: А", "Aviag tani: A"),
    target: scriptChoice("choice-a", "choices.hello", "А", "A"),
    distractors: [
      scriptChoice("choice-u", "choices.thanks", "У", "U"),
      scriptChoice("choice-oe", "choices.goodbye", "Ө", "U"),
    ],
    order: {
      prompt: scriptText("Сайн гэдэг үгийг бүтээ.", "Sain gedeg ugiig butee."),
      tokens: [
        scriptToken("token-s", "choices.hello", "С", "S"),
        scriptToken("token-ai", "choices.hello", "ай", "ai"),
        scriptToken("token-n", "choices.hello", "н", "n"),
      ],
    },
    short: scriptText("А гэж бич.", "A gej bich."),
    secondary: scriptText("Ө авиаг сонго.", "U aviag songo."),
    secondaryTarget: scriptChoice("choice-oe-sound", "choices.thankYou", "Ө", "U"),
    secondaryDistractors: [
      scriptChoice("choice-a-sound", "choices.hello", "А", "A"),
      scriptChoice("choice-i-sound", "choices.sorry", "И", "I"),
    ],
    listen: scriptText("Сонссон авиаг сонго.", "Sonsson aviag songo."),
    listenTarget: scriptChoice("choice-sain", "choices.hello", "Сайн", "Sain"),
    listenDistractors: [
      scriptChoice("choice-tsai", "choices.thankYou", "Цай", "Tsai"),
      scriptChoice("choice-us", "choices.helpMePlease", "Ус", "Us"),
    ],
    speak: scriptText("Сайн", "Sain"),
    support: {
      prompt: scriptText("Ус гэдэг үгийг бүтээ.", "Us gedeg ugiig butee."),
      tokens: [
        scriptToken("token-u", "choices.helpMePlease", "У", "U"),
        scriptToken("token-s2", "choices.helpMePlease", "с", "s"),
      ],
    },
    supportListen: scriptText("Богино үгийг сонго.", "Bogino ugiig songo."),
  }),
  "lesson-mn-introduce-name": buildMongolianExpansionConfig({
    audioSlug: "mn-introduce-name",
    primary: scriptText("Намайг ... гэдэг хэллэгийг сонго.", "Namaig ... gedeg hellegiig songo."),
    target: scriptChoice("choice-namaig-bold", "choices.helloThere", "Намайг Болд гэдэг", "Namaig Bold gedeg"),
    distractors: [
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
      scriptChoice("choice-haana-ve", "choices.whereBus", "Хаана вэ?", "Haana ve?"),
    ],
    order: {
      prompt: scriptText("Намайг Сараа гэдэг гэж бүтээ.", "Namaig Saraa gedeg gej butee."),
      tokens: [
        scriptToken("token-namaig", "choices.helloThere", "Намайг", "Namaig"),
        scriptToken("token-saraa", "choices.helloThere", "Сараа", "Saraa"),
        scriptToken("token-gedeg", "choices.helloThere", "гэдэг", "gedeg"),
      ],
    },
    short: scriptText("Намайг Болд гэдэг гэж бич.", "Namaig Bold gedeg gej bich."),
    secondary: scriptText("Танилцъя гэдгийг сонго.", "Taniltsaya gedgiig songo."),
    secondaryTarget: scriptChoice("choice-taniltsaya", "choices.helloThere", "Танилцъя", "Taniltsaya"),
    secondaryDistractors: [
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
      scriptChoice("choice-tsai", "choices.thanks", "Цай", "Tsai"),
    ],
    listen: scriptText("Танилцуулгыг сонго.", "Taniltsuulgiig songo."),
    listenTarget: scriptChoice("choice-namaig-saraa", "choices.helloThere", "Намайг Сараа гэдэг", "Namaig Saraa gedeg"),
    listenDistractors: [
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
      scriptChoice("choice-avtobus", "choices.whereBus", "Автобус хаана вэ?", "Avtobus haana ve?"),
    ],
    speak: scriptText("Намайг Сараа гэдэг", "Namaig Saraa gedeg"),
    support: {
      prompt: scriptText("Танилцъя гэж бүтээ.", "Taniltsaya gej butee."),
      tokens: [
        scriptToken("token-tanil", "choices.helloThere", "Танил", "Tanil"),
        scriptToken("token-tsaya", "choices.helloThere", "цъя", "tsaya"),
      ],
    },
    supportListen: scriptText("Танилцах хэллэгийг сонго.", "Taniltsakh hellegiig songo."),
  }),
  "lesson-mn-intro-politeness-review": buildMongolianExpansionConfig({
    audioSlug: "mn-intro-politeness-review",
    primary: scriptText("Эелдэг танилцуулгыг сонго.", "Eyeldeg taniltsuulgiig songo."),
    target: scriptChoice("choice-sain-namaig", "choices.helloThere", "Сайн уу, намайг Болд гэдэг", "Sain uu, namaig Bold gedeg"),
    distractors: [
      scriptChoice("choice-tsag", "choices.whereBus", "Цаг хэд вэ?", "Tsag hed ve?"),
      scriptChoice("choice-us", "choices.helpMePlease", "Ус авъя", "Us avya"),
    ],
    order: {
      prompt: scriptText("Уучлаарай, намайг Сараа гэдэг гэж бүтээ.", "Uuchlaarai, namaig Saraa gedeg gej butee."),
      tokens: [
        scriptToken("token-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
        scriptToken("token-namaig", "choices.helloThere", "намайг", "namaig"),
        scriptToken("token-saraa", "choices.helloThere", "Сараа", "Saraa"),
        scriptToken("token-gedeg", "choices.helloThere", "гэдэг", "gedeg"),
      ],
    },
    short: scriptText("Баярлалаа гэж бич.", "Bayarlalaa gej bich."),
    secondary: scriptText("Салах ёсны хэллэгийг сонго.", "Salakh yosnii hellegiig songo."),
    secondaryTarget: scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
    secondaryDistractors: [
      scriptChoice("choice-sain", "choices.hello", "Сайн уу", "Sain uu"),
      scriptChoice("choice-ene-hed", "choices.whereBus", "Энэ хэд вэ?", "Ene hed ve?"),
    ],
    listen: scriptText("Давтлагын өгүүлбэрийг сонго.", "Davtlagyn uguulberiig songo."),
    listenTarget: scriptChoice("choice-bayarlalaa-listen", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
    listenDistractors: [
      scriptChoice("choice-haana", "choices.whereBus", "Хаана вэ?", "Haana ve?"),
      scriptChoice("choice-hool", "choices.helpMePlease", "Хоол авъя", "Hool avya"),
    ],
    speak: scriptText("Сайн уу, намайг Болд гэдэг", "Sain uu, namaig Bold gedeg"),
    support: {
      prompt: scriptText("Дараа уулзъя гэж бүтээ.", "Daraa uulzii gej butee."),
      tokens: [
        scriptToken("token-daraa", "choices.seeYou", "Дараа", "Daraa"),
        scriptToken("token-uulzii", "choices.seeYou", "уулзъя", "uulzii"),
      ],
    },
    supportListen: scriptText("Эелдэг давтлагын хэллэгийг сонго.", "Eyeldeg davtlagyn hellegiig songo."),
  }),
  "lesson-mn-language-ability": buildMongolianExpansionConfig({
    audioSlug: "mn-language-ability",
    primary: scriptText("Англиар ярьдаг уу гэдгийг сонго.", "Angliar yaridag uu gedgiig songo."),
    target: scriptChoice("choice-angliar-yaridag-uu", "choices.whereBus", "Англиар ярьдаг уу?", "Angliar yaridag uu?"),
    distractors: [
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
      scriptChoice("choice-tsai", "choices.helpMePlease", "Цай авъя", "Tsai avya"),
    ],
    order: {
      prompt: scriptText("Би бага мэднэ гэж бүтээ.", "Bi baga medne gej butee."),
      tokens: [
        scriptToken("token-bi", "tokens.you", "Би", "Bi"),
        scriptToken("token-baga", "tokens.can", "бага", "baga"),
        scriptToken("token-medne", "tokens.helpMe", "мэднэ", "medne"),
      ],
    },
    short: scriptText("Би бага мэднэ гэж бич.", "Bi baga medne gej bich."),
    secondary: scriptText("Монгол хэл гэдгийг сонго.", "Mongol hel gedgiig songo."),
    secondaryTarget: scriptChoice("choice-mongol-hel", "choices.helloThere", "Монгол хэл", "Mongol hel"),
    secondaryDistractors: [
      scriptChoice("choice-naiz", "choices.helloThere", "Найз", "Naiz"),
      scriptChoice("choice-bank", "choices.whereBus", "Банк", "Bank"),
    ],
    listen: scriptText("Хэлний чадварын асуултыг сонго.", "Helnii chadvaryn asuultiig songo."),
    listenTarget: scriptChoice("choice-angliar-listen", "choices.whereBus", "Англиар ярьдаг уу?", "Angliar yaridag uu?"),
    listenDistractors: [
      scriptChoice("choice-buudal", "choices.whereBus", "Буудал хаана вэ?", "Buudal haana ve?"),
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
    ],
    speak: scriptText("Би бага мэднэ", "Bi baga medne"),
    support: {
      prompt: scriptText("Та монголоор ярьдаг уу гэж бүтээ.", "Ta mongoloor yaridag uu gej butee."),
      tokens: [
        scriptToken("token-ta", "tokens.you", "Та", "Ta"),
        scriptToken("token-mongoloor", "choices.helloThere", "монголоор", "mongoloor"),
        scriptToken("token-yaridag", "tokens.helpMe", "ярьдаг", "yaridag"),
        scriptToken("token-uu", "tokens.areYou", "уу", "uu"),
      ],
    },
    supportListen: scriptText("Хэлний асуултыг сонго.", "Helnii asuultiig songo."),
  }),
  "lesson-mn-question-words": buildMongolianExpansionConfig({
    audioSlug: "mn-question-words",
    primary: scriptText("Хаана гэдэг асуултыг сонго.", "Haana gedeg asuultiig songo."),
    target: scriptChoice("choice-haana", "choices.whereBus", "Хаана?", "Haana?"),
    distractors: [
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
      scriptChoice("choice-naiz", "choices.helloThere", "Найз", "Naiz"),
    ],
    order: {
      prompt: scriptText("Хэзээ ирэх вэ гэж бүтээ.", "Hezee ireh ve gej butee."),
      tokens: [
        scriptToken("token-hezee", "choices.whereBus", "Хэзээ", "Hezee"),
        scriptToken("token-ireh", "tokens.helpMe", "ирэх", "ireh"),
        scriptToken("token-ve", "tokens.areYou", "вэ", "ve"),
      ],
    },
    short: scriptText("Хаана гэж бич.", "Haana gej bich."),
    secondary: scriptText("Яагаад гэдэг үгийг сонго.", "Yagaad gedeg ugiig songo."),
    secondaryTarget: scriptChoice("choice-yagaad", "choices.whereBus", "Яагаад?", "Yagaad?"),
    secondaryDistractors: [
      scriptChoice("choice-tsai", "choices.helpMePlease", "Цай", "Tsai"),
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
    ],
    listen: scriptText("Асуултын үгийг сонго.", "Asuultyn ugiig songo."),
    listenTarget: scriptChoice("choice-hezee", "choices.whereBus", "Хэзээ?", "Hezee?"),
    listenDistractors: [
      scriptChoice("choice-sain", "choices.hello", "Сайн уу", "Sain uu"),
      scriptChoice("choice-us", "choices.helpMePlease", "Ус", "Us"),
    ],
    speak: scriptText("Хаана?", "Haana?"),
    support: {
      prompt: scriptText("Энэ хаана вэ гэж бүтээ.", "Ene haana ve gej butee."),
      tokens: [
        scriptToken("token-ene", "choices.whereBus", "Энэ", "Ene"),
        scriptToken("token-haana", "choices.whereBus", "хаана", "haana"),
        scriptToken("token-ve", "tokens.areYou", "вэ", "ve"),
      ],
    },
    supportListen: scriptText("Богино асуултыг сонго.", "Bogino asuultiig songo."),
  }),
  "lesson-mn-question-checkpoint": buildMongolianExpansionConfig({
    audioSlug: "mn-question-checkpoint",
    primary: scriptText("Зөв асуултыг сонго.", "Zuv asuultiig songo."),
    target: scriptChoice("choice-haana-ve", "choices.whereBus", "Хаана вэ?", "Haana ve?"),
    distractors: [
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
      scriptChoice("choice-talh", "choices.thanks", "Талх", "Talkh"),
    ],
    order: {
      prompt: scriptText("Та англиар ярьдаг уу гэж бүтээ.", "Ta angliar yaridag uu gej butee."),
      tokens: [
        scriptToken("token-ta", "tokens.you", "Та", "Ta"),
        scriptToken("token-angliar", "choices.helloThere", "англиар", "angliar"),
        scriptToken("token-yaridag", "tokens.helpMe", "ярьдаг", "yaridag"),
        scriptToken("token-uu", "tokens.areYou", "уу", "uu"),
      ],
    },
    short: scriptText("Хэзээ гэж бич.", "Hezee gej bich."),
    secondary: scriptText("Яагаад гэдгийг сонго.", "Yagaad gedgiig songo."),
    secondaryTarget: scriptChoice("choice-yagaad", "choices.whereBus", "Яагаад?", "Yagaad?"),
    secondaryDistractors: [
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
      scriptChoice("choice-naiz", "choices.helloThere", "Найз", "Naiz"),
    ],
    listen: scriptText("Давтлагын асуултыг сонго.", "Davtlagyn asuultiig songo."),
    listenTarget: scriptChoice("choice-hezee-ireh", "choices.whereBus", "Хэзээ ирэх вэ?", "Hezee ireh ve?"),
    listenDistractors: [
      scriptChoice("choice-tsai-avya", "choices.helpMePlease", "Цай авъя", "Tsai avya"),
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
    ],
    speak: scriptText("Та англиар ярьдаг уу?", "Ta angliar yaridag uu?"),
    support: {
      prompt: scriptText("Энэ хаана вэ гэж бүтээ.", "Ene haana ve gej butee."),
      tokens: [
        scriptToken("token-ene", "choices.whereBus", "Энэ", "Ene"),
        scriptToken("token-haana", "choices.whereBus", "хаана", "haana"),
        scriptToken("token-ve", "tokens.areYou", "вэ", "ve"),
      ],
    },
    supportListen: scriptText("Шалгах асуултыг сонго.", "Shalgakh asuultiig songo."),
  }),
  "lesson-mn-feelings-health": buildMongolianExpansionConfig({
    audioSlug: "mn-feelings-health",
    primary: scriptText("Би ядарч байна гэдгийг сонго.", "Bi yadarch baina gedgiig songo."),
    target: scriptChoice("choice-yadarch", "choices.helpMePlease", "Би ядарч байна", "Bi yadarch baina"),
    distractors: [
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
      scriptChoice("choice-haana", "choices.whereBus", "Хаана вэ?", "Haana ve?"),
    ],
    order: {
      prompt: scriptText("Би өвчтэй байна гэж бүтээ.", "Bi uvchtei baina gej butee."),
      tokens: [
        scriptToken("token-bi", "tokens.you", "Би", "Bi"),
        scriptToken("token-uvchtei", "choices.helpMePlease", "өвчтэй", "uvchtei"),
        scriptToken("token-baina", "tokens.areYou", "байна", "baina"),
      ],
    },
    short: scriptText("Би ядарч байна гэж бич.", "Bi yadarch baina gej bich."),
    secondary: scriptText("Халуун байна гэдгийг сонго.", "Haluun baina gedgiig songo."),
    secondaryTarget: scriptChoice("choice-haluun", "choices.helpMePlease", "Халуун байна", "Haluun baina"),
    secondaryDistractors: [
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
      scriptChoice("choice-tsai", "choices.thanks", "Цай", "Tsai"),
    ],
    listen: scriptText("Мэдрэмжийн өгүүлбэрийг сонго.", "Medremjiin uguulberiig songo."),
    listenTarget: scriptChoice("choice-uvchtei", "choices.helpMePlease", "Би өвчтэй байна", "Bi uvchtei baina"),
    listenDistractors: [
      scriptChoice("choice-sain", "choices.hello", "Сайн уу", "Sain uu"),
      scriptChoice("choice-bank", "choices.whereBus", "Банк", "Bank"),
    ],
    speak: scriptText("Би ядарч байна", "Bi yadarch baina"),
    support: {
      prompt: scriptText("Надад эмч хэрэгтэй гэж бүтээ.", "Nadad emch heregtei gej butee."),
      tokens: [
        scriptToken("token-nadad", "tokens.can", "Надад", "Nadad"),
        scriptToken("token-emch", "choices.helpMePlease", "эмч", "emch"),
        scriptToken("token-heregtei", "tokens.helpMe", "хэрэгтэй", "heregtei"),
      ],
    },
    supportListen: scriptText("Эрүүл мэндийн өгүүлбэрийг сонго.", "Eruul mendiin uguulberiig songo."),
  }),
  "lesson-mn-needs-help-review": buildMongolianExpansionConfig({
    audioSlug: "mn-needs-help-review",
    primary: scriptText("Тусламжийн хэллэгийг сонго.", "Tuslamjiin hellegiig songo."),
    target: scriptChoice("choice-nadad-emch", "choices.helpMePlease", "Надад эмч хэрэгтэй", "Nadad emch heregtei"),
    distractors: [
      scriptChoice("choice-naiz", "choices.helloThere", "Найз", "Naiz"),
      scriptChoice("choice-talh", "choices.thanks", "Талх", "Talkh"),
    ],
    order: {
      prompt: scriptText("Би өвчтэй байна гэж бүтээ.", "Bi uvchtei baina gej butee."),
      tokens: [
        scriptToken("token-bi", "tokens.you", "Би", "Bi"),
        scriptToken("token-uvchtei", "choices.helpMePlease", "өвчтэй", "uvchtei"),
        scriptToken("token-baina", "tokens.areYou", "байна", "baina"),
      ],
    },
    short: scriptText("Надад туслаач гэж бич.", "Nadad tuslaach gej bich."),
    secondary: scriptText("Ус хэрэгтэй гэдгийг сонго.", "Us heregtei gedgiig songo."),
    secondaryTarget: scriptChoice("choice-us-heregtei", "choices.helpMePlease", "Ус хэрэгтэй", "Us heregtei"),
    secondaryDistractors: [
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
      scriptChoice("choice-haana", "choices.whereBus", "Хаана?", "Haana?"),
    ],
    listen: scriptText("Хэрэгцээний өгүүлбэрийг сонго.", "Heregtseenii uguulberiig songo."),
    listenTarget: scriptChoice("choice-yadarch", "choices.helpMePlease", "Би ядарч байна", "Bi yadarch baina"),
    listenDistractors: [
      scriptChoice("choice-sain", "choices.hello", "Сайн уу", "Sain uu"),
      scriptChoice("choice-tsai", "choices.thanks", "Цай", "Tsai"),
    ],
    speak: scriptText("Надад эмч хэрэгтэй", "Nadad emch heregtei"),
    support: {
      prompt: scriptText("Надад ус хэрэгтэй гэж бүтээ.", "Nadad us heregtei gej butee."),
      tokens: [
        scriptToken("token-nadad", "tokens.can", "Надад", "Nadad"),
        scriptToken("token-us", "choices.helpMePlease", "ус", "us"),
        scriptToken("token-heregtei", "tokens.helpMe", "хэрэгтэй", "heregtei"),
      ],
    },
    supportListen: scriptText("Давтлагын хэрэгцээг сонго.", "Davtlagyn heregtseeg songo."),
  }),
  "lesson-mn-drinks-food": buildMongolianExpansionConfig({
    audioSlug: "mn-drinks-food",
    primary: scriptText("Ус авъя гэдгийг сонго.", "Us avya gedgiig songo."),
    target: scriptChoice("choice-us-avya", "choices.helpMePlease", "Ус авъя", "Us avya"),
    distractors: [
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
      scriptChoice("choice-naiz", "choices.helloThere", "Найз", "Naiz"),
    ],
    order: {
      prompt: scriptText("Хоол авъя гэж бүтээ.", "Hool avya gej butee."),
      tokens: [
        scriptToken("token-hool", "choices.helpMePlease", "Хоол", "Hool"),
        scriptToken("token-avya", "tokens.helpMe", "авъя", "avya"),
      ],
    },
    short: scriptText("Ус авъя гэж бич.", "Us avya gej bich."),
    secondary: scriptText("Кофе авъя гэдгийг сонго.", "Kofe avya gedgiig songo."),
    secondaryTarget: scriptChoice("choice-kofe-avya", "choices.helpMePlease", "Кофе авъя", "Kofe avya"),
    secondaryDistractors: [
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
      scriptChoice("choice-haana", "choices.whereBus", "Хаана?", "Haana?"),
    ],
    listen: scriptText("Ундааны хэллэгийг сонго.", "Undaanii hellegiig songo."),
    listenTarget: scriptChoice("choice-hool-avya", "choices.helpMePlease", "Хоол авъя", "Hool avya"),
    listenDistractors: [
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
      scriptChoice("choice-bank", "choices.whereBus", "Банк", "Bank"),
    ],
    speak: scriptText("Ус авъя", "Us avya"),
    support: {
      prompt: scriptText("Кофе авъя гэж бүтээ.", "Kofe avya gej butee."),
      tokens: [
        scriptToken("token-kofe", "choices.helpMePlease", "Кофе", "Kofe"),
        scriptToken("token-avya", "tokens.helpMe", "авъя", "avya"),
      ],
    },
    supportListen: scriptText("Хоолны хэллэгийг сонго.", "Hoolnii hellegiig songo."),
  }),
  "lesson-mn-food-market-checkpoint": buildMongolianExpansionConfig({
    audioSlug: "mn-food-market-checkpoint",
    primary: scriptText("Зах дээр хэрэгтэй хэллэгийг сонго.", "Zah deer heregtei hellegiig songo."),
    target: scriptChoice("choice-ene-hed", "choices.whereBus", "Энэ хэд вэ?", "Ene hed ve?"),
    distractors: [
      scriptChoice("choice-sain", "choices.hello", "Сайн уу", "Sain uu"),
      scriptChoice("choice-naiz", "choices.helloThere", "Найз", "Naiz"),
    ],
    order: {
      prompt: scriptText("Цай авъя гэж бүтээ.", "Tsai avya gej butee."),
      tokens: [
        scriptToken("token-tsai", "choices.helpMePlease", "Цай", "Tsai"),
        scriptToken("token-avya", "tokens.helpMe", "авъя", "avya"),
      ],
    },
    short: scriptText("Энэ хэд вэ гэж бич.", "Ene hed ve gej bich."),
    secondary: scriptText("Хоол авъя гэдгийг сонго.", "Hool avya gedgiig songo."),
    secondaryTarget: scriptChoice("choice-hool-avya", "choices.helpMePlease", "Хоол авъя", "Hool avya"),
    secondaryDistractors: [
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
      scriptChoice("choice-haana", "choices.whereBus", "Хаана?", "Haana?"),
    ],
    listen: scriptText("Захиалгыг сонго.", "Zahialgiig songo."),
    listenTarget: scriptChoice("choice-us-avya", "choices.helpMePlease", "Ус авъя", "Us avya"),
    listenDistractors: [
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
    ],
    speak: scriptText("Энэ хэд вэ?", "Ene hed ve?"),
    support: {
      prompt: scriptText("Талх авъя гэж бүтээ.", "Talkh avya gej butee."),
      tokens: [
        scriptToken("token-talh", "choices.helpMePlease", "Талх", "Talkh"),
        scriptToken("token-avya", "tokens.helpMe", "авъя", "avya"),
      ],
    },
    supportListen: scriptText("Захын давтлагыг сонго.", "Zahyn davtlagiig songo."),
  }),
  "lesson-mn-money-counting": buildMongolianExpansionConfig({
    audioSlug: "mn-money-counting",
    primary: scriptText("Таван мянга гэдгийг сонго.", "Tavan myanga gedgiig songo."),
    target: scriptChoice("choice-tavan-myanga", "choices.whereBus", "Таван мянга", "Tavan myanga"),
    distractors: [
      scriptChoice("choice-tsai", "choices.helpMePlease", "Цай", "Tsai"),
      scriptChoice("choice-sain", "choices.hello", "Сайн уу", "Sain uu"),
    ],
    order: {
      prompt: scriptText("Зуун төгрөг гэж бүтээ.", "Zuun tugrug gej butee."),
      tokens: [
        scriptToken("token-zuun", "choices.whereBus", "Зуун", "Zuun"),
        scriptToken("token-tugrug", "choices.whereBus", "төгрөг", "tugrug"),
      ],
    },
    short: scriptText("Таван мянга гэж бич.", "Tavan myanga gej bich."),
    secondary: scriptText("Хорин хоёр гэдгийг сонго.", "Horin hoyor gedgiig songo."),
    secondaryTarget: scriptChoice("choice-horin-hoyor", "choices.whereBus", "Хорин хоёр", "Horin hoyor"),
    secondaryDistractors: [
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
      scriptChoice("choice-us", "choices.helpMePlease", "Ус", "Us"),
    ],
    listen: scriptText("Мөнгөний тоог сонго.", "Mungunii toog songo."),
    listenTarget: scriptChoice("choice-zuun-tugrug", "choices.whereBus", "Зуун төгрөг", "Zuun tugrug"),
    listenDistractors: [
      scriptChoice("choice-naiz", "choices.helloThere", "Найз", "Naiz"),
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
    ],
    speak: scriptText("Таван мянга", "Tavan myanga"),
    support: {
      prompt: scriptText("Энэ таван мянга гэж бүтээ.", "Ene tavan myanga gej butee."),
      tokens: [
        scriptToken("token-ene", "choices.whereBus", "Энэ", "Ene"),
        scriptToken("token-tavan", "choices.whereBus", "таван", "tavan"),
        scriptToken("token-myanga", "choices.whereBus", "мянга", "myanga"),
      ],
    },
    supportListen: scriptText("Үнийн хэллэгийг сонго.", "Uniin hellegiig songo."),
  }),
  "lesson-mn-number-time-review": buildMongolianExpansionConfig({
    audioSlug: "mn-number-time-review",
    primary: scriptText("Цаг ба тооны хэллэгийг сонго.", "Tsag ba toony hellegiig songo."),
    target: scriptChoice("choice-doloon-tsagt", "choices.whereBus", "Долоон цагт", "Doloon tsagt"),
    distractors: [
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
      scriptChoice("choice-naiz", "choices.helloThere", "Найз", "Naiz"),
    ],
    order: {
      prompt: scriptText("Цаг хэд болж байна гэж бүтээ.", "Tsag hed bolj baina gej butee."),
      tokens: [
        scriptToken("token-tsag", "choices.whereBus", "Цаг", "Tsag"),
        scriptToken("token-hed", "choices.whereBus", "хэд", "hed"),
        scriptToken("token-bolj", "tokens.helpMe", "болж", "bolj"),
        scriptToken("token-baina", "tokens.areYou", "байна", "baina"),
      ],
    },
    short: scriptText("Долоон цагт гэж бич.", "Doloon tsagt gej bich."),
    secondary: scriptText("Таван мянга гэдгийг сонго.", "Tavan myanga gedgiig songo."),
    secondaryTarget: scriptChoice("choice-tavan-myanga", "choices.whereBus", "Таван мянга", "Tavan myanga"),
    secondaryDistractors: [
      scriptChoice("choice-sain", "choices.hello", "Сайн уу", "Sain uu"),
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
    ],
    listen: scriptText("Давтлагын тоог сонго.", "Davtlagyn toog songo."),
    listenTarget: scriptChoice("choice-horin-hoyor", "choices.whereBus", "Хорин хоёр", "Horin hoyor"),
    listenDistractors: [
      scriptChoice("choice-tsai", "choices.helpMePlease", "Цай", "Tsai"),
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
    ],
    speak: scriptText("Цаг хэд болж байна?", "Tsag hed bolj baina?"),
    support: {
      prompt: scriptText("Зуун төгрөг гэж бүтээ.", "Zuun tugrug gej butee."),
      tokens: [
        scriptToken("token-zuun", "choices.whereBus", "Зуун", "Zuun"),
        scriptToken("token-tugrug", "choices.whereBus", "төгрөг", "tugrug"),
      ],
    },
    supportListen: scriptText("Тооны давтлагыг сонго.", "Toony davtlagiig songo."),
  }),
  "lesson-mn-places-around-town": buildMongolianExpansionConfig({
    audioSlug: "mn-places-around-town",
    primary: scriptText("Дэлгүүр гэдгийг сонго.", "Delguur gedgiig songo."),
    target: scriptChoice("choice-delguur", "choices.whereBus", "Дэлгүүр", "Delguur"),
    distractors: [
      scriptChoice("choice-tsai", "choices.helpMePlease", "Цай", "Tsai"),
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
    ],
    order: {
      prompt: scriptText("Сургууль хаана вэ гэж бүтээ.", "Surguuli haana ve gej butee."),
      tokens: [
        scriptToken("token-surguuli", "choices.whereBus", "Сургууль", "Surguuli"),
        scriptToken("token-haana", "choices.whereBus", "хаана", "haana"),
        scriptToken("token-ve", "tokens.areYou", "вэ", "ve"),
      ],
    },
    short: scriptText("Дэлгүүр гэж бич.", "Delguur gej bich."),
    secondary: scriptText("Жорлон гэдгийг сонго.", "Jorlon gedgiig songo."),
    secondaryTarget: scriptChoice("choice-jorlon", "choices.whereBus", "Жорлон", "Jorlon"),
    secondaryDistractors: [
      scriptChoice("choice-sain", "choices.hello", "Сайн уу", "Sain uu"),
      scriptChoice("choice-naiz", "choices.helloThere", "Найз", "Naiz"),
    ],
    listen: scriptText("Хотын газрыг сонго.", "Hotyn gazriig songo."),
    listenTarget: scriptChoice("choice-surguuli", "choices.whereBus", "Сургууль", "Surguuli"),
    listenDistractors: [
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
      scriptChoice("choice-us", "choices.helpMePlease", "Ус", "Us"),
    ],
    speak: scriptText("Дэлгүүр хаана вэ?", "Delguur haana ve?"),
    support: {
      prompt: scriptText("Жорлон хаана вэ гэж бүтээ.", "Jorlon haana ve gej butee."),
      tokens: [
        scriptToken("token-jorlon", "choices.whereBus", "Жорлон", "Jorlon"),
        scriptToken("token-haana", "choices.whereBus", "хаана", "haana"),
        scriptToken("token-ve", "tokens.areYou", "вэ", "ve"),
      ],
    },
    supportListen: scriptText("Газрын асуултыг сонго.", "Gazryn asuultiig songo."),
  }),
  "lesson-mn-people-places-checkpoint": buildMongolianExpansionConfig({
    audioSlug: "mn-people-places-checkpoint",
    primary: scriptText("Хүмүүс ба газрын хэллэгийг сонго.", "Humuus ba gazryn hellegiig songo."),
    target: scriptChoice("choice-minii-naiz", "choices.helloThere", "Миний найз", "Minii naiz"),
    distractors: [
      scriptChoice("choice-tsag", "choices.whereBus", "Цаг хэд вэ?", "Tsag hed ve?"),
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
    ],
    order: {
      prompt: scriptText("Дэлгүүр хаана вэ гэж бүтээ.", "Delguur haana ve gej butee."),
      tokens: [
        scriptToken("token-delguur", "choices.whereBus", "Дэлгүүр", "Delguur"),
        scriptToken("token-haana", "choices.whereBus", "хаана", "haana"),
        scriptToken("token-ve", "tokens.areYou", "вэ", "ve"),
      ],
    },
    short: scriptText("Миний гэр бүл гэж бич.", "Minii ger bul gej bich."),
    secondary: scriptText("Жорлон хаана вэ гэдгийг сонго.", "Jorlon haana ve gedgiig songo."),
    secondaryTarget: scriptChoice("choice-jorlon-haana", "choices.whereBus", "Жорлон хаана вэ?", "Jorlon haana ve?"),
    secondaryDistractors: [
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
      scriptChoice("choice-tsai", "choices.helpMePlease", "Цай авъя", "Tsai avya"),
    ],
    listen: scriptText("Давтлагын газрыг сонго.", "Davtlagyn gazriig songo."),
    listenTarget: scriptChoice("choice-delguur", "choices.whereBus", "Дэлгүүр", "Delguur"),
    listenDistractors: [
      scriptChoice("choice-sain", "choices.hello", "Сайн уу", "Sain uu"),
      scriptChoice("choice-uuchlaarai", "choices.sorry", "Уучлаарай", "Uuchlaarai"),
    ],
    speak: scriptText("Дэлгүүр хаана вэ?", "Delguur haana ve?"),
    support: {
      prompt: scriptText("Энэ миний найз гэж бүтээ.", "Ene minii naiz gej butee."),
      tokens: [
        scriptToken("token-ene", "choices.whereBus", "Энэ", "Ene"),
        scriptToken("token-minii", "tokens.can", "миний", "minii"),
        scriptToken("token-naiz", "choices.helloThere", "найз", "naiz"),
      ],
    },
    supportListen: scriptText("Хүмүүс ба газрын давтлагыг сонго.", "Humuus ba gazryn davtlagiig songo."),
  }),
  "lesson-mn-short-dialogues": buildMongolianExpansionConfig({
    audioSlug: "mn-short-dialogues",
    primary: scriptText("Удаан хэлнэ үү гэдгийг сонго.", "Udaan helne uu gedgiig songo."),
    target: scriptChoice("choice-udaan-helne-uu", "choices.helpMePlease", "Удаан хэлнэ үү", "Udaan helne uu"),
    distractors: [
      scriptChoice("choice-bayartai", "choices.goodbye", "Баяртай", "Bayartai"),
      scriptChoice("choice-tsai", "choices.helpMePlease", "Цай авъя", "Tsai avya"),
    ],
    order: {
      prompt: scriptText("Дахин хэлнэ үү гэж бүтээ.", "Dahin helne uu gej butee."),
      tokens: [
        scriptToken("token-dahin", "tokens.can", "Дахин", "Dahin"),
        scriptToken("token-helne", "tokens.helpMe", "хэлнэ", "helne"),
        scriptToken("token-uu", "tokens.areYou", "үү", "uu"),
      ],
    },
    short: scriptText("Удаан хэлнэ үү гэж бич.", "Udaan helne uu gej bich."),
    secondary: scriptText("Ойлголоо гэдгийг сонго.", "Oilgoloo gedgiig songo."),
    secondaryTarget: scriptChoice("choice-oilgoloo", "choices.thanks", "Ойлголоо", "Oilgoloo"),
    secondaryDistractors: [
      scriptChoice("choice-haana", "choices.whereBus", "Хаана?", "Haana?"),
      scriptChoice("choice-naiz", "choices.helloThere", "Найз", "Naiz"),
    ],
    listen: scriptText("Ярианы хүсэлтийг сонго.", "Yarianii huseltiig songo."),
    listenTarget: scriptChoice("choice-dahin-helne-uu", "choices.helpMePlease", "Дахин хэлнэ үү", "Dahin helne uu"),
    listenDistractors: [
      scriptChoice("choice-bayarlalaa", "choices.thanks", "Баярлалаа", "Bayarlalaa"),
      scriptChoice("choice-sain", "choices.hello", "Сайн уу", "Sain uu"),
    ],
    speak: scriptText("Удаан хэлнэ үү", "Udaan helne uu"),
    support: {
      prompt: scriptText("Би ойлголоо гэж бүтээ.", "Bi oilgoloo gej butee."),
      tokens: [
        scriptToken("token-bi", "tokens.you", "Би", "Bi"),
        scriptToken("token-oilgoloo", "choices.thanks", "ойлголоо", "oilgoloo"),
      ],
    },
    supportListen: scriptText("Богино ярианы хэллэгийг сонго.", "Bogino yarianii hellegiig songo."),
  }),
});

export const ENGLISH_TO_MONGOLIAN_STARTER_LESSON_IDS = [
  "lesson-mn-sounds-vowels",
  "lesson-mn-greetings-hello",
  "lesson-mn-greetings-checkpoint",
  "lesson-mn-polite-basics",
  "lesson-mn-introduce-name",
  "lesson-mn-intro-politeness-review",
  "lesson-mn-language-ability",
  "lesson-mn-question-words",
  "lesson-mn-question-checkpoint",
  "lesson-mn-help-needs",
  "lesson-mn-feelings-health",
  "lesson-mn-needs-help-review",
  "lesson-mn-food-market",
  "lesson-mn-drinks-food",
  "lesson-mn-food-market-checkpoint",
  "lesson-mn-numbers-time",
  "lesson-mn-money-counting",
  "lesson-mn-number-time-review",
  "lesson-mn-family-people",
  "lesson-mn-places-around-town",
  "lesson-mn-people-places-checkpoint",
  "lesson-mn-directions-places",
  "lesson-mn-short-dialogues",
  "lesson-mn-conversation-checkpoint",
] as const;

export const isEnglishToMongolianStarterLessonId = (lessonId: string): boolean => {
  return lessonId in MONGOLIAN_STARTER_LESSON_CONFIGS;
};

export const buildMongolianScriptSeedLessonPayload = ({
  lessonId,
  titleKey,
  objectiveKey,
}: SeedLessonPayloadInput): LessonSessionPayload => {
  const config =
    MONGOLIAN_STARTER_LESSON_CONFIGS[lessonId] ??
    MONGOLIAN_STARTER_LESSON_CONFIGS["lesson-mn-greetings-hello"];

  return parseLessonSessionPayload({
    lessonId,
    titleKey,
    objectiveKey,
    exercises: [
      {
        id: `${lessonId}-mc-1`,
        type: "multiple_choice",
        sequenceOrder: 1,
        difficulty: "easy",
        instructionKey: "instructions.multipleChoice",
        promptKey: "prompts.greetingChoice",
        promptScriptText: config.primaryPrompt,
        hintKey: "feedback.hints.greetingChoice",
        reinforcementKey: "feedback.reinforcement.greetingChoice",
        choices: [config.target, ...config.distractors],
        correctChoiceId: config.target.id,
      },
      {
        id: `${lessonId}-order-1`,
        type: "tap_order",
        sequenceOrder: 2,
        difficulty: "easy",
        instructionKey: "instructions.tapOrder",
        promptKey: "prompts.orderGreeting",
        promptScriptText: config.orderPrompt,
        hintKey: "feedback.hints.orderGreeting",
        reinforcementKey: "feedback.reinforcement.orderGreeting",
        tokens: config.orderTokens,
        expectedOrder: config.orderTokens.map((token) => token.id),
      },
      {
        id: `${lessonId}-short-1`,
        type: "short_text",
        sequenceOrder: 3,
        difficulty: "easy",
        instructionKey: "instructions.shortText",
        promptKey: "prompts.shortGreeting",
        promptScriptText: config.shortPrompt,
        hintKey: "feedback.hints.shortGreeting",
        reinforcementKey: "feedback.reinforcement.shortGreeting",
        acceptedAnswers: [config.target.scriptText.cyrillic, config.target.scriptText.romanized],
        acceptedScriptAnswers: [config.target.scriptText],
      },
      {
        id: `${lessonId}-mc-2`,
        type: "multiple_choice",
        sequenceOrder: 4,
        difficulty: "medium",
        instructionKey: "instructions.multipleChoice",
        promptKey: "prompts.routineChoice",
        promptScriptText: config.secondaryPrompt,
        hintKey: "feedback.hints.routineChoice",
        reinforcementKey: "feedback.reinforcement.routineChoice",
        choices: [config.secondaryTarget, ...config.secondaryDistractors],
        correctChoiceId: config.secondaryTarget.id,
      },
      {
        id: `${lessonId}-listen-1`,
        type: "listen_select",
        sequenceOrder: 5,
        difficulty: "medium",
        instructionKey: "instructions.listenSelect",
        promptKey: "prompts.listenGreeting",
        promptScriptText: config.listenPrompt,
        hintKey: "feedback.hints.listenGreeting",
        reinforcementKey: "feedback.reinforcement.listenGreeting",
        audio: {
          assetId: `audio-${config.audioSlug}-listen-1`,
          transcriptKey: "transcript.greeting1",
          transcriptScriptText: config.listenTarget.scriptText,
          autoplay: true,
          replayEnabled: true,
          speedOptions: [1, 0.75],
        },
        choices: [config.listenTarget, ...config.listenDistractors],
        correctChoiceId: config.listenTarget.id,
      },
      {
        id: `${lessonId}-speak-1`,
        type: "speak_repeat",
        sequenceOrder: 6,
        difficulty: "medium",
        instructionKey: "instructions.speakRepeat",
        promptKey: "prompts.speakingGreeting",
        promptScriptText: config.speakPrompt,
        hintKey: "feedback.hints.speakingGreeting",
        reinforcementKey: "feedback.reinforcement.speakingGreeting",
        referenceTextKey: "reference.speakingGreeting",
        referenceScriptText: config.speakTarget,
        referenceAudio: {
          assetId: `audio-${config.audioSlug}-speak-1`,
          autoplay: false,
          replayEnabled: true,
          speedOptions: [1, 0.75],
        },
        attemptLimit: 3,
        hintPolicyKey: "speaking.greeting.basic",
      },
      {
        id: `${lessonId}-order-2`,
        type: "tap_order",
        sequenceOrder: 7,
        difficulty: "hard",
        instructionKey: "instructions.tapOrder",
        promptKey: "prompts.orderSupport",
        promptScriptText: config.supportPrompt,
        hintKey: "feedback.hints.orderSupport",
        reinforcementKey: "feedback.reinforcement.orderSupport",
        tokens: config.supportTokens,
        expectedOrder: config.supportTokens.map((token) => token.id),
      },
      {
        id: `${lessonId}-listen-2`,
        type: "listen_select",
        sequenceOrder: 8,
        difficulty: "hard",
        instructionKey: "instructions.listenSelect",
        promptKey: "prompts.listenSupport",
        promptScriptText: config.supportListenPrompt,
        hintKey: "feedback.hints.listenSupport",
        reinforcementKey: "feedback.reinforcement.listenSupport",
        audio: {
          assetId: `audio-${config.audioSlug}-listen-2`,
          transcriptKey: "transcript.support1",
          transcriptScriptText: config.supportListenTarget.scriptText,
          autoplay: true,
          replayEnabled: true,
          speedOptions: [1, 0.75],
        },
        choices: [config.supportListenTarget, ...config.supportListenDistractors],
        correctChoiceId: config.supportListenTarget.id,
      },
    ],
  });
};
