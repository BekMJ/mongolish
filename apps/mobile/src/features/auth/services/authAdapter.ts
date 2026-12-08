import type { AuthSession } from "../../session/state/sessionMachine";
import {
  createSupabasePublicHeaders,
  mapSupabasePayloadToAuthSession,
  type SupabaseAuthPayload,
} from "../../session/services/supabaseSession";
import { AuthCredentials } from "../schemas/authSchema";
import { AuthAdapterError } from "./authErrorMap";

export type AuthAdapter = {
  signUp: (credentials: AuthCredentials) => Promise<AuthSession>;
  signIn: (credentials: AuthCredentials) => Promise<AuthSession>;
};

export type AuthAdapterMode = "mock" | "managed";

type MockAccount = {
  id: string;
  email: string;
  password: string;
};

type ManagedAuthConfig = {
  baseUrl: string;
  apiKey: string;
};

type CreateAuthAdapterOptions = {
  mode?: AuthAdapterMode;
  managedConfig?: Partial<ManagedAuthConfig>;
  seedAccounts?: MockAccount[];
};

const buildMockSession = (account: MockAccount): AuthSession => {
  const now = new Date().toISOString();

  return {
    accessToken: `mock_access_${account.id}`,
    refreshToken: `mock_refresh_${account.id}`,
    userId: account.id,
    email: account.email,
    issuedAt: now,
    expiresAt: null,
  };
};

const createMockAuthAdapter = (seedAccounts: MockAccount[] = []): AuthAdapter => {
  const accounts = new Map<string, MockAccount>();
  let sequence = seedAccounts.length;

  for (const seed of seedAccounts) {
    accounts.set(seed.email, seed);
  }

  return {
    async signUp(credentials) {
      if (accounts.has(credentials.email)) {
        throw new AuthAdapterError(
          "EMAIL_IN_USE",
          "This email is already registered in the mock adapter."
        );
      }

      sequence += 1;
      const account: MockAccount = {
        id: `mock-user-${sequence}`,
        email: credentials.email,
        password: credentials.password,
      };

      accounts.set(account.email, account);
      return buildMockSession(account);
    },
    async signIn(credentials) {
      const account = accounts.get(credentials.email);

      if (!account || account.password !== credentials.password) {
        throw new AuthAdapterError(
          "INVALID_CREDENTIALS",
          "Invalid email or password in mock adapter."
        );
      }

      return buildMockSession(account);
    },
  };
};

const createManagedAuthAdapter = (config: ManagedAuthConfig): AuthAdapter => {
  const buildEndpoint = (endpoint: "signup" | "signin"): string => {
    const baseUrl = config.baseUrl.replace(/\/$/, "");

    if (endpoint === "signup") {
      return `${baseUrl}/auth/v1/signup`;
    }

    return `${baseUrl}/auth/v1/token?grant_type=password`;
  };

  const requestSession = async (
    endpoint: "signup" | "signin",
    credentials: AuthCredentials
  ): Promise<AuthSession> => {
    try {
      const response = await fetch(buildEndpoint(endpoint), {
        method: "POST",
        headers: createSupabasePublicHeaders(config),
        body: JSON.stringify(credentials),
      });

      const payload = (await response.json().catch(() => null)) as SupabaseAuthPayload | null;

      if (!response.ok) {
        const normalizedCode =
          payload?.error_code?.toUpperCase() ?? payload?.code?.toUpperCase() ?? "";
        const message = `${payload?.message ?? ""} ${payload?.msg ?? ""}`.toUpperCase();

        if (
          normalizedCode === "EMAIL_EXISTS" ||
          normalizedCode === "USER_ALREADY_EXISTS" ||
          message.includes("ALREADY REGISTERED")
        ) {
          throw new AuthAdapterError("EMAIL_IN_USE", "Managed provider rejected duplicate email.");
        }

        if (
          normalizedCode === "INVALID_CREDENTIALS" ||
          normalizedCode === "INVALID_LOGIN" ||
          response.status === 401 ||
          response.status === 403 ||
          (endpoint === "signin" && response.status === 400)
        ) {
          throw new AuthAdapterError("INVALID_CREDENTIALS", "Managed provider rejected credentials.");
        }

        if (response.status >= 500) {
          throw new AuthAdapterError(
            "NETWORK_ERROR",
            "Managed provider returned a server error while authenticating."
          );
        }

        throw new AuthAdapterError(
          "PROVIDER_UNAVAILABLE",
          "Managed provider could not process the authentication request."
        );
      }

      const session = mapSupabasePayloadToAuthSession(payload);

      if (!session) {
        throw new AuthAdapterError(
          "PROVIDER_UNAVAILABLE",
          endpoint === "signup"
            ? "Managed provider signup did not return a session. Disable email confirmation in Supabase for local mobile validation."
            : "Managed provider response is missing required session fields."
        );
      }

      return session;
    } catch (error) {
      if (error instanceof AuthAdapterError) {
        throw error;
      }

      throw new AuthAdapterError(
        "NETWORK_ERROR",
        "Managed provider authentication failed due to a network issue."
      );
    }
  };

  return {
    signUp: (credentials) => requestSession("signup", credentials),
    signIn: (credentials) => requestSession("signin", credentials),
  };
};

const resolveManagedConfig = (
  customConfig?: Partial<ManagedAuthConfig>
): ManagedAuthConfig | null => {
  const baseUrl = customConfig?.baseUrl ?? process.env.EXPO_PUBLIC_AUTH_BASE_URL ?? "";
  const apiKey = customConfig?.apiKey ?? process.env.EXPO_PUBLIC_AUTH_API_KEY ?? "";

  if (!baseUrl || !apiKey) {
    return null;
  }

  return {
    baseUrl,
    apiKey,
  };
};

export const resolveAuthMode = (
  managedConfig: ManagedAuthConfig | null,
  explicitMode?: AuthAdapterMode
): AuthAdapterMode => {
  if (explicitMode) {
    return explicitMode;
  }

  const envMode = process.env.EXPO_PUBLIC_AUTH_MODE?.toLowerCase();

  if (envMode === "managed") {
    return "managed";
  }

  if (envMode === "mock") {
    return "mock";
  }

  return managedConfig ? "managed" : "mock";
};

let adapterSingleton: AuthAdapter | null = null;

export const createAuthAdapter = (options: CreateAuthAdapterOptions = {}): AuthAdapter => {
  const managedConfig = resolveManagedConfig(options.managedConfig);
  const mode = resolveAuthMode(managedConfig, options.mode);

  if (mode === "managed") {
    if (!managedConfig) {
      throw new AuthAdapterError(
        "PROVIDER_UNAVAILABLE",
        "Managed auth mode requires EXPO_PUBLIC_AUTH_BASE_URL and EXPO_PUBLIC_AUTH_API_KEY."
      );
    }

    return createManagedAuthAdapter(managedConfig);
  }

  return createMockAuthAdapter(options.seedAccounts);
};

export const getAuthAdapter = (): AuthAdapter => {
  if (!adapterSingleton) {
    adapterSingleton = createAuthAdapter();
  }

  return adapterSingleton;
};

export const resetAuthAdapterForTests = (): void => {
  adapterSingleton = null;
};
