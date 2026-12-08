import { Platform } from "react-native";
import { i18n } from "../../../i18n";
import { addDaysToDayKey, toLocalDayKey } from "../engine/goalStreakEngine";
import { HabitReminderPreferences } from "../storage/habitPreferencesStorage";

const REMINDER_TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const REMINDER_CHANNEL_ID = "daily-reminders";
const FALLBACK_TIME_ZONE = "UTC";
const ANDROID_REMINDER_CHANNEL_IMPORTANCE_DEFAULT = 5;
const DATE_TRIGGER_TYPE = "date";

const formatterByTimezone = new Map<string, Intl.DateTimeFormat>();
let notificationsModulePromise: Promise<ReminderNotificationClient> | null = null;
let hasWarnedNotificationAvailability = false;

type ZonedDateParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

type ReminderTimeParts = {
  hour: number;
  minute: number;
};

export type ReminderPermissionState = "granted" | "denied" | "undetermined";

export type ReminderNotificationContent = {
  title: string;
  body: string;
};

export type ReminderScheduleResult = {
  status: "scheduled" | "disabled" | "permission-denied" | "invalid-time";
  permissionState: ReminderPermissionState;
  notificationId: string | null;
  nextFireDate: Date | null;
};

export type ReminderReconcileResult = {
  reminder: HabitReminderPreferences;
  permissionState: ReminderPermissionState;
  status: "scheduled" | "cancelled" | "skipped" | "invalid-time";
  nextFireDate: Date | null;
  didUpdate: boolean;
};

export type ReminderTranslationOptions = {
  ns: string;
  lng: string;
  defaultValue: string;
};

export type ReminderTranslator = (
  key: string,
  options: ReminderTranslationOptions
) => string;

type ReminderPermissionResponse = {
  status?: string | null;
};

type ReminderNotificationTrigger = {
  type: string;
  date: Date;
  channelId?: string;
};

type ReminderNotificationRequest = {
  content: {
    title: string;
    body: string;
    data?: Record<string, unknown>;
  };
  trigger: ReminderNotificationTrigger;
};

export type ReminderNotificationClient = {
  getPermissionsAsync: () => Promise<ReminderPermissionResponse>;
  requestPermissionsAsync: () => Promise<ReminderPermissionResponse>;
  scheduleNotificationAsync: (request: ReminderNotificationRequest) => Promise<string>;
  cancelScheduledNotificationAsync: (identifier: string) => Promise<void>;
  setNotificationChannelAsync?: (
    channelId: string,
    channel: {
      name: string;
      importance: number;
    }
  ) => Promise<unknown>;
};

const loadReminderNotifications = async (): Promise<ReminderNotificationClient> => {
  if (!notificationsModulePromise) {
    notificationsModulePromise = Promise.all([
      import("expo-notifications/build/NotificationPermissions"),
      import("expo-notifications/build/scheduleNotificationAsync"),
      import("expo-notifications/build/cancelScheduledNotificationAsync"),
      import("expo-notifications/build/setNotificationChannelAsync"),
    ]).then<ReminderNotificationClient>(
      ([
        notificationPermissionsModule,
        scheduleNotificationModule,
        cancelNotificationModule,
        notificationChannelModule,
      ]) => {
        return {
          getPermissionsAsync: notificationPermissionsModule.getPermissionsAsync,
          requestPermissionsAsync: notificationPermissionsModule.requestPermissionsAsync,
          scheduleNotificationAsync:
            scheduleNotificationModule.scheduleNotificationAsync as ReminderNotificationClient["scheduleNotificationAsync"],
          cancelScheduledNotificationAsync:
            cancelNotificationModule.cancelScheduledNotificationAsync,
          setNotificationChannelAsync: notificationChannelModule.setNotificationChannelAsync,
        };
      }
    );
  }

  return notificationsModulePromise as Promise<ReminderNotificationClient>;
};

const resolveReminderNotifications = async (
  notifications?: ReminderNotificationClient
): Promise<ReminderNotificationClient> => {
  return notifications ?? (await loadReminderNotifications());
};

const resolveRuntimeTimeZone = (): string => {
  return Intl.DateTimeFormat().resolvedOptions().timeZone ?? FALLBACK_TIME_ZONE;
};

const isNotificationAvailabilityError = (error: unknown): boolean => {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();

  return (
    message.includes("getregistrationinfoasync") ||
    message.includes("keychain access failed") ||
    message.includes("required entitlement isn't present") ||
    message.includes("required entitlement isnt present") ||
    message.includes("a required entitlement is not present") ||
    message.includes("not available in this experience")
  );
};

