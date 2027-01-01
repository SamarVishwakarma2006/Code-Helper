const vscode = require("vscode");
const crypto = require("crypto");
const { buildMessages, buildClarificationMessages, buildReflectionMessages, isSensitivePath, limitActiveContext, rankRelatedFiles, requestHint, validateEndpoint } = require("./coach");

const SECRET_KEY = "codeLearningCoach.apiKey";
const CODE_GLOB = "**/*.{js,jsx,ts,tsx,mjs,cjs,py,java,go,rs,cs,cpp,c,h,html,css}";
const EXCLUDED = "**/{node_modules,.git,dist,build,vendor,.next,.venv,.brud,.codex,.agents}/**";
const ACTIVE_CONTEXT_LINES_AROUND_CURSOR = 5;
const MAX_LEARNER_INPUT_CHARS = 4_000;
const MAX_FILES_TO_SCAN = 120;
const MAX_FILE_BYTES = 80_000;
const MAX_TOTAL_READ_BYTES = 1_000_000;
const PROVIDER_CHECK_TIMEOUT_MS = 20_000;
const COACHING_REQUEST_TIMEOUT_MS = 60_000;
let session;
let sessionGeneration = 0;
let panel;
let contextPanel;
let activeRequestController;

function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand("codeLearningCoach.setEndpoint", async () => {
      const config = vscode.workspace.getConfiguration("codeLearningCoach");
      const value = await vscode.window.showInputBox({
        title: "Set model endpoint",
        prompt: "Enter your chat completions endpoint URL.",
        value: config.get("endpoint", ""),
        ignoreFocusOut: true,
        validateInput: (input) => {
          try { validateEndpoint(input.trim()); }
          catch (error) { return error.message; }
        }
      });
      if (!value?.trim()) return;
      await config.update("endpoint", value.trim(), vscode.ConfigurationTarget.Global);
      vscode.window.showInformationMessage("Model endpoint saved in User Settings.");
    }),
    vscode.commands.registerCommand("codeLearningCoach.setModel", async () => {
      const config = vscode.workspace.getConfiguration("codeLearningCoach");
      const value = await vscode.window.showInputBox({
        title: "Set model name",
        prompt: "Enter the model name accepted by your endpoint.",
        value: config.get("model", ""),
        ignoreFocusOut: true
      });
      if (!value?.trim()) return;
      await config.update("model", value.trim(), vscode.ConfigurationTarget.Global);
      vscode.window.showInformationMessage("Model name saved in User Settings.");
    }),
    vscode.commands.registerCommand("codeLearningCoach.setApiKey", async () => {
      const value = await vscode.window.showInputBox({
        title: "Set model API key",
        prompt: "Stored in this editor's secret storage. Leave blank to cancel.",
        password: true,
        ignoreFocusOut: true
      });
      const apiKey = value?.trim();
      if (apiKey) {
        await context.secrets.store(SECRET_KEY, apiKey);
        vscode.window.showInformationMessage("Model API key saved in editor secret storage.");
      }
    }),
    vscode.commands.registerCommand("codeLearningCoach.clearApiKey", async () => {
      await context.secrets.delete(SECRET_KEY);
      vscode.window.showInformationMessage("Model API key cleared.");
    }),
    vscode.commands.registerCommand("codeLearningCoach.clearSession", () => clearSession()),
    vscode.commands.registerCommand("codeLearningCoach.copyHostInfo", () => copyHostInfo(context)),
    vscode.commands.registerCommand("codeLearningCoach.checkProvider", () => checkProvider(context)),
    vscode.commands.registerCommand("codeLearningCoach.ask", () => askForHint(context)),
    vscode.commands.registerCommand("codeLearningCoach.nextHint", () => revealNextHint(context)),
    vscode.commands.registerCommand("codeLearningCoach.reviewAttempt", () => reviewAttempt(context)),
    vscode.commands.registerCommand("codeLearningCoach.checkUnderstanding", () => checkUnderstanding(context))
  );
}

