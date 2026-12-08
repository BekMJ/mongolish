import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import renderer, { act } from "react-test-renderer";
import { Text } from "react-native";
import { LanguageDirectionScreen } from "../features/onboarding/screens/LanguageDirectionScreen";
import {
  clearPersistedLearningDirection,
  readPersistedLearningDirection,
} from "../features/curriculum/state/learningDirectionStore";
import { i18n, initializeI18n } from "../i18n";
import { ThemeProvider } from "../ui/theme/ThemeProvider";

const mockUseSession = jest.fn(() => ({
  state: {
    status: "guest",
    onboardingCompleted: false,
  },
}));

jest.mock("../features/session/providers/SessionProvider", () => ({
  useSession: () => mockUseSession(),
}));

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
};

const createNavigation = () =>
  ({
    navigate: jest.fn(),
  }) as any;

const renderScreen = (navigation = createNavigation()) => {
  let tree!: renderer.ReactTestRenderer;

  act(() => {
    tree = renderer.create(
      <ThemeProvider>
        <LanguageDirectionScreen
          navigation={navigation}
          route={{
            key: "language-direction",
            name: "LanguageDirection",
            params: undefined,
          }}
        />
      </ThemeProvider>
    );
  });

  return { navigation, tree };
};

describe("DIR-01 onboarding language direction screen", () => {
  beforeAll(async () => {
    await initializeI18n();
  });

  beforeEach(async () => {
    mockUseSession.mockReturnValue({
      state: {
        status: "guest",
        onboardingCompleted: false,
      },
    });
    wireAsyncStorage();
    await i18n.changeLanguage("en");
    await clearPersistedLearningDirection();
  });

  afterEach(async () => {
    await clearPersistedLearningDirection();
  });

  it("renders both learning directions with clear availability metadata", () => {
    const { tree } = renderScreen();

    expect(tree.root.findByProps({ testID: "language-direction-screen" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "language-direction-coach-card" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "language-direction-option-mn_to_en" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "language-direction-option-en_to_mn" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "language-direction-continue" })).toBeDefined();

    act(() => {
      tree.unmount();
    });
  });

  it("renders each learning direction option in its own learner-facing language", () => {
    const { tree } = renderScreen();
    const mnToEnOption = tree.root.findByProps({ testID: "language-direction-option-mn_to_en" });
    const enToMnOption = tree.root.findByProps({ testID: "language-direction-option-en_to_mn" });
    const mnToEnText = mnToEnOption.findAllByType(Text).map((node) => node.props.children).join(" ");
    const enToMnText = enToMnOption.findAllByType(Text).map((node) => node.props.children).join(" ");

    expect(mnToEnText).toContain("Би монголоор ярьдаг");
    expect(enToMnText).toContain("I speak English");

    act(() => {
      tree.unmount();
    });
  });

  it("persists English to Mongolian selection before continuing to account access", async () => {
    const { navigation, tree } = renderScreen();

    await act(async () => {
      tree.root.findByProps({ testID: "language-direction-option-en_to_mn" }).props.onPress();
    });
    await act(async () => {
      await tree.root.findByProps({ testID: "language-direction-continue" }).props.onPress();
    });

    await expect(readPersistedLearningDirection()).resolves.toBe("en_to_mn");
    expect(i18n.language).toBe("en");
    expect(navigation.navigate).toHaveBeenCalledWith("AccountAccess");

    act(() => {
      tree.unmount();
    });
  });

  it("switches the onboarding interface to Mongolian for Mongolian to English before account access", async () => {
    const { navigation, tree } = renderScreen();

    await act(async () => {
      await tree.root.findByProps({ testID: "language-direction-continue" }).props.onPress();
    });

    await expect(readPersistedLearningDirection()).resolves.toBe("mn_to_en");
    expect(i18n.language).toBe("mn");
    expect(navigation.navigate).toHaveBeenCalledWith("AccountAccess");

    act(() => {
      tree.unmount();
    });
  });

  it("skips account access for users who are already authenticated", async () => {
    mockUseSession.mockReturnValue({
      state: {
        status: "authenticated",
        onboardingCompleted: false,
      },
    });
    const { navigation, tree } = renderScreen();

    await act(async () => {
      await tree.root.findByProps({ testID: "language-direction-continue" }).props.onPress();
    });

    expect(navigation.navigate).toHaveBeenCalledWith("PurposeSelection");

    act(() => {
      tree.unmount();
    });
  });
});
