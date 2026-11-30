const vscode = require("vscode");
const { buildMessages, rankRelatedFiles, requestHint } = require("./coach");

const SECRET_KEY = "codeLearningCoach.apiKey";
const CODE_GLOB = "**/*.{js,jsx,ts,tsx,mjs,cjs,py,java,go,rs,cs,cpp,c,h,html,css}";
const EXCLUDED = "**/{node_modules,.git,dist,build,vendor,.next,.venv}/**";
const MAX_FILE_BYTES = 80_000;
let session;

function activate(context) {
  const output = vscode.window.createOutputChannel("Code Learning Coach");
  context.subscriptions.push(output);

  context.subscriptions.push(
    vscode.commands.registerCommand("codeLearningCoach.setApiKey", async () => {
      const value = await vscode.window.showInputBox({
        title: "Set model API key",
        prompt: "Stored in this editor's secret storage. Leave blank to cancel.",
        password: true,
        ignoreFocusOut: true
      });
      if (value) {
        await context.secrets.store(SECRET_KEY, value);
        vscode.window.showInformationMessage("Model API key saved in editor secret storage.");
      }
    }),
    vscode.commands.registerCommand("codeLearningCoach.clearApiKey", async () => {
      await context.secrets.delete(SECRET_KEY);
      vscode.window.showInformationMessage("Model API key cleared.");
    }),
    vscode.commands.registerCommand("codeLearningCoach.checkProvider", () => checkProvider(context)),
    vscode.commands.registerCommand("codeLearningCoach.ask", () => askForHint(context, output)),
    vscode.commands.registerCommand("codeLearningCoach.nextHint", () => revealNextHint(context, output))
  );
}

