import {
  ReminderNotificationClient,
  ReminderTranslator,
  cancelReminderNotification,
  checkReminderPermission,
  computeNextReminderFireDate,
  reconcileReminderSchedule,
  scheduleDailyReminder,
} from "../features/habits/notifications/reminderScheduler";
import { HabitReminderPreferences } from "../features/habits/storage/habitPreferencesStorage";

const createReminderPreferences = (
  overrides?: Partial<HabitReminderPreferences>
): HabitReminderPreferences => {
  return {
    enabled: true,
    localTime: "19:00",
    timezone: "Asia/Ulaanbaatar",
    lastScheduledNotificationId: null,
    ...overrides,
  };
};

const createNotificationsMock = (input?: {
  currentPermission?: "granted" | "denied" | "undetermined";
  requestedPermission?: "granted" | "denied" | "undetermined";
  notificationId?: string;
}): ReminderNotificationClient => {
  const currentPermission = input?.currentPermission ?? "granted";
  const requestedPermission = input?.requestedPermission ?? currentPermission;
  const notificationId = input?.notificationId ?? "notification-1";

  return {
    getPermissionsAsync: jest.fn(async () => ({
      status: currentPermission,
      granted: currentPermission === "granted",
      canAskAgain: currentPermission !== "denied",
      expires: "never",
    })),
    requestPermissionsAsync: jest.fn(async () => ({
      status: requestedPermission,
      granted: requestedPermission === "granted",
      canAskAgain: requestedPermission !== "denied",
      expires: "never",
    })),
    scheduleNotificationAsync: jest.fn(async () => notificationId),
    cancelScheduledNotificationAsync: jest.fn(async () => undefined),
    setNotificationChannelAsync: jest.fn(async () => undefined),
  };
};

