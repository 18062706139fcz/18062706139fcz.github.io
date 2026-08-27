import { describe, expect, test } from "vitest";

import { chapters, getChapter } from "@/content/book/chapters";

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
    for (const chapter of chapters) {
      const copy = [chapter.dek, ...chapter.sections.flatMap((section) => section.paragraphs)].join(
        "",
      );
      expect(copy.match(/[\u3400-\u9fff]/g)?.length ?? 0).toBeGreaterThanOrEqual(900);
      expect(chapter.sections.length).toBeGreaterThanOrEqual(4);
      expect(chapter.snippets.length).toBeGreaterThanOrEqual(4);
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
    expect(getChapter("04")?.sections.every((section) => section.snippetId)).toBe(true);
    expect(getChapter("02")?.title).toBe("一次任务的全程");
    expect(getChapter("99")).toBeUndefined();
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
});
