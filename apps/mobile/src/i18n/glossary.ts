export const PHASE_ONE_GLOSSARY_KEYS = {
  lesson: "glossary.lesson",
  unit: "glossary.unit",
  streak: "glossary.streak",
  goal: "glossary.goal",
} as const;

export type GlossaryKey = (typeof PHASE_ONE_GLOSSARY_KEYS)[keyof typeof PHASE_ONE_GLOSSARY_KEYS];

export const PHASE_ONE_GLOSSARY_TERM_KEYS: readonly GlossaryKey[] = [
  PHASE_ONE_GLOSSARY_KEYS.lesson,
  PHASE_ONE_GLOSSARY_KEYS.unit,
  PHASE_ONE_GLOSSARY_KEYS.streak,
  PHASE_ONE_GLOSSARY_KEYS.goal,
];

export const PHASE_ONE_SHELL_KEYS = [
  "shell.routes.loading",
  "shell.routes.onboarding",
  "shell.routes.auth",
  "shell.routes.home",
  "shell.content.loading",
  "shell.content.onboarding",
  "shell.content.auth",
  "shell.content.home",
] as const;

export const PHASE_ONE_ONBOARDING_KEYS = [
  "welcome.navTitle",
  "welcome.title",
  "welcome.subtitle",
  "welcome.context",
  "welcome.primaryCta",
  "purpose.navTitle",
  "purpose.title",
  "purpose.subtitle",
  "purpose.hint",
  "purpose.continueCta",
  "purpose.skipCta",
  "purpose.persistError",
  "purpose.options.travel.label",
  "purpose.options.travel.description",
  "purpose.options.work_tech.label",
  "purpose.options.work_tech.description",
  "purpose.options.school_exams.label",
  "purpose.options.school_exams.description",
  "purpose.options.daily_conversation.label",
  "purpose.options.daily_conversation.description",
  "purpose.options.entertainment.label",
  "purpose.options.entertainment.description",
  "complete.navTitle",
  "complete.title",
  "complete.subtitle",
  "complete.selectedSummary_one",
  "complete.selectedSummary_other",
  "complete.skippedSummary",
  "complete.fallbackSummary",
  "complete.primaryCta",
] as const;
