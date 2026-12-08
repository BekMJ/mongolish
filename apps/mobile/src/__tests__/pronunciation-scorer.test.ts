import {
  normalizeProviderPronunciationPayload,
  PronunciationProvider,
  PronunciationProviderPayload,
  scorePronunciationHeuristic,
  scorePronunciationWithProvider,
} from "../features/speaking/scoring/pronunciationScorer";

describe("SPKG-02 pronunciation scoring adapter", () => {
  it("normalizes provider payloads into stable score bands", () => {
    const result = normalizeProviderPronunciationPayload({
      score: 88,
      category: "rhythm",
      reliability: 0.86,
    });

    expect(result).toEqual({
      band: "good",
      hintCategory: "rhythm",
      reliability: "high",
      numericScore: 88,
      source: "provider",
    });
  });

  it("returns timeout fallback when provider takes too long", async () => {
    const provider: PronunciationProvider = jest.fn(
      async () =>
        await new Promise<PronunciationProviderPayload>(() => {
          // Intentionally unresolved.
        })
    );

    const result = await scorePronunciationWithProvider({
      provider,
      recordingUri: "memory://attempt-timeout",
      durationMs: 1800,
      attemptIndex: 1,
      hintPolicyKey: "speaking.greeting.basic",
      timeoutMs: 5,
    });

    expect(result).toEqual({
      band: "needs_work",
      hintCategory: "technical",
      reliability: "low",
      numericScore: 0,
      source: "fallback",
      fallbackReason: "timeout",
    });
  });

  it("returns provider_error fallback when provider throws", async () => {
    const provider = jest.fn(async () => {
      throw new Error("service unavailable");
    });

    const result = await scorePronunciationWithProvider({
      provider,
      recordingUri: "memory://attempt-error",
      durationMs: 1500,
      attemptIndex: 1,
      hintPolicyKey: "speaking.greeting.basic",
      timeoutMs: 500,
    });

    expect(result.fallbackReason).toBe("provider_error");
    expect(result.source).toBe("fallback");
    expect(result.hintCategory).toBe("technical");
  });

  it("uses deterministic heuristic fallback for permission-denied and unavailable states", () => {
    const permissionDenied = scorePronunciationHeuristic({
      status: "permission_denied",
      recordingUri: null,
      durationMs: null,
      attemptIndex: 1,
    });
    const unavailable = scorePronunciationHeuristic({
      status: "unavailable",
      recordingUri: null,
      durationMs: null,
      attemptIndex: 1,
    });

    expect(permissionDenied.fallbackReason).toBe("permission_denied");
    expect(unavailable.fallbackReason).toBe("unavailable");
    expect(permissionDenied.band).toBe("needs_work");
    expect(unavailable.band).toBe("needs_work");
  });
});
