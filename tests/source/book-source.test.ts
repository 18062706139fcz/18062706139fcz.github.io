import { execFileSync } from "node:child_process";

import { describe, expect, test } from "vitest";

import { chapters } from "@/content/book/chapters";

const commit = "8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4";
const sourceRoot = process.env.DEERFLOW_SOURCE_ROOT;
const describeWithSource = sourceRoot ? describe : describe.skip;

function normalizedLines(value: string) {
  const lines = value.replaceAll("\r\n", "\n").split("\n");
  while (lines[0]?.trim() === "") lines.shift();
  while (lines.at(-1)?.trim() === "") lines.pop();

  const indentation = lines
    .filter((line) => line.trim() !== "")
    .map((line) => line.match(/^\s*/)?.[0].length ?? 0);
  const commonIndent = indentation.length > 0 ? Math.min(...indentation) : 0;

  return lines.map((line) => line.slice(commonIndent).trimEnd());
}

function sourcePath(sourceUrl: string) {
  const marker = `/blob/${commit}/`;
  const index = sourceUrl.indexOf(marker);
  if (index === -1) throw new Error(`Source URL is not pinned to ${commit}: ${sourceUrl}`);
  return sourceUrl.slice(index + marker.length);
}

describeWithSource("DeerFlow Book source evidence", () => {
  test("uses a repository that contains the pinned commit", () => {
    expect(sourceRoot).toBeTruthy();
    expect(() =>
      execFileSync("git", ["cat-file", "-e", `${commit}^{commit}`], {
        cwd: sourceRoot,
        stdio: "pipe",
      }),
    ).not.toThrow();
  });

  test("matches every displayed snippet to one contiguous source fragment", () => {
    expect(sourceRoot).toBeTruthy();

    const mismatches: string[] = [];
    for (const chapter of chapters) {
      for (const snippet of chapter.snippets) {
        const path = sourcePath(snippet.sourceUrl);
        const source = execFileSync("git", ["show", `${commit}:${path}`], {
          cwd: sourceRoot,
          encoding: "utf8",
        });
        const snippetLines = normalizedLines(snippet.code);
        const sourceLines = source.replaceAll("\r\n", "\n").split("\n");
        const found = sourceLines.some((_, index) => {
          const window = sourceLines.slice(index, index + snippetLines.length).join("\n");
          return normalizedLines(window).join("\n") === snippetLines.join("\n");
        });

        if (!found) mismatches.push(`${chapter.slug}/${snippet.id} -> ${path}`);
      }
    }

    expect(mismatches, `Non-contiguous or rewritten snippets:\n${mismatches.join("\n")}`).toEqual(
      [],
    );
  });
});