const warnNotificationAvailability = (error: unknown): void => {
  if (hasWarnedNotificationAvailability) {
    return;
  }

  hasWarnedNotificationAvailability = true;

  const suffix = error instanceof Error ? ` ${error.message}` : "";
  console.warn(
    `[reminderScheduler] Notifications unavailable in this runtime; reminder scheduling will be skipped.${suffix}`
  );
};

const toPermissionState = (status?: string | null): ReminderPermissionState => {
  if (status === "granted" || status === "denied" || status === "undetermined") {
    return status;
  }

  return "undetermined";
};

const createFormatter = (timeZone: string): Intl.DateTimeFormat => {
  const existing = formatterByTimezone.get(timeZone);

  if (existing) {
    return existing;
  }

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  formatterByTimezone.set(timeZone, formatter);
  return formatter;
};

const parseReminderTime = (localTime: string): ReminderTimeParts | null => {
  const match = localTime.match(REMINDER_TIME_PATTERN);
  if (!match) {
    return null;
  }

  return {
    hour: Number(match[1]),
    minute: Number(match[2]),
  };
};

const parseZonedDateParts = (date: Date, timeZone: string): ZonedDateParts | null => {
  const parts = createFormatter(timeZone).formatToParts(date);
  const values = new Map(parts.map((part) => [part.type, part.value]));

  const year = Number(values.get("year"));
  const month = Number(values.get("month"));
  const day = Number(values.get("day"));
  const hour = Number(values.get("hour"));
  const minute = Number(values.get("minute"));
  const second = Number(values.get("second"));

  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day) ||
    !Number.isFinite(hour) ||
    !Number.isFinite(minute) ||
    !Number.isFinite(second)
  ) {
    return null;
  }

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
  };
};

const getTimeZoneOffsetMilliseconds = (date: Date, timeZone: string): number => {
  const zoned = parseZonedDateParts(date, timeZone);
  if (!zoned) {
    return 0;
  }

  const zonedAsUtc = Date.UTC(
    zoned.year,
    zoned.month - 1,
    zoned.day,
    zoned.hour,
    zoned.minute,
    zoned.second
  );
  return zonedAsUtc - date.getTime();
};

const toUtcDateForLocalTime = (
  input: {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second?: number;
  },
  timeZone: string
): Date => {
  const utcGuess = Date.UTC(
    input.year,
    input.month - 1,
    input.day,
    input.hour,
    input.minute,
    input.second ?? 0
  );
  let adjusted = utcGuess;

  // Two-pass offset adjustment keeps conversion stable around DST boundaries.
  for (let index = 0; index < 2; index += 1) {
    const offset = getTimeZoneOffsetMilliseconds(new Date(adjusted), timeZone);
    adjusted = utcGuess - offset;
  }

  return new Date(adjusted);
};

const areReminderPreferencesEqual = (
  left: HabitReminderPreferences,
  right: HabitReminderPreferences
): boolean => {
  return (
    left.enabled === right.enabled &&
    left.localTime === right.localTime &&
    left.timezone === right.timezone &&
    left.lastScheduledNotificationId === right.lastScheduledNotificationId
  );
};

export const resolveReminderTimeZone = (timeZone?: string | null): string => {
  return timeZone ?? resolveRuntimeTimeZone();
};

export const computeNextReminderFireDate = (input: {
  localTime: string;
  timeZone: string;
  now?: Date;
}): Date | null => {
  const reminderTime = parseReminderTime(input.localTime);
  if (!reminderTime) {
    return null;
  }

  const now = input.now ?? new Date();
  const timeZone = resolveReminderTimeZone(input.timeZone);
  const currentLocal = parseZonedDateParts(now, timeZone);
  if (!currentLocal) {
    return null;
  }

  const candidateToday = toUtcDateForLocalTime(
    {
      year: currentLocal.year,
      month: currentLocal.month,
      day: currentLocal.day,
      hour: reminderTime.hour,
      minute: reminderTime.minute,
      second: 0,
    },
    timeZone
  );

  if (candidateToday.getTime() > now.getTime()) {
    return candidateToday;
  }

  const currentDayKey = toLocalDayKey(now, timeZone);
  const nextDayKey = addDaysToDayKey(currentDayKey, 1);
  const [nextYear, nextMonth, nextDay] = nextDayKey.split("-").map(Number);

  if (!Number.isFinite(nextYear) || !Number.isFinite(nextMonth) || !Number.isFinite(nextDay)) {
    return null;
  }

  return toUtcDateForLocalTime(
    {
      year: nextYear,
      month: nextMonth,
      day: nextDay,
      hour: reminderTime.hour,
      minute: reminderTime.minute,
      second: 0,
    },
    timeZone
  );
};