async function copyHostInfo(context) {
  const report = {
    editor: vscode.env.appName,
    editorVersion: vscode.version,
    extensionId: context.extension.id,
    extensionVersion: context.extension.packageJSON.version,
    ui: vscode.env.uiKind === vscode.UIKind.Web ? "web" : "desktop",
    extensionHost: vscode.env.appHost,
    capabilities: {
      commands: typeof vscode.commands?.registerCommand === "function",
      inputBox: typeof vscode.window.showInputBox === "function",
      progress: typeof vscode.window.withProgress === "function",
      webviewPanel: typeof vscode.window.createWebviewPanel === "function",
      workspaceTrust: typeof vscode.workspace.isTrusted === "boolean",
      workspaceFileRead: typeof vscode.workspace.fs?.readFile === "function",
      workspaceFileSearch: typeof vscode.workspace.findFiles === "function",
      secureSecretStorage: typeof context.secrets?.store === "function" && typeof context.secrets?.get === "function",
      abortController: typeof globalThis.AbortController === "function",
      fetch: typeof globalThis.fetch === "function"
    }
  };
  const missing = Object.entries(report.capabilities)
    .filter(([, available]) => !available)
    .map(([name]) => name);
  report.missingCapabilities = missing;
  const status = missing.length ? `Missing checked APIs: ${missing.join(", ")}` : "All checked APIs detected";
  const choice = await vscode.window.showInformationMessage(
    `${report.editor} ${report.editorVersion} · ${report.ui} extension host · ${status}`,
    "Copy compatibility report"
  );
  if (choice === "Copy compatibility report") {
    await vscode.env.clipboard.writeText(JSON.stringify(report, null, 2));
    vscode.window.showInformationMessage("Compatibility report copied. It contains no project information and was not uploaded.");
  }
}

async function checkProvider(context) {
  const provider = getProviderSettings();
  if (!provider) return;

  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, PROVIDER_CHECK_TIMEOUT_MS);
  await vscode.window.withProgress({
    location: vscode.ProgressLocation.Notification,
    title: "Checking model connection…",
    cancellable: true
  }, async (_progress, token) => {
    const cancel = token.onCancellationRequested(() => controller.abort());
    try {
      await requestHint({
        endpoint: provider.endpoint,
        model: provider.model,
        apiKey: await context.secrets.get(SECRET_KEY),
        maxTokens: 8,
        messages: [
          { role: "system", content: "Reply with the single word OK." },
          { role: "user", content: "Check connection." }
        ],
        signal: controller.signal
      });
      vscode.window.showInformationMessage(`Connection to ${provider.label} works. No project files were sent.`);
    } catch (error) {
      if (error.name === "AbortError") {
        if (timedOut) vscode.window.showErrorMessage("Connection check timed out.");
        else vscode.window.showInformationMessage("Connection check cancelled.");
      } else {
        vscode.window.showErrorMessage(error.message);
      }
    } finally {
      cancel.dispose();
      clearTimeout(timeout);
    }
  });
}

function getProviderSettings() {
  const config = vscode.workspace.getConfiguration("codeLearningCoach");
  const endpoint = config.get("endpoint", "").trim();
  const model = config.get("model", "").trim();
  if (!model) {
    vscode.window.showErrorMessage("Set a model name, then retry.", "Set Model Name").then((choice) => {
      if (choice) return vscode.commands.executeCommand("codeLearningCoach.setModel");
    });
    return undefined;
  }
  try {
    const url = validateEndpoint(endpoint);
    return { endpoint, model, label: `${model} at ${url.host}` };
  } catch (error) {
    vscode.window.showErrorMessage(error.message, "Set Model Endpoint").then((choice) => {
      if (choice) return vscode.commands.executeCommand("codeLearningCoach.setEndpoint");
    });
    return undefined;
  }
}

async function askForHint(context) {
  const generation = ++sessionGeneration;
  closeContextPicker();
  const question = await vscode.window.showInputBox({
    title: "What are you working on?",
    prompt: "Describe the task or confusion. The coach will give a hint, not write the solution.",
    validateInput: (value) => value.length > MAX_LEARNER_INPUT_CHARS ? "Keep the question under 4,000 characters." : undefined,
    ignoreFocusOut: true
  });
  if (!question?.trim() || generation !== sessionGeneration) return;
  const provider = getProviderSettings();
  if (!provider) return;

  if (!vscode.workspace.isTrusted) {
    vscode.window.showInformationMessage(`Restricted Mode: your question will be sent to ${provider.label}; workspace files will not be read.`);
    cancelActiveRequest();
    session = {
      question,
      provider,
      activePath: "",
      activeLine: 1,
      activeText: "",
      relatedFiles: [],
      attempts: [],
      reflections: [],
      sources: [],
      hints: [],
      restrictedMode: true
    };
    await generateHint(context, false);
    return;
  }

  const { activePath, activeUri, activeLine, activeText } = getEditorContext(vscode.window.activeTextEditor);
  const relatedFiles = await collectRelatedFiles(question, activeText, activePath);
  if (generation !== sessionGeneration) return;
  const chosen = await confirmContext(activeUri, activeLine, activeText, relatedFiles, provider.label, { question });
  if (!chosen || generation !== sessionGeneration) return;

  cancelActiveRequest();
  session = {
    question,
    provider,
    activePath: chosen.includeActive ? contextPath(activeUri) : "",
    activeLine: chosen.includeActive ? activeLine : 1,
    activeText: chosen.includeActive ? activeText : "",
    relatedFiles: chosen.relatedFiles,
    attempts: [],
    reflections: [],
    restrictedMode: false,
    sources: contextSources(chosen, activeUri, activeLine, activeText),
    hints: []
  };
  await generateHint(context, false);
}

