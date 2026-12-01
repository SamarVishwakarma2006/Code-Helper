# Phase 1: Desk Research on Learner and Developer Concerns

**Status:** Completed as secondary research; product-specific validation remains open
**Research date:** 2026-12-01

## Purpose and method

This desk-research pass was requested in place of participant interviews. It reviews published developer survey results and studies of AI support for novice programming to identify concerns and design implications for a coding coach that guides users instead of completing coding tasks for them.

The sources below include surveys, controlled studies, and a preprint. They describe their own participants and settings; they are not a representative study of this extension's intended users. No interviews, observations, or tests of this product were conducted. Search and source review are not a substitute for validating the product with its intended users.

## Evidence reviewed

| Source and participants | Relevant findings | Limits for this product |
| --- | --- | --- |
| [Stack Overflow Developer Survey 2026: AI](https://survey.stackoverflow.co/2026/ai), developer survey respondents | 48% say they trust AI when they can easily validate its answers. Among reasons to avoid AI at work or school, 17.1% cite losing job skills or training AI to replace people, and 13.0% cite privacy or security. | Broad developer population, not specifically novice learners or users of this extension. Self-reported attitudes do not establish behavior or learning outcomes. |
| Penney et al., [“Can ChatGPT be Used as a Learning Tool? An Exploratory Study on the Impact of ChatGPT on Programming Learning”](https://doi.org/10.1145/3719160.3736625), ACM CUI 2025; 20 novice programming students | Students often used short prompts with little context and received long answers. Participants described checking answers elsewhere because they did not fully trust accuracy. The AI interaction felt less judgmental for asking basic questions. The small study found no statistically significant difference in quiz learning gains between its ChatGPT and human-tutor groups. | Small, task-specific study using an older model and a pointer-programming task; not evidence that all AI tutoring fails or succeeds. It does highlight verification and scaffolding needs. |
| Nguyen et al., [“How Beginning Programmers and Code LLMs (Mis)read Each Other”](https://www.feldmanmolly.com/author-version-chi24.pdf), CHI 2024; 120 beginning programmers across three institutions | In a controlled prompting task, the mean success rate per attempt was 24%, rising to 57% after repeated attempts. Participants struggled to express intent and refine prompts; some also found generated code hard to understand. | Study reflects earlier code LLMs and specific study tasks. It identifies interaction barriers, but does not test this extension's hint workflow. |
| Wu, Tang, and Ericson, [“Learner and Instructor Needs in AI-Supported Programming Learning Tools”](https://arxiv.org/abs/2503.00144), 2025 preprint; participatory design with 15 novice learners and 10 instructors, followed by a survey of 172 introductory programming students | Learners valued progress information, visual explanations, challenge, and encouragement. Most respondents preferred learner control over help level or control with system suggestions. Instructors also raised the risk of overwhelming learners with too many choices. | Preprint and course-based sample. Preferences are not proof that a particular control design improves learning or retention. |
| [CodeFlow Assistant study](https://bera-journals.onlinelibrary.wiley.com/doi/10.1111/bjet.13589), British Journal of Educational Technology, 2025 | A structured AI assistant with multiple levels of scaffolding was associated with stronger coding scores and self-regulated learning measures than the comparison condition, with comparable concept understanding in that study. | A purpose-built tool in a specific Python course and study design. Results cannot be assumed to transfer to a cross-IDE extension or its project-recall feature. |

## Synthesis: concerns that matter to this product

1. **Users need to check the help.** Trust appears tied to whether a response can be validated. The coach should show the files and excerpts it used, link claims to code locations, state uncertainty, and make it easy to reject a weak example.
2. **Learners may lose practice if help jumps straight to an answer.** Survey respondents report concern about losing skills, while learning studies do not support assuming that a correct generated answer automatically teaches its reader. The product should preserve room for the learner to attempt, explain, and revise.
3. **Prompting is itself a barrier.** Beginners may not know the right terminology or how much context to provide. The coach should help users frame a question and use visible, bounded context rather than requiring expert prompt-writing.
4. **Support should feel safe, but remain useful.** A nonjudgmental place to ask basic questions can be valuable. Replies should be encouraging and clear without becoming long, generic explanations that obscure the next action.
5. **Learners want control, while too many settings can burden them.** Keep hint depth user-controlled with a simple default path and optional adjustments. Avoid turning every help request into a configuration task.
6. **Privacy and skill development are part of trust.** Explain what context leaves the editor, let users inspect it before sending, and avoid collecting workspace content or learning telemetry by default.
7. **Measure learning separately from task completion.** A completed task or positive rating cannot establish understanding. Product evaluation should include whether users can explain or reuse a concept after help, alongside relevance, effort, and task progress.

## Product decisions informed by this research

- Keep the current user-initiated, graduated-hint approach and make the next level optional.
- Preserve visible context confirmation and navigable source references as core trust features.
- Keep project retrieval explainable: show why an example was selected and allow the learner to ignore it.
- Prefer concise, actionable hints; offer additional detail progressively.
- Make the learner's own attempt and explanation first-class inputs to follow-up help.
- Treat privacy and local context boundaries as product requirements, not only implementation details.
- Use comprehension and transfer measures in any future product-specific pilot; do not report learning impact from extension usage or task completion alone.

## What this research does not establish

- It does not show that the target audience selected in the PRD has the most urgent need.
- It does not show that users will install, return to, or prefer this extension over general coding agents or tutors.
- It does not show that project-specific recall or graduated hints improve learning in this product.
- It does not validate the prototype's usability, compatibility across agent IDEs, or provider choices.
- It does not replace interviews, observation, or a product-specific learning evaluation. Those activities remain open; no participant research was conducted in this pass.

## Source list

- Stack Overflow, [2026 Developer Survey: AI](https://survey.stackoverflow.co/2026/ai).
- Penney et al., [ACM CUI 2025 study](https://doi.org/10.1145/3719160.3736625).
- Nguyen et al., [CHI 2024 study author version](https://www.feldmanmolly.com/author-version-chi24.pdf).
- Wu, Tang, and Ericson, [2025 preprint](https://arxiv.org/abs/2503.00144).
- [CodeFlow Assistant study, British Journal of Educational Technology (2025)](https://bera-journals.onlinelibrary.wiley.com/doi/10.1111/bjet.13589).
