# Source Reading Continuity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn all 45 source excerpts into continuous teaching units with an explicit question, exact source observations, line references, and a conclusion, while fixing Chinese/English prose typography and inline identifiers.

**Architecture:** `BookSnippet.guide` stores the pedagogical relationship beside the exact source it explains; every focus needle must be a unique, single-line substring of that source. A dedicated guide component computes line numbers, while a rich-text renderer combines section highlights with chapter-level inline-code terms. CSS separates serif headings, sans-serif prose, inline code, source guidance, and numbered source lines.

**Tech Stack:** TypeScript, React 19, Next.js 16, Shiki, CSS, Vitest, Playwright

---

## File map

- `src/content/book/types.ts`: defines source guides and chapter prose terms.
- `src/content/book/chapters/01.ts` … `10.ts`: authors 45 source guides and ten explicit prose-term lists.
- `src/components/book/source-reading-guide.tsx`: calculates source line numbers and renders question, observations, and conclusion.
- `src/components/book/rich-text.tsx`: combines exact key-point and inline-code ranges without changing text order.
- `src/components/book/book-reader.tsx`: uses rich prose for paragraphs and bullets and supplies each source guide.
- `src/components/book/code-excerpt.tsx`: composes the guide with the existing code card; compact pinned cards stay unchanged.
- `src/app/globals.css`: adds the source-reading layout, code line counters, mixed-script typography, and mobile rules.
- `tests/unit/book-content.test.ts`: enforces guide coverage, exact focus needles, and prose-term validity.
- `tests/unit/rich-text.test.tsx`: verifies overlapping key-point and inline-code markup while preserving text.
- `tests/e2e/book.spec.ts`: verifies the real chapter reading flow, typography, line numbers, and responsive behavior.

### Task 1: Define the missing content contracts with failing tests

**Files:**
- Modify: `tests/unit/book-content.test.ts`
- Modify: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Add the 45-guide content contract**

Add a test that reads the not-yet-declared fields through test-only intersection types:

```ts
test("connects every source excerpt to a question, exact observations, and a conclusion", () => {
  const snippets = chapters.flatMap((chapter) => chapter.snippets);
  expect(snippets).toHaveLength(45);

  for (const snippet of snippets) {
    const guide = (snippet as typeof snippet & {
      guide?: {
        question: string;
        focus: Array<{ needle: string; explanation: string }>;
        conclusion: string;
      };
    }).guide;
    expect(guide, snippet.id).toBeDefined();
    expect(guide?.question.endsWith("？"), snippet.id).toBe(true);
    expect(guide?.conclusion.length, snippet.id).toBeGreaterThanOrEqual(16);
    expect(guide?.focus.length, snippet.id).toBeGreaterThanOrEqual(1);
    expect(guide?.focus.length, snippet.id).toBeLessThanOrEqual(3);

    for (const item of guide?.focus ?? []) {
      expect(item.needle, snippet.id).not.toContain("\n");
      expect(snippet.code.split(item.needle), snippet.id).toHaveLength(2);
      expect(item.explanation.length, snippet.id).toBeGreaterThanOrEqual(12);
    }
  }
});
```

- [ ] **Step 2: Add the prose-term contract**

Require every chapter to declare explicit terms and require each term to appear in Chinese chapter copy:

```ts
test("declares exact inline-code terms for every chapter", () => {
  for (const chapter of chapters) {
    const terms = (chapter as typeof chapter & { proseTerms?: string[] }).proseTerms ?? [];
    const copy = chapter.sections.flatMap((section) => [
      ...section.paragraphs,
      ...(section.bullets ?? []),
    ]).join("\n");
    expect(terms.length, chapter.slug).toBeGreaterThanOrEqual(8);
    expect(new Set(terms).size, chapter.slug).toBe(terms.length);
    for (const term of terms) expect(copy, `${chapter.slug}: ${term}`).toContain(term);
  }
});
```

- [ ] **Step 3: Add the real-page browser contract**

Open chapter 02 and require the first full source card to contain a question, a source-focus list with visible line references, a conclusion, and numbered source lines. Require paragraph inline code, unchanged full paragraph text, sans-serif paragraph typography, serif section headings, and no 390px overflow.

- [ ] **Step 4: Run tests and verify RED**

Run: `pnpm test tests/unit/book-content.test.ts`

