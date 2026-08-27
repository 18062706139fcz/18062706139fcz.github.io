"use client";

import { Github, Languages, Menu, Moon, Sun } from "lucide-react";
import Link from "next/link";

type BookHeaderProps = {
  chapter: string;
  lastChapter: string;
  language: "en" | "zh";
  theme: "dark" | "light";
  contentsEnabled: boolean;
  onOpenContents: () => void;
  onToggleTheme: () => void;
};

export function BookHeader({
  chapter,
  lastChapter,
  language,
  theme,
  contentsEnabled,
  onOpenContents,
  onToggleTheme,
}: BookHeaderProps) {
  const nextTheme = theme === "dark" ? "浅色" : "深色";

  return (
    <header className="book-reader-bar">
      <Link className="book-brand" href="/" aria-label="DeerFlow Book 首页">
        <span className="book-brand-mark" aria-hidden="true">
          D
        </span>
        <span>DEERFLOW BOOK</span>
      </Link>
      <div className="book-reader-actions">
        <span className="book-reader-count">
          {chapter} / {lastChapter}
        </span>
        {contentsEnabled ? (
          <button
            aria-label="打开本章目录"
            className="book-header-button book-mobile-toc-button"
            onClick={onOpenContents}
            type="button"
          >
            <Menu aria-hidden="true" size={17} />
          </button>
        ) : null}
        <Link
          aria-label={language === "en" ? "切换为中文" : "Switch to English"}
          className="book-language-link"
          href={language === "en" ? `/chapter/${chapter}` : `/en/chapter/${chapter}`}
        >
          <Languages aria-hidden="true" size={15} />
          <span>{language === "en" ? "中文" : "EN"}</span>
        </Link>
        <button
          aria-label={`切换为${nextTheme}模式`}
          className="book-header-button"
          onClick={onToggleTheme}
          type="button"
        >
          {theme === "dark" ? (
            <Sun aria-hidden="true" size={17} />
          ) : (
            <Moon aria-hidden="true" size={17} />
          )}
        </button>
        <a
          aria-label="在 GitHub 查看 DeerFlow"
          className="book-header-button"
          href="https://github.com/bytedance/deer-flow"
        >
          <Github aria-hidden="true" size={17} />
        </a>
      </div>
    </header>
  );
}
