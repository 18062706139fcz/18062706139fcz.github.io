# Clear Chapter 01 Progression Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Chapter 01's undefined numbered-upgrade framing with explicit problem-to-mechanism transitions.

**Architecture:** Keep the chapter's source evidence and runtime model intact. Change only reader-facing titles and transition paragraphs, then protect the structure with a focused content test.

**Tech Stack:** TypeScript, Vitest, Next.js static export

---

### Task 1: Lock the reader-facing progression

**Files:**

- Modify: `tests/unit/book-content.test.ts`

- [ ] Add a test that rejects numbered upgrade titles and expects the five explicit conceptual transitions.
- [ ] Run `pnpm vitest run tests/unit/book-content.test.ts` and confirm the new test fails.

### Task 2: Rewrite the affected headings and transitions

**Files:**

- Modify: `src/content/book/chapters/01.ts`

- [ ] Replace the four numbered titles with direct problem-to-mechanism titles.
- [ ] Make the opening sentence of each affected section connect to the limitation introduced before it.
- [ ] Keep source excerpts, identifiers, and technical behavior unchanged.

### Task 3: Verify and publish

**Files:**

- Test: `tests/unit/book-content.test.ts`

- [ ] Run the focused content test, formatting check, typecheck, build, and browser tests.
- [ ] Commit and push `master` so GitHub Pages deploys the correction.
- [ ] Verify the live Chapter 01 headings after deployment.
