export type BookSnippet = {
  id: string;
  language: string;
  label: string;
  sourceUrl: string;
  code: string;
  guide: BookSourceGuide;
};

export type BookSourceFocus = {
  needle: string;
  explanation: string;
};

export type BookSourceGuide = {
  question: string;
  focus: BookSourceFocus[];
  conclusion: string;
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

export type BookSectionVisual = {
  kind:
    | "system"
    | "run-sequence"
    | "agent-loop"
    | "middleware"
    | "memory"
    | "filesystem"
    | "runtime-facts";
  title: string;
  caption: string;
};

export type BookSection = {
  id: string;
  title: string;
  eyebrow?: string;
  paragraphs: string[];
  highlights?: string[];
  bullets?: string[];
  snippetId?: string;
  snippetAfterParagraph?: number;
  note?: string;
  visual?: BookSectionVisual;
  visualAfterSnippet?: boolean;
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
  proseTerms: string[];
  snippets: BookSnippet[];
  sections: BookSection[];
};
