import type { ReactNode } from "react";

type RichTextProps = {
  text: string;
  highlights?: string[];
  terms?: string[];
};

type TextRange = {
  phrase: string;
  start: number;
};

const CODE_SHAPE =
  /(?:(?<![A-Za-z0-9_])\/[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*|[A-Za-z][A-Za-z0-9_-]*(?:\.[A-Za-z][A-Za-z0-9_-]*)*\(\)|[A-Za-z][A-Za-z0-9_-]*(?:\.[A-Za-z][A-Za-z0-9_-]*)+|[A-Za-z][A-Za-z0-9]*_[A-Za-z0-9_]+)/g;

export function inferCodeTerms(text: string) {
  return [...new Set(text.match(CODE_SHAPE) ?? [])].sort(
    (left, right) => right.length - left.length,
  );
}

function renderTerms(text: string, terms: string[], keyPrefix: string): ReactNode[] {
  const orderedTerms = [...new Set(terms.filter(Boolean))].sort(
    (left, right) => right.length - left.length,
  );
  const parts: ReactNode[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    let nextStart = Number.POSITIVE_INFINITY;
    let nextTerm = "";

    for (const term of orderedTerms) {
      const start = text.indexOf(term, cursor);
      if (start < 0) continue;
      if (start < nextStart || (start === nextStart && term.length > nextTerm.length)) {
        nextStart = start;
        nextTerm = term;
      }
    }

    if (!nextTerm) {
      parts.push(text.slice(cursor));
      break;
    }

    if (nextStart > cursor) parts.push(text.slice(cursor, nextStart));
    parts.push(
      <code className="book-inline-code" key={`${keyPrefix}-${nextStart}-${nextTerm}`}>
        {nextTerm}
      </code>,
    );
    cursor = nextStart + nextTerm.length;
  }

  return parts;
}

export function RichText({ text, highlights = [], terms = [] }: RichTextProps) {
  const codeTerms = [...terms, ...inferCodeTerms(text)];
  const ranges = highlights
    .map((phrase): TextRange => ({ phrase, start: text.indexOf(phrase) }))
    .filter((range) => range.start >= 0)
    .sort((left, right) => left.start - right.start);

  if (ranges.length === 0) return renderTerms(text, codeTerms, "plain");

  const parts: ReactNode[] = [];
  let cursor = 0;

  for (const range of ranges) {
    if (range.start < cursor) continue;
    parts.push(...renderTerms(text.slice(cursor, range.start), codeTerms, `before-${range.start}`));
    parts.push(
      <mark className="book-key-point" key={`${range.start}-${range.phrase}`}>
        {renderTerms(range.phrase, codeTerms, `mark-${range.start}`)}
      </mark>,
    );
    cursor = range.start + range.phrase.length;
  }

  parts.push(...renderTerms(text.slice(cursor), codeTerms, `after-${cursor}`));
  return parts;
}
