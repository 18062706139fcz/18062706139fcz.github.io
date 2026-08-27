# Book-wide Source Narrative Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every one of the 45 source excerpts in all ten chapters read as evidence inside a continuous technical argument.

**Architecture:** Represent source-backed sections as a typed content variant that requires an explicit insertion index and a two-paragraph `sourceBridge`. Render the bridge as ordinary article prose immediately around the existing source component. Rewrite each chapter so the setup asks one code-answerable question and the takeaway applies the visible code behavior to the chapter's running example.

**Tech Stack:** TypeScript, React 19, Next.js 16, Vitest, Playwright, Prettier

---

### Task 1: Encode the source narrative contract

**Files:**

- Modify: `src/content/book/types.ts`
- Modify: `tests/unit/book-content.test.ts`

- [ ] **Step 1: Write the failing content test**

Add a test that collects all source-backed sections and requires exactly 45 entries, a valid explicit `snippetAfterParagraph`, and non-empty `sourceBridge.setup` and `sourceBridge.takeaway` strings. Include both bridge strings in `chapterCopy` so existing terminology and Chinese-character checks cover the new prose.

```ts
test("wraps all 45 source excerpts in explicit narrative bridges", () => {
  const sourceSections = chapters.flatMap((chapter) =>
    chapter.sections.filter((section) => section.snippetId),
  );
  expect(sourceSections).toHaveLength(45);
  for (const section of sourceSections) {
    expect(section.snippetAfterParagraph).toBeGreaterThanOrEqual(0);
    expect(section.snippetAfterParagraph).toBeLessThanOrEqual(section.paragraphs.length);
    expect(section.sourceBridge?.setup.length).toBeGreaterThanOrEqual(24);
    expect(section.sourceBridge?.takeaway.length).toBeGreaterThanOrEqual(24);
  }
});
```

- [ ] **Step 2: Run the test and verify RED**

Run: `pnpm test -- tests/unit/book-content.test.ts`

Expected: FAIL because chapters 01, 02 and 04–10 do not define `sourceBridge` or explicit insertion positions.

- [ ] **Step 3: Add the discriminated section types**

Define shared section fields, then export a union in which source-backed sections require all source fields.

```ts
export type BookSourceBridge = {
  setup: string;
  takeaway: string;
};

type BookSectionBase = {
  id: string;
  title: string;
  eyebrow?: string;
  paragraphs: string[];
  highlights?: string[];
  bullets?: string[];
  note?: string;
  visual?: BookSectionVisual;
  visualAfterSnippet?: boolean;
};

export type BookSection =
  | (BookSectionBase & {
      snippetId: string;
      snippetAfterParagraph: number;
      sourceBridge: BookSourceBridge;
    })
  | (BookSectionBase & {
      snippetId?: never;
      snippetAfterParagraph?: never;
      sourceBridge?: never;
    });
```

- [ ] **Step 4: Keep RED while the chapters are still incomplete**

Run: `pnpm run typecheck`

Expected: FAIL on every source-backed section that lacks the required fields. This proves the content model enforces the rule independently of the test.

### Task 2: Render bridge prose directly around source excerpts

**Files:**

- Modify: `src/components/book/book-reader.tsx`
- Modify: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Write the failing browser test**

Add a Playwright test that visits all ten chapter routes. For every `.book-source-reading`, assert that the immediately preceding and following siblings are `p[data-source-bridge]`, with `setup` before and `takeaway` after. Compare each chapter's rendered count with its expected source count `[4, 4, 4, 5, 5, 5, 4, 4, 5, 5]`.

- [ ] **Step 2: Run the test and verify RED**

Run: `PLAYWRIGHT_BASE_URL=http://localhost:3124 pnpm exec playwright test tests/e2e/book.spec.ts --grep "source narrative bridge"`

Expected: FAIL because existing source cards are adjacent to unmarked paragraphs or visuals.

- [ ] **Step 3: Render the setup and takeaway as ordinary paragraphs**

In `BookReader`, use the explicit insertion index, render `sourceBridge.setup` immediately before `CodeExcerpt`, and render `sourceBridge.takeaway` immediately after it. Use `RichText`, the chapter terms and highlights exactly as ordinary prose does.

