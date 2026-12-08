import { i18n } from "../../../i18n";
import { appendOfflineOperation } from "../../offline/ops/offlineOperationLogStorage";
import {
  HabitPreferencesPayload,
  persistHabitPreferences,
  readHabitPreferences,
} from "../storage/habitPreferencesStorage";
import {
  ReminderNotificationClient,
  ReminderPermissionState,
  reconcileReminderSchedule,
  resolveReminderTimeZone,
} from "./reminderScheduler";

type ReminderReadPreferences = typeof readHabitPreferences;
type ReminderPersistPreferences = typeof persistHabitPreferences;
type ReminderReconcile = typeof reconcileReminderSchedule;

export type ReminderLifecycleDependencies = {
  readPreferences?: ReminderReadPreferences;
  persistPreferences?: ReminderPersistPreferences;
  reconcileSchedule?: ReminderReconcile;
  notifications?: ReminderNotificationClient;
  language?: string;
  timeZone?: string;
  now?: Date;
};

export type ReminderLifecycleResult = {
  preferences: HabitPreferencesPayload;
  permissionState: ReminderPermissionState;
  status: "scheduled" | "cancelled" | "skipped" | "invalid-time";
};

export type ReminderSettingsUpdate = {
  enabled?: boolean;
  localTime?: string;
};

let lastLifecycleLanguage: string | null = null;
let lastLifecycleTimeZone: string | null = null;

const resolveRuntimeLanguage = (): string => {
  return i18n.resolvedLanguage ?? i18n.language ?? "mn";
};

const resolveRuntimeTimeZone = (): string => {
  return resolveReminderTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
};

const getDependencies = (input?: ReminderLifecycleDependencies) => {
  return {
    readPreferences: input?.readPreferences ?? readHabitPreferences,
    persistPreferences: input?.persistPreferences ?? persistHabitPreferences,
    reconcileSchedule: input?.reconcileSchedule ?? reconcileReminderSchedule,
    notifications: input?.notifications,
    language: input?.language ?? resolveRuntimeLanguage(),
    timeZone: input?.timeZone ?? resolveRuntimeTimeZone(),
    now: input?.now,
  };
};

export const resetReminderLifecycleMemory = (): void => {
  lastLifecycleLanguage = null;
  lastLifecycleTimeZone = null;
};

const captureLifecycleContext = (language: string, timeZone: string): void => {
  lastLifecycleLanguage = language;
  lastLifecycleTimeZone = timeZone;
};

export const reconcileReminderLifecycle = async (
  input?: ReminderLifecycleDependencies
): Promise<ReminderLifecycleResult> => {
  const dependencies = getDependencies(input);
  const currentPreferences = await dependencies.readPreferences();
  const languageChanged =
    lastLifecycleLanguage !== null && lastLifecycleLanguage !== dependencies.language;
  const timeZoneChanged =
    lastLifecycleTimeZone !== null && lastLifecycleTimeZone !== dependencies.timeZone;

  const reconcileResult = await dependencies.reconcileSchedule({
    reminder: {
      ...currentPreferences.reminder,
      timezone: currentPreferences.reminder.timezone ?? dependencies.timeZone,
    },
    previousReminder: currentPreferences.reminder,
    language: dependencies.language,
    timeZone: dependencies.timeZone,
    now: dependencies.now,
    forceReschedule: languageChanged || timeZoneChanged,
    notifications: dependencies.notifications,
  });

  const nextPreferences = reconcileResult.didUpdate
    ? await dependencies.persistPreferences({
        ...currentPreferences,
        reminder: reconcileResult.reminder,
      })
    : currentPreferences;

  if (reconcileResult.didUpdate) {
    await appendOfflineOperation(
      {
        opId: `offline-op:habit-preferences:${nextPreferences.updatedAt}`,
        userId: null,
        type: "habit_preferences",
        payload: {
          preferences: nextPreferences,
        },
      },
      undefined,
      nextPreferences.updatedAt
    );
  }

  captureLifecycleContext(dependencies.language, dependencies.timeZone);

  return {
    preferences: nextPreferences,
    permissionState: reconcileResult.permissionState,
    status: reconcileResult.status,
  };
};

export const updateReminderSettings = async (
  settings: ReminderSettingsUpdate,
  input?: ReminderLifecycleDependencies
): Promise<ReminderLifecycleResult> => {
  const dependencies = getDependencies(input);
  const currentPreferences = await dependencies.readPreferences();
  const updatedReminder = {
    ...currentPreferences.reminder,
    enabled:
      typeof settings.enabled === "boolean"
        ? settings.enabled
        : currentPreferences.reminder.enabled,
    localTime: settings.localTime ?? currentPreferences.reminder.localTime,
    timezone: dependencies.timeZone,
  };

  const reconcileResult = await dependencies.reconcileSchedule({
    reminder: updatedReminder,
    previousReminder: currentPreferences.reminder,
    language: dependencies.language,
    timeZone: dependencies.timeZone,
    now: dependencies.now,
    forceReschedule: true,
    notifications: dependencies.notifications,
  });

  const nextPreferences = await dependencies.persistPreferences({
    ...currentPreferences,
    reminder: reconcileResult.reminder,
  });
  await appendOfflineOperation(
    {
      opId: `offline-op:habit-preferences:${nextPreferences.updatedAt}`,
      userId: null,
      type: "habit_preferences",
      payload: {
        preferences: nextPreferences,
      },
    },
    undefined,
    nextPreferences.updatedAt
  );

  captureLifecycleContext(dependencies.language, dependencies.timeZone);

  return {
    preferences: nextPreferences,
    permissionState: reconcileResult.permissionState,
    status: reconcileResult.status,
  };
};
