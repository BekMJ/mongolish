import {
  clearPersistedOnboardingIntent,
  persistSelectedIntents,
  persistSkippedIntent,
  readPersistedOnboardingIntent,
  OnboardingIntentStorage,
} from "../features/onboarding/state/onboardingIntentStore";
import { ONBOARDING_INTENT_STORAGE_KEY } from "../features/onboarding/types/onboardingIntent";

type InMemoryStorage = OnboardingIntentStorage & {
  snapshot: () => Record<string, string>;
};

const createStorage = (): InMemoryStorage => {
  const store: Record<string, string> = {};

  return {
    getItem: jest.fn(async (key: string) => store[key] ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: jest.fn(async (key: string) => {
      delete store[key];
    }),
    snapshot: () => ({ ...store }),
  };
};

describe("INTN-01 onboarding intent persistence", () => {
  const fixedTimestamp = "2026-03-05T12:00:00.000Z";

  it("persists a single selected intent with required payload shape", async () => {
    const storage = createStorage();

    const payload = await persistSelectedIntents(["travel"], storage, fixedTimestamp);

    expect(payload).toEqual({
      selected_intents: ["travel"],
      intent_skipped: false,
      captured_at: fixedTimestamp,
    });
    expect(JSON.parse(storage.snapshot()[ONBOARDING_INTENT_STORAGE_KEY])).toEqual(payload);
  });

  it("persists multiple selected intents as enum-backed unique values", async () => {
    const storage = createStorage();

    const payload = await persistSelectedIntents(
      ["travel", "work_tech", "travel", "daily_conversation"],
      storage,
      fixedTimestamp
    );

    expect(payload).toEqual({
      selected_intents: ["travel", "work_tech", "daily_conversation"],
      intent_skipped: false,
      captured_at: fixedTimestamp,
    });
  });

  it("persists skip semantics with explicit intent_skipped state", async () => {
    const storage = createStorage();

    const payload = await persistSkippedIntent(storage, fixedTimestamp);
    const persisted = await readPersistedOnboardingIntent(storage);

    expect(payload).toEqual({
      selected_intents: [],
      intent_skipped: true,
      captured_at: fixedTimestamp,
    });
    expect(persisted).toEqual(payload);
  });

  it("drops invalid payloads and clears corrupted storage values", async () => {
    const storage = createStorage();

    await storage.setItem(
      ONBOARDING_INTENT_STORAGE_KEY,
      JSON.stringify({
        selected_intents: ["not-a-valid-intent"],
        intent_skipped: false,
        captured_at: fixedTimestamp,
      })
    );

    const parsed = await readPersistedOnboardingIntent(storage);

    expect(parsed).toBeNull();
    expect(storage.snapshot()[ONBOARDING_INTENT_STORAGE_KEY]).toBeUndefined();
  });

  it("clears persisted onboarding intent when requested", async () => {
    const storage = createStorage();

    await persistSelectedIntents(["entertainment"], storage, fixedTimestamp);
    await clearPersistedOnboardingIntent(storage);

    expect(storage.snapshot()[ONBOARDING_INTENT_STORAGE_KEY]).toBeUndefined();
  });
});
