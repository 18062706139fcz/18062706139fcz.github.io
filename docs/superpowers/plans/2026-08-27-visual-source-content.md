# Visual Source Content Upgrade Implementation Plan

> **For Codex:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Turn every chapter into a visual, source-backed explanation by adding one native concept diagram per chapter, raising source coverage to at least four code-backed sections per chapter, and placing code inside the argument instead of after the prose.

**Architecture:** Extend the chapter content model with a small declarative diagram schema and render it through one accessible HTML/CSS component. Keep all chapter-specific meaning in `src/content/book/chapters/*.ts`, while `BookReader` owns the reading rhythm and existing `CodeExcerpt` owns syntax-highlighted source cards. All snippets are copied from DeerFlow commit `8fca56c` and link to that exact revision.

**Tech Stack:** Next.js 16, React 19, TypeScript, CSS, Vitest, Playwright, Shiki.

---

### Task 1: Lock the new content contract with failing tests

**Files:**

- Modify: `src/content/book/types.ts`
- Modify: `tests/unit/book-content.test.ts`
- Modify: `tests/e2e/book.spec.ts`

**Step 1: Write the failing unit tests**

Require every chapter to expose a four-step diagram, at least four snippets, and at least four code-backed sections. Require chapter 04 to bind all five sections to code.

**Step 2: Write the failing browser tests**

On `/chapter/04`, assert that the chapter concept figure has an accessible name, renders four semantic steps, and the article contains five `.book-code` cards.

**Step 3: Run the targeted tests and confirm the intended failures**

Run: `npm run test -- tests/unit/book-content.test.ts`

Run: `npx playwright test tests/e2e/book.spec.ts --grep "concept diagram|source-backed"`

Expected: failures for the missing `diagram` contract and insufficient snippet coverage.

**Step 4: Add only the diagram type contract**

Add `BookDiagram` with `title`, `caption`, `kind`, and exactly four `{ label, detail }` steps; add `diagram: BookDiagram` to `BookChapter`.

**Step 5: Commit the test contract**

```bash
git add src/content/book/types.ts tests/unit/book-content.test.ts tests/e2e/book.spec.ts
git commit -m "test: define visual source chapter contract"
```

### Task 2: Build the diagram and source-first reading rhythm

**Files:**

- Create: `src/components/book/book-concept-diagram.tsx`
- Modify: `src/components/book/book-reader.tsx`
- Modify: `src/app/globals.css`
- Test: `tests/e2e/book.spec.ts`

**Step 1: Implement an accessible native concept diagram**

Render a `<figure>` with a labelled heading, caption, and ordered list. Use semantic text rather than a canvas or raster image so the diagram remains searchable, theme-aware, responsive, and accessible.

**Step 2: Integrate the diagram into the Chinese chapter hero**

Replace the generic four-label Chinese `SystemMap` with `BookConceptDiagram`. Retain the compact English map in the bilingual summary.

**Step 3: Move code into the middle of each argument**

For code-backed sections render: first two paragraphs, source card, remaining paragraphs, bullets, note. Preserve the existing order for sections without code.

**Step 4: Style all three diagram modes**

Create desktop horizontal layouts and mobile vertical layouts for `flow`, `loop`, and `layers`. Add visible step numbers, connectors, theme colors, focus-safe contrast, reduced-motion handling, and no horizontal overflow at 390px.

**Step 5: Run component-facing tests**

Run: `npm run test`

Run: `npx playwright test tests/e2e/book.spec.ts --grep "concept diagram|mobile|source-backed"`

Expected: diagram structure passes once chapter fixtures are added; code-count tests remain red until content tasks finish.

**Step 6: Commit the presentation layer**

```bash
git add src/components/book/book-concept-diagram.tsx src/components/book/book-reader.tsx src/app/globals.css
git commit -m "feat: add chapter concept diagrams"
```

### Task 3: Add diagrams and source coverage to chapters 01–04

**Files:**

- Modify: `src/content/book/chapters/01.ts` through `04.ts`
- Source-read only: `/Users/bytedance/Documents/Playground/deer-flow/backend/app/gateway/routers/thread_runs.py`
- Source-read only: `/Users/bytedance/Documents/Playground/deer-flow/backend/packages/harness/deerflow/agents/**`
- Source-read only: `/Users/bytedance/Documents/Playground/deer-flow/backend/packages/harness/deerflow/runtime/**`

**Step 1: Read exact code from the pinned commit**

Use `git -C /Users/bytedance/Documents/Playground/deer-flow show 8fca56c:<path>` for every excerpt. Copy complete 8–18 line units without ellipses.

**Step 2: Add chapter diagrams**

