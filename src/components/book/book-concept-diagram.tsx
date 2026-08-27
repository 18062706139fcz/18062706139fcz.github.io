import type { BookDiagram } from "@/content/book/types";

export function BookConceptDiagram({ diagram }: { diagram: BookDiagram }) {
  const titleId = `concept-diagram-${diagram.title.replace(/\s+/g, "-")}`;

  return (
    <figure
      aria-labelledby={titleId}
      className={`book-concept-diagram is-${diagram.kind}`}
      role="figure"
    >
      <figcaption>
        <span>CONTROL FLOW</span>
        <strong id={titleId}>{diagram.title}</strong>
        <p>{diagram.caption}</p>
      </figcaption>
      <ol className="book-concept-steps" role="list">
        {diagram.steps.map((step, index) => (
          <li key={step.label}>
            <span className="book-concept-index">{String(index + 1).padStart(2, "0")}</span>
            <strong>{step.label}</strong>
            <p>{step.detail}</p>
          </li>
        ))}
      </ol>
    </figure>
  );
}
