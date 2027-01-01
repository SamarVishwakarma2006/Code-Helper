# Code Learning Coach

A read-only coding coach prototype. It gives the learner a graduated hint, can point to similar code in the current project, and never edits files or runs commands.

## Current support

- **VS Code:** prototype targets the VS Code Extension API.
- **Cursor:** first external compatibility candidate; package and runtime compatibility are not yet verified.
- **Windsurf:** compatibility and distribution route are not yet verified.
- **Antigravity standalone IDE:** third-party extension compatibility is not yet verified; its documented integrations cover Google's own extensions and ACP connections.
- **JetBrains, Zed, and other IDEs:** require separate native adapters; not supported by this prototype yet.

See [the architecture and compatibility notes](docs/ARCHITECTURE.md) and [current Phase 1 decisions](docs/PHASE-1-RESULTS.md).

## Run locally

1. Open this folder in VS Code.
2. Press `F5` to launch an Extension Development Host.
3. In the development host, run **Learning Coach: Set Model Name** and enter a model name accepted by your endpoint. The endpoint defaults to the OpenAI-compatible chat-completions URL. Use **Learning Coach: Set Model Endpoint** to change it in User Settings. Workspace settings cannot replace the configured provider.
4. Run **Learning Coach: Set Model API Key** from the Command Palette. For a local endpoint that requires no key, skip this step.
5. Run **Learning Coach: Check Model Connection** to check the endpoint without sending project files.
6. Open a code file, then run **Learning Coach: Ask for a Hint** or right-click selected code and choose the same command. With no selection, the coach uses a short excerpt around the cursor; a selection sends only the selected text. Before sending, inspect the model, request text, prior coaching context, and full code excerpts, then choose the code to include.
7. Read the hint in the Learning Coach panel, inspect the exact code excerpts shared, open a cited project file, reveal another hint, review your attempt, check your understanding, or start another question from the panel.

To keep hints and clarifications shorter, set `codeLearningCoach.explanationDetail` to `brief` in Settings. The default is `standard`. Both options preserve the hint progression.

To create a local installable package, run `npm run package:vsix`. In a VS Code-compatible editor, use **Extensions: Install from VSIX...** and select the generated `.vsix` file. Cursor documents manual VSIX installation; runtime compatibility still needs verification.

GitHub Actions also builds the VSIX on pushes and pull requests and keeps the workflow artifact for 14 days.

For an installed IDE with a VS Code compatible CLI, check whether it accepts the local package in a temporary profile. For example, after packaging, run `./scripts/check-host-install.ps1 -HostCli cursor -VsixPath ./code-learning-coach-0.1.0.vsix` in PowerShell. Supply the CLI executable path if it is not on PATH. This checks installation and listing only. Activation and the coaching flow still need a host check.

The model endpoint must support the OpenAI chat-completions request and response shape. Remote endpoints must use HTTPS; HTTP is accepted only for localhost. The extension shows the model and endpoint host before sending context, keeps that provider fixed for the session, and will not follow endpoint redirects. The API key is stored through VS Code secret storage.

Related-code search skips `.aws`, `.ssh`, `.brud`, `.codex`, and `.agents` directories, `.env`-named paths, and paths named for secrets or credentials. These filename filters cannot detect secret values stored in ordinary source files, so review every excerpt before sending it.

In an untrusted workspace, the coach does not read project files. It sends your typed question or attempt along with the current session's coaching history, and shows a Restricted Mode notice.

## Commands

- `Learning Coach: Ask for a Hint`
- `Learning Coach: Reveal the Next Hint`
- `Learning Coach: Review My Attempt`
- `Learning Coach: Check My Understanding`
- `Learning Coach: Clear Current Session`
- `Learning Coach: Copy Host Compatibility Report`
- `Learning Coach: Check Model Connection`
- `Learning Coach: Set Model Name`
- `Learning Coach: Set Model Endpoint`
- `Learning Coach: Set Model API Key`
- `Learning Coach: Clear Model API Key`

## Check JavaScript syntax

```sh
npm run check
```

## Package a local VSIX

```sh
npm install
npm run package:vsix
```

## Known limits

- No interviews or learning-outcome evaluation have been conducted; see [Phase 1 results](docs/PHASE-1-RESULTS.md).
- Related code examples use simple lexical matching and may be irrelevant. The extension shows matching terms and excerpts; check selected files before sending them.
- Hint quality depends on the configured model and endpoint.
- Session hints and attempts are held in memory and can be cleared from the panel or Command Palette; they reset when the extension host reloads.
- This is a local development prototype, not a published extension. The publisher and marketplace setup remain unconfigured.
