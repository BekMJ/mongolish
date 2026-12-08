import type {
  CurriculumCefrLevel,
  CurriculumLesson,
  CurriculumSectionId,
  CurriculumUnit,
} from "../types/curriculum";
import type { CoursePackSectionMetadata } from "./coursePackTypes";

export type ExpansionUnitBlueprint = {
  slug: string;
  sectionId: CurriculumSectionId;
  cefrLevel: CurriculumCefrLevel;
  titleEn: string;
  titleMn: string;
  goalEn: string;
  goalMn: string;
  grammarFocus: string;
  skillTags: string[];
  prioritizedIntents: CurriculumLesson["prioritizedIntents"];
};

type ExpansionLocaleResources = {
  curriculum: {
    englishExpansion: {
      units: Record<string, { title: string }>;
      lessons: Record<string, { title: string }>;
      objectives: Record<string, string>;
    };
  };
  lesson: {
    englishExpansion: {
      choices: Record<string, Record<string, string>>;
      prompts: Record<string, Record<string, string>>;
      reference: Record<string, Record<string, string>>;
      tokens: Record<string, Record<string, string>>;
      transcript: Record<string, Record<string, string>>;
      grammar: Record<string, Record<string, string>>;
      writing: Record<string, Record<string, string>>;
      conversation: Record<string, Record<string, string>>;
    };
  };
};

export type EnglishExpansionExerciseContent = {
  contentKey: string;
  prompts: {
    primary: string;
    order: string;
    short: string;
    secondary: string;
    listen: string;
    speak: string;
    supportOrder: string;
    supportListen: string;
  };
  choices: {
    target: string;
    distractorOne: string;
    distractorTwo: string;
    secondaryTarget: string;
    secondaryDistractorOne: string;
    secondaryDistractorTwo: string;
    listenTarget: string;
    listenDistractorOne: string;
    listenDistractorTwo: string;
    supportListenTarget: string;
    supportListenDistractorOne: string;
    supportListenDistractorTwo: string;
  };
  tokens: Record<string, string>;
  primaryTokenKeys: string[];
  supportTokenKeys: string[];
  transcript: {
    listenTarget: string;
    supportListenTarget: string;
  };
  reference: {
    speakTarget: string;
  };
  grammar: {
    rule: string;
    explanation: string;
    exampleOne: string;
    exampleTwo: string;
    commonMistake: string;
    checkPrompt: string;
    correct: string;
    distractorOne: string;
    distractorTwo: string;
  };
  writing: {
    scenario: string;
    modelAnswer: string;
  };
  conversation: {
    scenario: string;
    speakerLine: string;
  };
  acceptedAnswers: string[];
};

const SECTION_META: Record<
  CurriculumSectionId,
  {
    cefrLevel: CurriculumCefrLevel;
    communicationGoal: string;
    grammarFocus: string;
    estimatedMinutes: number;
  }
> = {
  a0_foundations: {
    cefrLevel: "A0",
    communicationGoal: "Build first English survival phrases.",
    grammarFocus: "Basic word order, be, have, simple present.",
    estimatedMinutes: 240,
  },
  a1_survival: {
    cefrLevel: "A1",
    communicationGoal: "Handle common daily situations with short English sentences.",
    grammarFocus: "Simple present, imperatives, there is/are, simple past and future.",
    estimatedMinutes: 480,
  },
  a2_independence: {
    cefrLevel: "A2",
    communicationGoal: "Manage everyday tasks, plans, problems, and short stories independently.",
    grammarFocus: "Past/future contrast, comparatives, modals, connected sentences.",
    estimatedMinutes: 600,
  },
  b1_functional: {
    cefrLevel: "B1",
    communicationGoal: "Explain opinions, reasons, stories, and practical work/school needs.",
    grammarFocus: "Conditionals, reported speech, paragraph structure, discourse markers.",
    estimatedMinutes: 720,
  },
  b2_practical_fluency: {
    cefrLevel: "B2",
    communicationGoal: "Discuss abstract, professional, and nuanced topics with confidence.",
    grammarFocus: "Complex clauses, nuance, idioms, presentations, extended writing.",
    estimatedMinutes: 600,
  },
};

