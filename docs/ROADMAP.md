# Roadmap

**Status:** Rolling draft  
**Version:** 0.1  
**Last updated:** 2026-11-30

This roadmap is intentionally provisional. The scope and priorities for Phase 2 onward will be revised after Phase 1 user and technical validation.

## Product direction

Build a coding coach that helps users understand and solve programming tasks themselves, using carefully selected examples from their own projects. Keep the core portable across agent IDEs and integrate through host-specific adapters.

## Phase 1 — Validate the problem and the first host

**Purpose:** Determine who needs this most, what workflow they need help with, and whether the product can deliver useful project-aware coaching in an existing IDE.

### Work

- Interview and observe people learning or practicing coding in their actual editor.
- Document their current workaround and situations where agent-generated answers interfere with learning.
- Choose one primary user group and one first workflow (for example, debugging a beginner's project).
- Compare candidate IDEs and extension APIs; build a small compatibility spike for the most promising host.
- Prototype a request → graduated hint → project example → user explanation loop.
- Test whether retrieved examples are relevant and whether users can explain or reuse the suggested concept afterward.
- Review privacy expectations, context visibility, and acceptable history behavior.

### Progress

- [x] Draft PRD, architecture, roadmap, research guide, and recruitment guide.
- [x] Select a provisional target user and workflow for a technical prototype.
- [x] Review official host extension surfaces and record a multi-adapter compatibility approach.
- [x] Build a read-only VS Code API prototype with visible context confirmation, a coaching panel, hint progression, openable source locations, attempt-aware follow-up, a self-explanation check, and a new-question action.
- [x] Add a GitHub Actions build that publishes a downloadable VSIX artifact for each push or pull request.
- [x] Record the basic privacy boundaries in the PRD and implementation.
- [ ] Conduct interviews and observe real coding sessions (skipped at the user's direction; no user evidence collected).
- [ ] Test whether hints and retrieved examples improve understanding (requires user sessions; unvalidated).

### Exit criteria

- One primary user and high-frequency problem are selected based on observed behavior.
- A first host and support boundary are documented.
- Users can complete the prototype workflow without the assistant taking over code edits.
- Evidence identifies whether contextual recall and graduated hints improve the experience.
- PRD, architecture, and roadmap are revised with explicit next-phase scope and measurable targets.

## Phase 2 — Build the narrow MVP (provisional)

**Start only after Phase 1 review.**

Likely scope, subject to evidence:

- Ship one supported host adapter and a focused coaching panel.
- Implement user-initiated requests, bounded visible context, citations, and a hint ladder.
- Add simple local retrieval for relevant examples from the current project.
- Support one provider path selected during Phase 1, with a provider interface that allows later alternatives.
- Add inspectable preferences/history, deletion controls, and clear failure states.
- Pilot with the Phase 1 target users and measure independent attempts, comprehension, repeat usage, and retrieval relevance.

## Phase 3 — Improve learning quality (provisional)

Choose work based on MVP evidence. Candidates include:

- Better ranking of related code and an explanation of why it is relevant.
- User-controlled learning preferences and more adaptive hint depth.
- Lightweight progress summaries focused on concepts practiced, not productivity scores.
- Improved accessibility, keyboard flow, and support for additional languages.
- Quality evaluation for hallucinated, irrelevant, or overly revealing hints.

## Phase 4 — Expand IDE coverage (provisional)

- Verify the VS Code package in Cursor through its Open VSX distribution route, then add host adapters based on validated demand and available APIs.
- Maintain a published compatibility/capability matrix and regression checks per host.
- Reuse the coaching core; fork behavior only when a platform limitation requires it.
- Reassess whether any host requires a native integration or a separate distribution package.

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
