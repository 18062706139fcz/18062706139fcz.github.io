# DeerFlow Book Human-Language Editorial Rewrite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove translationese, invented jargon, and abstract noun stacks from all reader-facing Chinese copy without changing source-backed technical claims.

**Architecture:** Add a narrow editorial regression contract, then rewrite chapters in conceptual batches. Source excerpts remain immutable; existing source-truth and runtime-boundary tests protect technical meaning while the new test protects reader-facing language.

**Tech Stack:** TypeScript content modules, Vitest, Next.js, Playwright, Prettier.

---

### Task 1: Lock the language regression contract

**Files:**

- Modify: `tests/unit/book-content.test.ts`

- [x] Add a test that rejects confirmed phrases such as `字段袋`, `一组合并不变量`, `策略面`, `可检查的因果链`, `构造材料`, `状态演进`, `投影机制`, `低权限快照`, `最终组合点`, `宿主硬不变量`, `失败半径`, `choke point`, `backend boundary`, and `terminalize` from reader-facing chapter copy.
- [x] Run `pnpm vitest run tests/unit/book-content.test.ts` and confirm the new test fails on current prose.

### Task 2: Rewrite the two most abstract chapters

**Files:**

- Modify: `src/content/book/chapters/03.ts`
- Modify: `src/content/book/chapters/05.ts`

- [x] Rewrite every title, caption, paragraph and summary in Chapters 03 and 05 that requires reverse interpretation.
- [x] Preserve class names, hook order, Memory timing, queue semantics, checkpoint compatibility and Run ownership claims.
- [x] Run the focused content and source tests; confirm the editorial test is closer to green and source excerpts still match `a94b2d8`.

### Task 3: Rewrite the execution and capability chapters

**Files:**

- Modify: `src/content/book/chapters/02.ts`
- Modify: `src/content/book/chapters/04.ts`

- [x] Replace infrastructure shorthand with direct descriptions of actors, actions and failure outcomes.
- [x] Keep required identifiers used by call-stack and capability-lifecycle tests.
- [x] Run the focused content and source tests.

### Task 4: Audit the opening, system map and repository introduction

**Files:**

- Modify: `src/content/book/chapters/00.ts`
- Modify: `src/content/book/chapters/01.ts`
- Modify: `README.md`

- [x] Remove remaining author-centric or abstract explanations.
- [x] Keep the six-chapter route and teaching-command disclaimer unchanged in meaning.
- [x] Run the complete unit and source suite; the editorial contract must pass.

### Task 5: Verify and publish

**Files:**

- Modify if required by assertions: `tests/e2e/book.spec.ts`

- [x] Run `pnpm typecheck`, `pnpm build`, and `pnpm test:e2e`.
- [x] Inspect Chapters 03 and 05 at desktop and mobile widths.
- [ ] Commit, push to `master`, wait for the Pages workflow, and verify the deployed copy.
