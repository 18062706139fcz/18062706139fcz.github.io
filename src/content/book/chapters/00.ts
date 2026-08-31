import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";
import { selectSourceExcerpts } from "./source-excerpts";

const chapter: BookChapter = {
  slug: "00",
  title: "从这里开始",
  subtitle: "六章，跟完同一项任务",
  dek: "这本书不按源码目录介绍 DeerFlow。六章始终跟着同一项报告任务，用五个设计问题建立一条可复述、可回到源码核对的阅读路线。",
  englishTitle: "Start Here",
  englishSummary:
    "Six chapters follow one report task through five design questions, using a pinned DeerFlow commit as the evidence boundary.",
  commandTrace: teachingCommandTrace(
    "把网页里的目标、线程、模式和附件写在同一行",
    "这行命令只负责标记路线，真正入口仍是 thread.submit",
  ),
  diagram: {
    title: "五个问题串起六章",
    caption: "先建立系统边界，再沿同一项任务理解运行、装配、能力与连续性。",
    kind: "flow",
    steps: [
      { label: "系统", detail: "DeerFlow 是什么" },
      { label: "运行与装配", detail: "Run 怎样完成，Agent 怎样被装配" },
      { label: "能力", detail: "工具与副作用怎样安全运行" },
      { label: "连续性", detail: "中断以后靠什么继续" },
    ],
  },
  map: ["同一项报告任务", "五个设计问题", "固定源码证据", "项目与面试表达"],
  englishMap: [
    "One report task",
    "Five design questions",
    "Pinned source evidence",
    "Project and interview explanations",
  ],
  proseTerms: [
    "deerflow",
    "thread",
    "mode",
    "file",
    "sales-notes.pdf",
    "sales-review.md",
    "thread.submit",
    "Run",
    "Middleware",
    "Memory",
    "Sandbox",
    "Artifact",
    "RunCreateRequest",
  ],
  snippets: selectSourceExcerpts(["run-request"]),
  sections: [
    {
      id: "one-task",
      title: "这本书只走一项任务",
      eyebrow: "任务",
      paragraphs: [
        '全书只用一个例子：deerflow --thread sales-review --mode ultra --file sales-notes.pdf "分析销售下滑并生成 sales-review.md"。用户上传访谈记录，要求 DeerFlow 补充调研，最后交付一份 Markdown 报告。',
        "这不是 DeerFlow 已发布的 CLI，不能复制到终端运行。真实产品里，thread、mode、file 和目标来自网页表单，前端再调用 thread.submit。把它写成一行，只是为了让后面的每个变量都有固定名字。",
        "固定案例让六章共享同一组输入、过程和交付物。后文出现 Run、Middleware、Memory、Sandbox 或 Artifact 时，不必换场景重新解释，只需回答它对 sales-review.md 的生成过程做了什么。",
      ],
      highlights: ["只需回答它对 sales-review.md 的生成过程做了什么。"],
    },
    {
      id: "five-questions",
      title: "五个问题决定阅读顺序",
      eyebrow: "路线",
      paragraphs: [
        "第 00 章只说明这本书怎么读。后五章各回答一个设计问题，并按照一次任务真正遇到问题的顺序推进：先认识系统，再看执行和装配，最后理解工具怎样安全运行，以及中断后怎样继续。",
        "问题不是模块目录。Middleware、Sandbox、Memory 或 StreamBridge 只在能回答当前问题时出现；本章不提前展开类名、调用栈和算法。读完六章，应能用同一条案例解释这些机制为何存在，而不是背下一份组件清单。",
      ],
      bullets: [
        "DeerFlow 是什么？",
        "一次 Run 怎样完成？",
        "Agent 怎样被装配？",
        "能力怎样安全运行？",
        "中断之后靠什么继续？",
      ],
    },
    {
      id: "read-source",
      title: "代码只用来证明正文",
      eyebrow: "源码",
      snippetId: "run-request",
      snippetAfterParagraph: 2,
      paragraphs: [
        "正文先给结论，再用紧邻的源码证明它。本节只验证一个事实：网页提交最终会形成结构化的 RunCreateRequest，而不是把整行教学命令原样交给后端。",
        "下面的 RunCreateRequest 摘录来自全书固定 commit。现在只看类型边界；第 02 章走到 Gateway 时，再把这份请求放回完整控制流。",
        "RunCreateRequest 用 input 承载图输入，用 command 表达继续或控制请求，用 metadata 保存随 Run 查询的附加信息。三个字段证明请求已经被拆成可校验的数据；本章不继续展开处理算法。",
      ],
    },
    {
      id: "reading-contract",
      title: "读完应该得到什么",
      eyebrow: "目标",
      paragraphs: [
        "本书主线是标准 Gateway 路径：请求进入统一 Run 生命周期，Harness 装配 Agent，工具在受控环境中执行，运行结果再被观察和交付。选择这条路径，是因为它同时覆盖产品入口、后台执行与用户可见结果。",
        "Harness 也可以脱离 Gateway 独立嵌入其他程序。那种用法仍能装配并运行 Agent，但不自动拥有本书主线中的请求管理、运行记录和外部协议；阅读时要把“Agent 能运行”和“完整产品运行时”分开。",
        "这不是部署手册，也不会穷举配置或展开所有实现。读完后，你应该能用九十秒介绍 DeerFlow，再沿固定源码说明：一次任务为什么需要独立的 Run，Middleware 为什么有顺序，工具为什么要在 Sandbox 中运行，文件怎样交付，以及中断后系统靠什么继续。",
        "准备好后进入第 01 章。先不钻调用栈，只回答全书第一个问题：DeerFlow 是什么。",
      ],
      highlights: ["本书主线是标准 Gateway 路径"],
    },
  ],
};

export default chapter;