const EXPANSION_UNITS: ExpansionUnitBlueprint[] = [
  {
    slug: "classroom-language",
    sectionId: "a1_survival",
    cefrLevel: "A1",
    titleEn: "Classroom English",
    titleMn: "Ангийн англи хэл",
    goalEn: "Ask teachers and classmates for help in simple English.",
    goalMn: "Багш, ангийнхнаасаа энгийн англиар тусламж асууна.",
    grammarFocus: "Can I, please, imperatives",
    skillTags: ["classroom", "requests"],
    prioritizedIntents: ["school_exams", "daily_conversation"],
  },
  {
    slug: "daily-schedule",
    sectionId: "a1_survival",
    cefrLevel: "A1",
    titleEn: "Daily schedule",
    titleMn: "Өдрийн хуваарь",
    goalEn: "Describe daily times, places, and routines.",
    goalMn: "Өдрийн цаг, газар, хэвшлээ тайлбарлана.",
    grammarFocus: "Simple present and time phrases",
    skillTags: ["routine", "time"],
    prioritizedIntents: ["daily_conversation", "school_exams"],
  },
  {
    slug: "shopping-basics",
    sectionId: "a1_survival",
    cefrLevel: "A1",
    titleEn: "Shopping basics",
    titleMn: "Дэлгүүрийн англи хэл",
    goalEn: "Ask for items, prices, sizes, and payment help.",
    goalMn: "Бараа, үнэ, хэмжээ, төлбөрийн тусламж асууна.",
    grammarFocus: "This/that, count nouns, how much",
    skillTags: ["shopping", "money"],
    prioritizedIntents: ["travel", "daily_conversation"],
  },
  {
    slug: "transport-town",
    sectionId: "a1_survival",
    cefrLevel: "A1",
    titleEn: "Transport in town",
    titleMn: "Хот дотор явах",
    goalEn: "Use buses, taxis, and simple town directions.",
    goalMn: "Автобус, такси, хотын энгийн чиглэл асууна.",
    grammarFocus: "Where is, go to, prepositions",
    skillTags: ["transport", "directions"],
    prioritizedIntents: ["travel", "work_tech"],
  },
  {
    slug: "weather-plans",
    sectionId: "a1_survival",
    cefrLevel: "A1",
    titleEn: "Weather and plans",
    titleMn: "Цаг агаар ба төлөвлөгөө",
    goalEn: "Talk about weather and simple plans.",
    goalMn: "Цаг агаар болон энгийн төлөвлөгөөг ярьна.",
    grammarFocus: "It is, going to",
    skillTags: ["weather", "plans"],
    prioritizedIntents: ["daily_conversation", "travel"],
  },
  {
    slug: "health-basics",
    sectionId: "a1_survival",
    cefrLevel: "A1",
    titleEn: "Health basics",
    titleMn: "Эрүүл мэндийн эхлэл",
    goalEn: "Explain basic symptoms and ask for help.",
    goalMn: "Энгийн зовиур хэлж тусламж хүснэ.",
    grammarFocus: "I have, my ... hurts",
    skillTags: ["health", "help"],
    prioritizedIntents: ["travel", "daily_conversation"],
  },
  {
    slug: "past-events",
    sectionId: "a1_survival",
    cefrLevel: "A1",
    titleEn: "Simple past events",
    titleMn: "Өнгөрсөн үйл явдал",
    goalEn: "Say what happened yesterday or last week.",
    goalMn: "Өчигдөр, өнгөрсөн долоо хоногт юу болсныг хэлнэ.",
    grammarFocus: "Simple past regular and common irregular verbs",
    skillTags: ["past", "stories"],
    prioritizedIntents: ["school_exams", "daily_conversation"],
  },
  {
    slug: "future-arrangements",
    sectionId: "a1_survival",
    cefrLevel: "A1",
    titleEn: "Future arrangements",
    titleMn: "Ирээдүйн тов",
    goalEn: "Make simple plans for later.",
    goalMn: "Дараа хийх энгийн төлөвлөгөө гаргана.",
    grammarFocus: "Will, going to, tomorrow",
    skillTags: ["future", "plans"],
    prioritizedIntents: ["daily_conversation", "work_tech"],
  },
  {
    slug: "work-basics",
    sectionId: "a2_independence",
    cefrLevel: "A2",
    titleEn: "Work basics",
    titleMn: "Ажлын англи хэл",
    goalEn: "Talk about jobs, tasks, and schedules.",
    goalMn: "Ажил, даалгавар, хуваарийн талаар ярьна.",
    grammarFocus: "Have to, need to, present simple",
    skillTags: ["work", "tasks"],
    prioritizedIntents: ["work_tech", "daily_conversation"],
  },
  {
    slug: "school-life",
    sectionId: "a2_independence",
    cefrLevel: "A2",
    titleEn: "School life",
    titleMn: "Сургуулийн амьдрал",
    goalEn: "Explain classes, homework, and study goals.",
    goalMn: "Хичээл, даалгавар, сурах зорилгоо тайлбарлана.",
    grammarFocus: "Must, should, because",
    skillTags: ["school", "study"],
    prioritizedIntents: ["school_exams", "daily_conversation"],
  },
  {
    slug: "appointments",
    sectionId: "a2_independence",
    cefrLevel: "A2",
    titleEn: "Appointments",
    titleMn: "Цаг товлох",
    goalEn: "Book, change, and confirm appointments.",
    goalMn: "Цаг захиалж, өөрчилж, баталгаажуулна.",
    grammarFocus: "Could, would like, time clauses",
    skillTags: ["appointments", "polite"],
    prioritizedIntents: ["work_tech", "travel"],
  },
  {
    slug: "phone-calls",
    sectionId: "a2_independence",
    cefrLevel: "A2",
    titleEn: "Phone calls",
    titleMn: "Утасны яриа",
    goalEn: "Start, manage, and end simple phone calls.",
    goalMn: "Энгийн утасны яриа эхлүүлж дуусгана.",
    grammarFocus: "Can/Could, clarifying phrases",
    skillTags: ["phone", "clarification"],
    prioritizedIntents: ["work_tech", "daily_conversation"],
  },
  {
    slug: "messages-email",
    sectionId: "a2_independence",
    cefrLevel: "A2",
    titleEn: "Messages and email",
    titleMn: "Мессеж ба имэйл",
    goalEn: "Write short practical messages and emails.",
    goalMn: "Богино хэрэгцээтэй мессеж, имэйл бичнэ.",
    grammarFocus: "Polite openings, requests, closings",
    skillTags: ["email", "writing"],
    prioritizedIntents: ["work_tech", "school_exams"],
  },
  {
    slug: "comparisons",
    sectionId: "a2_independence",
    cefrLevel: "A2",
    titleEn: "Comparisons",
    titleMn: "Харьцуулалт",
    goalEn: "Compare people, places, prices, and choices.",
    goalMn: "Хүн, газар, үнэ, сонголтыг харьцуулна.",
    grammarFocus: "Comparatives and superlatives",
    skillTags: ["comparison", "adjectives"],
    prioritizedIntents: ["school_exams", "daily_conversation"],
  },
  {
    slug: "preferences",
    sectionId: "a2_independence",
    cefrLevel: "A2",
    titleEn: "Preferences",
    titleMn: "Сонголт ба дуртай зүйл",
    goalEn: "Explain likes, dislikes, and choices.",
    goalMn: "Дуртай, дургүй зүйл болон сонголтоо тайлбарлана.",
    grammarFocus: "Like, prefer, would rather",
    skillTags: ["preferences", "opinions"],
    prioritizedIntents: ["daily_conversation", "entertainment"],
  },
  {
    slug: "solving-problems",
    sectionId: "a2_independence",
    cefrLevel: "A2",
    titleEn: "Solving problems",
    titleMn: "Асуудал шийдэх",
    goalEn: "Explain a problem and ask for a solution.",
    goalMn: "Асуудлаа тайлбарлаж шийдэл асууна.",
    grammarFocus: "There is a problem, need to, should",
    skillTags: ["problems", "solutions"],
    prioritizedIntents: ["travel", "work_tech"],
  },
  {
    slug: "short-stories",
    sectionId: "a2_independence",
    cefrLevel: "A2",
    titleEn: "Short stories",
    titleMn: "Богино түүх",
    goalEn: "Tell short stories in order.",
    goalMn: "Богино түүхийг дарааллаар ярьна.",
    grammarFocus: "Past sequence markers",
    skillTags: ["stories", "past"],
    prioritizedIntents: ["school_exams", "daily_conversation"],
  },
  {
    slug: "travel-problems",
    sectionId: "a2_independence",
    cefrLevel: "A2",
    titleEn: "Travel problems",
    titleMn: "Аяллын асуудал",
    goalEn: "Handle delays, lost items, and changes.",
    goalMn: "Саатал, гээсэн зүйл, өөрчлөлтийг зохицуулна.",
    grammarFocus: "Past problem + request",
    skillTags: ["travel", "problems"],
    prioritizedIntents: ["travel", "daily_conversation"],
  },
  {
    slug: "opinions-reasons",
    sectionId: "b1_functional",
    cefrLevel: "B1",
    titleEn: "Opinions and reasons",
    titleMn: "Санал бодол ба шалтгаан",
    goalEn: "Give opinions and support them with reasons.",
    goalMn: "Санал бодлоо шалтгаантай тайлбарлана.",
    grammarFocus: "I think, because, although",
    skillTags: ["opinions", "reasons"],
    prioritizedIntents: ["school_exams", "work_tech"],
  },
  {
    slug: "giving-advice",
    sectionId: "b1_functional",
    cefrLevel: "B1",
    titleEn: "Giving advice",
    titleMn: "Зөвлөгөө өгөх",
    goalEn: "Give practical advice and warnings.",
    goalMn: "Практик зөвлөгөө, анхааруулга өгнө.",
    grammarFocus: "Should, had better, if I were you",
    skillTags: ["advice", "modals"],
    prioritizedIntents: ["daily_conversation", "work_tech"],
  },
  {
    slug: "explaining-processes",
    sectionId: "b1_functional",
    cefrLevel: "B1",
    titleEn: "Explaining processes",
    titleMn: "Үйл явц тайлбарлах",
    goalEn: "Explain how something works step by step.",
    goalMn: "Юм хэрхэн ажилладгийг алхмаар тайлбарлана.",
    grammarFocus: "Sequencing and passive basics",
    skillTags: ["process", "sequence"],
    prioritizedIntents: ["work_tech", "school_exams"],
  },
  {
    slug: "job-interviews",
    sectionId: "b1_functional",
    cefrLevel: "B1",
    titleEn: "Job interviews",
    titleMn: "Ажлын ярилцлага",
    goalEn: "Answer common interview questions.",
    goalMn: "Ажлын ярилцлагын нийтлэг асуултад хариулна.",
    grammarFocus: "Experience, strengths, examples",
    skillTags: ["job", "interview"],
    prioritizedIntents: ["work_tech", "school_exams"],
  },
  {
    slug: "workplace-requests",
    sectionId: "b1_functional",
    cefrLevel: "B1",
    titleEn: "Workplace requests",
    titleMn: "Ажлын хүсэлт",
    goalEn: "Ask for deadlines, help, and clarification at work.",
    goalMn: "Ажил дээр хугацаа, тусламж, тодруулга асууна.",
    grammarFocus: "Polite indirect questions",
    skillTags: ["work", "requests"],
    prioritizedIntents: ["work_tech", "daily_conversation"],
  },
  {
    slug: "travel-complications",
    sectionId: "b1_functional",
    cefrLevel: "B1",
    titleEn: "Travel complications",
    titleMn: "Аяллын хүндрэл",
    goalEn: "Explain complex travel problems and options.",
    goalMn: "Аяллын төвөгтэй асуудал, сонголтыг тайлбарлана.",
    grammarFocus: "If clauses, alternatives",
    skillTags: ["travel", "conditionals"],
    prioritizedIntents: ["travel", "work_tech"],
  },
  {
    slug: "news-current-events",
    sectionId: "b1_functional",
    cefrLevel: "B1",
    titleEn: "News and current events",
    titleMn: "Мэдээ ба үйл явдал",
    goalEn: "Summarize simple news and react to it.",
    goalMn: "Энгийн мэдээг нэгтгэн дүгнэж хариу хэлнэ.",
    grammarFocus: "Reported facts and summary language",
    skillTags: ["news", "summary"],
    prioritizedIntents: ["school_exams", "entertainment"],
  },
  {
    slug: "culture-small-talk",
    sectionId: "b1_functional",
    cefrLevel: "B1",
    titleEn: "Culture and small talk",
    titleMn: "Соёл ба жижиг яриа",
    goalEn: "Keep social conversations moving naturally.",
    goalMn: "Нийгмийн яриаг байгалийн үргэлжлүүлнэ.",
    grammarFocus: "Follow-up questions and softeners",
    skillTags: ["culture", "conversation"],
    prioritizedIntents: ["daily_conversation", "travel"],
  },
  {
    slug: "longer-listening",
    sectionId: "b1_functional",
    cefrLevel: "B1",
    titleEn: "Longer listening",
    titleMn: "Урт сонсгол",
    goalEn: "Understand longer conversations and identify key points.",
    goalMn: "Урт яриаг ойлгож гол санааг ялгана.",
    grammarFocus: "Main idea and detail tracking",
    skillTags: ["listening", "details"],
    prioritizedIntents: ["school_exams", "work_tech"],
  },
  {
    slug: "paragraph-writing",
    sectionId: "b1_functional",
    cefrLevel: "B1",
    titleEn: "Paragraph writing",
    titleMn: "Догол мөр бичих",
    goalEn: "Write clear short paragraphs with support.",
    goalMn: "Дэмжих санаатай тодорхой богино догол мөр бичнэ.",
    grammarFocus: "Topic sentence and supporting details",
    skillTags: ["writing", "paragraphs"],
    prioritizedIntents: ["school_exams", "work_tech"],
  },
  {
    slug: "making-complaints",
    sectionId: "b1_functional",
    cefrLevel: "B1",
    titleEn: "Making complaints",
    titleMn: "Гомдол гаргах",
    goalEn: "Make polite complaints and request fixes.",
    goalMn: "Эелдэг гомдол гаргаж засвар хүснэ.",
    grammarFocus: "Polite complaint structures",
    skillTags: ["complaints", "polite"],
    prioritizedIntents: ["travel", "work_tech"],
  },
  {
    slug: "story-detail",
    sectionId: "b1_functional",
    cefrLevel: "B1",
    titleEn: "Detailed stories",
    titleMn: "Дэлгэрэнгүй түүх",
    goalEn: "Tell longer stories with background and results.",
    goalMn: "Урт түүхийг нөхцөл, үр дүнтэй ярьна.",
    grammarFocus: "Past continuous and connectors",
    skillTags: ["stories", "connectors"],
    prioritizedIntents: ["daily_conversation", "school_exams"],
  },
  {
    slug: "debate-basics",
    sectionId: "b2_practical_fluency",
    cefrLevel: "B2",
    titleEn: "Debate basics",
    titleMn: "Маргааны эхлэл",
    goalEn: "State, defend, and challenge opinions respectfully.",
    goalMn: "Санал бодлоо хамгаалж, эелдгээр эсэргүүцнэ.",
    grammarFocus: "Concession and contrast",
    skillTags: ["debate", "opinions"],
    prioritizedIntents: ["school_exams", "work_tech"],
  },
  {
    slug: "presentations",
    sectionId: "b2_practical_fluency",
    cefrLevel: "B2",
    titleEn: "Presentations",
    titleMn: "Илтгэл",
    goalEn: "Introduce, organize, and close a short presentation.",
    goalMn: "Богино илтгэл эхлүүлж, бүтэцлэж, дуусгана.",
    grammarFocus: "Signposting language",
    skillTags: ["presentation", "speaking"],
    prioritizedIntents: ["work_tech", "school_exams"],
  },
  {
    slug: "professional-email",
    sectionId: "b2_practical_fluency",
    cefrLevel: "B2",
    titleEn: "Professional email",
    titleMn: "Мэргэжлийн имэйл",
    goalEn: "Write clear professional emails with the right tone.",
    goalMn: "Зөв өнгө аястай мэргэжлийн имэйл бичнэ.",
    grammarFocus: "Formal tone and concise requests",
    skillTags: ["email", "professional"],
    prioritizedIntents: ["work_tech", "school_exams"],
  },
  {
    slug: "abstract-topics",
    sectionId: "b2_practical_fluency",
    cefrLevel: "B2",
    titleEn: "Abstract topics",
    titleMn: "Хийсвэр сэдэв",
    goalEn: "Discuss ideas like success, risk, culture, and change.",
    goalMn: "Амжилт, эрсдэл, соёл, өөрчлөлт зэрэг санааг хэлэлцэнэ.",
    grammarFocus: "Nominalization and complex clauses",
    skillTags: ["abstract", "discussion"],
    prioritizedIntents: ["school_exams", "entertainment"],
  },
  {
    slug: "idioms-nuance",
    sectionId: "b2_practical_fluency",
    cefrLevel: "B2",
    titleEn: "Idioms and nuance",
    titleMn: "Хэлц ба нарийн утга",
    goalEn: "Understand common idioms and softer meanings.",
    goalMn: "Нийтлэг хэлц, зөөлөн нарийн утгыг ойлгоно.",
    grammarFocus: "Idiomatic meaning and register",
    skillTags: ["idioms", "nuance"],
    prioritizedIntents: ["daily_conversation", "entertainment"],
  },
  {
    slug: "complex-listening",
    sectionId: "b2_practical_fluency",
    cefrLevel: "B2",
    titleEn: "Complex listening",
    titleMn: "Нарийн сонсгол",
    goalEn: "Follow longer speech with attitude and implied meaning.",
    goalMn: "Урт ярианы хандлага, далд утгыг дагана.",
    grammarFocus: "Inference and speaker attitude",
    skillTags: ["listening", "inference"],
    prioritizedIntents: ["school_exams", "work_tech"],
  },
  {
    slug: "essay-responses",
    sectionId: "b2_practical_fluency",
    cefrLevel: "B2",
    titleEn: "Essay responses",
    titleMn: "Эсээний хариулт",
    goalEn: "Plan and write structured short essay answers.",
    goalMn: "Бүтэцтэй богино эсээний хариулт төлөвлөж бичнэ.",
    grammarFocus: "Thesis, evidence, conclusion",
    skillTags: ["writing", "essay"],
    prioritizedIntents: ["school_exams", "work_tech"],
  },
  {
    slug: "negotiation",
    sectionId: "b2_practical_fluency",
    cefrLevel: "B2",
    titleEn: "Negotiation",
    titleMn: "Хэлэлцээр",
    goalEn: "Negotiate options, tradeoffs, and next steps.",
    goalMn: "Сонголт, солилцоо, дараагийн алхмыг хэлэлцэнэ.",
    grammarFocus: "Conditionals and compromise language",
    skillTags: ["negotiation", "conditionals"],
    prioritizedIntents: ["work_tech", "daily_conversation"],
  },
  {
    slug: "data-trends",
    sectionId: "b2_practical_fluency",
    cefrLevel: "B2",
    titleEn: "Data and trends",
    titleMn: "Өгөгдөл ба чиг хандлага",
    goalEn: "Describe charts, changes, and trends.",
    goalMn: "График, өөрчлөлт, чиг хандлагыг тайлбарлана.",
    grammarFocus: "Increase/decrease and comparison language",
    skillTags: ["data", "trends"],
    prioritizedIntents: ["work_tech", "school_exams"],
  },
  {
    slug: "b2-fluency-capstone",
    sectionId: "b2_practical_fluency",
    cefrLevel: "B2",
    titleEn: "B2 fluency capstone",
    titleMn: "B2 түвшний төгсгөлийн шалгалт",
    goalEn: "Combine listening, speaking, reading, and writing in a practical B2 task.",
    goalMn: "Сонсох, ярих, унших, бичих чадварыг B2 даалгаварт нэгтгэнэ.",
    grammarFocus: "Integrated B2 communication",
    skillTags: ["capstone", "fluency"],
    prioritizedIntents: ["work_tech", "school_exams"],
  },
];

