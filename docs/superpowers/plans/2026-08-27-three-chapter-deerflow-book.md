# Three-Chapter DeerFlow Book Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the ten-module chapter structure with a three-chapter book that first establishes DeerFlow's boundary, then follows one task end to end.

**Architecture:** The content index will expose only chapters `00`, `01`, and `02`. Source cards become plain evidence blocks embedded between ordinary paragraphs; the question/answer guide layer and `sourceBridge` are removed. Section levels allow one long control-flow chapter to contain skippable H3 details without turning every subsystem into a chapter.

**Tech Stack:** TypeScript, React 19, Next.js 16, Vitest, Playwright, Shiki, Prettier

---

### Task 1: Write the failing three-chapter content contract

**Files:**

- Modify: `tests/unit/book-content.test.ts`

- [ ] **Step 1: Replace the ten-chapter assertion**

Assert `chapters.map(chapter => chapter.slug)` equals `['00', '01', '02']` and `getChapter('03')` is undefined.

- [ ] **Step 2: Remove tests for source-guide and source-bridge templates**

Replace them with assertions that every linked snippet appears exactly once, has a real pinned-commit GitHub URL, and has ordinary prose on both sides of its insertion point.

- [ ] **Step 3: Assert the required ideas remain**

Check the combined Chinese copy contains `Middleware`, `Memory`, `OpenViking`, `Sub-agent`, `Sandbox`, `present_files`, `Artifact`, `Checkpoint`, `RunEventStore`, and `StreamBridge`.

- [ ] **Step 4: Run the focused test and verify RED**

Run: `pnpm exec vitest run tests/unit/book-content.test.ts --reporter=verbose`

Expected: FAIL because the index still has ten chapters and the old content model still requires guides and bridges.

### Task 2: Simplify source rendering and support nested sections

**Files:**

- Modify: `src/content/book/types.ts`
- Modify: `src/components/book/code-excerpt.tsx`
- Delete: `src/components/book/source-reading-guide.tsx`
- Modify: `src/components/book/book-reader.tsx`
- Modify: `src/components/book/chapter-toc.tsx`
- Modify: `src/components/book/book-header.tsx`
- Modify: `tests/unit/source-reading-guide.test.ts`

- [ ] **Step 1: Remove the guide and bridge types**

`BookSnippet` keeps `id`, `language`, `label`, `sourceUrl`, and `code`. `BookSection` keeps explicit `snippetAfterParagraph` for source sections but no `sourceBridge`; add optional `level: 2 | 3` and `aside: boolean`.

- [ ] **Step 2: Render a plain evidence block**

Make `CodeExcerpt` render only the file label, GitHub link, highlighted code, copy button, and pin button. Remove imports of `SourceReadingGuide` and `SourceReadingConclusion`.

- [ ] **Step 3: Render H2/H3 from the content level**

Use `<h3>` when `section.level === 3`; otherwise use `<h2>`. Add `is-aside` to section class names for skippable details.

- [ ] **Step 4: Make the header count dynamic**

Pass the last chapter slug or total from the chapter index; render `00 / 02`, `01 / 02`, `02 / 02`.

- [ ] **Step 5: Run typecheck and verify migration failures**

Run: `pnpm run typecheck`

Expected: FAIL only in old chapter data and tests until the new three chapters are written.

### Task 3: Write chapter 00 and chapter 01

**Files:**

- Create: `src/content/book/chapters/00.ts`
- Rewrite: `src/content/book/chapters/01.ts`

- [ ] **Step 1: Write the short reading map**

Chapter 00 explains the teaching command, three-chapter route, pin/source-link behavior, and the fact that the command is notation rather than a released CLI.

- [ ] **Step 2: Start chapter 01 with the concrete report task**

Introduce `sales-notes.pdf` and `sales-review.md` before defining Harness, Run, ThreadState, or Artifact.

- [ ] **Step 3: Build the minimum mental model**

Progress from one model call's limitations to Agent loop, then to DeerFlow's Run/tool/Middleware/state/Sandbox/Artifact shell. Reuse the system diagram only after these needs have appeared.

- [ ] **Step 4: Select five to seven decisive source excerpts**

Keep the Agent factory, `RunCreateRequest`, `RunContext`, `ThreadState`, Sandbox interface, and Artifact registration boundary. Put explanations in ordinary paragraphs immediately before and after each excerpt.

- [ ] **Step 5: End with one compact “为什么不” section**

Answer why this is not a single model call, why Run cannot belong to an HTTP connection, and why a disk file is not automatically an Artifact.

### Task 4: Write chapter 02 as one end-to-end trace

**Files:**

- Rewrite: `src/content/book/chapters/02.ts`

- [ ] **Step 1: Pin the run skeleton first**

The first snippet must show the shortest real chain around `start_run`, `run_agent`, `agent.astream`, event publishing, and final settlement. Its prose names all objects that later sections will revisit.

- [ ] **Step 2: Follow runtime order**

Write H2 stages for submission, Run creation, Agent assembly, model/tool loop, file delivery, and settlement. Do not group by repository directory.

- [ ] **Step 3: Insert mechanisms where the trace needs them**

Use H3/aside sections for Middleware order, Context summary and Memory, Sub-agent delegation, and crash/reconnect persistence. Each aside must state where the main trace paused and where it resumes.

- [ ] **Step 4: Use twelve to eighteen source excerpts**

Select only code that changes the reader's execution model. Keep exact identifiers in the surrounding prose and link every excerpt to the pinned DeerFlow commit.

- [ ] **Step 5: End with the concrete result**

Return to `sales-review.md`: show the outputs file, `present_files` update, final Run state, event end, and what survives a page refresh.

### Task 5: Remove the old chapter index and update the shell

**Files:**

- Modify: `src/content/book/chapters/index.ts`
- Delete: `src/content/book/chapters/03.ts`
- Delete: `src/content/book/chapters/04.ts`
- Delete: `src/content/book/chapters/05.ts`
- Delete: `src/content/book/chapters/06.ts`
- Delete: `src/content/book/chapters/07.ts`
- Delete: `src/content/book/chapters/08.ts`
- Delete: `src/content/book/chapters/09.ts`
- Delete: `src/content/book/chapters/10.ts`
- Modify: `src/components/book/book-cover.tsx`
- Modify: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Export only three chapters**

Import and order `chapter00`, `chapter01`, `chapter02` in the chapter index.

- [ ] **Step 2: Update the cover**

Change the heading from “十章，拆开同一条命令” to “三章，跟完同一项任务” and render exactly three cards.

- [ ] **Step 3: Delete the unused chapter modules**

Remove `03.ts` through `10.ts` after the index no longer imports them.

- [ ] **Step 4: Rewrite browser expectations**

Test three cover cards, routes 00/01/02, dynamic header count, H3 table of contents, plain source cards, and existing navigation/hover/motion/typography behaviors.

### Task 6: Verify, merge, and publish

**Files:**

- Modify only when verification exposes an in-scope defect.

- [ ] **Step 1: Run focused formatting**
- [ ] **Step 2: Run `pnpm run typecheck && pnpm test && pnpm run build`**
- [ ] **Step 3: Run the full Playwright suite against port 3124**
- [ ] **Step 4: Visually inspect all three chapters at desktop and mobile widths**
- [ ] **Step 5: Commit, fast-forward into `master`, and re-run merged tests**
- [ ] **Step 6: Push `master` and wait for GitHub Pages deployment**
- [ ] **Step 7: Verify the deployed cover has three chapters and pages 00/01/02 contain the new opening and final Artifact path**
- [ ] **Step 8: Remove the clean worktree and merged feature branch**
