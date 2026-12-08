import {
  computeP95,
  createLessonLatencyTracker,
  RELY_01_NEXT_EXERCISE_P95_THRESHOLD_MS,
} from "../features/lesson/performance/lessonLatencyTracker";

const createManualClock = (initialMs = 0) => {
  let currentMs = initialMs;

  return {
    now: () => currentMs,
    advance: (ms: number) => {
      currentMs += ms;
    },
    set: (ms: number) => {
      currentMs = ms;
    },
  };
};

describe("RELY-01 lesson latency tracker metrics", () => {
  it("captures deterministic start/end boundary math for next-exercise readiness", () => {
    const clock = createManualClock(100);
    const tracker = createLessonLatencyTracker({ now: clock.now, maxSamplesPerMetric: 5 });

    tracker.begin("nextExerciseReadyMs", "step-1");
    clock.advance(420);

    expect(tracker.end("nextExerciseReadyMs", "step-1")).toBe(420);
    expect(tracker.getSamples("nextExerciseReadyMs")).toEqual([420]);
  });

  it("returns null when ending a boundary that was never started", () => {
    const tracker = createLessonLatencyTracker({ now: () => 10 });

    expect(tracker.end("listenAudioReadyMs", "missing-boundary")).toBeNull();
    expect(tracker.getSamples("listenAudioReadyMs")).toEqual([]);
  });

  it("truncates to bounded sample windows per metric", () => {
    const tracker = createLessonLatencyTracker({ now: () => 0, maxSamplesPerMetric: 3 });

    tracker.addSample("nextExerciseReadyMs", 100);
    tracker.addSample("nextExerciseReadyMs", 200);
    tracker.addSample("nextExerciseReadyMs", 300);
    tracker.addSample("nextExerciseReadyMs", 400);
    tracker.addSample("nextExerciseReadyMs", 500);

    expect(tracker.getSamples("nextExerciseReadyMs")).toEqual([300, 400, 500]);
  });

  it("computes stable p95 using nearest-rank percentile ordering", () => {
    const tracker = createLessonLatencyTracker({ now: () => 0 });
    const sampleSeries = [700, 100, 200, 500, 900, 300, 800, 600, 400, 1000];

    for (const sample of sampleSeries) {
      tracker.addSample("listenAudioReadyMs", sample);
    }

    expect(computeP95(sampleSeries)).toBe(1000);
    expect(tracker.getP95("listenAudioReadyMs")).toBe(1000);
  });

  it("normalizes invalid or negative durations to zero for deterministic snapshots", () => {
    const clock = createManualClock(50);
    const tracker = createLessonLatencyTracker({ now: clock.now });

    tracker.begin("listenAudioReadyMs", "step-2");
    clock.set(30);

    expect(tracker.end("listenAudioReadyMs", "step-2")).toBe(0);

    tracker.addSample("listenAudioReadyMs", Number.NaN);
    tracker.addSample("listenAudioReadyMs", Number.POSITIVE_INFINITY);

    expect(tracker.getSamples("listenAudioReadyMs")).toEqual([0, 0, 0]);
    expect(tracker.getSnapshot().listenAudioReadyMs.sampleCount).toBe(3);
  });

  it("emits snapshot reports for baseline observers whenever tracked samples change", () => {
    const tracker = createLessonLatencyTracker({ now: () => 0 });
    const sampleCounts: number[] = [];
    const unsubscribe = tracker.subscribe((snapshot) => {
      sampleCounts.push(snapshot.nextExerciseReadyMs.sampleCount);
    });

    tracker.addSample("nextExerciseReadyMs", 200);
    tracker.addSample("nextExerciseReadyMs", 300);
    unsubscribe();
    tracker.addSample("nextExerciseReadyMs", 400);

    expect(sampleCounts).toEqual([0, 1, 2]);
  });

  it("baseline p95 threshold holds with 100 continue samples and 20 listen samples", () => {
    const clock = createManualClock(0);
    const tracker = createLessonLatencyTracker({ now: clock.now, maxSamplesPerMetric: 200 });

    const continueDurations = Array.from({ length: 100 }, (_unused, index) => 620 + (index % 20) * 55);
    const listenDurations = Array.from({ length: 20 }, (_unused, index) => 360 + (index % 5) * 70);

    continueDurations.forEach((durationMs, index) => {
      const boundaryId = `continue-${index}`;
      tracker.begin("nextExerciseReadyMs", boundaryId);
      clock.advance(durationMs);
      tracker.end("nextExerciseReadyMs", boundaryId);
    });

    listenDurations.forEach((durationMs, index) => {
      const boundaryId = `listen-${index}`;
      tracker.begin("listenAudioReadyMs", boundaryId);
      clock.advance(durationMs);
      tracker.end("listenAudioReadyMs", boundaryId);
    });

    const snapshot = tracker.getSnapshot();
    const nextP95Ms = snapshot.nextExerciseReadyMs.p95Ms ?? Number.POSITIVE_INFINITY;

    console.info(
      `[RELY-01 baseline] nextExerciseReadyMs samples=${snapshot.nextExerciseReadyMs.sampleCount}, listenAudioReadyMs samples=${snapshot.listenAudioReadyMs.sampleCount}, nextExerciseReadyMs p95=${nextP95Ms}ms`
    );

    expect(snapshot.nextExerciseReadyMs.sampleCount).toBe(100);
    expect(snapshot.listenAudioReadyMs.sampleCount).toBe(20);
    expect(nextP95Ms).toBeLessThan(RELY_01_NEXT_EXERCISE_P95_THRESHOLD_MS);
  });
});
