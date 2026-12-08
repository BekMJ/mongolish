export type PronunciationScoreBand = "good" | "improving" | "needs_work";

export type PronunciationHintCategory = "clarity" | "rhythm" | "technical";

export type PronunciationReliability = "high" | "medium" | "low";

export type PronunciationFallbackReason =
  | "permission_denied"
  | "unavailable"
  | "timeout"
  | "provider_error"
  | "invalid_payload";

export type PronunciationScoreSource = "heuristic" | "provider" | "fallback";

export type PronunciationScoreResult = {
  band: PronunciationScoreBand;
  hintCategory: PronunciationHintCategory;
  reliability: PronunciationReliability;
  numericScore: number;
  source: PronunciationScoreSource;
  fallbackReason?: PronunciationFallbackReason;
};

export type PronunciationProviderPayload = {
  score: number;
  category?: string | null;
  reliability?: number | null;
};

export type PronunciationProviderInput = {
  recordingUri: string;
  durationMs: number;
  attemptIndex: number;
  hintPolicyKey: string;
};

export type PronunciationProvider = (
  input: PronunciationProviderInput
) => Promise<PronunciationProviderPayload>;

export type HeuristicPronunciationInput = {
  status: "recorded" | "permission_denied" | "unavailable";
  recordingUri: string | null;
  durationMs: number | null;
  attemptIndex: number;
};

export type ProviderScoringInput = {
  provider: PronunciationProvider;
  recordingUri: string | null;
  durationMs: number | null;
  attemptIndex: number;
  hintPolicyKey: string;
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 2500;

const clamp = (value: number, min: number, max: number): number => {
  return Math.max(min, Math.min(max, value));
};

const toBand = (score: number): PronunciationScoreBand => {
  if (score >= 80) {
    return "good";
  }

  if (score >= 60) {
    return "improving";
  }

  return "needs_work";
};

const toReliabilityFromConfidence = (value: number | null | undefined): PronunciationReliability => {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "medium";
  }

  if (value >= 0.8) {
    return "high";
  }

  if (value >= 0.45) {
    return "medium";
  }

  return "low";
};

const toHintCategory = (category: string | null | undefined): PronunciationHintCategory => {
  const normalized = (category ?? "").toLowerCase().trim();

  if (normalized.includes("rhythm") || normalized.includes("pace")) {
    return "rhythm";
  }

  if (
    normalized.includes("technical") ||
    normalized.includes("permission") ||
    normalized.includes("timeout")
  ) {
    return "technical";
  }

  return "clarity";
};

const buildFallbackResult = (reason: PronunciationFallbackReason): PronunciationScoreResult => {
  return {
    band: "needs_work",
    hintCategory: "technical",
    reliability: "low",
    numericScore: 0,
    source: "fallback",
    fallbackReason: reason,
  };
};

export const isPassingPronunciationBand = (band: PronunciationScoreBand): boolean => {
  return band !== "needs_work";
};

export const scorePronunciationHeuristic = ({
  status,
  recordingUri,
  durationMs,
  attemptIndex,
}: HeuristicPronunciationInput): PronunciationScoreResult => {
  if (status === "permission_denied") {
    return buildFallbackResult("permission_denied");
  }

  if (status === "unavailable") {
    return buildFallbackResult("unavailable");
  }

  if (!recordingUri || typeof durationMs !== "number" || durationMs <= 0) {
    return buildFallbackResult("unavailable");
  }

  const baseScore = durationMs >= 2400 ? 90 : durationMs >= 1600 ? 74 : 52;
  const attemptPenalty = Math.max(0, attemptIndex - 1) * 3;
  const numericScore = clamp(baseScore - attemptPenalty, 0, 100);
  const band = toBand(numericScore);

  return {
    band,
    hintCategory: band === "needs_work" && durationMs < 1200 ? "rhythm" : "clarity",
    reliability: durationMs >= 2200 ? "high" : "medium",
    numericScore,
    source: "heuristic",
  };
};

export const normalizeProviderPronunciationPayload = (
  payload: PronunciationProviderPayload
): PronunciationScoreResult => {
  if (typeof payload.score !== "number" || Number.isNaN(payload.score)) {
    return buildFallbackResult("invalid_payload");
  }

  const numericScore = clamp(payload.score, 0, 100);

  return {
    band: toBand(numericScore),
    hintCategory: toHintCategory(payload.category),
    reliability: toReliabilityFromConfidence(payload.reliability),
    numericScore,
    source: "provider",
  };
};

export const scorePronunciationWithProvider = async ({
  provider,
  recordingUri,
  durationMs,
  attemptIndex,
  hintPolicyKey,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: ProviderScoringInput): Promise<PronunciationScoreResult> => {
  if (!recordingUri || typeof durationMs !== "number" || durationMs <= 0) {
    return buildFallbackResult("unavailable");
  }

  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const timeout = new Promise<PronunciationProviderPayload>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error("timeout")), timeoutMs);
  });

  try {
    const payload = await Promise.race([
      provider({
        recordingUri,
        durationMs,
        attemptIndex,
        hintPolicyKey,
      }),
      timeout,
    ]);

    return normalizeProviderPronunciationPayload(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return buildFallbackResult(message === "timeout" ? "timeout" : "provider_error");
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
};
