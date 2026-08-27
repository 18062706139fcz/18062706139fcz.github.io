# DeerFlow Book Standalone Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans and superpowers:test-driven-development task-by-task.

**Goal:** Build a standalone, statically exportable DeerFlow source-reading Book.

**Architecture:** Keep chapter content serializable and framework-independent, statically generate eight routes, and layer reader interactions in client components. DeerFlow remains an external source reference only.

**Tech Stack:** Next.js 16, React 19, TypeScript, CSS, Vitest, Playwright.

---

### Task 1: Bootstrap and content model

- [ ] Install locked dependencies.
- [ ] Run the missing-content unit test and confirm RED.
- [ ] Add content types, registry, and eight chapter modules.
- [ ] Run the unit test and confirm GREEN.

### Task 2: Cover and static routes

- [ ] Run the route E2E test and confirm RED.
- [ ] Add root layout, cover, chapter route, static metadata, and base CSS.
- [ ] Run route tests and confirm GREEN.

### Task 3: Reader interactions

- [ ] Add failing pin/theme/mobile TOC tests.
- [ ] Implement header, TOC observer, code excerpt, pinned rail, theme storage, and mobile panel.
- [ ] Run interaction tests and confirm GREEN.

### Task 4: Language and accessibility

- [ ] Add failing English summary and keyboard navigation tests.
- [ ] Implement honest English summary mode, skip link, focus states, aria labels, and reduced motion.
- [ ] Run accessibility behavior tests and confirm GREEN.

### Task 5: Verification and standalone cleanup

- [ ] Run unit tests, E2E, typecheck, formatting, and static build.
- [ ] Visually inspect desktop, mobile, light, dark, cover, and a long chapter.
- [ ] Confirm the DeerFlow repository has only its original user modifications.
- [ ] Remove the temporary DeerFlow worktree and branch.
