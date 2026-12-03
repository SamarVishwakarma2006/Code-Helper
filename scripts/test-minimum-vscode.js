const path = require("path");
const { runTests } = require("@vscode/test-electron");

runTests({
  version: "1.90.0",
  extensionDevelopmentPath: path.resolve(__dirname, ".."),
  extensionTestsPath: path.resolve(__dirname, "../test/suite/index.js")
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
