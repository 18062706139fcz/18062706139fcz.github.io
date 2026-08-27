import { describe, expect, test } from "vitest";

import { highlightCode } from "@/lib/code-highlighter";

describe("code highlighter", () => {
  test("emits diverse dual-theme Python tokens", async () => {
    const html = await highlightCode(
      '@router.post("/runs")\nasync def create_run(request: Request) -> RunResponse:\n    # persist first\n    return await start_run(request)',
      "python",
    );

    const lightColors = html.match(/color:#[0-9A-Fa-f]{6}/g) ?? [];
    const darkColors = html.match(/--shiki-dark:#[0-9A-Fa-f]{6}/g) ?? [];

    expect(html).toContain('class="shiki');
    expect(html).toContain('class="line"');
    expect(new Set(lightColors).size).toBeGreaterThanOrEqual(4);
    expect(new Set(darkColors).size).toBeGreaterThanOrEqual(4);
    expect(html).toMatch(/font-style:italic|--shiki-dark-font-style:italic/);
  });
});
