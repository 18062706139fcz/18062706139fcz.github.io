"use client";

import { Check, Copy, ExternalLink, Pin, PinOff } from "lucide-react";
import { useEffect, useState } from "react";

import type { BookSnippet } from "@/content/book/types";

import { SourceReadingConclusion, SourceReadingGuide } from "./source-reading-guide";

type CodeExcerptProps = {
  compact?: boolean;
  highlightedCode: string;
  isPinned: boolean;
  onPin: () => void;
  snippet: BookSnippet;
};

export function CodeExcerpt({
  compact = false,
  highlightedCode,
  isPinned,
  onPin,
  snippet,
}: CodeExcerptProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(snippet.code);
      setCopied(true);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = snippet.code;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copiedWithFallback = document.execCommand("copy");
      textarea.remove();
      setCopied(copiedWithFallback);
    }
  }

  const codeCard = (
    <figure className={`book-code${compact ? " is-compact" : ""}`}>
      <figcaption>
        <a aria-label={`查看 ${snippet.label} 源码`} href={snippet.sourceUrl}>
          <span>{snippet.label}</span>
          <ExternalLink aria-hidden="true" size={12} />
        </a>
        <div>
          <button
            aria-label={copied ? "源码已复制" : `复制 ${snippet.label} 源码`}
            onClick={copyCode}
            type="button"
          >
            {copied ? (
              <Check aria-hidden="true" size={14} />
            ) : (
              <Copy aria-hidden="true" size={14} />
            )}
          </button>
          <button
            aria-label={`${isPinned ? "取消钉住" : "钉住"} ${snippet.label} 源码`}
            aria-pressed={isPinned}
            className="book-pin-button"
            onClick={onPin}
            type="button"
          >
            {isPinned ? (
              <PinOff aria-hidden="true" size={14} />
            ) : (
              <Pin aria-hidden="true" size={14} />
            )}
          </button>
        </div>
      </figcaption>
      <div className="book-code-highlight" dangerouslySetInnerHTML={{ __html: highlightedCode }} />
    </figure>
  );

  if (compact || !snippet.guide) return codeCard;

  return (
    <div className="book-source-reading">
      <SourceReadingGuide code={snippet.code} guide={snippet.guide} />
      {codeCard}
      <SourceReadingConclusion guide={snippet.guide} />
    </div>
  );
}
