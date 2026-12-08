import enAuth from "../i18n/locales/en/auth.json";
import enCommon from "../i18n/locales/en/common.json";
import enOnboarding from "../i18n/locales/en/onboarding.json";
import mnAuth from "../i18n/locales/mn/auth.json";
import mnCommon from "../i18n/locales/mn/common.json";
import mnOnboarding from "../i18n/locales/mn/onboarding.json";
import {
  PHASE_ONE_GLOSSARY_TERM_KEYS,
  PHASE_ONE_ONBOARDING_KEYS,
  PHASE_ONE_SHELL_KEYS,
} from "../i18n/glossary";
import { i18n, initializeI18n } from "../i18n";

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

const flattenKeys = (value: LocaleValue, prefix = ""): string[] => {
  if (typeof value !== "object" || value === null) {
    return [prefix];
  }

  return Object.entries(value).flatMap(([key, nested]) => {
    const nextPrefix = prefix ? `${prefix}.${key}` : key;
    return flattenKeys(nested, nextPrefix);
  });
};

describe("LOCL-01 Mongolian coverage contract", () => {
  const mnLocale = mnCommon as Record<string, LocaleValue>;
  const enLocale = enCommon as Record<string, LocaleValue>;
  const mnOnboardingLocale = mnOnboarding as Record<string, LocaleValue>;
  const enOnboardingLocale = enOnboarding as Record<string, LocaleValue>;
  const mnAuthLocale = mnAuth as Record<string, LocaleValue>;
  const enAuthLocale = enAuth as Record<string, LocaleValue>;

  it("contains every key from the English reference locale", () => {
    const allEnKeys = flattenKeys(enLocale);
    const missingMnKeys = allEnKeys.filter((key) => !hasPath(mnLocale, key));

    expect(missingMnKeys).toEqual([]);
  });

  it("contains all required shell keys used by phase 1 routes", () => {
    const missingShellKeys = PHASE_ONE_SHELL_KEYS.filter((key) => !hasPath(mnLocale, key));

    expect(missingShellKeys).toEqual([]);
  });

  it("contains all canonical glossary keys for terminology consistency", () => {
    const glossaryKeys = PHASE_ONE_GLOSSARY_TERM_KEYS;
    const missingMnGlossary = glossaryKeys.filter((key) => !hasPath(mnLocale, key));
    const missingEnGlossary = glossaryKeys.filter((key) => !hasPath(enLocale, key));

    expect(missingMnGlossary).toEqual([]);
    expect(missingEnGlossary).toEqual([]);
  });

  it("contains all onboarding keys used by phase 1 onboarding screens", () => {
    const missingOnboardingKeys = PHASE_ONE_ONBOARDING_KEYS.filter(
      (key) => !hasPath(mnOnboardingLocale, key)
    );

    expect(missingOnboardingKeys).toEqual([]);
  });

  it("keeps English onboarding coverage in sync with Mongolian onboarding", () => {
    const allMnOnboardingKeys = flattenKeys(mnOnboardingLocale);
    const missingEnOnboardingKeys = allMnOnboardingKeys.filter(
      (key) => !hasPath(enOnboardingLocale, key)
    );

    expect(missingEnOnboardingKeys).toEqual([]);
  });

  it("keeps English auth coverage in sync with Mongolian auth", () => {
    const allMnAuthKeys = flattenKeys(mnAuthLocale);
    const missingEnAuthKeys = allMnAuthKeys.filter((key) => !hasPath(enAuthLocale, key));

    expect(missingEnAuthKeys).toEqual([]);
  });

  it("bootstraps shell copy in Mongolian by default", async () => {
    await initializeI18n();

    const mongolianLoadingLabel = (mnCommon as any).shell.routes.loading as string;
    const englishLoadingLabel = (enCommon as any).shell.routes.loading as string;
    const mongolianWelcomeTitle = (mnOnboarding as any).welcome.title as string;

    expect(i18n.language).toBe("mn");
    expect(i18n.t("shell.routes.loading")).toBe(mongolianLoadingLabel);
    expect(i18n.t("shell.routes.loading")).not.toBe(englishLoadingLabel);
    expect(i18n.t("welcome.title", { ns: "onboarding" })).toBe(mongolianWelcomeTitle);
  });
});
