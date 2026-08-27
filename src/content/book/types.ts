export type BookSnippet = {
  id: string;
  language: string;
  label: string;
  sourceUrl: string;
  code: string;
};

export type HighlightedSnippetMap = Record<string, string>;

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
  map: string[];
  englishMap: string[];
  snippets: BookSnippet[];
  sections: BookSection[];
};
