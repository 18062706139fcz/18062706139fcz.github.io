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

describe("three-chapter DeerFlow Book content", () => {
  test("contains only the reading map, mental model, and end-to-end trace", () => {
    expect(chapters.map((chapter) => chapter.slug)).toEqual(["00", "01", "02"]);
    expect(getChapter("03")).toBeUndefined();

    const minimumHanCharacters = { "00": 500, "01": 2500, "02": 2900 } as const;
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

    expect(sourceSections.length).toBeGreaterThanOrEqual(17);
    expect(sourceSections.length).toBeLessThanOrEqual(25);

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

  test("keeps subsystem details inside the single task trace", () => {
    const trace = chapterCopy("02");
    for (const concept of [
      "Middleware",
      "Memory",
      "OpenViking",
      "Sub-agent",
      "Sandbox",
      "present_files",
      "Artifact",
      "Checkpoint",
      "RunEventStore",
      "StreamBridge",
    ]) {
      expect(trace, concept).toContain(concept);
    }

    expect(trace).toContain("thread.submit");
    expect(trace).toContain("start_run");
    expect(trace).toContain("run_agent");
    expect(trace).toContain("agent.astream");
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
        "Sandbox 把文件操作关进明确边界",
        "Artifact 只交付 Agent 明确选中的文件",
      ]),
    );
  });

  test("orders the end-to-end chapter by runtime progression", () => {
    const chapter = getChapter("02")!;
    const orderedSectionIds = [
      "submit-input",
      "gateway-admits-run",
      "worker-enters-harness",
      "agent-stream-loop",
      "write-and-present",
      "worker-settles-run",
    ];
    const positions = orderedSectionIds.map((sectionId) =>
      chapter.sections.findIndex((section) => section.id === sectionId),
    );

    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((left, right) => left - right));
  });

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
      "discover-converted-notes",
      "read-converted-notes",
      "research-and-synthesize",
      "write-and-present",
      "conditional-runtime-mechanisms",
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
      "_get_runtime_config(...)",
      "create_agent(...)",
      "agent.astream(...)",
      "present_files(...)",
      "set_status_if_not_cancelled(...)",
      "bridge.publish_end(...)",
    ]);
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
      "stream-endpoint",
      "run-agent-call",
      "worker-agent-build",
      "agent-stream",
      "upload-glob-guidance",
      "read-file-text-only",
      "artifact-update",
      "goal-continuation",
      "delivery-verification",
      "delivery-receipt",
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
});