```tsx
<p data-source-bridge="setup">
  <RichText highlights={section.highlights} terms={chapter.proseTerms} text={section.sourceBridge.setup} />
</p>
<CodeExcerpt ... />
<p data-source-bridge="takeaway">
  <RichText highlights={section.highlights} terms={chapter.proseTerms} text={section.sourceBridge.takeaway} />
</p>
```

Keep optional section visuals outside this three-element sequence.

### Task 3: Rewrite chapters 01–05

**Files:**

- Modify: `src/content/book/chapters/01.ts`
- Modify: `src/content/book/chapters/02.ts`
- Modify: `src/content/book/chapters/03.ts`
- Modify: `src/content/book/chapters/04.ts`
- Modify: `src/content/book/chapters/05.ts`

- [ ] **Step 1: Add explicit insertion positions and bridges to 22 source sections**

For each section, move or rewrite the paragraph that introduces the exact source symbol into `sourceBridge.setup`. Move or rewrite the first code-derived conclusion into `sourceBridge.takeaway`. Preserve the surrounding execution order:

- Chapter 01: SDK factory → Lead Agent tools → Run request → RunContext.
- Chapter 02: Run creation → stream endpoint → Agent stream → persistent event contract.
- Chapter 03: runtime config → model resolution → Agent assembly → ThreadState.
- Chapter 04: middleware layers → context assembly → tool wrapper order → memory condition → terminal tail.
- Chapter 05: dynamic context → summarization → durable references → tool output budget → memory queue.

- [ ] **Step 2: Verify the unit contract for this batch**

Run: `pnpm run typecheck`

Expected: remaining failures only in chapters 06–10.

### Task 4: Rewrite chapters 06–10

**Files:**

- Modify: `src/content/book/chapters/06.ts`
- Modify: `src/content/book/chapters/07.ts`
- Modify: `src/content/book/chapters/08.ts`
- Modify: `src/content/book/chapters/09.ts`
- Modify: `src/content/book/chapters/10.ts`

- [ ] **Step 1: Add explicit insertion positions and bridges to 23 source sections**

Preserve these chapter execution orders:

- Chapter 06: recall → normal capture → pre-compaction capture → OpenViking boundary → reliability configuration.
- Chapter 07: tool loading → Skill parsing → deferred discovery → tool-error boundary.
- Chapter 08: task invocation → registry resolution → narrowed state → sub-agent stream and cancellation.
- Chapter 09: Sandbox interface → lazy acquisition → Artifact registration → path rejection → frontend retrieval.
- Chapter 10: RunJournal → checkpointer lifetime → event cursors → ownership takeover → stream backend.

- [ ] **Step 2: Run unit and type checks and verify GREEN**

Run: `pnpm test -- tests/unit/book-content.test.ts && pnpm run typecheck`

Expected: all content tests and type checking pass.

### Task 5: Verify behavior, editorial continuity and production output

**Files:**

- Verify: all modified files

- [ ] **Step 1: Format and inspect the diff**

Run: `pnpm exec prettier --write src/content/book/types.ts src/components/book/book-reader.tsx src/content/book/chapters/*.ts tests/unit/book-content.test.ts tests/e2e/book.spec.ts`

Run: `git diff --check && git diff --stat`

- [ ] **Step 2: Run all automated checks**

Run: `pnpm test`

Run: `pnpm run typecheck`

Run: `PLAYWRIGHT_BASE_URL=http://localhost:3124 pnpm exec playwright test --workers=1`

Run: `pnpm run build`

Expected: zero failures in all four commands.

- [ ] **Step 3: Visually inspect representative long and short sections**

Inspect chapters 01, 04, 06, 09 and 10 at desktop and tablet widths. Confirm the setup paragraph, source card and takeaway paragraph form one uninterrupted sequence; diagrams do not sit between them; code cards and pinned-source controls remain readable.

- [ ] **Step 4: Commit the implementation**

```bash
git add src/content/book src/components/book/book-reader.tsx tests
git commit -m "rewrite: connect every source excerpt to prose"
```

- [ ] **Step 5: Merge, push and verify GitHub Pages**

Fast-forward `master`, re-run the focused unit and browser tests on the merged tree, push `master`, wait for the Pages workflow, and confirm representative bridge text appears on the deployed chapter routes.
