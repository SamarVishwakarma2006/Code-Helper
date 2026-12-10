const assert = require("assert");
const vscode = require("vscode");
const { rankRelatedFiles, validateEndpoint } = require("../../src/coach");

function checkCoachCore() {
  const related = rankRelatedFiles("find email", "", [
    { path: "src/accounts.js", text: "email ".repeat(1_000) },
    { path: "src/countTasks.js", text: "function countTasks(tasks) { return tasks.length; }" }
  ], 2);

  assert.strictEqual(related.length, 1);
  assert.strictEqual(related[0].path, "src/accounts.js");
  assert.strictEqual(related[0].contextStartLine, 1);
  assert.ok(related[0].text.length <= 4_000, "Related excerpts should stay within the configured limit.");

  assert.strictEqual(validateEndpoint("http://localhost:4312/v1/chat").hostname, "localhost");
  assert.throws(() => validateEndpoint("http://example.com"), /HTTPS/);
  assert.throws(() => validateEndpoint("https://user:secret@example.com"), /credentials/);
}

async function run() {
  checkCoachCore();

  const extension = vscode.extensions.getExtension("local-development.code-learning-coach");
  assert.ok(extension, "The extension should be discoverable by its manifest ID.");

  await extension.activate();
  const commands = await vscode.commands.getCommands();
  assert.ok(commands.includes("codeLearningCoach.ask"), "The ask command should be registered.");
}

module.exports = { run };
