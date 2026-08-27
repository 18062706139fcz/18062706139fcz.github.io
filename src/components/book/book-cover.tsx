import { ArrowRight, Github } from "lucide-react";
import Link from "next/link";

import { chapters } from "@/content/book/chapters";
import { teachingCommand } from "@/content/book/teaching-command";

import { SystemMap } from "./system-map";
import { ThemeToggle } from "./theme-toggle";

export function BookCover() {
  return (
    <main className="book-cover">
      <header className="book-cover-nav">
        <Link className="book-brand" href="/" aria-label="DeerFlow Book 首页">
          <span className="book-brand-mark" aria-hidden="true">
            D
          </span>
          <span>DEERFLOW BOOK</span>
        </Link>
        <div className="book-cover-actions">
          <span className="book-edition">2.0 · SOURCE EDITION</span>
          <Link
            aria-label="Read English summaries"
            className="book-language-link"
            href="/en/chapter/00"
          >
            EN
          </Link>
          <ThemeToggle />
          <a
            aria-label="在 GitHub 查看 DeerFlow"
            className="book-icon-link"
            href="https://github.com/bytedance/deer-flow"
          >
            <Github aria-hidden="true" size={17} />
          </a>
        </div>
      </header>

      <section className="book-cover-hero">
        <div aria-hidden="true" className="book-antler">
          <svg viewBox="0 0 520 560">
            <path d="M258 542C264 432 238 351 183 297C124 239 95 174 107 83" />
            <path d="M258 542C256 427 283 345 339 292C398 236 426 169 414 78" />
            <path d="M185 298C125 283 79 247 45 190" />
            <path d="M154 257C113 221 90 174 88 119" />
            <path d="M339 292C397 274 441 237 474 179" />
            <path d="M368 250C410 213 432 165 432 109" />
            <path d="M258 542C232 470 199 429 159 419" />
            <path d="M258 542C285 469 320 429 361 418" />
          </svg>
        </div>

        <div className="book-cover-copy">
          <p className="book-kicker">AN ANATOMY OF A SUPER AGENT HARNESS</p>
          <h1>读懂 DeerFlow</h1>
          <p className="book-cover-dek">
            从一条看得懂的教学命令出发，沿真实调用链读懂 Lead
            Agent、Middleware、Context、Memory、工具、子 Agent、Sandbox 与长时运行。
          </p>
          <code className="book-cover-command">$ {teachingCommand}</code>
          <div className="book-cover-cta">
            <Link className="book-primary-link" href="/chapter/00">
              开始阅读
              <ArrowRight aria-hidden="true" size={17} />
            </Link>
            <a className="book-text-link" href="https://github.com/bytedance/deer-flow">
              查看 DeerFlow 源码
            </a>
          </div>
        </div>

        <aside className="book-cover-map" aria-label="本书系统地图">
          <p>同一条命令的真实路径</p>
          <SystemMap items={["命令缩写", "Run", "Agent 循环", "交付与恢复"]} />
        </aside>
      </section>

      <section className="book-chapter-index" aria-labelledby="chapter-index-title">
        <div className="book-index-heading">
          <p>CONTENTS</p>
          <h2 id="chapter-index-title">三章，跟完同一项任务</h2>
        </div>
        <ol className="book-chapter-list">
          {chapters.map((chapter) => (
            <li data-book-chapter key={chapter.slug}>
              <Link href={`/chapter/${chapter.slug}`}>
                <span className="book-chapter-number">{chapter.slug}</span>
                <span className="book-chapter-label">
                  <strong>{chapter.title}</strong>
                  <small>{chapter.subtitle}</small>
                </span>
                <ArrowRight aria-hidden="true" size={17} />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <footer className="book-cover-footer">
        <span>Built from the DeerFlow 2.0 source tree.</span>
        <span>MIT License · 2026</span>
      </footer>
    </main>
  );
}