export const englishExpansionUnitBlueprints = EXPANSION_UNITS;

const normalizeKey = (value: string): string => value.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

const titleForLocale = (blueprint: ExpansionUnitBlueprint, locale: "en" | "mn"): string =>
  locale === "en" ? blueprint.titleEn : blueprint.titleMn;

const humanizeTitle = (title: string): string => title.toLowerCase();

const cleanAcceptedAnswer = (value: string): string => value.replace(/[.?!]$/u, "").toLowerCase();

const tokenRecordFrom = (prefix: string, words: string[]): Record<string, string> =>
  Object.fromEntries(words.map((word, index) => [`${prefix}${index + 1}`, word]));

type HardenedLessonContent = {
  primarySentence: string;
  supportSentence: string;
  listenSentence: string;
  secondarySentence: string;
  distractorOne: string;
  distractorTwo: string;
  secondaryDistractorOne: string;
  secondaryDistractorTwo: string;
  listenDistractorOne: string;
  listenDistractorTwo: string;
  supportListenDistractorOne: string;
  supportListenDistractorTwo: string;
  promptEn: string;
  promptMn: string;
};

const A1_HARDENED_LESSON_BANK: Record<string, [HardenedLessonContent, HardenedLessonContent, HardenedLessonContent]> = {
  "classroom-language": [
    {
      primarySentence: "Can I ask a question?",
      supportSentence: "Please write it on the board.",
      listenSentence: "Open your book to page ten.",
      secondarySentence: "Could you say that again?",
      distractorOne: "I asked a question yesterday.",
      distractorTwo: "I cannot open the window.",
      secondaryDistractorOne: "I finished dinner at home.",
      secondaryDistractorTwo: "The store opens at nine.",
      listenDistractorOne: "Close your book after class.",
      listenDistractorTwo: "Write your name on the ticket.",
      supportListenDistractorOne: "Please bring tea to the table.",
      supportListenDistractorTwo: "Please wait outside the shop.",
      promptEn: "Choose the classroom request.",
      promptMn: "Ангид хэрэглэх хүсэлтийг сонгоно уу.",
    },
    {
      primarySentence: "I do not understand this word.",
      supportSentence: "Can you explain the answer slowly?",
      listenSentence: "Please listen and repeat the sentence.",
      secondarySentence: "I need more time, please.",
      distractorOne: "I understand every street here.",
      distractorTwo: "This word buys a ticket.",
      secondaryDistractorOne: "I need a taxi to the hotel.",
      secondaryDistractorTwo: "I want two kilos of apples.",
      listenDistractorOne: "Please read the menu again.",
      listenDistractorTwo: "Please pay at the front desk.",
      supportListenDistractorOne: "Can you cook the answer slowly?",
      supportListenDistractorTwo: "Can you drive the answer home?",
      promptEn: "Choose the phrase for asking for help in class.",
      promptMn: "Хичээл дээр тусламж хүсэх хэллэгийг сонгоно уу.",
    },
    {
      primarySentence: "I can ask for help in English class.",
      supportSentence: "The teacher explains the example slowly.",
      listenSentence: "Raise your hand before you speak.",
      secondarySentence: "I am ready for the next exercise.",
      distractorOne: "I can ask for a bus in English class.",
      distractorTwo: "I can sleep for help in English class.",
      secondaryDistractorOne: "I am ready for the next sandwich.",
      secondaryDistractorTwo: "I am late for the supermarket.",
      listenDistractorOne: "Raise your voice before you eat.",
      listenDistractorTwo: "Wash your hands before you travel.",
      supportListenDistractorOne: "The driver explains the example slowly.",
      supportListenDistractorTwo: "The teacher explains the weather tomorrow.",
      promptEn: "Review classroom English.",
      promptMn: "Ангийн англи хэлээ давтана уу.",
    },
  ],
  "daily-schedule": [
    {
      primarySentence: "I wake up at seven.",
      supportSentence: "I go to work after breakfast.",
      listenSentence: "She studies English every evening.",
      secondarySentence: "My class starts at nine.",
      distractorOne: "I woke up at seven yesterday.",
      distractorTwo: "I wake up at the supermarket.",
      secondaryDistractorOne: "My class eats at nine.",
      secondaryDistractorTwo: "My ticket starts at nine.",
      listenDistractorOne: "She studied English last year.",
      listenDistractorTwo: "She buys English every evening.",
      supportListenDistractorOne: "I go to work before my name.",
      supportListenDistractorTwo: "I go to work under breakfast.",
      promptEn: "Choose the daily routine sentence.",
      promptMn: "Өдрийн хэвшлийн өгүүлбэрийг сонгоно уу.",
    },
    {
      primarySentence: "I usually have lunch at school.",
      supportSentence: "After work, I call my family.",
      listenSentence: "The bus leaves at eight thirty.",
      secondarySentence: "What time do you finish work?",
      distractorOne: "I usually had lunch last week.",
      distractorTwo: "I usually have lunch at weather.",
      secondaryDistractorOne: "What color do you finish work?",
      secondaryDistractorTwo: "What time does the apple work?",
      listenDistractorOne: "The bus left at eight thirty.",
      listenDistractorTwo: "The bank leaves at eight thirty.",
      supportListenDistractorOne: "After work, I eat my phone.",
      supportListenDistractorTwo: "After work, I call the rain.",
      promptEn: "Choose the schedule question or sentence.",
      promptMn: "Хуваарийн асуулт эсвэл өгүүлбэрийг сонгоно уу.",
    },
    {
      primarySentence: "I can describe my day in English.",
      supportSentence: "On weekends, I study in the morning.",
      listenSentence: "He comes home before dinner.",
      secondarySentence: "My schedule is busy today.",
      distractorOne: "I can describe my table in English.",
      distractorTwo: "I can drive my day in English.",
      secondaryDistractorOne: "My schedule is thirsty today.",
      secondaryDistractorTwo: "My schedule was busy tomorrow.",
      listenDistractorOne: "He came home before dinner.",
      listenDistractorTwo: "He comes home inside dinner.",
      supportListenDistractorOne: "On weekends, I study in the bus.",
      supportListenDistractorTwo: "On weekends, I sleep the morning.",
      promptEn: "Review daily schedule phrases.",
      promptMn: "Өдрийн хуваарийн хэллэгээ давтана уу.",
    },
  ],
  "shopping-basics": [
    {
      primarySentence: "How much is this shirt?",
      supportSentence: "I would like two bottles of water.",
      listenSentence: "This size is too small for me.",
      secondarySentence: "Can I pay by card?",
      distractorOne: "How many is this shirt?",
      distractorTwo: "How much was this shirt tomorrow?",
      secondaryDistractorOne: "Can I pay by weather?",
      secondaryDistractorTwo: "Can I card by pay?",
      listenDistractorOne: "This size is too early for me.",
      listenDistractorTwo: "This street is too small for me.",
      supportListenDistractorOne: "I would like two bottles of bus.",
      supportListenDistractorTwo: "I would like two waters of bottle.",
      promptEn: "Choose the shopping phrase.",
      promptMn: "Дэлгүүрт хэрэглэх хэллэгийг сонгоно уу.",
    },
    {
      primarySentence: "Do you have a larger size?",
      supportSentence: "I am looking for a warm jacket.",
      listenSentence: "The apples are three dollars.",
      secondarySentence: "Can I try this on?",
      distractorOne: "Do you have a larger breakfast?",
      distractorTwo: "Did you have a larger size tomorrow?",
      secondaryDistractorOne: "Can I try this under?",
      secondaryDistractorTwo: "Can I write this on?",
      listenDistractorOne: "The apples were three dollars.",
      listenDistractorTwo: "The apples are three minutes.",
      supportListenDistractorOne: "I am looking for a warm question.",
      supportListenDistractorTwo: "I am cooking for a warm jacket.",
      promptEn: "Choose the phrase for sizes and prices.",
      promptMn: "Хэмжээ, үнийн хэллэгийг сонгоно уу.",
    },
    {
      primarySentence: "I can ask for prices and sizes.",
      supportSentence: "The cashier gives me a receipt.",
      listenSentence: "The blue bag costs twelve dollars.",
      secondarySentence: "I need a cheaper one.",
      distractorOne: "I can ask for prices and buses.",
      distractorTwo: "I can ask prices for and sizes.",
      secondaryDistractorOne: "I need a cheaper weather.",
      secondaryDistractorTwo: "I need a cheaped one.",
      listenDistractorOne: "The blue bag cost twelve dollars.",
      listenDistractorTwo: "The blue bag costs twelve questions.",
      supportListenDistractorOne: "The teacher gives me a receipt.",
      supportListenDistractorTwo: "The cashier gives me a headache.",
      promptEn: "Review shopping survival English.",
      promptMn: "Дэлгүүрийн хэрэгцээт англи хэлээ давтана уу.",
    },
  ],
  "transport-town": [
    {
      primarySentence: "Where is the nearest bus stop?",
      supportSentence: "Please take me to the train station.",
      listenSentence: "The taxi is outside the hotel.",
      secondarySentence: "I need a ticket to downtown.",
      distractorOne: "Where was the nearest bus stop tomorrow?",
      distractorTwo: "Where is the nearest bus soup?",
      secondaryDistractorOne: "I need a ticket to breakfast.",
      secondaryDistractorTwo: "I need a taxi to downtown ticket.",
      listenDistractorOne: "The taxi was outside the hotel.",
      listenDistractorTwo: "The taxi is outside the homework.",
      supportListenDistractorOne: "Please take me to the train sandwich.",
      supportListenDistractorTwo: "Please make me to the train station.",
      promptEn: "Choose the transport question.",
      promptMn: "Тээврийн асуултыг сонгоно уу.",
    },
    {
      primarySentence: "Go straight and turn left.",
      supportSentence: "The bank is next to the pharmacy.",
      listenSentence: "Take the number five bus.",
      secondarySentence: "How long does it take?",
      distractorOne: "Go straight and turn yesterday.",
      distractorTwo: "Go left and straight turn.",
      secondaryDistractorOne: "How many does it take?",
      secondaryDistractorTwo: "How long does it buy?",
      listenDistractorOne: "Take the number five book.",
      listenDistractorTwo: "Took the number five bus.",
      supportListenDistractorOne: "The bank is next to the headache.",
      supportListenDistractorTwo: "The bank is under to the pharmacy.",
      promptEn: "Choose the town direction.",
      promptMn: "Хот доторх чиглэлийн хэллэгийг сонгоно уу.",
    },
    {
      primarySentence: "I can ask for directions in town.",
      supportSentence: "The station is across from the park.",
      listenSentence: "The bus arrives in ten minutes.",
      secondarySentence: "Can you show me on the map?",
      distractorOne: "I can ask for directions in water.",
      distractorTwo: "I can asked for directions in town.",
      secondaryDistractorOne: "Can you show me on the menu?",
      secondaryDistractorTwo: "Can you show me under the map?",
      listenDistractorOne: "The bus arrived in ten minutes.",
      listenDistractorTwo: "The bus arrives in ten jackets.",
      supportListenDistractorOne: "The station is across from the price.",
      supportListenDistractorTwo: "The station is between from the park.",
      promptEn: "Review transport and directions.",
      promptMn: "Тээвэр, чиглэлийн хэллэгээ давтана уу.",
    },
  ],
  "weather-plans": [
    {
      primarySentence: "It is cold and windy today.",
      supportSentence: "I am going to stay home tonight.",
      listenSentence: "Tomorrow will be sunny.",
      secondarySentence: "Do you want to meet later?",
      distractorOne: "It was cold and windy tomorrow.",
      distractorTwo: "It is cold and windy price.",
      secondaryDistractorOne: "Do you want to meet yesterday later?",
      secondaryDistractorTwo: "Do you want to eat later weather?",
      listenDistractorOne: "Tomorrow was sunny.",
      listenDistractorTwo: "Tomorrow will be a pharmacy.",
      supportListenDistractorOne: "I am going to stay bus tonight.",
      supportListenDistractorTwo: "I am going stay to home tonight.",
      promptEn: "Choose the weather or plan sentence.",
      promptMn: "Цаг агаар эсвэл төлөвлөгөөний өгүүлбэрийг сонгоно уу.",
    },
    {
      primarySentence: "We are going to visit my aunt.",
      supportSentence: "If it rains, we will take a taxi.",
      listenSentence: "The weather is better this afternoon.",
      secondarySentence: "Let's meet after lunch.",
      distractorOne: "We visited my aunt tomorrow.",
      distractorTwo: "We are going to visit my ticket.",
      secondaryDistractorOne: "Let's meet inside lunch.",
      secondaryDistractorTwo: "Let's met after lunch.",
      listenDistractorOne: "The weather was better this afternoon.",
      listenDistractorTwo: "The weather is cheaper this afternoon.",
      supportListenDistractorOne: "If it rains, we will take a receipt.",
      supportListenDistractorTwo: "If it rain, we will take a taxi.",
      promptEn: "Choose the future plan phrase.",
      promptMn: "Ирээдүйн төлөвлөгөөний хэллэгийг сонгоно уу.",
    },
    {
      primarySentence: "I can discuss weather and plans.",
      supportSentence: "We will go outside if it is warm.",
      listenSentence: "Bring a jacket because it is cold.",
      secondarySentence: "The meeting is at six tonight.",
      distractorOne: "I can talk about weather and apples.",
      distractorTwo: "I can talked about weather and plans.",
      secondaryDistractorOne: "The meeting was at six tomorrow.",
      secondaryDistractorTwo: "The meeting is at six jacket.",
      listenDistractorOne: "Bring a jacket because it was cold tomorrow.",
      listenDistractorTwo: "Bring a ticket because it is cold.",
      supportListenDistractorOne: "We will go outside if it is expensive.",
      supportListenDistractorTwo: "We will went outside if it is warm.",
      promptEn: "Review weather and plans.",
      promptMn: "Цаг агаар, төлөвлөгөөгөө давтана уу.",
    },
  ],
  "health-basics": [
    {
      primarySentence: "I have a headache.",
      supportSentence: "My stomach hurts after lunch.",
      listenSentence: "She needs to see a doctor.",
      secondarySentence: "Can you help me find a pharmacy?",
      distractorOne: "I had a headache tomorrow.",
      distractorTwo: "I have a head price.",
      secondaryDistractorOne: "Can you help me find a classroom?",
      secondaryDistractorTwo: "Can you help me found a pharmacy?",
      listenDistractorOne: "She needed to see a doctor.",
      listenDistractorTwo: "She needs to see a driver.",
      supportListenDistractorOne: "My stomach buys after lunch.",
      supportListenDistractorTwo: "My station hurts after lunch.",
      promptEn: "Choose the health sentence.",
      promptMn: "Эрүүл мэндийн өгүүлбэрийг сонгоно уу.",
    },
    {
      primarySentence: "I feel sick today.",
      supportSentence: "Do you have any medicine for a cold?",
      listenSentence: "Drink water and rest today.",
      secondarySentence: "I need to call a doctor.",
      distractorOne: "I felt sick tomorrow.",
      distractorTwo: "I feel sick price today.",
      secondaryDistractorOne: "I need to call a bus stop.",
      secondaryDistractorTwo: "I need call to a doctor.",
      listenDistractorOne: "Drink tickets and rest today.",
      listenDistractorTwo: "Drank water and rest today.",
      supportListenDistractorOne: "Do you have any medicine for a ticket?",
      supportListenDistractorTwo: "Do you have many medicine for a cold?",
      promptEn: "Choose the phrase for symptoms or medicine.",
      promptMn: "Зовиур эсвэл эмийн хэллэгийг сонгоно уу.",
    },
    {
      primarySentence: "I can explain a simple health problem.",
      supportSentence: "The nurse asks about my symptoms.",
      listenSentence: "Take this medicine after food.",
      secondarySentence: "I feel better now.",
      distractorOne: "I can explain a simple shopping problem.",
      distractorTwo: "I can explained a simple health problem.",
      secondaryDistractorOne: "I feel better yesterday now.",
      secondaryDistractorTwo: "I feel bigger now.",
      listenDistractorOne: "Take this medicine after weather.",
      listenDistractorTwo: "Take this bus after food.",
      supportListenDistractorOne: "The cashier asks about my symptoms.",
      supportListenDistractorTwo: "The nurse asks under my symptoms.",
      promptEn: "Review health basics.",
      promptMn: "Эрүүл мэндийн үндсэн хэллэгээ давтана уу.",
    },
  ],
  "past-events": [
    {
      primarySentence: "I visited my friend yesterday.",
      supportSentence: "We watched a movie last night.",
      listenSentence: "He worked late on Monday.",
      secondarySentence: "What did you do yesterday?",
      distractorOne: "I visit my friend yesterday.",
      distractorTwo: "I visited my price yesterday.",
      secondaryDistractorOne: "What do you did yesterday?",
      secondaryDistractorTwo: "What did you buy tomorrow?",
      listenDistractorOne: "He works late on Monday yesterday.",
      listenDistractorTwo: "He worked late on medicine.",
      supportListenDistractorOne: "We watched a ticket last night.",
      supportListenDistractorTwo: "We watch a movie last night.",
      promptEn: "Choose the simple past sentence.",
      promptMn: "Энгийн өнгөрсөн цагийн өгүүлбэрийг сонгоно уу.",
    },
    {
      primarySentence: "She went to the store this morning.",
      supportSentence: "I bought bread and milk.",
      listenSentence: "They arrived at six o'clock.",
      secondarySentence: "Did you call your family?",
      distractorOne: "She goes to the store this morning.",
      distractorTwo: "She went to the weather this morning.",
      secondaryDistractorOne: "Did you called your family?",
      secondaryDistractorTwo: "Did you call your ticket?",
      listenDistractorOne: "They arrive at six o'clock yesterday.",
      listenDistractorTwo: "They arrived at six dollars.",
      supportListenDistractorOne: "I bought bread and medicine.",
      supportListenDistractorTwo: "I buy bread and milk yesterday.",
      promptEn: "Choose the past event phrase.",
      promptMn: "Өнгөрсөн үйл явдлын хэллэгийг сонгоно уу.",
    },
    {
      primarySentence: "I can say what happened last week.",
      supportSentence: "First we ate dinner, then we talked.",
      listenSentence: "The class started at ten yesterday.",
      secondarySentence: "It was a busy day.",
      distractorOne: "I can say what happens last week.",
      distractorTwo: "I can say what happened next week.",
      secondaryDistractorOne: "It is a busy day yesterday.",
      secondaryDistractorTwo: "It was a busy price.",
      listenDistractorOne: "The class starts at ten yesterday.",
      listenDistractorTwo: "The class started at ten tomorrow.",
      supportListenDistractorOne: "First we ate dinner, then we slept the bus.",
      supportListenDistractorTwo: "First we eat dinner, then we talked.",
      promptEn: "Review simple past events.",
      promptMn: "Өнгөрсөн үйл явдлаа давтана уу.",
    },
  ],
  "future-arrangements": [
    {
      primarySentence: "I will call you tomorrow.",
      supportSentence: "We are going to meet at noon.",
      listenSentence: "She will arrive next week.",
      secondarySentence: "Can we meet on Friday?",
      distractorOne: "I called you tomorrow.",
      distractorTwo: "I will call you yesterday.",
      secondaryDistractorOne: "Can we met on Friday?",
      secondaryDistractorTwo: "Can we meet on medicine?",
      listenDistractorOne: "She arrived next week.",
      listenDistractorTwo: "She will arrive last week.",
      supportListenDistractorOne: "We are going to meet at headache.",
      supportListenDistractorTwo: "We are going meet to at noon.",
      promptEn: "Choose the future arrangement.",
      promptMn: "Ирээдүйн товын өгүүлбэрийг сонгоно уу.",
    },
    {
      primarySentence: "I am going to study tonight.",
      supportSentence: "Let's meet after work tomorrow.",
      listenSentence: "The appointment is on Tuesday.",
      secondarySentence: "I need to change the time.",
      distractorOne: "I studied tonight tomorrow.",
      distractorTwo: "I am going to study receipt.",
      secondaryDistractorOne: "I need to change the weather.",
      secondaryDistractorTwo: "I need changed the time.",
      listenDistractorOne: "The appointment was on Tuesday.",
      listenDistractorTwo: "The appointment is on stomach.",
      supportListenDistractorOne: "Let's meet after medicine tomorrow.",
      supportListenDistractorTwo: "Let's met after work tomorrow.",
      promptEn: "Choose the plan or appointment phrase.",
      promptMn: "Төлөвлөгөө эсвэл цаг товын хэллэгийг сонгоно уу.",
    },
    {
      primarySentence: "I can make plans for later.",
      supportSentence: "If I am free, I will join you.",
      listenSentence: "We are going to travel in July.",
      secondarySentence: "See you at the station tomorrow.",
      distractorOne: "I can make plans for yesterday.",
      distractorTwo: "I can made plans for later.",
      secondaryDistractorOne: "See you at the headache tomorrow.",
      secondaryDistractorTwo: "Saw you at the station tomorrow.",
      listenDistractorOne: "We traveled in July tomorrow.",
      listenDistractorTwo: "We are going to travel in price.",
      supportListenDistractorOne: "If I am free, I joined you.",
      supportListenDistractorTwo: "If I am busy, I will sleep you.",
      promptEn: "Review future arrangements.",
      promptMn: "Ирээдүйн тов, төлөвлөгөөгөө давтана уу.",
    },
  ],
};

