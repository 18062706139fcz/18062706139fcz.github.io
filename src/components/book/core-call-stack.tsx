import Link from "next/link";
import type { CSSProperties } from "react";

import type { BookCoreCallNode } from "@/content/book/types";

export function CoreCallStack({ nodes }: { nodes: BookCoreCallNode[] }) {
  return (
    <figure className="book-core-call-stack">
      <figcaption>
        <span>CORE CALL STACK</span>
        <strong>{nodes.length} 层真实调用关系</strong>
        <p>缩进表示调用进入下一层；点击任意一行可回到对应源码。</p>
      </figcaption>
      <ol aria-label="DeerFlow 核心调用栈">
        {nodes.map((node, index) => (
          <li key={`${node.call}-${index}`} style={{ "--call-depth": node.depth } as CSSProperties}>
            <Link aria-label={`${node.call}：${node.result}`} href={`#${node.sectionId}`}>
              <span className="book-call-index">{String(index + 1).padStart(2, "0")}</span>
              <span className="book-call-source">{node.file}</span>
              <code>{node.call}</code>
              <span className="book-call-result">{node.result}</span>
            </Link>
          </li>
        ))}
      </ol>
    </figure>
  );
}
