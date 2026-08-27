import type { BookChapter } from "../types";

const chapter: BookChapter = {
  slug: "01",
  title: "它是什么",
  subtitle: "从 Deep Research 到 Super Agent Harness",
  dek: "DeerFlow 不是一条固定工作流，而是一套让 Agent 在分钟到小时尺度上持续研究、编码和创作的运行底座。先把这个定位弄清，后面的每个模块才会落在正确位置。",
  englishTitle: "What DeerFlow Is",
  englishSummary:
    "DeerFlow is an open-source super-agent harness rather than a fixed research workflow. This chapter maps the product surface to the runtime underneath it: a lead agent, middleware, tools and skills, sub-agents, a sandbox, persistence, and streaming delivery.",
  diagram: {
    title: "Super Agent Harness 总览",
    caption: "一次目标如何穿过产品入口，进入可扩展、可恢复的 Agent 运行时。",
    kind: "layers",
    steps: [
      { label: "UI", detail: "目标、附件与实时反馈" },
      { label: "Gateway", detail: "线程、Run 与事件入口" },
      { label: "Lead Agent", detail: "模型、中间件与能力装配" },
      { label: "Runtime", detail: "Sandbox、状态与持久化" },
    ],
  },
  map: ["用户目标", "Lead Agent", "可扩展能力", "可恢复产出"],
  englishMap: ["User goal", "Lead agent", "Extensible capabilities", "Durable output"],
  snippets: [
    {
      id: "01-sdk-factory",
      language: "python",
      label: "agents/factory.py · create_deerflow_agent",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/agents/factory.py",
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
    checkpointer: BaseCheckpointSaver | None = None,
    name: str = "default",
) -> CompiledStateGraph:`,
    },
    {
      id: "01-agent-factory",
      language: "python",
      label: "lead_agent/agent.py · tool assembly",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/agents/lead_agent/agent.py",
      code: `raw_tools = get_available_tools(model_name=model_name, groups=agent_config.tool_groups if agent_config else None, subagent_enabled=subagent_enabled, app_config=resolved_app_config)
filtered = filter_tools_by_skill_allowed_tools(raw_tools + extra_tools, skills_for_tool_policy)
final_tools, setup = _assemble_deferred(filtered, enabled=resolved_app_config.tool_search.enabled)`,
    },
    {
      id: "01-run-request",
      language: "python",
      label: "gateway/routers/thread_runs.py · RunCreateRequest",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/app/gateway/routers/thread_runs.py",
      code: `class RunCreateRequest(BaseModel):
    assistant_id: str | None = Field(default=None, description="Agent / assistant to use")
    input: dict[str, Any] | None = Field(default=None, description="Graph input (e.g. {messages: [...]})")
    command: dict[str, Any] | None = Field(default=None, description="LangGraph Command")
    metadata: dict[str, Any] | None = Field(default=None, description="Run metadata")`,
    },
    {
      id: "01-run-context",
      language: "python",
      label: "runtime/runs/worker.py · RunContext",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/runtime/runs/worker.py",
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
    app_config: AppConfig | None = field(default=None)`,
    },
  ],
  sections: [
    {
      id: "not-a-pipeline",
      title: "先改掉一个旧印象：它不是研究流水线",
      eyebrow: "定位",
      paragraphs: [
        "DeerFlow 的名字来自 Deep Exploration and Efficient Research Flow，早期版本也确实以深度研究为中心。但 2.0 重新实现了整个系统：主角不再是一张把搜索、写作、报告串起来的固定图，而是一个能根据目标临场决定下一步的 Agent Harness。研究只是它擅长的一类任务，不再是架构边界。",
        "所谓 Harness，可以理解为模型之外的运行装备。模型负责判断与生成；Harness 负责给它状态、工具、文件系统、上下文预算、委派通道、恢复点和对外事件。缺少这些装备，模型只能完成短对话；把它们接好，模型才可能稳定地工作几十轮，并在中途失败后留下可解释的现场。",
        "这也解释了仓库为什么同时存在 Gateway、Lead Agent、中间件、技能、子 Agent、Sandbox 和持久化模块。它们不是为了把简单问题复杂化，而是分别回答长时任务必然遇到的问题：请求从哪里进来，当前状态是什么，能力如何扩展，危险动作在哪里执行，任务如何拆分，结果怎样保存。",
        "阅读 DeerFlow 时，最容易犯的错是寻找一条唯一的业务主链。更准确的读法是寻找边界：Gateway 管协议和运行；Agent 管决策；中间件管每轮前后的横切逻辑；工具管动作；Sandbox 管隔离；Runtime 管事件和恢复。这些边界拼起来才是产品。",
      ],
      snippetId: "01-sdk-factory",
      note: "一句话心智模型：DeerFlow = 模型的判断力 + Harness 的持续执行能力。",
    },
    {
      id: "one-agent-many-capabilities",
      title: "核心不是很多 Agent，而是一个有装备的 Lead Agent",
      eyebrow: "核心",
      paragraphs: [
        "外部看起来，DeerFlow 能搜索网页、改代码、生成演示文稿、调用 MCP、委派子任务。内部并没有为每种场景硬编码一条流程。Lead Agent 通过 LangChain 的 create_agent 建立模型—工具循环，再把 DeerFlow 的工具集、中间件链和 ThreadState 接入这个循环。",
        "代码片段里最重要的不是 create_agent 这个函数名，而是四个实参同时出现：model 决定推理能力，tools 决定可执行动作，middleware 决定每轮的上下文和护栏，state_schema 决定哪些信息能跨步骤保存。换模型不会自动获得文件系统；加工具也不会自动得到可靠恢复。能力来自组合。",
        "Lead Agent 仍然可以创建或调用子 Agent，但委派是它的一项工具，而不是产品的唯一组织方式。主 Agent 保留目标、用户对话和最终交付责任；子 Agent 只在边界清楚、上下文可以收窄时接手局部工作。这样既能并行，又不会把整段对话复制给每个执行者。",
        "因此，自定义 DeerFlow 通常不需要修改循环本身。你可以换模型、调整系统提示、允许不同技能、增减工具组，甚至注入自定义中间件。稳定的 Harness 留在原地，变化发生在清晰的插槽里，这是 2.0 比固定工作流更重要的扩展方式。",
      ],
      snippetId: "01-agent-factory",
    },
    {
      id: "thread-run-artifact",
      title: "三个对象撑起外部体验：Thread、Run、Artifact",
      eyebrow: "对象",
      paragraphs: [
        "用户看到的是一次对话，运行时看到的是三个不同生命周期。Thread 是可持续的工作空间，保存消息、检查点和线程级元数据；Run 是某次从输入到停止的执行，有 pending、running、success、error 等状态；Artifact 是需要被单独展示或下载的文件与结果。",
        "把 Thread 和 Run 分开，系统才能讨论并发策略。固定版本真正执行的是 reject、interrupt 和 rollback；请求模型还保留 enqueue、checkpoint_id、after_seconds 与 on_completion 等兼容字段，但 start_run 尚未把它们接入执行。读协议模型时必须区分“接口可接收”与“运行时已实现”。",
        "Artifact 又解决了消息与文件的边界。长报告、网页、图片和演示文稿不适合全部塞进聊天文本；工具把文件写入工作目录，再通过 present_file 等能力把它登记为交付物。前端可以预览、下载或继续引用，消息只承担解释和索引。",
        "这三个对象也给故障定位提供坐标：对话内容不对，先看 Thread 状态；某次执行卡住，查 Run 与事件；文件丢失，查 Artifact 和 Sandbox 路径。若所有内容都混在消息数组里，恢复和排查都会迅速变得不可控。",
      ],
      snippetId: "01-run-request",
    },
    {
      id: "long-horizon-cost",
      title: "长时任务的代价：更多边界，而不是更长 Prompt",
      eyebrow: "取舍",
      paragraphs: [
        "让 Agent 多跑几十轮，并不等于把 recursion_limit 调大。上下文会膨胀，工具可能阻塞，模型会重复尝试，用户可能中途改变目标，服务进程也可能重启。DeerFlow 的复杂度主要来自对这些现实条件的承认。",
        "中间件负责在循环边缘处理摘要、记忆、待办、图片、错误和循环检测；Sandbox 把命令与文件写入隔离环境；checkpoint 保存图状态；事件流把进度送到 Web、TUI 或 IM 渠道。它们共同把一次脆弱的长调用拆成多个可观察、可限制、可恢复的步骤。",
        "这种设计的代价是部署和配置不再只有一个模型密钥。持久服务要考虑数据库、沙箱提供方、事件存储与 stream bridge；当前 RunManager 的活跃 task 仍属于单个进程，多 worker 所有权需要部署层额外设计。DeerFlow 提供内存与本地模式方便试用，但这些后端不等于生产级接管能力。",
        "选择是否使用 DeerFlow，可以用一个简单标准：如果任务只需要一次模型响应，Harness 可能过重；如果任务需要调用多种工具、产出文件、持续数分钟以上、允许中途干预或要求失败后恢复，这些边界会开始回报它们的成本。",
      ],
      bullets: [
        "短问答：直接调用模型通常更合适。",
        "多步骤但确定：普通工作流可能更容易验证。",
        "开放目标、长时执行、工具密集：DeerFlow 的 Harness 开始占优势。",
      ],
      snippetId: "01-run-context",
    },
    {
      id: "reading-map",
      title: "接下来怎么读这本书",
      eyebrow: "路线",
      paragraphs: [
        "下一章从一次真实请求出发，沿 Gateway、RunManager、LangGraph、事件流和前端走完全程。先看动态控制流，再回头拆静态模块，可以避免被文件数量淹没。",
        "第三、四章进入 Lead Agent 与 Context Engineering：前者解释循环怎样被装配，后者解释每轮送进模型的内容怎样被重新组织。第五、六章讨论能力的两种扩展方式——工具/技能与子 Agent。它们解决的问题相邻，但生命周期和信任边界不同。",
        "第七章把视线移到 Sandbox。很多 Agent 介绍停在模型会调用 bash，但真正的工程问题是命令在哪里跑、路径如何映射、进程何时回收、敏感文件怎样保护。最后一章再把 checkpoint、运行记录和流式事件串起来，解释长时任务为什么能被等待和恢复。",
        "每章都采用同一读法：先给系统地图，再跟一条主控制流；代码只截取能说明边界的部分，并链接到主分支完整文件。你不需要背实现细节，但应该在读完后知道出问题时先打开哪个目录。",
      ],
    },
  ],
};

export default chapter;