const A2_PRACTICAL_LESSON_BANK: Record<string, [HardenedLessonContent, HardenedLessonContent, HardenedLessonContent]> = {
  appointments: [
    {
      primarySentence: "I would like to book an appointment for Tuesday.",
      supportSentence: "Could we move the appointment to Friday morning?",
      listenSentence: "Your appointment is confirmed for ten thirty.",
      secondarySentence: "I need to change the time, please.",
      distractorOne: "I would like to cook an appointment for Tuesday.",
      distractorTwo: "I booked an appointment next Tuesday yesterday.",
      secondaryDistractorOne: "I need to change the weather, please.",
      secondaryDistractorTwo: "I need changing the time, please.",
      listenDistractorOne: "Your apartment is confirmed for ten thirty.",
      listenDistractorTwo: "Your appointment was confirmed tomorrow.",
      supportListenDistractorOne: "Could we move the appointment to a sandwich?",
      supportListenDistractorTwo: "Could we moved the appointment to Friday morning?",
      promptEn: "Choose the appointment booking sentence.",
      promptMn: "Цаг товлох өгүүлбэрийг сонгоно уу.",
    },
    {
      primarySentence: "Is there an earlier time available?",
      supportSentence: "I am free after two o'clock.",
      listenSentence: "Please arrive fifteen minutes early.",
      secondarySentence: "Can you confirm the address?",
      distractorOne: "Is there an early time yesterday?",
      distractorTwo: "Is there a cheaper time available?",
      secondaryDistractorOne: "Can you confirm the breakfast?",
      secondaryDistractorTwo: "Can you confirmed the address?",
      listenDistractorOne: "Please arrive fifty minutes old.",
      listenDistractorTwo: "Please arrived fifteen minutes early.",
      supportListenDistractorOne: "I am free after two dollars.",
      supportListenDistractorTwo: "I am free before my name.",
      promptEn: "Choose the sentence for confirming details.",
      promptMn: "Дэлгэрэнгүй мэдээлэл баталгаажуулах өгүүлбэрийг сонгоно уу.",
    },
    {
      primarySentence: "I can book and confirm an appointment.",
      supportSentence: "If the time changes, please call me.",
      listenSentence: "The clinic opens at eight on Monday.",
      secondarySentence: "Thank you, I will be there on time.",
      distractorOne: "I can book and confirm a headache.",
      distractorTwo: "I can booked and confirm an appointment.",
      secondaryDistractorOne: "Thank you, I will be there yesterday.",
      secondaryDistractorTwo: "Thank you, I will be weather on time.",
      listenDistractorOne: "The clinic open at eight on Monday.",
      listenDistractorTwo: "The clinic opens at eight dollars.",
      supportListenDistractorOne: "If the time changes, please cook me.",
      supportListenDistractorTwo: "If the time changed tomorrow, please call me.",
      promptEn: "Review appointment English.",
      promptMn: "Цаг товлох англи хэлээ давтана уу.",
    },
  ],
  "phone-calls": [
    {
      primarySentence: "Hello, may I speak to Sara?",
      supportSentence: "This is Bat calling from the office.",
      listenSentence: "Please hold for a moment.",
      secondarySentence: "Could you speak more slowly?",
      distractorOne: "Hello, may I eat to Sara?",
      distractorTwo: "Hello, did I speak to Sara tomorrow?",
      secondaryDistractorOne: "Could you drive more slowly?",
      secondaryDistractorTwo: "Could you spoke more slowly?",
      listenDistractorOne: "Please cold for a moment.",
      listenDistractorTwo: "Please hold for a ticket.",
      supportListenDistractorOne: "This is Bat cooking from the office.",
      supportListenDistractorTwo: "This was Bat calling tomorrow.",
      promptEn: "Choose the phone call opening.",
      promptMn: "Утасны яриа эхлүүлэх хэллэгийг сонгоно уу.",
    },
    {
      primarySentence: "I am calling about my appointment.",
      supportSentence: "Can I leave a message?",
      listenSentence: "She is not available right now.",
      secondarySentence: "Please ask him to call me back.",
      distractorOne: "I am calling about my supermarket.",
      distractorTwo: "I called about my appointment tomorrow.",
      secondaryDistractorOne: "Please ask him to buy me back.",
      secondaryDistractorTwo: "Please asked him to call me back.",
      listenDistractorOne: "She is not expensive right now.",
      listenDistractorTwo: "She was not available tomorrow.",
      supportListenDistractorOne: "Can I leave a sandwich?",
      supportListenDistractorTwo: "Can I left a message?",
      promptEn: "Choose the phrase for leaving a message.",
      promptMn: "Зурвас үлдээх хэллэгийг сонгоно уу.",
    },
    {
      primarySentence: "I can manage a simple phone call.",
      supportSentence: "Sorry, the line is not clear.",
      listenSentence: "I will call again after lunch.",
      secondarySentence: "Thank you for calling me back.",
      distractorOne: "I can manage a simple bus stop.",
      distractorTwo: "I can managed a simple phone call.",
      secondaryDistractorOne: "Thank you for cooking me back.",
      secondaryDistractorTwo: "Thank you for called me back.",
      listenDistractorOne: "I called again after lunch tomorrow.",
      listenDistractorTwo: "I will call again after medicine.",
      supportListenDistractorOne: "Sorry, the line is not delicious.",
      supportListenDistractorTwo: "Sorry, the line was not clear tomorrow.",
      promptEn: "Review phone call English.",
      promptMn: "Утасны ярианы англи хэлээ давтана уу.",
    },
  ],
  "messages-email": [
    {
      primarySentence: "Dear teacher, I have a question about homework.",
      supportSentence: "Could you send the file again?",
      listenSentence: "Please reply before Friday afternoon.",
      secondarySentence: "Thank you for your help.",
      distractorOne: "Dear teacher, I have a ticket about homework.",
      distractorTwo: "Dear teacher, I had a question tomorrow.",
      secondaryDistractorOne: "Thank you for your bus stop.",
      secondaryDistractorTwo: "Thank you for helped me.",
      listenDistractorOne: "Please reply before Friday breakfast.",
      listenDistractorTwo: "Please replied before Friday afternoon.",
      supportListenDistractorOne: "Could you send the weather again?",
      supportListenDistractorTwo: "Could you sent the file again?",
      promptEn: "Choose the polite email sentence.",
      promptMn: "Эелдэг имэйлийн өгүүлбэрийг сонгоно уу.",
    },
    {
      primarySentence: "I am sorry for the late reply.",
      supportSentence: "I attached the document to this email.",
      listenSentence: "The meeting link is below.",
      secondarySentence: "Please let me know if this works.",
      distractorOne: "I am sorry for the late weather.",
      distractorTwo: "I was sorry for the late reply tomorrow.",
      secondaryDistractorOne: "Please let me know if this cooks.",
      secondaryDistractorTwo: "Please let me knew if this works.",
      listenDistractorOne: "The meeting drink is below.",
      listenDistractorTwo: "The meeting link was below tomorrow.",
      supportListenDistractorOne: "I attached the headache to this email.",
      supportListenDistractorTwo: "I attach the document yesterday.",
      promptEn: "Choose the useful message or email phrase.",
      promptMn: "Мессеж эсвэл имэйлд хэрэгтэй хэллэгийг сонгоно уу.",
    },
    {
      primarySentence: "I can write a short practical email.",
      supportSentence: "My message has a greeting, request, and closing.",
      listenSentence: "Please check the subject line.",
      secondarySentence: "Best regards, Bat.",
      distractorOne: "I can write a short practical taxi.",
      distractorTwo: "I can wrote a short practical email.",
      secondaryDistractorOne: "Best sandwiches, Bat.",
      secondaryDistractorTwo: "Best regards Bat yesterday.",
      listenDistractorOne: "Please check the soup line.",
      listenDistractorTwo: "Please checked the subject line.",
      supportListenDistractorOne: "My message has a greeting, ticket, and closing.",
      supportListenDistractorTwo: "My message have a greeting, request, and closing.",
      promptEn: "Review short message and email English.",
      promptMn: "Богино мессеж, имэйлийн англи хэлээ давтана уу.",
    },
  ],
};

