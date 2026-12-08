import { z } from "zod";

const authCredentialsSchema = z
  .object({
    email: z.string(),
    password: z.string(),
  })
  .superRefine((value, context) => {
    const normalizedEmail = value.email.trim();

    if (!normalizedEmail) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "validation.emailRequired",
      });
    } else if (!z.string().email().safeParse(normalizedEmail).success) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "validation.emailInvalid",
      });
    }

    if (!value.password) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["password"],
        message: "validation.passwordRequired",
      });
    } else if (value.password.length < 8) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["password"],
        message: "validation.passwordTooShort",
      });
    }
  })
  .transform((value) => ({
    email: value.email.trim().toLowerCase(),
    password: value.password,
  }));

export type AuthCredentials = z.infer<typeof authCredentialsSchema>;
export type AuthValidationErrors = Partial<Record<keyof AuthCredentials, string>>;

export type AuthValidationResult =
  | {
      success: true;
      data: AuthCredentials;
      errors: AuthValidationErrors;
    }
  | {
      success: false;
      data: null;
      errors: AuthValidationErrors;
    };

export const validateAuthCredentials = (input: {
  email: string;
  password: string;
}): AuthValidationResult => {
  const parsed = authCredentialsSchema.safeParse(input);

  if (parsed.success) {
    return {
      success: true,
      data: parsed.data,
      errors: {},
    };
  }

  const errors: AuthValidationErrors = {};

  for (const issue of parsed.error.issues) {
    const field = issue.path[0];

    if (field === "email" || field === "password") {
      if (!errors[field]) {
        errors[field] = issue.message;
      }
    }
  }

  return {
    success: false,
    data: null,
    errors,
  };
};
