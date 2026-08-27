# Page Transition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a restrained route-enter transition to every DeerFlow Book page without changing navigation semantics or accessibility.

**Architecture:** A client root template keys its DOM boundary by `usePathname()` so it remounts on every route change. CSS animates only non-fixed content grids plus a decorative progress sweep; the existing reduced-motion media query disables both.

**Tech Stack:** Next.js 16 App Router, React 19, CSS animations, Playwright.

---

### Task 1: Add a tested route transition boundary

**Files:**

- Create: `src/app/template.tsx`
- Modify: `src/app/globals.css`
- Modify: `src/components/book/book-reader.tsx`
- Modify: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Write the failing route-navigation test**

Add a Playwright test that opens chapter 02, starts recording `animationstart` events, follows the next-chapter link, verifies chapter 03, and requires a new `book-route-enter` event after navigation.

```ts
test("animates route changes without delaying chapter navigation", async ({ page }) => {
  await page.goto("/chapter/02");
  await page.evaluate(() => {
    const animationNames: string[] = [];
    document.addEventListener("animationstart", (event) =>
      animationNames.push(event.animationName),
    );
    Object.assign(window, { __bookRouteAnimations: animationNames });
  });
  await page.getByRole("link", { name: /^下一章 · 03 Lead Agent$/ }).click();
  await expect(page).toHaveURL(/\/chapter\/03\/?$/);
  await expect(page.getByRole("heading", { name: "Lead Agent", exact: true })).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as typeof window & { __bookRouteAnimations?: string[] }).__bookRouteAnimations ??
          [],
      ),
    )
    .toContain("book-route-enter");
});
```

- [ ] **Step 2: Run the focused test and confirm RED**

Run: `pnpm playwright test tests/e2e/book.spec.ts --grep "animates route changes"`

Expected: FAIL because `.book-route-transition` does not exist.

- [ ] **Step 3: Add the template boundary**

Create `src/app/template.tsx`:

```tsx
"use client";

import { usePathname } from "next/navigation";

export default function BookTemplate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="book-route-transition" key={pathname}>
      {children}
    </div>
  );
}
```

Remove the scroll observer's `window.history.replaceState(...)` call from `book-reader.tsx`. It must only update `activeId`; otherwise a late observer callback can overwrite a pending Next.js route change with the old chapter hash.

- [ ] **Step 4: Add the restrained transition CSS**

Add keyframes and styles to `src/app/globals.css`:

```css
.book-route-transition {
  position: relative;
  min-height: 100vh;
}

.book-route-transition .book-cover-hero,
.book-route-transition .book-chapter-index,
.book-route-transition .book-reader-grid,
.book-route-transition .book-summary-layout {
  animation: book-route-enter 240ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

.book-route-transition::before {
  position: fixed;
  z-index: 80;
  top: 0;
  right: 0;
  left: 0;
  height: 2px;
  background: var(--book-accent);
  content: "";
  pointer-events: none;
  transform-origin: left;
  animation: book-route-sweep 320ms ease-out both;
}

@keyframes book-route-enter {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes book-route-sweep {
  0% {
    opacity: 0;
    transform: scaleX(0);
  }
  35% {
    opacity: 0.9;
  }
  100% {
    opacity: 0;
    transform: scaleX(1);
  }
}
```

Extend the existing reduced-motion rule with `animation-duration: 0.01ms !important` for each animated content grid and the sweep pseudo-element.

- [ ] **Step 5: Run the focused test and confirm GREEN**

Run: `pnpm playwright test tests/e2e/book.spec.ts --grep "animates route changes"`

Expected: PASS.

- [ ] **Step 6: Add and verify fixed-position and reduced-motion tests**

After a chapter transition, scroll a 320px viewport to 1200px and assert the progress bar remains at its computed fixed top while the opened mobile contents layer remains at viewport top `0`. Then create a Playwright context with `reducedMotion: "reduce"`, open a chapter, and assert both transition animations have durations no greater than 1ms.

Run: `pnpm playwright test tests/e2e/book.spec.ts --grep "reduced motion"`

Expected: PASS after the CSS reduced-motion override exists.

- [ ] **Step 7: Run full verification**

Run:

```bash
pnpm format
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

Expected: every command exits 0; all routes remain statically generated.

- [ ] **Step 8: Commit**

```bash
git add src/app/template.tsx src/app/globals.css src/components/book/book-reader.tsx tests/e2e/book.spec.ts
git commit -m "feat: animate book page transitions"
```
