# Editorial Key-Point Highlights Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add restrained, explicitly authored key-point underlines to every Chinese chapter without confusing them with links or changing paragraph structure.

**Architecture:** Each `BookSection` may declare exact paragraph substrings in `highlights`. A focused React component preserves the original text nodes and wraps only exact matches in semantic `mark` elements. CSS draws a theme-aware solid editorial underline, while content and browser tests enforce density, matching, rendering, and mobile safety.

**Tech Stack:** TypeScript, React 19, Next.js 16, CSS, Vitest, Playwright

---

## File map

- `src/content/book/types.ts`: declares the optional editorial highlight data.
- `src/content/book/chapters/01.ts` … `10.ts`: selects one or two meaningful phrases per chapter.
- `src/components/book/highlighted-text.tsx`: converts exact, non-overlapping phrases into semantic markup.
- `src/components/book/book-reader.tsx`: uses the renderer for lead and follow-up paragraphs.
- `src/app/globals.css`: supplies the dark/light theme-aware underline appearance.
- `tests/unit/book-content.test.ts`: validates highlight density and exact source matches.
- `tests/e2e/book.spec.ts`: validates rendered markup, visual styling, theme compatibility, and mobile overflow.

### Task 1: Lock the editorial rules with failing tests

**Files:**
- Modify: `tests/unit/book-content.test.ts`
- Modify: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Add the content rule test**

Add a test which reads `highlights` through a narrow test-only type, requires 1–3 phrases per chapter, and requires every phrase to appear exactly once in its section paragraphs:

```ts
test("marks a restrained set of exact key phrases in every chapter", () => {
  for (const chapter of chapters) {
    const highlights = chapter.sections.flatMap((section) => {
      const phrases = (section as typeof section & { highlights?: string[] }).highlights ?? [];
      const copy = section.paragraphs.join("\n");

      for (const phrase of phrases) {
        expect(phrase.trim()).toBe(phrase);
        expect(phrase.length).toBeGreaterThanOrEqual(8);
        expect(copy.split(phrase)).toHaveLength(2);
      }
      return phrases;
    });

    expect(highlights.length, `chapter ${chapter.slug}`).toBeGreaterThanOrEqual(1);
    expect(highlights.length, `chapter ${chapter.slug}`).toBeLessThanOrEqual(3);
  }
});
```

- [ ] **Step 2: Add the browser contract**

Add a Playwright test which opens chapter 02, expects a visible `mark.book-key-point`, verifies that its computed `backgroundImage` is not `none`, switches to light theme, and checks a 390px viewport for horizontal overflow.

```ts
test("renders editorial key points without looking or behaving like links", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/chapter/02");

  const keyPoint = page.locator("mark.book-key-point").first();
  await expect(keyPoint).toBeVisible();
  const darkStyle = await keyPoint.evaluate((node) => ({
    backgroundImage: getComputedStyle(node).backgroundImage,
    cursor: getComputedStyle(node).cursor,
  }));
  expect(darkStyle.backgroundImage).not.toBe("none");
  expect(darkStyle.cursor).not.toBe("pointer");

  await page.getByRole("button", { name: "切换为浅色模式" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-book-theme", "light");
  expect((await keyPoint.evaluate((node) => getComputedStyle(node).backgroundImage))).not.toBe(
    "none",
  );

  const dimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scrollWidth).toBe(dimensions.clientWidth);
});
```

- [ ] **Step 3: Run the tests and verify RED**

Run: `pnpm test tests/unit/book-content.test.ts`

Expected: FAIL because every chapter currently has zero highlights.

