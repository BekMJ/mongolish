export const AUTH_ERROR_CODES = [
  "EMAIL_IN_USE",
  "INVALID_CREDENTIALS",
  "PROVIDER_UNAVAILABLE",
  "NETWORK_ERROR",
  "UNKNOWN",
] as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[number];

export class AuthAdapterError extends Error {
  code: AuthErrorCode;

  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = "AuthAdapterError";
  }
}

const AUTH_ERROR_KEY_MAP: Record<AuthErrorCode, string> = {
  EMAIL_IN_USE: "errors.emailInUse",
  INVALID_CREDENTIALS: "errors.invalidCredentials",
  PROVIDER_UNAVAILABLE: "errors.providerUnavailable",
  NETWORK_ERROR: "errors.network",
  UNKNOWN: "errors.unknown",
};

const EXTERNAL_CODE_MAP: Record<string, AuthErrorCode> = {
  EMAIL_EXISTS: "EMAIL_IN_USE",
  USER_ALREADY_EXISTS: "EMAIL_IN_USE",
  INVALID_PASSWORD: "INVALID_CREDENTIALS",
  INVALID_LOGIN: "INVALID_CREDENTIALS",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  UNAUTHORIZED: "INVALID_CREDENTIALS",
  NOT_CONFIGURED: "PROVIDER_UNAVAILABLE",
  PROVIDER_UNAVAILABLE: "PROVIDER_UNAVAILABLE",
  NETWORK_ERROR: "NETWORK_ERROR",
};

const normalizeToCode = (value: unknown): AuthErrorCode | null => {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().toUpperCase().replaceAll(" ", "_");
  return EXTERNAL_CODE_MAP[normalized] ?? null;
};

export const mapAuthErrorToKey = (error: unknown): string => {
  if (error instanceof AuthAdapterError) {
    return AUTH_ERROR_KEY_MAP[error.code];
  }

  if (typeof error === "object" && error !== null) {
    const source = error as { code?: unknown; status?: unknown; name?: unknown };

    const codeFromPayload =
      normalizeToCode(source.code) ?? normalizeToCode(source.name) ?? normalizeToCode(source.status);

    if (codeFromPayload) {
      return AUTH_ERROR_KEY_MAP[codeFromPayload];
    }
  }

  return AUTH_ERROR_KEY_MAP.UNKNOWN;
};
