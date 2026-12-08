import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PHASE_ONE_GLOSSARY_KEYS } from "../i18n/glossary";

const welcomeScreenPath = join(
  __dirname,
  "..",
  "features",
  "onboarding",
  "screens",
  "WelcomeScreen.tsx"
);
const completeScreenPath = join(
  __dirname,
  "..",
  "features",
  "onboarding",
  "screens",
  "OnboardingCompleteScreen.tsx"
);

describe("LOCL-03 terminology consistency", () => {
  const welcomeSource = readFileSync(welcomeScreenPath, "utf8");
  const completeSource = readFileSync(completeScreenPath, "utf8");
  const combinedSource = `${welcomeSource}\n${completeSource}`;

  it("routes all canonical core terms through glossary key references", () => {
    expect(combinedSource).toContain("PHASE_ONE_GLOSSARY_KEYS.lesson");
    expect(combinedSource).toContain("PHASE_ONE_GLOSSARY_KEYS.unit");
    expect(combinedSource).toContain("PHASE_ONE_GLOSSARY_KEYS.streak");
    expect(combinedSource).toContain("PHASE_ONE_GLOSSARY_KEYS.goal");
    expect(PHASE_ONE_GLOSSARY_KEYS).toMatchObject({
      lesson: "glossary.lesson",
      unit: "glossary.unit",
      streak: "glossary.streak",
      goal: "glossary.goal",
    });
  });

  it("does not hardcode Mongolian core term literals in onboarding screens", () => {
    expect(combinedSource).not.toMatch(/Хичээл|Нэгж|Тасралтгүй өдөр|Өдрийн зорилго/);
  });
});