async function collectRelatedFiles(question, activeText, activePath) {
  const maxFiles = vscode.workspace.getConfiguration("codeLearningCoach").get("maxContextFiles", 3);
  if (maxFiles < 1) return [];
  const uris = await vscode.workspace.findFiles(CODE_GLOB, EXCLUDED, MAX_FILES_TO_SCAN);
  const files = [];
  let bytesRead = 0;
  for (const uri of uris) {
    const path = vscode.workspace.asRelativePath(uri);
    if (uri.fsPath === activePath || isSensitivePath(path)) continue;
    try {
      const stat = await vscode.workspace.fs.stat(uri);
      if (stat.size > MAX_FILE_BYTES || bytesRead + stat.size > MAX_TOTAL_READ_BYTES) continue;
      const data = await vscode.workspace.fs.readFile(uri);
      if (data.byteLength > MAX_FILE_BYTES || bytesRead + data.byteLength > MAX_TOTAL_READ_BYTES) continue;
      bytesRead += data.byteLength;
      files.push({ path, uri, text: Buffer.from(data).toString("utf8") });
    } catch {
      // Unreadable files are omitted from optional project context.
    }
  }
  return rankRelatedFiles(question, activeText, files, maxFiles);
}

function getEditorContext(editor) {
  if (!editor) return { activePath: "", activeUri: undefined, activeLine: 1, activeText: "" };

  const { document, selection } = editor;
  const activeLine = selection.isEmpty ? selection.active.line : selection.start.line;
  if (!selection.isEmpty) {
    return {
      activePath: document.uri.fsPath,
      activeUri: document.uri,
      activeLine: activeLine + 1,
      activeText: limitActiveContext(document.getText(selection))
    };
  }

  const firstLine = Math.max(0, activeLine - ACTIVE_CONTEXT_LINES_AROUND_CURSOR);
  const lastLine = Math.min(document.lineCount - 1, activeLine + ACTIVE_CONTEXT_LINES_AROUND_CURSOR);
  const range = new vscode.Range(firstLine, 0, lastLine, document.lineAt(lastLine).text.length);
  return {
    activePath: document.uri.fsPath,
    activeUri: document.uri,
    activeLine: firstLine + 1,
    activeText: limitActiveContext(document.getText(range))
  };
}

function contextPath(uri) {
  return vscode.workspace.getWorkspaceFolder(uri)
    ? vscode.workspace.asRelativePath(uri)
    : uri.path.split("/").pop();
}

function contextSources(chosen, activeUri, activeLine, activeText) {
  return [
    ...(chosen.includeActive && activeUri ? [{ label: `${contextPath(activeUri)}:${activeLine}`, uri: activeUri, line: activeLine, text: activeText, reason: "Active editor content" }] : []),
    ...chosen.relatedFiles.map((file) => ({ label: `${file.path}:${file.line}`, uri: file.uri, line: file.line, text: file.text, reason: `Shared terms: ${file.matchedTerms.join(", ")}` }))
  ];
}

