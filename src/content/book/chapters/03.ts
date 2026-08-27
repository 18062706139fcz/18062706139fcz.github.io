import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";

const chapter: BookChapter = {
  slug: "03",
  title: "模型与工具如何完成一项任务",
  subtitle: "每次工具结果都会进入状态，并触发下一轮模型判断",
  dek: "Lead Agent 不会在一次模型调用中直接生成完整结果。模型先选择工具，工具执行后返回 ToolMessage，模型再根据新消息决定下一步。本章跟踪 sales-notes.pdf 从读取到生成 sales-review.md 的状态变化，并说明循环如何结束。",
  englishTitle: "The Lead Agent",
  englishSummary:
    "The lead agent is an assembled runtime, not merely a prompt. DeerFlow resolves the model, filters tools, builds an ordered middleware chain, binds ThreadState, and places tracing at the graph root so every model and tool step belongs to one coherent run.",
  commandTrace: teachingCommandTrace(
    "任务目标：模型判断与工具执行如何循环",
    "graph_input.messages → model → tool_calls → ToolMessage → model",
  ),
  diagram: {
    title: "模型—工具循环中的状态变化",
    caption: "HumanMessage 进入模型；工具调用执行后生成 ToolMessage；更新后的消息再次交给模型。",
    kind: "loop",
    steps: [
      { label: "HumanMessage", detail: "用户目标进入 ThreadState" },
      { label: "AI tool call", detail: "模型选择工具及参数" },
      { label: "ToolMessage", detail: "执行结果或错误回到消息列" },
      { label: "Next decision", detail: "模型继续调用工具或给出最终答复" },
    ],
  },
  map: ["用户目标", "模型判断", "工具观察", "新的状态"],
  englishMap: ["Runtime config", "Middleware chain", "Model and tools", "Thread state"],
  proseTerms: [
    "run_agent",
    "Lead Agent",
    "RunnableConfig",
    "create_agent",
    "AIMessage",
    "ToolMessage",
    "ThreadState",
    "SandboxState",
    "read_file",
    "recursion limit",
  ],
  snippets: [
    {
      id: "03-model-resolution",
      language: "python",
      label: "lead_agent/agent.py · _resolve_model_name",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/lead_agent/agent.py",
      code: `if requested_model_name and app_config.get_model_config(requested_model_name):
    return requested_model_name

if requested_model_name and requested_model_name != default_model_name:
    logger.warning(f"Model '{requested_model_name}' not found in config; fallback to default model '{default_model_name}'.")
return default_model_name`,
      guide: {
        question: "一次 Run 指定不存在的模型名称时，运行时如何决定继续还是失败？",
        focus: [
          {
            needle:
              "if requested_model_name and app_config.get_model_config(requested_model_name):",
            explanation: "只有名称能在 AppConfig 中解析到真实配置时，运行时才直接采用请求值。",
          },
          {
            needle: "return default_model_name",
            explanation: "未知名称在记录告警后落回默认模型，让后续装配仍使用一项有效配置。",
          },
        ],
        conclusion:
          "模型解析先验证具名配置；未知名称回退默认值，而完全没有默认配置则需要在更早的配置边界处理。",
      },
    },
    {
      id: "03-runtime-config",
      language: "python",
      label: "lead_agent/agent.py · _get_runtime_config",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/lead_agent/agent.py",
      code: `def _get_runtime_config(config: RunnableConfig) -> dict:
    """Merge legacy configurable options with LangGraph runtime context."""
    cfg = dict(config.get("configurable", {}) or {})
    context = config.get("context", {}) or {}
    if isinstance(context, dict):
        cfg.update(context)
    return cfg`,
      guide: {
        question: "旧客户端的 configurable 与新的 runtime context 同时存在时，哪一份配置生效？",
        focus: [
          {
            needle: '    cfg = dict(config.get("configurable", {}) or {})',
            explanation: "函数先复制旧 configurable，保留兼容调用方已经提交的运行选项。",
          },
          {
            needle: "        cfg.update(context)",
            explanation: "随后用 runtime context 更新同名键，因此新边界的值拥有更高优先级。",
          },
        ],
        conclusion:
          "运行配置以 configurable 为兼容底座，再由 context 覆盖；迁移过程有明确而可预测的优先级。",
      },
    },
    {
      id: "03-middleware-order",
      language: "python",
      label: "lead_agent/agent.py · middleware order",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/lead_agent/agent.py",
      code: `middlewares = build_lead_runtime_middlewares(**runtime_middleware_kwargs)

# Always inject current date (and optionally memory) as <system-reminder> into the
# first HumanMessage to keep the system prompt fully static for prefix-cache reuse.
from deerflow.agents.middlewares.dynamic_context_middleware import DynamicContextMiddleware

middlewares.append(DynamicContextMiddleware(agent_name=agent_name, app_config=resolved_app_config))`,
      guide: {
        question: "日期和长期记忆为什么由 Middleware 追加，而不直接拼进固定系统提示？",
        focus: [
          {
            needle: "middlewares = build_lead_runtime_middlewares(**runtime_middleware_kwargs)",
            explanation: "Lead Agent 先构造公共运行链，线程、Sandbox 和工具边界已经在其中确定。",
          },
          {
            needle:
              "middlewares.append(DynamicContextMiddleware(agent_name=agent_name, app_config=resolved_app_config))",
            explanation: "动态上下文作为独立组件追加，只负责本次会话会变化的信息注入。",
          },
        ],
        conclusion:
          "固定系统提示保持可缓存，日期和可选记忆由 DynamicContextMiddleware 在运行边界单独加入。",
      },
    },
    {
      id: "03-thread-state",
      language: "python",
      label: "agents/thread_state.py · ThreadState",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/thread_state.py",
      code: `class ThreadState(AgentState):
    sandbox: SandboxStateField
    thread_data: NotRequired[ThreadDataState | None]
    title: NotRequired[str | None]
    artifacts: Annotated[list[str], merge_artifacts]
    todos: Annotated[list | None, merge_todos]
    goal: Annotated[GoalState | None, merge_goal]
    uploaded_files: NotRequired[list[dict] | None]
    viewed_images: Annotated[dict[str, ViewedImageData], merge_viewed_images]  # image_path -> metadata (no base64)
    promoted: Annotated[PromotedTools | None, merge_promoted]
    delegations: Annotated[list[DelegationEntry], merge_delegations]
    skill_context: Annotated[list[SkillEntry], merge_skill_context]
    summary_text: NotRequired[str | None]
    background_tasks: NotRequired[list[BackgroundTaskState]]`,
      guide: {
        question: "为什么 DeerFlow 的 ThreadState 不只保存一串聊天消息？",
        focus: [
          {
            needle: "class ThreadState(AgentState):",
            explanation:
              "ThreadState 扩展基础 AgentState，保留 messages 之外的 DeerFlow 运行字段。",
          },
          {
            needle: "    artifacts: Annotated[list[str], merge_artifacts]",
            explanation: "Artifact 使用独立 reducer 合并，文件交付事实不会被塞进普通消息文本。",
          },
          {
            needle: "    delegations: Annotated[list[DelegationEntry], merge_delegations]",
            explanation: "委派账本拥有结构化字段，使摘要消息后仍能保存子任务关系。",
          },
        ],
        conclusion:
          "ThreadState 把 Sandbox、Artifact、委派和技能引用作为可合并状态保存，模型消息只是其中一部分。",
      },
    },
  ],
  sections: [
    {
      id: "factory-not-singleton",
      title: "run_agent 如何装配 Lead Agent",
      eyebrow: "运行配置",
      paragraphs: [
        "第 2 章停在 run_agent 即将调用图的位置。现在用户消息仍是“读取 sales-notes.pdf，补充调研并生成 sales-review.md”。worker 不会拿一个全局 Agent 单例直接跑，而是根据这条 Run 的配置装配 Lead Agent：选择模型、加载工具、排列中间件，并绑定 ThreadState。",
        "LangChain 的 create_agent 提供基础循环：模型返回工具调用后执行工具，再把结果交回模型。DeerFlow 在此基础上选择模型、工具、系统提示、中间件和线程状态。",
        "Lead Agent 由工厂函数根据一次运行的 RunnableConfig 构建。工厂读取 model_name、thinking_enabled、agent_name、plan mode 与 AppConfig，再解析模型、加载自定义 Agent 配置、筛选工具并组装中间件。不同线程可以共享代码，却拥有不同的运行选择。",
        "这种按运行装配的方式避免把请求级参数写进全局变量。模型选择、思考开关和自定义 Agent 都可能随请求变化；如果它们在进程启动时冻结，多租户服务会发生串扰，测试也难以隔离。稳定的配置对象可以缓存，变化的 context 必须跟着 Run 走。",
        "_get_runtime_config 同时读取旧的 configurable 与新的 runtime context，并让 context 覆盖同名键。这是兼容层，也是迁移边界：旧客户端还能工作，新代码逐步转向更清楚的 context，不需要一次性改完所有调用方。",
        "工厂最后调用 create_agent。此前解析出的 model、tools、middleware 顺序和 ThreadState 共同决定本次运行行为。_get_runtime_config 的输入是 RunnableConfig，返回的合并配置会继续用于模型解析、工具筛选和中间件构建。",
      ],
      snippetId: "03-runtime-config",
    },
    {
      id: "model-is-a-policy",
      title: "模型如何发起工具调用",
      eyebrow: "循环",
      visual: {
        kind: "agent-loop",
        title: "模型与工具怎样形成一轮又一轮",
        caption:
          "模型返回 tool call，工具执行结果以 ToolMessage 写回状态；模型不再请求工具时，循环进入最终回复。",
      },
      paragraphs: [
        "模型看到用户目标和工具 schema 后，可能返回 AIMessage：文本只说“我先读取资料”，同时带有 read_file 的 tool call，参数指向 sales-notes.pdf。此时报告尚未生成；图根据 tool call 转入工具节点，真正读取文件。",
        "工具把内容或错误包装成匹配 tool_call_id 的 ToolMessage，再追加到 messages。下一次模型调用会同时看到 HumanMessage、发起调用的 AIMessage 和新 ToolMessage。这时模型才有证据决定搜索哪些公开资料，或先向用户澄清文件问题。",
        "DeerFlow 允许 config.yaml 配置多个具名模型。一次 Run 可以请求其中一个，自定义 Agent 也能声明默认模型；若都没有指定，就使用列表第一个。名称无效时，系统记录警告并回退默认模型，而不是在已经创建线程后突然报一个难以理解的 provider 错误。",
        "模型工厂还处理不同 provider 的构造差异、思考能力和流式 usage。Lead Agent 不直接依赖某一家 SDK，只依赖 LangChain ChatModel 接口。这样模型切换发生在配置层，循环、中间件与工具不需要知道请求去了 OpenAI、火山引擎还是本地 vLLM。",
        "模型名称回退只处理请求了未知名称的情况。如果系统没有任何模型配置，_resolve_model_name 会直接抛出 ValueError。前者可以使用默认模型继续运行，后者必须修复部署配置。",
        "思考模式也遵循能力声明。请求可以打开 thinking，但模型若不支持，运行时应降级而不是拼接未经验证的私有参数。DeerFlow 把 supports_thinking 等元数据放在模型配置中，让 UI、Agent 与 provider 使用同一事实来源。",
      ],
      highlights: ["工具把内容或错误包装成匹配 tool_call_id 的 ToolMessage，再追加到 messages。"],
      snippetId: "03-model-resolution",
    },
    {
      id: "middleware-order",
      title: "中间件顺序如何影响执行",
      eyebrow: "控制流",
      paragraphs: [
        "Lead Agent 的中间件不是随意列表。ThreadData 必须先提供 thread_id，Uploads 才能解析线程文件；摘要应尽早缩短上下文，图片解析要在澄清判断前完成；工具错误要先转换为 ToolMessage，模型才有机会修正。源码在工厂上方直接写下这些顺序约束。",
        "每个中间件只处理一个横切问题：Title 生成标题，Memory 排队更新记忆，Todo 管计划状态，LoopDetection 识别重复调用，SafetyFinishReason 处理供应商安全终止，TokenUsage 记录成本。单个模块容易测试，组合顺序则由工厂统一负责。",
        "自定义中间件可以被注入，但不能假设自己是唯一处理者。它应声明需要的 state 字段，使用 runtime context 获取请求信息，并返回局部状态补丁。若直接改全局对象或依赖某个模糊位置，升级内置链时就会出现隐蔽冲突。",
        "调试时可以按中间件顺序定位：模型没有看到上传文件，检查 ThreadData 和 Uploads；旧消息没有触发摘要，检查 trigger 与消息预算；工具异常直接终止 Run，检查工具错误处理中间件是否实际包住调用。",
      ],
      snippetId: "03-middleware-order",
    },
    {
      id: "state-is-contract",
      title: "read_file 前后的消息状态",
      eyebrow: "ThreadState",
      paragraphs: [
        "调用前的最小快照是 messages=[HumanMessage(分析 sales-notes.pdf)]。模型决定读文件后，状态变成 HumanMessage + AIMessage(tool_call=read_file)。工具成功后再增加 ToolMessage(content=文件内容或摘要)。下一轮模型读取三条消息，可能继续调用搜索工具，而不是从头猜目标。",
        "create_agent 绑定 ThreadState，而不是只使用默认 messages。DeerFlow 在线程状态中增加 sandbox、thread_data、todo、artifacts 等字段。模型循环、中间件和工具通过这些字段交换信息，不需要互相保存对象引用。",
        "状态必须能被 checkpoint 序列化。可以重建的服务对象不应放进去，应该放稳定 id 和简单数据。例如 SandboxState 保存 sandbox_id，真正的 provider 由运行时根据 id 取得；Artifact 保存路径与元数据，而不是打开的文件句柄。",
        "只保存可序列化数据后，checkpoint 才能重建图状态。闭包、客户端和锁无法通过 checkpoint 还原，应留在运行时服务中。读取 checkpoint 也不会让新 worker 自动接管旧 task；恢复仍需要入口和所有权逻辑。",
        "状态也需要所有权。Lead Agent 可以更新主线程目标和产出；子 Agent 获得收窄后的任务与必要的 sandbox/thread data，但不会自动取得所有父状态。边界越明确，委派越不容易把无关记忆、权限或巨大上下文带过去。",
      ],
      snippetId: "03-thread-state",
    },
    {
      id: "how-the-loop-stops",
      title: "工具失败后循环如何处理",
      eyebrow: "错误处理",
      paragraphs: [
        "假设 read_file 收到错误路径，底层抛出 FileNotFoundError。若异常直接越过工具节点，整条 Run 会进入 error，模型只来得及说“我要读文件”，没有机会发现路径问题。工具错误处理中间件会尽量把可解释异常变成 ToolMessage，让模型改路径、列目录或向用户澄清。",
        "转换错误不等于伪造成功。ToolMessage 应明确说明动作失败，模型也可能再次判断错误。Harness 只是把局部故障带回决策循环；无法恢复的 provider 故障、Sandbox 崩溃或运行时异常仍会终止 Run，并进入 worker 的错误结算。",
        "最普通的停止是模型返回不含工具调用的最终消息。图没有下一条工具边，Run 进入结算。这个出口表达模型认为目标已完成，但系统仍要等待中间件后处理、checkpoint 和事件落盘。",
        "运行时还提供受限停止：recursion limit 限制轮数，SubagentLimit 限制委派数量，LoopDetection 识别无进展的重复调用，工具预算限制输出大小，取消信号要求循环在可检查位置退出。这些机制防止循环持续消耗资源。",
        "异常停止包括 provider 错误、安全 finish reason、工具异常和沙箱故障。DeerFlow 尽量把可恢复错误变成模型可见的 ToolMessage，让下一轮修正；无法恢复的错误才终止 Run，并把机器可读状态与人能理解的解释一起送入事件流。",
        "判断一次停止是否正确，不能只看最后一句回复。还要看 Run 状态、最后 checkpoint、是否存在未配对 tool call、Artifact 是否登记，以及终止事件是否送达。Lead Agent 的职责在最后一条 AIMessage 之后仍然继续，直到 Harness 完成结算。",
      ],
      highlights: [
        "最普通的停止是模型返回不含工具调用的最终消息。图没有下一条工具边，Run 进入结算。",
      ],
      note: "模型决定我还要不要调用工具；Harness 决定这次运行还能不能继续。两种停止权必须同时存在。",
    },
    {
      id: "counterfactual",
      title: "模型、工具与运行时各自负责什么",
      eyebrow: "职责划分",
      paragraphs: [
        "模型需要根据 sales-notes.pdf 的实际内容调整调查方向，因此工具结果必须作为配对的 ToolMessage 返回。缺少 ToolMessage 时，模型无法确认动作是否成功，可能重复读取或继续使用错误路径。",
        "ThreadState 为待办、文件和工具发现结果提供线程级存储，并允许 checkpointer 保存图状态。轮数限制、循环检测和取消边界则负责在模型重复调用但没有新结果时结束运行。",
        "责任可以这样切开：决定“先读访谈还是先搜行业数据”的是模型；决定 read_file 能否触碰某路径的是工具与 Sandbox；决定错误是否反馈、循环是否超限的是中间件和图运行时。任何一层都不等于完整 Agent。",
      ],
    },
    {
      id: "check-understanding",
      title: "本章小结",
      eyebrow: "自测",
      paragraphs: [
        "Lead Agent 由运行配置动态装配，模型和工具通过 AIMessage 与 ToolMessage 交换结果，ThreadState 保存可继续计算的数据，运行时负责限制和结算。下一章将说明 Middleware 如何在每一步调用前后介入。",
      ],
      bullets: [
        "模型返回 read_file 的 tool call 后，为什么 Run 还没有完成？",
        "ThreadState 里的 artifacts 与 messages 分开，分别让哪类消费者使用？",
        "工具异常被转换成 ToolMessage 后，为什么仍不能说工具调用成功了？",
      ],
    },
  ],
};

export default chapter;
