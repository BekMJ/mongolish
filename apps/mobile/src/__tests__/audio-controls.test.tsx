import React from "react";
import renderer, { act } from "react-test-renderer";
import { AudioControls } from "../features/lesson/components/AudioControls";
import type { LessonAudioController } from "../features/lesson/audio/useLessonAudioController";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      if (key === "audio.status.ready") {
        return "Audio ready";
      }

      if (key === "audio.status.error") {
        return "Audio unavailable";
      }

      if (key === "audio.controls.replay") {
        return "Replay";
      }

      if (key === "audio.controls.retry") {
        return "Try audio again";
      }

      if (key === "audio.controls.speedNormal") {
        return "Normal";
      }

      if (key === "audio.controls.speedToggle") {
        return `Speed: ${options?.speed}`;
      }

      if (key === "status.replayCount") {
        return `Replay count: ${options?.count}`;
      }

      if (key === "audio.errors.playbackUnavailable") {
        return "Playback unavailable";
      }

      return key;
    },
  }),
}));

const controller = (overrides: Partial<LessonAudioController> = {}): LessonAudioController => ({
  canReplay: true,
  canRetry: false,
  errorKey: null,
  isLoading: false,
  playbackRate: 1,
  playbackState: "ready",
  replay: jest.fn(async () => undefined),
  replayCount: 2,
  retryLoad: jest.fn(),
  togglePlaybackRate: jest.fn(async () => undefined),
  ...overrides,
});

const press = (tree: renderer.ReactTestRenderer, testID: string) => {
  const pressable = tree.root
    .findAllByProps({ testID })
    .find((node: renderer.ReactTestInstance) => typeof node.props.onPress === "function");

  act(() => {
    pressable?.props.onPress();
  });
};

describe("AudioControls", () => {
  it("shows ready state, replay count, and keeps existing replay/speed actions", () => {
    const audioController = controller();
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(<AudioControls controller={audioController} />);
    });

    expect(tree!.root.findByProps({ testID: "exercise-listen-audio-status" }).props.children).toBe(
      "Audio ready"
    );
    expect(tree!.root.findByProps({ testID: "exercise-listen-replay-count" }).props.children).toBe(
      "Replay count: 2"
    );

    press(tree!, "exercise-listen-replay");
    press(tree!, "exercise-listen-speed");

    expect(audioController.replay).toHaveBeenCalledTimes(1);
    expect(audioController.togglePlaybackRate).toHaveBeenCalledTimes(1);

    act(() => {
      tree!.unmount();
    });
  });

  it("shows retry action when audio is unavailable", () => {
    const audioController = controller({
      canReplay: false,
      canRetry: true,
      errorKey: "audio.errors.playbackUnavailable",
      playbackState: "error",
      replayCount: 0,
    });
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(<AudioControls controller={audioController} />);
    });

    expect(tree!.root.findByProps({ testID: "exercise-listen-audio-status" }).props.children).toBe(
      "Audio unavailable"
    );
    expect(tree!.root.findByProps({ testID: "exercise-listen-audio-error" }).props.children).toBe(
      "Playback unavailable"
    );

    press(tree!, "exercise-listen-audio-retry");

    expect(audioController.retryLoad).toHaveBeenCalledTimes(1);

    act(() => {
      tree!.unmount();
    });
  });
});
