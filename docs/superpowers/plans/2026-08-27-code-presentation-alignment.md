# Code Presentation Alignment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace single-color source blocks with reference-quality, dual-theme Python syntax highlighting across article, pinned, and mobile views.

**Architecture:** A server-only Shiki module owns the Python grammar, two DeerFlow Book themes, and cached highlighter instance. Static chapter routes derive highlighted HTML from immutable `BookSnippet.code` and pass it to the existing client reader; interaction components render that trusted derived HTML while continuing to copy the raw code string.

**Tech Stack:** Next.js static export, React 19, TypeScript, Shiki, Vitest, Playwright, CSS custom properties.

---

## File structure

- Create `src/lib/code-highlighter.ts`: custom light/dark TextMate themes, cached highlighter, HTML generation, chapter map helper.
- Modify `src/content/book/types.ts`: serializable highlighted-snippet map type.
- Modify both chapter route files: generate highlighted snippets during static rendering.
- Modify `src/components/book/book-reader.tsx`: accept and forward highlighted HTML.
- Modify `src/components/book/code-excerpt.tsx`: render Shiki markup while preserving raw-code copy behavior.
- Modify `src/app/globals.css`: reference-aligned card chrome, token-theme switching, toolbar and inline-code treatment.
- Modify `tests/unit/code-highlighter.test.ts`: syntax diversity and dual-theme output.
- Modify `tests/e2e/book.spec.ts`: computed-color, pinned-card and theme regression coverage.

### Task 1: Build the server-side dual-theme highlighter

**Files:**

- Create: `src/lib/code-highlighter.ts`
- Modify: `src/content/book/types.ts`
- Create: `tests/unit/code-highlighter.test.ts`
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`

- [ ] **Step 1: Add the Shiki dependency**

Run: `pnpm add shiki`

Expected: `shiki` appears in `dependencies` and the lockfile updates.

- [ ] **Step 2: Write the failing highlighter test**

```ts
import { describe, expect, test } from "vitest";

import { highlightCode } from "@/lib/code-highlighter";

