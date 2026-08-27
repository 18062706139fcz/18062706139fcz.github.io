import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { RichText } from "@/components/book/rich-text";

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
});
