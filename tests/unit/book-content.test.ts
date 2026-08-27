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
      ...Object.values(
        (
          section as typeof section & {
            sourceBridge?: { setup: string; takeaway: string };
          }
        ).sourceBridge ?? {},
      ),
      ...(section.bullets ?? []),
      section.note ?? "",
    ]),
  ].join("\n");
}

describe("standalone DeerFlow Book content", () => {
  test("places seven relationship-specific diagrams beside the relevant explanation", () => {
    const expected = {
      "01": "system",
      "02": "run-sequence",
      "03": "agent-loop",
      "04": "middleware",
      "06": "memory",
      "09": "filesystem",
      "10": "runtime-facts",
    } as const;

    for (const [slug, kind] of Object.entries(expected)) {
      const visuals = getChapter(slug)?.sections.flatMap((section) =>
        section.visual ? [section.visual] : [],
      );
      expect(visuals).toHaveLength(1);
      expect(visuals?.[0]?.kind).toBe(kind);
      expect(visuals?.[0]?.title.trim()).not.toBe("");
      expect(visuals?.[0]?.caption.trim()).not.toBe("");
    }
  });

  test("uses one honest teaching command as the spine of all ten chapters", () => {
    const expectedCommand =
      'deerflow --thread sales-review --mode ultra --file sales-notes.pdf "分析销售下滑并生成 sales-review.md"';

    for (const chapter of chapters) {
      expect(chapter.commandTrace.command).toBe(expectedCommand);
      expect(chapter.commandTrace.focus.trim()).not.toBe("");
      expect(chapter.commandTrace.landing.trim()).not.toBe("");
      expect(chapter.commandTrace.disclaimer).toContain("教学");
      expect(chapter.commandTrace.disclaimer).toContain("CLI");
    }

    expect(new Set(chapters.map((chapter) => chapter.commandTrace.focus)).size).toBe(10);
    expect(chapterCopy("01")).toContain("thread.submit");
    expect(chapterCopy("01")).toContain("/runs/stream");
    expect(chapterCopy("01")).toContain("start_run");
    expect(chapterCopy("01")).toContain("run_agent");
    expect(chapterCopy("01")).toContain("agent.astream");
  });

  test("contains ten complete ordered chapters", () => {
    expect(chapters.map((chapter) => chapter.slug)).toEqual([
      "01",
      "02",
      "03",
      "04",
      "05",
      "06",
      "07",
      "08",
      "09",
      "10",
    ]);
    const hanCounts = Object.fromEntries(
      chapters.map((chapter) => [
        chapter.slug,
        chapterCopy(chapter.slug).match(/[\u3400-\u9fff]/g)?.length ?? 0,
      ]),
    );
    expect(
      Object.entries(hanCounts).filter(([, count]) => count < 2000),
      `every chapter should contain at least 2,000 Han characters; actual counts: ${JSON.stringify(hanCounts)}`,
    ).toEqual([]);

    for (const chapter of chapters) {
      const copy = chapterCopy(chapter.slug);
      expect(chapter.sections.length).toBeGreaterThanOrEqual(4);
      expect(chapter.snippets.length).toBeGreaterThanOrEqual(4);
      expect(chapter.snippets.length).toBeLessThanOrEqual(5);
      expect(chapter.sections.filter((section) => section.snippetId).length).toBeGreaterThanOrEqual(
        4,
      );
      expect(chapter.diagram.steps).toHaveLength(4);
      expect(chapter.diagram.title.trim()).not.toBe("");
      expect(chapter.diagram.caption.trim()).not.toBe("");
      for (const step of chapter.diagram.steps) {
        expect(step.label.trim()).not.toBe("");
        expect(step.detail.trim()).not.toBe("");
      }
      expect(chapter.map).toHaveLength(4);
      expect(chapter.englishMap).toHaveLength(4);
    }
    expect(getChapter("99")).toBeUndefined();
  });

  test("marks a restrained set of exact key phrases in every chapter", () => {
    for (const chapter of chapters) {
      const highlights = chapter.sections.flatMap((section) => {
        const phrases = (section as typeof section & { highlights?: string[] }).highlights ?? [];
        const copy = [
          ...section.paragraphs,
          ...(section.sourceBridge ? Object.values(section.sourceBridge) : []),
        ].join("\n");

        for (const phrase of phrases) {
          expect(phrase.trim()).toBe(phrase);
          expect(phrase.length).toBeGreaterThanOrEqual(8);
          expect(copy.split(phrase), `${chapter.slug}:${section.id}:${phrase}`).toHaveLength(2);
        }
        return phrases;
      });

      expect(highlights.length, `chapter ${chapter.slug}`).toBeGreaterThanOrEqual(1);
      expect(highlights.length, `chapter ${chapter.slug}`).toBeLessThanOrEqual(3);
    }
  });

  test("connects every source excerpt to a question, exact observations, and a conclusion", () => {
    const snippets = chapters.flatMap((chapter) => chapter.snippets);
    expect(snippets).toHaveLength(45);

    for (const snippet of snippets) {
      const guide = (
        snippet as typeof snippet & {
          guide?: {
            question: string;
            focus: Array<{ needle: string; explanation: string }>;
            conclusion: string;
          };
        }
      ).guide;

      expect(guide, snippet.id).toBeDefined();
      expect(guide?.question.endsWith("？"), snippet.id).toBe(true);
      expect(guide?.conclusion.length, snippet.id).toBeGreaterThanOrEqual(16);
      expect(guide?.focus.length, snippet.id).toBeGreaterThanOrEqual(1);
      expect(guide?.focus.length, snippet.id).toBeLessThanOrEqual(3);

      for (const item of guide?.focus ?? []) {
        expect(item.needle, snippet.id).not.toContain("\n");
        expect(snippet.code.split(item.needle), snippet.id).toHaveLength(2);
        expect(item.explanation.length, snippet.id).toBeGreaterThanOrEqual(12);
      }
    }
  });

  test("wraps all 45 source excerpts in explicit narrative bridges", () => {
    const sourceSections = chapters.flatMap((chapter) =>
      chapter.sections.filter((section) => section.snippetId),
    );

    expect(sourceSections).toHaveLength(45);
    for (const section of sourceSections) {
      const sourceSection = section as typeof section & {
        snippetAfterParagraph?: number;
        sourceBridge?: { setup: string; takeaway: string };
      };

      expect(sourceSection.snippetAfterParagraph, section.id).toBeGreaterThanOrEqual(0);
      expect(sourceSection.snippetAfterParagraph, section.id).toBeLessThanOrEqual(
        section.paragraphs.length,
      );
      expect(sourceSection.sourceBridge?.setup.length, section.id).toBeGreaterThanOrEqual(24);
      expect(sourceSection.sourceBridge?.takeaway.length, section.id).toBeGreaterThanOrEqual(24);
    }
  });

  test("grounds every source takeaway in a visible code fact", () => {
    const bridges: string[] = [];
    const ungrounded: string[] = [];

    for (const chapter of chapters) {
      for (const section of chapter.sections) {
        if (!section.snippetId) continue;

        const snippet = chapter.snippets.find((candidate) => candidate.id === section.snippetId);
        expect(snippet, `${chapter.slug}:${section.id}`).toBeDefined();

        const visibleIdentifiers = new Set(
          snippet?.code.match(/\b[A-Za-z_][A-Za-z0-9_]{3,}\b/g) ?? [],
        );
        const groundedIdentifiers = [...visibleIdentifiers].filter((identifier) =>
          section.sourceBridge.takeaway.includes(identifier),
        );

        if (groundedIdentifiers.length === 0) ungrounded.push(`${chapter.slug}:${section.id}`);
        bridges.push(section.sourceBridge.setup, section.sourceBridge.takeaway);
      }
    }

    expect(ungrounded, "takeaways without a visible code identifier").toEqual([]);
    expect(new Set(bridges).size).toBe(bridges.length);
  });

  test("declares exact inline-code terms for every chapter", () => {
    for (const chapter of chapters) {
      const terms = (chapter as typeof chapter & { proseTerms?: string[] }).proseTerms ?? [];
      const copy = chapter.sections
        .flatMap((section) => [
          ...section.paragraphs,
          ...(section.sourceBridge ? Object.values(section.sourceBridge) : []),
          ...(section.bullets ?? []),
        ])
        .join("\n");

      expect(terms.length, chapter.slug).toBeGreaterThanOrEqual(8);
      expect(new Set(terms).size, chapter.slug).toBe(terms.length);
      for (const term of terms) expect(copy, `${chapter.slug}: ${term}`).toContain(term);
    }
  });

  test("uses a shared example without repeating a generated prose template", () => {
    const bannedPhrases = ["检查你是否真的懂了", "先给答案", "代码卡不是装饰", "一团雾", "魔法般"];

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

  test("uses unique anchors and real DeerFlow source links", () => {
    for (const chapter of chapters) {
      expect(new Set(chapter.sections.map((section) => section.id)).size).toBe(
        chapter.sections.length,
      );
      for (const snippet of chapter.snippets) {
        expect(snippet.sourceUrl).toMatch(
          /^https:\/\/github\.com\/bytedance\/deer-flow\/blob\/a94b2d88973d9b16ca1e562061fbb7e38c957820\//,
        );
        expect(snippet.code).not.toMatch(/(^|\n)\s*\.\.\.\s*(\n|$)/);
        expect(chapter.sections.some((section) => section.snippetId === snippet.id)).toBe(true);
      }
    }
  });

  test("teaches middleware as the ordered control layer instead of a name list", () => {
    const copy = chapterCopy("04");

    expect(copy).toContain("Middleware");
    expect(copy).toContain("after_model");
    expect(copy).toContain("逆序");
    expect(copy).toContain("ClarificationMiddleware");
    expect(copy).toContain("sales-notes.pdf");
    expect(copy).toContain("sales-review.md");
  });

  test("teaches memory paths and the exact OpenViking boundary", () => {
    const copy = chapterCopy("06");

    expect(copy).toContain("DeerMem");
    expect(copy).toContain("OpenViking");
    expect(copy).toContain("memory.mode: middleware");
    expect(copy).toContain("OpenViking MCP");
    expect(copy).toContain("add_nowait");
    expect(copy).toContain("fail_open");
    expect(copy).toContain("sales-notes.pdf");
    expect(copy).toContain("sales-review.md");
  });

  test("distinguishes implemented runtime behavior from compatibility stubs", () => {
    expect(chapterCopy("01")).not.toContain("拒绝、回滚、打断或排队");
    expect(chapterCopy("02")).not.toContain("enqueue 会把 Run 放进队列");
    expect(chapterCopy("02")).not.toContain("after_seconds 已接入延迟队列");
    expect(chapterCopy("02")).not.toContain("on_completion 已接入结束回调");
    expect(chapterCopy("02")).toContain("enqueue");
    expect(chapterCopy("02")).toContain("422");
    expect(chapterCopy("02")).toContain("checkpoint_id");
    expect(chapterCopy("02")).toContain("线性化");
    expect(chapterCopy("02")).toContain("after_seconds");
    expect(chapterCopy("02")).toContain("只能是 None");
    expect(chapterCopy("02")).toContain("stream_subgraphs");
    expect(chapterCopy("02")).toContain("interrupt_before");
    expect(chapterCopy("02")).toContain("checkpoint 会先被校验确实属于当前 thread");
    expect(chapterCopy("02")).not.toContain("metadata 留在 Run 管理侧");
    expect(chapterCopy("02")).toContain("RunnableConfig.metadata");
    expect(chapterCopy("05")).not.toContain("每轮重新计算");
    expect(chapterCopy("05")).toContain("首次会话");
    expect(chapterCopy("10")).not.toContain("StreamBridge 可以是内存或 Redis");
    expect(chapterCopy("10")).not.toContain("Redis stream bridge planned for Phase 2");
    expect(chapterCopy("10")).not.toContain("peer 会从 checkpoint 自动续跑");
    expect(chapterCopy("10")).not.toContain("比较事件 seq 与前端 Last-Event-ID");
    expect(chapterCopy("10")).toContain("两套独立游标");
    expect(chapterCopy("10")).toContain("RedisStreamBridge");
    expect(chapterCopy("10")).toContain("StreamGap");
    expect(chapterCopy("10")).toContain("owner_worker_id");
    expect(chapterCopy("10")).toContain("claim_for_takeover");
    expect(chapterCopy("10")).toContain("reconcile_orphaned_inflight_runs");
  });
});
