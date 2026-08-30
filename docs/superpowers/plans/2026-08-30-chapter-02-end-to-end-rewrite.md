# Chapter 02 End-to-End Rewrite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rewrite Chapter 02 as a source-accurate two-pass execution narrative, then update its fixed source evidence, diagrams, and tests.

**Architecture:** Keep the existing `BookChapter` data model and reader layout. Replace the chapter's 25-section encyclopedia structure with 9 top-level stages plus short nested notes, change the hard-coded execution visual to nested runtime stages, and pin every factual claim to DeerFlow commit `a94b2d88973d9b16ca1e562061fbb7e38c957820`.

**Tech Stack:** Next.js 16, React 19, TypeScript 5.9, Vitest, Playwright, Shiki, static export.

---

## File map

- `src/content/book/chapters/02.ts`: Chapter metadata, prose, section ordering, source placement, and core call stack.
- `src/content/book/chapters/source-excerpts.ts`: Immutable evidence snippets linked to the pinned DeerFlow commit.
- `src/components/book/section-visual.tsx`: The execution overview and runtime-data comparison rendered by Chapter 02.
- `tests/unit/book-content.test.ts`: Structural and source-truth contracts for chapter data.
- `tests/e2e/book.spec.ts`: Rendered order, navigation, source evidence, mobile layout, and flow endpoint contracts.
- `docs/superpowers/specs/2026-08-30-chapter-02-end-to-end-rewrite-design.md`: Approved design and acceptance criteria; do not change during implementation unless source review proves it wrong.

### Task 1: Lock the new chapter contract with failing unit tests

**Files:**

- Modify: `tests/unit/book-content.test.ts:126-201`

- [ ] **Step 1: Replace the old flat-call-chain and lifecycle assertions**

Add a test that fixes the approved section order and the corrected call hierarchy:

```ts
test("uses a two-pass Chapter 02 structure", () => {
  const chapter = getChapter("02")!;
  expect(chapter.sections.map((section) => section.id)).toEqual([
    "execution-contract",
    "submit-input",
    "gateway-admits-run",
    "sse-observes-run",
    "worker-enters-harness",
    "agent-factory-builds-graph",
    "agent-stream-loop",
    "read-converted-notes",
    "research-and-synthesize",
    "conditional-runtime-mechanisms",
    "write-and-present",
    "worker-settles-run",
    "four-runtime-facts",
    "refresh-and-debug",
  ]);

  expect(chapter.coreCallStack?.map((node) => node.call)).toEqual([
    "thread.submit(...)",
    "start_run(...)",
    "create_or_reject(...)",
    "asyncio.create_task(worker)",
    "run_agent(...)",
    "agent_factory(...)",
    "assemble_lead_agent(...)",
    "_get_runtime_config(...)",
    "create_agent(...)",
    "agent.astream(...)",
    "present_files(...)",
    "set_status_if_not_cancelled(...)",
    "bridge.publish_end(...)",
  ]);
});
```

Add a second test that locks the source-truth corrections:

```ts
test("states Chapter 02 deployment and delivery conditions", () => {
  const copy = chapterCopy("02");

  expect(copy).toContain("uploads.auto_convert_documents");
  expect(copy).toContain("/mnt/user-data/uploads/sales-notes.md");
  expect(copy).toContain("RunStore");
  expect(copy).toContain("RunJournal");
  expect(copy).toContain("run.delivery");
  expect(copy).toContain("bridge.publish_end");
  expect(copy).toContain("_prepare_goal_continuation_input");
  expect(copy).toContain("idempotency");
  expect(copy).toContain("markdown_virtual_path");
  expect(copy).toContain("before_agent");

  expect(copy).not.toContain("read_file 读取 sales-notes.pdf");
  expect(copy).not.toContain("只有 durable admission");
  expect(copy).not.toContain("检查文件是否位于允许目录");
  expect(copy).not.toContain("Memory 在模型调用前取回");
  expect(copy).not.toContain("主链 01 / 07");
});
```

- [ ] **Step 2: Run the focused unit test and verify failure**

Run:

```bash
pnpm vitest run tests/unit/book-content.test.ts
```

Expected: FAIL because the old chapter still has 25 sections, the old 9-node stack, and the inaccurate PDF/Memory wording.

- [ ] **Step 3: Commit the red tests**

```bash
git add tests/unit/book-content.test.ts
git commit -m "test: define chapter 02 execution narrative contract"
```

