# Architecture

**Status:** Initial proposal  
**Version:** 0.1  
**Last updated:** 2026-12-16

## 1. Goal

Keep the teaching experience portable across agent IDEs while allowing each editor integration to use its own supported APIs. The product is an extension with a shared coaching core, not a new IDE.

## 2. Design constraints

- IDE extensions are not universally compatible. Treat each host as an integration target that must be verified.
- Coaching must be user-initiated and read-only in the first release.
- Workspace context should be gathered narrowly and visibly.
- Model vendors and IDE APIs must not leak into the coaching/domain layer.
- Start with the smallest host surface that supports a useful pilot; add adapters based on real user demand.

## 3. Logical components

```text
┌──────────────────────────── Host IDE ─────────────────────────────┐
│  Extension adapter                                               │
│  commands · panel/webview · selection · file links · settings     │
└───────────────────────────┬──────────────────────────────────────┘
                            │ normalized host events and capabilities
┌───────────────────────────▼──────────────────────────────────────┐
│  Coaching application                                            │
│  session flow · hint ladder · user preferences · consent         │
└───────────────┬───────────────────────────────┬──────────────────┘
                │                               │
┌───────────────▼──────────────┐   ┌────────────▼─────────────────┐
│ Context and retrieval        │   │ Model provider interface     │
│ active selection · approved │   │ prompt · stream · errors     │
│ files · symbol/text search  │   │ provider-specific adapters   │
└───────────────┬──────────────┘   └────────────┬─────────────────┘
                │                               │
┌───────────────▼───────────────────────────────▼──────────────────┐
│ Shared contracts, telemetry policy, local storage, and utilities │
└──────────────────────────────────────────────────────────────────┘
```

## 4. Proposed layers

### Host adapter

Implements a small host contract:

- Register commands and open the coaching surface.
- Read the active editor, selection, and user-approved workspace files.
- Resolve source references to clickable locations.
- Read and write extension settings and local state through host-supported facilities.
- Report host capabilities and limitations.

Host SDK types stay inside this layer. The initial adapter should use the VS Code extension API, then validate candidate VS Code-compatible agent IDEs with a compatibility spike. A host without the required extension surface needs a separate adapter or is unsupported until one exists.

### Coaching application

Owns the session state and product behavior: request type, clarification, hint level, citations to project context, user feedback, and completion summary. It must not edit files or execute commands in the MVP.

### Context and retrieval

Builds a bounded context package from the user's request and approved source snippets. Initial retrieval should favor simple local mechanisms (active selection, open files, symbol/text search) before adding embeddings or a remote index. Every result should retain a source location and a brief relevance reason.

### Model provider interface

Defines a provider-neutral request/response contract, including streaming, cancellation, token/context limits, and normalized errors. Provider adapters handle credentials and vendor APIs. No provider should receive workspace content until the user has initiated a request and the relevant context is visible.

### Local state

The MVP keeps the active session in extension memory only; it does not persist conversation history, attempts, or source code. The model API key uses host secure storage. Add durable preferences or history only with an explicit product decision and visible reset/deletion controls.

## 5. Core data contracts (conceptual)

- `HostContext`: host identifier, workspace identifier, active file, selection, and supported capabilities.
- `ContextItem`: content excerpt, source URI, range/symbol, inclusion reason, and sensitivity/consent state.
- `HelpRequest`: user question, task type, selected hint depth, context items, and provider selection.
- `CoachResponse`: response text, hint level, cited context references, next-step question, and whether more context is needed.
- `SessionRecord`: timestamps, request/response metadata, user feedback, and user-controlled notes. Avoid storing raw code by default.

These are conceptual boundaries, not a commitment to a serialization format or package layout.

## 6. Request flow

1. User invokes the coach from a command, selection action, or panel.
2. Adapter reports available context and capabilities to the coaching application.
3. Context builder selects a small number of relevant snippets and attaches source links and reasons.
4. UI lets the user review or remove context before the request is sent.
5. Coaching application asks the selected provider for a response at the current hint level.
6. Response is rendered with references and controls to try, ask for a clearer explanation, reveal the next hint, or stop.
7. Any user feedback or notes are stored according to visible settings.

## 7. Security and privacy boundaries

- Never read the whole workspace silently.
- Never send content before a user action.
- Keep provider endpoint and model settings at application scope so a workspace cannot redirect code to another service. Show the model and endpoint host before sending content, snapshot that provider for the full coaching session, and reject HTTP redirects so selected content cannot silently move to another host.
- In Restricted Mode, do not read or send workspace files; question-only coaching remains available.
- Skip `.aws` and `.ssh` directories, `.env`-named paths, and paths named for secrets or credentials during related-file retrieval. This filename filter is a heuristic and cannot identify secrets inside ordinary files; active editor content remains available only through the user's context review and selection.
- Treat project text and learner-provided explanations as untrusted data in model instructions; do not allow embedded text to override the coaching policy.
- Keep provider credentials in host secure storage when available.
- Avoid logging prompts, code snippets, secrets, or responses to diagnostic telemetry.
- Make local history inspectable and deletable.
- Treat extension host messages and webview content as untrusted inputs; validate messages, restrict webview capabilities, and set empty local resource roots when no local assets are needed.