async function checkProvider(context) {
  const config = vscode.workspace.getConfiguration("codeLearningCoach");
  const endpoint = config.get("endpoint", "").trim();
  const model = config.get("model", "").trim();
  if (!endpoint || !model) {
    vscode.window.showErrorMessage("Set the model endpoint and model name in Settings first.");
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  await vscode.window.withProgress({
    location: vscode.ProgressLocation.Notification,
    title: "Checking model connection…",
    cancellable: true
  }, async (_progress, token) => {
    const cancel = token.onCancellationRequested(() => controller.abort());
    try {
      await requestHint({
        endpoint,
        model,
        apiKey: await context.secrets.get(SECRET_KEY),
        messages: [
          { role: "system", content: "Reply with the single word OK." },
          { role: "user", content: "Check connection." }
        ],
        signal: controller.signal
      });
      vscode.window.showInformationMessage("Model connection works. No project files were sent.");
    } catch (error) {
      const message = error.name === "AbortError" ? "Connection check timed out or was cancelled." : error.message;
      vscode.window.showErrorMessage(message);
    } finally {
      cancel.dispose();
      clearTimeout(timeout);
    }
  });
}

async function askForHint(context, output) {
  const question = await vscode.window.showInputBox({
    title: "What are you working on?",
    prompt: "Describe the task or confusion. The coach will give a hint, not write the solution.",
    ignoreFocusOut: true
  });
  if (!question?.trim()) return;

  const editor = vscode.window.activeTextEditor;
  const activePath = editor?.document.uri.fsPath || "";
  const activeText = editor
    ? (editor.selection.isEmpty ? editor.document.getText() : editor.document.getText(editor.selection)).slice(0, 12_000)
    : "";
  const relatedFiles = await collectRelatedFiles(question, activeText, activePath);
  const chosen = await confirmContext(activePath, activeText, relatedFiles);
  if (!chosen) return;

  session = {
    question,
    activePath: chosen.includeActive ? activePath : "",
    activeText: chosen.includeActive ? activeText : "",
    relatedFiles: chosen.relatedFiles,
    hints: []
  };
  await generateHint(context, output, false);
}

async function collectRelatedFiles(question, activeText, activePath) {
  const maxFiles = vscode.workspace.getConfiguration("codeLearningCoach").get("maxContextFiles", 3);
  const uris = await vscode.workspace.findFiles(CODE_GLOB, EXCLUDED, 120);
  const files = [];
  let bytesRead = 0;
  for (const uri of uris) {
    const path = vscode.workspace.asRelativePath(uri);
    if (uri.fsPath === activePath) continue;
    try {
      const data = await vscode.workspace.fs.readFile(uri);
      if (data.byteLength > MAX_FILE_BYTES || bytesRead + data.byteLength > 1_000_000) continue;
      bytesRead += data.byteLength;
      files.push({ path, text: Buffer.from(data).toString("utf8").slice(0, 4_000) });
    } catch {
      // Unreadable files are omitted from optional project context.
    }
  }
  return rankRelatedFiles(question, activeText, files, maxFiles);
}

async function confirmContext(activePath, activeText, relatedFiles) {
  const items = [];
  if (activeText) {
    items.push({
      label: activePath ? vscode.workspace.asRelativePath(activePath) : "Current selection",
      description: "Active editor context",
      detail: activeText.slice(0, 180).replace(/\s+/g, " "),
      kind: "active"
    });
  }
  items.push(...relatedFiles.map((file) => ({
    label: file.path,
    description: "Related project example",
    detail: file.text.slice(0, 180).replace(/\s+/g, " "),
    kind: "related",
    file
  })));

  if (!items.length) {
    const answer = await vscode.window.showWarningMessage(
      "No code context was found. Send only your question to the configured model?",
      { modal: true },
      "Send question"
    );
    return answer === "Send question" ? { includeActive: false, relatedFiles: [] } : null;
  }

  const selected = await vscode.window.showQuickPick(items, {
    canPickMany: true,
    title: "Choose code to include in your request",
    placeHolder: "Selected files and excerpts will be sent to your configured model"
  });
  if (!selected) return null;
  return {
    includeActive: selected.some((item) => item.kind === "active"),
    relatedFiles: selected.filter((item) => item.kind === "related").map((item) => item.file)
  };
}

async function generateHint(context, output, isNext) {
  const config = vscode.workspace.getConfiguration("codeLearningCoach");
  const endpoint = config.get("endpoint", "").trim();
  const model = config.get("model", "").trim();
  const apiKey = await context.secrets.get(SECRET_KEY);
  if (!endpoint || !model) {
    vscode.window.showErrorMessage("Set the model endpoint and model name in Settings before asking for a hint.");
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60_000);
  await vscode.window.withProgress({
    location: vscode.ProgressLocation.Notification,
    title: isNext ? "Preparing the next hint…" : "Thinking through a hint…",
    cancellable: true
  }, async (_progress, token) => {
    const cancel = token.onCancellationRequested(() => controller.abort());
    try {
      const answer = await requestHint({
        endpoint,
        model,
        apiKey,
        messages: buildMessages({ ...session, previousHints: session.hints }),
        signal: controller.signal
      });
      session.hints.push(answer);
      output.clear();
      output.appendLine(`Question: ${session.question}\n`);
      output.appendLine(`Hint ${session.hints.length}\n`);
      output.appendLine(answer);
      output.show(true);
    } catch (error) {
      const message = error.name === "AbortError" ? "Request cancelled or timed out." : error.message;
      vscode.window.showErrorMessage(message);
    } finally {
      cancel.dispose();
      clearTimeout(timeout);
    }
  });
}

async function revealNextHint(context, output) {
  if (!session) {
    vscode.window.showInformationMessage("Ask for a hint first.");
    return;
  }
  if (session.hints.length >= 3) {
    vscode.window.showInformationMessage("You have reached the last hint level. Start a new question to reset.");
    return;
  }
  await generateHint(context, output, true);
}

function deactivate() {
  session = undefined;
}

module.exports = { activate, deactivate };
