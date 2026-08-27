import type { BookCommandTrace } from "@/content/book/types";

export function CommandTrace({ trace }: { trace: BookCommandTrace }) {
  return (
    <aside aria-label="本章命令追踪" className="book-command-trace" role="region">
      <div className="book-command-bar">
        <span aria-hidden="true" className="book-command-lights">
          <i />
          <i />
          <i />
        </span>
        <span>TEACHING COMMAND · CHAPTER TRACE</span>
      </div>
      <code aria-label={trace.command} className="book-command-line">
        <span className="is-prompt">$</span> <span className="is-binary">deerflow</span>{" "}
        <span className="is-option">--thread</span> <span className="is-value">sales-review</span>{" "}
        <span className="is-option">--mode</span> <span className="is-value">ultra</span>{" "}
        <span className="is-option">--file</span> <span className="is-value">sales-notes.pdf</span>{" "}
        <span className="is-string">&quot;分析销售下滑并生成 sales-review.md&quot;</span>
      </code>
      <dl>
        <div>
          <dt>本章盯住</dt>
          <dd>{trace.focus}</dd>
        </div>
        <div>
          <dt>真实落点</dt>
          <dd>{trace.landing}</dd>
        </div>
      </dl>
      <p>{trace.disclaimer}</p>
    </aside>
  );
}