async function confirmContext(activeUri, activeLine, activeText, relatedFiles, providerLabel, requestContext = {}) {
  closeContextPicker();
  const items = [];
  if (activeText) {
    items.push({
      label: activeUri ? contextPath(activeUri) : "Current selection",
      description: `Active editor context · lines ${activeLineRange(activeLine, activeText)}`,
      text: activeText,
      kind: "active"
    });
  }
  items.push(...relatedFiles.map((file) => ({
    label: file.path,
    description: `Lines ${activeLineRange(file.contextStartLine, file.text)} · shared terms: ${file.matchedTerms.join(", ")}`,
    text: file.text,
    kind: "related",
    file
  })));

  if (!items.length && !requestContext.pendingAttempt) {
    const answer = await vscode.window.showWarningMessage(
      `No code context was found. Send only your question to ${providerLabel}?`,
      { modal: true },
      "Send question"
    );
    return answer === "Send question" ? { includeActive: false, relatedFiles: [] } : null;
  }

  return new Promise((resolve) => {
    const preview = vscode.window.createWebviewPanel(
      "codeLearningCoach.contextPreview",
      "Choose Code Context",
      vscode.ViewColumn.Beside,
      { enableScripts: true, localResourceRoots: [] }
    );
    contextPanel = preview;
    let finished = false;
    const finish = (result) => {
      if (finished) return;
      finished = true;
      if (contextPanel === preview) contextPanel = undefined;
      preview.dispose();
      resolve(result);
    };
    preview.onDidDispose(() => finish(null));
    preview.webview.onDidReceiveMessage((message) => {
      if (message?.type === "cancel") return finish(null);
      if (message?.type !== "confirm" || !Array.isArray(message.selected)) return;
      const selected = message.selected
        .filter((index) => Number.isInteger(index) && index >= 0 && index < items.length)
        .map((index) => items[index]);
      finish({
        includeActive: selected.some((item) => item.kind === "active"),
        relatedFiles: selected.filter((item) => item.kind === "related").map((item) => item.file)
      });
    });
    preview.webview.html = renderContextPreview(items, providerLabel, requestContext);
  });
}

function activeLineRange(startLine, text) {
  const lineCount = Math.max(1, text.split(/\r?\n/).length);
  const endLine = startLine + lineCount - 1;
  return startLine === endLine ? `${startLine}` : `${startLine}–${endLine}`;
}

function upsertByHint(items, item) {
  const index = items.findIndex((existing) => existing.afterHint === item.afterHint);
  if (index === -1) items.push(item);
  else items[index] = item;
}

function closeContextPicker() {
  contextPanel?.dispose();
  contextPanel = undefined;
}

async function generateHint(context, isNext, kind = "hint") {
  if (!session) return;
  if (requestInProgress()) {
    vscode.window.showInformationMessage("A coaching request is already in progress.");
    return;
  }
  const currentSession = session;
  currentSession.pendingKind = kind;
  if (kind !== "reflection") currentSession.pendingReflection = undefined;
  currentSession.requestPending = true;
  currentSession.requestIssue = undefined;
  currentSession.requestIssueIsError = false;
  const { endpoint, model } = currentSession.provider;
  let apiKey;
  try {
    apiKey = await context.secrets.get(SECRET_KEY);
  } catch (error) {
    if (session !== currentSession) return;
    currentSession.requestPending = false;
    currentSession.requestIssue = error.message;
    currentSession.requestIssueIsError = true;
    vscode.window.showErrorMessage(error.message);
    showSession(context);
    return;
  }
  if (session !== currentSession) return;

  const controller = new AbortController();
  activeRequestController = controller;
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, COACHING_REQUEST_TIMEOUT_MS);
  showSession(context);
  await vscode.window.withProgress({
    location: vscode.ProgressLocation.Notification,
    title: kind === "reflection" ? "Checking your explanation…" : kind === "clarification" ? "Clarifying the hint…" : isNext ? "Preparing the next hint…" : "Thinking through a hint…",
    cancellable: true
  }, async (_progress, token) => {
    const cancel = token.onCancellationRequested(() => controller.abort());
    try {
      const answer = await requestHint({
        endpoint,
        model,
        apiKey,
        messages: kind === "clarification"
          ? buildClarificationMessages({
            question: currentSession.question,
            hint: currentSession.hints.at(-1),
            explanationDetail: vscode.workspace.getConfiguration("codeLearningCoach").get("explanationDetail", "standard")
          })
          : kind === "reflection"
          ? buildReflectionMessages({
            question: currentSession.question,
            hints: currentSession.hints,
            clarifications: currentSession.clarifications,
            explanation: currentSession.pendingReflection
          })
          : buildMessages({
            ...currentSession,
            previousHints: currentSession.hints,
            explanationDetail: vscode.workspace.getConfiguration("codeLearningCoach").get("explanationDetail", "standard")
          }),
        signal: controller.signal
      });
      if (session !== currentSession) return;
      if (kind === "clarification") {
        currentSession.clarifications ||= [];
        upsertByHint(currentSession.clarifications, { afterHint: currentSession.hints.length, text: answer });
      } else if (kind === "reflection") {
        const reflection = {
          afterHint: currentSession.hints.length,
          explanation: currentSession.pendingReflection,
          feedback: answer
        };
        upsertByHint(currentSession.reflections, reflection);
        currentSession.pendingReflection = undefined;
      } else {
        currentSession.hints.push(answer);
      }
      currentSession.pendingKind = undefined;
      currentSession.requestPending = false;
      showSession(context);
    } catch (error) {
      if (session !== currentSession) return;
      currentSession.requestPending = false;
      if (error.name === "AbortError") {
        currentSession.requestIssue = timedOut ? "The coaching request timed out." : "The coaching request was cancelled.";
        currentSession.requestIssueIsError = timedOut;
        if (timedOut) vscode.window.showErrorMessage(currentSession.requestIssue);
        else vscode.window.showInformationMessage(currentSession.requestIssue);
      } else {
        currentSession.requestIssue = error.message;
        currentSession.requestIssueIsError = true;
        vscode.window.showErrorMessage(error.message);
      }
      showSession(context);
    } finally {
      cancel.dispose();
      clearTimeout(timeout);
      if (activeRequestController === controller) activeRequestController = undefined;
    }
  });
}

