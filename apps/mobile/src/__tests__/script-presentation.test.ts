import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import renderer, { act } from "react-test-renderer";
import { ScriptText } from "../features/curriculum/components/ScriptText";
import {
  DEFAULT_MONGOLIAN_SCRIPT_TRANSITION,
  resolveMongolianScriptDisplayMode,
} from "../features/curriculum/types/scriptPresentation";
import {
  clearMongolianScriptPreference,
  MONGOLIAN_SCRIPT_PREFERENCE_STORAGE_KEY,
  persistMongolianScriptPreference,
  readMongolianScriptPreference,
} from "../features/curriculum/state/scriptPreferenceStore";
import { renderWithTheme } from "./renderWithTheme";

const mockedAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

const wireAsyncStorage = () => {
  const store = new Map<string, string>();

  mockedAsyncStorage.getItem.mockImplementation(async (key: string) => store.get(key) ?? null);
  mockedAsyncStorage.setItem.mockImplementation(async (key: string, value: string) => {
    store.set(key, value);
  });
  mockedAsyncStorage.removeItem.mockImplementation(async (key: string) => {
    store.delete(key);
  });

  return store;
};

const scriptText = {
  cyrillic: "Сайн байна уу?",
  romanized: "Sain baina uu?",
};

describe("SCR-01/SCR-02 Mongolian script presentation", () => {
  beforeEach(() => {
    wireAsyncStorage();
  });

  it("resolves progressive defaults by script level", () => {
    expect(resolveMongolianScriptDisplayMode({ level: "beginner" })).toBe("romanized_primary");
    expect(resolveMongolianScriptDisplayMode({ level: "intermediate" })).toBe("romanization_on_tap");
    expect(resolveMongolianScriptDisplayMode({ level: "advanced" })).toBe("cyrillic_only");
    expect(
      resolveMongolianScriptDisplayMode({
        level: "advanced",
        preferredMode: "dual_script",
        transitionPreset: DEFAULT_MONGOLIAN_SCRIPT_TRANSITION,
      })
    ).toBe("dual_script");
  });

  it("renders romanized-primary content with Cyrillic available on demand", () => {
    let tree!: renderer.ReactTestRenderer;

    act(() => {
      tree = renderWithTheme(
        React.createElement(ScriptText, {
          mode: "romanized_primary",
          text: scriptText,
          testID: "script-sample",
        })
      );
    });

    expect(tree.root.findByProps({ testID: "script-sample-romanized" }).props.children).toBe(
      "Sain baina uu?"
    );
    expect(tree.root.findAllByProps({ testID: "script-sample-cyrillic" })).toHaveLength(0);

    act(() => {
      tree.root.findByProps({ testID: "script-sample-cyrillic-toggle" }).props.onPress();
    });

    expect(tree.root.findByProps({ testID: "script-sample-cyrillic" }).props.children).toBe(
      "Сайн байна уу?"
    );

    act(() => {
      tree.unmount();
    });
  });

  it("renders beginner dual-script content with Cyrillic and romanization visible", () => {
    let tree!: renderer.ReactTestRenderer;

    act(() => {
      tree = renderWithTheme(
        React.createElement(ScriptText, {
          mode: "dual_script",
          text: scriptText,
          testID: "script-sample",
        })
      );
    });

    expect(tree.root.findByProps({ testID: "script-sample-cyrillic" }).props.children).toBe(
      "Сайн байна уу?"
    );
    expect(tree.root.findByProps({ testID: "script-sample-romanized" }).props.children).toBe(
      "Sain baina uu?"
    );

    act(() => {
      tree.unmount();
    });
  });

  it("supports romanization-on-tap without showing pronunciation by default", () => {
    let tree!: renderer.ReactTestRenderer;

    act(() => {
      tree = renderWithTheme(
        React.createElement(ScriptText, {
          mode: "romanization_on_tap",
          text: scriptText,
          testID: "script-sample",
        })
      );
    });

    expect(tree.root.findByProps({ testID: "script-sample-cyrillic" })).toBeDefined();
    expect(tree.root.findAllByProps({ testID: "script-sample-romanized" })).toHaveLength(0);

    act(() => {
      tree.root.findByProps({ testID: "script-sample-romanized-toggle" }).props.onPress();
    });

    expect(tree.root.findByProps({ testID: "script-sample-romanized" }).props.children).toBe(
      "Sain baina uu?"
    );

    act(() => {
      tree.unmount();
    });
  });

  it("persists, reads, clears, and repairs script preference values", async () => {
    const store = wireAsyncStorage();

    await persistMongolianScriptPreference("romanization_on_tap");
    await expect(readMongolianScriptPreference()).resolves.toBe("romanization_on_tap");

    await persistMongolianScriptPreference("romanized_primary");
    await expect(readMongolianScriptPreference()).resolves.toBe("romanized_primary");

    await clearMongolianScriptPreference();
    await expect(readMongolianScriptPreference()).resolves.toBeNull();

    store.set(MONGOLIAN_SCRIPT_PREFERENCE_STORAGE_KEY, "bad-mode");
    await expect(readMongolianScriptPreference()).resolves.toBeNull();
    expect(store.has(MONGOLIAN_SCRIPT_PREFERENCE_STORAGE_KEY)).toBe(false);
  });
});
