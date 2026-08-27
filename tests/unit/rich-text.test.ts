import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { RichText } from "@/components/book/rich-text";
import { chapters } from "@/content/book/chapters";

describe("chapter rich text", () => {
  it("keeps emphasis while linking the longest matching source term inline", () => {
    const text = "RunRecord 存在并不等于 Run 一定仍在执行。";
    const html = renderToStaticMarkup(
      createElement(
        "p",
        null,
        createElement(RichText, {
          highlights: ["RunRecord 存在并不等于 Run 一定仍在执行"],
          terms: ["Run", "RunRecord"],
          text,
        }),
      ),
    );

    expect(html).toContain('<mark class="book-key-point">');
    expect(html).toContain('<code class="book-inline-code">RunRecord</code>');
    expect(html).not.toContain('<code class="book-inline-code">Run</code>Record');
    expect(html.replace(/<[^>]+>/g, "")).toBe(text);
  });

  it("recognizes high-confidence code shapes without styling ordinary roles", () => {
    const text =
      "assistant_id 写入 RunnableConfig.metadata，再由 worker 调用 read_file()、agent.astream() 和 /runs/stream，生成 sales-review.md。";
    const html = renderToStaticMarkup(createElement(RichText, { text }));

    expect(html).toContain('<code class="book-inline-code">assistant_id</code>');
    expect(html).toContain('<code class="book-inline-code">RunnableConfig.metadata</code>');
    expect(html).toContain('<code class="book-inline-code">read_file()</code>');
    expect(html).toContain('<code class="book-inline-code">agent.astream()</code>');
    expect(html).toContain('<code class="book-inline-code">/runs/stream</code>');
    expect(html).toContain('<code class="book-inline-code">sales-review.md</code>');
    expect(html).not.toContain('sales-<code class="book-inline-code">review.md</code>');
    expect(html).not.toContain('<code class="book-inline-code">worker</code>');
  });

  it("marks every code entity in the reported chapter paragraph consistently", () => {
    const chapter = chapters.find((item) => item.slug === "02")!;
    const text = chapter.sections
      .flatMap((section) => section.paragraphs)
      .find((paragraph) => paragraph.includes("assistant_id"))!;
    const html = renderToStaticMarkup(createElement(RichText, { terms: chapter.proseTerms, text }));
    const expected = [
      "assistant_id",
      "input",
      "config",
      "context",
      "metadata",
      "checkpoint_id",
      "checkpoint",
      "stream_mode",
      "stream_subgraphs",
      "interrupt_before",
      "interrupt_after",
      "on_disconnect",
      "multitask_strategy",
      "thread",
      "namespace",
      "RunnableConfig",
    ];

    for (const entity of expected) {
      expect(html, entity).toContain(`<code class="book-inline-code">${entity}</code>`);
    }
    expect(html).toContain(
      '<code class="book-inline-code">checkpoint_id</code>/<code class="book-inline-code">checkpoint</code>',
    );
    expect(html).not.toContain('<code class="book-inline-code">/checkpoint</code>');
    expect(html).not.toContain('<code class="book-inline-code">worker</code>');
    expect(html.replace(/<[^>]+>/g, "")).toBe(text);
  });
});