async function revealNextHint(context) {
  if (!session) {
    vscode.window.showInformationMessage("Ask for a hint first.");
    return;
  }
  if (session.hints.length >= 3) {
    vscode.window.showInformationMessage("You have reached the last hint level. Start a new question to reset.");
    return;
  }
  await generateHint(context, true);
}

async function retryRequest(context) {
  if (!session) return;
  await generateHint(context, session.hints.length > 0, session.pendingKind || "hint");
}

async function clarifyHint(context) {
  if (requestInProgress() || !session?.hints.length) return;
  await generateHint(context, true, "clarification");
}

function clearSession() {
  const hadSession = Boolean(session);
  resetSession();
  if (!hadSession) return;
  vscode.window.showInformationMessage("The coaching session was cleared from memory.");
}

function resetSession() {
  sessionGeneration += 1;
  closeContextPicker();
  cancelActiveRequest();
  session = undefined;
  panel?.dispose();
  panel = undefined;
}

function cancelActiveRequest() {
  activeRequestController?.abort();
  activeRequestController = undefined;
}

function requestInProgress() {
  return Boolean(session?.requestPending || activeRequestController);
}

async function reviewAttempt(context) {
  if (requestInProgress()) {
    vscode.window.showInformationMessage("Wait for the current coaching response to finish first.");
    return;
  }
  if (!session?.hints.length) {
    vscode.window.showInformationMessage("Ask for a hint before sharing your attempt.");
    return;
  }
  if (session.hints.length >= 3) {
    vscode.window.showInformationMessage("Start a new question to begin another coaching session.");
    return;
  }
  const currentSession = session;

  const reasoning = await vscode.window.showInputBox({
    title: "What did you try?",
    prompt: "Describe your change or what you expected to happen.",
    validateInput: (value) => value.length > MAX_LEARNER_INPUT_CHARS ? "Keep your attempt under 4,000 characters." : undefined,
    ignoreFocusOut: true
  });
  if (!reasoning?.trim() || session !== currentSession) return;

  if (!vscode.workspace.isTrusted) {
    vscode.window.showInformationMessage(`Restricted Mode: your attempt and coaching history will be sent to ${currentSession.provider.label}; workspace files will not be read.`);
    const attempt = {
      afterHint: currentSession.hints.length,
      reasoning: reasoning.trim(),
      activePath: "",
      activeLine: 1,
      activeText: "",
      relatedFiles: []
    };
    upsertByHint(currentSession.attempts, attempt);
    currentSession.restrictedMode = true;
    await generateHint(context, true);
    return;
  }

  const { activePath, activeUri, activeLine, activeText } = getEditorContext(vscode.window.activeTextEditor);
  const relatedFiles = await collectRelatedFiles(reasoning, activeText, activePath);
  if (session !== currentSession) return;
  const chosen = await confirmContext(activeUri, activeLine, activeText, relatedFiles, currentSession.provider.label, {
    question: currentSession.question,
    hints: currentSession.hints,
    attempts: currentSession.attempts,
    clarifications: currentSession.clarifications,
    reflections: currentSession.reflections,
    pendingAttempt: reasoning.trim(),
    previousSources: currentSession.sources
  });
  if (!chosen || session !== currentSession) return;

  const attempt = {
    afterHint: currentSession.hints.length,
    reasoning: reasoning.trim(),
    activePath: chosen.includeActive ? contextPath(activeUri) : "",
    activeLine: chosen.includeActive ? activeLine : 1,
    activeText: chosen.includeActive ? activeText : "",
    relatedFiles: chosen.relatedFiles
  };
  upsertByHint(currentSession.attempts, attempt);

  currentSession.sources.push(...contextSources(chosen, activeUri, activeLine, activeText));
  currentSession.restrictedMode = false;
  await generateHint(context, true);
}

