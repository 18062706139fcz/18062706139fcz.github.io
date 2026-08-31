import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";
import {
  DEERFLOW_SOURCE_COMMIT,
  DEERFLOW_SOURCE_COMMIT_URL,
  selectSourceExcerpts,
} from "./source-excerpts";

const chapter: BookChapter = {
  slug: "01",
  title: "DeerFlow 是什么",
  subtitle: "从一项报告任务，建立最小系统地图",
  dek: "DeerFlow 是一套把模型与工具组织成 Agent 系统的 Harness。它让长任务有独立的 Run，给 Agent 保存图状态，把工具放进受控环境执行，并把选中的结果交付给用户。本章先把这些概念说清楚，不提前钻进实现细节。",
  englishTitle: "What DeerFlow Is",
  englishSummary:
    "DeerFlow places an agent loop inside a gateway-managed runtime with explicit execution, state, side-effect, and delivery boundaries, while keeping the harness independently embeddable.",
  commandTrace: teachingCommandTrace(
    "先只看任务承诺：读附件、补充调研、生成文件",
    "本章不追调用栈，只建立 Run、状态、工具、Sandbox 与 Artifact 的关系",
  ),
  diagram: {
    title: "DeerFlow 的四层最小地图",
    caption: "入口统一提交 Run；Gateway 管理执行；Harness 装配 Agent；运行信息与副作用各有边界。",
    kind: "layers",
    steps: [
      { label: "Entrances", detail: "Web、IM 与后台触发" },
      { label: "Gateway", detail: "请求、Run 与外部协议" },
      { label: "Harness", detail: "装配并执行 Agent" },
      { label: "Information & Effects", detail: "记录事实，约束副作用" },
    ],
  },
  map: ["统一任务入口", "Gateway 与 Harness", "Thread、Run 与状态", "三类执行边界与四类运行信息"],
  englishMap: [
    "Unified task entry",
    "Gateway and harness",
    "Thread, run, and state",
    "Boundaries, runtime records, and event flow",
  ],
  proseTerms: [
    "sales-notes.pdf",
    "sales-review.md",
    "Agent",
    "Harness",
    "Run",
    "RunRecord",
    "ThreadState",
    "RunContext",
    "RunStore",
    "Checkpoint",
    "RunEventStore",
    "StreamBridge",
    "Middleware",
    "Sandbox",
    "Artifact",
    "present_files",
    "create_deerflow_agent",
    "RunCreateRequest",
    "execute_command",
  ],
  snippets: selectSourceExcerpts([
    "agent-factory",
    "run-request",
    "thread-state",
    "run-context",
    "sandbox-interface",
  ]),
  sourceBaseline: {
    branch: "main",
    commit: DEERFLOW_SOURCE_COMMIT,
    committedOn: "2026 年 8 月 27 日",
    note: "本文的分析、代码摘录和源码链接均以该提交为准；后续 main 可能变化，文件位置与运行行为也可能随之调整。",
    url: DEERFLOW_SOURCE_COMMIT_URL,
  },
  sections: [
    {
      id: "start-with-task",
      title: "一项报告任务暴露了什么缺口",
      eyebrow: "起点",
      paragraphs: [
        "用户上传 sales-notes.pdf，里面是销售团队的访谈记录。他希望系统找出销售额下滑的主要原因，必要时上网核对行业数据，最后生成 sales-review.md。这个要求看起来像一句普通提示词，实际包含了读取附件、规划调查、调用搜索工具、整理证据、写入文件和交付下载地址。",
        "一次模型调用只能接收当时的上下文并返回一次结果。它可以生成像报告的文字，却不能独自承担持续执行、工具副作用、运行查询和文件交付。浏览器一旦刷新，产品还需要回答任务是否受理、执行到哪里、结果应该在哪里出现。",
        "DeerFlow 的答案不是换一个更大的模型，而是在模型外建立运行结构。Web、IM、scheduler 和 durable MCP notification 等入口最终进入统一 Run 生命周期；不同入口可以采用不同协议，却不需要各自维护一套 Agent。",
        "本章只回答一个问题：DeerFlow 是什么。我们先定义 Agent 与 Harness，再区分 Thread、Run、ThreadState、RunContext 和 Artifact，最后说明系统分别把哪四类运行信息存在哪里。",
      ],
      highlights: ["DeerFlow 的答案不是换一个更大的模型，而是在模型外建立运行结构。"],
    },
    {
      id: "model-to-agent",
      title: "从一次模型调用到 Agent 循环",
      eyebrow: "Agent",
      snippetId: "agent-factory",
      snippetAfterParagraph: 2,
      visual: {
        kind: "agent-loop",
        title: "Agent 不是一次回答，而是一段循环",
        caption: "模型判断下一步；工具读取或改变外部世界；结果回到状态，直到模型认为任务完成。",
      },
      paragraphs: [
        "一次模型调用只能得到一次输出，做不完“读附件、查资料、写报告”这串动作。最小的 Agent 因此是一段循环：把目标和当前状态交给模型，模型或者直接回答，或者选择一个工具；工具读取或改变外部世界，结果写回消息，模型再判断下一步。",
        "DeerFlow 的 Agent 工厂不只接收 model，还把 tools、middleware、state_schema 和 checkpointer 暴露为装配点。它们分别描述可用动作、调用规则、共享状态结构与图状态后端，但不表示每个嵌入场景都必须采用同一套实现。",
        "create_deerflow_agent 返回的不是一段最终文字，而是 CompiledStateGraph。标准 Gateway 会根据本次运行配置提供相应工具、Middleware、状态 schema 和 Checkpoint 能力；独立嵌入时，调用方可以按任务需要选择这些装配点，并承担所选能力的运行条件。",
        "这就是 Harness 的边界：它负责把模型与可选运行能力接成 Agent 循环，不把某一种产品入口或持久化方案写死在 Agent 内。",
      ],
    },
    {
      id: "why-run",
      title: "长任务为什么需要一条 Run",
      eyebrow: "Run",
      snippetId: "run-request",
      snippetAfterParagraph: 2,
      paragraphs: [
        "Agent 循环解决了多步工作，却带来一个新问题：它可能运行几分钟，浏览器连接却随时会刷新或断开。如果执行只属于那条 HTTP 连接，页面一关，系统就很难回答“刚才的报告还在跑吗”“能不能取消”“失败发生在哪一步”。因此 DeerFlow 在真正调用模型之前，先创建一条 Run。",
        "Run 是一次执行，不是一段对话。相同 thread 可以先运行一次生成初稿，再运行一次按新数据修订；它们共享对话背景，却应该有不同的 run_id、状态、开始时间和事件。Gateway 用 RunCreateRequest 把启动一次执行所需的数据收在一起。",
        "RunCreateRequest 里的 input 是图输入，command 用于继续或控制 LangGraph，metadata 保存随 Run 查询的附加信息。请求通过校验后，系统会建立 RunRecord，再把执行交给 worker。客户端拿到记录只代表任务已经受理，并不代表 sales-review.md 已经生成。",
        "把 Run 和连接分开后，查询、取消和结果读取才有稳定目标。SSE 只是观察一条 Run 的方式，普通接口也可以只创建 Run；两种入口管理的是同一种执行，而不是两套 Agent。Run 的受理、所有权与终态规则留到第 02 章。",
      ],
    },
    {
      id: "thread-and-state",
      title: "ThreadState 把任务进度放在一个地方",
      eyebrow: "State",
      snippetId: "thread-state",
      snippetAfterParagraph: 2,
      visual: {
        kind: "system",
        title: "DeerFlow 的最小系统地图",
        caption:
          "Gateway 管理 Run，Agent 读写 ThreadState，工具在 Sandbox 中产生文件，present_files 把路径登记为 Artifact。",
      },
      visualAfterSnippet: true,
      paragraphs: [
        "Run 给一次执行分配了身份，却没有说明执行中的消息、附件、待办和文件应该放在哪里。若每个 Middleware 和工具都各存一份，很快会出现彼此不一致的状态。DeerFlow 因而让 Agent 图围绕 ThreadState 工作。",
        "ThreadState 可以把它理解成“这个 thread 中，Agent 当前能看到并继续修改的业务状态”。它继承消息状态，同时增加 Sandbox、artifacts、todos、goal、uploaded_files、delegations 等字段。字段旁边的 reducer 决定新结果怎样与旧值合并。",
        "ThreadState 中的 artifacts 是已登记的文件路径，uploaded_files 是用户带入的附件，todos 和 delegations 是工作进展。它们描述 sales-review 线程当前包含哪些业务事实，但不负责创建数据库连接或实时事件后端。",
        "这里要区分 thread 与 Run。thread 是连续工作空间，允许多次执行共享消息和工作状态；Run 是其中一次有起止时间的尝试。用户要求修改报告时，通常是在同一个 thread 里再建一条 Run，而不是把上一条 Run 神奇地重新打开。",
      ],
    },
    {
      id: "run-context-aside",
      title: "RunContext 保存运行依赖，不保存任务进度",
      eyebrow: "RunContext",
      level: 3,
      aside: true,
      snippetId: "run-context",
      snippetAfterParagraph: 1,
      paragraphs: [
        "ThreadState 保存 Agent 正在处理的事实；worker 还需要 checkpointer、event_store、thread_store 和应用配置。若把这些依赖也写进图状态，就会把随任务变化的业务数据，与本次执行依赖的服务混在一起。",
        "RunContext 收拢这些运行依赖。它在一条执行开始时确定，不是模型反复改写的图状态；其中的 checkpointer、event_store 与 thread_store 分别给后续组件提供后端入口。",
        "一句话区分即可：ThreadState 回答“任务现在是什么状态”，RunContext 回答“本次 Run 靠哪些服务执行”。更细的生命周期留到后续章节。",
      ],
    },
    {
      id: "three-boundaries-preview",
      title: "三道边界把决定、执行与交付分开",
      eyebrow: "边界预告",
      snippetId: "sandbox-interface",
      snippetAfterParagraph: 2,
      visual: {
        kind: "filesystem",
        title: "文件从输入到交付的三个位置",
        caption:
          "附件进入 uploads，工具在 workspace 中处理，最终文件写入 outputs；只有登记后才成为页面里的 Artifact。",
      },
      paragraphs: [
        "DeerFlow 把三类容易混在一起的责任分开。Middleware 规定模型或工具的一步怎样经过策略；Sandbox 规定命令和文件副作用在哪里发生；Artifact 规定哪些输出被 Agent 明确选为交付结果。三者都属于边界，但回答的问题不同。",
        "在本例中，模型决定何时读附件和写报告，工具在 Sandbox 中把 sales-review.md 写入 /mnt/user-data/outputs，随后 present_files 把规范化路径登记到 ThreadState.artifacts。present_files 只登记路径，不保证文件存在；标准 Gateway 还会在 Run 结算时验证交付。",
        "Sandbox 接口暴露 id 与 execute_command 等能力，让上层工具不必绑定某一种执行环境。execute_command 最终在哪里运行由 provider 决定；本章只需要记住，文件和命令不会直接散落在 Gateway 进程里。Sandbox 怎样初始化、隔离和释放，留到第 04 章。",
        "Artifact 不是 outputs 目录的同义词。目录里可以有缓存、临时表和草稿，只有明确登记的路径才进入产品交付状态。这样，工作文件与用户结果不会因为一次目录扫描而混在一起。",
      ],
      highlights: ["DeerFlow 把三类容易混在一起的责任分开。"],
    },
    {
      id: "four-runtime-information-planes",
      title: "四类运行信息分别回答什么问题",
      eyebrow: "运行信息",
      paragraphs: [
        "标准 Gateway 路径同时管理四类运行信息：Run 管理记录、Agent 图状态、可查询事件和实时事件传输。它们都与一条 Run 有关，却不是同一份数据的四个名字。",
        "RunStore 保存 RunRecord，让 Gateway 查询一次执行的身份与管理状态。Checkpoint 保存 Agent 图在节点边界的 ThreadState，使消息、Artifact 和待办等图状态有可恢复记录。",
        "RunEventStore 保存已经发生且可查询的运行事件，例如消息、工具进度、错误和交付记录。StreamBridge 负责实时传输和有界重放，并标记实时流结束。",
        "StreamBridge 不是 durable event store，不能替代 RunEventStore。本章只给最小定义；控制与连续性算法留到后续章节。",
      ],
      bullets: [
        "RunStore：这条 Run 的管理记录是什么？",
        "Checkpoint：Agent 图保存了什么状态？",
        "RunEventStore：这条 Run 已经发生过什么？",
        "StreamBridge：实时事件与有界重放怎样到达订阅者？",
      ],
    },
    {
      id: "what-deerflow-is",
      title: "现在可以给 DeerFlow 下一个不绕的定义",
      eyebrow: "边界",
      paragraphs: [
        "DeerFlow 不是另一个大模型，也不只是提示词集合。它是一套 Super Agent Harness：Gateway 把不同入口纳入统一 Run 生命周期；Harness 把模型、工具、状态 schema 与 Middleware 装配成 Agent；Sandbox 承接文件和命令等外部操作；持久层与事件层保存不同种类的运行事实；Artifact 把选中的结果交给产品界面。",
        "标准 Gateway 路径是本书主线，因为它展示了从请求到交付的完整产品边界。Gateway 管理请求、Run 与外部协议，Harness 装配并执行 Agent；这两层可以协作，也不应被说成同一个组件。",
        "项目介绍可以这样说：DeerFlow 把模型的推理循环放进一套可管理的运行时，让长任务有身份、有状态、有受控工具环境，也有明确的结果交付。这个定义足以进入下一章，不需要先背 provider、事件类型或 Middleware 清单。",
      ],
    },
    {
      id: "why-not",
      title: "三个容易混淆的边界",
      eyebrow: "小结",
      paragraphs: [
        "收束本章时，只需守住三条边界。它们分别对应循环、运行身份和文件交付，不再重复整张系统定义。",
        "下一章回到同一条教学命令，从 thread.submit 开始跟完一次 Run。Run 如何受理、执行、取消和结算，将沿标准 Gateway 路径展开。",
      ],
      bullets: [
        "Agent 不等于一次模型调用：前者允许模型根据工具结果继续判断。",
        "Run 不属于 SSE 连接：连接负责观察，Run 保留独立执行身份。",
        "Sandbox 文件不等于 Artifact：文件存在于工作区，只有显式登记的结果才进入交付状态。",
      ],
    },
  ],
};

export default chapter;
