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

type BookSectionBase = {
  id: string;
  title: string;
  eyebrow?: string;
  paragraphs: string[];
  highlights?: string[];
  bullets?: string[];
  note?: string;
  level?: 2 | 3;
  aside?: boolean;
  visual?: BookSectionVisual;
  visualAfterSnippet?: boolean;
};

export type BookSection =
  | (BookSectionBase & {
      snippetId: string;
      snippetAfterParagraph: number;
    })
  | (BookSectionBase & {
      snippetId?: never;
      snippetAfterParagraph?: never;
    });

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
