import { describe, expect, test } from "vitest";

import { chapters, getChapter } from "@/content/book/chapters";

function chapterCopy(slug: string) {
  const chapter = getChapter(slug);
  if (!chapter) return "";

  return [
    chapter.title,
    chapter.subtitle,
    chapter.dek,
    chapter.diagram.title,
    chapter.diagram.caption,
    ...chapter.diagram.steps.flatMap((step) => [step.label, step.detail]),
    ...chapter.map,
    ...chapter.sections.flatMap((section) => [
      section.title,
      section.eyebrow ?? "",
      ...section.paragraphs,
      ...(section.bullets ?? []),
      section.note ?? "",
    ]),
  ].join("\n");
}

describe("six-chapter DeerFlow Book content", () => {
  test("contains the six-part runtime learning path", () => {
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

    const minimumHanCharacters = {
      "00": 550,
      "01": 1800,
      "02": 3300,
      "03": 2800,
      "04": 3200,
      "05": 3200,
    } as const;
    for (const chapter of chapters) {
      const hanCount = chapterCopy(chapter.slug).match(/[\u3400-\u9fff]/g)?.length ?? 0;
      expect(hanCount, `chapter ${chapter.slug}`).toBeGreaterThanOrEqual(
        minimumHanCharacters[chapter.slug as keyof typeof minimumHanCharacters],
      );
      expect(chapter.sections.length, `chapter ${chapter.slug}`).toBeGreaterThanOrEqual(3);
      expect(chapter.diagram.steps).toHaveLength(4);
      expect(chapter.map).toHaveLength(4);
      expect(chapter.englishMap).toHaveLength(4);
    }
  });

  test("uses one honest teaching command without pretending it is a released CLI", () => {
    const expectedCommand =
      'deerflow --thread sales-review --mode ultra --file sales-notes.pdf "分析销售下滑并生成 sales-review.md"';

    for (const chapter of chapters) {
      expect(chapter.commandTrace.command).toBe(expectedCommand);
      expect(chapter.commandTrace.focus.trim()).not.toBe("");
      expect(chapter.commandTrace.landing.trim()).not.toBe("");
      expect(chapter.commandTrace.disclaimer).toContain("教学");
      expect(chapter.commandTrace.disclaimer).toContain("CLI");
      expect(chapterCopy(chapter.slug)).toContain("sales-notes.pdf");
      expect(chapterCopy(chapter.slug)).toContain("sales-review.md");
    }
  });

  test("uses plain source evidence embedded between ordinary paragraphs", () => {
    const sourceSections = chapters.flatMap((chapter) =>
      chapter.sections.flatMap((section) => (section.snippetId ? [{ chapter, section }] : [])),
    );

    expect(sourceSections.length).toBeGreaterThanOrEqual(29);

    for (const { chapter, section } of sourceSections) {
      const snippet = chapter.snippets.find((candidate) => candidate.id === section.snippetId);
      expect(snippet, `${chapter.slug}:${section.id}`).toBeDefined();
      expect("guide" in snippet!, snippet?.id).toBe(false);
      expect("sourceBridge" in section, section.id).toBe(false);
      expect(section.snippetAfterParagraph, section.id).toBeGreaterThan(0);
      expect(section.snippetAfterParagraph, section.id).toBeLessThan(section.paragraphs.length);

      const proseAfterSource = section.paragraphs.slice(section.snippetAfterParagraph).join("\n");
      const visibleIdentifiers = new Set(
        snippet?.code.match(/\b[A-Za-z_][A-Za-z0-9_]{3,}\b/g) ?? [],
      );
      expect(
        [...visibleIdentifiers].some((identifier) => proseAfterSource.includes(identifier)),
        `${chapter.slug}:${section.id} prose after source should interpret a visible identifier`,
      ).toBe(true);
    }
  });

  test("assigns each runtime concept to its owning chapter", () => {
    const runChapter = getChapter("02")!;
    const runCopy = chapterCopy("02");

    expect.soft(runCopy, "Chapter 02 explains run ownership").toMatch(/\b(?:owner|ownership)\b/i);
    expect.soft(runCopy, "Chapter 02 explains the owner lease").toMatch(/\blease\b/i);
    expect.soft(runCopy, "Chapter 02 explains terminal fencing").toMatch(/\bfencing\b/i);
    for (const snippetId of ["run-admission-owner", "terminal-owner-fence"]) {
      expect
        .soft(
          runChapter.snippets.some((snippet) => snippet.id === snippetId),
          `Chapter 02 source excerpt ${snippetId}`,
        )
        .toBe(true);
      expect
        .soft(
          runChapter.sections.some((section) => section.snippetId === snippetId),
          `Chapter 02 section backed by ${snippetId}`,
        )
        .toBe(true);
    }
    expect.soft(runCopy).toContain("run.delivery");
    expect.soft(chapterCopy("03")).toMatch(/assemble_lead_agent/);
    expect.soft(chapterCopy("03")).toMatch(/ordered middleware|有序.*Middleware/i);
    expect.soft(chapterCopy("04")).toMatch(/tool_search/);
    expect.soft(chapterCopy("04")).toMatch(/Subagent|Sub-agent/);
    expect.soft(chapterCopy("05")).toMatch(/Checkpoint/);
    expect.soft(chapterCopy("05")).toMatch(/Summary|summary_text/);
    expect.soft(chapterCopy("05")).toMatch(/Memory/);
    expect.soft(chapterCopy("05")).toMatch(/RunEventStore/);
    expect.soft(chapterCopy("05")).toMatch(/StreamBridge/);
  });

  test("names Chapter 01 transitions directly instead of asking readers to decode upgrades", () => {
    const chapter = getChapter("01")!;
    const titles = chapter.sections.map((section) => section.title);

    expect(titles.join("\n")).not.toMatch(/第[一二三四五六七八九十]+次升级/);
    expect(titles).toEqual(
      expect.arrayContaining([
        "从一次模型调用到 Agent 循环",
        "长任务为什么需要一条 Run",
        "ThreadState 把任务进度放在一个地方",
        "三道边界把决定、执行与交付分开",
        "四类运行信息分别回答什么问题",
      ]),
    );
  });

  test("orders Chapter 02 around six stages without freezing every section", () => {
    const chapter = getChapter("02")!;
    const stageSectionIds = [
      ["execution-contract", "submit-input"],
      ["history-checkpoint-preparation"],
      ["gateway-admits-run", "run-owner-lease"],
      ["worker-starts-run", "agent-factory-builds-graph"],
      ["agent-stream-loop"],
      ["worker-settles-run", "settlement-end"],
    ];
    const positions = stageSectionIds
      .flat()
      .map((sectionId) => chapter.sections.findIndex((section) => section.id === sectionId));

    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((left, right) => left - right));
  });

  test("keeps Chapter 02 boundary sections and core call stack", () => {
    const chapter = getChapter("02")!;

    expect(chapter.sections.map((section) => section.id)).toEqual(
      expect.arrayContaining([
        "history-checkpoint-preparation",
        "run-owner-lease",
        "worker-starts-run",
        "runtime-crossroads",
        "receipt-before-terminal",
        "terminal-owner-fence",
        "settlement-end",
      ]),
    );

    expect(chapter.coreCallStack?.map((node) => node.call)).toEqual([
      "thread.submit(...)",
      "start_run(...)",
      "create_or_reject(...)",
      "asyncio.create_task(worker)",
      "run_agent(...)",
      "agent_factory(...)",
      "_get_runtime_config(...)",
      "create_agent(...)",
      "agent.astream(...)",
      "present_files(...)",
      "set_status_if_not_cancelled(...)",
      "bridge.publish_end(...)",
    ]);
  });

  test("builds Chapter 03 around assembly and non-commutative middleware order", () => {
    const chapter = getChapter("03")!;
    const copy = chapterCopy("03");

    expect(chapter.sections.map((section) => section.id)).toEqual([
      "assembly-question",
      "per-run-identity",
      "tool-catalog-and-auth",
      "ordered-policy-stack",
      "order-changes-semantics",
      "extension-placement-aside",
      "middleware-interview-answer",
    ]);
    expect(chapter.snippets.map((snippet) => snippet.id)).toEqual([
      "assemble-lead-agent",
      "lead-agent-components",
      "middleware-base-stack",
      "middleware-order-assertion",
      "extension-placement",
      "middleware-lead-stack",
    ]);
    expect(copy).toMatch(/第一项.*外层|first.*outermost/i);
    expect(copy).toMatch(/after_model.*逆序|reverse.*after_model/i);
    expect(copy).toMatch(/ToolReceiptMiddleware[\s\S]*短路/);
    expect(copy).toMatch(/ToolProgressMiddleware[\s\S]*ToolErrorHandlingMiddleware/);
    expect(copy).toContain("assert_ordering");
  });

  test("moves Chapter 04 through one capability lifecycle", () => {
    const chapter = getChapter("04")!;
    const copy = chapterCopy("04");

    expect(chapter.sections.map((section) => section.id)).toEqual([
      "ability-lifecycle",
      "available-and-authorized",
      "visible-and-activated",
      "skill-policy-runtime",
      "executed-in-sandbox",
      "delegation-decision",
      "subagent-boundary",
      "returned-versus-delivered",
      "trust-levels-aside",
      "capability-interview-answer",
    ]);
    expect(chapter.snippets.map((snippet) => snippet.id)).toEqual([
      "available-tool-deduplication",
      "tool-search-promotion",
      "skill-policy-both-boundaries",
      "sandbox-state-update",
      "subagent-no-recursion",
      "subagent-one-shot-graph",
      "artifact-update",
    ]);
    for (const stage of ["Available", "Authorized", "Visible", "Executed", "Returned", "Delivered"])
      expect(copy, stage).toContain(stage);
    expect(copy).toMatch(/enabled Skill.*不等于.*activated Skill/is);
    expect(copy).toMatch(/release.*不等于.*销毁 Sandbox/is);
    expect(copy).toMatch(/Subagent.*checkpointer=False/is);
    expect(copy).toMatch(/present_files[\s\S]*不.*RunStatus\.success/);
  });

  test("separates the four kinds of continuity in Chapter 05", () => {
    const chapter = getChapter("05")!;
    const copy = chapterCopy("05");

    expect(chapter.sections.map((section) => section.id)).toEqual([
      "four-continuities",
      "thread-state-invariants",
      "checkpoint-recovery",
      "summary-and-durable-context",
      "memory-across-threads",
      "memory-failure-semantics",
      "memory-failure-semantics-queue",
      "stream-reconnect",
      "event-audit",
      "continuity-matrix",
      "continuity-interview-answer",
    ]);
    expect(chapter.snippets.map((snippet) => snippet.id)).toEqual([
      "thread-state-sandbox-reducer",
      "checkpoint-state-accessor",
      "summary-commit-order",
      "dynamic-context-before-agent",
      "memory-after-agent",
      "memory-queue-backpressure",
      "stream-gap-recovery",
      "run-journal-flush",
    ]);
    for (const continuity of ["继续执行", "继续对话", "断线重连", "审计"])
      expect(copy, continuity).toContain(continuity);
    expect(copy).toMatch(/Memory.*before_agent/is);
    expect(copy).toMatch(
      /aadd.*(?:等待|await|异步边界)[\s\S]*(?:落盘|持久化).*(?:不等于|不代表|不保证)/is,
    );
    expect(copy).toMatch(/StreamBridge.*(?:不是|不等于|不负责).*(?:Checkpoint|持久)/is);
    expect(copy).toMatch(/MemoryRunStore.*(?:进程内|process-local)/is);
  });

  test("states Chapter 02 deployment and delivery conditions", () => {
    const chapter = getChapter("02")!;
    const copy = chapterCopy("02");

    for (const snippetId of [
      "upload-conversion",
      "upload-glob-guidance",
      "read-file-text-only",
      "goal-continuation",
      "delivery-verification",
      "delivery-receipt",
      "stream-end",
    ]) {
      expect(
        chapter.snippets.some((snippet) => snippet.id === snippetId),
        snippetId,
      ).toBe(true);
    }

    expect(copy).toContain("uploads.auto_convert_documents");
    expect(copy).toContain("/mnt/user-data/uploads/sales-notes.md");
    expect(copy).toContain("markdown_virtual_path");
    expect(copy).toContain("glob(pattern='**/*.md'");
    expect(copy).toContain("RunStore");
    expect(copy).toContain("RunJournal");
    expect(copy).toContain("run.delivery");
    expect(copy).toContain("bridge.publish_end");
    expect(copy).toContain("_prepare_goal_continuation_input");
    expect(copy).toContain("idempotency");
    expect(copy).toContain("before_agent");

    expect(copy).not.toContain("read_file 读取 sales-notes.pdf");
    expect(copy).not.toContain("只有 durable admission");
    expect(copy).not.toContain("检查文件是否位于允许目录");
    expect(copy).not.toContain("Memory 在模型调用前取回");
    expect(copy).not.toContain("主链 01 / 07");

    const submitSnippet = chapter.snippets.find((snippet) => snippet.id === "thread-submit")!;
    expect(submitSnippet.code).toContain("path: info.virtual_path");
    expect(submitSnippet.code).not.toContain("markdown_virtual_path");
  });

  test("anchors Chapter 02 in the real core source call chain", () => {
    const chapter = getChapter("02")!;
    const expectedCoreSnippets = [
      "upload-conversion",
      "thread-submit",
      "start-run-worker",
      "run-admission-owner",
      "stream-endpoint",
      "run-agent-call",
      "run-try-start",
      "worker-agent-build",
      "agent-stream",
      "upload-glob-guidance",
      "read-file-text-only",
      "artifact-update",
      "goal-continuation",
      "delivery-verification",
      "delivery-receipt",
      "terminal-owner-fence",
      "stream-end",
    ];
    const positions = expectedCoreSnippets.map((snippetId) =>
      chapter.sections.findIndex((section) => section.snippetId === snippetId),
    );

    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((left, right) => left - right));

    const flowChapter = chapter as typeof chapter & {
      coreCallStack?: Array<{ call: string; file: string; sectionId: string }>;
    };
    expect(flowChapter.coreCallStack?.every((node) => node.file.includes("/"))).toBe(true);

    for (const section of chapter.sections) {
      const flowSection = section as typeof section & { flow?: { kind: string; call: string } };
      expect(flowSection.flow, section.id).toBeDefined();
      expect(["core", "inside", "branch", "recap"], section.id).toContain(flowSection.flow?.kind);
      expect(flowSection.flow?.call.trim(), section.id).not.toBe("");
    }
  });

  test("uses restrained highlights, inline-code terms, and nested detail sections", () => {
    expect(
      chapters.some((chapter) =>
        chapter.sections.some(
          (section) => (section as typeof section & { level?: 2 | 3 }).level === 3,
        ),
      ),
    ).toBe(true);
    expect(
      chapters.some((chapter) =>
        chapter.sections.some((section) => (section as typeof section & { aside?: boolean }).aside),
      ),
    ).toBe(true);

    for (const chapter of chapters) {
      const copy = chapterCopy(chapter.slug);
      const highlights = chapter.sections.flatMap((section) => section.highlights ?? []);
      expect(highlights.length, chapter.slug).toBeGreaterThanOrEqual(1);
      expect(highlights.length, chapter.slug).toBeLessThanOrEqual(3);
      for (const phrase of highlights) expect(copy.split(phrase), phrase).toHaveLength(2);

      expect(new Set(chapter.proseTerms).size).toBe(chapter.proseTerms.length);
      for (const term of chapter.proseTerms)
        expect(copy, `${chapter.slug}:${term}`).toContain(term);
    }
  });

  test("links every excerpt to the pinned DeerFlow source commit", () => {
    for (const chapter of chapters) {
      expect(new Set(chapter.sections.map((section) => section.id)).size).toBe(
        chapter.sections.length,
      );
      expect(new Set(chapter.snippets.map((snippet) => snippet.id)).size).toBe(
        chapter.snippets.length,
      );

      for (const snippet of chapter.snippets) {
        expect(snippet.sourceUrl).toMatch(
          /^https:\/\/github\.com\/bytedance\/deer-flow\/blob\/a94b2d88973d9b16ca1e562061fbb7e38c957820\//,
        );
        expect(snippet.code).not.toMatch(/(^|\n)\s*\.\.\.\s*(\n|$)/);
        expect(chapter.sections.filter((section) => section.snippetId === snippet.id)).toHaveLength(
          1,
        );
      }
    }
  });

  test("does not bring the source-reading quiz template into the new prose", () => {
    const copy = chapters.map((chapter) => chapterCopy(chapter.slug)).join("\n");
    for (const phrase of [
      "SOURCE READING",
      "源码阅读提示",
      "从代码得到",
      "下面的源码回答",
      "查看源码确认",
      "代码卡不是装饰",
    ]) {
      expect(copy).not.toContain(phrase);
    }
  });

  test("uses direct Chinese instead of invented editorial jargon", () => {
    const copy = chapters.map((chapter) => chapterCopy(chapter.slug)).join("\n");

    for (const phrase of [
      "字段袋",
      "一组合并不变量",
      "策略面",
      "构造材料",
      "可检查的因果链",
      "状态演进",
      "投影机制",
      "低权限快照",
      "最终组合点",
      "宿主硬不变量",
      "失败半径",
      "choke point",
      "backend boundary",
      "terminalize",
      "运行信息面",
      "程序性上下文",
      "硬 ordering",
      "硬顺序",
      "失败边界",
      "跨时间承诺",
    ]) {
      expect(copy, phrase).not.toContain(phrase);
    }
  });

  test("states the correct boundaries without misleading runtime guarantees", () => {
    const allCopy = chapters.map((chapter) => chapterCopy(chapter.slug)).join("\n");

    for (const [slug, boundary] of [
      ["02", /(?:SSE.*(?:断开|断线)|(?:断开|断线).*SSE).*(?:不等于|不代表|不会).*(?:取消|终止)/i],
      ["02", /present_files.*(?:登记|声明).*(?:路径|Artifact)/i],
      ["05", /(?:Memory.*before_agent|before_agent.*Memory)/i],
      ["04", /Sub-?agent.*checkpointer\s*=\s*False/i],
      ["04", /release.*(?:不等于|不代表|不保证|不一定|未必).*销毁/is],
      ["02", /graph.*结束.*(?:不等于|不代表).*Run.*(?:成功|success)/i],
    ] as const) {
      expect.soft(chapterCopy(slug), `${slug}:${boundary.source}`).toMatch(boundary);
    }

    for (const falseClaim of [
      /SSE\s*断开(?![^。\n]*(?:不等于|不代表|不会|并不|并非|不是))[^。\n]*(?:会|必然|直接|即(?:会|代表)?|将)[^。\n]*(?:取消|终止)[^。\n]*Run/i,
      /present_files(?![^。\n]*(?:不检查|不验证|不保证|不会|并不|并非|不是))[^。\n]*(?:(?:会|必然|直接|将)[^。\n]*(?:检查|验证)[^。\n]*文件[^。\n]*存在|保证[^。\n]*文件[^。\n]*存在)/i,
      /Memory(?![^。\n]*(?:不会|不在|不等于|不代表|并不|并非|不是))[^。\n]*每次[^。\n]*模型调用[^。\n]*(?:读取|重读|召回)/i,
      /Sub-?agent(?![^。\n]*(?:不是|并非|不等于|不代表))[^。\n]*(?:就是|是|等于|即为)[^。\n]*(?:一条)?(?:子|child)\s*Thread/i,
      /release(?![^。\n]*(?:不会|不等于|不代表|不保证|不一定|未必|并不|并非|不是))[^。\n]*(?:会|必然|直接|即|将)[^。\n]*销毁[^。\n]*Sandbox/i,
      /graph[^。\n]*结束(?![^。\n]*(?:不代表|不等于|并不|并非|不是|不能))[^。\n]*(?:就代表|即代表|代表|意味着|等于|必然|直接)[^。\n]*Run[^。\n]*(?:成功|success)/i,
    ]) {
      expect(allCopy, falseClaim.source).not.toMatch(falseClaim);
    }
  });
});
