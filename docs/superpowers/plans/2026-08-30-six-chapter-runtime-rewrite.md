# DeerFlow Six-Chapter Runtime Rewrite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the three-chapter DeerFlow site into a six-chapter, source-pinned book that explains Run control, Middleware policy order, capability execution, and four kinds of continuity without becoming a module encyclopedia.

**Architecture:** Keep the existing `BookChapter` data model and route generation. Reframe `00` and `01`, preserve the continuous Run spine in `02`, and add focused content modules `03`–`05`. Reuse pinned source excerpts through `selectSourceExcerpts`, extend visual kinds only when a relationship cannot be made clear with the existing diagrams, and enforce the editorial/source contract in Vitest and Playwright.

**Tech Stack:** TypeScript, React 19, Next.js 16 App Router, Vitest, Playwright, Shiki, static content modules.

---

## File map

- `src/content/book/chapters/00.ts`: reading contract and six-chapter route.
- `src/content/book/chapters/01.ts`: minimal system identity and four state-plane map.
- `src/content/book/chapters/02.ts`: Run ownership, execution, settlement, and delivery commit semantics.
- `src/content/book/chapters/03.ts`: per-Run Agent assembly and ordered Middleware policy plane.
- `src/content/book/chapters/04.ts`: ability lifecycle across Tools, MCP, Skills, Sandbox, Subagent, and Artifact.
- `src/content/book/chapters/05.ts`: execution, conversation, reconnection, and audit continuity.
- `src/content/book/chapters/source-excerpts.ts`: commit-pinned contiguous excerpts shared by all chapters.
- `src/content/book/chapters/index.ts`: ordered chapter registry used by static route generation and navigation.
- `src/content/book/types.ts`: only new visual discriminants required by the new chapters.
- `src/components/book/section-visual.tsx`: compact visualizations for policy order, capability lifecycle, and continuity comparison.
- `tests/unit/book-content.test.ts`: chapter count, content ownership, forbidden misconceptions, and source-link contracts.
- `tests/source/book-source.test.ts`: verifies every displayed excerpt is contiguous in `a94b2d8`.
- `tests/e2e/book.spec.ts`: route, navigation, responsive layout, visual, and anchor coverage for six chapters.

### Task 1: Lock the six-chapter editorial contract with failing tests

**Files:**

- Modify: `tests/unit/book-content.test.ts`
- Modify: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Replace the three-chapter registry assertion**

Use this exact chapter contract:

```ts
expect(chapters.map((chapter) => chapter.slug)).toEqual(["00", "01", "02", "03", "04", "05"]);
expect(chapters.map((chapter) => chapter.title)).toEqual([
  "从这里开始",
  "DeerFlow 是什么",
  "一次 Run",
  "Agent 装配",
  "能力如何运行",
  "连续性",
]);
expect(getChapter("06")).toBeUndefined();
```

Set minimum Chinese-character counts to `00: 550`, `01: 1800`, `02: 3300`, `03: 2800`, `04: 3200`, `05: 3200`. These are lower bounds against accidental stubs, not writing targets.

- [ ] **Step 2: Add concept ownership assertions**

Add one test whose positive assertions place concepts in their owning chapters:

```ts
expect(chapterCopy("02")).toMatch(/owner|lease|fencing/);
expect(chapterCopy("02")).toContain("run.delivery");
expect(chapterCopy("03")).toMatch(/assemble_lead_agent/);
expect(chapterCopy("03")).toMatch(/ordered middleware|有序.*Middleware/i);
expect(chapterCopy("04")).toMatch(/tool_search/);
expect(chapterCopy("04")).toMatch(/Subagent|Sub-agent/);
expect(chapterCopy("05")).toMatch(/Checkpoint/);
expect(chapterCopy("05")).toMatch(/Summary|summary_text/);
expect(chapterCopy("05")).toMatch(/Memory/);
expect(chapterCopy("05")).toMatch(/RunEventStore/);
expect(chapterCopy("05")).toMatch(/StreamBridge/);
```

Add forbidden-claim assertions against the joined Chinese copy:

```ts
for (const falseClaim of [
  "SSE 断开就会取消 Run",
  "present_files 会检查文件存在",
  "Memory 在每次模型调用前重新读取",
  "Subagent 是一条子 Thread",
  "release 会销毁 Sandbox",
  "graph 结束就代表 Run 成功",
]) {
  expect(allCopy).not.toContain(falseClaim);
}
```

- [ ] **Step 3: Update route coverage to six chapters**

In Playwright, replace the three-chapter homepage/route arrays with the six expected slugs and titles. Assert every page shows `${slug} / 05`, `/chapter/05` returns 200, and `/chapter/06` returns 404.

- [ ] **Step 4: Run tests and confirm the contract fails before content exists**

Run:

```bash
pnpm vitest run tests/unit/book-content.test.ts
```

Expected: FAIL because only `00`–`02` are registered and chapter titles/counts still describe three chapters.

### Task 2: Reframe the introduction and system map

**Files:**

- Modify: `src/content/book/chapters/00.ts`
- Modify: `src/content/book/chapters/01.ts`

- [ ] **Step 1: Rewrite Chapter 00 around five reader questions**

Keep section IDs `one-task`, `read-source`, and `reading-contract`. Rename `three-rooms` to `five-questions`. The four visible map entries must be:

```ts
map: ["同一项报告任务", "五个设计问题", "固定源码证据", "项目与面试表达"];
```

The route section must name the five questions rather than list components:

1. DeerFlow 是什么？
2. 一次 Run 怎样完成？
3. Agent 怎样被装配？
4. 能力怎样安全运行？
5. 中断之后靠什么继续？

State explicitly that the standard Gateway path is the book's spine and that the Harness can also be embedded independently.

- [ ] **Step 2: Compress Chapter 01 into a map**

Keep `start-with-task`, `model-to-agent`, `why-run`, `thread-and-state`, and `what-deerflow-is`. Replace separate instructional sections for Middleware, Sandbox, and Artifact with one preview section `three-boundaries-preview` containing three short cards in prose. Add a `four-state-planes` section defining only:

```text
RunStore — 谁拥有这次执行，它现在是什么状态
Checkpoint — Agent 图精确走到哪里
RunEventStore — 已经发生过哪些可查询事实
StreamBridge — 当前订阅者怎样收到实时增量
```

Do not explain lease/fencing, replay gaps, checkpoint modes, or memory algorithms here.

- [ ] **Step 3: Run focused content tests**

Run:

```bash
pnpm vitest run tests/unit/book-content.test.ts
```

Expected: chapter-registry test still FAILS because `03`–`05` do not exist; Chapter 00/01 wording assertions PASS.

### Task 3: Tighten Chapter 02 around Run ownership and settlement

**Files:**

- Modify: `src/content/book/chapters/02.ts`
- Modify: `src/content/book/chapters/source-excerpts.ts`
- Modify: `tests/unit/book-content.test.ts`

- [ ] **Step 1: Add source excerpts for admission and fencing**

Add contiguous excerpts from the fixed source tree for:

- `RunManager._admit_thread_operation` / `create_or_reject` proving owner and lease acquisition.
- `try_start` proving it only performs the pending-to-running transition.
- worker terminal ownership/fencing check proving a stale worker does not commit terminal state.

Use IDs `run-admission-owner`, `run-try-start`, and `terminal-owner-fence`. Each `sourceUrl` must use the existing `github` constant.

- [ ] **Step 2: Replace the Chapter 02 title and six-stage framing**

Use:

```ts
title: "一次 Run",
subtitle: "提交、所有权、执行与交付结算",
map: ["入口与受理", "所有权与 worker", "Agent 执行", "交付与终态"]
```

Preserve the current upload contract and continuous source trace. Move the long `conditional-runtime-mechanisms` discussion out; replace it with a short `mechanism-crossroads` section linking the reader conceptually to 03–05.

- [ ] **Step 3: Make admission semantics explicit**

In `gateway-admits-run`, distinguish:

- local critical section: prevents two coroutines in one process from interleaving admission;
- durable thread operation: records owner, lease, and fencing across workers;
- idempotency reuse: returns the existing Run and does not attach a second worker;
- `try_start`: transitions the already-owned Run from pending to running.

Do not use “durable admission” unconditionally when `RunStore` is not configured; state the configured standard Gateway behavior and the in-memory compatibility behavior separately.

- [ ] **Step 4: Make settlement a commit protocol**

Keep the three distinct moments:

```text
write_file creates bytes
→ present_files declares normalized artifact paths
→ worker checks workspace diff coverage and writes run.delivery
```

Then describe receipt/duration checkpoint before terminal status, owner fencing, completion observers, finalizing cleanup, and `bridge.publish_end` last. Include error, interrupt, cancellation race, and owner-loss outcomes.

- [ ] **Step 5: Update Chapter 02 assertions**

Replace the old section list with the revised ordered IDs and assert the source order includes `run-admission-owner`, `run-try-start`, `terminal-owner-fence`, `delivery-verification`, `delivery-receipt`, and `stream-end`.

- [ ] **Step 6: Run the Chapter 02 tests**

Run:

```bash
pnpm vitest run tests/unit/book-content.test.ts -t "Chapter 02|一次 Run|source"
```

Expected: PASS for Chapter 02-specific assertions.

### Task 4: Add Chapter 03 — Agent assembly and Middleware order

**Files:**

- Create: `src/content/book/chapters/03.ts`
- Modify: `src/content/book/chapters/source-excerpts.ts`
- Modify: `src/content/book/chapters/index.ts`
- Modify: `tests/unit/book-content.test.ts`

- [ ] **Step 1: Add the assembly and ordering evidence**

Add contiguous excerpts with these responsibilities:

- `assemble-lead-agent`: resolves effective config and calls the internal assembly path.
- `lead-agent-components`: visible block where model, tools, prompt, middleware, and state schema meet `create_agent`.
- `middleware-base-stack`: common wrapper and tool-policy order.
- `middleware-lead-stack`: lead-specific dynamic context, skill policy, summary/memory, MCP, terminal/safety/clarification order.
- `extension-placement`: semantic placement enum/composition.
- `middleware-order-assertion`: hard ordering validation.

- [ ] **Step 2: Create Chapter 03 with one question**

Use title `Agent 装配`, subtitle `Middleware 的策略顺序`. Required sections, in order:

```text
assembly-question
per-run-identity
tool-catalog-and-auth
ordered-policy-stack
order-changes-semantics
extension-placement-aside
middleware-interview-answer
```

Every source section must interpret an identifier visible in its excerpt after the code block.

- [ ] **Step 3: Explain two non-commutative orderings**

The prose must show, with before/after consequences:

- Receipt outside short-circuit/error layers can observe the final tool result; moving it inside can miss a denial or transformed failure.
- Progress outside ToolErrorHandling can open/close progress around a failure that becomes a structured `ToolMessage`; reversing them changes what is observable.

Also state that the first registered wrapper is outermost and that return hooks unwind in reverse.

- [ ] **Step 4: Register Chapter 03 temporarily**

Import and append `chapter03` after `chapter02` in `chapters/index.ts`. Run:

```bash
pnpm vitest run tests/unit/book-content.test.ts
```

Expected: Chapter 03 content assertions PASS; registry test still FAILS until 04 and 05 exist.

### Task 5: Add Chapter 04 — capability lifecycle

**Files:**

- Create: `src/content/book/chapters/04.ts`
- Modify: `src/content/book/chapters/source-excerpts.ts`
- Modify: `src/content/book/chapters/index.ts`
- Modify: `tests/unit/book-content.test.ts`

- [ ] **Step 1: Add capability evidence**

Add excerpts proving:

- candidate tool aggregation and name-priority dedupe;
- assembly-time authorization filtering;
- `tool_search` promotion with catalog hash;
- SkillToolPolicy filtering visible schemas, actual execution, and promotions;
- Sandbox lazy acquisition and `Command(update={"sandbox": ...})` persistence;
- `task` delegation policy and a no-checkpointer subagent graph;
- selective inheritance and no recursive `task` tool;
- `present_files` artifact update.