const B1_PRACTICAL_LESSON_BANK: Record<string, [HardenedLessonContent, HardenedLessonContent, HardenedLessonContent]> = {
  "job-interviews": [
    {
      primarySentence: "I have two years of customer service experience.",
      supportSentence: "In my last job, I solved problems for customers every day.",
      listenSentence: "Tell me about your previous experience.",
      secondarySentence: "I am interested in this position because I enjoy helping people.",
      distractorOne: "I have two years of customer service breakfast.",
      distractorTwo: "I had two years of experience next year.",
      secondaryDistractorOne: "I am interested in this bus stop because I enjoy helping people.",
      secondaryDistractorTwo: "I am interest in this position because I enjoy helping people.",
      listenDistractorOne: "Tell me about your previous weather.",
      listenDistractorTwo: "Tell me about your experience tomorrow yesterday.",
      supportListenDistractorOne: "In my last job, I cooked problems for customers every day.",
      supportListenDistractorTwo: "In my last job, I solve problems yesterday.",
      promptEn: "Choose the job interview answer.",
      promptMn: "Ажлын ярилцлагын хариултыг сонгоно уу.",
    },
    {
      primarySentence: "One of my strengths is clear communication.",
      supportSentence: "For example, I explain tasks carefully to new team members.",
      listenSentence: "Why do you want to work here?",
      secondarySentence: "I would like to grow with this company.",
      distractorOne: "One of my strengths is clear supermarket.",
      distractorTwo: "One of my strength are clear communication.",
      secondaryDistractorOne: "I would like to grow with this sandwich.",
      secondaryDistractorTwo: "I would liked to grow with this company.",
      listenDistractorOne: "Why do you want to eat here?",
      listenDistractorTwo: "Why did you want to work tomorrow?",
      supportListenDistractorOne: "For example, I explain tickets carefully.",
      supportListenDistractorTwo: "For example, I explained tasks tomorrow.",
      promptEn: "Choose the sentence about strengths.",
      promptMn: "Давуу талаа хэлэх өгүүлбэрийг сонгоно уу.",
    },
    {
      primarySentence: "I can answer interview questions with examples.",
      supportSentence: "When I make a mistake, I ask for feedback and improve.",
      listenSentence: "Do you have any questions for us?",
      secondarySentence: "Could you tell me more about the team?",
      distractorOne: "I can answer interview questions with medicine.",
      distractorTwo: "I can answered interview questions with examples.",
      secondaryDistractorOne: "Could you tell me more about the ticket?",
      secondaryDistractorTwo: "Could you told me more about the team?",
      listenDistractorOne: "Do you have any breakfast for us?",
      listenDistractorTwo: "Did you have any questions next week?",
      supportListenDistractorOne: "When I make a mistake, I ask for weather.",
      supportListenDistractorTwo: "When I made a mistake tomorrow, I ask for feedback.",
      promptEn: "Review job interview English.",
      promptMn: "Ажлын ярилцлагын англи хэлээ давтана уу.",
    },
  ],
};

