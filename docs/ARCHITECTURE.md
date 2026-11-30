# Architecture

**Status:** Initial proposal  
**Version:** 0.1  
**Last updated:** 2026-11-30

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

Stores preferences, session history, and any derived project index locally by default. Separate disposable retrieval data from user-authored notes. Provide reset and deletion paths. Do not persist source code into long-term memory unless a later, explicit product decision justifies it.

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
- Do not include secrets or environment files in context retrieval by default; keep an explicit exclusion mechanism.
- Keep provider credentials in host secure storage when available.
- Avoid logging prompts, code snippets, secrets, or responses to diagnostic telemetry.
- Make local history inspectable and deletable.
- Treat extension host messages and webview content as untrusted inputs; validate messages and restrict webview capabilities.

## 8. Compatibility strategy

Define a capability matrix rather than assume “VS Code-based” means fully compatible. For each candidate host, record:

- Installation and distribution path.
- Supported extension API version and webview behavior.
- Workspace, selection, and source-navigation APIs.
- Secure storage and settings behavior.
- Model/provider restrictions and authentication options.
- Automated compatibility checks and known limitations.

Prioritize hosts where one adapter/package can serve users without code forks. Build a separate adapter only when a host has meaningful user demand and a stable integration surface.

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