- [ ] **Step 2: Create Chapter 04 as one lifecycle**

Use title `能力如何运行`, subtitle `Tools、Sandbox 与 Delegation`. Required sections:

```text
ability-lifecycle
available-and-authorized
visible-and-activated
executed-in-sandbox
delegation-decision
subagent-boundary
returned-versus-delivered
trust-levels-aside
capability-interview-answer
```

Define Tool, MCP, Skill, Sandbox, Subagent, and Artifact only where each first changes the lifecycle. Do not create six adjacent definition sections.

- [ ] **Step 3: State the security and continuity boundaries**

Required claims:

- catalog filtering and execution guardrail are separate authorization layers;
- enabled Skill metadata is discoverable but does not activate policy authority;
- slash activation dominates passive reads, so a second passive Skill cannot widen authority;
- Skill secrets require enabled × allowlisted × active × supplied × declared;
- Sandbox continuity comes from stable identity/mounts, not from promising an object is never released;
- Subagent selectively inherits auth/run/trace/sandbox context, starts fresh messages/state, uses `checkpointer=False`, and cannot recursively delegate;
- `present_files` returns an artifact declaration, while Chapter 02 owns final delivery verification.

- [ ] **Step 4: Register and test Chapter 04**

Append `chapter04` after `chapter03`. Run:

```bash
pnpm vitest run tests/unit/book-content.test.ts
```

Expected: Chapter 04 assertions PASS; registry test still FAILS only because 05 is missing.

### Task 6: Add Chapter 05 — four kinds of continuity

**Files:**

- Create: `src/content/book/chapters/05.ts`
- Modify: `src/content/book/chapters/source-excerpts.ts`
- Modify: `src/content/book/chapters/index.ts`
- Modify: `tests/unit/book-content.test.ts`

- [ ] **Step 1: Add continuity evidence**

Add excerpts proving:

- ThreadState reducer invariants, including sandbox conflict or delegation terminal behavior;
- `CheckpointStateAccessor` as the state materialization boundary;
- full/delta mode compatibility check;
- summary generation succeeds before message replacement and invokes pre-summary capture;
- DynamicContext memory injection in `before_agent` with frozen context IDs/authority roles;
- Memory `after_agent` write path and backend-controlled enqueue semantics;
- DeerMem queue-full degradation/emergency admission;
- StreamBridge replay gap signaling;
- frontend durable reload after a gap;
- RunJournal/EventStore flush or canonical event write.

- [ ] **Step 2: Create Chapter 05 around four continuities**

Use title `连续性`, subtitle `继续执行、继续对话、重连与审计`. Required sections:

```text
four-continuities
thread-state-invariants
checkpoint-recovery
summary-and-durable-context
memory-across-threads
memory-failure-semantics
memory-failure-semantics-queue
stream-reconnect
event-audit
continuity-matrix
continuity-interview-answer
```

- [ ] **Step 3: Include the exact distinction matrix**

The chapter must distinguish at least these rows:

```text
RunRecord      — control status and cancellation
ThreadState    — current graph business state
Checkpoint     — recoverable version of graph state
Summary        — compressed context in the same Thread
Memory         — selected facts across Threads for user/agent
RunEventStore  — durable/queryable operational facts, depending on backend
StreamBridge   — live delivery and bounded replay, depending on backend
```

For each, state write timing, recovery target, and failure policy.

- [ ] **Step 4: State Memory timing and failure semantics precisely**

Required prose:

- recall occurs in `DynamicContextMiddleware.before_agent`, freezes the injected snapshot, and does not re-read before every model call;
- date context may update after midnight while memory stays frozen for the Run;
- summary replacement occurs only after successful summarization;
- pre-summary memory capture happens before removed messages disappear;
- asynchronous `aadd` is awaited by middleware, but the backend decides whether that await means durable write or enqueue;
- DeerMem ordinary queue pressure can degrade without failing the Run; a hard process exit can lose the process-local tail;
- read failures are fail-open unless configured otherwise for supported manager errors.

