import type { BookChapter } from "../types";

const chapter: BookChapter = {
  slug: "03",
  title: "Lead Agent",
  subtitle: "状态、模型循环与停止条件",
  dek: "Lead Agent 的关键不是一段神奇 Prompt，而是把模型、工具、中间件和线程状态装配成同一个可观察循环，并让每种停止都落在明确边界上。",
  englishTitle: "The Lead Agent",
  englishSummary:
    "The lead agent is an assembled runtime, not merely a prompt. DeerFlow resolves the model, filters tools, builds an ordered middleware chain, binds ThreadState, and places tracing at the graph root so every model and tool step belongs to one coherent run.",
  diagram: {
    title: "Lead Agent 循环",
    caption: "运行配置先决定装配结果；状态经过中间件后驱动模型与工具，随后进入下一轮。",
    kind: "loop",
    steps: [
      { label: "Runtime config", detail: "解析模型、Agent 与功能开关" },
      { label: "Middleware", detail: "构建上下文并执行边界策略" },
      { label: "Model ↔ Tools", detail: "推理、调用、观察结果" },
      { label: "ThreadState", detail: "保存消息与跨轮运行事实" },
    ],
  },
  map: ["Runtime config", "Middleware chain", "Model ↔ Tools", "ThreadState"],
  englishMap: ["Runtime config", "Middleware chain", "Model and tools", "Thread state"],
  snippets: [
    {
      id: "03-model-resolution",
      language: "python",
      label: "lead_agent/agent.py · _resolve_model_name",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/agents/lead_agent/agent.py",
      code: `if requested_model_name and app_config.get_model_config(requested_model_name):
    return requested_model_name

if requested_model_name and requested_model_name != default_model_name:
    logger.warning(f"Model '{requested_model_name}' not found in config; fallback to default model '{default_model_name}'.")
return default_model_name`,
    },
    {
      id: "03-runtime-config",
      language: "python",
      label: "lead_agent/agent.py · _get_runtime_config",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/agents/lead_agent/agent.py",
      code: `def _get_runtime_config(config: RunnableConfig) -> dict:
    """Merge legacy configurable options with LangGraph runtime context."""
    cfg = dict(config.get("configurable", {}) or {})
    context = config.get("context", {}) or {}
    if isinstance(context, dict):
        cfg.update(context)
    return cfg`,
    },
    {
      id: "03-middleware-order",
      language: "python",
      label: "lead_agent/agent.py · middleware order",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/agents/lead_agent/agent.py",
      code: `resolved_app_config = app_config or get_app_config()
middlewares = build_lead_runtime_middlewares(app_config=resolved_app_config, lazy_init=True)

# Always inject current date (and optionally memory) as <system-reminder> into the
# first HumanMessage to keep the system prompt fully static for prefix-cache reuse.
from deerflow.agents.middlewares.dynamic_context_middleware import DynamicContextMiddleware

middlewares.append(DynamicContextMiddleware(agent_name=agent_name, app_config=resolved_app_config))

# Add summarization middleware if enabled
summarization_middleware = _create_summarization_middleware(app_config=resolved_app_config)
if summarization_middleware is not None:
    middlewares.append(summarization_middleware)`,
    },
    {
      id: "03-thread-state",
      language: "python",
      label: "agents/thread_state.py · ThreadState",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/agents/thread_state.py",
      code: `class ThreadState(AgentState):
    sandbox: NotRequired[SandboxState | None]
    thread_data: NotRequired[ThreadDataState | None]
    title: NotRequired[str | None]
    artifacts: Annotated[list[str], merge_artifacts]
    todos: Annotated[list | None, merge_todos]
    uploaded_files: NotRequired[list[dict] | None]
    viewed_images: Annotated[dict[str, ViewedImageData], merge_viewed_images]  # image_path -> {base64, mime_type}
    promoted: Annotated[PromotedTools | None, merge_promoted]`,
    },
  ],
  sections: [
    {
      id: "factory-not-singleton",
      title: "入口是工厂，不是全局单例",
      eyebrow: "装配",
      paragraphs: [
        "Lead Agent 由工厂函数根据一次运行的 RunnableConfig 构建。工厂读取 model_name、thinking_enabled、agent_name、plan mode 与 AppConfig，再解析模型、加载自定义 Agent 配置、筛选工具并组装中间件。不同线程可以共享代码，却拥有不同的运行选择。",
        "这种按运行装配的方式避免把请求级参数写进全局变量。模型选择、思考开关和自定义 Agent 都可能随请求变化；如果它们在进程启动时冻结，多租户服务会发生串扰，测试也难以隔离。稳定的配置对象可以缓存，变化的 context 必须跟着 Run 走。",
        "_get_runtime_config 同时读取旧的 configurable 与新的 runtime context，并让 context 覆盖同名键。这是兼容层，也是迁移边界：旧客户端还能工作，新代码逐步转向更清楚的 context，不需要一次性改完所有调用方。",
        "工厂最终调用 create_agent，但那只是收口。真正决定行为的是此前完成的选择：哪一个 model 实例、哪些 tools、怎样排序的 middleware、哪一种 ThreadState。阅读工厂时，应从这些输入反推运行契约，而不是只看最后一行。",
      ],
      snippetId: "03-runtime-config",
    },
    {
      id: "model-is-a-policy",
      title: "模型解析是一条容错策略",
      eyebrow: "模型",
      paragraphs: [
        "DeerFlow 允许 config.yaml 配置多个具名模型。一次 Run 可以请求其中一个，自定义 Agent 也能声明默认模型；若都没有指定，就使用列表第一个。名称无效时，系统记录警告并回退默认模型，而不是在已经创建线程后突然报一个难以理解的 provider 错误。",
        "模型工厂还处理不同 provider 的构造差异、思考能力和流式 usage。Lead Agent 不直接依赖某一家 SDK，只依赖 LangChain ChatModel 接口。这样模型切换发生在配置层，循环、中间件与工具不需要知道请求去了 OpenAI、火山引擎还是本地 vLLM。",
        "回退并不意味着吞掉所有错误。没有任何模型配置时，_resolve_model_name 立即抛出清楚的 ValueError；未知名称才回退。前者是系统无法运行，后者是请求偏好无法满足。把两类问题区分开，运维提示才有行动价值。",
        "思考模式也遵循能力声明。请求可以打开 thinking，但模型若不支持，运行时应降级而不是拼接未经验证的私有参数。DeerFlow 把 supports_thinking 等元数据放在模型配置中，让 UI、Agent 与 provider 使用同一事实来源。",
      ],
      snippetId: "03-model-resolution",
    },
    {
      id: "middleware-order",
      title: "中间件顺序就是控制流的一部分",
      eyebrow: "链路",
      paragraphs: [
        "Lead Agent 的中间件不是随意列表。ThreadData 必须先提供 thread_id，Uploads 才能解析线程文件；摘要应尽早缩短上下文，图片解析要在澄清判断前完成；工具错误要先转换为 ToolMessage，模型才有机会修正。源码在工厂上方直接写下这些顺序约束。",
        "每个中间件只处理一个横切问题：Title 生成标题，Memory 排队更新记忆，Todo 管计划状态，LoopDetection 识别重复调用，SafetyFinishReason 处理供应商安全终止，TokenUsage 记录成本。单个模块容易测试，组合顺序则由工厂统一负责。",
        "自定义中间件可以被注入，但不能假设自己是唯一处理者。它应声明需要的 state 字段，使用 runtime context 获取请求信息，并返回局部状态补丁。若直接改全局对象或依赖某个模糊位置，升级内置链时就会出现隐蔽冲突。",
        "最实用的调试方法是把一次异常行为映射到中间件边界：模型没看到上传文件，查 Uploads 之前是否有 thread data；旧消息没有摘要，查 trigger 与消息预算；工具异常把 Run 打崩，查错误处理中间件是否在澄清之前。顺序本身就是证据。",
      ],
      snippetId: "03-middleware-order",
    },
    {
      id: "state-is-contract",
      title: "ThreadState 是模块间的公共契约",
      eyebrow: "状态",
      paragraphs: [
        "create_agent 绑定 ThreadState，而不是只使用默认 messages。DeerFlow 在线程状态中增加 sandbox、thread_data、todo、artifacts 等字段。模型循环、中间件和工具通过这些字段交换信息，不需要互相保存对象引用。",
        "状态必须能被 checkpoint 序列化。可以重建的服务对象不应放进去，应该放稳定 id 和简单数据。例如 SandboxState 保存 sandbox_id，真正的 provider 由运行时根据 id 取得；Artifact 保存路径与元数据，而不是打开的文件句柄。",
        "这种限制带来一个重要收益：进程重启后，新的 worker 能读取 checkpoint 并继续理解线程。若状态里塞满闭包、客户端和锁，内存中运行看似方便，恢复时却无从还原。可序列化不是存储细节，而是长时 Agent 的架构约束。",
        "状态也需要所有权。Lead Agent 可以更新主线程目标和产出；子 Agent 获得收窄后的任务与必要的 sandbox/thread data，但不会自动取得所有父状态。边界越明确，委派越不容易把无关记忆、权限或巨大上下文带过去。",
      ],
      snippetId: "03-thread-state",
    },
    {
      id: "how-the-loop-stops",
      title: "循环停止有正常、受限和异常三类",
      eyebrow: "停止",
      paragraphs: [
        "最普通的停止是模型返回不含工具调用的最终消息。图没有下一条工具边，Run 进入结算。这个出口表达模型认为目标已完成，但系统仍要等待中间件后处理、checkpoint 和事件落盘。",
        "受限停止来自 Harness：recursion limit 控制最多轮数，SubagentLimit 控制委派总量，LoopDetection 识别无进展重复，工具预算截断过大输出，取消信号要求协作式退出。这些限制不是和模型争夺智能，而是防止不确定循环无限消耗资源。",
        "异常停止包括 provider 错误、安全 finish reason、工具异常和沙箱故障。DeerFlow 尽量把可恢复错误变成模型可见的 ToolMessage，让下一轮修正；无法恢复的错误才终止 Run，并把机器可读状态与人能理解的解释一起送入事件流。",
        "判断一次停止是否正确，不能只看最后一句回复。还要看 Run 状态、最后 checkpoint、是否存在未配对 tool call、Artifact 是否登记，以及终止事件是否送达。Lead Agent 的职责在最后一条 AIMessage 之后仍然继续，直到 Harness 完成结算。",
      ],
      note: "模型决定我还要不要调用工具；Harness 决定这次运行还能不能继续。两种停止权必须同时存在。",
    },
  ],
};

export default chapter;