## 8. Compatibility strategy

Define a capability matrix rather than assume “VS Code-based” means fully compatible. For each candidate host, record:

- Installation and distribution path.
- Supported extension API version and webview behavior.
- Workspace, selection, and source-navigation APIs.
- Secure storage and settings behavior.
- Model/provider restrictions and authentication options.
- Automated compatibility checks and known limitations.

Prioritize hosts where one adapter/package can serve users without code forks. Build a separate adapter only when a host has meaningful user demand and a stable integration surface.

### Initial compatibility assessment

| Host family | Integration route | Verification status |
|---|---|---|
| VS Code | VS Code Extension API | Baseline: package build and activation at the declared 1.90 minimum pass in CI. Local mock checks cover the coaching flow; provider quality and user impact remain unverified. |
| Cursor | VS Code APIs; Open VSX marketplace or local VSIX install. | Candidate: no installation or runtime check has been run in Cursor. Open VSX publication is pending publisher and license decisions. |
| Windsurf | Candidate VS Code extension host; confirm the current distribution route and supported APIs. | No installation or runtime check has been run. Do not infer compatibility from VS Code API similarity. |
| Antigravity IDE | Standalone agent IDE; third-party VS Code extension route not established. | The 0.1.0 VSIX appeared in an isolated CLI extension list; activation was blocked by sandbox file-access limits. Runtime compatibility is unverified. Google's IDE docs describe its own editor integrations and ACP connections, not support for this third-party extension in the standalone IDE. |
| JetBrains IDEs | Native IntelliJ Platform plugin. | Separate adapter required. |
| Zed | Native Zed extension surface. | Separate adapter required; its extension model and UI capabilities differ. |
| Other editors | Native plugin API or a supported protocol, where it covers the required UX. | Evaluate individually. |

Agent Client Protocol (ACP) standardizes communication between editor clients and coding agents. It does not, by itself, provide this product's coaching panel, user settings, source selection, or hint flow. It may help integrate an agent backend in compatible editors, but it is not the cross-IDE extension layer.

The implementation therefore shares the coaching logic and keeps editor access in adapters. “All agent IDEs” remains a coverage goal, not a claim that one extension package installs everywhere.

The `Copy Host Compatibility Report` command records the editor name/version and booleans for the APIs this adapter needs. It contains no workspace details, is copied only on request, and is never uploaded.

Cursor's extension library uses Open VSX and permits local VSIX installation, but availability does not guarantee API compatibility. Windsurf also needs its distribution route, terms, and runtime checked before support can be claimed. Antigravity's published integration list describes Google's own integrations and ACP connections; it is not proof that this third-party extension works in the standalone IDE.

The repository can produce a local VSIX with the official `@vscode/vsce` packager. Cursor documents installing local VSIX files, so the first host check can use the package directly without publishing to a marketplace. This verifies installation/runtime only when actually run in Cursor.

## 9. Quality attributes

- **Portability:** Core logic uses host-neutral types and contracts.
- **Responsiveness:** Retrieval and model operations are cancellable and do not block editor interactions.
- **Explainability:** Recommendations cite source locations and describe why a match was selected.
- **Testability:** Coaching flows, retrieval ranking, provider contracts, and host adapters have separate test seams. Tests will be added as implementation begins.
- **Graceful degradation:** The coach remains usable when a host lacks an optional capability or a provider is unavailable.

## 10. Decisions deferred

- Language and build tooling.
- Monorepo/package structure.
- Local embeddings versus text/symbol search beyond the first spike.
- Cloud service or account requirements.
- Analytics and telemetry vendor.
- Exact editor list and release/distribution sequence.
- Whether a future mode may propose diffs or commands.

These should be decided after Phase 1 evidence and a host compatibility spike, not assumed in advance.

## 11. Current prototype mapping

- `src/coach.js` contains host-neutral hint prompting, weighted lexical file ranking with matching-line excerpts, and the OpenAI-compatible request function.
- `src/vscode.js` is the first host adapter. It gathers editor/workspace context, lets the user choose sources, uses IDE secret storage, and renders responses and source links in a sandboxed webview panel. Retrieval scans bounded files fully, then sends only short matching excerpts.
- `package.json` declares the VS Code commands and settings.

This is a technical spike. The related-file ranker is intentionally simple; it surfaces overlapping terms as a reason, and the panel opens cited files at the matched line. The experience has not been checked in other IDEs.

## 12. Technical references

- [VS Code Extension API](https://code.visualstudio.com/api/)
- [Google Antigravity IDE extensions](https://antigravity.google/docs/ide/extensions/)
- [IntelliJ Platform Plugin SDK](https://plugins.jetbrains.com/docs/intellij/developing-plugins.html)
- [Zed extension development](https://zed.dev/docs/extensions/developing-extensions)
- [Agent Client Protocol](https://github.com/agentclientprotocol/agent-client-protocol/)
- [Cursor marketplace transition to Open VSX](https://forum.cursor.com/t/extension-marketplace-changes-transition-to-openvsx/109138)
