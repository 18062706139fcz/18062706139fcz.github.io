type SystemMapProps = {
  items: readonly string[];
  compact?: boolean;
};

export function SystemMap({ items, compact = false }: SystemMapProps) {
  return (
    <div className={`book-system-map${compact ? " is-compact" : ""}`}>
      {items.map((item, index) => (
        <div className="book-system-step" key={item}>
          <span className="book-system-index">{String(index + 1).padStart(2, "0")}</span>
          <span>{item}</span>
          {index < items.length - 1 ? (
            <span aria-hidden="true" className="book-system-arrow">
              →
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
