import type { ReactNode } from "react";

type HighlightedTextProps = {
  text: string;
  highlights?: string[];
};

export function HighlightedText({ text, highlights = [] }: HighlightedTextProps) {
  const ranges = highlights
    .map((phrase) => ({ phrase, start: text.indexOf(phrase) }))
    .filter((range) => range.start >= 0)
    .sort((left, right) => left.start - right.start);

  if (ranges.length === 0) return text;

  const parts: ReactNode[] = [];
  let cursor = 0;

  for (const range of ranges) {
    if (range.start < cursor) continue;
    parts.push(text.slice(cursor, range.start));
    parts.push(
      <mark className="book-key-point" key={`${range.start}-${range.phrase}`}>
        {range.phrase}
      </mark>,
    );
    cursor = range.start + range.phrase.length;
  }

  parts.push(text.slice(cursor));
  return parts;
}
