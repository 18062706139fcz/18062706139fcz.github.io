import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";

const chapter: BookChapter = {
  slug: "03",
  title: "引号里的目标如何一步步做完",
  subtitle: "模型说“读文件”以后，为什么还能继续思考",
  dek: "命令末尾只有一句目标，内部却不是一次性生成答案。Lead Agent 会反复经历“模型决定—工具执行—结果回到模型”，逐步把 sales-notes.pdf 变成 sales-review.md。这里跟踪每轮消息怎样变化，以及循环究竟在什么条件下停止。",
  englishTitle: "The Lead Agent",
  englishSummary:
    "The lead agent is an assembled runtime, not merely a prompt. DeerFlow resolves the model, filters tools, builds an ordered middleware chain, binds ThreadState, and places tracing at the graph root so every model and tool step belongs to one coherent run.",
  commandTrace: teachingCommandTrace(
    "引号中的目标：怎样被拆成一连串模型判断与工具动作",
    "graph_input.messages → model → tool_calls → ToolMessage → model",
  ),
  diagram: {
    title: "一轮不是一次回答，而是一次状态变化",
    caption: "HumanMessage 进入模型，工具意图被真实执行，ToolMessage 再让模型获得下一次判断依据。",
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
    },
  ],
  sections: [
    {
      id: "factory-not-singleton",
      title: "现场：run_agent 先装配本次运行专属的 Agent",
      eyebrow: "现场",
      paragraphs: [
        "第 2 章停在 run_agent 即将调用图的位置。现在用户消息仍是“读取 sales-notes.pdf，补充调研并生成 sales-review.md”。worker 不会拿一个全局 Agent 单例直接跑，而是根据这条 Run 的配置装配 Lead Agent：选择模型、加载工具、排列中间件，并绑定 ThreadState。",
        "先给答案：LangChain 的 create_agent 提供“模型有工具调用就执行、执行后再回模型”的基本循环；DeerFlow 决定循环本次拿到哪个模型、哪些工具、什么系统提示、哪些中间件和怎样的线程状态。前者像发动机，后者完成整车装配与道路规则。",
        "Lead Agent 由工厂函数根据一次运行的 RunnableConfig 构建。工厂读取 model_name、thinking_enabled、agent_name、plan mode 与 AppConfig，再解析模型、加载自定义 Agent 配置、筛选工具并组装中间件。不同线程可以共享代码，却拥有不同的运行选择。",
        "这种按运行装配的方式避免把请求级参数写进全局变量。模型选择、思考开关和自定义 Agent 都可能随请求变化；如果它们在进程启动时冻结，多租户服务会发生串扰，测试也难以隔离。稳定的配置对象可以缓存，变化的 context 必须跟着 Run 走。",
        "_get_runtime_config 同时读取旧的 configurable 与新的 runtime context，并让 context 覆盖同名键。这是兼容层，也是迁移边界：旧客户端还能工作，新代码逐步转向更清楚的 context，不需要一次性改完所有调用方。",
        "工厂最终调用 create_agent，但那只是收口。真正决定行为的是此前完成的选择：哪一个 model 实例、哪些 tools、怎样排序的 middleware、哪一种 ThreadState。片段的输入是 RunnableConfig，输出是合并后的运行配置；下一位消费者是模型解析、工具筛选和中间件构建。",
      ],
      snippetId: "03-runtime-config",
    },
    {
      id: "model-is-a-policy",
      title: "模型第一次返回的可能不是文字，而是工具调用",
      eyebrow: "循环",
      visual: {
        kind: "agent-loop",
        title: "模型与工具怎样形成一轮又一轮",
        caption:
          "模型先提出 tool call，工具结果成为 ToolMessage 并写回状态；只有不再请求工具时，循环才走向最终回答。",
      },
      paragraphs: [
        "模型看到用户目标和工具 schema 后，可能返回 AIMessage：文本只说“我先读取资料”，同时带有 read_file 的 tool call，参数指向 sales-notes.pdf。此时报告尚未生成；图根据 tool call 转入工具节点，真正读取文件。",
        "工具把内容或错误包装成匹配 tool_call_id 的 ToolMessage，再追加到 messages。下一次模型调用会同时看到 HumanMessage、发起调用的 AIMessage 和新 ToolMessage。这时模型才有证据决定搜索哪些公开资料，或先向用户澄清文件问题。",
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
      title: "状态快照：一次 read_file 前后，messages 多了两条",
      eyebrow: "状态快照",
      paragraphs: [
        "调用前的最小快照是 messages=[HumanMessage(分析 sales-notes.pdf)]。模型决定读文件后，状态变成 HumanMessage + AIMessage(tool_call=read_file)。工具成功后再增加 ToolMessage(content=文件内容或摘要)。下一轮模型读取三条消息，可能继续调用搜索工具，而不是从头猜目标。",
        "create_agent 绑定 ThreadState，而不是只使用默认 messages。DeerFlow 在线程状态中增加 sandbox、thread_data、todo、artifacts 等字段。模型循环、中间件和工具通过这些字段交换信息，不需要互相保存对象引用。",
        "状态必须能被 checkpoint 序列化。可以重建的服务对象不应放进去，应该放稳定 id 和简单数据。例如 SandboxState 保存 sandbox_id，真正的 provider 由运行时根据 id 取得；Artifact 保存路径与元数据，而不是打开的文件句柄。",
        "这种限制带来一个重要收益：checkpoint 能保存图可理解的数据。若状态里塞满闭包、客户端和锁，内存中运行看似方便，读取 checkpoint 时却无从还原。不过能读取状态不等于新 worker 会自动接管旧 task；恢复执行仍需要入口和所有权逻辑。",
        "状态也需要所有权。Lead Agent 可以更新主线程目标和产出；子 Agent 获得收窄后的任务与必要的 sandbox/thread data，但不会自动取得所有父状态。边界越明确，委派越不容易把无关记忆、权限或巨大上下文带过去。",
      ],
      snippetId: "03-thread-state",
    },
    {
      id: "how-the-loop-stops",
      title: "失败现场：工具抛异常以后，循环还能不能继续",
      eyebrow: "失败现场",
      paragraphs: [
        "假设 read_file 收到错误路径，底层抛出 FileNotFoundError。若异常直接越过工具节点，整条 Run 会进入 error，模型只来得及说“我要读文件”，没有机会发现路径问题。工具错误处理中间件会尽量把可解释异常变成 ToolMessage，让模型改路径、列目录或向用户澄清。",
        "转换错误不等于伪造成功。ToolMessage 应明确说明动作失败，模型也可能再次判断错误。Harness 只是把局部故障带回决策循环；无法恢复的 provider 故障、Sandbox 崩溃或运行时异常仍会终止 Run，并进入 worker 的错误结算。",
        "最普通的停止是模型返回不含工具调用的最终消息。图没有下一条工具边，Run 进入结算。这个出口表达模型认为目标已完成，但系统仍要等待中间件后处理、checkpoint 和事件落盘。",
        "受限停止来自 Harness：recursion limit 控制最多轮数，SubagentLimit 控制委派总量，LoopDetection 识别无进展重复，工具预算截断过大输出，取消信号要求协作式退出。这些限制不是和模型争夺智能，而是防止不确定循环无限消耗资源。",
        "异常停止包括 provider 错误、安全 finish reason、工具异常和沙箱故障。DeerFlow 尽量把可恢复错误变成模型可见的 ToolMessage，让下一轮修正；无法恢复的错误才终止 Run，并把机器可读状态与人能理解的解释一起送入事件流。",
        "判断一次停止是否正确，不能只看最后一句回复。还要看 Run 状态、最后 checkpoint、是否存在未配对 tool call、Artifact 是否登记，以及终止事件是否送达。Lead Agent 的职责在最后一条 AIMessage 之后仍然继续，直到 Harness 完成结算。",
      ],
      note: "模型决定我还要不要调用工具；Harness 决定这次运行还能不能继续。两种停止权必须同时存在。",
    },
    {
      id: "counterfactual",
      title: "如果没有模型—工具回路，会失去什么",
      eyebrow: "如果没有它",
      paragraphs: [
        "如果模型只能在第一次调用里给最终文字，它最多根据提示中已有内容猜测销售原因，无法在读取 sales-notes.pdf 后调整调查方向。如果工具执行后不生成配对的 ToolMessage，模型不知道动作是否成功，容易重复读取、凭空引用或在错误路径上循环。",
        "如果没有 ThreadState，各中间件只能把待办、文件和工具发现结果偷偷塞进全局变量；并发线程会互相污染，也无法把图状态交给 checkpointer。如果没有轮数、循环检测和取消边界，一个模型反复调用同一搜索词，就可能一直花费资源而没有新证据。",
        "责任可以这样切开：决定“先读访谈还是先搜行业数据”的是模型；决定 read_file 能否触碰某路径的是工具与 Sandbox；决定错误是否反馈、循环是否超限的是中间件和图运行时。任何一层都不等于完整 Agent。",
      ],
    },
    {
      id: "check-understanding",
      title: "检查你是否真的懂了",
      eyebrow: "检查理解",
      paragraphs: [
        "试着脱离源码回答。下一章会继续追问：上面说“模型看到 HumanMessage 和 ToolMessage”，那么这些消息在真正发给 provider 前，还会被哪些机制改写？",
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
