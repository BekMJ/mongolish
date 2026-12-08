import type { LearningDirectionId } from "../../curriculum/types/learningDirection";
import type { EnglishSelfAssessmentValue } from "../types/onboardingPlacement";

export const PLACEMENT_QUIZ_QUESTION_IDS = [
  "greeting_meaning",
  "simple_verb",
  "daily_response",
  "request_meaning",
  "future_plan",
  "listen_detail",
  "grammar_time",
  "writing_order",
  "conversation_intent",
  "reading_detail",
  "past_tense",
  "a2_problem",
] as const;

export type PlacementQuizQuestionId = (typeof PLACEMENT_QUIZ_QUESTION_IDS)[number];

export type PlacementQuizChoice = {
  id: string;
  label: string;
};

export type PlacementSkillDimension = "vocabulary" | "grammar" | "listening" | "reading" | "writing" | "conversation";

export type PlacementCefrBand = "A0" | "A1" | "A2";

export type PlacementQuizQuestion = {
  id: PlacementQuizQuestionId;
  prompt: string;
  choices: PlacementQuizChoice[];
  correctChoiceId: string;
  skillDimension: PlacementSkillDimension;
  cefrBand: PlacementCefrBand;
  difficulty: 1 | 2 | 3;
};

export const MN_TO_EN_PLACEMENT_QUIZ_QUESTIONS: readonly PlacementQuizQuestion[] = [
  {
    id: "greeting_meaning",
    prompt: "`Hello` гэдэг үг ямар утгатай вэ?",
    choices: [
      { id: "hello", label: "Сайн уу" },
      { id: "goodbye", label: "Баяртай" },
      { id: "thanks", label: "Баярлалаа" },
    ],
    correctChoiceId: "hello",
    skillDimension: "vocabulary",
    cefrBand: "A0",
    difficulty: 1,
  },
  {
    id: "simple_verb",
    prompt: "`I __ from Mongolia.` өгүүлбэрт зөв үгийг сонгоно уу.",
    choices: [
      { id: "am", label: "am" },
      { id: "is", label: "is" },
      { id: "are", label: "are" },
    ],
    correctChoiceId: "am",
    skillDimension: "grammar",
    cefrBand: "A0",
    difficulty: 1,
  },
  {
    id: "daily_response",
    prompt: "`How are you?` гэсэн асуултад хамгийн зөв хариултыг сонгоно уу.",
    choices: [
      { id: "fine", label: "I'm fine, thank you." },
      { id: "name", label: "My name is Bat." },
      { id: "place", label: "I am in Ulaanbaatar." },
    ],
    correctChoiceId: "fine",
    skillDimension: "conversation",
    cefrBand: "A1",
    difficulty: 1,
  },
  {
    id: "request_meaning",
    prompt: "`I would like some water.` өгүүлбэрийн утгыг сонгоно уу.",
    choices: [
      { id: "water", label: "Би ус авмаар байна." },
      { id: "bus", label: "Би автобус хүлээж байна." },
      { id: "home", label: "Би гэртээ харьмаар байна." },
    ],
    correctChoiceId: "water",
    skillDimension: "reading",
    cefrBand: "A1",
    difficulty: 2,
  },
  {
    id: "future_plan",
    prompt: "`Tomorrow I will meet my friend.` өгүүлбэрийн хамгийн ойролцоо утгыг сонгоно уу.",
    choices: [
      { id: "tomorrow", label: "Маргааш би найзтайгаа уулзана." },
      { id: "yesterday", label: "Өчигдөр би найзтайгаа уулзсан." },
      { id: "daily", label: "Би өдөр бүр найзтайгаа уулздаг." },
    ],
    correctChoiceId: "tomorrow",
    skillDimension: "grammar",
    cefrBand: "A2",
    difficulty: 2,
  },
  {
    id: "listen_detail",
    prompt: "`The bus leaves at eight thirty.` өгүүлбэрээс ямар мэдээлэл сонсогдож байна вэ?",
    choices: [
      { id: "time", label: "Автобус 8:30-д явна." },
      { id: "place", label: "Автобус буудал дээр байна." },
      { id: "price", label: "Тасалбар найман доллар." },
    ],
    correctChoiceId: "time",
    skillDimension: "listening",
    cefrBand: "A1",
    difficulty: 2,
  },
  {
    id: "grammar_time",
    prompt: "`She studies English every evening.` өгүүлбэр ямар цаг дээр байна вэ?",
    choices: [
      { id: "present", label: "Одоо цагийн давтамж" },
      { id: "past", label: "Өнгөрсөн цаг" },
      { id: "future", label: "Ирээдүй цаг" },
    ],
    correctChoiceId: "present",
    skillDimension: "grammar",
    cefrBand: "A1",
    difficulty: 2,
  },
  {
    id: "writing_order",
    prompt: "Зөв англи өгүүлбэрийг сонгоно уу.",
    choices: [
      { id: "clear", label: "I need to call a doctor." },
      { id: "wrong_order", label: "Need I call doctor to." },
      { id: "missing", label: "I to doctor call need." },
    ],
    correctChoiceId: "clear",
    skillDimension: "writing",
    cefrBand: "A1",
    difficulty: 2,
  },
  {
    id: "conversation_intent",
    prompt: "`Could you say that again?` гэж хэзээ хэлэх вэ?",
    choices: [
      { id: "repeat", label: "Дахин хэлж өгөхийг хүсэхэд" },
      { id: "price", label: "Үнэ асуухад" },
      { id: "food", label: "Хоол захиалахад" },
    ],
    correctChoiceId: "repeat",
    skillDimension: "conversation",
    cefrBand: "A1",
    difficulty: 2,
  },
  {
    id: "reading_detail",
    prompt: "`The meeting was moved to Friday because the manager is sick.` Яагаад уулзалт Баасан руу шилжсэн бэ?",
    choices: [
      { id: "sick", label: "Менежер өвдсөн учраас" },
      { id: "holiday", label: "Амралтын өдөр учраас" },
      { id: "travel", label: "Бүгд аялалд явсан учраас" },
    ],
    correctChoiceId: "sick",
    skillDimension: "reading",
    cefrBand: "A2",
    difficulty: 3,
  },
  {
    id: "past_tense",
    prompt: "`Yesterday, I __ my friend.` Зөв үгийг сонгоно уу.",
    choices: [
      { id: "visited", label: "visited" },
      { id: "visit", label: "visit" },
      { id: "visits", label: "visits" },
    ],
    correctChoiceId: "visited",
    skillDimension: "grammar",
    cefrBand: "A2",
    difficulty: 3,
  },
  {
    id: "a2_problem",
    prompt: "`My train is delayed, so I will arrive late.` өгүүлбэрийн зөв утгыг сонгоно уу.",
    choices: [
      { id: "late", label: "Галт тэрэг саатсан тул би оройтож очно." },
      { id: "early", label: "Би эрт очих тул галт тэргээ хүлээнэ." },
      { id: "cancel", label: "Галт тэрэг цуцлагдсан тул би явахгүй." },
    ],
    correctChoiceId: "late",
    skillDimension: "reading",
    cefrBand: "A2",
    difficulty: 3,
  },
] as const;