export const buildReminderNotificationContent = (input?: {
  language?: string;
  translate?: ReminderTranslator;
}): ReminderNotificationContent => {
  const language = input?.language ?? i18n.resolvedLanguage ?? i18n.language ?? "mn";
  const translate =
    input?.translate ??
    ((key: string, options: ReminderTranslationOptions) =>
      i18n.t(key, options as unknown as Record<string, unknown>));

  return {
    title: translate("reminder.notificationTitle", {
      ns: "progress",
      lng: language,
      defaultValue: "Өнөөдрийн зорилгоо үргэлжлүүлье",
    }),
    body: translate("reminder.notificationBody", {
      ns: "progress",
      lng: language,
      defaultValue: "Өдөр тутмын хичээлийн зорилгодоо хүрэх цаг боллоо.",
    }),
  };
};

export const checkReminderPermission = async (
  notifications?: ReminderNotificationClient
): Promise<ReminderPermissionState> => {
  try {
    const notificationClient = await resolveReminderNotifications(notifications);
    const currentPermissions = await notificationClient.getPermissionsAsync();
    let permissionState = toPermissionState(currentPermissions.status);

    if (permissionState === "undetermined") {
      const requestedPermissions = await notificationClient.requestPermissionsAsync();
      permissionState = toPermissionState(requestedPermissions.status);
    }

    return permissionState;
  } catch (error) {
    if (isNotificationAvailabilityError(error)) {
      warnNotificationAvailability(error);
      return "denied";
    }

    throw error;
  }
};

export const cancelReminderNotification = async (
  notificationId: string | null,
  notifications?: ReminderNotificationClient
): Promise<void> => {
  if (!notificationId) {
    return;
  }

  try {
    const notificationClient = await resolveReminderNotifications(notifications);
    await notificationClient.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    if (isNotificationAvailabilityError(error)) {
      warnNotificationAvailability(error);
      return;
    }

    throw error;
  }
};

const ensureReminderChannel = async (
  notifications?: ReminderNotificationClient
): Promise<void> => {
  try {
    const notificationClient = await resolveReminderNotifications(notifications);

    if (Platform.OS !== "android" || !notificationClient.setNotificationChannelAsync) {
      return;
    }

    await notificationClient.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: "Daily reminders",
      importance: ANDROID_REMINDER_CHANNEL_IMPORTANCE_DEFAULT,
    });
  } catch (error) {
    if (isNotificationAvailabilityError(error)) {
      warnNotificationAvailability(error);
      return;
    }

    throw error;
  }
};

export const scheduleDailyReminder = async (input: {
  reminder: HabitReminderPreferences;
  language?: string;
  timeZone?: string;
  now?: Date;
  permissionState?: ReminderPermissionState;
  notifications?: ReminderNotificationClient;
  translate?: ReminderTranslator;
}): Promise<ReminderScheduleResult> => {
  try {
    const notifications = await resolveReminderNotifications(input.notifications);

    if (!input.reminder.enabled) {
      return {
        status: "disabled",
        permissionState: "undetermined",
        notificationId: null,
        nextFireDate: null,
      };
    }

    const permissionState =
      input.permissionState ?? (await checkReminderPermission(notifications));

    if (permissionState !== "granted") {
      return {
        status: "permission-denied",
        permissionState,
        notificationId: null,
        nextFireDate: null,
      };
    }

    const timeZone = resolveReminderTimeZone(input.timeZone ?? input.reminder.timezone);
    const nextFireDate = computeNextReminderFireDate({
      localTime: input.reminder.localTime,
      timeZone,
      now: input.now,
    });

    if (!nextFireDate) {
      return {
        status: "invalid-time",
        permissionState,
        notificationId: null,
        nextFireDate: null,
      };
    }

    await ensureReminderChannel(notifications);

    const content = buildReminderNotificationContent({
      language: input.language,
      translate: input.translate,
    });

    const notificationId = await notifications.scheduleNotificationAsync({
      content: {
        title: content.title,
        body: content.body,
        data: {
          type: "habit-daily-reminder",
        },
      },
      trigger: ({
        type: DATE_TRIGGER_TYPE,
        date: nextFireDate,
        ...(Platform.OS === "android" ? { channelId: REMINDER_CHANNEL_ID } : {}),
      } as ReminderNotificationTrigger),
    });

    return {
      status: "scheduled",
      permissionState,
      notificationId,
      nextFireDate,
    };
  } catch (error) {
    if (isNotificationAvailabilityError(error)) {
      warnNotificationAvailability(error);
      return {
        status: "permission-denied",
        permissionState: "denied",
        notificationId: null,
        nextFireDate: null,
      };
    }

    throw error;
  }
};