const PRACTICAL_LESSON_BANK: Record<string, [HardenedLessonContent, HardenedLessonContent, HardenedLessonContent]> = {
  ...A1_HARDENED_LESSON_BANK,
  ...A2_PRACTICAL_LESSON_BANK,
  ...B1_PRACTICAL_LESSON_BANK,
};

export const authoredEnglishExpansionUnitSlugs = Object.freeze(
  Object.keys(PRACTICAL_LESSON_BANK).sort()
);

export const getEnglishExpansionAuthoringLevel = (
  slug: string
): "authored" | "generated" => (PRACTICAL_LESSON_BANK[slug] ? "authored" : "generated");

const lessonVariantForOrder = (
  orderInUnit: number
): "input" | "production" | "review" =>
  orderInUnit === 1 ? "input" : orderInUnit === 2 ? "production" : "review";

const generatedLessonContentKey = (blueprint: ExpansionUnitBlueprint, orderInUnit: number): string =>
  `${normalizeKey(blueprint.slug)}${orderInUnit}`;

const getBlueprintForGeneratedLessonId = (
  lessonId: string
): { blueprint: ExpansionUnitBlueprint; orderInUnit: number } | null => {
  const match = lessonId.match(/^lesson-en-(.+)-(input|production|review)$/u);

  if (!match) {
    return null;
  }

  const [, slug, variant] = match;
  const blueprint = EXPANSION_UNITS.find((unit) => unit.slug === slug);

  if (!blueprint) {
    return null;
  }

  return {
    blueprint,
    orderInUnit: variant === "input" ? 1 : variant === "production" ? 2 : 3,
  };
};

