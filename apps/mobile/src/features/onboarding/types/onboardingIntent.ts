import { z } from "zod";

export const ONBOARDING_INTENT_VALUES = [
  "travel",
  "work_tech",
  "school_exams",
  "daily_conversation",
  "entertainment",
] as const;

export const onboardingIntentValueSchema = z.enum(ONBOARDING_INTENT_VALUES);

export type OnboardingIntentValue = z.infer<typeof onboardingIntentValueSchema>;

export const onboardingIntentPayloadSchema = z
  .object({
    selected_intents: z.array(onboardingIntentValueSchema),
    intent_skipped: z.boolean(),
    captured_at: z.string().datetime({ offset: true }),
  })
  .superRefine((value, context) => {
    if (value.intent_skipped && value.selected_intents.length > 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Skipped intent payload must not include selected intents.",
      });
    }

    if (!value.intent_skipped && value.selected_intents.length === 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Selected intent payload must include one or more intents.",
      });
    }
  });

export type OnboardingIntentPayload = z.infer<typeof onboardingIntentPayloadSchema>;

export const ONBOARDING_INTENT_STORAGE_KEY = "@nomadlingo/onboarding-intent";
