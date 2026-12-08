import React from "react";
import renderer, { act } from "react-test-renderer";
import { LessonObjectiveScreen } from "../features/curriculum/screens/LessonObjectiveScreen";
import { LessonSessionScreen } from "../features/lesson/screens/LessonSessionScreen";
import {
  clearPersistedLessonDraft,
  LESSON_DRAFT_SCHEMA_VERSION,
  persistLessonDraft,
  readPersistedLessonDraft,
} from "../features/lesson/storage/lessonDraftStorage";
import { i18n, initializeI18n } from "../i18n";
import { renderWithTheme } from "./renderWithTheme";

jest.mock("../features/lesson/storage/lessonDraftStorage", () => {
  const actual = jest.requireActual("../features/lesson/storage/lessonDraftStorage");
  return {
    ...actual,
    readPersistedLessonDraft: jest.fn(),
    persistLessonDraft: jest.fn(async (input: any) => ({
      ...input,
      version: actual.LESSON_DRAFT_SCHEMA_VERSION,
      capturedAt: "2026-03-06T04:00:00.000Z",
    })),
    clearPersistedLessonDraft: jest.fn(async () => undefined),
  };
});

const mockedReadPersistedLessonDraft = readPersistedLessonDraft as jest.MockedFunction<
  typeof readPersistedLessonDraft
>;
const mockedPersistLessonDraft = persistLessonDraft as jest.MockedFunction<typeof persistLessonDraft>;
const mockedClearPersistedLessonDraft = clearPersistedLessonDraft as jest.MockedFunction<
  typeof clearPersistedLessonDraft
>;

const lessonId = "lesson-greetings-hello";

const createLessonSessionProps = () => {
  return {
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "LessonSession-resume-state-test-key",
      name: "LessonSession",
      params: { lessonId },
    },
  } as any;
};

const createLessonObjectiveProps = () => {
  return {
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "LessonObjective-resume-state-test-key",
      name: "LessonObjective",
      params: { lessonId },
    },
  } as any;
};

describe("LESS-04 lesson resume lifecycle", () => {
  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    mockedReadPersistedLessonDraft.mockReset();
    mockedPersistLessonDraft.mockReset();
    mockedClearPersistedLessonDraft.mockReset();
    mockedPersistLessonDraft.mockImplementation(async (input: any) => ({
      ...input,
      version: LESSON_DRAFT_SCHEMA_VERSION,
      capturedAt: "2026-03-06T04:00:00.000Z",
    }));
    mockedClearPersistedLessonDraft.mockResolvedValue(undefined);
  });

  it("hydrates unfinished lesson state from draft and shows resume notice", async () => {
    mockedReadPersistedLessonDraft.mockResolvedValue({
      lessonId,
      version: LESSON_DRAFT_SCHEMA_VERSION,
      capturedAt: "2026-03-06T04:00:00.000Z",
      stepIndex: 7,
      status: "feedback",
      attemptsByExerciseId: {
        [`${lessonId}-grammar-1`]: 1,
        [`${lessonId}-mc-1`]: 1,
        [`${lessonId}-order-1`]: 1,
        [`${lessonId}-short-1`]: 1,
        [`${lessonId}-mc-2`]: 1,
        [`${lessonId}-listen-1`]: 1,
        [`${lessonId}-listen-type-1`]: 1,
        [`${lessonId}-speak-1`]: 1,
      },
      feedback: {
        exerciseId: `${lessonId}-speak-1`,
        submittedAnswer: {
          status: "permission_denied",
          attemptIndex: 1,
          recordingUri: null,
          durationMs: null,
        },
        attempt: 1,
        isCorrect: false,
        scoreDelta: 0,
        hintKey: "feedback.hints.speakingGreeting",
        reinforcementKey: null,
      },
      score: 6,
      completedSteps: 6,
    });

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderWithTheme(<LessonSessionScreen {...createLessonSessionProps()} />);
    });
    await act(async () => undefined);

    const currentType = tree!.root.findByProps({ testID: "lesson-current-type" });
    const scoreLabel = tree!.root.findByProps({ testID: "lesson-score-label" });
    const progressLabel = tree!.root.findByProps({ testID: "lesson-progress-label" });
    const resumeNotice = tree!.root.findByProps({ testID: "lesson-session-resume-notice" });
    const feedbackCard = tree!.root.findAllByProps({ testID: "lesson-feedback-card" });

    expect(currentType.props.children).toBe("speak_repeat");
    expect(scoreLabel.props.children).toBe(i18n.t("progress.score", { ns: "lesson", score: 6 }));
    expect(progressLabel.props.children).toBe(i18n.t("progress.step", { ns: "lesson", current: 6, total: 12 }));
    expect(resumeNotice.props.children).toBe(i18n.t("resume.restoredNotice", { ns: "lesson" }));
    expect(feedbackCard.length).toBeGreaterThan(0);

    await act(async () => {
      tree!.unmount();
    });
  });

  it("falls back to clean start and clears incompatible drafts", async () => {
    mockedReadPersistedLessonDraft.mockResolvedValue({
      lessonId,
      version: LESSON_DRAFT_SCHEMA_VERSION,
      capturedAt: "2026-03-06T04:00:00.000Z",
      stepIndex: 99,
      status: "in_progress",
      attemptsByExerciseId: {},
      feedback: null,
      score: 0,
      completedSteps: 0,
    });

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderWithTheme(<LessonSessionScreen {...createLessonSessionProps()} />);
    });
    await act(async () => undefined);

    const currentType = tree!.root.findByProps({ testID: "lesson-current-type" });
    const resumeNotice = tree!.root.findByProps({ testID: "lesson-session-resume-notice" });

    expect(currentType.props.children).toBe("grammar_tip");
    expect(resumeNotice.props.children).toBe(i18n.t("resume.fallbackFreshStart", { ns: "lesson" }));
    expect(mockedClearPersistedLessonDraft).toHaveBeenCalledWith(lessonId);

    await act(async () => {
      tree!.unmount();
    });
  });

  it("clears draft and navigates to fresh session when restart is selected", async () => {
    mockedReadPersistedLessonDraft.mockResolvedValue({
      lessonId,
      version: LESSON_DRAFT_SCHEMA_VERSION,
      capturedAt: "2026-03-06T04:00:00.000Z",
      stepIndex: 2,
      status: "in_progress",
      attemptsByExerciseId: {
        [`${lessonId}-mc-1`]: 1,
      },
      feedback: null,
      score: 1,
      completedSteps: 1,
    });

    const props = createLessonObjectiveProps();
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderWithTheme(<LessonObjectiveScreen {...props} />);
    });
    await act(async () => undefined);

    const restartButton = tree!.root.findByProps({ testID: "lesson-objective-restart" });
    await act(async () => {
      await restartButton.props.onPress();
    });

    expect(mockedClearPersistedLessonDraft).toHaveBeenCalledWith(lessonId);
    expect(props.navigation.navigate).toHaveBeenCalledWith("LessonSession", { lessonId });

    await act(async () => {
      tree!.unmount();
    });
  });
});