- [ ] **Step 5: Register Chapter 05 and run all content/source tests**

Append `chapter05` after `chapter04`. Run:

```bash
DEERFLOW_SOURCE_ROOT=/private/tmp/deerflow-source-a94b.ktA3ZM pnpm vitest run \
  tests/unit/book-content.test.ts tests/source/book-source.test.ts
```

Expected: PASS; every excerpt matches one contiguous block in `a94b2d8`.

### Task 7: Add only the visuals needed by the new relationships

**Files:**

- Modify: `src/content/book/types.ts`
- Modify: `src/components/book/section-visual.tsx`
- Modify: `src/app/globals.css`
- Modify: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Add three visual discriminants**

Extend `BookSectionVisual.kind` with:

```ts
| "policy-stack"
| "capability-lifecycle"
| "continuity-matrix"
```

- [ ] **Step 2: Implement one relationship per visual**

- `PolicyStackVisual`: outer-to-inner Middleware wrappers plus reverse unwind arrow.
- `CapabilityLifecycleVisual`: Available → Authorized → Visible → Executed → Returned → Delivered, with MCP/Skill/Sandbox/Subagent annotations attached to a stage rather than as parallel lanes.
- `ContinuityMatrixVisual`: four columns for execution, conversation, reconnection, audit; each object appears in exactly one primary column.

Reuse `Node` and `Arrow`. Keep all labels as real content strings; do not render screenshots or canvas.

- [ ] **Step 3: Add responsive CSS**

At widths below the existing mobile breakpoint, stack the lifecycle and continuity columns vertically, preserve reading order, and ensure no fixed width exceeds the article container.

- [ ] **Step 4: Add visual E2E assertions**

Assert each visual is visible on its owning chapter and contains its stage labels. At `390 × 844`, assert `documentElement.scrollWidth === clientWidth` on Chapters 03–05.

- [ ] **Step 5: Run type and E2E checks**

Run:

```bash
pnpm typecheck
pnpm playwright test tests/e2e/book.spec.ts
```

Expected: PASS.

### Task 8: Editorial, source, and production verification

**Files:**

- Modify as findings require: `src/content/book/chapters/00.ts` through `05.ts`
- Modify as findings require: `tests/unit/book-content.test.ts`
- Modify as findings require: `tests/e2e/book.spec.ts`

- [ ] **Step 1: Run the misconception scan**

Run:

```bash
rg -n "SSE 断开就|present_files.*检查文件存在|Memory.*每次模型调用前|Subagent.*子 Thread|release.*销毁|graph.*代表 Run 成功|只有 DeerFlow" src/content/book/chapters
```

Expected: no misleading affirmative claims. If a phrase appears in a correction, rewrite it as a direct positive boundary rather than keeping a straw-man sentence.

- [ ] **Step 2: Run the full automated suite**

Run:

```bash
DEERFLOW_SOURCE_ROOT=/private/tmp/deerflow-source-a94b.ktA3ZM pnpm test
pnpm typecheck
pnpm format
pnpm build
pnpm playwright test
```

Expected: all commands exit 0.

- [ ] **Step 3: Perform desktop and mobile browser review**

Review `/`, `/chapter/00` through `/chapter/05`, and `/en/chapter/00` through `/en/chapter/05` at desktop and `390 × 844`. Verify:

- chapter count and previous/next navigation;
- table-of-contents nesting and active anchors;
- source links point to `a94b2d8`;
- code cards do not clip;
- diagrams remain readable without horizontal page overflow;
- Chinese and English metadata do not promise different chapter structures.

- [ ] **Step 4: Run two-stage multi-agent review**

Dispatch one reviewer for source truth and one for teaching/narrative. Source review must return only factual mismatches with file/section evidence; narrative review must return overload, duplication, and interview-transfer findings. Fix all P0/P1 findings and either fix or explicitly document any accepted P2 tradeoff.

- [ ] **Step 5: Inspect the final diff**

Run:

```bash
git diff --check
git status --short
git diff --stat
```

Expected: only the book site, tests, design, and plan files are changed; no DeerFlow source tree files are modified.