export const reconcileReminderSchedule = async (input: {
  reminder: HabitReminderPreferences;
  previousReminder?: HabitReminderPreferences;
  language?: string;
  timeZone?: string;
  now?: Date;
  forceReschedule?: boolean;
  notifications?: ReminderNotificationClient;
  translate?: ReminderTranslator;
}): Promise<ReminderReconcileResult> => {
  const notifications = await resolveReminderNotifications(input.notifications);
  const timeZone = resolveReminderTimeZone(input.timeZone ?? input.reminder.timezone);
  const previousReminder = input.previousReminder ?? input.reminder;
  const baseReminder: HabitReminderPreferences = {
    ...input.reminder,
    timezone: input.reminder.timezone ?? timeZone,
  };

  if (!baseReminder.enabled) {
    if (baseReminder.lastScheduledNotificationId) {
      await cancelReminderNotification(baseReminder.lastScheduledNotificationId, notifications);
    }

    const nextReminder: HabitReminderPreferences = {
      ...baseReminder,
      lastScheduledNotificationId: null,
    };

    return {
      reminder: nextReminder,
      permissionState: "undetermined",
      status: baseReminder.lastScheduledNotificationId ? "cancelled" : "skipped",
      nextFireDate: null,
      didUpdate: !areReminderPreferencesEqual(nextReminder, input.reminder),
    };
  }

  const permissionState = await checkReminderPermission(notifications);
  if (permissionState !== "granted") {
    if (baseReminder.lastScheduledNotificationId) {
      await cancelReminderNotification(baseReminder.lastScheduledNotificationId, notifications);
    }

    const nextReminder: HabitReminderPreferences = {
      ...baseReminder,
      lastScheduledNotificationId: null,
    };

    return {
      reminder: nextReminder,
      permissionState,
      status: baseReminder.lastScheduledNotificationId ? "cancelled" : "skipped",
      nextFireDate: null,
      didUpdate: !areReminderPreferencesEqual(nextReminder, input.reminder),
    };
  }

  const scheduledReminder: HabitReminderPreferences = {
    ...baseReminder,
    timezone: timeZone,
  };

  const shouldReschedule =
    Boolean(input.forceReschedule) ||
    !scheduledReminder.lastScheduledNotificationId ||
    previousReminder.localTime !== scheduledReminder.localTime ||
    previousReminder.timezone !== scheduledReminder.timezone;

  if (!shouldReschedule) {
    return {
      reminder: scheduledReminder,
      permissionState,
      status: "skipped",
      nextFireDate: null,
      didUpdate: !areReminderPreferencesEqual(scheduledReminder, input.reminder),
    };
  }

  if (scheduledReminder.lastScheduledNotificationId) {
    await cancelReminderNotification(scheduledReminder.lastScheduledNotificationId, notifications);
  }

  const scheduleResult = await scheduleDailyReminder({
    reminder: scheduledReminder,
    language: input.language,
    timeZone,
    now: input.now,
    permissionState,
    notifications,
    translate: input.translate,
  });

  if (scheduleResult.status !== "scheduled") {
    const nextReminder: HabitReminderPreferences = {
      ...scheduledReminder,
      lastScheduledNotificationId: null,
    };

    return {
      reminder: nextReminder,
      permissionState: scheduleResult.permissionState,
      status: scheduleResult.status === "invalid-time" ? "invalid-time" : "skipped",
      nextFireDate: null,
      didUpdate: !areReminderPreferencesEqual(nextReminder, input.reminder),
    };
  }

  const nextReminder: HabitReminderPreferences = {
    ...scheduledReminder,
    timezone: timeZone,
    lastScheduledNotificationId: scheduleResult.notificationId,
  };

  return {
    reminder: nextReminder,
    permissionState: scheduleResult.permissionState,
    status: "scheduled",
    nextFireDate: scheduleResult.nextFireDate,
    didUpdate: !areReminderPreferencesEqual(nextReminder, input.reminder),
  };
};
