export const LESSON_LATENCY_METRIC_KEYS = [
  "nextExerciseReadyMs",
  "listenAudioReadyMs",
] as const;

export type LessonLatencyMetricKey = (typeof LESSON_LATENCY_METRIC_KEYS)[number];

export type LessonLatencyTimeSource = () => number;

export type LessonLatencyMetricSnapshot = {
  sampleCount: number;
  latestMs: number | null;
  p95Ms: number | null;
};

export type LessonLatencySnapshot = Record<LessonLatencyMetricKey, LessonLatencyMetricSnapshot>;
export type LessonLatencySnapshotListener = (snapshot: LessonLatencySnapshot) => void;

export type LessonLatencyTrackerOptions = {
  maxSamplesPerMetric?: number;
  now?: LessonLatencyTimeSource;
};

export type LessonLatencyTracker = {
  begin: (metric: LessonLatencyMetricKey, boundaryId?: string) => void;
  end: (metric: LessonLatencyMetricKey, boundaryId?: string) => number | null;
  discard: (metric: LessonLatencyMetricKey, boundaryId?: string) => void;
  addSample: (metric: LessonLatencyMetricKey, durationMs: number) => number;
  emitSnapshot: () => LessonLatencySnapshot;
  getSamples: (metric: LessonLatencyMetricKey) => readonly number[];
  getSnapshot: () => LessonLatencySnapshot;
  getP95: (metric: LessonLatencyMetricKey) => number | null;
  reset: () => void;
  subscribe: (listener: LessonLatencySnapshotListener) => () => void;
};

type MetricState = {
  samples: number[];
  startsByBoundaryId: Map<string, number>;
};

const DEFAULT_MAX_SAMPLES_PER_METRIC = 200;
const DEFAULT_BOUNDARY_ID = "__default_boundary__";
export const RELY_01_NEXT_EXERCISE_P95_THRESHOLD_MS = 2000;

const clampDuration = (durationMs: number): number => {
  if (!Number.isFinite(durationMs)) {
    return 0;
  }

  return Math.max(0, Math.round(durationMs));
};

const createMetricState = (): MetricState => ({
  samples: [],
  startsByBoundaryId: new Map<string, number>(),
});

const createState = (): Record<LessonLatencyMetricKey, MetricState> => ({
  nextExerciseReadyMs: createMetricState(),
  listenAudioReadyMs: createMetricState(),
});

const getBoundaryId = (boundaryId?: string): string => boundaryId ?? DEFAULT_BOUNDARY_ID;

const getLatestSample = (samples: readonly number[]): number | null => {
  if (samples.length === 0) {
    return null;
  }

  return samples[samples.length - 1] ?? null;
};

export const computeP95 = (samples: readonly number[]): number | null => {
  if (samples.length === 0) {
    return null;
  }

  const sorted = [...samples].sort((left, right) => left - right);
  const p95Index = Math.max(0, Math.ceil(sorted.length * 0.95) - 1);

  return sorted[p95Index] ?? null;
};

export const createLessonLatencyTracker = ({
  maxSamplesPerMetric = DEFAULT_MAX_SAMPLES_PER_METRIC,
  now = () => Date.now(),
}: LessonLatencyTrackerOptions = {}): LessonLatencyTracker => {
  const boundedSampleLimit = Math.max(1, Math.floor(maxSamplesPerMetric));
  const state = createState();
  const snapshotListeners = new Set<LessonLatencySnapshotListener>();

  // RELY-01 uses nearest-rank p95 over a bounded local sample window for stable comparisons.
  const buildSnapshot = (): LessonLatencySnapshot => {
    return {
      nextExerciseReadyMs: {
        sampleCount: state.nextExerciseReadyMs.samples.length,
        latestMs: getLatestSample(state.nextExerciseReadyMs.samples),
        p95Ms: computeP95(state.nextExerciseReadyMs.samples),
      },
      listenAudioReadyMs: {
        sampleCount: state.listenAudioReadyMs.samples.length,
        latestMs: getLatestSample(state.listenAudioReadyMs.samples),
        p95Ms: computeP95(state.listenAudioReadyMs.samples),
      },
    };
  };

  const emitSnapshot = (): LessonLatencySnapshot => {
    const snapshot = buildSnapshot();

    snapshotListeners.forEach((listener) => {
      listener(snapshot);
    });

    return snapshot;
  };

  const addSample = (metric: LessonLatencyMetricKey, durationMs: number): number => {
    const normalizedDuration = clampDuration(durationMs);
    const metricState = state[metric];
    metricState.samples.push(normalizedDuration);

    while (metricState.samples.length > boundedSampleLimit) {
      metricState.samples.shift();
    }

    emitSnapshot();
    return normalizedDuration;
  };

  return {
    begin(metric, boundaryId) {
      state[metric].startsByBoundaryId.set(getBoundaryId(boundaryId), now());
    },
    end(metric, boundaryId) {
      const metricState = state[metric];
      const key = getBoundaryId(boundaryId);
      const startedAt = metricState.startsByBoundaryId.get(key);

      if (startedAt === undefined) {
        return null;
      }

      metricState.startsByBoundaryId.delete(key);
      return addSample(metric, now() - startedAt);
    },
    discard(metric, boundaryId) {
      state[metric].startsByBoundaryId.delete(getBoundaryId(boundaryId));
    },
    addSample,
    getSamples(metric) {
      return [...state[metric].samples];
    },
    getSnapshot() {
      return buildSnapshot();
    },
    emitSnapshot,
    getP95(metric) {
      return computeP95(state[metric].samples);
    },
    reset() {
      for (const metric of LESSON_LATENCY_METRIC_KEYS) {
        state[metric].samples = [];
        state[metric].startsByBoundaryId.clear();
      }

      emitSnapshot();
    },
    subscribe(listener) {
      snapshotListeners.add(listener);
      listener(buildSnapshot());

      return () => {
        snapshotListeners.delete(listener);
      };
    },
  };
};

let sharedLessonLatencyTracker: LessonLatencyTracker = createLessonLatencyTracker();

export const getLessonLatencyTracker = (): LessonLatencyTracker => sharedLessonLatencyTracker;
export const getSharedLessonLatencySnapshot = (): LessonLatencySnapshot =>
  sharedLessonLatencyTracker.getSnapshot();
export const reportSharedLessonLatencySnapshot = (): LessonLatencySnapshot =>
  sharedLessonLatencyTracker.emitSnapshot();
export const subscribeToSharedLessonLatencySnapshots = (
  listener: LessonLatencySnapshotListener
): (() => void) => sharedLessonLatencyTracker.subscribe(listener);

export const setLessonLatencyTrackerForTests = (tracker: LessonLatencyTracker): void => {
  sharedLessonLatencyTracker = tracker;
};

export const resetSharedLessonLatencyTrackerForTests = (): void => {
  sharedLessonLatencyTracker = createLessonLatencyTracker();
};
