# Chapter 03 Source Narrative Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every Chapter 03 source excerpt answer the immediately preceding prose and feed its conclusion into the following paragraph.

**Architecture:** Add a per-section `snippetAfterParagraph` insertion point instead of forcing every excerpt after paragraph two. Restructure Chapter 03 around runtime config, model selection, `create_agent` assembly, the model-tool loop, and `ThreadState`; replace the unrelated dynamic-context excerpt with the actual `create_agent` call.

**Tech Stack:** Next.js 16, React 19, TypeScript content models, Shiki, Playwright, Vitest.

---

### Task 1: Express and test semantic source placement

**Files:**

- Modify: `src/content/book/types.ts`
- Modify: `src/components/book/book-reader.tsx`
- Modify: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Write the failing Chapter 03 narrative test**

Add a Playwright test that opens `/chapter/03` and checks the source card's direct siblings rather than merely checking that code exists:

```ts
test("connects every chapter three source excerpt to the execution narrative", async ({ page }) => {
  await page.goto("/chapter/03");

  const runtimeConfig = page.locator("#factory-not-singleton .book-source-reading");
  await expect(runtimeConfig.locator("xpath=preceding-sibling::*[1]")).toContainText(
    "_get_runtime_config",
  );
  await expect(runtimeConfig.locator("xpath=following-sibling::*[1]")).toContainText(
    "合并后的 cfg",
  );

  const modelSelection = page.locator("#model-selection .book-source-reading");
  await expect(modelSelection.locator("xpath=preceding-sibling::*[1]")).toContainText(
    "不存在的模型名称",
  );
  await expect(modelSelection.locator("xpath=following-sibling::*[1]")).toContainText("回退只解决");

  const loop = page.locator("#agent-loop .book-source-reading");
  await expect(loop).toContainText("create_agent");
  await expect(loop.locator("xpath=preceding-sibling::*[1]")).toContainText("真正的装配点");
  await expect(loop.locator("xpath=following-sibling::*[1]")).toContainText("这五项输入");

  await expect(page.getByRole("heading", { name: "中间件顺序如何影响执行" })).toHaveCount(0);
});
```

- [ ] **Step 2: Run the focused test and confirm RED**

Run:

```bash
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3122 pnpm exec playwright test tests/e2e/book.spec.ts --grep "chapter three source excerpt"
```

Expected: FAIL because the runtime-config card follows paragraph two, `#model-selection` and `#agent-loop` do not exist, and the unrelated Middleware heading is still present.

- [ ] **Step 3: Add the insertion point to the content model and renderer**

Add this optional field to `BookSection`:

```ts
snippetAfterParagraph?: number;
```

In `BookReader`, replace the hard-coded split with a bounded value:

```ts
const snippetAfterParagraph = Math.min(
  section.snippetAfterParagraph ?? 2,
  section.paragraphs.length,
);
const leadParagraphs = snippet
  ? section.paragraphs.slice(0, snippetAfterParagraph)
  : section.paragraphs;
const followupParagraphs = snippet ? section.paragraphs.slice(snippetAfterParagraph) : [];
```

This keeps every other chapter unchanged while allowing Chapter 03 to place evidence at the sentence that introduces it.

### Task 2: Rewrite Chapter 03 around the real execution chain

**Files:**

- Modify: `src/content/book/chapters/03.ts`
- Test: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Replace the unrelated Middleware excerpt**

Replace snippet `03-middleware-order` with `03-agent-assembly`. Its code must show the default Lead Agent return statement with these inputs:

```python
return create_agent(
    model=create_chat_model(...),
    tools=final_tools,
    middleware=_build_middlewares(...),
    system_prompt=apply_prompt_template(...),
    state_schema=ThreadState,
)
```

The guide question is “DeerFlow 把哪些组件交给 create_agent，模型—工具循环从哪里开始？”. Its conclusion states that DeerFlow assembles a graph from five inputs; the repeated model/tool decision loop is supplied by `create_agent`, not a handwritten `while` in DeerFlow.

- [ ] **Step 2: Reorder the sections and write explicit bridges**

Use this order and placement:

1. `factory-not-singleton`: introduce `_get_runtime_config`, set `snippetAfterParagraph: 3`, then begin the next paragraph with “合并后的 cfg”。
2. `model-selection`: move the existing model-policy paragraphs into their own section, introduce the invalid-name case, set `snippetAfterParagraph: 2`, then begin the next paragraph with “回退只解决”。
3. `agent-loop`: explain that `create_agent` is the real assembly point, set `snippetAfterParagraph: 2`, then begin the next paragraph with “这五项输入”。Keep the existing agent-loop visual here.
4. `state-is-contract`: introduce the `ThreadState` class immediately before its excerpt and set `snippetAfterParagraph: 2`.
5. Keep error handling, responsibility boundaries, and the chapter summary after those four source-backed sections.

Remove the old `middleware-order` section. End the summary by handing the assembled Middleware input to Chapter 04.

- [ ] **Step 3: Run the focused test and confirm GREEN**

Run the command from Task 1 Step 2 again.

Expected: PASS with all three direct-sibling assertions and no old Middleware heading.

- [ ] **Step 4: Run verification**

Run:

```bash
pnpm exec prettier --check src/content/book/types.ts src/components/book/book-reader.tsx src/content/book/chapters/03.ts tests/e2e/book.spec.ts
pnpm typecheck
pnpm test
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3122 pnpm test:e2e
pnpm build
```

Expected: all commands exit 0 and all 24 static routes build.

- [ ] **Step 5: Commit**

```bash
git add src/content/book/types.ts src/components/book/book-reader.tsx src/content/book/chapters/03.ts tests/e2e/book.spec.ts docs/superpowers/plans/2026-08-27-chapter-03-source-narrative.md
git commit -m "rewrite: connect chapter three prose to source"
```
