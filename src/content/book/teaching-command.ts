import type { BookCommandTrace } from "./types";

export const teachingCommand =
  'deerflow --thread sales-review --mode ultra --file sales-notes.pdf "分析销售下滑并生成 sales-review.md"';

export function teachingCommandTrace(focus: string, landing: string): BookCommandTrace {
  return {
    command: teachingCommand,
    focus,
    landing,
    disclaimer:
      "这是贯穿全书的教学写法，并非 DeerFlow 提供的 CLI。正文会标出它对应的真实 Web 和 API 调用。",
  };
}
