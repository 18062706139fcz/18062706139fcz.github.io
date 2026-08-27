import { createHighlighter } from "shiki";

import type { BookChapter, HighlightedSnippetMap } from "@/content/book/types";

const darkTheme = {
  name: "deerflow-book-dark",
  type: "dark" as const,
  colors: {
    "editor.background": "#19191C",
    "editor.foreground": "#E8E8EC",
  },
  settings: [
    { settings: { background: "#19191C", foreground: "#E8E8EC" } },
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { fontStyle: "italic", foreground: "#858791" },
    },
    {
      scope: ["keyword", "storage.type", "storage.modifier", "keyword.control"],
      settings: { foreground: "#93A7FF" },
    },
    {
      scope: ["entity.name.function", "support.function", "meta.function-call"],
      settings: { foreground: "#E8E8EC" },
    },
    {
      scope: ["entity.name.type", "support.type", "support.class", "entity.name.class"],
      settings: { foreground: "#78C8B5" },
    },
    {
      scope: ["string", "punctuation.definition.string"],
      settings: { foreground: "#A9D6AC" },
    },
    {
      scope: ["constant", "constant.numeric", "constant.language"],
      settings: { foreground: "#C3A2F2" },
    },
    {
      scope: ["variable.parameter", "meta.function.parameters", "variable.other"],
      settings: { foreground: "#E0D7C8" },
    },
    {
      scope: ["entity.name.function.decorator", "meta.function.decorator", "punctuation.decorator"],
      settings: { foreground: "#7EA9E8" },
    },
  ],
};

const lightTheme = {
  name: "deerflow-book-light",
  type: "light" as const,
  colors: {
    "editor.background": "#ECE8DD",
    "editor.foreground": "#232923",
  },
  settings: [
    { settings: { background: "#ECE8DD", foreground: "#232923" } },
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { fontStyle: "italic", foreground: "#62665F" },
    },
    {
      scope: ["keyword", "storage.type", "storage.modifier", "keyword.control"],
      settings: { foreground: "#475CB8" },
    },
    {
      scope: ["entity.name.function", "support.function", "meta.function-call"],
      settings: { foreground: "#20302A" },
    },
    {
      scope: ["entity.name.type", "support.type", "support.class", "entity.name.class"],
      settings: { foreground: "#146E64" },
    },
    {
      scope: ["string", "punctuation.definition.string"],
      settings: { foreground: "#3E7142" },
    },
    {
      scope: ["constant", "constant.numeric", "constant.language"],
      settings: { foreground: "#7956A8" },
    },
    {
      scope: ["variable.parameter", "meta.function.parameters", "variable.other"],
      settings: { foreground: "#624D3C" },
    },
    {
      scope: ["entity.name.function.decorator", "meta.function.decorator", "punctuation.decorator"],
      settings: { foreground: "#3D679F" },
    },
  ],
};

const highlighterPromise = createHighlighter({
  langs: ["python", "typescript"],
  themes: [darkTheme, lightTheme],
});

export async function highlightCode(code: string, language: string): Promise<string> {
  const highlighter = await highlighterPromise;
  return highlighter.codeToHtml(code, {
    lang: language === "python" || language === "typescript" ? language : "text",
    themes: {
      light: lightTheme.name,
      dark: darkTheme.name,
    },
    defaultColor: "light",
  });
}

export async function highlightChapterSnippets(
  chapter: BookChapter,
): Promise<HighlightedSnippetMap> {
  const entries = await Promise.all(
    chapter.snippets.map(async (snippet) => [
      snippet.id,
      await highlightCode(snippet.code, snippet.language),
    ]),
  );
  return Object.fromEntries(entries);
}
