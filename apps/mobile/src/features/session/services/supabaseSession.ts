import type { AuthSession } from "../state/sessionMachine";
import {
  persistAuthenticatedSession,
  readPersistedSession,
} from "../storage/sessionStorage";

export type SupabaseManagedConfig = {
  baseUrl: string;
  apiKey: string;
};

export type SupabaseAuthPayload = {
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
  expires_in?: number;
  user?: {
    id?: string;
    email?: string;
  };
  code?: string;
  error_code?: string;
  msg?: string;
  message?: string;
  error_description?: string;
};

export type SupabaseSessionErrorCode =
  | "UNAUTHORIZED"
  | "NETWORK_ERROR"
  | "PROVIDER_UNAVAILABLE";

export class SupabaseSessionError extends Error {
  readonly code: SupabaseSessionErrorCode;

  constructor(code: SupabaseSessionErrorCode, message: string) {
    super(message);
    this.name = "SupabaseSessionError";
    this.code = code;
  }
}

const SESSION_REFRESH_LEEWAY_MS = 60_000;

const trimBaseUrl = (baseUrl: string): string => {
  return baseUrl.replace(/\/$/, "");
};

const normalizeExpiresAt = (
  payload: Pick<SupabaseAuthPayload, "expires_at" | "expires_in">,
  issuedAtMs: number
): string | null => {
  if (typeof payload.expires_at === "number" && Number.isFinite(payload.expires_at)) {
    return new Date(payload.expires_at * 1000).toISOString();
  }

  if (typeof payload.expires_in === "number" && Number.isFinite(payload.expires_in)) {
    return new Date(issuedAtMs + payload.expires_in * 1000).toISOString();
  }

  return null;
};

export const createSupabasePublicHeaders = (
  config: SupabaseManagedConfig
): Record<string, string> => {
  return {
    apikey: config.apiKey,
    "content-type": "application/json",
  };
};

export const mapSupabasePayloadToAuthSession = (
  payload: SupabaseAuthPayload | null,
  issuedAt = new Date()
): AuthSession | null => {
  if (
    !payload?.access_token ||
    !payload.refresh_token ||
    !payload.user?.id ||
    !payload.user.email
  ) {
    return null;
  }

  return {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token,
    userId: payload.user.id,
    email: payload.user.email,
    issuedAt: issuedAt.toISOString(),
    expiresAt: normalizeExpiresAt(payload, issuedAt.getTime()),
  };
};

const isSessionExpiring = (session: AuthSession): boolean => {
  if (!session.expiresAt) {
    return false;
  }

  const expiresAtMs = Date.parse(session.expiresAt);

  if (Number.isNaN(expiresAtMs)) {
    return true;
  }

  return expiresAtMs - Date.now() <= SESSION_REFRESH_LEEWAY_MS;
};

const refreshSupabaseSession = async (
  config: SupabaseManagedConfig,
  refreshToken: string
): Promise<AuthSession> => {
  try {
    const response = await fetch(
      `${trimBaseUrl(config.baseUrl)}/auth/v1/token?grant_type=refresh_token`,
      {
        method: "POST",
        headers: createSupabasePublicHeaders(config),
        body: JSON.stringify({
          refresh_token: refreshToken,
        }),
      }
    );
    const payload = (await response.json().catch(() => null)) as SupabaseAuthPayload | null;

    if (!response.ok) {
      const errorCode = payload?.error_code?.toUpperCase() ?? payload?.code?.toUpperCase() ?? "";

      if (
        response.status === 401 ||
        response.status === 403 ||
        errorCode === "BAD_JWT" ||
        errorCode === "SESSION_EXPIRED" ||
        errorCode === "INVALID_REFRESH_TOKEN" ||
        errorCode === "REFRESH_TOKEN_NOT_FOUND"
      ) {
        throw new SupabaseSessionError(
          "UNAUTHORIZED",
          "Supabase rejected the stored refresh token."
        );
      }

      if (response.status >= 500) {
        throw new SupabaseSessionError(
          "NETWORK_ERROR",
          "Supabase failed while refreshing the mobile session."
        );
      }

      throw new SupabaseSessionError(
        "PROVIDER_UNAVAILABLE",
        "Supabase could not refresh the mobile session."
      );
    }

    const nextSession = mapSupabasePayloadToAuthSession(payload);

    if (!nextSession) {
      throw new SupabaseSessionError(
        "PROVIDER_UNAVAILABLE",
        "Supabase refresh response is missing required session fields."
      );
    }

    const nextRecord = await persistAuthenticatedSession(nextSession);

    if (!nextRecord.auth) {
      throw new SupabaseSessionError(
        "PROVIDER_UNAVAILABLE",
        "Supabase refresh could not be persisted locally."
      );
    }

    return nextRecord.auth;
  } catch (error) {
    if (error instanceof SupabaseSessionError) {
      throw error;
    }

    throw new SupabaseSessionError(
      "NETWORK_ERROR",
      "Supabase session refresh failed due to a network issue."
    );
  }
};

export const getSupabaseAuthenticatedSession = async (
  config: SupabaseManagedConfig,
  userId: string
): Promise<AuthSession> => {
  const persistedSession = await readPersistedSession();
  const authSession = persistedSession?.auth;

  if (!authSession || authSession.userId !== userId) {
    throw new SupabaseSessionError(
      "UNAUTHORIZED",
      "Managed sync requires a persisted authenticated session for this user."
    );
  }

  if (!isSessionExpiring(authSession)) {
    return authSession;
  }

  return refreshSupabaseSession(config, authSession.refreshToken);
};

export const createSupabaseAuthenticatedHeaders = async (
  config: SupabaseManagedConfig,
  userId: string
): Promise<Record<string, string>> => {
  const session = await getSupabaseAuthenticatedSession(config, userId);

  return {
    ...createSupabasePublicHeaders(config),
    authorization: `Bearer ${session.accessToken}`,
  };
};
