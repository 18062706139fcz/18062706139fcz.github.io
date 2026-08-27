"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";

import type { BookSection } from "@/content/book/types";

type ChapterTocProps = {
  activeId: string;
  mobile?: boolean;
  onClose?: () => void;
  sections: BookSection[];
};

export function ChapterToc({ activeId, mobile = false, onClose, sections }: ChapterTocProps) {
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!mobile) return;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    panel?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose?.();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])",
        ),
      );
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (document.activeElement === panel) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [mobile, onClose]);

  const links = sections.map((section, index) => (
    <a
      aria-current={activeId === section.id ? "location" : undefined}
      className={[
        activeId === section.id ? "is-active" : "",
        section.level === 3 ? "is-nested" : "",
        section.aside ? "is-aside" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      href={`#${section.id}`}
      key={section.id}
      onClick={onClose}
    >
      <span>{String(index + 1).padStart(2, "0")}</span>
      {section.title}
    </a>
  ));

  if (mobile) {
    return (
      <div className="book-mobile-toc-layer" data-testid="mobile-toc">
        <button
          aria-label="关闭本章目录"
          className="book-mobile-toc-backdrop"
          onClick={onClose}
          type="button"
        />
        <nav
          aria-label="本章目录"
          aria-modal="true"
          className="book-mobile-toc-panel"
          ref={panelRef}
          role="dialog"
          tabIndex={-1}
        >
          <div className="book-mobile-toc-heading">
            <p>本章目录</p>
            <button aria-label="关闭本章目录" onClick={onClose} type="button">
              <X aria-hidden="true" size={18} />
            </button>
          </div>
          {links}
        </nav>
      </div>
    );
  }

  return (
    <nav aria-label="本章目录" className="book-static-toc">
      <p>本章目录</p>
      {links}
    </nav>
  );
}