export const getEnglishExpansionLessonContent = (
  lessonId: string,
  locale: "en" | "mn" = "mn"
): EnglishExpansionExerciseContent | null => {
  const resolved = getBlueprintForGeneratedLessonId(lessonId);

  if (!resolved) {
    return null;
  }

  return buildEnglishExpansionExerciseContent(resolved.blueprint, resolved.orderInUnit, locale);
};

const buildEnglishExpansionExerciseContent = (
  blueprint: ExpansionUnitBlueprint,
  orderInUnit: number,
  locale: "en" | "mn"
): EnglishExpansionExerciseContent => {
  const contentKey = generatedLessonContentKey(blueprint, orderInUnit);
  const variant = lessonVariantForOrder(orderInUnit);
  const topic = humanizeTitle(blueprint.titleEn);
  const topicTitle = blueprint.titleEn;
  const grammarFocus = blueprint.grammarFocus.toLowerCase();
  const hardenedContent = PRACTICAL_LESSON_BANK[blueprint.slug]?.[orderInUnit - 1];
  const primarySentence =
    hardenedContent?.primarySentence ??
    (variant === "input"
      ? `I can talk about ${topic}.`
      : variant === "production"
        ? `I need to use ${topic} today.`
        : `I can review ${topic} with confidence.`);
  const supportSentence =
    hardenedContent?.supportSentence ??
    (variant === "input"
      ? `Please help me practice ${topic}.`
      : variant === "production"
        ? `Let me explain ${topic} step by step.`
        : `I made progress with ${topic} this week.`);
  const listenSentence =
    hardenedContent?.listenSentence ??
    (variant === "input"
      ? `This lesson helps me with ${topic}.`
      : variant === "production"
        ? `I am ready to talk about ${topic}.`
        : `I should review ${topic} again.`);
  const secondarySentence =
    hardenedContent?.secondarySentence ??
    (variant === "input"
      ? `Could you show me an example?`
      : variant === "production"
        ? `Could you repeat that more slowly?`
        : `I understand the main idea now.`);
  const primaryWords = primarySentence.replace(/[.?!]/gu, "").split(" ");
  const supportWords = supportSentence.replace(/[.?!]/gu, "").split(" ");
  const prompts =
    locale === "en"
      ? {
          primary: hardenedContent?.promptEn ?? `Choose the English sentence for ${topic}.`,
          order: `Build the sentence about ${topic}.`,
          short: `Type the English sentence for ${topicTitle}.`,
          secondary: `Choose the useful conversation phrase for ${topic}.`,
          listen: `Choose the sentence you heard about ${topic}.`,
          speak: `Repeat the sentence about ${topic}.`,
          supportOrder: `Build the stronger sentence using ${grammarFocus}.`,
          supportListen: `Listen again and choose the best ${topic} sentence.`,
        }
      : {
          primary: hardenedContent?.promptMn ?? `${blueprint.titleMn} сэдэвт тохирох англи өгүүлбэрийг сонгоно уу.`,
          order: `${blueprint.titleMn} сэдвийн өгүүлбэрийг зөв дарааллаар бүтээнэ үү.`,
          short: `${blueprint.titleMn} сэдвийн англи өгүүлбэрийг бичнэ үү.`,
          secondary: `${blueprint.titleMn} нөхцөлд хэрэгтэй ярианы хэллэгийг сонгоно уу.`,
          listen: `${blueprint.titleMn} сэдвээр сонссон өгүүлбэрээ сонгоно уу.`,
          speak: `${blueprint.titleMn} сэдвийн өгүүлбэрийг давтан хэлнэ үү.`,
          supportOrder: `${blueprint.grammarFocus} ашигласан илүү хүчтэй өгүүлбэрийг бүтээнэ үү.`,
          supportListen: `Дахин сонсоод ${blueprint.titleMn} сэдвийн зөв өгүүлбэрийг сонгоно уу.`,
        };

  return {
    contentKey,
    prompts,
    choices: {
      target: primarySentence,
      distractorOne: hardenedContent?.distractorOne ?? `I talked about ${topic} yesterday.`,
      distractorTwo: hardenedContent?.distractorTwo ?? `I will avoid ${topic} today.`,
      secondaryTarget: secondarySentence,
      secondaryDistractorOne: hardenedContent?.secondaryDistractorOne ?? `Please close the window.`,
      secondaryDistractorTwo: hardenedContent?.secondaryDistractorTwo ?? `I do not need an example.`,
      listenTarget: listenSentence,
      listenDistractorOne: hardenedContent?.listenDistractorOne ?? `This lesson is too far from my goal.`,
      listenDistractorTwo: hardenedContent?.listenDistractorTwo ?? `I am not ready to practice today.`,
      supportListenTarget: supportSentence,
      supportListenDistractorOne:
        hardenedContent?.supportListenDistractorOne ?? `Please skip this topic for now.`,
      supportListenDistractorTwo:
        hardenedContent?.supportListenDistractorTwo ?? `I need a different lesson today.`,
    },
    tokens: {
      ...tokenRecordFrom("primary", primaryWords),
      ...tokenRecordFrom("support", supportWords),
    },
    primaryTokenKeys: primaryWords.map((_, index) => `primary${index + 1}`),
    supportTokenKeys: supportWords.map((_, index) => `support${index + 1}`),
    transcript: {
      listenTarget: listenSentence,
      supportListenTarget: supportSentence,
    },
    reference: {
      speakTarget: primarySentence,
    },
    grammar:
      locale === "en"
        ? {
            rule: `Use ${blueprint.grammarFocus} to keep the sentence clear.`,
            explanation: `This pattern helps you talk about ${topic} with short, practical English sentences.`,
            exampleOne: primarySentence,
            exampleTwo: supportSentence,
            commonMistake: `Common mistake: translating Mongolian word order directly instead of using the English pattern.`,
            checkPrompt: `Which sentence correctly uses ${blueprint.grammarFocus.toLowerCase()}?`,
            correct: primarySentence,
            distractorOne: hardenedContent?.distractorOne ?? `I talked about ${topic} yesterday.`,
            distractorTwo: hardenedContent?.distractorTwo ?? `I will avoid ${topic} today.`,
          }
        : {
            rule: `${blueprint.grammarFocus} ашиглан англи өгүүлбэрээ тодорхой болгоно.`,
            explanation: `Энэ дүрэм нь ${blueprint.titleMn} сэдвээр богино, бодит хэрэглээний англи өгүүлбэр хэлэхэд тусална.`,
            exampleOne: primarySentence,
            exampleTwo: supportSentence,
            commonMistake: `Түгээмэл алдаа: монгол өгүүлбэрийн үгийн дарааллыг шууд орчуулж англи бүтэц алдагдуулах.`,
            checkPrompt: `${blueprint.grammarFocus} зөв ашигласан өгүүлбэрийг сонгоно уу.`,
            correct: primarySentence,
            distractorOne: hardenedContent?.distractorOne ?? `I talked about ${topic} yesterday.`,
            distractorTwo: hardenedContent?.distractorTwo ?? `I will avoid ${topic} today.`,
          },
    writing:
      locale === "en"
        ? {
            scenario: `Write a short message about ${topic}. Use the lesson phrase and one clear sentence.`,
            modelAnswer: `${primarySentence} ${supportSentence}`,
          }
        : {
            scenario: `${blueprint.titleMn} сэдвээр богино зурвас бичнэ үү. Хичээлийн хэллэг болон нэг тод өгүүлбэр ашиглаарай.`,
            modelAnswer: `${primarySentence} ${supportSentence}`,
          },
    conversation:
      locale === "en"
        ? {
            scenario: `Reply in a short conversation about ${topic}.`,
            speakerLine: secondarySentence,
          }
        : {
            scenario: `${blueprint.titleMn} сэдвийн богино ярианд хариулна уу.`,
            speakerLine: secondarySentence,
          },
    acceptedAnswers: [
      cleanAcceptedAnswer(primarySentence),
      primarySentence,
    ],
  };
};

const nodeTypeForUnit = (unitOrder: number): CurriculumLesson["nodeType"] => {
  if (unitOrder % 6 === 0) {
    return "personalized_practice";
  }

  return "checkpoint";
};

const difficultyFor = (
  cefrLevel: CurriculumCefrLevel,
  orderInUnit: number
): CurriculumLesson["difficultyBand"] => {
  if (orderInUnit === 3) {
    return cefrLevel === "B2" ? "adaptive" : "hard";
  }

  if (cefrLevel === "A0") {
    return orderInUnit === 1 ? "intro" : "easy";
  }

  if (cefrLevel === "A1") {
    return orderInUnit === 1 ? "easy" : "medium";
  }

  return orderInUnit === 1 ? "medium" : "hard";
};