Expected: FAIL because snippets have no guides and chapters have no prose terms.

Run: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3112 pnpm exec playwright test tests/e2e/book.spec.ts -g "connects prose claims to exact source lines"`

Expected: FAIL because the guide and inline-code elements do not exist.

- [ ] **Step 5: Commit the failing tests**

```bash
git add tests/unit/book-content.test.ts tests/e2e/book.spec.ts
git commit -m "test: require continuous source reading"
```

### Task 2: Build the source-reading component around one real excerpt

**Files:**
- Modify: `src/content/book/types.ts`
- Create: `src/components/book/source-reading-guide.tsx`
- Modify: `src/components/book/code-excerpt.tsx`
- Modify: `src/components/book/book-reader.tsx`
- Modify: `src/content/book/chapters/02.ts`

- [ ] **Step 1: Add source-guide types**

```ts
export type BookSourceFocus = { needle: string; explanation: string };
export type BookSourceGuide = {
  question: string;
  focus: BookSourceFocus[];
  conclusion: string;
};

export type BookSnippet = {
  // existing fields
  guide: BookSourceGuide;
};
```

- [ ] **Step 2: Add line calculation and the guide component**

```tsx
export function sourceLine(code: string, needle: string) {
  const index = code.indexOf(needle);
  return index < 0 ? null : code.slice(0, index).split("\n").length;
}

export function SourceReadingGuide({ code, guide, conclusion = false }: Props) {
  if (conclusion) {
    return <div className="book-source-conclusion"><span>从代码得到</span><p>{guide.conclusion}</p></div>;
  }
  return (
    <div aria-label="源码阅读提示" className="book-source-guide" role="region">
      <span>SOURCE READING · 源码阅读</span>
      <strong>{guide.question}</strong>
      <ol>{guide.focus.map((item) => (
        <li key={item.needle}>
          <b aria-label={`第 ${sourceLine(code, item.needle)} 行`}>L{sourceLine(code, item.needle)}</b>
          <code>{item.needle}</code>
          <p>{item.explanation}</p>
        </li>
      ))}</ol>
    </div>
  );
}
```

- [ ] **Step 3: Compose the full code card**

In non-compact `CodeExcerpt`, render the guide before the existing `figure.book-code` and the conclusion after it. Wrap the three pieces in `div.book-source-reading`. Compact pinned cards render only the existing figure.

- [ ] **Step 4: Author all five chapter-02 guides**

For every chapter-02 snippet, write a concrete question, one to three exact single-line needles copied from the source string, direct explanations, and a conclusion. Ensure the `create_run` card asks why the HTTP response does not mean the task is complete and points to `record = await start_run(...)` plus `return _record_to_response(record)`.

- [ ] **Step 5: Run the content test**

Run: `pnpm test tests/unit/book-content.test.ts`

Expected: still FAIL for chapters 01 and 03–10, but chapter-02 guide assertions pass.

- [ ] **Step 6: Commit the component and representative content**

```bash
git add src/content/book/types.ts src/components/book/source-reading-guide.tsx src/components/book/code-excerpt.tsx src/components/book/book-reader.tsx src/content/book/chapters/02.ts
git commit -m "feat: connect source cards to reading questions"
```

### Task 3: Author guides for every remaining source excerpt

**Files:**
- Modify: `src/content/book/chapters/01.ts`
- Modify: `src/content/book/chapters/03.ts`
- Modify: `src/content/book/chapters/04.ts`
- Modify: `src/content/book/chapters/05.ts`
- Modify: `src/content/book/chapters/06.ts`
- Modify: `src/content/book/chapters/07.ts`
- Modify: `src/content/book/chapters/08.ts`
- Modify: `src/content/book/chapters/09.ts`
- Modify: `src/content/book/chapters/10.ts`

- [ ] **Step 1: Author chapters 01, 03, and 04**

Write guide questions that follow the chapter's actual reasoning: system boundaries in 01, model/tool state transitions in 03, and hook/wrapper order in 04. Copy every focus needle directly from its code string and explain only the behavior visible in that line.

- [ ] **Step 2: Author chapters 05, 06, and 07**

Cover context construction, Memory/OpenViking boundaries, and Tool/Skill/MCP extension contracts. Do not use generic conclusions; distinguish persisted data from model-visible data, automatic memory from MCP tools, and method instructions from executable actions.

- [ ] **Step 3: Author chapters 08, 09, and 10**

Cover Sub-agent context isolation, Sandbox/Artifact delivery, and runtime facts. Explicitly distinguish technical success from usable handoff, disk files from registered artifacts, and event replay/lease takeover from Agent task recovery.

- [ ] **Step 4: Run the complete content contract**

Run: `pnpm test tests/unit/book-content.test.ts`

Expected: guide test passes for all 45 snippets; prose-term test remains RED until Task 4.

- [ ] **Step 5: Commit all authored guides**

```bash
git add src/content/book/chapters
git commit -m "content: explain all source excerpts"
```

### Task 4: Render inline identifiers and fix mixed-script typography

**Files:**
- Modify: `src/content/book/types.ts`
- Create: `src/components/book/rich-text.tsx`
- Modify: `src/components/book/book-reader.tsx`
- Modify: `src/components/book/highlighted-text.tsx`
- Modify: `src/content/book/chapters/01.ts` … `10.ts`
- Modify: `src/app/globals.css`

- [ ] **Step 1: Add `proseTerms` to `BookChapter` and author every list**

Each chapter declares at least eight exact identifiers already present in its paragraphs or bullets. Prefer symbols and paths such as `RunRecord`, `thread_id`, `start_run`, `ToolMessage`, `memory.mode: middleware`, and `/mnt/user-data/outputs`; do not style ordinary English prose as code.

- [ ] **Step 2: Write a failing focused rich-text test**

Test that `RichText` wraps `RunRecord` in `code.book-inline-code`, preserves a surrounding `mark.book-key-point`, prefers `RunRecord` over overlapping `Run`, and retains the exact `textContent`.

- [ ] **Step 3: Implement `RichText`**

Build non-overlapping highlight ranges first. Within ordinary and highlighted fragments, match explicit terms longest-first and return strings plus `<code className="book-inline-code">`. Remove `highlighted-text.tsx` after all imports move to `rich-text.tsx`.

- [ ] **Step 4: Use rich text everywhere Chinese prose appears**

Use `RichText` for lead paragraphs, follow-up paragraphs, and bullet items. Pass `chapter.proseTerms` and the current section highlights. English summary strings remain plain English and do not use the Chinese chapter term list.

- [ ] **Step 5: Add typography and source-reading CSS**

Define reusable serif/sans/mono variables. Use sans-serif for article paragraphs and lists, serif for chapter and section headings, and mono for inline code. Add responsive guide layout, source conclusion styling, code-line counters, and light-theme colors. Keep compact pinned code free of the guide.

- [ ] **Step 6: Run focused unit and browser tests**

Run: `pnpm test tests/unit/book-content.test.ts tests/unit/rich-text.test.tsx`

Run: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3112 pnpm exec playwright test tests/e2e/book.spec.ts -g "connects prose claims to exact source lines"`

