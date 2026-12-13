# Product Requirements Document

**Status:** Draft  
**Version:** 0.1  
**Last updated:** 2026-12-01
**Working name:** TBD

## 1. Product summary

A cross-editor coding coach for people who want to write and understand code themselves. It lives inside AI-enabled IDEs and coding-agent editors, looks at relevant project context when asked, and guides the user with explanations, examples from their own codebase, and graduated hints. Its default job is to teach and support the user's decisions, not to complete the task by changing files for them.

The product should reach multiple agent IDEs through a portable coaching core and host-specific integrations. “All agent IDEs” is the long-term compatibility goal; actual support depends on each host's extension APIs, distribution rules, and permissions.

## 2. Problem

Learners and developers who are deliberately practicing can get stuck while coding. General-purpose coding agents can resolve the immediate task by generating code, but that can bypass the user's reasoning and leave them unsure how the solution works or how to repeat it. Generic tutorials also lack knowledge of the user's current project and prior work.

The product hypothesis is that users will learn and retain more when help is contextual, points to patterns they have already written, and reveals assistance gradually instead of presenting a finished answer first.

## 3. Target users

### Primary

- People learning programming who are building real projects in an IDE.
- Self-taught developers who want to practice solving problems rather than delegate implementation.

### Secondary

- Instructors or mentors who want learners to receive contextual, scaffolded help.
- Developers learning an unfamiliar codebase or language who want to understand its existing patterns.

**Provisional first audience:** self-taught beginners building a JavaScript or TypeScript project in a VS Code API-compatible editor. This remains a working choice, not a validated segment. Interviews and observation were skipped at the user's direction; desk research on broader developer and novice-programming concerns is documented in [Phase 1 desk research](PHASE-1-DESK-RESEARCH.md). Classroom administration and team analytics are out of scope.

## 4. Product principles

1. **The user stays the author.** No file edits, command execution, or autonomous task completion by default.
2. **Hints before solutions.** Help should be revealable in stages, with the user choosing when to see more.
3. **Use the user's project as teaching material.** When useful, cite a related function, file, or prior solution and explain the connection.
4. **Be accurate about context.** Show what files or code informed a response; do not claim project memory that is not available.
5. **Respect attention and privacy.** Do not interrupt while the user types; request only relevant context and make data handling clear.
6. **Work across hosts through adapters.** Preserve a consistent coaching experience while using each IDE's supported extension surfaces.

## 5. Core user journey

1. The user opens a project and asks for help with a task, error, or concept.
2. The coach asks a clarifying question only when needed and identifies relevant project context.
3. The coach presents a first hint or asks a guiding question.
4. The user tries their own change and can ask for the next hint, an explanation, or a relevant example from their codebase.
5. The coach helps the user inspect or test their own attempt, then summarizes the concept and points to reusable project patterns.

## 6. MVP scope (Phase 1)

### Must have

- One host integration selected after a compatibility spike; start with the VS Code extension API and validate compatible agent IDEs.
- A coach panel with explicit user-initiated help; no unsolicited inline generation.
- Task context assembled from the current selection, active file, and a small set of user-approved related files.
- A graduated help flow: guiding question, conceptual hint, more specific hint, then an explanation or pseudocode. Do not provide a complete patch as the default response.
- Project pattern recall that links to source locations and explains why they may be relevant.
- Clear controls to inspect and limit the context sent to a model. Bound learner questions, attempts, explanations, and active-code excerpts; visibly mark shortened code. Provide a way to clear the active in-memory session. Long-term learning history is out of scope for the MVP.
- Provider boundary so the coaching core is not coupled to a single model vendor.
- Visible error, loading, and “not enough context” states.

### Should have if validation supports it

- A short user profile for preferred explanation level and topics the user is learning.
- Session notes that the user can inspect, edit, or delete.
- A small comprehension check after the user requests a summary.

### Out of scope for the first release

- Building or maintaining a standalone IDE.
- Autonomous file edits, terminal commands, or agent swarms.
- Supporting every IDE before the core workflow is validated.
- Course authoring, grading, classroom dashboards, and team management.
- Silent, always-on monitoring of all files or keystrokes.

## 7. Functional requirements

