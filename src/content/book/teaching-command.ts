import type { BookCommandTrace } from "./types";

export const teachingCommand =
  'deerflow --thread sales-review --mode ultra --file sales-notes.pdf "分析销售下滑并生成 sales-review.md"';

export function teachingCommandTrace(focus: string, landing: string): BookCommandTrace {
  return {
    command: teachingCommand,
    focus,
    landing,
    disclaimer: "这是教学缩写，不是 DeerFlow 已发布的 CLI；真实调用边界紧跟在正文与源码卡中。",
  };
}
