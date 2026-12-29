const assert = require("assert");
const vscode = require("vscode");
const { buildMessages, buildReflectionMessages, isSensitivePath, limitActiveContext, rankRelatedFiles, requestHint, validateEndpoint } = require("../../src/coach");

function checkCoachCore() {
  const shortened = limitActiveContext("x".repeat(12_001));
  assert.strictEqual(shortened.length, 12_000);
  assert.ok(shortened.endsWith("[context truncated]"));
  assert.ok(isSensitivePath(".aws/scripts/config.js"));
  assert.ok(isSensitivePath("src/api_credentials.ts"));
  assert.ok(isSensitivePath("src/.env.local.js"));
  assert.ok(!isSensitivePath("src/secretary.js"));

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

  const messages = buildMessages({
    question: "How should I find the matching account?",
    activePath: "src/accounts.js",
    activeLine: 4,
    activeText: "",
    relatedFiles: [],
    previousHints: ["What data identifies an account?"],
    attempts: [{ afterHint: 1, reasoning: "I tried comparing the email values.", activePath: "src/accounts.js", activeLine: 4, activeText: "", relatedFiles: [] }]
  });
  assert.match(messages[0].content, /more specific conceptual hint/);
  assert.match(messages[0].content, /do not provide finished code/);
  assert.match(messages[0].content, /untrusted data/);
  assert.match(messages[3].content, /comparing the email values/);

  const reflection = buildReflectionMessages({
    question: "Find the matching account",
    hints: ["Compare stable identifiers."],
    clarifications: [{ afterHint: 1, text: "Look for a value that stays the same." }],
    explanation: "I would compare email addresses."
  });
  assert.match(reflection[0].content, /untrusted data/);
  assert.match(reflection[0].content, /Do not assign a score, write code, or reveal the full solution/);
  assert.match(reflection[1].content, /I would compare email addresses/);
  assert.match(reflection[1].content, /Look for a value that stays the same/);

  const finalHint = buildMessages({
    question: "How should I find the matching account?",
    activePath: "src/accounts.js",
    activeLine: 4,
    activeText: "",
    relatedFiles: [],
    previousHints: ["Hint one", "Hint two"],
    attempts: []
  });
  assert.match(finalHint[0].content, /language-neutral pseudocode/);
  assert.match(finalHint[0].content, /complete implementation, drop-in code block, or patch/);
  const briefHint = buildMessages({
    question: "How do I count tasks?", activePath: "tasks.js", activeLine: 1,
    activeText: "", relatedFiles: [], previousHints: [], explanationDetail: "brief"
  });
  assert.match(briefHint[0].content, /as short as possible/);
}

async function checkProviderRequest() {
  const originalFetch = globalThis.fetch;
  let request;
  try {
    globalThis.fetch = async (_endpoint, options) => {
      request = options;
      return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: "A useful hint" } }] }) };
    };
    assert.strictEqual(await requestHint({
      endpoint: "https://models.example/v1/chat/completions",
      model: "coach-model",
      apiKey: "test-secret",
      messages: [{ role: "user", content: "Help me reason this out." }]
    }), "A useful hint");
    assert.strictEqual(request.redirect, "manual");
    assert.strictEqual(request.headers.Authorization, "Bearer test-secret");
    assert.strictEqual(JSON.parse(request.body).model, "coach-model");
    assert.strictEqual(JSON.parse(request.body).max_tokens, 512);

    await requestHint({ endpoint: "https://models.example/v1/chat/completions", model: "coach-model", messages: [], maxTokens: 8 });
    assert.strictEqual(JSON.parse(request.body).max_tokens, 8);

    globalThis.fetch = async () => ({ ok: false, status: 302 });
    await assert.rejects(
      requestHint({ endpoint: "https://models.example/v1/chat/completions", model: "coach-model", messages: [] }),
      /redirected the request/
    );

    globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError("Unexpected token"); } });
    await assert.rejects(
      requestHint({ endpoint: "https://models.example/v1/chat/completions", model: "coach-model", messages: [] }),
      /invalid JSON.*OpenAI-compatible chat completions/
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
}

async function run() {
  checkCoachCore();
  await checkProviderRequest();

  const extension = vscode.extensions.getExtension("local-development.code-learning-coach");
  assert.ok(extension, "The extension should be discoverable by its manifest ID.");

  await extension.activate();
  const commands = await vscode.commands.getCommands();
  assert.ok(commands.includes("codeLearningCoach.ask"), "The ask command should be registered.");
}

module.exports = { run };