const rewardProfileFor = (nodeType: CurriculumLesson["nodeType"], isCheckpoint: boolean) => ({
  baseXp: isCheckpoint ? 24 : nodeType === "personalized_practice" ? 16 : 14,
  bonusXp: isCheckpoint ? 12 : 6,
  gems: isCheckpoint ? 12 : nodeType === "personalized_practice" ? 8 : 5,
  chestEligible: isCheckpoint || nodeType === "personalized_practice",
});

const passRuleFor = (isCheckpoint: boolean) => ({
  minAccuracy: isCheckpoint ? 0.85 : 0.8,
  minCorrectAnswers: isCheckpoint ? 7 : 6,
});

export const ENGLISH_EXPANSION_START_UNIT_ORDER = 5;
export const ENGLISH_EXPANSION_START_PATH_ORDER = 13;

export const generatedEnglishExpansionUnits: CurriculumUnit[] = EXPANSION_UNITS.map(
  (blueprint, index) => {
    const unitOrder = ENGLISH_EXPANSION_START_UNIT_ORDER + index;
    const unitId = `unit-en-${blueprint.slug}`;
    const lessonPrefix = `lesson-en-${blueprint.slug}`;

    return {
      id: unitId,
      order: unitOrder,
      sectionId: blueprint.sectionId,
      cefrLevel: blueprint.cefrLevel,
      communicationGoal: blueprint.goalEn,
      grammarFocus: blueprint.grammarFocus,
      estimatedMinutes: 60,
      titleKey: `curriculum.englishExpansion.units.${normalizeKey(blueprint.slug)}.title`,
      lessonIds: [`${lessonPrefix}-input`, `${lessonPrefix}-production`, `${lessonPrefix}-review`],
    };
  }
);

export const generatedEnglishExpansionLessons: CurriculumLesson[] = EXPANSION_UNITS.flatMap(
  (blueprint, unitIndex) => {
    const unitOrder = ENGLISH_EXPANSION_START_UNIT_ORDER + unitIndex;
    const unitId = `unit-en-${blueprint.slug}`;
    const lessonPrefix = `lesson-en-${blueprint.slug}`;
    const reviewItemIds = [
      `en:${blueprint.slug}:core`,
      `en:${blueprint.slug}:grammar`,
      `en:${blueprint.slug}:conversation`,
    ];

    return [1, 2, 3].map((orderInUnit) => {
      const isCheckpoint = orderInUnit === 3;
      const nodeType = isCheckpoint ? nodeTypeForUnit(unitOrder) : "lesson";
      const pathOrder = ENGLISH_EXPANSION_START_PATH_ORDER + unitIndex * 3 + orderInUnit - 1;
      const lessonId =
        orderInUnit === 1
          ? `${lessonPrefix}-input`
          : orderInUnit === 2
            ? `${lessonPrefix}-production`
            : `${lessonPrefix}-review`;
      const lessonKey = `${normalizeKey(blueprint.slug)}${orderInUnit}`;

      return {
        id: lessonId,
        unitId,
        unitOrder,
        orderInUnit,
        pathOrder,
        sectionId: blueprint.sectionId,
        cefrLevel: blueprint.cefrLevel,
        nodeType,
        titleKey: `curriculum.englishExpansion.lessons.${lessonKey}.title`,
        objectiveKey: `curriculum.englishExpansion.objectives.${lessonKey}`,
        prerequisiteLessonIds:
          pathOrder === 1
            ? []
            : [pathOrder === ENGLISH_EXPANSION_START_PATH_ORDER ? "lesson-basic-conversation-checkpoint" : generatedLessonIdForPath(pathOrder - 1)],
        passRule: passRuleFor(isCheckpoint),
        isReview: pathOrder % 3 === 0,
        isCheckpoint,
        skillTags: isCheckpoint
          ? [...blueprint.skillTags, "review", nodeType === "personalized_practice" ? "personalized-practice" : "checkpoint"]
          : blueprint.skillTags,
        introducedItemIds: isCheckpoint
          ? []
          : [`en:${blueprint.slug}:item-${orderInUnit}-1`, `en:${blueprint.slug}:item-${orderInUnit}-2`],
        reviewItemIds: isCheckpoint ? reviewItemIds : reviewItemIds.slice(0, orderInUnit),
        difficultyBand: difficultyFor(blueprint.cefrLevel, orderInUnit),
        rewardProfile: rewardProfileFor(nodeType, isCheckpoint),
        prioritizedIntents: blueprint.prioritizedIntents,
      };
    });
  }
);

function generatedLessonIdForPath(pathOrder: number): string {
  const offset = pathOrder - ENGLISH_EXPANSION_START_PATH_ORDER;
  const unitIndex = Math.floor(offset / 3);
  const orderInUnit = (offset % 3) + 1;
  const blueprint = EXPANSION_UNITS[unitIndex];

  if (!blueprint) {
    return "lesson-basic-conversation-checkpoint";
  }

  const lessonPrefix = `lesson-en-${blueprint.slug}`;
  return orderInUnit === 1
    ? `${lessonPrefix}-input`
    : orderInUnit === 2
      ? `${lessonPrefix}-production`
      : `${lessonPrefix}-review`;
}

export const englishCourseSectionMetadata: CoursePackSectionMetadata[] = [
  {
    sectionId: "a0_foundations",
    unitCount: 4,
    ...SECTION_META.a0_foundations,
  },
  ...(["a1_survival", "a2_independence", "b1_functional", "b2_practical_fluency"] as const).map(
    (sectionId) => ({
      sectionId,
      cefrLevel: SECTION_META[sectionId].cefrLevel,
      unitCount: EXPANSION_UNITS.filter((unit) => unit.sectionId === sectionId).length,
      communicationGoal: SECTION_META[sectionId].communicationGoal,
      grammarFocus: SECTION_META[sectionId].grammarFocus,
      estimatedMinutes: SECTION_META[sectionId].estimatedMinutes,
    })
  ),
];

export const englishExpansionLocaleResources: Record<"en" | "mn", ExpansionLocaleResources> = {
  en: buildExpansionLocaleResources("en"),
  mn: buildExpansionLocaleResources("mn"),
};

function buildExpansionLocaleResources(locale: "en" | "mn"): ExpansionLocaleResources {
  const units: ExpansionLocaleResources["curriculum"]["englishExpansion"]["units"] = {};
  const lessons: ExpansionLocaleResources["curriculum"]["englishExpansion"]["lessons"] = {};
  const objectives: ExpansionLocaleResources["curriculum"]["englishExpansion"]["objectives"] = {};

  EXPANSION_UNITS.forEach((blueprint) => {
    const unitKey = normalizeKey(blueprint.slug);
    units[unitKey] = { title: locale === "en" ? blueprint.titleEn : blueprint.titleMn };

    [1, 2, 3].forEach((orderInUnit) => {
      const lessonKey = `${unitKey}${orderInUnit}`;
      const titleBase = titleForLocale(blueprint, locale);
      lessons[lessonKey] = {
        title:
          orderInUnit === 1
            ? `${titleBase}: core phrases`
            : orderInUnit === 2
              ? `${titleBase}: conversation`
              : `${titleBase}: review`,
      };
      objectives[lessonKey] =
        orderInUnit === 1
          ? locale === "en"
            ? blueprint.goalEn
            : blueprint.goalMn
          : orderInUnit === 2
            ? locale === "en"
              ? `Use ${blueprint.titleEn.toLowerCase()} in short conversations.`
              : `${blueprint.titleMn} сэдвийг богино ярианд хэрэглэнэ.`
            : locale === "en"
              ? `Review ${blueprint.titleEn.toLowerCase()} with mixed practice.`
              : `${blueprint.titleMn} сэдвийг холимог дасгалаар давтана.`;
    });
  });

  return {
    curriculum: {
      englishExpansion: {
        units,
        lessons,
        objectives,
      },
    },
    lesson: buildExpansionLessonLocale(locale),
  };
}

function buildExpansionLessonLocale(locale: "en" | "mn"): ExpansionLocaleResources["lesson"] {
  const prompts: ExpansionLocaleResources["lesson"]["englishExpansion"]["prompts"] = {};
  const choices: ExpansionLocaleResources["lesson"]["englishExpansion"]["choices"] = {};
  const tokens: ExpansionLocaleResources["lesson"]["englishExpansion"]["tokens"] = {};
  const transcript: ExpansionLocaleResources["lesson"]["englishExpansion"]["transcript"] = {};
  const reference: ExpansionLocaleResources["lesson"]["englishExpansion"]["reference"] = {};
  const grammar: ExpansionLocaleResources["lesson"]["englishExpansion"]["grammar"] = {};
  const writing: ExpansionLocaleResources["lesson"]["englishExpansion"]["writing"] = {};
  const conversation: ExpansionLocaleResources["lesson"]["englishExpansion"]["conversation"] = {};

  EXPANSION_UNITS.forEach((blueprint) => {
    [1, 2, 3].forEach((orderInUnit) => {
      const content = buildEnglishExpansionExerciseContent(blueprint, orderInUnit, locale);

      prompts[content.contentKey] = content.prompts;
      choices[content.contentKey] = content.choices;
      tokens[content.contentKey] = content.tokens;
      transcript[content.contentKey] = content.transcript;
      reference[content.contentKey] = content.reference;
      grammar[content.contentKey] = content.grammar;
      writing[content.contentKey] = content.writing;
      conversation[content.contentKey] = content.conversation;
    });
  });

  return {
    englishExpansion: {
      prompts,
      choices,
      tokens,
      transcript,
      reference,
      grammar,
      writing,
      conversation,
    },
  };
}
