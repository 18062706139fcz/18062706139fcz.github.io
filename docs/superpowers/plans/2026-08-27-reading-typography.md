# Reading Typography Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make mixed Chinese/English technical prose consistently readable and add accessible feedback to chapter navigation cards.

**Architecture:** Extend the existing `RichText` renderer with a small deterministic classifier for high-confidence code shapes, then combine those inferred terms with each chapter's explicit plain identifier list. Keep typography and pager interaction in the existing book stylesheet, with browser tests asserting semantics, computed styles, hover, focus, reduced motion, and mobile overflow.

**Tech Stack:** Next.js 16, React 19, TypeScript, CSS, Vitest, Playwright

---

### Task 1: Consistent semantic inline code

**Files:**

- Modify: `src/components/book/rich-text.tsx`
- Modify: `src/content/book/chapters/02.ts`
- Modify: `tests/unit/rich-text.test.ts`
- Modify: `tests/unit/book-content.test.ts`

- [ ] **Step 1: Write failing classifier tests**

Add cases proving that `assistant_id`, `RunnableConfig.metadata`, `/runs/stream`, and `read_file()` become code ranges without explicit terms, while `worker` remains text. Keep the existing longest-match assertion.

```ts
expect(
  inferCodeTerms("assistant_id 写入 RunnableConfig.metadata，再由 worker 调用 read_file()。"),
).toEqual(["RunnableConfig.metadata", "assistant_id", "read_file()"]);
```

- [ ] **Step 2: Run the focused test and verify RED**

Run: `pnpm test tests/unit/rich-text.test.ts`

Expected: FAIL because `inferCodeTerms` does not exist.

- [ ] **Step 3: Add deterministic code-shape inference**

Export `inferCodeTerms(text: string): string[]`. Match token shapes containing `_`, dotted members, slash paths, or a trailing `()`. Strip trailing Chinese/Latin punctuation, deduplicate, and sort by descending length. Merge inferred terms with explicit `terms` before calling `renderTerms`.

```ts
const CODE_SHAPE =
  /(?:\/?[A-Za-z][\w-]*(?:[./][\w-]+)+|[A-Za-z]\w*_\w+(?:\.\w+)*|[A-Za-z]\w*\(\))/g;
```

- [ ] **Step 4: Complete chapter 02's ambiguous identifier dictionary**

Add `input`, `config`, `context`, `metadata`, `checkpoint`, `thread`, `namespace`, and `RunnableConfig` to `proseTerms`. Do not add `worker`, `Gateway`, or `Agent` merely because they are English.

- [ ] **Step 5: Add a content contract for the reported paragraph**

Assert that every expected code entity from the screenshot is either explicit or inferred, and that `worker` is not inferred.

- [ ] **Step 6: Run focused tests and typecheck**

Run: `pnpm test tests/unit/rich-text.test.ts tests/unit/book-content.test.ts && pnpm typecheck`

Expected: all tests pass and TypeScript exits 0.

- [ ] **Step 7: Commit**

```bash
git add src/components/book/rich-text.tsx src/content/book/chapters/02.ts tests/unit/rich-text.test.ts tests/unit/book-content.test.ts
git commit -m "fix: mark code identifiers consistently"
```

### Task 2: Reading typography and inline-code visual weight

**Files:**

- Modify: `src/app/globals.css`
- Modify: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Add failing computed-style assertions**

In the chapter 02 browser test, assert:

```ts
expect(paragraph.lineHeight / paragraph.fontSize).toBeGreaterThanOrEqual(1.7);
expect(paragraph.lineHeight / paragraph.fontSize).toBeLessThanOrEqual(1.82);
expect(inlineCode.borderTopWidth).toBe("0px");
expect(inlineCode.lineHeight).toBe(paragraph.lineHeightCss);
expect(heading.fontFamily).toMatch(/PingFang|Microsoft YaHei|Noto Sans|system-ui/);
```

- [ ] **Step 2: Run the browser test and verify RED**

Run: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3121 pnpm exec playwright test tests/e2e/book.spec.ts --grep "uses readable mixed-language typography"`

Expected: FAIL on current `1.95` line-height, bordered code badge, or serif section heading.

- [ ] **Step 3: Define focused font stacks**

Update `--book-sans`, `--book-serif`, and `--book-mono` so Chinese system fonts precede generic families and code has stable macOS/Windows/Linux fallbacks. Add font smoothing and disable synthetic styles on `.deer-book`.

- [ ] **Step 4: Adjust prose hierarchy**

Set section paragraphs and list items to `17px / 1.78`, use the sans stack for section headings at weight 650, and apply a slightly smaller mobile size. Keep the article width unchanged.

- [ ] **Step 5: Reduce inline-code noise**

Remove the border, set code text close to the surrounding foreground, use a subtle theme-aware background, reduce padding, set `font-size: 0.88em`, and inherit line-height.

- [ ] **Step 6: Verify focused browser test and mobile overflow**

Run: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3121 pnpm exec playwright test tests/e2e/book.spec.ts --grep "typography|overflow"`

Expected: all selected tests pass.

- [ ] **Step 7: Commit**

```bash
git add src/app/globals.css tests/e2e/book.spec.ts
git commit -m "style: improve technical reading typography"
```

### Task 3: Chapter card hover and final verification

**Files:**

- Modify: `src/app/globals.css`
- Modify: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Add failing hover and focus assertions**

Use Playwright to record the first pager card's border color, background, and transform before/after hover. Assert that `:focus-visible` exposes a non-none outline and that reduced-motion removes the transform transition.

- [ ] **Step 2: Run the pager test and verify RED**

Run: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3122 pnpm exec playwright test tests/e2e/book.spec.ts --grep "chapter cards respond"`

Expected: FAIL because the card has no hover or focus treatment.

- [ ] **Step 3: Implement pointer-aware interaction**

Add transitions to `.book-pager a`, Hover styles inside `@media (hover: hover) and (pointer: fine)`, and an equivalent `.book-pager a:focus-visible` outline. Use a 2px vertical movement and accent-soft background. Extend the existing reduced-motion block to remove card transitions and transforms.

- [ ] **Step 4: Run focused tests**

Run: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3122 pnpm exec playwright test tests/e2e/book.spec.ts --grep "chapter cards respond|reduced motion"`

Expected: all selected tests pass.

- [ ] **Step 5: Visually inspect reported desktop and 390px mobile states**

Capture chapter 02 at the reported paragraph and at the pager in dark and light themes. Confirm semantic consistency, calm inline code, readable line rhythm, visible hover/focus, and no horizontal overflow.

- [ ] **Step 6: Run complete verification**

Run:

```bash
pnpm exec prettier --check src tests
git diff --check
pnpm test
pnpm typecheck
pnpm build
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3123 pnpm test:e2e
```

Expected: formatting passes, unit tests have zero failures, production build exits 0, and all Playwright tests pass.

- [ ] **Step 7: Commit**

```bash
git add src/app/globals.css tests/e2e/book.spec.ts
git commit -m "feat: add chapter card interaction feedback"
```