### Task 2: Add fixed source excerpts for every corrected boundary

**Files:**

- Modify: `src/content/book/chapters/source-excerpts.ts:160-525`
- Test: `tests/unit/book-content.test.ts`

- [ ] **Step 1: Add evidence snippets linked through the existing `github` constant**

Add these `BookSnippet` entries with exact code copied from `a94b2d8`:

```ts
{
  id: "upload-conversion",
  language: "python",
  label: "gateway/routers/uploads.py · optional document conversion",
  sourceUrl: `${github}/backend/app/gateway/routers/uploads.py`,
  code: `file_ext = file_path.suffix.lower()
if auto_convert_documents and file_ext in CONVERTIBLE_EXTENSIONS:
    # Reserve the companion .md name in this request's seen set
    # before writing so conversion cannot silently truncate another
    # uploaded or derived file (same invariant as form-part dedupe).
    provisional_md_name = Path(safe_filename).with_suffix(".md").name
    unique_md_name = claim_unique_filename(provisional_md_name, seen_filenames)
    md_output = file_path.with_name(unique_md_name)
    md_path = await convert_file_to_markdown(file_path, output_path=md_output)
    if md_path:
        written_paths.append(md_path)
        md_virtual_path = upload_virtual_path(md_path.name)

        if sync_to_sandbox:
            sandbox_sync_targets.append((md_path, md_virtual_path))

        file_info["markdown_file"] = md_path.name
        file_info["markdown_path"] = str(sandbox_uploads / md_path.name)
        file_info["markdown_virtual_path"] = md_virtual_path
        file_info["markdown_artifact_url"] = upload_artifact_url(thread_id, md_path.name)`,
},
{
  id: "read-file-text-only",
  language: "python",
  label: "sandbox/tools.py · binary file boundary",
  sourceUrl: `${github}/backend/packages/harness/deerflow/sandbox/tools.py`,
  code: `except UnicodeDecodeError:
    return (
        f"Error: cannot read '{requested_path}' as text — it appears to be a binary file "
        "(e.g. .xlsx, .pdf, or an image). read_file only supports UTF-8 text. Use bash with a "
        "suitable library instead (pandas/openpyxl for spreadsheets), or view_image for images."
    )`,
},
{
  id: "goal-continuation",
  language: "python",
  label: "runtime/runs/worker.py · optional goal continuation",
  sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/runs/worker.py`,
  code: `await _stream_once(graph_input, initial_runnable_config)
while not record.abort_event.is_set() and not llm_error_fallback_message and (journal is None or not journal.had_llm_error_fallback):
    continuation_input = await _prepare_goal_continuation_input(
        bridge=bridge,
        accessor=accessor,
        checkpointer=checkpointer,
        thread_id=thread_id,
        run_id=run_id,
        model_name=record.model_name,
        app_config=ctx.app_config,
        evaluator_model_factory=_get_goal_evaluator_model,
        abort_event=record.abort_event,
        user_id=resolve_runtime_user_id(runtime),
        deerflow_trace_id=deerflow_trace_id,
        task_store=task_store,
        extensions=extensions,
    )
    if continuation_input is None or record.abort_event.is_set():
        break
    await _stream_once(continuation_input, _continuation_runnable_config())`,
},
{
  id: "delivery-verification",
  language: "python",
  label: "runtime/runs/worker.py · match produced and presented outputs",
  sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/runs/worker.py`,
  code: `presented_paths = content.get("by_tool", {}).get("present_files", [])
matched_paths = [produced_path for produced_path in produced_paths if any(_presented_path_covers_output(presented_path, produced_path) for presented_path in presented_paths)]
satisfied = bool(matched_paths)`,
},
{
  id: "delivery-receipt",
  language: "python",
  label: "runtime/runs/worker.py · persist the delivery receipt",
  sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/runs/worker.py`,
  code: `if delivery_content is None:
    if produced_output_paths is None:
        produced_output_paths = await _produced_output_paths(
            pre_run_workspace_snapshot,
            thread_id=thread_id,
            user_id=workspace_changes_user_id,
            extra_excluded_dir_names=workspace_excluded_dir_names,
        )
    delivery_content = _delivery_content_with_outputs(journal.get_delivery_content(), produced_output_paths)
receipt_persisted = await _persist_delivery_receipt(
    event_store,
    thread_id=thread_id,
    run_id=run_id,
    content=delivery_content,
)
if produced_output_paths and record.status == RunStatus.success and not receipt_persisted:
    await run_manager.set_status(
        run_id,
        RunStatus.error,
        error=_DELIVERY_RECEIPT_FAILED_ERROR,
        persist=False,
    )`,
},
{
  id: "stream-end",
  language: "python",
  label: "runtime/runs/worker.py · clear finalizing and end the stream",
  sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/runs/worker.py`,
  code: `if record.finalizing:
    await run_manager.set_finalizing(run_id, False)

await bridge.publish_end(run_id)
asyncio.create_task(bridge.cleanup(run_id, delay=60))`,
},
```

Keep each snippet contiguous and syntactically faithful to the pinned source. Do not combine non-contiguous ranges into a fabricated excerpt.

- [ ] **Step 2: Extend the pinned-source unit assertion**

In `tests/unit/book-content.test.ts`, require the new IDs in Chapter 02's selected snippets:

```ts
for (const id of [
  "upload-conversion",
  "read-file-text-only",
  "goal-continuation",
  "delivery-verification",
  "delivery-receipt",
  "stream-end",
]) {
  expect(
    chapter.snippets.some((snippet) => snippet.id === id),
    id,
  ).toBe(true);
}
```

- [ ] **Step 3: Run the focused unit test**

Run: `pnpm vitest run tests/unit/book-content.test.ts`

Expected: still FAIL on Chapter 02 structure/prose, but no “unknown excerpt” error and all source URLs remain pinned to `a94b2d8`.

- [ ] **Step 4: Commit the source-evidence slice**

```bash
git add src/content/book/chapters/source-excerpts.ts tests/unit/book-content.test.ts
git commit -m "docs: add chapter 02 source boundary evidence"
```

### Task 3: Rewrite Chapter 02 as two passes

**Files:**

- Modify: `src/content/book/chapters/02.ts:5-571`
- Test: `tests/unit/book-content.test.ts`

- [ ] **Step 1: Replace chapter metadata and stage map**

Use these exact metadata contracts:

```ts
title: "一次任务的完整执行",
subtitle: "先走完控制流，再看运行数据怎样留下",
dek: "本章跟踪一次报告任务：上传已完成，PDF 已按显式配置转换为 Markdown。第一遍从 thread.submit 走到 worker 结算；第二遍比较 RunRecord、Checkpoint、RunEventStore 与 StreamBridge。",
diagram: {
  title: "六个阶段走完一次 Run",
  caption: "编号表示控制流；缩进表示调用嵌套。条件机制只在触发时介入。",
  kind: "flow",
  steps: [
    { label: "Submit", detail: "提交图输入与运行选项" },
    { label: "Admit", detail: "建立 RunRecord 并安排 worker" },
    { label: "Assemble", detail: "构造并绑定可执行 Agent 图" },
    { label: "Execute", detail: "模型与工具反复更新状态" },
  ],
},
map: ["执行前提与提交", "Run 受理与 Agent 装配", "模型、工具与文件交付", "结算、恢复与排障"],
```

Use `title: "一次任务的完整执行"` to preserve the existing three-chapter navigation contract. Use “一次任务怎样执行到底” only as an internal writing prompt, not as rendered copy. Do not change the chapter slug.

- [ ] **Step 2: Replace the flat core stack with the exact nested stack**

Create 13 nodes in this order, with section IDs from Task 1 and depths that show nesting:

```text
thread.submit                           depth 0  submit-input
start_run                              depth 1  gateway-admits-run
create_or_reject                       depth 2  gateway-admits-run
asyncio.create_task(worker)            depth 2  gateway-admits-run
run_agent                              depth 3  worker-enters-harness
agent_factory                          depth 4  agent-factory-builds-graph
assemble_lead_agent                    depth 5  agent-factory-builds-graph
_get_runtime_config                    depth 6  agent-factory-builds-graph
create_agent                           depth 6  agent-factory-builds-graph
agent.astream                          depth 4  agent-stream-loop
present_files                          depth 5  write-and-present
set_status_if_not_cancelled            depth 4  worker-settles-run
bridge.publish_end                     depth 4  worker-settles-run
```

- [ ] **Step 3: Replace the 25 old sections with the approved 14-section structure**

Use these titles, levels, and responsibilities exactly:

| ID                               | Title                                    | Level    | Flow anchor                                     | Required source/visual                                                                                                                                             |
| -------------------------------- | ---------------------------------------- | -------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `execution-contract`             | 本章只追一条具备明确前提的报告任务       | h2       | recap · `six runtime stages`                    | `upload-conversion` plus `execution-flow` with title `一次 DeerFlow 任务的六阶段执行流程` and caption `编号表示控制流；缩进表示调用嵌套，条件机制只在触发时介入。` |
| `submit-input`                   | `thread.submit` 提交图输入与运行选项     | h2       | core · `thread.submit`                          | `thread-submit`                                                                                                                                                    |
| `gateway-admits-run`             | `start_run` 先受理 Run，再启动 worker    | h2       | core · `stream_run → start_run`                 | `start-run-worker`                                                                                                                                                 |
| `sse-observes-run`               | SSE 传输事件，不执行模型                 | h3 aside | branch · `sse_consumer`                         | `stream-endpoint`                                                                                                                                                  |
| `worker-enters-harness`          | `run_agent` 把执行交给 Harness           | h2       | core · `run_agent`                              | `run-agent-call`                                                                                                                                                   |
| `agent-factory-builds-graph`     | Agent factory 解析配置并构造图           | h2       | core · `agent_factory → create_agent`           | `worker-agent-build`, interpreted with `runtime-config` and `agent-assembly` in prose                                                                              |
| `agent-stream-loop`              | `agent.astream` 驱动模型与工具循环       | h2       | core · `agent.astream`                          | `agent-stream`, `agent-loop`                                                                                                                                       |
| `read-converted-notes`           | 文件工具取得 Sandbox，并读取转换后的笔记 | h3       | inside · `read_file`                            | `read-file-text-only`                                                                                                                                              |
| `research-and-synthesize`        | 工具结果回到状态，模型据此继续判断       | h3       | inside · `ToolMessage → state`                  | no new snippet                                                                                                                                                     |
| `conditional-runtime-mechanisms` | 条件机制只在触发时介入                   | h3 aside | branch · `middleware / memory / task`           | `goal-continuation` plus concise bullets for Middleware, summary, Memory, OpenViking, Sub-agent                                                                    |
| `write-and-present`              | 先写入 outputs，再登记 `artifacts`       | h3       | inside · `write_file → present_files`           | `artifact-update`, `filesystem`                                                                                                                                    |
| `worker-settles-run`             | worker 校验交付、写入终态并结束事件流    | h2       | core · `worker settlement → publish_end`        | `delivery-verification`; core stack links `set_status_if_not_cancelled` and `bridge.publish_end`                                                                   |
| `four-runtime-facts`             | 第二遍：四类运行数据各自回答什么         | h2       | recap · `record / checkpoint / events / stream` | `delivery-receipt` plus `runtime-facts`                                                                                                                            |
| `refresh-and-debug`              | 刷新与故障怎样沿链定位                   | h2       | recap · `symptom → check`                       | `stream-end`, core call stack, and one symptom/check list                                                                                                          |

Each source-backed section must have at least one paragraph before and after its snippet. The first paragraph states the conclusion; the post-snippet paragraph interprets an identifier visible in the snippet.

- [ ] **Step 4: Apply the prose constraints while writing every paragraph**

Ensure the resulting copy explicitly contains these source conditions:

```text
uploads.auto_convert_documents 的安全默认值是关闭；本例假定它已开启、转换成功且没有同名冲突。
真实路径来自上传响应的 markdown_virtual_path；本例为 /mnt/user-data/uploads/sales-notes.md。直接读取 PDF 会得到二进制文件错误。
create_or_reject 总会建立受理记录；只有配置 RunStore 时才先持久化。
命中相同 idempotency key 时，start_run 复用已有 RunRecord 并跳过 create_task。
_get_runtime_config 位于 assemble_lead_agent 内部，context 覆盖同名 configurable 值。
DynamicContextMiddleware 在 before_agent 阶段注入 Memory，不在每次模型调用前重新检索。
present_files 只校验路径属于 outputs 并登记 artifacts，不检查文件是否存在。
普通 Run 在可见 turn 后结算；goal mode 可能生成隐藏 continuation 并再次调用 _stream_once。
workspace snapshot 失败时 produced paths 为空，不能宣称检测必然完成。
标准 Gateway 总会安装 RunEventStore；默认 memory backend 不保证跨重启保留。
候选 success 仍可能因 receipt 无法写入降级为 error；bridge.publish_end 才是实时事件生产结束。
Memory aafter_agent 会等待 backend.aadd；它不再触发模型或工具轮次，但可能增加 astream 返回前的延迟。
END 前仍有 completion progress、成功 Run 的 duration checkpoint、终态与 completion 写入、thread/callback/task-stop 和 finalizing 清理。
```

Do not use these phrases in normal prose: `主链 0`, `挂在`, `回到主线`, `真正`, `当然`, `只有 durable admission`, `read_file 读取 sales-notes.pdf`.

- [ ] **Step 5: Run and fix the content tests**

Run: `pnpm vitest run tests/unit/book-content.test.ts`

Expected: PASS. If the Han-character minimum fails because the chapter is shorter, do not add filler; lower only Chapter 02's threshold to the actual substantial length while preserving the source-truth assertions.

- [ ] **Step 6: Commit the chapter rewrite**

```bash
git add src/content/book/chapters/02.ts tests/unit/book-content.test.ts
git commit -m "docs: rewrite chapter 02 execution chain"
```

### Task 4: Correct the hard-coded execution visual

**Files:**

- Modify: `src/components/book/section-visual.tsx:29-100`
- Test: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Write the failing rendered-flow assertions**

Replace the old seven-item expectation with:

```ts
const fullFlow = page.getByRole("figure", {
  name: "一次 DeerFlow 任务的六阶段执行流程",
});
await expect(fullFlow.locator(".book-execution-flow > li")).toHaveCount(6);
await expect(fullFlow).toContainText("受理记录；RunStore 可选持久化");
await expect(fullFlow).toContainText("factory 内解析配置并 create_agent");
await expect(fullFlow).toContainText("终态写入 + END");
await expect(fullFlow).not.toContainText("Memory 在模型调用前召回");
await expect(fullFlow).not.toContainText("RunStatus.success");
```

- [ ] **Step 2: Run the focused E2E test and verify failure**

Run: `pnpm playwright test tests/e2e/book.spec.ts -g "narrow mobile viewport"`

Expected: FAIL because the visual still renders seven flat nodes.

- [ ] **Step 3: Replace `ExecutionFlowVisual` data with six stages**

Use this exact stage content while preserving the existing DOM/CSS structure:

```ts
const steps = [
  {
    stage: "Submit",
    call: "thread.submit",
    result: "graph input + run options",
    branches: ["附件上传已完成；提交只带路径与 metadata"],
  },
  {
    stage: "Admission",
    call: "start_run",
    result: "RunRecord + worker",
    branches: ["受理记录；RunStore 可选持久化", "SSE 订阅同一条 Run"],
  },
  {
    stage: "Harness",
    call: "run_agent",
    result: "runtime context + graph lifecycle",
    branches: ["等待前序 finalizing", "取得运行所有权后进入 running"],
  },
  {
    stage: "Assembly",
    call: "agent_factory",
    result: "model + tools + middleware + state",
    branches: ["factory 内解析配置并 create_agent", "checkpointer / store 随后绑定到图"],
  },
  {
    stage: "Execution",
    call: "agent.astream",
    result: "model ↔ tools ↔ state",
    branches: [
      "文件工具懒加载 Sandbox",
      "条件机制只在满足触发条件时介入",
      "goal mode 可继续隐藏 turn",
    ],
  },
  {
    stage: "Settlement",
    call: "worker finalization",
    result: "terminal status + END",
    branches: [
      "校验 produced / presented outputs",
      "写入 run.delivery；保留能力取决于 backend",
      "终态写入 + END",
    ],
  },
] as const;
```

- [ ] **Step 4: Run the focused E2E test**

Run: `pnpm playwright test tests/e2e/book.spec.ts -g "narrow mobile viewport"`

Expected: PASS with no horizontal overflow at 390 px.

- [ ] **Step 5: Commit the visual correction**

```bash
git add src/components/book/section-visual.tsx tests/e2e/book.spec.ts
git commit -m "fix: align chapter flow visual with runtime"
```

### Task 5: Update rendered narrative and navigation coverage

**Files:**

- Modify: `tests/e2e/book.spec.ts:59-215`

- [ ] **Step 1: Replace old section names, flat-flow labels, and stack endpoint assertions**

Use these rendered contracts:

```ts
await expect(page.locator(".book-flow-anchor.is-core code")).toHaveText([
  "thread.submit",
  "stream_run → start_run",
  "run_agent",
  "agent_factory → create_agent",
  "agent.astream",
  "worker settlement → publish_end",
]);

const stack = page.locator(".book-core-call-stack");
await expect(stack.locator("li")).toHaveCount(13);
await expect(stack.locator("li").first()).toContainText("thread.submit");
await expect(stack.locator("li").last()).toContainText("bridge.publish_end");
await expect(stack.getByRole("link", { name: /_get_runtime_config/ })).toHaveAttribute(
  "href",
  "#agent-factory-builds-graph",
);
```

Update the source-card test to use `#gateway-admits-run`, and update the nested TOC test to target `条件机制只在触发时介入`. Delete assertions that require the removed standalone OpenViking and Memory sections.

Replace the old `.book-source-reading` count of 18 with 13. The 13 cards are the source-backed rows in Task 3; keep the generic DOM-before/after test so every card remains embedded between explanatory paragraphs.

- [ ] **Step 2: Add a rendered source-truth test**

```ts
test("renders the corrected file and settlement boundaries", async ({ page }) => {
  await page.goto("/chapter/02");
  const article = page.locator("#chapter-article");

  await expect(article).toContainText("sales-notes.md");
  await expect(article).toContainText("RunStore");
  await expect(article).toContainText("run.delivery");
  await expect(article).toContainText("bridge.publish_end");
  await expect(article).not.toContainText("read_file 读取 sales-notes.pdf");
  await expect(article).not.toContainText("只有 durable admission");
});
```

- [ ] **Step 3: Run the whole chapter E2E suite**

Run: `pnpm playwright test tests/e2e/book.spec.ts`

Expected: PASS.

- [ ] **Step 4: Commit the E2E update**

```bash
git add tests/e2e/book.spec.ts
git commit -m "test: cover chapter 02 two-pass narrative"
```

### Task 6: Verify content, layout, and production output

**Files:**

- Modify only if verification reveals a defect in the files above.

- [ ] **Step 1: Format the edited files**

Run:

```bash
pnpm prettier --write \
  src/content/book/chapters/02.ts \
  src/content/book/chapters/source-excerpts.ts \
  src/components/book/section-visual.tsx \
  tests/unit/book-content.test.ts \
  tests/e2e/book.spec.ts \
  docs/superpowers/plans/2026-08-30-chapter-02-end-to-end-rewrite.md
```

Expected: files are formatted with no parse errors.

- [ ] **Step 2: Run static and unit verification**

Run:

```bash
pnpm typecheck
pnpm test
pnpm format
```

Expected: all commands exit 0.

- [ ] **Step 3: Run browser verification**

Run:

```bash
pnpm test:e2e
```

Expected: all Playwright tests pass in the configured projects.

- [ ] **Step 4: Build the static site**

Run:

```bash
pnpm build
```

Expected: Next.js exits 0 and generates the Chapter 02 static route under `out/chapter/02/`.

- [ ] **Step 5: Inspect desktop and mobile renders**

Start the built site or dev server, then inspect `/chapter/02/` at 1440×1000 and 390×844. Verify:

- the first screen states the PDF conversion assumption;
- the execution visual has six stages and no horizontal overflow;
- `agent.astream` to `present_files` reads continuously;
- conditional mechanisms occupy one nested section;
- source excerpts appear immediately after the claims they prove;
- the four-runtime-data visual is readable;
- the final section contains one call stack and one symptom/check mapping;
- desktop TOC and mobile dialog use the new section titles.

- [ ] **Step 6: Run the editorial regression scan**

Run:

```bash
rg -n "七个核心|9 个真实|主链 0|挂在|回到主线|真正|当然|只有 durable admission|read_file 读取 sales-notes\.pdf|Memory 在模型调用前" \
  src/content/book/chapters/02.ts src/components/book/section-visual.tsx
```

Expected: no matches, except a deliberate quotation in a source-correction note; remove such quotations if they are not essential.

- [ ] **Step 7: Commit any verification fixes**

```bash
git add src/content/book/chapters/02.ts \
  src/content/book/chapters/source-excerpts.ts \
  src/components/book/section-visual.tsx \
  tests/unit/book-content.test.ts \
  tests/e2e/book.spec.ts \
  docs/superpowers/plans/2026-08-30-chapter-02-end-to-end-rewrite.md
git commit -m "chore: verify chapter 02 rewrite"
```

Skip this commit if verification changed no files.
