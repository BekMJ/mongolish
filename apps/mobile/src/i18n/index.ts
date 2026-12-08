import { getLocales } from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import enAccount from "./locales/en/account.json";
import enAuth from "./locales/en/auth.json";
import enCommon from "./locales/en/common.json";
import enCurriculum from "./locales/en/curriculum.json";
import enFeedback from "./locales/en/feedback.json";
import enLesson from "./locales/en/lesson.json";
import enOnboarding from "./locales/en/onboarding.json";
import enProgress from "./locales/en/progress.json";
import mnAccount from "./locales/mn/account.json";
import mnAuth from "./locales/mn/auth.json";
import mnCommon from "./locales/mn/common.json";
import mnCurriculum from "./locales/mn/curriculum.json";
import mnFeedback from "./locales/mn/feedback.json";
import mnLesson from "./locales/mn/lesson.json";
import mnOnboarding from "./locales/mn/onboarding.json";
import mnProgress from "./locales/mn/progress.json";
import { englishExpansionLocaleResources } from "../features/curriculum/content/englishCourseExpansion";

const DEFAULT_LANGUAGE = "mn";
const SUPPORTED_LANGUAGES = ["mn", "en"] as const;

const resolveRuntimeLanguage = (): string => {
  const locale = getLocales()[0];
  const code = locale?.languageCode?.toLowerCase();

  if (code && SUPPORTED_LANGUAGES.includes(code as (typeof SUPPORTED_LANGUAGES)[number])) {
    return code;
  }

  return DEFAULT_LANGUAGE;
};

export const initializeI18n = async (): Promise<void> => {
  if (i18n.isInitialized) {
    return;
  }

  await i18n.use(initReactI18next).init({
    resources: {
      mn: {
        common: mnCommon,
        account: mnAccount,
        onboarding: mnOnboarding,
        auth: mnAuth,
        curriculum: {
          ...mnCurriculum,
          ...englishExpansionLocaleResources.mn.curriculum,
        },
        lesson: {
          ...mnLesson,
          ...englishExpansionLocaleResources.mn.lesson,
        },
        feedback: mnFeedback,
        progress: mnProgress,
      },
      en: {
        common: enCommon,
        account: enAccount,
        onboarding: enOnboarding,
        auth: enAuth,
        curriculum: {
          ...enCurriculum,
          ...englishExpansionLocaleResources.en.curriculum,
        },
        lesson: {
          ...enLesson,
          ...englishExpansionLocaleResources.en.lesson,
        },
        feedback: enFeedback,
        progress: enProgress,
      },
    },
    lng: resolveRuntimeLanguage() || DEFAULT_LANGUAGE,
    fallbackLng: DEFAULT_LANGUAGE,
    defaultNS: "common",
    ns: ["common", "account", "onboarding", "auth", "curriculum", "lesson", "feedback", "progress"],
    interpolation: {
      escapeValue: false,
    },
    returnNull: false,
  });
};

export { i18n };
