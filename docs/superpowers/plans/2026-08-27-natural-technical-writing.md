# Natural Technical Writing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rewrite the ten Chinese DeerFlow Book chapters as natural, precise technical articles while preserving every verified technical boundary, source excerpt, diagram, and learning path.

**Architecture:** Keep the existing `BookChapter` data model and UI unchanged. Replace only reader-facing Chinese strings in the ten chapter modules and the teaching-command disclaimer, then update tests whose old assertions enforced the repetitive prose template. Work in three chapter batches so each batch can be reviewed and committed independently.

**Tech Stack:** TypeScript content modules, Vitest, Playwright, Next.js static export, Prettier

---

### Task 1: Add an editorial regression test

**Files:**
- Modify: `tests/unit/book-content.test.ts`

- [ ] **Step 1: Replace the test that enforces the old chapter template**

Replace `uses one teaching task and a complete reader-first teaching sequence` with a test that retains the shared example and self-test requirements but rejects the repeated AI-style framing:

```ts
test("uses a shared example without repeating a generated prose template", () => {
  const bannedPhrases = [
    "检查你是否真的懂了",
    "先给答案",
    "代码卡不是装饰",
    "一团雾",
    "魔法般",
  ];

  for (const chapter of chapters) {
    const copy = chapterCopy(chapter.slug);
    const finalSection = chapter.sections.at(-1);

    expect(copy).toContain("sales-notes.pdf");
    expect(copy).toContain("sales-review.md");
    expect(finalSection?.title).toBe("本章小结");
    expect(finalSection?.bullets?.length ?? 0).toBeGreaterThanOrEqual(3);
    expect(finalSection?.bullets?.every((question) => question.includes("？"))).toBe(true);
    for (const phrase of bannedPhrases) expect(copy).not.toContain(phrase);
  }
});
```

- [ ] **Step 2: Run the test and verify it fails on the current prose**

Run: `pnpm vitest run tests/unit/book-content.test.ts`

Expected: FAIL because final section titles still say `检查你是否真的懂了` and chapters still contain banned phrases.

- [ ] **Step 3: Commit the red test**

```bash
git add tests/unit/book-content.test.ts
git commit -m "test: reject templated book prose"
```

### Task 2: Rewrite the system and runtime foundation chapters

**Files:**
- Modify: `src/content/book/chapters/01.ts`
- Modify: `src/content/book/chapters/02.ts`
- Modify: `src/content/book/chapters/03.ts`
- Modify: `src/content/book/teaching-command.ts`

- [ ] **Step 1: Rewrite Chapter 01 around the actual product boundary**

Use direct headings such as `用一条教学命令标出输入`, `模型调用与 Agent 任务的区别`, `Thread、Run 和 Artifact`, `一次运行保存哪些状态`, and `为什么 Run 不能依附于 HTTP 连接`. Remove vehicle, magic, fog, and “managed action” metaphors. Keep the exact runtime path `thread.submit → POST /runs/stream → start_run → run_agent → agent.astream`.

- [ ] **Step 2: Rewrite Chapter 02 as a time-ordered request lifecycle**

Use the actual subjects in every paragraph: browser, Gateway, RunManager, worker task, SSE consumer. Preserve `enqueue`, `422`, `checkpoint_id`, `after_seconds`, `stream_subgraphs`, `interrupt_before`, ownership, lease, and `RunnableConfig.metadata` facts.

- [ ] **Step 3: Rewrite Chapter 03 around the model-tool state transition**

Explain agent assembly, `AIMessage.tool_calls`, paired `ToolMessage`, middleware ordering, serializable `ThreadState`, and stop conditions without “engine/car/road” analogies. Preserve the distinction between model completion and runtime settlement.

- [ ] **Step 4: Shorten the teaching-command disclaimer**

Use this wording:

```ts
disclaimer: "这是贯穿全书的教学写法，并非 DeerFlow 提供的 CLI。正文会标出它对应的真实 Web 和 API 调用。",
```

- [ ] **Step 5: Run focused content tests**

Run: `pnpm vitest run tests/unit/book-content.test.ts`

Expected: the editorial test still fails only for Chapters 04–10; all technical-boundary assertions for Chapters 01–03 pass.

- [ ] **Step 6: Commit the first chapter batch**

```bash
git add src/content/book/chapters/01.ts src/content/book/chapters/02.ts src/content/book/chapters/03.ts src/content/book/teaching-command.ts
git commit -m "content: rewrite runtime foundation chapters"
```

### Task 3: Rewrite Middleware, Context, and Memory

**Files:**
- Modify: `src/content/book/chapters/04.ts`
- Modify: `src/content/book/chapters/05.ts`
- Modify: `src/content/book/chapters/06.ts`

- [ ] **Step 1: Rewrite Chapter 04 by hook order and responsibility**

Explain `before_agent`, `before_model`, `wrap_model_call`, `wrap_tool_call`, reverse-order `after_model`, and `after_agent` with one concrete `read_file` / `write_file` path. Keep `ClarificationMiddleware`, reverse order, custom middleware trust, short-circuiting, and tool error handling.

- [ ] **Step 2: Rewrite Chapter 05 by context source and lifetime**