describe("code highlighter", () => {
  test("emits dual-theme Python tokens", async () => {
    const html = await highlightCode(
      '@router.post("/runs")\nasync def create_run(request: Request) -> RunResponse:\n    # persist first\n    return await start_run(request)',
      "python",
    );

    expect(html).toContain('class="shiki');
    expect(html).toContain("--shiki-dark");
    expect(html).toContain("font-style:italic");
    expect(new Set(html.match(/#[0-9A-Fa-f]{6}/g))).toHaveLength(8);
  });
});
```

- [ ] **Step 3: Run the test and confirm the missing-module failure**

Run: `pnpm exec vitest run tests/unit/code-highlighter.test.ts`

Expected: FAIL because `@/lib/code-highlighter` does not exist.

- [ ] **Step 4: Add serializable highlighted-snippet types**

Add to `src/content/book/types.ts`:

```ts
export type HighlightedSnippetMap = Record<string, string>;
```

- [ ] **Step 5: Implement the cached Shiki highlighter**

Create `src/lib/code-highlighter.ts` with custom themes that map comments to muted italic gray, keywords to blue-violet, functions/types to teal, strings to green, and constants to violet. Use `createHighlighter({ langs: ["python"], themes: [darkTheme, lightTheme] })`, retain one module-level promise, and render with:

```ts
highlighter.codeToHtml(code, {
  lang: language === "python" ? "python" : "text",
  themes: { light: "deerflow-book-light", dark: "deerflow-book-dark" },
  defaultColor: "light",
});
```

Export both:

```ts
export async function highlightCode(code: string, language: string): Promise<string>;
export async function highlightChapterSnippets(
  chapter: BookChapter,
): Promise<HighlightedSnippetMap>;
```

For an unsupported language, escape `&`, `<`, `>` and return a `.shiki` pre/code wrapper rather than throwing.

- [ ] **Step 6: Run the unit test and make it pass**

Run: `pnpm exec vitest run tests/unit/code-highlighter.test.ts`

Expected: 1 test passed and the HTML contains multiple token colors plus `--shiki-dark` values.

- [ ] **Step 7: Commit the highlighter**

```bash
git add package.json pnpm-lock.yaml src/lib/code-highlighter.ts src/content/book/types.ts tests/unit/code-highlighter.test.ts
git commit -m "feat: add dual-theme source highlighting"
```

### Task 2: Feed highlighted markup into all code-card surfaces

**Files:**

- Modify: `src/app/chapter/[chapter]/page.tsx`
- Modify: `src/app/en/chapter/[chapter]/page.tsx`
- Modify: `src/components/book/book-reader.tsx`
- Modify: `src/components/book/code-excerpt.tsx`
- Modify: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Write a failing browser assertion for token diversity**

Extend the existing chapter route test:

```ts
const tokenColors = await page
  .locator(".book-code .shiki span[style]")
  .evaluateAll((tokens) => [...new Set(tokens.map((token) => getComputedStyle(token).color))]);
expect(tokenColors.length).toBeGreaterThanOrEqual(4);
```

Also pin the first code card and assert `.book-pin-rail .shiki span[style]` has more than ten token spans.

- [ ] **Step 2: Run the focused browser test and confirm it fails**

Run: `pnpm exec playwright test tests/e2e/book.spec.ts -g "complete chapter route"`

Expected: FAIL because the current code block has no Shiki token spans.

- [ ] **Step 3: Generate markup in both static routes**

In each page component:

```ts
const highlightedSnippets = await highlightChapterSnippets(chapter);
return <BookReader chapter={chapter} highlightedSnippets={highlightedSnippets} language="zh" />;
```

Use `language="en"` in the English route.

- [ ] **Step 4: Thread the highlighted map through the reader**

Extend `BookReader` props with `highlightedSnippets: HighlightedSnippetMap`. Every `CodeExcerpt` call receives:

```tsx
highlightedCode={highlightedSnippets[snippet.id]}
```

This applies to inline article cards and the pinned rail.

- [ ] **Step 5: Render trusted derived HTML in CodeExcerpt**

Add `highlightedCode: string` to the props and replace the plain `<pre><code>` with:

```tsx
<div className="book-code-highlight" dangerouslySetInnerHTML={{ __html: highlightedCode }} />
```

Keep `navigator.clipboard.writeText(snippet.code)` unchanged so copied text never contains labels or HTML.

- [ ] **Step 6: Run focused unit, type and browser tests**

Run: `pnpm typecheck && pnpm test && pnpm exec playwright test tests/e2e/book.spec.ts -g "complete chapter route|pins and copies"`

Expected: typecheck succeeds, unit tests pass, and both browser tests pass.

- [ ] **Step 7: Commit route and component integration**

```bash
git add src/app/chapter/[chapter]/page.tsx src/app/en/chapter/[chapter]/page.tsx src/components/book/book-reader.tsx src/components/book/code-excerpt.tsx tests/e2e/book.spec.ts
git commit -m "feat: render highlighted code across book surfaces"
```

### Task 3: Match the reference card chrome and verify both themes

**Files:**

- Modify: `src/app/globals.css`
- Modify: `src/components/book/code-excerpt.tsx`
- Modify: `tests/e2e/book.spec.ts`
- Modify: `docs/previews/cover.png`
- Modify: `docs/previews/chapter-mobile.png`
- Modify: `docs/previews/chapter-tablet.png`
- Create: `docs/previews/chapter-code-dark.png`
- Create: `docs/previews/chapter-code-light.png`

- [ ] **Step 1: Add a failing light/dark browser test**

Capture computed token colors before and after theme toggle and assert both sets contain at least four colors and differ:

```ts
const colors = () =>
  page
    .locator(".book-code .shiki span[style]")
    .evaluateAll((tokens) => [...new Set(tokens.map((token) => getComputedStyle(token).color))]);
const darkColors = await colors();
await page.getByRole("button", { name: "切换为浅色模式" }).click();
const lightColors = await colors();
expect(darkColors.length).toBeGreaterThanOrEqual(4);
expect(lightColors.length).toBeGreaterThanOrEqual(4);
expect(lightColors).not.toEqual(darkColors);
```

- [ ] **Step 2: Run the theme test and confirm it fails before CSS mapping**

Run: `pnpm exec playwright test tests/e2e/book.spec.ts -g "syntax colors"`

Expected: FAIL because generated dark variables are not yet activated by `data-book-theme`.

- [ ] **Step 3: Restyle code cards and activate Shiki theme variables**

Update `globals.css` so `.book-code` has a 14–16px radius, `#1a1a1c`-family dark surface, subtle border and inset highlight. Reset generated Shiki margins/background, and activate dark variables with:

```css
html[data-book-theme="dark"] .book-code .shiki,
html[data-book-theme="dark"] .book-code .shiki span {
  color: var(--shiki-dark) !important;
  background-color: var(--shiki-dark-bg) !important;
  font-style: var(--shiki-dark-font-style) !important;
}
```

Style the source label as a muted italic comment row inside the card area, make the tool buttons a compact floating group, add 12px line padding, and give article inline `code` a restrained blue-violet background/text treatment.

- [ ] **Step 4: Run the complete automated suite**

Run: `pnpm format && pnpm typecheck && pnpm test && pnpm test:e2e && pnpm build`

Expected: formatting and typecheck pass, all unit/browser tests pass, and both language route sets are statically generated.

- [ ] **Step 5: Perform visual comparison and update previews**

At 1440×900 inspect a regular code card and pinned card in dark mode; repeat in light mode. At 320×720 confirm tokens remain colored and horizontal scrolling is confined to the code area. Save the five listed previews and compare them with `https://books.antinomie.org/pi/chapter/02` for token hierarchy, card radius, internal spacing, and toolbar weight.

- [ ] **Step 6: Commit the visual alignment**

```bash
git add src/app/globals.css src/components/book/code-excerpt.tsx tests/e2e/book.spec.ts docs/previews
git commit -m "style: align source cards with reference book"
```

### Task 4: Final review and handoff

**Files:**

- Review: all files changed since `4791504`

- [ ] **Step 1: Run fresh completion verification**

Run: `pnpm format && pnpm typecheck && pnpm test && pnpm test:e2e && pnpm build`

Expected: zero failures and 19 static pages generated.

- [ ] **Step 2: Request independent code review**

Review the diff from `4791504` to `HEAD` against the design spec. Fix every Critical or Important finding and rerun Step 1 after any change.

- [ ] **Step 3: Confirm repository state**

Run: `git status --short --branch && git log -4 --oneline`

Expected: clean `main` branch with the code-highlighting commits above the design and initial-book commits.
