const fs = require("fs");
const os = require("os");
const path = require("path");
const { runTests } = require("@vscode/test-electron");

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "learning-coach-vscode-test-"));

runTests({
  version: "1.90.0",
  extensionDevelopmentPath: `"${path.resolve(__dirname, "..")}"`,
  extensionTestsPath: `"${path.resolve(__dirname, "../test/suite/index.js")}"`,
  launchArgs: [
    `--user-data-dir="${path.join(profile, "user-data")}"`,
    `--extensions-dir="${path.join(profile, "extensions")}"`
  ]
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => fs.rmSync(profile, { recursive: true, force: true }));
