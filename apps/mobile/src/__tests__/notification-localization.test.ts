import {
  buildReminderNotificationContent,
  ReminderTranslationOptions,
} from "../features/habits/notifications/reminderScheduler";
import { i18n, initializeI18n } from "../i18n";
import mnProgress from "../i18n/locales/mn/progress.json";

interface LocaleObject {
  [key: string]: string | LocaleObject;
}

type LocaleValue = string | LocaleObject;

const hasPath = (source: Record<string, LocaleValue>, path: string): boolean => {
  return path.split(".").every((segment, index, parts) => {
    const parentPath = parts.slice(0, index);
    let cursor: LocaleValue = source;

    for (const item of parentPath) {
      if (typeof cursor !== "object" || cursor === null || !(item in cursor)) {
        return false;
      }
      cursor = (cursor as Record<string, LocaleValue>)[item];
    }

    return typeof cursor === "object" && cursor !== null && segment in cursor;
  });
};

describe("PROG-05 reminder notification localization", () => {
  it("registers required Mongolian reminder localization keys", () => {
    const progressLocale = mnProgress as Record<string, LocaleValue>;
    const requiredKeys = [
      "home.reminderTitle",
      "home.reminderToggleLabel",
      "home.reminderEnabled",
      "home.reminderDisabled",
      "home.reminderTimeLabel",
      "home.reminderPermissionDenied",
      "reminder.notificationTitle",
      "reminder.notificationBody",
    ];
    const missingKeys = requiredKeys.filter((key) => !hasPath(progressLocale, key));

    expect(missingKeys).toEqual([]);
  });

  it("composes reminder payload copy from i18n keys for the active language", async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
    const mongolianContent = buildReminderNotificationContent({
      language: "mn",
    });

    await i18n.changeLanguage("en");
    const englishContent = buildReminderNotificationContent({
      language: "en",
    });

    expect(mongolianContent.title).toBe(
      i18n.t("reminder.notificationTitle", {
        ns: "progress",
        lng: "mn",
      })
    );
    expect(englishContent.body).toBe(
      i18n.t("reminder.notificationBody", {
        ns: "progress",
        lng: "en",
      })
    );
  });

  it("passes reminder keys and language through translation provider", () => {
    const translate = jest.fn(
      (key: string, options: ReminderTranslationOptions) => `${options.lng}:${key}`
    );

    const payload = buildReminderNotificationContent({
      language: "mn",
      translate,
    });

    expect(translate).toHaveBeenCalledWith(
      "reminder.notificationTitle",
      expect.objectContaining({
        ns: "progress",
        lng: "mn",
      })
    );
    expect(translate).toHaveBeenCalledWith(
      "reminder.notificationBody",
      expect.objectContaining({
        ns: "progress",
        lng: "mn",
      })
    );
    expect(payload).toEqual({
      title: "mn:reminder.notificationTitle",
      body: "mn:reminder.notificationBody",
    });
  });
});
