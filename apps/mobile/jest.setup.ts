jest.mock("expo-localization", () => ({
  getLocales: jest.fn(() => [{ languageCode: "mn", regionCode: "MN" }]),
}));

jest.mock("expo-av", () => {
  const sound = {
    playFromPositionAsync: jest.fn(async () => undefined),
    setRateAsync: jest.fn(async () => undefined),
    unloadAsync: jest.fn(async () => undefined),
  };

  const createAsync = jest.fn(async () => ({
    sound,
  }));

  return {
    Audio: {
      getPermissionsAsync: jest.fn(async () => ({
        status: "granted",
        granted: true,
        canAskAgain: true,
        expires: "never",
      })),
      requestPermissionsAsync: jest.fn(async () => ({
        status: "granted",
        granted: true,
        canAskAgain: true,
        expires: "never",
      })),
      setAudioModeAsync: jest.fn(async () => undefined),
      Sound: {
        createAsync,
      },
    },
    __mock: {
      sound,
      createAsync,
    },
  };
});

jest.mock("expo-speech", () => ({
  speak: jest.fn(),
  stop: jest.fn(),
}));

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
  clear: jest.fn(async () => undefined),
  getAllKeys: jest.fn(async () => []),
  multiGet: jest.fn(async () => []),
  multiSet: jest.fn(async () => undefined),
  multiRemove: jest.fn(async () => undefined),
}));

jest.mock("react-native-safe-area-context", () => {
  const React = require("react");
  const { View } = require("react-native");

  return {
    SafeAreaProvider: ({ children }: any) => React.createElement(View, null, children),
    SafeAreaView: ({ children, ...props }: any) => React.createElement(View, props, children),
    useSafeAreaInsets: jest.fn(() => ({ top: 44, right: 0, bottom: 34, left: 0 })),
  };
});

jest.mock("expo-linear-gradient", () => {
  const React = require("react");
  const { View } = require("react-native");

  return {
    LinearGradient: ({ children, ...props }: any) => React.createElement(View, props, children),
  };
});