async function checkUnderstanding(context) {
  if (requestInProgress()) {
    vscode.window.showInformationMessage("Wait for the current coaching response to finish first.");
    return;
  }
  if (!session?.hints.length) {
    vscode.window.showInformationMessage("Ask for a hint before checking your understanding.");
    return;
  }
  const currentSession = session;
  const explanation = await vscode.window.showInputBox({
    title: "Explain the idea in your own words",
    prompt: "A short explanation is enough. The coach will respond with feedback, not a grade.",
    validateInput: (value) => value.length > MAX_LEARNER_INPUT_CHARS ? "Keep your explanation under 4,000 characters." : undefined,
    ignoreFocusOut: true
  });
  if (!explanation?.trim() || session !== currentSession) return;
  currentSession.pendingReflection = explanation.trim();
  await generateHint(context, true, "reflection");
}

function showSession(context) {
  if (!panel) {
    panel = vscode.window.createWebviewPanel(
      "codeLearningCoach.session",
      "Learning Coach",
      vscode.ViewColumn.Beside,
      { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [] }
    );
    panel.onDidDispose(() => { panel = undefined; });
    panel.webview.onDidReceiveMessage(async (message) => {
      if (message?.type === "newQuestion") await askForHint(context);
      if (message?.type === "nextHint") await revealNextHint(context);
      if (message?.type === "retryRequest") await retryRequest(context);
      if (message?.type === "cancelRequest") activeRequestController?.abort();
      if (message?.type === "reviewAttempt") await reviewAttempt(context);
      if (message?.type === "clarifyHint") await clarifyHint(context);
      if (message?.type === "checkUnderstanding") await checkUnderstanding(context);
      if (message?.type === "clearSession") clearSession();
      if (message?.type === "openSource" && Number.isInteger(message.index)) {
        await openSource(message.index);
      }
    });
  }
  panel.webview.html = renderSession(session);
  panel.reveal(vscode.ViewColumn.Beside, true);
}

function renderWebview(nonce, styles, body) {
  return `<!DOCTYPE html>
  <html lang="en"><head><meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style nonce="${nonce}">${styles}</style></head>
    <body>${body}</body></html>`;
}

