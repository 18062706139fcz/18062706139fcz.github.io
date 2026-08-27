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

describe("standalone DeerFlow Book content", () => {
  test("contains eight complete ordered chapters", () => {
    expect(chapters.map((chapter) => chapter.slug)).toEqual([
      "01",
      "02",
      "03",
      "04",
      "05",
      "06",
      "07",
      "08",
    ]);
    const hanCounts = Object.fromEntries(
      chapters.map((chapter) => [
        chapter.slug,
        chapterCopy(chapter.slug).match(/[\u3400-\u9fff]/g)?.length ?? 0,
      ]),
    );
    expect(
      Object.entries(hanCounts).filter(([, count]) => count < 2500),
      `every chapter should contain at least 2,500 Han characters; actual counts: ${JSON.stringify(hanCounts)}`,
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

  test("uses one teaching task and a complete reader-first teaching sequence", () => {
    for (const chapter of chapters) {
      const copy = chapterCopy(chapter.slug);
      const finalSection = chapter.sections.at(-1);

      expect(copy).toContain("sales-notes.pdf");
      expect(copy).toContain("sales-review.md");
      expect(copy).toContain("状态快照");
      expect(copy).toContain("失败现场");
      expect(copy).toContain("如果没有");
      expect(finalSection?.title).toMatch(/检查理解|检查你是否真的懂了/);
      expect(finalSection?.bullets?.length ?? 0).toBeGreaterThanOrEqual(3);
      expect(finalSection?.bullets?.every((question) => question.includes("？"))).toBe(true);
    }
  });

  test("uses unique anchors and real DeerFlow source links", () => {
    for (const chapter of chapters) {
      expect(new Set(chapter.sections.map((section) => section.id)).size).toBe(
        chapter.sections.length,
      );
      for (const snippet of chapter.snippets) {
        expect(snippet.sourceUrl).toMatch(
          /^https:\/\/github\.com\/bytedance\/deer-flow\/blob\/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4\//,
        );
        expect(snippet.code).not.toMatch(/(^|\n)\s*\.\.\.\s*(\n|$)/);
        expect(chapter.sections.some((section) => section.snippetId === snippet.id)).toBe(true);
      }
    }
  });

  test("distinguishes implemented runtime behavior from compatibility stubs", () => {
    expect(chapterCopy("01")).not.toContain("拒绝、回滚、打断或排队");
    expect(chapterCopy("02")).not.toContain("enqueue 会把 Run 放进队列");
    expect(chapterCopy("02")).not.toContain("checkpoint_id 已接入恢复逻辑");
    expect(chapterCopy("02")).not.toContain("after_seconds 已接入延迟队列");
    expect(chapterCopy("02")).not.toContain("on_completion 已接入结束回调");
    expect(chapterCopy("02")).toContain("enqueue");
    expect(chapterCopy("02")).toContain("尚未实现");
    expect(chapterCopy("02")).toContain("stream_subgraphs");
    expect(chapterCopy("02")).toContain("interrupt_before");
    expect(chapterCopy("02")).toContain("当前 start_run 没有把它们接到执行路径");
    expect(chapterCopy("02")).not.toContain("metadata 留在 Run 管理侧");
    expect(chapterCopy("02")).toContain("RunnableConfig.metadata");
    expect(chapterCopy("04")).not.toContain("每轮重新计算");
    expect(chapterCopy("04")).toContain("首次会话");
    expect(chapterCopy("08")).not.toContain("StreamBridge 可以是内存或 Redis");
    expect(chapterCopy("08")).not.toContain("服务端会发出明确的 gap 事件");
    expect(chapterCopy("08")).not.toContain("其他 worker 会接管 task");
    expect(chapterCopy("08")).not.toContain("比较事件 seq 与前端 Last-Event-ID");
    expect(chapterCopy("08")).toContain("两套独立游标");
    expect(chapterCopy("08")).toContain("Redis");
    expect(chapterCopy("08")).toContain("NotImplementedError");
    expect(chapterCopy("08")).toContain("SQLite Gateway 启动");
    expect(chapterCopy("08")).toContain("reconcile_orphaned_inflight_runs");
  });
});
