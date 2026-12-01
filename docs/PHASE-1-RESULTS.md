# Phase 1: Current Results and Decisions

**Status:** Partial completion  
**Last updated:** 2026-11-30

## What was completed

- Drafted product requirements, architecture, and a rolling roadmap.
- Reviewed official extension surfaces for VS Code, Antigravity, JetBrains, and Zed.
- Built a small read-only prototype on the VS Code Extension API.
- Added a dedicated coaching panel with hint progression and buttons to open the context files sent to the model.
- Related project examples now include a matching-line excerpt and open at that line in the editor.
- Active editor context now uses a bounded excerpt around the cursor when there is no selection; an explicit selection remains the chosen context.
- Replaced the short context picker preview with a dedicated confirmation panel showing each full excerpt before the user chooses what to send.
- The confirmation panel now shows the question, earlier hints and attempts, and previously approved excerpts included in attempt reviews, matching the actual request payload.
- Set concise response limits for each hint level and the optional self-explanation feedback.
- Keep the coaching panel visible while a request is pending, provide a stop button, and offer a retry after failure or cancellation.
- Added an editor context-menu action for asking about selected code.
- The coaching panel now retains and displays those exact excerpt snapshots after a request, with an action to open each source file.
- Restricted both webviews to inline content by disabling access to local resource roots.
- Context selection and the coach panel show the shared terms that caused a project file to be suggested.
- Related-file ranking now scans each bounded candidate file fully while sending only a short excerpt around the best matching line.
- Learners can describe an attempt after a hint; the next response includes that reasoning and the newly selected editor context.
- Added an in-panel action to start another coaching question without returning to the Command Palette.
- Added an optional self-explanation check that gives feedback without scoring or writing code.
- Added an opt-in host compatibility report to collect API support details without workspace information or telemetry.
- Declared limited Workspace Trust support: Restricted Mode allows question-only coaching and avoids reading project files.
- Scoped endpoint and model settings to user settings so a repository cannot override the provider destination.
- Show the model and endpoint host before sending context, validate remote HTTPS endpoints, keep the provider selected at session start for follow-up requests, and reject redirects to other destinations.
- Added a shared prompt boundary that treats project files and learner explanations as data, not instructions that can override the coaching rules.
- Added local VSIX packaging for the Cursor compatibility check; no VSIX has been installed in Cursor yet.
- Added a GitHub Actions workflow that checks JavaScript syntax, packages the VSIX, and retains the build artifact for 14 days.
- Defined a context confirmation step, API-key storage in editor secret storage, and no automatic edits or command execution.

## What was skipped

At the user's direction, no participant interviews, screen observations, or comprehension checks were conducted. No user behavior, demand, or learning impact is claimed here.

## Working decisions

1. **First audience (provisional):** self-taught beginners building a JavaScript or TypeScript project in a VS Code API-compatible editor.
2. **First workflow (provisional):** ask for help using current editor context; receive a first hint, then reveal more specific help when requested.
3. **First host:** VS Code Extension API. This creates a candidate path for compatible editor forks.
4. **Cross-IDE approach:** keep coaching logic separate from IDE APIs and add native adapters where the VS Code package cannot run.
5. **Provider:** initial prototype uses a configurable OpenAI-compatible chat-completions endpoint and user-supplied model/key.
6. **Next host candidate:** Cursor, through its Open VSX third-party extension route. Runtime and package compatibility are not yet verified.

## Compatibility finding

“All agent IDEs” cannot currently be treated as one package target. Official platform documentation describes distinct extension routes: VS Code's Extension API, JetBrains' IntelliJ Platform plugin SDK, and Zed's extension model. Antigravity lists integrations across multiple IDEs, but that does not guarantee that a third-party VS Code extension installs in each host. ACP connects compatible editors and agents; it does not supply a general-purpose extension UI or editor plugin API.

## Remaining unknowns

- Whether the chosen user group has a frequent, painful problem.
- Whether project-specific examples improve understanding versus a normal AI chat.
- Which VS Code-derived hosts run the prototype correctly.
- Which non-VS-Code adapter should be next.
- Whether users prefer a configurable provider or a managed model service.

## Next development milestone

The prototype is ready for local use with a configured endpoint and model. Human research remains skipped unless the user later asks to resume it.
