import { describe, expect, test } from "vitest";

import { highlightCode } from "@/lib/code-highlighter";

function luminance(hex: string) {
  const channels = hex
    .slice(1)
    .match(/.{2}/g)!
    .map((channel) => Number.parseInt(channel, 16) / 255)
    .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground: string, background: string) {
  const foregroundLuminance = luminance(foreground);
  const backgroundLuminance = luminance(background);
  return (
    (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
    (Math.min(foregroundLuminance, backgroundLuminance) + 0.05)
  );
}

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

  test("keeps every emitted token readable in both themes", async () => {
    const html = await highlightCode(
      '@router.post("/runs")\nasync def create_run(request: Request) -> RunResponse:\n    # persist first\n    retries = 3\n    return await start_run(request)',
      "python",
    );

    const lightColors = [...html.matchAll(/style="([^"]*)"/g)].flatMap(([, style]) => {
      const color = style.match(/(?:^|;)color:(#[0-9A-Fa-f]{6})/);
      return color ? [color[1]] : [];
    });
    const darkColors = [...html.matchAll(/--shiki-dark:(#[0-9A-Fa-f]{6})/g)].map(
      ([, color]) => color,
    );

    for (const color of new Set(lightColors)) {
      expect(contrastRatio(color, "#ECE8DD"), `light token ${color}`).toBeGreaterThanOrEqual(4.5);
    }
    for (const color of new Set(darkColors)) {
      expect(contrastRatio(color, "#19191C"), `dark token ${color}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
