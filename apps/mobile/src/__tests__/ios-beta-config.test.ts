import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

type ExpoAppConfig = {
  expo?: {
    version?: string;
    plugins?: Array<string | [string, Record<string, unknown>]>;
    ios?: {
      bundleIdentifier?: string;
      buildNumber?: string;
      infoPlist?: {
        NSMicrophoneUsageDescription?: string;
      };
    };
  };
};

type EasConfig = {
  cli?: {
    version?: string;
    appVersionSource?: string;
  };
  build?: Record<
    string,
    {
      developmentClient?: boolean;
      distribution?: string;
      autoIncrement?: boolean;
      ios?: {
        simulator?: boolean;
      };
    }
  >;
  submit?: {
    production?: {
      ios?: Record<string, unknown>;
    };
  };
};

const projectRoot = path.resolve(process.cwd(), "../..");
const appJsonPath = path.join(projectRoot, "apps/mobile/app.json");
const easJsonPath = path.join(projectRoot, "apps/mobile/eas.json");
const nativeBuildFixesPluginPath = path.join(
  projectRoot,
  "apps/mobile/plugins/withNativeBuildFixes.js"
);
const phase35Root = path.join(projectRoot, ".planning/phases/35-iphone-beta-build-path");

const readAppConfig = (): ExpoAppConfig => {
  return JSON.parse(readFileSync(appJsonPath, "utf8")) as ExpoAppConfig;
};

const readEasConfig = (): EasConfig => {
  return JSON.parse(readFileSync(easJsonPath, "utf8")) as EasConfig;
};

describe("IOS-01 iPhone beta config", () => {
  it("uses a deliberate iOS bundle identifier for beta install work", () => {
    const bundleIdentifier = readAppConfig().expo?.ios?.bundleIdentifier;

    expect(bundleIdentifier).toBe("com.bekmj.nomadlingo");
    expect(bundleIdentifier).toMatch(/^[a-z][a-z0-9]*(\.[a-z][a-z0-9-]*)+$/);
    expect(bundleIdentifier).not.toContain("anonymous");
    expect(bundleIdentifier).not.toContain("_");
    expect(readAppConfig().expo?.ios?.buildNumber).toMatch(/^\d+$/);
  });

  it("declares microphone permission copy for iOS speaking practice", () => {
    expect(readAppConfig().expo?.ios?.infoPlist?.NSMicrophoneUsageDescription).toContain(
      "microphone"
    );
  });

  it("reapplies the repo-owned EXAV prefix patch after pod install", () => {
    const pluginSource = readFileSync(nativeBuildFixesPluginPath, "utf8");

    expect(readAppConfig().expo?.plugins).toContain("./plugins/withNativeBuildFixes");
    expect(pluginSource).toContain("apply_exav_prefix_patch!");
    expect(pluginSource).toContain("EXAV-prefix.pch");
    expect(pluginSource).toContain("withInfoPlist");
    expect(pluginSource).toContain("NSMicrophoneUsageDescription");
  });

  it("defines EAS internal and production build profiles for iOS beta work", () => {
    const easConfig = readEasConfig();

    expect(easConfig.cli?.appVersionSource).toBe("local");
    expect(easConfig.build?.development).toMatchObject({
      developmentClient: true,
      distribution: "internal",
      ios: {
        simulator: false,
      },
    });
    expect(easConfig.build?.preview).toMatchObject({
      distribution: "internal",
      ios: {
        simulator: false,
      },
    });
    expect(easConfig.build?.production).toMatchObject({
      autoIncrement: true,
    });
    expect(easConfig.submit?.production?.ios).toEqual({});
  });

  it("keeps the local iPhone install runbook and evidence scaffold in place", () => {
    const runbookPath = path.join(phase35Root, "35-LOCAL-IPHONE-RUNBOOK.md");
    const evidenceReadmePath = path.join(phase35Root, "evidence/README.md");

    expect(existsSync(runbookPath)).toBe(true);
    expect(existsSync(evidenceReadmePath)).toBe(true);

    const runbook = readFileSync(runbookPath, "utf8");
    const evidenceReadme = readFileSync(evidenceReadmePath, "utf8");

    expect(runbook).toContain("Developer Mode");
    expect(runbook).toContain("expo run:ios --device");
    expect(runbook).toContain("com.bekmj.nomadlingo");
    expect(evidenceReadme).toContain("device-profile.md");
    expect(evidenceReadme).toContain("both-directions-notes.md");
  });

  it("keeps the TestFlight runbook in place without committing Apple secrets", () => {
    const testFlightRunbookPath = path.join(phase35Root, "35-TESTFLIGHT-RUNBOOK.md");

    expect(existsSync(testFlightRunbookPath)).toBe(true);

    const runbook = readFileSync(testFlightRunbookPath, "utf8");

    expect(runbook).toContain("App Store Connect");
    expect(runbook).toContain("TestFlight");
    expect(runbook).toContain("EAS");
    expect(runbook).toContain("bundle ID");
    expect(runbook).toContain("organization");
    expect(runbook).toContain("User-provided secrets");
  });
});
