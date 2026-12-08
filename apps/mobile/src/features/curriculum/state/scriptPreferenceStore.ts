import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  isMongolianScriptDisplayMode,
  MongolianScriptDisplayMode,
} from "../types/scriptPresentation";

export const MONGOLIAN_SCRIPT_PREFERENCE_STORAGE_KEY =
  "nomadlingo.mongolian.script.preference.v1";

export type MongolianScriptPreferenceStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

const defaultStorage: MongolianScriptPreferenceStorage = AsyncStorage;

export async function persistMongolianScriptPreference(
  mode: MongolianScriptDisplayMode,
  storage: MongolianScriptPreferenceStorage = defaultStorage
): Promise<MongolianScriptDisplayMode> {
  await storage.setItem(MONGOLIAN_SCRIPT_PREFERENCE_STORAGE_KEY, mode);
  return mode;
}

export async function readMongolianScriptPreference(
  storage: MongolianScriptPreferenceStorage = defaultStorage
): Promise<MongolianScriptDisplayMode | null> {
  const storedMode = await storage.getItem(MONGOLIAN_SCRIPT_PREFERENCE_STORAGE_KEY);

  if (!storedMode) {
    return null;
  }

  if (!isMongolianScriptDisplayMode(storedMode)) {
    await storage.removeItem(MONGOLIAN_SCRIPT_PREFERENCE_STORAGE_KEY);
    return null;
  }

  return storedMode;
}

export async function clearMongolianScriptPreference(
  storage: MongolianScriptPreferenceStorage = defaultStorage
): Promise<void> {
  await storage.removeItem(MONGOLIAN_SCRIPT_PREFERENCE_STORAGE_KEY);
}