export const EN_TO_MN_PLACEMENT_QUIZ_QUESTIONS: readonly PlacementQuizQuestion[] = [
  {
    id: "greeting_meaning",
    prompt: "What does `Сайн уу` mean?",
    choices: [
      { id: "hello", label: "Hello" },
      { id: "goodbye", label: "Goodbye" },
      { id: "thanks", label: "Thank you" },
    ],
    correctChoiceId: "hello",
    skillDimension: "vocabulary",
    cefrBand: "A0",
    difficulty: 1,
  },
  {
    id: "simple_verb",
    prompt: "Which word means `I` in Mongolian?",
    choices: [
      { id: "bi", label: "Би" },
      { id: "chi", label: "Чи" },
      { id: "bid", label: "Бид" },
    ],
    correctChoiceId: "bi",
    skillDimension: "vocabulary",
    cefrBand: "A0",
    difficulty: 1,
  },
  {
    id: "daily_response",
    prompt: "Which answer means `I am fine`?",
    choices: [
      { id: "fine", label: "Би сайн" },
      { id: "name", label: "Миний нэр Бат" },
      { id: "place", label: "Би Улаанбаатарт байна" },
    ],
    correctChoiceId: "fine",
    skillDimension: "conversation",
    cefrBand: "A1",
    difficulty: 1,
  },
  {
    id: "request_meaning",
    prompt: "What does `ус` mean?",
    choices: [
      { id: "water", label: "Water" },
      { id: "bus", label: "Bus" },
      { id: "home", label: "Home" },
    ],
    correctChoiceId: "water",
    skillDimension: "vocabulary",
    cefrBand: "A1",
    difficulty: 2,
  },
  {
    id: "future_plan",
    prompt: "Which phrase means `tomorrow`?",
    choices: [
      { id: "tomorrow", label: "Маргааш" },
      { id: "yesterday", label: "Өчигдөр" },
      { id: "daily", label: "Өдөр бүр" },
    ],
    correctChoiceId: "tomorrow",
    skillDimension: "reading",
    cefrBand: "A1",
    difficulty: 2,
  },
] as const;

