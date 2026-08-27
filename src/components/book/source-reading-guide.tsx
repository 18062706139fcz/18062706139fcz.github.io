import type { BookSourceGuide } from "@/content/book/types";

type SourceReadingGuideProps = {
  code: string;
  guide: BookSourceGuide;
};

export function sourceLine(code: string, needle: string) {
  const index = code.indexOf(needle);
  return index < 0 ? null : code.slice(0, index).split("\n").length;
}

export function SourceReadingGuide({ code, guide }: SourceReadingGuideProps) {
  return (
    <div aria-label="源码阅读提示" className="book-source-guide" role="region">
      <span>SOURCE READING · 源码阅读</span>
      <strong>{guide.question}</strong>
      <ol>
        {guide.focus.map((item) => {
          const line = sourceLine(code, item.needle);
          return (
            <li key={item.needle}>
              <b aria-label={line ? `第 ${line} 行` : "源码观察点"}>
                {line ? `L${line}` : "—"}
              </b>
              <code>{item.needle}</code>
              <p>{item.explanation}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function SourceReadingConclusion({ guide }: Pick<SourceReadingGuideProps, "guide">) {
  return (
    <div className="book-source-conclusion">
      <span>从代码得到</span>
      <p>{guide.conclusion}</p>
    </div>
  );
}