- **FR-1 Help request:** The user can ask about a task, selected code, an error, or a concept from the IDE.
- **FR-2 Graduated guidance:** The user can reveal the next level of help without restarting the conversation.
- **FR-3 Project examples:** The coach can retrieve relevant project code and link to its location. If no suitable example is found, it must say so.
- **FR-4 User-authored changes:** The MVP does not apply edits or run commands. Any future action-taking mode must be separately designed and explicitly opt-in.
- **FR-5 Context visibility:** Before sending a request, the user can see or adjust the relevant context and provider settings.
- **FR-6 Host consistency:** Core coaching behaviors and terminology stay consistent across integrations, subject to documented host limitations.
- **FR-7 Recoverability:** The user can clear the active in-memory session. The MVP does not persist learning history or preferences.

## 8. Non-functional requirements

- Do not index or transmit the full workspace by default.
- Store local history and preferences locally by default; document any exceptions and provider retention behavior.
- Never expose credentials in logs or persisted coaching data.
- Keep the extension responsive while retrieval or model requests run.
- Make keyboard navigation, screen-reader labels, and readable code references part of the initial UI design.
- Keep host-specific APIs behind adapters so one host change does not require rewriting coaching logic.

## 9. Success measures

Phase 1 should establish baselines rather than promise unvalidated targets. Measure:

- Whether users try a hint and then make their own code change.
- Whether users can explain the concept or pattern after using the coach.
- Whether users return to the coach for another task in a later session.
- Whether retrieved examples are judged relevant and useful.
- Time to first useful hint and frequency of users abandoning a help interaction.
- Host install, activation, and task-completion rates, where available and privacy-appropriate.

The primary outcome is improved user understanding and independent problem-solving, not lines of code generated.

## 10. Risks and assumptions

- **Crowded category:** Learning-focused coding assistants already exist. Differentiation must come from trustworthy project-specific recall and a better guided workflow, not merely “AI that gives hints.”
- **IDE fragmentation:** Similar-looking editors may differ in APIs, extension marketplaces, model access, and policy. Broad support may cost more than the core product.
- **Weak project recall:** A wrong or superficially similar example can mislead learners. Relevance must be explainable and easy to reject.
- **Users may ask for answers:** A strict tutor can frustrate users. The interaction should let them control the hint depth while preserving the default teaching posture.
- **Learning impact is unproven:** User satisfaction alone does not prove learning. A future pilot should measure whether people can explain or reuse the idea afterward.
- **AI help can create verification and practice concerns:** Desk research reports conditional trust, concern about losing skills, and beginner difficulty expressing intent or understanding generated code. This supports progressive help and inspectable context, but does not establish how this product performs.
- **Privacy and trust:** Workspace code may be sensitive. Data flow and context selection must be visible and limited.

## 11. Open questions

- Which initial user group has the strongest recurring need: beginner learners, self-taught builders, or developers onboarding to unfamiliar code?
- Which host and model/provider combination offers the fastest path to a real pilot?
- Should project pattern recall be computed locally, through an embedding provider, or initially through simpler text/symbol search?
- What does the user consider a helpful nudge versus an interruption?
- How will we evaluate understanding without turning the product into a grading tool?
- Which IDE integrations can be supported by one extension package, and which require separate distribution or implementations?

## 12. Phase 1 exit criteria

The read-only VS Code prototype, provisional audience and workflow, and desk-research synthesis are documented. Product-specific validation remains open. A future pilot should:

- Observe people attempting real coding tasks and document their current workaround.
- Check whether the provisional audience and workflow match a recurring need.
- Evaluate the coaching flow's usability and project-example relevance.
- Measure whether users can explain or reuse a concept after help, and identify the largest failure mode.
- Update this PRD and the roadmap based on product-specific evidence and set success thresholds.

**Current status (2026-12-01):** A read-only technical prototype and a desk-research synthesis are complete. The audience choice, real-world workflow, and learning impact remain unvalidated because no participants tested the product. Use the next pilot to measure independent attempts, comprehension or transfer, and retrieval relevance. See [Phase 1 results](PHASE-1-RESULTS.md) and [Phase 1 desk research](PHASE-1-DESK-RESEARCH.md).