describe("PROG-05 reminder scheduler service", () => {
  it("computes deterministic next-fire date from local reminder time", () => {
    const sameDayFire = computeNextReminderFireDate({
      localTime: "19:00",
      timeZone: "Asia/Ulaanbaatar",
      now: new Date("2026-03-06T08:10:00.000Z"),
    });
    const nextDayFire = computeNextReminderFireDate({
      localTime: "19:00",
      timeZone: "Asia/Ulaanbaatar",
      now: new Date("2026-03-06T12:30:00.000Z"),
    });

    expect(sameDayFire?.toISOString()).toBe("2026-03-06T11:00:00.000Z");
    expect(nextDayFire?.toISOString()).toBe("2026-03-07T11:00:00.000Z");
  });

  it("requests permission when state is undetermined", async () => {
    const notifications = createNotificationsMock({
      currentPermission: "undetermined",
      requestedPermission: "granted",
    });

    const permissionState = await checkReminderPermission(notifications);

    expect(permissionState).toBe("granted");
    expect(notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it("treats iOS entitlement failures as denied permission instead of throwing", async () => {
    const notifications = createNotificationsMock();
    notifications.getPermissionsAsync = jest.fn(async () => {
      throw new Error(
        "Calling the 'getRegistrationInfoAsync' function has failed -> Caused by: Keychain access failed: A required entitlement isn't present."
      );
    });

    await expect(checkReminderPermission(notifications)).resolves.toBe("denied");
  });

  it("returns permission-denied status without scheduling notifications", async () => {
    const notifications = createNotificationsMock({
      currentPermission: "denied",
    });

    const result = await scheduleDailyReminder({
      reminder: createReminderPreferences(),
      language: "mn",
      now: new Date("2026-03-06T08:10:00.000Z"),
      notifications,
    });

    expect(result.status).toBe("permission-denied");
    expect(result.permissionState).toBe("denied");
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it("schedules next daily reminder when permission is granted", async () => {
    const notifications = createNotificationsMock({
      currentPermission: "granted",
      notificationId: "notification-42",
    });

    const result = await scheduleDailyReminder({
      reminder: createReminderPreferences({
        enabled: true,
        localTime: "19:00",
        timezone: "Asia/Ulaanbaatar",
      }),
      language: "mn",
      now: new Date("2026-03-06T08:10:00.000Z"),
      notifications,
    });

    expect(result.status).toBe("scheduled");
    expect(result.notificationId).toBe("notification-42");
    expect(result.nextFireDate?.toISOString()).toBe("2026-03-06T11:00:00.000Z");
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });

  it("cancels existing scheduled reminder when reminders are disabled", async () => {
    const notifications = createNotificationsMock({
      currentPermission: "granted",
    });

    const reconcile = await reconcileReminderSchedule({
      reminder: createReminderPreferences({
        enabled: false,
        timezone: "Asia/Ulaanbaatar",
        lastScheduledNotificationId: "notification-existing",
      }),
      previousReminder: createReminderPreferences({
        enabled: true,
        timezone: "Asia/Ulaanbaatar",
        lastScheduledNotificationId: "notification-existing",
      }),
      timeZone: "Asia/Ulaanbaatar",
      language: "mn",
      notifications,
    });

    expect(reconcile.status).toBe("cancelled");
    expect(reconcile.reminder.lastScheduledNotificationId).toBeNull();
    expect(notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(
      "notification-existing"
    );
  });

  it("cancels scheduled reminders with explicit cancellation API", async () => {
    const notifications = createNotificationsMock();

    await cancelReminderNotification("notification-1", notifications);
    await cancelReminderNotification(null, notifications);

    expect(notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
    expect(notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith("notification-1");
  });

  it("reconciles by re-scheduling when device timezone changes", async () => {
    const notifications = createNotificationsMock({
      currentPermission: "granted",
      notificationId: "notification-timezone",
    });

    const result = await reconcileReminderSchedule({
      reminder: createReminderPreferences({
        enabled: true,
        localTime: "19:00",
        timezone: "Asia/Ulaanbaatar",
        lastScheduledNotificationId: "notification-existing",
      }),
      previousReminder: createReminderPreferences({
        enabled: true,
        localTime: "19:00",
        timezone: "Asia/Ulaanbaatar",
        lastScheduledNotificationId: "notification-existing",
      }),
      timeZone: "America/Chicago",
      language: "mn",
      now: new Date("2026-03-06T08:10:00.000Z"),
      notifications,
    });

    expect(result.status).toBe("scheduled");
    expect(result.reminder.timezone).toBe("America/Chicago");
    expect(result.reminder.lastScheduledNotificationId).toBe("notification-timezone");
    expect(notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith("notification-existing");
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });

  it("skips reminder reconciliation when notification permissions are unavailable in runtime", async () => {
    const notifications = createNotificationsMock();
    notifications.getPermissionsAsync = jest.fn(async () => {
      throw new Error(
        "Calling the 'getRegistrationInfoAsync' function has failed -> Caused by: Keychain access failed: A required entitlement isn't present."
      );
    });

    const result = await reconcileReminderSchedule({
      reminder: createReminderPreferences({
        enabled: true,
        lastScheduledNotificationId: "notification-existing",
      }),
      previousReminder: createReminderPreferences({
        enabled: true,
        lastScheduledNotificationId: "notification-existing",
      }),
      timeZone: "Asia/Ulaanbaatar",
      language: "mn",
      notifications,
    });

    expect(result.status).toBe("cancelled");
    expect(result.permissionState).toBe("denied");
    expect(result.reminder.lastScheduledNotificationId).toBeNull();
  });

  it("reconciles by re-scheduling with language-aware payload updates", async () => {
    const notifications = createNotificationsMock({
      currentPermission: "granted",
      notificationId: "notification-language",
    });
    const translate = jest.fn<ReturnType<ReminderTranslator>, Parameters<ReminderTranslator>>(
      (key, options) => `${options.lng}:${key}`
    );

    const result = await reconcileReminderSchedule({
      reminder: createReminderPreferences({
        enabled: true,
        localTime: "19:00",
        timezone: "Asia/Ulaanbaatar",
        lastScheduledNotificationId: "notification-existing",
      }),
      previousReminder: createReminderPreferences({
        enabled: true,
        localTime: "19:00",
        timezone: "Asia/Ulaanbaatar",
        lastScheduledNotificationId: "notification-existing",
      }),
      language: "en",
      timeZone: "Asia/Ulaanbaatar",
      now: new Date("2026-03-06T08:10:00.000Z"),
      forceReschedule: true,
      notifications,
      translate,
    });

    const scheduleCall = (notifications.scheduleNotificationAsync as jest.Mock).mock.calls[0]?.[0];

    expect(result.status).toBe("scheduled");
    expect(scheduleCall.content.title).toBe("en:reminder.notificationTitle");
    expect(scheduleCall.content.body).toBe("en:reminder.notificationBody");
    expect(translate).toHaveBeenCalledWith(
      "reminder.notificationTitle",
      expect.objectContaining({
        lng: "en",
      })
    );
  });
});
