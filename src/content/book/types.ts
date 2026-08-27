export type BookSnippet = {
  id: string;
  language: string;
  label: string;
  sourceUrl: string;
  code: string;
};

export type HighlightedSnippetMap = Record<string, string>;

export type BookCommandTrace = {
  command: string;
  focus: string;
  landing: string;
  disclaimer: string;
};

export type BookDiagram = {
  title: string;
  caption: string;
  kind: "flow" | "loop" | "layers";
  steps: [
    { label: string; detail: string },
    { label: string; detail: string },
    { label: string; detail: string },
    { label: string; detail: string },
  ];
};

export type BookSection = {
  id: string;
  title: string;
  eyebrow?: string;
  paragraphs: string[];
  bullets?: string[];
  snippetId?: string;
  note?: string;
};

export type BookChapter = {
  slug: string;
  title: string;
  subtitle: string;
  dek: string;
  englishTitle: string;
  englishSummary: string;
  commandTrace: BookCommandTrace;
  diagram: BookDiagram;
  map: string[];
  englishMap: string[];
  snippets: BookSnippet[];
  sections: BookSection[];
};
