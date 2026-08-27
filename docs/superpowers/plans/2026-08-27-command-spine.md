# DeerFlow Book Command Spine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reframe all ten chapters around one readable teaching command while preserving the exact DeerFlow runtime boundary.

**Architecture:** Add structured command-trace data to every chapter and render it with one reusable component in the Chinese hero. Rewrite chapter openings and learning maps so each chapter follows one parameter or execution stage into the real API and runtime. Keep source excerpts pinned to the audited DeerFlow commit.

**Tech Stack:** Next.js 16, React 19, TypeScript, CSS, Vitest, Playwright.

---

### Task 1: Lock the narrative contract with failing tests

**Files:**

- Modify: `tests/unit/book-content.test.ts`
- Modify: `tests/e2e/book.spec.ts`

- [ ] Add a unit test requiring every chapter to expose the same teaching command, a distinct focus, a real runtime landing point, and the non-CLI disclaimer.
- [ ] Add an E2E test requiring the command card and `thread.submit → POST /runs/stream → start_run → run_agent → agent.astream` truth trail on chapter 1.
- [ ] Run `pnpm test` and confirm TypeScript/content tests fail because `commandTrace` does not exist.

### Task 2: Add and render CommandTrace

**Files:**

- Modify: `src/content/book/types.ts`
- Create: `src/components/book/command-trace.tsx`
- Modify: `src/components/book/book-reader.tsx`
- Modify: `src/app/globals.css`

- [ ] Define `BookCommandTrace` with `command`, `focus`, `landing`, and `disclaimer` fields.
- [ ] Render a terminal-style, accessible command card only in the Chinese chapter hero.
- [ ] Style token spans, explanatory rows, light/dark themes, and mobile wrapping without overflow.
- [ ] Run `pnpm typecheck` and confirm the only remaining failures are missing chapter data.

### Task 3: Rebase all ten chapters on the command

**Files:**

- Modify: `src/content/book/chapters/01.ts`
- Modify: `src/content/book/chapters/02.ts`
- Modify: `src/content/book/chapters/03.ts`
- Modify: `src/content/book/chapters/04.ts`
- Modify: `src/content/book/chapters/05.ts`
- Modify: `src/content/book/chapters/06.ts`
- Modify: `src/content/book/chapters/07.ts`
- Modify: `src/content/book/chapters/08.ts`
- Modify: `src/content/book/chapters/09.ts`
- Modify: `src/content/book/chapters/10.ts`

- [ ] Add command-trace data to each chapter with chapter-specific focus and real landing point.
- [ ] Rewrite every title/dek/map and opening section where necessary so it starts from the command rather than a component definition.
- [ ] In chapter 1, add the exact teaching-command-to-Web/API-to-worker mapping and state explicitly that the shell syntax is explanatory shorthand.
- [ ] In chapters 4 and 8, explain that `--mode ultra` is shorthand for several context switches rather than a literal backend profile.
- [ ] In chapter 6, use a second invocation to make memory recall concrete.
- [ ] Run `pnpm test` and confirm the narrative contract passes.

### Task 4: Verify interaction and source fidelity

**Files:**

- Modify only if verification exposes an issue.

- [ ] Run `DEERFLOW_SOURCE_ROOT=/tmp/deerflow-current.RUsn7y pnpm test` and expect all unit/source tests to pass.
- [ ] Run `pnpm typecheck`, `pnpm format`, and `pnpm build` and expect exit code 0.
- [ ] Serve the worktree and run `PLAYWRIGHT_BASE_URL=<url> pnpm test:e2e`; expect all browser tests to pass.
- [ ] Run `git diff --check` and inspect `git status --short` before integration.