- 01 Harness overview: UI → Gateway → Lead Agent → Runtime
- 02 Run timeline: Request → Run record → Agent loop → Events
- 03 Agent loop: Runtime config → Middleware → Model/Tools → ThreadState
- 04 Context lifecycle: Dynamic context → Budget → Summary → Memory

**Step 3: Raise chapters 01–03 to four code-backed sections**

Use agent features/factory and runtime worker for 01; worker streaming and event store for 02; middleware assembly and `ThreadState` for 03. Give every source card a precise label and pinned GitHub URL.

**Step 4: Bind all five chapter 04 sections to code**

Keep dynamic context and summarization factory, then add skill preservation from `summarization_middleware.py`, output budgeting from `tool_output_budget_middleware.py`, and durable fact extraction from `memory_middleware.py`.

**Step 5: Run the content and browser tests**

Run: `npm run test -- tests/unit/book-content.test.ts`

Run: `npx playwright test tests/e2e/book.spec.ts --grep "concept diagram|source-backed"`

Expected: chapter 04 passes five-card coverage; the global minimum remains red until chapters 05–08 are complete.

**Step 6: Commit chapters 01–04**

```bash
git add src/content/book/chapters/{01,02,03,04}.ts
git commit -m "content: ground chapters one through four in source"
```

### Task 4: Add diagrams and source coverage to chapters 05–08

**Files:**

- Modify: `src/content/book/chapters/05.ts` through `08.ts`
- Source-read only: `/Users/bytedance/Documents/Playground/deer-flow/backend/packages/harness/deerflow/tools/**`
- Source-read only: `/Users/bytedance/Documents/Playground/deer-flow/backend/packages/harness/deerflow/skills/**`
- Source-read only: `/Users/bytedance/Documents/Playground/deer-flow/backend/packages/harness/deerflow/subagents/**`
- Source-read only: `/Users/bytedance/Documents/Playground/deer-flow/backend/packages/harness/deerflow/sandbox/**`
- Source-read only: `/Users/bytedance/Documents/Playground/deer-flow/backend/packages/harness/deerflow/runtime/**`

**Step 1: Add chapter diagrams**

- 05 Ability discovery: Tool contract → Policy → Skill/MCP → Result
- 06 Delegation: Parent → Task tool → Sub-agent → Result
- 07 Sandbox lifecycle: Acquire → Virtual path → Execute → Release
- 08 Recovery: Event → Checkpoint → Lease → Resume

**Step 2: Raise chapter 05 to four code-backed sections**

Keep tool assembly and skill frontmatter; add deferred tool discovery/policy and centralized tool-error handling.

**Step 3: Raise chapter 06 to four code-backed sections**

Keep task delegation and execution; add registry selection, isolated initial-state construction, and/or compact result return.

**Step 4: Raise chapter 07 to four code-backed sections**

Add the sandbox interface, keep lazy acquisition and virtual-path state, then add executable security validation and failure classification.

**Step 5: Raise chapter 08 to four code-backed sections**

Keep checkpoint and event-store contracts; add journal/worker coordination, lease validation, and finalization/resume behavior.

**Step 6: Run all automated tests**

Run: `npm run format`

Run: `npm run typecheck`

Run: `npm run test`

Run: `npm run build`

Run: `npm run test:e2e`

Expected: all commands pass.

**Step 7: Commit chapters 05–08**

```bash
git add src/content/book/chapters/{05,06,07,08}.ts
git commit -m "content: ground chapters five through eight in source"
```

### Task 5: Visual QA, review, and integration

**Files:**

- Modify as needed: `src/app/globals.css`
- Modify as needed: `src/components/book/book-concept-diagram.tsx`
- Modify as needed: `src/content/book/chapters/*.ts`

**Step 1: Start the production build locally**

Run: `npm run build && pnpm exec next start --hostname 127.0.0.1 --port 3100`

**Step 2: Inspect representative chapters**

Capture chapter 04 at desktop and 390px mobile widths. Inspect one structurally different diagram, such as chapter 03 `loop` or chapter 07 `layers`, in both light and dark themes.

**Step 3: Fix visible regressions**

Check diagram connectors, source-card spacing, syntax colors, sticky navigation, chapter transitions, anchor scrolling, and horizontal overflow.

**Step 4: Run final verification from a clean tree**

Run: `git status --short`

Run: `npm run format && npm run typecheck && npm run test && npm run build && npm run test:e2e`

Expected: clean worktree after generated Next.js noise is restored; every check passes.

**Step 5: Request code/content review**

Ask the existing reviewer to verify exact pinned source excerpts, accessibility, responsive behavior, and chapter coverage. Address all material findings and rerun the relevant checks.

**Step 6: Integrate the feature branch**

Merge `codex/visual-source-content` into the standalone book project only. Do not modify `/Users/bytedance/Documents/Playground/deer-flow`.