Separate stable system prompt, messages, dynamic context, uploaded-file context, tool schemas, and summaries. Keep the first-session behavior and the distinction among history, summary, durable context, and long-term memory.

- [ ] **Step 3: Rewrite Chapter 06 by memory read and write paths**

Keep chat history, checkpoint, summary, and long-term Memory separate. Explain recall, `after_agent` capture, `add_nowait`, DeerMem, OpenViking `memory.mode: middleware`, OpenViking MCP, `fail_open`, USER keys, and unsupported management features in direct prose.

- [ ] **Step 4: Run focused tests and commit**

Run: `pnpm vitest run tests/unit/book-content.test.ts`

Expected: Middleware and Memory assertions pass; the editorial test only reports remaining Chapters 07–10.

```bash
git add src/content/book/chapters/04.ts src/content/book/chapters/05.ts src/content/book/chapters/06.ts
git commit -m "content: rewrite middleware context and memory chapters"
```

### Task 4: Rewrite capabilities, delegation, files, and long-running state

**Files:**
- Modify: `src/content/book/chapters/07.ts`
- Modify: `src/content/book/chapters/08.ts`
- Modify: `src/content/book/chapters/09.ts`
- Modify: `src/content/book/chapters/10.ts`

- [ ] **Step 1: Rewrite Chapter 07 as a Tool / Skill / MCP comparison**

Define each extension point, show how `read_file` differs from a sales-analysis Skill, explain deferred MCP discovery, and place validation in the executable Tool boundary.

- [ ] **Step 2: Rewrite Chapter 08 around delegation inputs and outputs**

Explain task prompt, `subagent_type`, narrowed tools, shared stable IDs and files, lifecycle events, final `ToolMessage`, cooperative cancellation, and when not to delegate.

- [ ] **Step 3: Rewrite Chapter 09 as a file lifecycle**

Follow `uploads → workspace → outputs → present_files → ThreadState.artifacts → frontend`. Preserve provider responsibilities, lazy Sandbox creation, path validation, security checks, and Artifact registration.

- [ ] **Step 4: Rewrite Chapter 10 around four independent runtime records**

Keep Checkpoint, RunRecord, RunEventStore, and StreamBridge distinct. Preserve two independent cursors, `RedisStreamBridge`, `StreamGap`, ownership leases, `claim_for_takeover`, `reconcile_orphaned_inflight_runs`, cancellation, and rollback limits.

- [ ] **Step 5: Run the complete unit suite and commit**

Run: `pnpm test`

Expected: 10 content/highlighter tests pass and 2 source tests skip when `DEERFLOW_SOURCE_ROOT` is not set.

```bash
git add src/content/book/chapters/07.ts src/content/book/chapters/08.ts src/content/book/chapters/09.ts src/content/book/chapters/10.ts
git commit -m "content: rewrite extension and operations chapters"
```

### Task 5: Update browser assertions for the edited headings

**Files:**
- Modify: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Update only assertions tied to reader-facing text**

Replace locators for old headings such as `检查你是否真的懂了`, `状态快照：摘要前后`, and renamed chapter titles with the final text in the chapter modules. Do not weaken accessibility, motion, diagram, source-card, mobile-overflow, or no-JavaScript assertions.

- [ ] **Step 2: Build and run browser tests against the static output**

Run: `pnpm build`

Expected: 23 static pages generated.

Run: `pnpm exec serve out --listen 3101`

Run in another shell: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3101 pnpm test:e2e`

Expected: 19 tests pass.

- [ ] **Step 3: Commit updated browser expectations**

```bash
git add tests/e2e/book.spec.ts
git commit -m "test: align browser checks with edited copy"
```

### Task 6: Final editorial and technical verification

**Files:**
- Modify if needed: `src/content/book/chapters/*.ts`

- [ ] **Step 1: Scan for banned and overused phrasing**

Run:

```bash
rg -n "检查你是否真的懂了|先给答案|代码卡不是装饰|一团雾|魔法般|现场：|状态快照：|失败现场：|如果没有它" src/content/book
```

Expected: no matches.

- [ ] **Step 2: Verify formatting, types, content, source excerpts, and build**

Run: `pnpm format`

Run: `pnpm typecheck`

Run: `DEERFLOW_SOURCE_ROOT=/Users/bytedance/Documents/Playground/deer-flow pnpm test`

Run: `pnpm build`

Expected: every command exits 0; 12 tests pass when the DeerFlow source checkout matches revision `a94b2d8`.

- [ ] **Step 3: Review representative pages at desktop and mobile widths**

Inspect Chapters 01, 04, 06, and 10. Confirm the first screen states the chapter problem directly, section headings fit the table of contents, paragraphs scan naturally, diagrams still sit beside the relevant explanation, and mobile pages have no horizontal overflow.

- [ ] **Step 4: Commit final editorial fixes**

```bash
git add src/content/book/chapters tests
git commit -m "content: finish natural prose edit"
```

- [ ] **Step 5: Merge and publish**

Fast-forward `codex/natural-prose` into `master`, push `master`, wait for the GitHub Pages workflow to succeed, then run:

```bash
PLAYWRIGHT_BASE_URL=https://18062706139fcz.github.io pnpm test:e2e
```

Expected: 19 production browser tests pass.