Expected: PASS.

- [ ] **Step 7: Commit typography and rich prose**

```bash
git add src/content/book/types.ts src/content/book/chapters src/components/book src/app/globals.css tests/unit/rich-text.test.tsx
git commit -m "style: improve technical prose continuity"
```

### Task 5: Verify the whole book and deploy

**Files:**
- No new source files.

- [ ] **Step 1: Visually inspect representative chapters**

Check chapters 02, 04, 06, 08, and 10 in dark/light desktop and 390px mobile layouts. Confirm questions lead into the exact code, line references match visible counters, conclusions answer the questions, inline code is readable, and no guide overwhelms the page.

- [ ] **Step 2: Run complete verification**

Run: `pnpm test && pnpm typecheck && pnpm build`

Run: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3112 pnpm test:e2e`

Expected: all unit/content/source tests pass, all 23 routes build, and the full browser suite passes.

- [ ] **Step 3: Review the diff**

Run: `git diff master...HEAD --check && git diff --stat master...HEAD`

Expected: only the design/plan, content types and chapter data, focused components, CSS, and tests are changed.

- [ ] **Step 4: Fast-forward master and push**

From the primary worktree, fast-forward `master` to `codex/source-reading-continuity`, rerun `pnpm test`, then push `master` to origin.

- [ ] **Step 5: Verify GitHub Pages**

Wait for the Pages workflow to complete, then confirm the deployed chapter-02 HTML contains `book-source-guide`, `book-source-conclusion`, and `book-inline-code`.
