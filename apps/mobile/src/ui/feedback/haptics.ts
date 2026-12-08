import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

export type SemanticHapticEvent =
  | "selection"
  | "correct-answer"
  | "incorrect-answer"
  | "lesson-complete";

export async function triggerSemanticHaptic(event: SemanticHapticEvent): Promise<boolean> {
  if (Platform.OS === "web") {
    return false;
  }

  try {
    if (event === "selection") {
      await Haptics.selectionAsync();
      return true;
    }

    if (event === "correct-answer") {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return true;
    }

    if (event === "incorrect-answer") {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return true;
    }

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    return true;
  } catch {
    return false;
  }
}
