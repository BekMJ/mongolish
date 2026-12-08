import * as Haptics from "expo-haptics";
import { triggerSemanticHaptic } from "../ui/feedback/haptics";

jest.mock("expo-haptics", () => ({
  NotificationFeedbackType: {
    Success: "success",
    Warning: "warning",
  },
  notificationAsync: jest.fn(async () => undefined),
  selectionAsync: jest.fn(async () => undefined),
}));

describe("Phase 15 semantic haptics contract", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("maps selection events to selectionAsync", async () => {
    await expect(triggerSemanticHaptic("selection")).resolves.toBe(true);
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
  });

  it("maps feedback events to semantic notification styles", async () => {
    await expect(triggerSemanticHaptic("correct-answer")).resolves.toBe(true);
    await expect(triggerSemanticHaptic("incorrect-answer")).resolves.toBe(true);
    await expect(triggerSemanticHaptic("lesson-complete")).resolves.toBe(true);

    expect(Haptics.notificationAsync).toHaveBeenNthCalledWith(
      1,
      Haptics.NotificationFeedbackType.Success
    );
    expect(Haptics.notificationAsync).toHaveBeenNthCalledWith(
      2,
      Haptics.NotificationFeedbackType.Warning
    );
    expect(Haptics.notificationAsync).toHaveBeenNthCalledWith(
      3,
      Haptics.NotificationFeedbackType.Success
    );
  });

  it("fails safe when the native haptics call rejects", async () => {
    (Haptics.notificationAsync as jest.Mock).mockRejectedValueOnce(new Error("native-unavailable"));

    await expect(triggerSemanticHaptic("lesson-complete")).resolves.toBe(false);
  });
});
