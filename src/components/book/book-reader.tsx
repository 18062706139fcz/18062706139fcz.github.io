"use client";

import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { chapters } from "@/content/book/chapters";
import type { BookChapter, HighlightedSnippetMap } from "@/content/book/types";

import { BookConceptDiagram } from "./book-concept-diagram";
import { BookHeader } from "./book-header";
import { ChapterToc } from "./chapter-toc";
import { CodeExcerpt } from "./code-excerpt";
import { CommandTrace } from "./command-trace";
import { CoreCallStack } from "./core-call-stack";
import { RichText } from "./rich-text";
import { SectionVisual } from "./section-visual";
import { SystemMap } from "./system-map";

type Theme = "dark" | "light";
type Language = "en" | "zh";

export function BookReader({
  chapter,
  highlightedSnippets,
  language,
}: {
  chapter: BookChapter;
  highlightedSnippets: HighlightedSnippetMap;
  language: Language;
}) {
  const index = chapters.findIndex((item) => item.slug === chapter.slug);
  const previous = chapters[index - 1];
  const next = chapters[index + 1];
  const [activeId, setActiveId] = useState(chapter.sections[0]?.id ?? "");
  const [mobileContentsOpen, setMobileContentsOpen] = useState(false);
  const [pinnedSnippetId, setPinnedSnippetId] = useState<string | null>(
    chapter.snippets[0]?.id ?? null,
  );
  const [progress, setProgress] = useState(0);
  const [theme, setTheme] = useState<Theme>("dark");

  const pinnedSnippet = useMemo(
    () => chapter.snippets.find((snippet) => snippet.id === pinnedSnippetId),
    [chapter.snippets, pinnedSnippetId],
  );
  const closeMobileContents = useCallback(() => setMobileContentsOpen(false), []);

  useEffect(() => {
    document.documentElement.lang = language === "en" ? "en" : "zh-CN";
  }, [language]);

  useEffect(() => {
    const stored = window.localStorage.getItem("deerflow-book-theme");
    const resolved: Theme =
      stored === "dark" || stored === "light"
        ? stored
        : window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark";
    setTheme(resolved);
    document.documentElement.dataset.bookTheme = resolved;
  }, []);

  useEffect(() => {
    if (language !== "zh") return;
    const sections = chapter.sections
      .map((section) => document.getElementById(section.id))
      .filter((section): section is HTMLElement => section !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (!visible?.target.id) return;
        setActiveId(visible.target.id);
      },
      { rootMargin: "-18% 0px -68%", threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [chapter.sections, language]);

  useEffect(() => {
    function updateProgress() {
      const available = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(available > 0 ? Math.min(100, (window.scrollY / available) * 100) : 0);
    }
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    return () => window.removeEventListener("scroll", updateProgress);
  }, []);

  function toggleTheme() {
    const nextTheme: Theme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.dataset.bookTheme = nextTheme;
    window.localStorage.setItem("deerflow-book-theme", nextTheme);
  }

  function togglePinned(snippetId: string) {
    setPinnedSnippetId((current) => (current === snippetId ? null : snippetId));
  }

  return (
    <main className="book-reader-static" lang={language === "en" ? "en" : "zh-CN"}>
      <a className="book-skip-link" href="#chapter-article">
        跳到正文
      </a>
      <BookHeader
        chapter={chapter.slug}
        lastChapter={chapters.at(-1)?.slug ?? chapter.slug}
        contentsEnabled={language === "zh"}
        language={language}
        onOpenContents={() => setMobileContentsOpen(true)}
        onToggleTheme={toggleTheme}
        theme={theme}
      />
      <div aria-hidden="true" className="book-progress" style={{ width: `${progress}%` }} />

      {mobileContentsOpen && language === "zh" ? (
        <ChapterToc
          activeId={activeId}
          mobile
          onClose={closeMobileContents}
          sections={chapter.sections}
        />
      ) : null}

      {language === "en" ? (
        <EnglishSummary chapter={chapter} next={next} previous={previous} />
      ) : (
        <div className="book-reader-grid">
          <ChapterToc activeId={activeId} sections={chapter.sections} />

          <article className="book-article" id="chapter-article">
            <ChineseHero chapter={chapter} />
            {chapter.sections.map((section) => {
              const snippet = chapter.snippets.find((item) => item.id === section.snippetId);
              const snippetAfterParagraph = section.snippetId
                ? Math.min(section.snippetAfterParagraph, section.paragraphs.length)
                : section.paragraphs.length;
              const leadParagraphs = snippet
                ? section.paragraphs.slice(0, snippetAfterParagraph)
                : section.paragraphs;
              const followupParagraphs = snippet
                ? section.paragraphs.slice(snippetAfterParagraph)
                : [];
              return (
                <section
                  className={[
                    section.aside ? "book-section-aside" : "",
                    section.flow ? `book-flow-section is-${section.flow.kind}` : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  id={section.id}
                  key={section.id}
                >
                  {section.flow ? (
                    <div className={`book-flow-anchor is-${section.flow.kind}`}>
                      <span>{section.flow.label}</span>
                      <code>{section.flow.call}</code>
                    </div>
                  ) : null}
                  {section.eyebrow && !section.flow ? (
                    <span className="book-eyebrow">{section.eyebrow}</span>
                  ) : null}
                  {section.level === 3 ? <h3>{section.title}</h3> : <h2>{section.title}</h2>}
                  {section.showCoreCallStack && chapter.coreCallStack ? (
                    <CoreCallStack nodes={chapter.coreCallStack} />
                  ) : null}
                  {leadParagraphs.map((paragraph, paragraphIndex) => (
                    <p key={`${section.id}-lead-${paragraphIndex}`}>
                      <RichText
                        highlights={section.highlights}
                        terms={chapter.proseTerms}
                        text={paragraph}
                      />
                    </p>
                  ))}
                  {section.visual && !section.visualAfterSnippet ? (
                    <SectionVisual visual={section.visual} />
                  ) : null}
                  {snippet ? (
                    <CodeExcerpt
                      highlightedCode={highlightedSnippets[snippet.id]}
                      isPinned={pinnedSnippetId === snippet.id}
                      onPin={() => togglePinned(snippet.id)}
                      snippet={snippet}
                    />
                  ) : null}
                  {followupParagraphs.map((paragraph, paragraphIndex) => (
                    <p key={`${section.id}-followup-${paragraphIndex}`}>
                      <RichText
                        highlights={section.highlights}
                        terms={chapter.proseTerms}
                        text={paragraph}
                      />
                    </p>
                  ))}
                  {section.visual && section.visualAfterSnippet ? (
                    <SectionVisual visual={section.visual} />
                  ) : null}
                  {section.bullets ? (
                    <ul>
                      {section.bullets.map((bullet) => (
                        <li key={bullet}>
                          <RichText terms={chapter.proseTerms} text={bullet} />
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {section.note ? <aside className="book-note">{section.note}</aside> : null}
                </section>
              );
            })}
            <ChapterPager language="zh" next={next} previous={previous} />
          </article>

          <aside className="book-pin-rail" aria-label="钉住的源码">
            <div className="book-pin-heading">
              <p>PINNED SOURCE</p>
              <span>{pinnedSnippet ? "阅读时保持对照" : "从正文钉住一段源码"}</span>
            </div>
            {pinnedSnippet ? (
              <div data-testid="pinned-code">
                <CodeExcerpt
                  compact
                  highlightedCode={highlightedSnippets[pinnedSnippet.id]}
                  isPinned
                  onPin={() => setPinnedSnippetId(null)}
                  snippet={pinnedSnippet}
                />
              </div>
            ) : (
              <div className="book-pin-empty" aria-hidden="true">
                <span>+</span>
                PIN A SOURCE EXCERPT
              </div>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}

function ChineseHero({ chapter }: { chapter: BookChapter }) {
  return (
    <header className="book-chapter-hero">
      <span className="book-hero-number">{chapter.slug}</span>
      <p>{chapter.slug === "00" ? "导读" : `第 ${Number(chapter.slug)} 章`}</p>
      <h1>{chapter.title}</h1>
      <h2>{chapter.subtitle}</h2>
      <p className="book-chapter-dek">{chapter.dek}</p>
      {chapter.sourceBaseline ? (
        <aside aria-label="源码分析基线" className="book-source-baseline">
          <div>
            <span>SOURCE BASELINE</span>
            <strong>
              DeerFlow {chapter.sourceBaseline.branch} · {chapter.sourceBaseline.committedOn}
            </strong>
          </div>
          <a
            aria-label={`查看该提交 ${chapter.sourceBaseline.commit}`}
            href={chapter.sourceBaseline.url}
            rel="noreferrer"
            target="_blank"
          >
            <code>{chapter.sourceBaseline.commit}</code>
            <ExternalLink aria-hidden="true" size={14} />
          </a>
          <p>{chapter.sourceBaseline.note}</p>
        </aside>
      ) : null}
      <CommandTrace trace={chapter.commandTrace} />
      <BookConceptDiagram diagram={chapter.diagram} />
    </header>
  );
}

function EnglishSummary({
  chapter,
  next,
  previous,
}: {
  chapter: BookChapter;
  next: BookChapter | undefined;
  previous: BookChapter | undefined;
}) {
  return (
    <div className="book-summary-layout">
      <aside className="book-summary-aside">
        <p>ENGLISH EDITION</p>
        <strong>Summary only</strong>
        <span>The complete source-guided chapter is available in Chinese.</span>
      </aside>
      <article className="book-article book-summary-article" id="chapter-article">
        <header className="book-chapter-hero">
          <span className="book-hero-number">{chapter.slug}</span>
          <p>CHAPTER {chapter.slug}</p>
          <h1>{chapter.englishTitle}</h1>
          <h2>English summary</h2>
          <p className="book-chapter-dek">{chapter.englishSummary}</p>
          <SystemMap items={chapter.englishMap} />
        </header>

        <section id="source-trail">
          <span className="book-eyebrow">SOURCE TRAIL</span>
          <h2>Read the implementation</h2>
          <p>
            This edition deliberately stops at a concise overview. The links below open the exact
            DeerFlow source files used by the complete Chinese chapter.
          </p>
          <div className="book-source-list">
            {chapter.snippets.map((snippet) => (
              <a href={snippet.sourceUrl} key={snippet.id}>
                <span>{snippet.label}</span>
                <ExternalLink aria-hidden="true" size={14} />
              </a>
            ))}
          </div>
          <aside className="book-note">
            <Link href={`/chapter/${chapter.slug}`}>阅读完整中文章节</Link>
          </aside>
        </section>
        <ChapterPager language="en" next={next} previous={previous} />
      </article>
    </div>
  );
}

function ChapterPager({
  language,
  next,
  previous,
}: {
  language: Language;
  next: BookChapter | undefined;
  previous: BookChapter | undefined;
}) {
  const prefix = language === "en" ? "/en" : "";
  return (
    <nav aria-label="章节导航" className={`book-pager${previous ? "" : " is-single"}`}>
      {previous ? (
        <Link href={`${prefix}/chapter/${previous.slug}`}>
          <span>
            {language === "en"
              ? `Previous chapter · ${previous.slug}`
              : `上一章 · ${previous.slug}`}
          </span>
          <strong>{language === "en" ? previous.englishTitle : previous.title}</strong>
        </Link>
      ) : null}
      {next ? (
        <Link href={`${prefix}/chapter/${next.slug}`}>
          <span>{language === "en" ? `Next chapter · ${next.slug}` : `下一章 · ${next.slug}`}</span>
          <strong>{language === "en" ? next.englishTitle : next.title}</strong>
        </Link>
      ) : (
        <Link href="/">
          <span>{language === "en" ? "Finished" : "读完了"}</span>
          <strong>{language === "en" ? "Back to contents" : "返回目录"}</strong>
        </Link>
      )}
    </nav>
  );
}
