const { withDangerousMod, withInfoPlist } = require("@expo/config-plugins");
const fs = require("node:fs");
const path = require("node:path");

const MICROPHONE_USAGE =
  "Mongolish uses the microphone for optional pronunciation practice.";

const EXAV_PATCH_HELPER = `
def apply_exav_prefix_patch!(project_root)
  patch_template = File.join(project_root, 'scripts', 'patches', 'EXAV-prefix.pch')
  patch_target = File.join(project_root, 'ios', 'Pods', 'Target Support Files', 'EXAV', 'EXAV-prefix.pch')

  unless File.exist?(patch_template)
    Pod::UI.warn "Missing repo-owned EXAV prefix patch template: #{patch_template}"
    return
  end

  FileUtils.mkdir_p(File.dirname(patch_target))
  FileUtils.cp(patch_template, patch_target)
  Pod::UI.puts "Applied repo-owned EXAV prefix patch: #{patch_target}"
end
`;

const withMicrophoneUsageDescription = (config) =>
  withInfoPlist(config, (modConfig) => {
    modConfig.modResults.NSMicrophoneUsageDescription = MICROPHONE_USAGE;
    return modConfig;
  });

const ensurePodfilePatch = (podfileSource) => {
  let nextSource = podfileSource;

  if (!nextSource.includes("require 'fileutils'")) {
    nextSource = nextSource.replace("require 'json'\n", "require 'json'\nrequire 'fileutils'\n");
  }

  if (!nextSource.includes("def apply_exav_prefix_patch!")) {
    nextSource = nextSource.replace(
      "\nENV['EX_DEV_CLIENT_NETWORK_INSPECTOR']",
      `${EXAV_PATCH_HELPER}\nENV['EX_DEV_CLIENT_NETWORK_INSPECTOR']`
    );
  }

  if (!nextSource.includes("apply_exav_prefix_patch!(project_root)")) {
    nextSource = nextSource.replace(
      "      :ccache_enabled => ccache_enabled?(podfile_properties),\n    )\n  end",
      "      :ccache_enabled => ccache_enabled?(podfile_properties),\n    )\n    apply_exav_prefix_patch!(project_root)\n  end"
    );
  }

  return nextSource;
};

const withExavPrefixPatchHook = (config) =>
  withDangerousMod(config, [
    "ios",
    async (modConfig) => {
      const podfilePath = path.join(modConfig.modRequest.platformProjectRoot, "Podfile");

      if (!fs.existsSync(podfilePath)) {
        return modConfig;
      }

      const podfileSource = fs.readFileSync(podfilePath, "utf8");
      const nextSource = ensurePodfilePatch(podfileSource);

      if (nextSource !== podfileSource) {
        fs.writeFileSync(podfilePath, nextSource);
      }

      return modConfig;
    },
  ]);

const withNativeBuildFixes = (config) => {
  config = withMicrophoneUsageDescription(config);
  config = withExavPrefixPatchHook(config);
  return config;
};

module.exports = withNativeBuildFixes;