export const PLACEMENT_QUIZ_QUESTIONS = MN_TO_EN_PLACEMENT_QUIZ_QUESTIONS;

export const getPlacementQuizQuestions = (
  learningDirectionId: LearningDirectionId
): readonly PlacementQuizQuestion[] => {
  return learningDirectionId === "en_to_mn"
    ? EN_TO_MN_PLACEMENT_QUIZ_QUESTIONS
    : MN_TO_EN_PLACEMENT_QUIZ_QUESTIONS;
};

const adaptiveQuestionCountBySelfAssessment: Record<EnglishSelfAssessmentValue, number> = {
  complete_beginner: 0,
  basic_phrases: 8,
  short_conversations: 10,
  familiar_topics: 12,
};

export const getAdaptivePlacementQuizQuestions = ({
  learningDirectionId,
  selfAssessment,
}: {
  learningDirectionId: LearningDirectionId;
  selfAssessment: EnglishSelfAssessmentValue;
}): readonly PlacementQuizQuestion[] => {
  if (learningDirectionId === "en_to_mn") {
    return EN_TO_MN_PLACEMENT_QUIZ_QUESTIONS;
  }

  return MN_TO_EN_PLACEMENT_QUIZ_QUESTIONS.slice(0, adaptiveQuestionCountBySelfAssessment[selfAssessment]);
};

export const scoreAdaptivePlacementQuestions = (
  questions: readonly PlacementQuizQuestion[],
  answers: Record<string, string>
) => {
  const skillTotals: Partial<Record<PlacementSkillDimension, { correct: number; total: number }>> = {};
  let quizScore = 0;

  for (const question of questions) {
    const current = skillTotals[question.skillDimension] ?? { correct: 0, total: 0 };
    const isCorrect = answers[question.id] === question.correctChoiceId;
    skillTotals[question.skillDimension] = {
      correct: current.correct + (isCorrect ? 1 : 0),
      total: current.total + 1,
    };
    quizScore += isCorrect ? question.difficulty : 0;
  }

  return {
    quizScore,
    answeredQuestionIds: questions.map((question) => question.id),
    skillBands: Object.fromEntries(
      Object.entries(skillTotals).map(([skill, total]) => {
        const accuracy = total.total === 0 ? 0 : total.correct / total.total;
        return [skill, accuracy >= 0.8 ? "A2" : accuracy >= 0.5 ? "A1" : "A0"];
      })
    ) as Partial<Record<PlacementSkillDimension, PlacementCefrBand>>,
    confidence: Math.min(0.95, 0.5 + questions.length * 0.035),
  };
};
