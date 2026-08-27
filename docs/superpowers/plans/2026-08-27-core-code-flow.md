# Core Code Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Chapter 02 around DeerFlow's real core call chain and demote supporting mechanisms to clearly attached branches.

**Architecture:** Add source-backed flow metadata to the chapter model, render it as a semantic call stack, and attach every section to either the core spine or a named core call. Keep existing source-card rendering while replacing peripheral excerpts in core sections with the actual transition code.

**Tech Stack:** TypeScript, React, CSS, Vitest, Playwright, Next.js static export

---

### Task 1: Lock the source-backed spine

**Files:**

- Modify: `tests/unit/book-content.test.ts`
- Modify: `tests/e2e/book.spec.ts`

- [ ] Assert the ordered core snippet IDs from `thread-submit` through `run-success`.
- [ ] Assert every Chapter 02 section declares a core, inside, branch, or recap relationship.
- [ ] Assert the rendered call stack contains real files, calls, and section links.
- [ ] Run the focused tests and confirm they fail because the flow model is absent.

### Task 2: Add exact core excerpts

**Files:**

- Modify: `src/content/book/chapters/source-excerpts.ts`
- Modify: `src/content/book/chapters/02.ts`

- [ ] Add contiguous excerpts for frontend submit, run admission and worker scheduling, `run_agent` entry, worker agent construction, and successful settlement.
- [ ] Replace peripheral excerpts in core sections with these source transitions.
- [ ] Keep every excerpt pinned to commit `a94b2d88973d9b16ca1e562061fbb7e38c957820`.

### Task 3: Model and render the call stack

**Files:**

- Modify: `src/content/book/types.ts`
- Modify: `src/components/book/book-reader.tsx`
- Create: `src/components/book/core-call-stack.tsx`
- Modify: `src/app/globals.css`

- [ ] Add flow relationship and call-stack node types.
- [ ] Render core/inside/branch markers above section headings.
- [ ] Replace the six-sentence recap with nested, linked call rows.
- [ ] Add responsive styles that preserve vertical order and avoid horizontal page overflow.

### Task 4: Rewrite Chapter 02 around input, call, and output

**Files:**

- Modify: `src/content/book/chapters/02.ts`

- [ ] Rename core sections after their actual call transition.
- [ ] Start every branch by naming the paused core call.
- [ ] End every branch by returning to a named core call.
- [ ] Remove the prose enumeration and keep one short final takeaway.

### Task 5: Verify and publish

**Files:**

- Test: `tests/unit/book-content.test.ts`
- Test: `tests/e2e/book.spec.ts`

- [ ] Run source-contiguity tests against the pinned DeerFlow checkout.
- [ ] Run formatting, typecheck, unit tests, build, and Playwright.
- [ ] Inspect desktop and mobile screenshots of Chapter 02.
- [ ] Commit, push `master`, wait for GitHub Pages, and verify the live call stack.