function renderContextPreview(items, providerLabel, requestContext) {
  const nonce = crypto.randomBytes(16).toString("base64");
  const requestBlocks = [
    ...(requestContext.question ? [{ label: "Question", text: requestContext.question }] : []),
    ...(requestContext.hints || []).map((text, index) => ({ label: `Earlier hint ${index + 1}`, text })),
    ...(requestContext.clarifications || []).map((item) => ({ label: `Clarification of hint ${item.afterHint}`, text: item.text })),
    ...(requestContext.reflections || []).flatMap((item) => [
      { label: `Your understanding after hint ${item.afterHint}`, text: item.explanation },
      { label: `Coach feedback after hint ${item.afterHint}`, text: item.feedback }
    ]),
    ...(requestContext.attempts || []).map((attempt) => ({ label: `Earlier attempt after hint ${attempt.afterHint}`, text: attempt.reasoning })),
    ...(requestContext.pendingAttempt ? [{ label: "Your current attempt", text: requestContext.pendingAttempt }] : [])
  ];
  const requestDetails = requestBlocks.length ? `
    <section><h2>Request details</h2>${requestBlocks.map((block) => `
      <article class="context"><strong>${escapeHtml(block.label)}</strong><pre>${escapeHtml(block.text)}</pre></article>
    `).join("")}</section>
  ` : "";
  const previousSources = requestContext.previousSources || [];
  const previousContext = previousSources.length ? `
    <section><h2>Previously approved excerpts also included</h2>${previousSources.map((source) => `
      <details class="context"><summary>${escapeHtml(source.label)}</summary><p class="muted">${escapeHtml(source.reason || "")}</p><pre>${escapeHtml(source.text || "")}</pre></details>
    `).join("")}</section>
  ` : "";
  const contexts = items.map((item, index) => `
    <article class="context">
      <label class="choice">
        <input type="checkbox" value="${index}">
        <span><strong>${escapeHtml(item.label)}</strong><br><span class="muted">${escapeHtml(item.description)}</span></span>
      </label>
      <pre>${escapeHtml(item.text)}</pre>
    </article>
  `).join("");

  const styles = `
      body { padding: 16px; color: var(--vscode-foreground); font-family: var(--vscode-font-family); }
      h1 { font-size: 1.2rem; } .muted { color: var(--vscode-descriptionForeground); }
      .context { border: 1px solid var(--vscode-panel-border); margin: 16px 0; padding: 12px; }
      .choice { display: flex; gap: 10px; align-items: flex-start; cursor: pointer; }
      input { margin-top: 4px; } pre { overflow: auto; padding: 10px; background: var(--vscode-textCodeBlock-background); white-space: pre-wrap; }
      button { font: inherit; padding: 6px 12px; cursor: pointer; }
      .primary { color: var(--vscode-button-foreground); background: var(--vscode-button-background); border: 0; }
  `;
  const body = `
      <h1>Choose code context</h1>
      <p>This request will go to ${escapeHtml(providerLabel)}. Review the request details and code below. Nothing is sent until you confirm.</p>
      ${requestDetails}
      ${previousContext}
      ${items.length ? "" : '<p class="muted">No new code excerpts were found for this request.</p>'}
      ${contexts}
      <p><button id="send" class="primary">Send this request</button> <button id="cancel">Cancel</button></p>
      <script nonce="${nonce}">
        const vscode = acquireVsCodeApi();
        document.getElementById('send').addEventListener('click', () => {
          const selected = [...document.querySelectorAll('input[type="checkbox"]:checked')].map((item) => Number(item.value));
          vscode.postMessage({ type: 'confirm', selected });
        });
        document.getElementById('cancel').addEventListener('click', () => vscode.postMessage({ type: 'cancel' }));
      </script>
  `;
  return renderWebview(nonce, styles, body);
}

async function openSource(index) {
  const source = session?.sources[index];
  if (!source) return;
  try {
    const document = await vscode.workspace.openTextDocument(source.uri);
    const editor = await vscode.window.showTextDocument(document, { viewColumn: vscode.ViewColumn.One, preserveFocus: true });
    const line = Math.min(Math.max(0, source.line - 1), document.lineCount - 1);
    const position = new vscode.Position(line, 0);
    editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenter);
  } catch (error) {
    vscode.window.showErrorMessage(`Could not open ${source.label}: ${error.message}`);
  }
}

