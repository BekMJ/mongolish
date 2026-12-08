import AsyncStorage from "@react-native-async-storage/async-storage";
import React from "react";
import renderer, { act } from "react-test-renderer";
import * as SecureStore from "expo-secure-store";
import {
  persistMistakeEvent,
  readMistakeLedger,
} from "../features/personalization/storage/mistakeLedgerStorage";
import {
  buildSpeakingAttemptId,
  persistSpeakingAttemptEvent,
} from "../features/speaking/storage/speakingAttemptStorage";
import {
  SessionProvider,
  useSession,
} from "../features/session/providers/SessionProvider";
import {
  persistGuestSession,
} from "../features/session/storage/sessionStorage";
import type { AuthSession } from "../features/session/state/sessionMachine";
import {
  readAccountSyncState,
} from "../features/sync/storage/syncStateStorage";
import { resetSyncAdapterForTests } from "../features/sync/adapters/syncAdapter";

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

const mockedAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const mockedSecureStore = SecureStore as jest.Mocked<typeof SecureStore>;

type SessionContextSnapshot = ReturnType<typeof useSession>;

const Probe = ({
  onChange,
}: {
  onChange: (session: SessionContextSnapshot) => void;
}) => {
  const session = useSession();

  React.useEffect(() => {
    onChange(session);
  }, [onChange, session]);

  return null;
};

const buildAuthSession = (userId: string): AuthSession => ({
  accessToken: `access-${userId}`,
  refreshToken: `refresh-${userId}`,
  userId,
  email: `${userId}@example.com`,
  issuedAt: "2026-04-08T12:00:00.000Z",
  expiresAt: null,
});

const wireAsyncStorage = () => {
  const store = new Map<string, string>();

  mockedAsyncStorage.getItem.mockImplementation(async (key: string) => store.get(key) ?? null);
  mockedAsyncStorage.setItem.mockImplementation(async (key: string, value: string) => {
    store.set(key, value);
  });
  mockedAsyncStorage.removeItem.mockImplementation(async (key: string) => {
    store.delete(key);
  });
  mockedAsyncStorage.clear.mockImplementation(async () => {
    store.clear();
  });
  mockedAsyncStorage.getAllKeys.mockImplementation(async () => Array.from(store.keys()));
  mockedAsyncStorage.multiGet.mockImplementation(async (keys: readonly string[]) => {
    return keys.map((key) => [key, store.get(key) ?? null]);
  });
  mockedAsyncStorage.multiSet.mockImplementation(async (entries: readonly (readonly [string, string])[]) => {
    entries.forEach(([key, value]) => {
      store.set(key, value);
    });
  });
  mockedAsyncStorage.multiRemove.mockImplementation(async (keys: readonly string[]) => {
    keys.forEach((key) => {
      store.delete(key);
    });
  });
};

const wireSecureStore = () => {
  const store = new Map<string, string>();

  mockedSecureStore.getItemAsync.mockImplementation(async (key: string) => store.get(key) ?? null);
  mockedSecureStore.setItemAsync.mockImplementation(async (key: string, value: string) => {
    store.set(key, value);
  });
  mockedSecureStore.deleteItemAsync.mockImplementation(async (key: string) => {
    store.delete(key);
  });
};

const flushBootstrap = async () => {
  for (let index = 0; index < 4; index += 1) {
    await act(async () => {
      await Promise.resolve();
    });
  }
};

const renderSessionProvider = async () => {
  let currentSession: SessionContextSnapshot | null = null;
  let tree!: renderer.ReactTestRenderer;

  await act(async () => {
    tree = renderer.create(
      React.createElement(
        SessionProvider,
        null,
        React.createElement(Probe, {
          onChange: (session) => {
            currentSession = session;
          },
        })
      )
    );
  });

  await flushBootstrap();

  return {
    tree,
    getSession: () => {
      if (!currentSession) {
        throw new Error("Session probe did not receive provider state.");
      }

      return currentSession;
    },
  };
};

describe("SYNC-03 guest personalization continuity", () => {
  const originalSyncMode = process.env.EXPO_PUBLIC_SYNC_MODE;

  beforeEach(() => {
    jest.clearAllMocks();
    wireAsyncStorage();
    wireSecureStore();
    process.env.EXPO_PUBLIC_SYNC_MODE = "mock";
    resetSyncAdapterForTests();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    resetSyncAdapterForTests();
    process.env.EXPO_PUBLIC_SYNC_MODE = originalSyncMode;
  });

  it("links guest-only personalization history into the signed-in account", async () => {
    await persistGuestSession("guest-personalized", true);
    await persistMistakeEvent(
      {
        eventId: "mistake-1",
        lessonId: "lesson-greetings-hello",
        exerciseType: "multiple_choice",
        hintKey: "feedback.explanations.selection.wrongChoice",
      },
      undefined,
      "2026-04-08T12:05:00.000Z"
    );
    await persistSpeakingAttemptEvent(
      {
        attemptId: buildSpeakingAttemptId("lesson-greetings-hello", "speak-1", 1),
        lessonId: "lesson-greetings-hello",
        promptId: "prompt-1",
        exerciseId: "speak-1",
        attempt: 1,
        status: "recorded",
        band: "needs_work",
        hintCategory: "clarity",
        reliability: "medium",
        source: "heuristic",
        numericScore: 42,
        hintPolicyKey: "speaking.hints.clarity",
        recordingUri: null,
        durationMs: 1300,
      },
      undefined,
      "2026-04-08T12:06:00.000Z"
    );

    const { tree, getSession } = await renderSessionProvider();

    await act(async () => {
      await getSession().signIn(buildAuthSession("user-personalized"));
    });

    const accountState = await readAccountSyncState("user-personalized");
    const mistakeLedger = await readMistakeLedger();

    expect(accountState.linkedGuestIds).toEqual(["guest-personalized"]);
    expect(accountState.revision).toBe("mock-sync-rev-1");
    expect(accountState.personalization.lessons["lesson-greetings-hello"]).toMatchObject({
      lessonId: "lesson-greetings-hello",
      totalMistakes: 1,
      needsWorkSpeakingAttempts: 1,
      recentHintKeys: ["feedback.explanations.selection.wrongChoice"],
    });
    expect(mistakeLedger["lesson-greetings-hello"]?.totalMistakes).toBe(1);

    act(() => {
      tree.unmount();
    });
  });
});
