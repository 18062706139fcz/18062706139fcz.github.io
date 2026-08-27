# Official DeerFlow Favicon Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the browser's default globe icon with DeerFlow's official 32×32 deer favicon on every book route.

**Architecture:** Place the upstream `favicon.ico` at the Next.js App Router root so Next.js emits the icon metadata and static asset automatically. A Playwright regression test checks both the document metadata and the served ICO bytes.

**Tech Stack:** Next.js 16 App Router metadata files, Playwright, GitHub Pages static export.

---

### Task 1: Add the official favicon with a browser-level regression test

**Files:**

- Create: `src/app/favicon.ico`
- Modify: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Write the failing browser test**

Add this test inside the existing `standalone DeerFlow Book` suite:

```ts
test("serves the official DeerFlow favicon", async ({ page }) => {
  await page.goto("/chapter/03");

  const icon = page.locator('link[rel="icon"]');
  await expect(icon).toHaveCount(1);
  const href = await icon.getAttribute("href");
  expect(href).toMatch(/^\/favicon\.ico(?:\?.*)?$/);

  const response = await page.request.get(href!);
  expect(response.ok()).toBe(true);
  const body = await response.body();
  expect([...body.subarray(0, 4)]).toEqual([0, 0, 1, 0]);
});
```

- [ ] **Step 2: Run the focused test and confirm RED**

Run:

```bash
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3120 pnpm exec playwright test tests/e2e/book.spec.ts --grep "official DeerFlow favicon"
```

Expected: FAIL because the page has no `link[rel="icon"]`.

- [ ] **Step 3: Add the upstream binary asset**

Copy the official file without modifying its bytes:

```bash
cp /Users/bytedance/Documents/Playground/deer-flow/frontend/public/favicon.ico src/app/favicon.ico
```

Confirm its SHA-256 remains `b139c92d057530040959e4e9bb88b06ab0cd294d29ec668951fc3655a0f6a459`.

- [ ] **Step 4: Run the focused test and confirm GREEN**

Run the Step 2 command again.

Expected: PASS; the generated head links to `/favicon.ico` and the response starts with the ICO signature `00 00 01 00`.

- [ ] **Step 5: Run full verification**

Run:

```bash
pnpm exec prettier --check tests/e2e/book.spec.ts docs/superpowers/specs/2026-08-27-official-favicon-design.md docs/superpowers/plans/2026-08-27-official-favicon.md
pnpm typecheck
pnpm test
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3120 pnpm test:e2e
pnpm build
```

Expected: every command exits 0 and the static build includes `/favicon.ico`.

- [ ] **Step 6: Commit**

```bash
git add src/app/favicon.ico tests/e2e/book.spec.ts docs/superpowers/specs/2026-08-27-official-favicon-design.md docs/superpowers/plans/2026-08-27-official-favicon.md
git commit -m "feat: add official DeerFlow favicon"
```
