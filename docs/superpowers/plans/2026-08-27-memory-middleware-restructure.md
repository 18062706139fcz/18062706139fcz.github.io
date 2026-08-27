# Memory and Middleware Chapter Restructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expand the standalone DeerFlow Book to ten current-source chapters, with standalone Middleware and Memory/OpenViking explanations that an average reader can understand and use for diagnosis.

**Architecture:** Keep the existing Next.js reader and chapter data model. Reorder content modules to put Middleware after the agent loop and Memory after context, pin every snippet to DeerFlow commit `a94b2d88973d9b16ca1e562061fbb7e38c957820`, and enforce the teaching contract with unit, source-evidence, and browser tests.

**Tech Stack:** Next.js 15, React 19, TypeScript, Shiki, Vitest, Playwright, pnpm.

---

## File map

- `src/content/book/chapters/04.ts`: new standalone Middleware chapter.
- `src/content/book/chapters/05.ts`: current Context chapter, moved and audited.
- `src/content/book/chapters/06.ts`: new standalone Memory/OpenViking chapter.
- `src/content/book/chapters/07.ts`–`10.ts`: moved and current-source-audited capability, subagent, artifact, and runtime chapters.
- `src/content/book/chapters/01.ts`–`03.ts`: source-baseline and fact audit for the opening chapters.
- `src/content/book/chapters/index.ts`: ten-chapter registry.
- `tests/unit/book-content.test.ts`: ten-chapter teaching and key-fact contract.
- `tests/source/book-source.test.ts`: current commit and exact-source contract.
- `tests/e2e/book.spec.ts`: cover count, new chapter routes, diagrams, navigation, and source cards.
- `README.md`: current scope, ten-chapter map, and source baseline.

### Task 1: Lock the new content contract with failing tests

**Files:**

- Modify: `tests/unit/book-content.test.ts`
- Modify: `tests/source/book-source.test.ts`
- Modify: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Change the ordered chapter expectation to `01` through `10`.**

  Require chapter 04 copy to contain `Middleware`, `after_model`, `逆序`, `ClarificationMiddleware`, and `sales-notes.pdf`; require chapter 06 to contain `DeerMem`, `OpenViking`, `memory.mode: middleware`, `OpenViking MCP`, `add_nowait`, `fail_open`, and `sales-review.md`.

- [ ] **Step 2: Change the pinned source commit.**

  Set the source-test constant and URL matcher to `a94b2d88973d9b16ca1e562061fbb7e38c957820`.

- [ ] **Step 3: Add browser expectations.**

  Expect ten cover links; expect `/chapter/04` to render the Middleware heading and a four-step diagram; expect `/chapter/06` to render the Memory heading, an OpenViking source link, and correct previous/next navigation.

- [ ] **Step 4: Run the focused tests and verify RED.**

  Run: `pnpm vitest run tests/unit/book-content.test.ts tests/source/book-source.test.ts`

  Expected: FAIL because only eight chapters exist and source URLs still use the old commit. Source evidence may skip when `DEERFLOW_SOURCE_ROOT` is absent, but the unit commit matcher must fail.

### Task 2: Reorder the book to ten chapters

**Files:**

- Modify: `src/content/book/chapters/04.ts`–`08.ts`
- Create: `src/content/book/chapters/09.ts`
- Create: `src/content/book/chapters/10.ts`
- Modify: `src/content/book/chapters/index.ts`

- [ ] **Step 1: Move existing topic modules without changing their prose yet.**

  Shift old Context `04 → 05`, Capabilities `05 → 07`, Subagents `06 → 08`, Artifacts `07 → 09`, and Runtime Facts `08 → 10`. Update each exported `slug` to its new two-digit number.

- [ ] **Step 2: Register ten modules.**

  Import `chapter09` and `chapter10`, and return all chapters in numeric learning order.

- [ ] **Step 3: Add minimal compiling chapter shells for 04 and 06.**

  Each shell must satisfy `BookChapter`, include the shared `sales-notes.pdf` task, a four-step diagram, four source-backed snippet slots, a state snapshot, a failure scene, an “如果没有” section, and a final three-question self-check.

- [ ] **Step 4: Run typecheck.**

  Run: `pnpm typecheck`

  Expected: PASS. Unit content tests remain RED because the shells do not yet meet length and fact requirements.

### Task 3: Write the standalone Middleware chapter from current source

**Files:**

- Modify: `src/content/book/chapters/04.ts`
- Test: `tests/unit/book-content.test.ts`
- Test: `tests/source/book-source.test.ts`

- [ ] **Step 1: Select four or five contiguous source excerpts.**

  Use the pinned versions of `lead_agent/agent.py`, `tool_error_handling_middleware.py`, one concrete tool wrapper, and the terminal tail. Keep each excerpt short enough that a reader can identify input, decision, and output.

- [ ] **Step 2: Write the reader-first explanation.**

  Cover the five middleware groups in the design, hook direction, conditional assembly, reverse `after_model` order, extension placement, and one ordering failure. Reach at least 2,500 Han characters without padding or duplicating paragraphs.

