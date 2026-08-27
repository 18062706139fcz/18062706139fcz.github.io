# Smooth TOC and Architecture Visuals Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add native smooth in-chapter navigation and seven relationship-specific DeerFlow diagrams embedded next to the relevant explanations.

**Architecture:** Keep TOC links as semantic anchors and fix motion at the document CSS boundary with a reduced-motion override. Add a typed optional visual descriptor to `BookSection`; render each DeerFlow relationship through a reusable dispatcher with specialized semantic layouts and shared responsive styling.

**Tech Stack:** Next.js 16, React 19, TypeScript, CSS, inline SVG, Vitest, Playwright.

---

### Task 1: Lock scrolling and diagram requirements with failing tests

**Files:**

- Modify: `tests/unit/book-content.test.ts`
- Modify: `tests/e2e/book.spec.ts`

- [ ] Add a unit test expecting all seven visual kinds in their intended chapters.
- [ ] Add an E2E test expecting normal computed scroll behavior to be smooth, hash navigation to settle below the fixed header, and reduced motion to compute as auto.
- [ ] Add an E2E test expecting seven named figure roles and no mobile horizontal overflow.
- [ ] Run the targeted tests and confirm they fail because `visual` and smooth scrolling are absent.

### Task 2: Fix the anchor motion boundary

**Files:**

- Modify: `src/app/globals.css`

- [ ] Add normal `scroll-behavior: smooth` at the document root.
- [ ] Preserve the existing reduced-motion `scroll-behavior: auto !important` rule.
- [ ] Run the targeted scrolling E2E and confirm normal and reduced modes pass.

### Task 3: Add typed section visuals

**Files:**

- Modify: `src/content/book/types.ts`
- Create: `src/components/book/section-visual.tsx`
- Modify: `src/components/book/book-reader.tsx`

- [ ] Define the seven visual kinds and the `title`/`caption` descriptor.
- [ ] Create the figure dispatcher and specialized system, sequence, loop, middleware, memory, filesystem, and runtime layouts.
- [ ] Render a section visual after its introductory paragraphs and before its source excerpt.
- [ ] Run `pnpm typecheck` and resolve all structural type errors.

### Task 4: Place diagrams and style every relationship

**Files:**

- Modify: `src/content/book/chapters/01.ts`
- Modify: `src/content/book/chapters/02.ts`
- Modify: `src/content/book/chapters/03.ts`
- Modify: `src/content/book/chapters/04.ts`
- Modify: `src/content/book/chapters/06.ts`
- Modify: `src/content/book/chapters/09.ts`
- Modify: `src/content/book/chapters/10.ts`
- Modify: `src/app/globals.css`

- [ ] Attach one correctly titled visual descriptor to each target section.
- [ ] Style shared figure chrome, nodes, edges, layers, lanes, cycle SVG, dual-path memory arrows, filesystem boundary, and four-fact runtime map.
- [ ] Add a mobile layout that preserves reading order and prevents horizontal overflow.
- [ ] Run content and diagram E2E tests and confirm all pass.

### Task 5: Full verification and integration

**Files:**

- Modify only if verification exposes an issue.

- [ ] Run `DEERFLOW_SOURCE_ROOT=/tmp/deerflow-current.RUsn7y pnpm test` and expect every unit/source test to pass.
- [ ] Run `pnpm typecheck`, `pnpm format`, and `pnpm build` and expect exit code 0.
- [ ] Serve the static output and run the full `pnpm test:e2e`; expect every browser test to pass.
- [ ] Visually inspect desktop and mobile screenshots of chapter 02 and chapter 04.
- [ ] Run `git diff --check`, merge the branch, and restart the main preview on port 3100.
