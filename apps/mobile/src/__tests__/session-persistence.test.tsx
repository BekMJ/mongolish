import { sessionReducer, initialSessionState } from "../features/session/state/sessionMachine";
import {
  clearAuthenticatedSession,
  persistAuthenticatedSession,
  persistGuestSession,
  readPersistedSession,
  SessionSecureStorage,
} from "../features/session/storage/sessionStorage";
import { toBootstrapEvent } from "../features/session/hooks/useSessionBootstrap";

const createMemoryStorage = (): SessionSecureStorage => {
  const store = new Map<string, string>();

  return {
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
};

describe("ACCS-03 session persistence contracts", () => {
  it("rehydrates an authenticated session snapshot after persistence", async () => {
    const storage = createMemoryStorage();
    await persistGuestSession("guest-seed", true, storage);
    await persistAuthenticatedSession(
      {
        accessToken: "token-a",
        refreshToken: "token-r",
        userId: "user-1",
        email: "user@example.com",
        issuedAt: new Date().toISOString(),
        expiresAt: null,
      },
      storage
    );

    const persisted = await readPersistedSession(storage);
    const bootstrapEvent = toBootstrapEvent(persisted);
    const nextState = sessionReducer(initialSessionState, bootstrapEvent);

    expect(nextState.status).toBe("authenticated");
    expect(nextState.authSession?.email).toBe("user@example.com");
    expect(nextState.guestId).toBe("guest-seed");
    expect(nextState.onboardingCompleted).toBe(true);
  });

  it("preserves incomplete onboarding when a new account signs in before choosing a path", async () => {
    const storage = createMemoryStorage();
    await persistAuthenticatedSession(
      {
        accessToken: "token-new",
        refreshToken: "token-r",
        userId: "user-new",
        email: "new@example.com",
        issuedAt: new Date().toISOString(),
        expiresAt: null,
      },
      false,
      storage
    );

    const persisted = await readPersistedSession(storage);
    const bootstrapEvent = toBootstrapEvent(persisted);
    const nextState = sessionReducer(initialSessionState, bootstrapEvent);

    expect(nextState.status).toBe("authenticated");
    expect(nextState.onboardingCompleted).toBe(false);
  });

  it("falls back to guest mode when authenticated session is cleared", async () => {
    const storage = createMemoryStorage();
    await persistGuestSession("guest-fallback", true, storage);
    await persistAuthenticatedSession(
      {
        accessToken: "token-b",
        refreshToken: "token-r",
        userId: "user-2",
        email: "second@example.com",
        issuedAt: new Date().toISOString(),
        expiresAt: null,
      },
      storage
    );

    await clearAuthenticatedSession("guest-fallback", storage);
    const persisted = await readPersistedSession(storage);
    const bootstrapEvent = toBootstrapEvent(persisted);
    const nextState = sessionReducer(initialSessionState, bootstrapEvent);

    expect(nextState.status).toBe("guest");
    expect(nextState.authSession).toBeNull();
    expect(nextState.guestId).toBe("guest-fallback");
    expect(nextState.onboardingCompleted).toBe(true);
  });
});
