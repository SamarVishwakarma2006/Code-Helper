const assert = require("assert");
const vscode = require("vscode");

async function run() {
  const extension = vscode.extensions.getExtension("local-development.code-learning-coach");
  assert.ok(extension, "The extension should be discoverable by its manifest ID.");

  await extension.activate();
  const commands = await vscode.commands.getCommands();
  assert.ok(commands.includes("codeLearningCoach.ask"), "The ask command should be registered.");
}

module.exports = { run };
