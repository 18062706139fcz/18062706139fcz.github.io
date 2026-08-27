# DeerFlow Book Reader-First Content Rewrite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rewrite all eight Chinese chapters around one end-to-end DeerFlow task so an average technical reader can follow the real control flow, inspect state changes, understand failure boundaries, and verify every code claim against DeerFlow commit `8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4`.

**Architecture:** Keep the standalone Vite/React book, routes, components, animations, and existing content data types. Replace chapter data only, strengthen content-contract tests, and add an opt-in source-verification test that compares every displayed snippet with the pinned source repository. Each chapter follows the approved sequence: scene, minimum conclusion, real call chain, state snapshot, source evidence, failure/counterfactual, fixed-version boundary, and three comprehension questions.

**Tech Stack:** TypeScript, React 19, Vite, Vitest, Playwright, pnpm, Git source verification.

---

## Task 1: Lock the reader-first content contract with failing tests

**Files:**

- Modify: `tests/unit/book-content.test.ts`

- [ ] Add a shared helper that extracts all Chinese copy from a chapter, including title, subtitle, dek, diagram text, section paragraphs, bullets, and notes.
- [ ] Add a test requiring every chapter to contain at least 2,500 Han characters.
- [ ] Add a test requiring every chapter to mention the teaching scenario file `sales-notes.pdf` and the deliverable `sales-review.md`.
- [ ] Add a test requiring every chapter to contain 4–5 source snippets, at least one section whose title or text represents a state snapshot, one concrete failure scene, one counterfactual, and a final section with at least three comprehension questions.
- [ ] Add accuracy guard tests that reject unsupported claims that enqueue, Redis StreamBridge, explicit SSE gap events, checkpoint request fields, delayed runs, completion callbacks, or cross-worker task takeover are implemented in the pinned version.
- [ ] Run `pnpm test -- tests/unit/book-content.test.ts` and confirm the new tests fail for the expected content gaps rather than test syntax errors.
- [ ] Commit with `test: define reader-first chapter contract`.

## Task 2: Rewrite Chapters 1 and 2 — from user problem to Run creation

**Files:**

- Modify: `src/content/book/chapters/01.ts`
- Modify: `src/content/book/chapters/02.ts`

- [ ] Rewrite Chapter 1 around the report request, contrasting a single model call with a long-running agent task and introducing only Thread, Run, Artifact, and the four-layer harness map.
- [ ] Include a before/after state snapshot, a concrete direct-HTTP-handler failure scene, a counterfactual explaining why the harness exists, four exact source snippets, fixed-version boundaries, and three answerable comprehension questions.
- [ ] Rewrite Chapter 2 as the exact browser-to-worker sequence: `thread.submit` → request normalization → `create_or_reject` → persisted `RunRecord` → `asyncio.create_task(run_agent(...))` → stream consumption.
- [ ] Show minimal HumanMessage, RunRecord, config/context, and event snapshots; distinguish HTTP request, Run resource, and process-local task.
- [ ] State precisely that reject, interrupt, and rollback are implemented, while enqueue returns 501 and checkpoint/delay/completion fields are not consumed by this execution path.
- [ ] Run `pnpm test -- tests/unit/book-content.test.ts` and confirm Chapters 1–2 now satisfy their contract while later chapters still fail.
- [ ] Commit with `content: rewrite run entry chapters`.

## Task 3: Rewrite Chapters 3 and 4 — agent loop and actual model context

**Files:**

- Modify: `src/content/book/chapters/03.ts`
- Modify: `src/content/book/chapters/04.ts`

- [ ] Rewrite Chapter 3 around one concrete HumanMessage → AI tool call → ToolMessage → final AIMessage loop.
- [ ] Explain what LangGraph's `create_agent` supplies and what DeerFlow assembles around it: model, tools, prompts, middleware order, `ThreadState`, stopping rules, recursion limit, clarification interrupts, and tool-error conversion.
- [ ] Add a message-state snapshot before and after a tool call, a tool-failure scene, a “without error conversion” counterfactual, 4–5 exact snippets, and comprehension questions.
- [ ] Rewrite Chapter 4 by constructing the exact model-visible context from separate sources: static prompt, human messages, dynamic date/memory reminder, uploads, tool schemas, summaries, and runtime config.
- [ ] Show snapshots before and after summarization and large tool-result offloading; clearly distinguish thread history, summary, and long-term memory.
- [ ] State that `DynamicContextMiddleware` only handles date/memory injection, that uploads and tool schemas arrive through other paths, and that memory persistence is asynchronous, debounced, and best-effort.
- [ ] Run `pnpm test -- tests/unit/book-content.test.ts` and confirm Chapters 1–4 satisfy the content contract.
- [ ] Commit with `content: rewrite agent context chapters`.

## Task 4: Rewrite Chapters 5 and 6 — capabilities and sub-agent boundaries

**Files:**

- Modify: `src/content/book/chapters/05.ts`
- Modify: `src/content/book/chapters/06.ts`

