const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const jestBin = require.resolve("jest/bin/jest");
const resolveFromJestInstall = (request) =>
  require.resolve(request, {
    paths: [path.dirname(jestBin)],
  });
const args = process.argv.slice(2);

const patchJestTryRealpath = () => {
  const patchFile = (targetPath) => {
    const source = fs.readFileSync(targetPath, "utf8");
    const unsafeSnippet = "path = _gracefulFs().realpathSync.native(path);";

    if (!source.includes(unsafeSnippet)) {
      return;
    }

    const safeSnippet = [
      "const realpathSync = _gracefulFs().realpathSync || require('fs').realpathSync;",
      "    if (realpathSync && typeof realpathSync.native === 'function') {",
      "      path = realpathSync.native(path);",
      "    } else {",
      "      path = realpathSync(path);",
      "    }",
    ].join("\n    ");

    fs.writeFileSync(targetPath, source.replace(unsafeSnippet, safeSnippet), "utf8");
  };

  const jestUtilMain = resolveFromJestInstall("jest-util");
  const tryRealpathPath = path.join(path.dirname(jestUtilMain), "tryRealpath.js");
  patchFile(tryRealpathPath);

  const realTryRealpathPath = fs.realpathSync(tryRealpathPath);
  if (realTryRealpathPath !== tryRealpathPath) {
    patchFile(realTryRealpathPath);
  }
};

patchJestTryRealpath();

if (args[0] === "--") {
  args.shift();
}

for (let index = 0; index < args.length; index += 1) {
  if (args[index].startsWith("--testPathPattern=")) {
    args[index] = args[index].replace("--testPathPattern=", "--testPathPatterns=");
  } else if (args[index] === "--testPathPattern") {
    args[index] = "--testPathPatterns";
  }
}

const result = spawnSync(process.execPath, [jestBin, ...args], {
  stdio: "inherit",
});

process.exit(result.status ?? 1);