Run: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3101 pnpm exec playwright test tests/e2e/book.spec.ts -g "editorial key points"`

Expected: FAIL because `mark.book-key-point` does not exist.

- [ ] **Step 4: Commit the failing tests**

```bash
git add tests/unit/book-content.test.ts tests/e2e/book.spec.ts
git commit -m "test: define editorial highlight contract"
```

### Task 2: Render explicitly selected phrases

**Files:**
- Modify: `src/content/book/types.ts`
- Create: `src/components/book/highlighted-text.tsx`
- Modify: `src/components/book/book-reader.tsx`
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

- [ ] **Step 1: Add the content type**

Add the optional field to `BookSection`:

```ts
highlights?: string[];
```

- [ ] **Step 2: Add the focused renderer**

Create `HighlightedText`, which computes exact ranges, sorts them by source position, and returns ordinary strings plus semantic marks:

```tsx
export function HighlightedText({ text, highlights = [] }: HighlightedTextProps) {
  const ranges = highlights
    .map((phrase) => ({ phrase, start: text.indexOf(phrase) }))
    .filter((range) => range.start >= 0)
    .sort((left, right) => left.start - right.start);
  if (ranges.length === 0) return text;

  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start < cursor) continue;
    parts.push(text.slice(cursor, range.start));
    parts.push(
      <mark className="book-key-point" key={`${range.start}-${range.phrase}`}>
        {range.phrase}
      </mark>,
    );
    cursor = range.start + range.phrase.length;
  }
  parts.push(text.slice(cursor));
  return parts;
}
```

- [ ] **Step 3: Use the renderer in both paragraph groups**

Replace direct `{paragraph}` output in lead and follow-up paragraphs with:

```tsx
<HighlightedText highlights={section.highlights} text={paragraph} />
```

- [ ] **Step 4: Select one or two key phrases per chapter**

Add `highlights` beside the section paragraph that contains each chosen phrase. Select execution boundaries and distinctions—not headings, generic introductions, or whole paragraphs. Keep the total for each chapter between 1 and 3 and ensure exact single matches.

- [ ] **Step 5: Run unit tests and type checking**

Run: `pnpm test tests/unit/book-content.test.ts && pnpm typecheck`

Expected: PASS.

- [ ] **Step 6: Commit the data and renderer**

```bash
git add src/content/book/types.ts src/content/book/chapters src/components/book/highlighted-text.tsx src/components/book/book-reader.tsx
git commit -m "feat: mark key chapter conclusions"
```

### Task 3: Add the visual language and verify it

**Files:**
- Modify: `src/app/globals.css`

- [ ] **Step 1: Add the editorial underline style**

Add a style that preserves the text color and uses a theme-aware accent gradient only at the bottom of each line:

```css
.book-key-point {
  padding: 0 0.04em;
  color: inherit;
  background-color: transparent;
  background-image: linear-gradient(
    to top,
    color-mix(in srgb, var(--book-accent) 36%, transparent) 0 0.22em,
    transparent 0.22em
  );
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}
```

- [ ] **Step 2: Run the targeted browser test and verify GREEN**

Run: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3101 pnpm exec playwright test tests/e2e/book.spec.ts -g "editorial key points"`

Expected: PASS in Chromium.

- [ ] **Step 3: Run full verification**

Run: `pnpm test && pnpm typecheck && pnpm build`

Run: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3101 pnpm test:e2e`

Expected: all tests pass, static export succeeds, and the production browser suite has no regressions.

- [ ] **Step 4: Commit the visual treatment**

```bash
git add src/app/globals.css
git commit -m "style: add restrained key-point underline"
```

### Task 4: Integrate and deploy

**Files:**
- No source files added.

- [ ] **Step 1: Review the branch diff**

Run: `git diff master...HEAD --check && git diff --stat master...HEAD`

Expected: no whitespace errors; only the design, plan, tests, renderer, content, and CSS files are changed.

- [ ] **Step 2: Fast-forward master and push**

```bash
git switch master
git merge --ff-only codex/editorial-highlights
git push origin master
```

- [ ] **Step 3: Verify deployment**

Check the Pages workflow, then open `https://18062706139fcz.github.io/chapter/02/` and confirm the rendered key point is present.