- [ ] Rewrite Chapter 5 using `read_file` as a Tool, report-writing instructions as a Skill, and a remote search integration as an MCP Tool.
- [ ] Explain Tool schema/execution/result, Skill frontmatter and `allowed-tools`, MCP configuration/tool objects, and deferred tool discovery with promotion stored in `ThreadState`.
- [ ] Include a capability-choice state snapshot, a policy failure scene, a “put everything in the system prompt” counterfactual, 4–5 exact snippets, a selection table represented through existing bullets/paragraphs, and comprehension questions.
- [ ] Rewrite Chapter 6 around parallel investigation of market, product, and channel causes.
- [ ] Follow `task` tool selection into `SubagentExecutor`; show the child's fresh message list, inherited sandbox/thread boundary, excluded recursive `task` tool, task lifecycle events, and final string returned to the parent.
- [ ] State that cancellation is cooperative at stream-iteration boundaries and does not instantly kill a long-running tool call.
- [ ] Include parent/child state snapshots, a context-copy counterfactual, a cancellation failure scene, 4–5 exact snippets, and comprehension questions.
- [ ] Run `pnpm test -- tests/unit/book-content.test.ts` and confirm Chapters 1–6 satisfy the content contract.
- [ ] Commit with `content: rewrite capability delegation chapters`.

## Task 5: Rewrite Chapters 7 and 8 — artifacts, observability, and recovery limits

**Files:**

- Modify: `src/content/book/chapters/07.ts`
- Modify: `src/content/book/chapters/08.ts`

- [ ] Rewrite Chapter 7 from “the file exists but the UI cannot see it” through workspace/uploads/outputs, virtual path mapping, provider lookup, file tools, `present_files`, `ThreadState.artifacts`, and frontend download/preview.
- [ ] State that Sandbox is an interface, Local and AIO are providers, local mode is not container isolation, and HTML/XHTML/SVG are forced downloads.
- [ ] Include disk-path/artifact state snapshots, an outputs-boundary failure scene, a “file existence equals delivery” counterfactual, 4–5 exact snippets, and comprehension questions.
- [ ] Rewrite Chapter 8 by comparing Checkpoint, RunRecord, RunEventStore, and StreamBridge for one Run.
- [ ] Explain Last-Event-ID replay, retention window, heartbeat/end sentinel, cancel/rollback snapshot use, worker finalization, and SQLite startup orphan reconciliation.
- [ ] State precisely that the pinned version has only an in-memory StreamBridge, Redis raises `NotImplementedError`, missing replay history produces a warning and resumes at the earliest retained event without an explicit gap event, and orphan reconciliation marks runs error rather than resuming or taking over work.
- [ ] Include four-fact state snapshots, stuck-running and cross-worker-cancel failure scenes, a persistence-versus-high-availability counterfactual, 4–5 exact snippets, and comprehension questions.
- [ ] Run `pnpm test -- tests/unit/book-content.test.ts` and confirm all eight chapters satisfy the content contract.
- [ ] Commit with `content: rewrite artifact runtime chapters`.

## Task 6: Verify every displayed source snippet against the pinned commit

**Files:**

- Create: `tests/source/book-source.test.ts`

- [ ] Write a Vitest test gated by `DEERFLOW_SOURCE_ROOT`; skip with a clear reason when the sibling DeerFlow repository is unavailable.
- [ ] Assert the supplied repository resolves commit `8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4`.
- [ ] Parse each snippet's pinned GitHub URL into a repository path, load that file with `git show <commit>:<path>`, normalize display indentation only, and require the snippet to occur as one contiguous source fragment.
- [ ] Run `DEERFLOW_SOURCE_ROOT=/Users/bytedance/Documents/Playground/deer-flow pnpm test -- tests/source/book-source.test.ts` and confirm every snippet matches.
- [ ] Correct chapter snippets or prose claims revealed by the verification; do not weaken normalization to permit non-contiguous or rewritten code.
- [ ] Run the full unit suite with `pnpm test`.
- [ ] Commit with `test: verify book snippets against DeerFlow source`.

## Task 7: Final readability, browser, and production verification

**Files:**

- Modify only files required by verified defects.

- [ ] Read all eight chapters in route order and check that the shared task state advances consistently without resetting terminology or contradicting earlier chapters.
- [ ] Search for placeholders, unsupported marketing adjectives, undefined first-use terms, and claims containing enqueue, Redis, gap event, checkpoint request, delayed run, completion callback, recovery, or takeover; reconcile each match with the pinned source.
- [ ] Run `pnpm run format` and inspect the diff to ensure only intended files changed.
- [ ] Run `pnpm run typecheck`.
- [ ] Run `pnpm test`.
- [ ] Run `pnpm run build`.
- [ ] Start the standalone preview on a free local port and run `pnpm run test:e2e` against it.
- [ ] Inspect Chapters 1, 4, 6, and 8 at desktop width and 390px width; verify no horizontal overflow, highlighted code remains readable, navigation transition remains visible, and the comprehension section is legible.
- [ ] Run `git diff --check` and `git status --short`.
- [ ] Commit any verification fixes with `fix: polish reader-first book content`.
- [ ] Review the complete branch diff against the approved design and merge the branch into the standalone project's main branch without modifying the DeerFlow source repository.