- [ ] **Step 3: Run unit and source tests with the current checkout.**

  Run: `DEERFLOW_SOURCE_ROOT=/tmp/deerflow-current.RUsn7y pnpm vitest run tests/unit/book-content.test.ts tests/source/book-source.test.ts`

  Expected: Chapter 04 assertions and every Chapter 04 source fragment PASS; later-chapter old-source assertions may remain RED until Task 5.

### Task 4: Write the standalone Memory/OpenViking chapter from current source

**Files:**

- Modify: `src/content/book/chapters/06.ts`
- Test: `tests/unit/book-content.test.ts`
- Test: `tests/source/book-source.test.ts`

- [ ] **Step 1: Select five contiguous source excerpts.**

  Use `dynamic_context_middleware.py` for recall, `memory_middleware.py` for post-agent capture, `manager.py` for the backend contract or pre-compaction hook, `openviking_manager.py` for mode/read behavior, and `docs/OPENVIKING.md` or config source for the minimal configuration.

- [ ] **Step 2: Write the four-box distinction and three-path walkthrough.**

  Explain history/state/summary/memory, automatic read/write/pre-compaction paths, DeerMem versus OpenViking, automatic backend versus MCP, Session mapping, USER-key boundary, failure policies, missing CRUD/UI, and absence of at-least-once guarantees. Reach at least 2,500 Han characters with the shared task and concrete diagnosis steps.

- [ ] **Step 3: Run focused unit and source tests.**

  Run: `DEERFLOW_SOURCE_ROOT=/tmp/deerflow-current.RUsn7y pnpm vitest run tests/unit/book-content.test.ts tests/source/book-source.test.ts`

  Expected: Chapter 04 and 06 requirements PASS; old-source mismatches in the remaining chapters identify the Task 5 audit list.

### Task 5: Audit the other eight chapters against current main

**Files:**

- Modify: `src/content/book/chapters/01.ts`–`03.ts`
- Modify: `src/content/book/chapters/05.ts`
- Modify: `src/content/book/chapters/07.ts`–`10.ts`

- [ ] **Step 1: Replace every old source URL with a current pinned path and contiguous excerpt.**

  Do not mechanically change only the SHA. For each excerpt, find the current implementation, then update the surrounding explanation so names, lifecycle, persistence, and limitations still match.

- [ ] **Step 2: Remove duplicated Memory and Middleware teaching.**

  Chapter 03 should introduce the chain only and point conceptually to 04. Chapter 05 should explain constructed model input and summary budgets, then point to 06 for durable cross-thread memory. Keep enough bridge text that either chapter still reads coherently alone.

- [ ] **Step 3: Run the exact-source suite.**

  Run: `DEERFLOW_SOURCE_ROOT=/tmp/deerflow-current.RUsn7y pnpm vitest run tests/source/book-source.test.ts`

  Expected: 2 source-evidence tests PASS with zero mismatches across all ten chapters.

- [ ] **Step 4: Run the content suite.**

  Run: `pnpm vitest run tests/unit/book-content.test.ts`

  Expected: all chapter-order, length, teaching-sequence, and factual-boundary tests PASS.

### Task 6: Update navigation copy and browser coverage

**Files:**

- Modify: `tests/e2e/book.spec.ts`
- Modify: `README.md`
- Modify only if tests expose a hard-coded count: `src/components/book/*.tsx`, `src/app/**/*.tsx`

- [ ] **Step 1: Update route-transition and navigation expectations for the new order.**

  Test `03 → 04` for the Middleware transition and `05 → 06` for Memory. Keep reduced-motion, fixed-control, theme, and no-JavaScript coverage unchanged.

- [ ] **Step 2: Update README.**

  Document ten chapters, the current source SHA, standalone-project commands, and the distinction between OpenViking automatic memory and OpenViking MCP.

- [ ] **Step 3: Run browser tests against a production server.**

  Run server: `pnpm build && pnpm start --port 3101`

  Run tests: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3101 pnpm test:e2e`

  Expected: all Playwright tests PASS, including ten cover links, both new chapters, syntax colors, page transitions, mobile TOC, and English summaries.

### Task 7: Final verification and integration readiness

**Files:**

- Check: entire worktree

- [ ] **Step 1: Run formatting check.**

  Run: `pnpm format`

  Expected: exit 0 with all files formatted.

- [ ] **Step 2: Run all unit and source tests.**

  Run: `DEERFLOW_SOURCE_ROOT=/tmp/deerflow-current.RUsn7y pnpm test`

  Expected: all test files and tests PASS; none of the source-evidence tests are skipped.

- [ ] **Step 3: Run typecheck and production build.**

  Run: `pnpm typecheck && pnpm build`

  Expected: both commands exit 0.

- [ ] **Step 4: Inspect the diff and confirm project isolation.**

  Run: `git status --short && git diff --check && git diff --stat main...HEAD`

  Expected: only `deerflow-book` content/tests/docs changed; no files under the separate `deer-flow` repository changed.
