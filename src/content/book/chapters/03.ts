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
    "_get_runtime_config",
    "_resolve_model_name",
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
      id: "03-agent-assembly",
      language: "python",
      label: "lead_agent/agent.py · create_agent assembly",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/lead_agent/agent.py",
      code: `return create_agent(
    model=create_chat_model(name=model_name, thinking_enabled=thinking_enabled, reasoning_effort=reasoning_effort, app_config=resolved_app_config, attach_tracing=False),
    tools=final_tools,
    middleware=_build_middlewares(config, model_name=model_name, agent_name=agent_name, app_config=resolved_app_config, deferred_setup=setup),
    system_prompt=apply_prompt_template(
        subagent_enabled=subagent_enabled,
        max_concurrent_subagents=max_concurrent_subagents,
        agent_name=agent_name,
        available_skills=set(agent_config.skills) if agent_config and agent_config.skills is not None else None,
        app_config=resolved_app_config,
        deferred_names=setup.deferred_names,
    ),
    state_schema=ThreadState,
)`,
      guide: {
        question: "DeerFlow 把哪些组件交给 create_agent，模型—工具循环从哪里开始？",
        focus: [
          {
            needle: "return create_agent(",
            explanation:
              "工厂返回的是一个已经装配好的 Agent 图；真正运行它发生在 worker 随后的 agent.astream 调用。",
          },
          {
            needle: "    tools=final_tools,",
            explanation: "模型只会看到经过配置、技能策略和延迟发现过滤后的工具集合。",
          },
          {
            needle: "    state_schema=ThreadState,",
            explanation:
              "图使用 DeerFlow 扩展的 ThreadState，因此工具结果之外还能保存 Artifact、Sandbox 和委派等运行事实。",
          },
        ],
        conclusion:
          "DeerFlow 负责选好五项输入并交给 create_agent；反复执行“模型判断—工具执行—状态更新”的循环由生成的 Agent 图提供，不是 DeerFlow 另写的一段 while。",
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
        "第 2 章停在 run_agent 即将启动 Agent 图的位置。任务仍然是“读取 sales-notes.pdf，补充调研并生成 sales-review.md”。接下来不能立刻讨论 read_file，因为 worker 还要先回答一个问题：这一次 Run 究竟使用哪套模型、工具和运行选项？",
        "DeerFlow 没有把 Lead Agent 当成进程级单例。每次运行都会根据 RunnableConfig 重新装配它。这样，同一套服务代码可以让一个线程开启思考模式、另一个线程选择自定义 Agent，而不必修改全局变量。",
        "这段合并只负责确定本次 Run 的输入，并没有创建模型。下一步，工厂会从 cfg 取出 model_name，并把它与 DeerFlow 的模型配置表对照。",
      ],
      snippetId: "03-runtime-config",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "这些请求级选项先经过 _get_runtime_config。它需要同时兼容旧客户端写入的 configurable 和新运行时使用的 context；下面的源码回答的是：两处都出现同一个键时，工厂最终读到哪一个值？",
        takeaway:
          "合并后的 cfg 会继续流向模型解析、工具筛选和中间件构建。代码先复制 configurable，再用 context 更新它，所以新 context 中的同名值优先；只使用旧字段的客户端仍然可以运行。",
      },
    },
    {
      id: "model-selection",
      title: "本次 Run 使用哪个模型",
      eyebrow: "模型选择",
      paragraphs: [
        "合并配置中的 model_name 是本次 Run 的首选值。若请求没有指定，工厂会继续查看自定义 Agent 的默认模型；两处都没有时，才使用全局配置中的默认项。",
        "模型名称确定后，create_chat_model 再处理 provider、思考能力和流式 usage 的差异。后面的 Agent 图只依赖统一的 ChatModel 接口，不需要知道请求最终去了 OpenAI、火山引擎还是本地 vLLM。",
      ],
      snippetId: "03-model-resolution",
      snippetAfterParagraph: 1,
      sourceBridge: {
        setup:
          "这里最容易漏掉的是错误输入：如果客户端传入一个不存在的模型名称，DeerFlow 是让整条 Run 失败，还是改用仍然可用的默认模型？_resolve_model_name 的分支给出了答案。",
        takeaway:
          "requested_model_name 只有能从配置中解析时才会直接返回，否则代码落到 default_model_name。这个回退只处理“请求名称无效但默认模型可用”；部署根本没有默认模型时，工厂仍应报错。",
      },
    },
    {
      id: "agent-loop",
      title: "模型与工具循环从哪里开始",
      eyebrow: "装配与循环",
      visual: {
        kind: "agent-loop",
        title: "模型与工具怎样形成一轮又一轮",
        caption:
          "模型返回 tool call，工具执行结果以 ToolMessage 写回状态；模型不再请求工具时，循环进入最终回复。",
      },
      visualAfterSnippet: true,
      paragraphs: [
        "模型对象准备好以后，工厂还会过滤本次可见的工具、生成系统提示、构建中间件链，并指定线程状态类型。至此，执行 read_file 所需的零件都有了，但它们仍需要被组装成一张可运行的图。",
        "回到 sales-notes.pdf：HumanMessage 先进入模型；模型若决定读取文件，就返回带 read_file tool call 的 AIMessage；工具执行后产生配对的 ToolMessage；下一次模型调用同时看到目标、调用和结果，再决定是否搜索资料。",
        "因此，AIMessage 中出现 tool call 不等于任务已经完成。只有模型在某一轮不再请求工具并给出最终回复，图才离开这条循环；运行时仍要继续做 checkpoint 和事件结算。",
      ],
      highlights: ["AIMessage 中出现 tool call 不等于任务已经完成。"],
      snippetId: "03-agent-assembly",
      snippetAfterParagraph: 1,
      sourceBridge: {
        setup:
          "真正的装配点是 lead_agent/agent.py 最后的 create_agent 调用。这里看不到手写的 while 循环；先看 DeerFlow 究竟把什么交给了 create_agent。",
        takeaway:
          "这五项输入分别是 model、tools、middleware、system_prompt 和 state_schema。DeerFlow 决定每项的具体内容，create_agent 则把它们编译成“调用模型—执行工具—更新状态—再次判断”的 Agent 图。worker 随后调用 agent.astream，循环才真正开始。",
      },
    },
    {
      id: "state-is-contract",
      title: "read_file 前后的状态如何保存",
      eyebrow: "ThreadState",
      paragraphs: [
        "调用前的最小快照是 messages=[HumanMessage(分析 sales-notes.pdf)]。模型决定读文件后，状态变成 HumanMessage + AIMessage(tool_call=read_file)。工具成功后再增加 ToolMessage(content=文件内容或摘要)。下一轮模型读取三条消息，可能继续调用搜索工具，而不是从头猜目标。",
        "这些字段还必须能被 checkpoint 序列化。可以重建的服务对象不应放进去，应该放稳定 id 和简单数据。例如 SandboxState 保存 sandbox_id，真正的 provider 由运行时根据 id 取得；Artifact 保存路径与元数据，而不是打开的文件句柄。",
        "只保存可序列化数据后，checkpoint 才能重建图状态。闭包、客户端和锁无法通过 checkpoint 还原，应留在运行时服务中。读取 checkpoint 也不会让新 worker 自动接管旧 task；恢复仍需要入口和所有权逻辑。",
        "状态也需要所有权。Lead Agent 可以更新主线程目标和产出；子 Agent 获得收窄后的任务与必要的 sandbox/thread data，但不会自动取得所有父状态。边界越明确，委派越不容易把无关记忆、权限或巨大上下文带过去。",
      ],
      snippetId: "03-thread-state",
      snippetAfterParagraph: 1,
      sourceBridge: {
        setup:
          "messages 只记录了模型循环，还不足以描述完整任务。create_agent 因而绑定 DeerFlow 扩展的 ThreadState；下面的类型定义列出了同一条线程还要保存哪些事实。",
        takeaway:
          "源码中的 artifacts 和 delegations 说明了为什么这些数据不能都塞进对话文本：报告文件要交给下载与预览界面，委派记录要供子任务恢复和审计，它们都有自己的合并规则与消费者。",
      },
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
        "Lead Agent 由运行配置动态装配，模型和工具通过 AIMessage 与 ToolMessage 交换结果，ThreadState 保存可继续计算的数据，运行时负责限制和结算。下一章将接住 create_agent 的 middleware 输入，说明中间件如何在模型与工具调用前后介入。",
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