function renderSession(current) {
  const nonce = crypto.randomBytes(16).toString("base64");
  const hints = current.hints.map((hint, index) => {
    const attempt = current.attempts.find((item) => item.afterHint === index + 1);
    const reflection = current.reflections.find((item) => item.afterHint === index + 1);
    const clarification = current.clarifications?.find((item) => item.afterHint === index + 1);
    return `
    <article class="hint"><h2>Hint ${index + 1}</h2><div class="text">${escapeHtml(hint)}</div></article>
    ${clarification ? `<article class="reflection"><h2>Hint clarification</h2><div class="text">${escapeHtml(clarification.text)}</div></article>` : ""}
    ${attempt ? `<article class="attempt"><h2>Your attempt</h2><div class="text">${escapeHtml(attempt.reasoning)}</div></article>` : ""}
    ${reflection ? `<article class="reflection"><h2>Your explanation</h2><div class="text">${escapeHtml(reflection.explanation)}</div><h2>Coach feedback</h2><div class="text">${escapeHtml(reflection.feedback)}</div></article>` : ""}
    `;
  }).join("");
  const sources = current.sources.length ? `
    <section><h2>Context sent</h2><p class="muted">These are the exact code excerpts included in your coaching requests.</p><ul>${current.sources.map((source, index) => `
      <li><details><summary>${escapeHtml(source.label)}</summary><div class="muted">${escapeHtml(source.reason || "")}</div><pre class="context">${escapeHtml(source.text || "")}</pre><button class="link" data-action="openSource" data-index="${index}">Open source file</button></details></li>
    `).join("")}</ul></section>
  ` : "";
  const nextHint = current.requestPending
    ? '<button class="primary" data-action="cancelRequest">Stop request</button>'
    : current.requestIssue
      ? `<button class="primary" data-action="retryRequest">${current.pendingKind === "clarification" ? "Retry clarification" : current.pendingKind === "reflection" ? "Retry explanation check" : current.hints.length ? "Retry response" : "Retry first hint"}</button>`
      : current.hints.length < 3
        ? '<button class="primary" data-action="nextHint">Reveal next hint</button><button data-action="reviewAttempt">I tried it — review my attempt</button>'
        : '<p class="muted">You have reached the last hint. Start a new question to begin again.</p>';
  const requestIssue = current.requestIssue
    ? `<p class="${current.requestIssueIsError ? "error" : "muted"}" role="status">${escapeHtml(current.requestIssue)}</p>`
    : "";
  const pendingNotice = current.requestPending && current.hints.length
    ? '<p class="muted" role="status">Preparing a coaching response…</p>'
    : "";
  const trustNotice = current.restrictedMode
    ? '<p class="muted">Restricted Mode: workspace files were not read or sent.</p>'
    : "";
  const providerNotice = `<p class="muted">Model destination for this session: ${escapeHtml(current.provider.label)}</p>`;

  const styles = `
      body { padding: 16px; color: var(--vscode-foreground); font-family: var(--vscode-font-family); }
      h1 { font-size: 1.2rem; } h2 { font-size: 1rem; }
      .hint { border-left: 2px solid var(--vscode-focusBorder); padding: 4px 12px; margin: 18px 0; }
      .attempt { border-left: 2px solid var(--vscode-textLink-foreground); padding: 4px 12px; margin: 18px 0; }
      .reflection { border-left: 2px solid var(--vscode-charts-green); padding: 4px 12px; margin: 18px 0; }
      .text { white-space: pre-wrap; line-height: 1.5; }
      pre.context { max-height: 360px; overflow: auto; padding: 10px; background: var(--vscode-textCodeBlock-background); white-space: pre-wrap; }
      button { font: inherit; cursor: pointer; }
      .primary { padding: 6px 12px; color: var(--vscode-button-foreground); background: var(--vscode-button-background); border: 0; }
      .link { padding: 0; border: 0; color: var(--vscode-textLink-foreground); background: transparent; text-decoration: underline; }
      .muted { color: var(--vscode-descriptionForeground); }
      .error { color: var(--vscode-errorForeground); }
  `;
  const body = `
      <h1>${escapeHtml(current.question)}</h1>
      ${providerNotice}
      ${trustNotice}
      ${requestIssue}
      ${pendingNotice}
      ${hints || (requestIssue ? "" : '<p class="muted">Preparing your first hint…</p>')}
      ${sources}
      ${nextHint}
      ${current.hints.length && !current.requestPending && !current.requestIssue ? '<p><button data-action="clarifyHint">Explain the latest hint</button></p>' : ""}
      ${current.hints.length ? '<p><button data-action="checkUnderstanding">Check my understanding</button></p>' : ""}
      <p><button data-action="newQuestion">Ask another question</button></p>
      <p><button data-action="clearSession">Clear this session</button></p>
      <script nonce="${nonce}">
        const vscode = acquireVsCodeApi();
        document.addEventListener('click', (event) => {
          const button = event.target.closest('[data-action]');
          if (!button) return;
          if (button.dataset.action === 'nextHint') vscode.postMessage({ type: 'nextHint' });
          if (button.dataset.action === 'retryRequest') vscode.postMessage({ type: 'retryRequest' });
          if (button.dataset.action === 'cancelRequest') vscode.postMessage({ type: 'cancelRequest' });
          if (button.dataset.action === 'newQuestion') vscode.postMessage({ type: 'newQuestion' });
          if (button.dataset.action === 'reviewAttempt') vscode.postMessage({ type: 'reviewAttempt' });
          if (button.dataset.action === 'clarifyHint') vscode.postMessage({ type: 'clarifyHint' });
          if (button.dataset.action === 'checkUnderstanding') vscode.postMessage({ type: 'checkUnderstanding' });
          if (button.dataset.action === 'clearSession') vscode.postMessage({ type: 'clearSession' });
          if (button.dataset.action === 'openSource') vscode.postMessage({ type: 'openSource', index: Number(button.dataset.index) });
        });
      </script>
  `;
  return renderWebview(nonce, styles, body);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function deactivate() {
  resetSession();
}

module.exports = { activate, deactivate };
