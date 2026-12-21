# Roadmap

**Status:** Rolling draft; Phase 1 desk research complete, product-specific learning impact unvalidated
**Version:** 0.1  
**Last updated:** 2026-12-16

This roadmap is intentionally provisional. Phase 1 technical work and desk research are recorded below. Participant research was not conducted; audience fit and this product's learning impact remain assumptions. Phase 2 should begin with a small product-specific pilot before making learning claims.

## Product direction

Build a coding coach that helps users understand and solve programming tasks themselves, using carefully selected examples from their own projects. Keep the core portable across agent IDEs and integrate through host-specific adapters.

## Phase 1 — Validate the problem and the first host

**Purpose:** Establish a provisional user/problem direction, review published evidence about AI coding help and learner concerns, and verify a first technical host. Direct user and product validation remain open.

### Work

- Review public developer surveys and learning studies for reported concerns and design evidence. Participant interviews and observation were skipped at the user's direction; secondary research does not count as observed behavior.
- Choose one primary user group and one first workflow (for example, debugging a beginner's project).
- Compare candidate IDEs and extension APIs; build a small compatibility spike for the most promising host.
- Prototype a request → graduated hint → project example → user explanation loop.
- Review published evidence about scaffolding and learning; test this product's retrieval relevance and learning outcomes in a future pilot.
- Review privacy expectations, context visibility, and acceptable history behavior.

### Progress

- [x] Draft PRD, architecture, roadmap, research guide, and recruitment guide.
- [x] Select a provisional target user and workflow for a technical prototype.
- [x] Review official host extension surfaces and record a multi-adapter compatibility approach.
- [x] Build a read-only VS Code API prototype with visible context confirmation, a coaching panel, hint progression, openable source locations, attempt-aware follow-up, a self-explanation check, and a new-question action.
- [x] Add a GitHub Actions build that publishes a downloadable VSIX artifact for each push or pull request.
- [x] Record the basic privacy boundaries in the PRD and implementation.
- [x] Complete desk research on developer and learner concerns, AI coding assistance, and learning scaffolds in place of interviews, at the user's direction. This is secondary evidence, not product validation.
- [x] Record research implications and the evidence gap: this product's hints and project examples have not been tested for relevance or learning impact.

### Exit criteria

- A provisional user and problem direction are documented with evidence and explicit limitations; direct user validation is still needed.
- A first host and support boundary are documented.
- The prototype implements a user-directed flow without automatic code edits; usability has not been observed with participants.
- Published evidence informs the design, and the product-specific effect of contextual recall and graduated hints is listed as an open question.
- PRD, architecture, and roadmap are revised with explicit next-phase scope and outcomes to measure.

## Phase 2 — Build the narrow MVP (provisional)

**Start with a product-specific pilot before making claims about learning impact.**

Phase 2 scope and pilot measures are recorded in [Phase 2 MVP scope](PHASE-2-MVP-SCOPE.md).

Likely scope, subject to evidence:

- Ship one supported host adapter and a focused coaching panel.
- Implement user-initiated requests, bounded visible context, citations, and a hint ladder.
- Add simple local retrieval for relevant examples from the current project.
- Support one provider path selected during Phase 1, with a provider interface that allows later alternatives.
- Add inspectable preferences/history, deletion controls, and clear failure states.
- Pilot with the provisional target users using the [Phase 2 pilot kit](PHASE-2-PILOT-KIT.md); measure independent attempts, comprehension or transfer, repeat usage, and retrieval relevance. Treat the audience and learning benefit as hypotheses until measured.

## Phase 3 — Improve learning quality (provisional)

Choose work based on MVP evidence. Candidates include:

- Better ranking of related code and an explanation of why it is relevant.
- User-controlled learning preferences and more adaptive hint depth.
- Lightweight progress summaries focused on concepts practiced, not productivity scores.
- Improved accessibility, keyboard flow, and support for additional languages.
- Quality evaluation for hallucinated, irrelevant, or overly revealing hints.

## Phase 4 — Expand IDE coverage (provisional)

- Verify whether the standalone Antigravity IDE accepts this third-party VS Code extension; Google's [IDE extension documentation](https://antigravity.google/docs/ide/extensions/) covers Antigravity's own integrations in other editors but does not establish third-party extension compatibility in the standalone IDE.
- For Cursor, publish to Open VSX after publisher and licensing are resolved, then verify marketplace discovery and runtime behavior. Cursor says its extension library uses Open VSX and also supports manual VSIX installation; distribution support alone does not establish host compatibility. [Cursor marketplace announcement](https://forum.cursor.com/t/extension-marketplace-changes-transition-to-openvsx/109138)
- Evaluate Windsurf by confirming its current third-party extension distribution route and applicable terms, then test installation, activation, secure storage, webviews, and workspace file access before claiming support.
- Maintain a published compatibility/capability matrix and regression checks per host.
- Reuse the coaching core; fork behavior only when a platform limitation requires it.
- Reassess whether any host requires a native integration or a separate distribution package.

### Antigravity compatibility attempt (2026-12-06)

- Packaged the VSIX and installed it through Antigravity's bundled CLI into a disposable profile; the isolated extension list showed `local-development.code-learning-coach@0.1.0`.
- The activation smoke could not complete: the test launch was blocked when Antigravity tried to change its working directory to the installed application and write logs/cache outside the workspace. Runtime compatibility remains unverified.
- The reusable host installation check later installed and listed a freshly packaged 0.1.0 VSIX through Antigravity's CLI in an isolated profile. The CLI emitted an analytics service warning. This check did not launch the extension.
- A later activation attempt exited with `-2147483645` when launching the IDE executable directly. The CLI launcher exited with code `0`, but the test completion marker did not appear within 30 seconds. Activation remains unverified.

### Isolated VSIX installation check

- A freshly packaged VSIX was installed and listed by the host installation script in an isolated VS Code 1.90.0 profile. The script removes the temporary profile after the check. This verifies installation and listing only. Cursor, Windsurf, and Antigravity activation still need host-specific checks.

## Phase 5 — Reassess product direction (provisional)

Use evidence from real use to decide whether to remain an individual learning extension or expand into instructor workflows, onboarding to unfamiliar repositories, or another adjacent use case. Do not build classroom or team management until a specific user need is demonstrated.

## Ongoing decision gates

- **Problem gate:** Are users returning because the coach helps them do something they struggle with today?
- **Learning gate:** Can users explain or reuse the idea after help, rather than only report that the response was useful?
- **Trust gate:** Are context selection, source references, and data handling understandable and accepted?
- **Platform gate:** Does each additional IDE add meaningful users without fragmenting the product?

## Change log

- **2026-11-30:** Initial roadmap drafted. Phase 2 onward remains provisional pending Phase 1 results.
- **2026-11-30:** Added current technical progress. Human research and learning validation remain open.
- **2026-12-01:** Completed desk research in place of interviews at the user's direction; documented product-specific validation as an open Phase 2 pilot requirement. See [Phase 1 desk research](PHASE-1-DESK-RESEARCH.md).
- **2026-12-01:** Drafted task scenarios and a short post-task form for a no-interview Phase 2 pilot. See [Phase 2 pilot kit](PHASE-2-PILOT-KIT.md).
- **2026-12-01:** Ran a local-mock smoke in the VS Code Extension Development Host. Context confirmation, hint delivery, retry, and later-hint rendering worked at a basic level; packaged VSIX installation, real-provider behavior, and participant validation remain open. See [Phase 2 MVP scope](PHASE-2-MVP-SCOPE.md).
- **2026-12-01:** Exercised attempt review and self-explanation feedback through the local mock. Both prompts and response rendering worked; canned replies do not establish response quality or learning benefit. See [Phase 2 MVP scope](PHASE-2-MVP-SCOPE.md).
- **2026-12-01:** Excluded generated `.brud` files from the VSIX, installed version `0.1.0` in VS Code `1.146.0`, and confirmed its command activates. The declared minimum version and distribution license remain to be checked. See [Phase 2 MVP scope](PHASE-2-MVP-SCOPE.md).
- **2026-12-01:** Sent one approved synthetic-fixture hint request from the installed VSIX to a localhost-only mock; the extension rendered Hint 1 and the fixture source location. Temporary settings were restored and the mock was removed. Real-provider behavior and response quality remain unverified. See [Phase 2 MVP scope](PHASE-2-MVP-SCOPE.md).
- **2026-12-01:** Verified installed-package error recovery with a deliberate local HTTP 503. The error detail appeared in the session and notification, and `Retry first hint` succeeded on the next mock response. No external provider was contacted. See [Phase 2 MVP scope](PHASE-2-MVP-SCOPE.md).
- **2026-12-01:** Dry-ran the pilot tasks and written form against the synthetic fixture. Clarified starter setup, Task A's observable bug, and task-specific written transfer prompts; no participant validation was performed. See [Phase 2 pilot kit](PHASE-2-PILOT-KIT.md).
- **2026-12-02:** Verified cancellation from the installed package: `Stop request` aborted a delayed localhost mock response, and retry displayed Hint 1 using the approved fixture context. No external provider was contacted. See [Phase 2 MVP scope](PHASE-2-MVP-SCOPE.md).
- **2026-12-02:** Checked the installed no-context path. The extension warned that no code was available and showed the localhost destination; the mock received only the question, with no active or related code excerpt. See [Phase 2 MVP scope](PHASE-2-MVP-SCOPE.md).
- **2026-12-03:** Checked the declared VS Code `^1.90.0` engine floor. The official VS Code 1.90.0 archive could not be obtained in this environment, so minimum-version runtime compatibility remains unverified; prior packaged checks used VS Code 1.146.0. See [Phase 2 MVP scope](PHASE-2-MVP-SCOPE.md).
- **2026-12-03:** Added a GitHub Actions activation check against VS Code 1.90.0. The local run could not resolve Microsoft's download host; CI's first result is pending. See [Phase 2 MVP scope](PHASE-2-MVP-SCOPE.md).
- **2026-12-04:** Verified extension activation on VS Code 1.90.0 Windows locally. The initial Ubuntu CI attempt failed without accessible step logs, so the automated minimum-version check now runs on Windows; its result is pending. See [Phase 2 MVP scope](PHASE-2-MVP-SCOPE.md).
- **2026-12-05:** GitHub Actions run `43` passed the Windows VS Code 1.90.0 activation check and the Ubuntu package build for commit `4564b94`. This verifies extension activation and packaging, not a live coaching request. See [Phase 2 MVP scope](PHASE-2-MVP-SCOPE.md).
