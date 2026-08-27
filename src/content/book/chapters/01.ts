import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";

const chapter: BookChapter = {
  slug: "01",
  title: "DeerFlow 如何执行一项任务",
  subtitle: "从教学命令到 Run、Agent 与 Artifact",
  dek: "本章用一条教学命令标出任务的四项输入：Thread、运行模式、附件和目标。随后把它对应到真实的 Web/API 调用，说明 DeerFlow 为什么需要 Run、Agent 循环、Middleware、Sandbox 和 Artifact。",
  englishTitle: "What DeerFlow Is",
  englishSummary:
    "DeerFlow is an open-source super-agent harness rather than a fixed research workflow. This chapter maps the product surface to the runtime underneath it: a lead agent, middleware, tools and skills, sub-agents, a sandbox, persistence, and streaming delivery.",
  commandTrace: teachingCommandTrace(
    "任务输入：一条教学命令对应哪些真实对象",
    "教学命令 → thread.submit → POST /runs/stream → start_run → run_agent → agent.astream",
  ),
  diagram: {
    title: "从任务输入到可下载报告",
    caption:
      "教学命令用于集中展示输入；真实系统通过 Run、Agent、Sandbox 和 Artifact 完成执行与交付。",
    kind: "layers",
    steps: [
      { label: "入口", detail: "保存附件、消息与 Thread" },
      { label: "运行", detail: "创建 Run 并向页面报告进度" },
      { label: "决策", detail: "Lead Agent 在模型与工具之间循环" },
      { label: "交付", detail: "Sandbox 写文件，Artifact 暴露结果" },
    ],
  },
  map: ["教学命令", "Thread + Run", "模型 + 工具", "sales-review.md"],
  englishMap: ["User goal", "Lead agent", "Extensible capabilities", "Durable output"],
  proseTerms: [
    "thread.submit",
    "/runs/stream",
    "start_run",
    "run_agent",
    "agent.astream",
    "RunRecord",
    "ThreadState",
    "Artifact",
    "RunContext",
    "Sandbox",
  ],
  snippets: [
    {
      id: "01-sdk-factory",
      language: "python",
      label: "agents/factory.py · create_deerflow_agent",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/factory.py",
      code: `def create_deerflow_agent(
    model: BaseChatModel,
    tools: list[BaseTool] | None = None,
    *,
    system_prompt: str | None = None,
    middleware: list[AgentMiddleware] | None = None,
    features: RuntimeFeatures | None = None,
    extra_middleware: list[AgentMiddleware] | None = None,
    plan_mode: bool = False,
    state_schema: type | None = None,
    checkpoint_channel_mode: CheckpointChannelMode = "full",
    checkpoint_snapshot_frequency: int | None = None,
    checkpointer: BaseCheckpointSaver | None = None,
    name: str = "default",
    subagent_runtime: SubagentRuntime | None = None,
) -> CompiledStateGraph:`,
      guide: {
        question: "为什么 DeerFlow 的 Agent 工厂不只是接收一个模型和一段 Prompt？",
        focus: [
          {
            needle: "    middleware: list[AgentMiddleware] | None = None,",
            explanation:
              "工厂把 Middleware 链作为一等输入，说明控制规则属于 Agent 装配而非模型内部。",
          },
          {
            needle: "    checkpointer: BaseCheckpointSaver | None = None,",
            explanation: "checkpointer 同样在构造期注入，使图状态保存成为运行时能力的一部分。",
          },
          {
            needle: "    subagent_runtime: SubagentRuntime | None = None,",
            explanation: "子 Agent 运行时拥有独立参数入口，并不是靠 Prompt 临时约定出来的能力。",
          },
        ],
        conclusion:
          "DeerFlow 工厂装配模型、工具、Middleware、状态保存和子 Agent 运行时，产物是一张可执行状态图。",
      },
    },
    {
      id: "01-agent-factory",
      language: "python",
      label: "lead_agent/agent.py · tool assembly",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/lead_agent/agent.py",
      code: `raw_tools = get_available_tools(model_name=model_name, groups=agent_config.tool_groups if agent_config else None, subagent_enabled=subagent_enabled, app_config=resolved_app_config)
configured_tools = raw_tools + extra_tools
if non_interactive:
    configured_tools = [tool for tool in configured_tools if tool.name not in _NON_INTERACTIVE_DISABLED_TOOL_NAMES]
authorization_candidates = [*configured_tools]
if skill_setup.describe_skill_tool:
    authorization_candidates.append(skill_setup.describe_skill_tool)
if should_use_memory_tools(resolved_app_config.memory):
    _append_memory_tools_without_name_conflicts(authorization_candidates)`,
      guide: {
        question: "Lead Agent 的可用工具为什么会随本次运行配置发生变化？",
        focus: [
          {
            needle: "configured_tools = raw_tools + extra_tools",
            explanation: "基础工具与额外工具先合并，候选集合来自运行时解析结果而不是全局常量。",
          },
          {
            needle:
              "    configured_tools = [tool for tool in configured_tools if tool.name not in _NON_INTERACTIVE_DISABLED_TOOL_NAMES]",
            explanation: "非交互模式会主动移除需要人类参与的工具，运行模式直接收窄能力边界。",
          },
          {
            needle: "    _append_memory_tools_without_name_conflicts(authorization_candidates)",
            explanation: "只有配置选择工具式 Memory 时，记忆工具才会在去重后进入授权候选。",
          },
        ],
        conclusion:
          "Lead Agent 看到的工具集合由模式、扩展和 Memory 配置共同生成，并非部署中所有工具的全集。",
      },
    },
    {
      id: "01-run-request",
      language: "python",
      label: "gateway/routers/thread_runs.py · RunCreateRequest",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/app/gateway/run_models.py",
      code: `class RunCreateRequest(BaseModel):
    """Validated run request used by both HTTP and internal launch paths."""

    model_config = ConfigDict(extra="forbid")

    assistant_id: str | None = Field(default=None, description="Agent / assistant to use")
    input: dict[str, Any] | None = Field(default=None, description="Graph input (e.g. {messages: [...]})")
    command: dict[str, Any] | None = Field(default=None, description="LangGraph Command")
    metadata: dict[str, Any] | None = Field(default=None, description="Run metadata")`,
      guide: {
        question: "Gateway 创建 Run 时接收的是模型消息，还是完整的运行请求？",
        focus: [
          {
            needle: '    model_config = ConfigDict(extra="forbid")',
            explanation: "请求模型拒绝未声明字段，Gateway 先按明确协议校验运行输入。",
          },
          {
            needle:
              '    input: dict[str, Any] | None = Field(default=None, description="Graph input (e.g. {messages: [...]})")',
            explanation: "messages 只是 graph input 的一种内容，并不等于整个 HTTP 请求。",
          },
          {
            needle:
              '    metadata: dict[str, Any] | None = Field(default=None, description="Run metadata")',
            explanation: "运行管理元数据与图输入分字段保存，生命周期和消费者并不相同。",
          },
        ],
        conclusion:
          "RunCreateRequest 同时承载 Agent 选择、图输入、命令和管理元数据，Gateway 不会把整个请求原样发给模型。",
      },
    },
    {
      id: "01-run-context",
      language: "python",
      label: "runtime/runs/worker.py · RunContext",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/runtime/runs/worker.py",
      code: `@dataclass(frozen=True)
class RunContext:
    """Infrastructure dependencies for a single agent run.

    Groups checkpointer, store, and persistence-related singletons so that
    \`\`run_agent\`\` (and any future callers) receive one object instead of a
    growing list of keyword arguments.
    """

    checkpointer: Any
    store: Any | None = field(default=None)
    event_store: Any | None = field(default=None)
    run_events_config: Any | None = field(default=None)
    thread_store: Any | None = field(default=None)
    mcp_task_repo: Any | None = field(default=None)
    app_config: AppConfig | None = field(default=None)
    extensions: Any | None = field(default=None)
    checkpoint_channel_mode: CheckpointChannelMode = "full"`,
      guide: {
        question: "RunContext 保存的是 Agent 状态，还是执行代码依赖的基础设施？",
        focus: [
          {
            needle: "@dataclass(frozen=True)",
            explanation: "RunContext 是不可变依赖容器，用来稳定传递一次运行所需的服务对象。",
          },
          {
            needle: "    event_store: Any | None = field(default=None)",
            explanation: "事件存储以服务依赖出现，不会因为存在于 context 就进入模型消息。",
          },
          {
            needle: "    thread_store: Any | None = field(default=None)",
            explanation: "线程存储与 checkpointer 并列，表明它们是不同职责的持久化接口。",
          },
        ],
        conclusion:
          "RunContext 聚合 checkpointer、事件和线程存储等基础设施；它供运行代码使用，不是 ThreadState 或模型 Context。",
      },
    },
  ],
  sections: [
    {
      id: "the-scene",
      title: "用一条教学命令标出任务输入",
      eyebrow: "任务输入",
      visual: {
        kind: "system",
        title: "从教学命令到 DeerFlow 运行边界",
        caption:
          "入口先创建 Run，Agent runtime 再调用模型、Middleware 和工具；文件、图状态与运行记录分别保存。",
      },
      paragraphs: [
        '全书使用同一个例子：deerflow --thread sales-review --mode ultra --file sales-notes.pdf "分析销售下滑并生成 sales-review.md"。它集中列出了 thread、模式、附件和目标，便于后续章节逐项跟踪。',
        "这不是 DeerFlow 已发布的 CLI，不能直接复制执行。在真实产品中，用户会在网页里选择模式、上传文件并发送消息；嵌入式应用也可以调用 DeerFlowClient。这里的命令只是一种教学记法。",
        "它对应的真实主链是：thread.submit → POST /runs/stream → start_run → run_agent → agent.astream。前端先把文字、附件和 context 交给 Gateway；Gateway 创建 Run；worker 再执行 Agent 图。第 2 章会把这条链拆开，因此这里不要把教学命令误认成底层真的调用了 shell。",
        "模型负责选择下一步动作；DeerFlow 负责执行动作、保存状态、限制权限并交付结果。项目把模型外的这套运行系统称为 Harness。它解决的是任务执行问题，不改变模型本身的能力。",
        "命令中的 --thread 指定持续对话，--mode 选择运行配置，--file 引用输入材料，引号中的文字是用户目标。后续章节会分别说明这些输入如何进入真实源码。",
      ],
      highlights: ["模型负责选择下一步动作；DeerFlow 负责执行动作、保存状态、限制权限并交付结果。"],
      snippetId: "01-sdk-factory",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "教学命令只是入口记号，真正决定 DeerFlow 能做什么的是 Agent 工厂。先看 create_deerflow_agent 的参数：它究竟只接收模型，还是同时接收运行任务所需的工程依赖？",
        takeaway:
          "函数签名把 provider、checkpointer、store、middlewares 和 runtime features 一并交给工厂，返回的是已装配的 Agent 图，而不是一段模型文字。这正是教学命令随后会进入 Run 与 Harness 主链的原因。",
      },
      note: "模型选择动作，Harness 负责执行、记录、约束和交付。",
    },
    {
      id: "one-call-versus-job",
      title: "模型调用与 Agent 任务的区别",
      eyebrow: "执行模型",
      paragraphs: [
        "一次普通聊天调用很简单：把消息发给模型，等待一段文字，连接结束，事情也结束。销售复盘却可能经历读取文件、发现缺口、搜索资料、比较数据、写初稿、检查引用、改稿和保存文件。每一步都可能产生新的观察，模型必须看到观察后再决定下一步，无法在第一次请求前把整个路径写死。",
        "Agent 循环允许模型根据中间结果继续决策。模型返回工具调用，工具执行搜索或文件操作，再把结果作为消息交回模型。DeerFlow 的 Lead Agent 把 model、tools、middleware 和 state_schema 组装进这个循环。",
        "循环中每一步的输入输出都不同。模型收到用户目标和当前消息，可能先请求 read_file；工具返回文件内容或错误；模型读取新结果后再决定是否搜索、写文件或结束。销售复盘的步骤由运行时决策产生，并未硬编码成固定流程。",
        "如果任务只是计算一个已知表格中的同比变化，普通函数或一次模型调用通常足够。任务需要多次读取、搜索、判断和文件交付时，Run 状态、事件与工具边界才有实际价值。",
      ],
      snippetId: "01-agent-factory",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "“组装进循环”还不够具体：模型本轮能看见哪些工具，必须由运行配置决定。下面沿 Lead Agent 工厂检查工具集合如何从全量列表变成本次 Run 的 final_tools。",
        takeaway:
          "源码先按 enabled_tools 和 Agent 配置筛选工具，再把动态发现结果合入 final_tools。由此可见，工具循环的动作空间不是写死的；同一个模型在不同 Run 中可能获得不同能力边界。",
      },
    },
    {
      id: "three-visible-objects",
      title: "Thread、Run 和 Artifact",
      eyebrow: "核心对象",
      paragraphs: [
        "Thread 保存一段持续对话及其线程状态。Run 表示这段对话中的一次执行：首次生成报告是一条 Run，用户追加条件后的修改是另一条 Run。Artifact 是已经登记并提供给用户的输出文件，例如 sales-review.md。",
        "三者的生命周期不同。关闭网页后，Thread 仍应能被重新打开；某条 Run 可能已经 success、error 或 interrupted；Artifact 则可能在报告生成后继续下载和引用。如果只保存一串消息，系统很难回答“这次执行是否还在跑”“这份文件属于哪次工作”“上一次失败有没有写到一半”。",
        "RunCreateRequest 表明 Gateway 接收的是运行请求。assistant_id 选择 Agent 配置，input 承载图输入，metadata 保存运行管理信息。请求到达后先创建 Run，模型调用发生在后续 worker 执行阶段。",
        "Artifact 也不是聊天里出现一个路径就自动成立。第 7 章会看到，文件先由工具写入 outputs，再通过 present_files 更新 ThreadState.artifacts，前端才有稳定的预览或下载入口。磁盘文件是执行事实，Artifact 是交付事实；把两者分开，系统才能拒绝把临时文件或上传原件误当成最终结果。",
      ],
      highlights: ["磁盘文件是执行事实，Artifact 是交付事实"],
      snippetId: "01-run-request",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "Thread、Run 与 Artifact 分开之后，还要确认入口到底创建哪一个对象。查看 RunCreateRequest，可以直接判断 Gateway 收到的是一条聊天消息，还是包含执行选择的完整运行请求。",
        takeaway:
          "类型定义把 assistant_id、input、config、context 与 metadata 分开承载。Gateway 因而先据此建立 Run；input 中的消息只是图输入的一部分，模型调用要等 worker 接手后才发生。",
      },
    },
    {
      id: "state-snapshot",
      title: "一次运行保存哪些状态",
      eyebrow: "状态",
      paragraphs: [
        "发送前，浏览器手里只有目标文本、附件引用和一个 thread_id。Run 创建后，运行层多出 run_id、pending 或 running 状态、配置与元数据。Agent 工作时，图状态继续增加 AIMessage、ToolMessage、待办和 Artifact 列表。报告写完后，outputs 目录里才出现 sales-review.md，Run 最终进入终态。",
        "四类状态回答不同问题：Thread 标识持续对话；RunRecord 记录一次执行的所有者、时间和状态；ThreadState 保存图继续计算所需的数据；Artifact 列出已经交付的输出。它们通过标识符关联，但并非同一份记录。",
        "RunContext 把 checkpointer、store、event_store、thread_store 和 app_config 组合为一次运行所需的基础设施依赖。它供 run_agent 和 Agent 图使用，不会进入模型消息，也不属于 RunRecord 的状态字段。",
        "判断一份数据属于哪一层，可以检查三个问题：由谁写入、保存多久、由谁读取。RunContext 供执行代码使用，ThreadState 供图节点使用，消息供模型使用，RunRecord 供管理接口使用。",
      ],
      snippetId: "01-run-context",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "这些状态名称容易混在一起。要确定 RunContext 属于哪一层，最直接的方法是看它实际保存的字段：是 messages 与 artifacts，还是执行代码要使用的存储和配置对象？",
        takeaway:
          "RunContext 聚合 checkpointer、事件存储、线程存储和 app_config，说明它是 run_agent 的基础设施容器。它不会发给模型，也不替代 ThreadState 或用于查询状态的 RunRecord。",
      },
    },
    {
      id: "failure-scene",
      title: "为什么 Run 不能依附于 HTTP 连接",
      eyebrow: "故障处理",
      paragraphs: [
        "想象一个更短的实现：收到请求后直接 await 模型循环，等 sales-review.md 写完再返回。演示时可能成功，但只要浏览器刷新、代理超时或进程重启，调用方就只看到连接断了。系统没有独立 run_id，无法可靠回答工作是否仍在继续，也没有统一位置接受停止请求。",
        "更麻烦的是部分成功。搜索已经花了五分钟，报告也写到一半，但 HTTP 连接在最后一步断开。没有 RunRecord，管理接口不知道这次工作存在过；没有事件出口，页面无法区分“正在慢慢执行”和“早已死掉”；没有输出登记，磁盘上即便留下文件，用户也未必能找到。",
        "DeerFlow 先创建 Run，再把 Agent 交给后台 task，正是为了拆开“请求是否还连着”和“工作是否存在”两件事。不过固定 commit 也有边界：活跃 asyncio task 与 abort_event 仍是当前进程内对象，持久化 RunRecord 不会自动变成跨 worker 的执行租约。这一点在第 8 章会展开。",
        "排查时可以按层检查：入口没有创建 Run，检查 Gateway；Run 存在但没有事件，检查 worker 和 StreamBridge；Run 成功但没有报告，检查 Sandbox 和 artifacts；状态存在但页面不显示，检查前端事件消费。",
      ],
    },
    {
      id: "counterfactual",
      title: "Harness 提供哪些工程能力",
      eyebrow: "能力范围",
      paragraphs: [
        "如果没有运行层，用户的一次点击和模型的一次调用被绑成同一件事：无法单独列出、等待、停止或审计工作。如果没有工具边界，模型只能描述“我会读取文件”，却不能真的读取 sales-notes.pdf。如果没有 Sandbox，写文件的位置和权限只能靠提示词约定，错误路径会直接触碰宿主环境。",
        "如果没有 ThreadState 与 checkpoint，下一轮只能依赖不断膨胀的消息文本，工具和中间件无法共享结构化状态。如果没有事件流，长任务只剩一个转圈图标，用户不知道系统是在搜索、写作还是已经失败。如果没有 Artifact 登记，聊天里的一句“报告已生成”也无法证明 sales-review.md 能下载。",
        "Harness 不保证报告结论正确，也不能改善低质量的外部数据。本地 Sandbox 也不等于容器级隔离。它提供执行结构：允许哪些动作、状态如何保存、失败如何呈现。内容质量仍取决于模型、数据、Skill、工具实现和人工检查。",
        "DeerFlow 将自己定位为 Super Agent Harness：它接受开放目标，并为长时间、多工具、文件型任务提供运行环境。理解后续模块时，可以检查它具体负责执行、状态、安全还是交付。",
      ],
    },
    {
      id: "check-understanding",
      title: "本章小结",
      eyebrow: "自测",
      paragraphs: [
        "本章区分了模型调用与 Agent 任务，并介绍了 Thread、Run、ThreadState 和 Artifact。可以用下面三个问题检查这些概念是否已经分清。下一章将继续跟踪请求如何创建 Run。",
      ],
      bullets: [
        "模型已经能生成一篇销售报告，为什么系统仍需要 Run、事件和 Sandbox？",
        "同一个 Thread 里先生成报告、再按新条件修改，为什么应理解成两条 Run？",
        "sales-review.md 已经存在于磁盘时，为什么它还不一定是用户能看到的 Artifact？",
      ],
    },
  ],
};

export default chapter;
