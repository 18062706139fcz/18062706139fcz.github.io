import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";

const chapter: BookChapter = {
  slug: "05",
  title: "模型实际收到哪些 Context",
  subtitle: "系统提示、消息、文件、工具和摘要来自不同路径",
  dek: "模型不会收到教学命令或数据库中的完整 Thread。DeerFlow 会在运行时组合 system prompt、ThreadState.messages、动态提醒、上传文件说明、工具 schema 和历史摘要。本章说明每类信息从哪里进入、保存多久，以及超出 token 预算后如何处理。",
  englishTitle: "Context Engineering",
  englishSummary:
    "DeerFlow treats context as a constructed runtime input rather than a raw transcript. DynamicContextMiddleware injects memory and the date at the agent boundary, while separate mechanisms bind tools and skills, budget tool output, summarize history, and queue durable memory updates.",
  commandTrace: teachingCommandTrace(
    "--thread 与 --file：哪些内容进入模型请求",
    "ThreadState + uploads + memory + tool schemas → model request",
  ),
  diagram: {
    title: "同一轮模型请求的六个来源",
    caption: "信息从不同路径进入、拥有不同寿命；调试时必须追到最终 provider 请求。",
    kind: "flow",
    steps: [
      { label: "稳定层", detail: "system prompt 与启用的工具 schema" },
      { label: "线程层", detail: "Human、AI、Tool 消息与上传文件提示" },
      { label: "动态层", detail: "首次注入日期与相关长期记忆" },
      { label: "预算层", detail: "摘要历史并外置过大的工具结果" },
    ],
  },
  map: ["静态提示", "运行消息", "动态提醒", "压缩后的请求"],
  englishMap: ["Thread messages", "Dynamic context", "Summarization", "Long-term memory"],
  proseTerms: [
    "system prompt",
    "ThreadState.messages",
    "DynamicContextMiddleware",
    "UploadsMiddleware",
    "provider",
    "trigger",
    "keep",
    "memory_flush_hook",
    "DurableContextMiddleware",
    "ToolOutputBudgetMiddleware",
    "MemoryMiddleware",
  ],
  snippets: [
    {
      id: "04-dynamic-context",
      language: "python",
      label: "dynamic_context_middleware.py",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/middlewares/dynamic_context_middleware.py",
      code: `@override
def before_agent(self, state, runtime: Runtime) -> dict | None:
    result = self._inject(state, runtime)
    self._record_effective_memory(state, result, runtime)
    return result

@override
async def abefore_agent(self, state, runtime: Runtime) -> dict | None:
    # _inject() performs synchronous file I/O (memory JSON loading) and
    # potentially blocking network calls (tiktoken encoding download on
    # first use).  Offload to a thread so the event loop is never blocked
    # — a blocking call here starves all concurrent HTTP handlers (auth,
    # SSE heartbeats, etc.).  See issue #3402.`,
      guide: {
        question: "动态日期和记忆是在每次模型调用前重算，还是在 Agent 入口处理？",
        focus: [
          {
            needle: "def before_agent(self, state, runtime: Runtime) -> dict | None:",
            explanation:
              "同步入口实现的是 before_agent，作用范围是整条 Agent 运行而非每个模型节点。",
          },
          {
            needle: "    result = self._inject(state, runtime)",
            explanation: "注入逻辑读取当前 state 与 runtime，并以状态补丁形式返回动态内容。",
          },
          {
            needle: "    self._record_effective_memory(state, result, runtime)",
            explanation: "实际注入的记忆会被单独记录，便于区分后端存储内容与本轮有效内容。",
          },
        ],
        conclusion:
          "DynamicContext 在 Agent 入口构造一次动态补丁并记录有效记忆，不是每轮模型调用的总上下文重算器。",
      },
    },
    {
      id: "04-summary-factory",
      language: "python",
      label: "lead_agent/agent.py · summarization",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/middlewares/summarization_middleware.py",
      code: `return DeerFlowSummarizationMiddleware(
    **kwargs,
    before_summarization=hooks,
    app_config=resolved_app_config,
    configured_model_name=config.model_name,
    run_model_name=run_model_name,
    anchor_model_name=anchor_name,
    extensions=extensions,
)`,
      guide: {
        question: "摘要为什么需要独立模型信息和摘要前 Hook，而不只是一个 token 阈值？",
        focus: [
          {
            needle: "    before_summarization=hooks,",
            explanation: "摘要前 hooks 可以先保存即将离开活跃窗口的重要信息，例如提交长期记忆。",
          },
          {
            needle: "    configured_model_name=config.model_name,",
            explanation: "摘要模型可单独配置，不必与本次 Lead Agent 正在使用的模型完全相同。",
          },
          {
            needle: "    run_model_name=run_model_name,",
            explanation: "运行模型名称仍被传入，用于在没有独立配置时解析一致的摘要执行选择。",
          },
        ],
        conclusion:
          "Summarization 是带前置 Hook 和模型解析的状态转换，不是到达阈值后随手截断旧消息。",
      },
    },
    {
      id: "04-skill-preservation",
      language: "python",
      label: "durable_context_middleware.py · capture durable references",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/middlewares/durable_context_middleware.py",
      code: `def _capture(self, state: AgentState, runtime: Runtime | None) -> dict | None:
    messages = state["messages"]
    updates: dict = {}
    delegation_update = self._capture_delegations(state, runtime)
    if delegation_update:
        updates.update(delegation_update)
    skills = extract_skills(messages, skills_root=self._skills_root, read_tool_names=self._skill_read_tool_names)
    if skills:
        updates["skill_context"] = skills
    return updates or None`,
      guide: {
        question: "旧工具消息被摘要后，技能和委派信息怎样继续保存在状态里？",
        focus: [
          {
            needle: "    delegation_update = self._capture_delegations(state, runtime)",
            explanation: "中间件先从当前状态提取委派账本，而不是依赖摘要模型记住子任务细节。",
          },
          {
            needle:
              "    skills = extract_skills(messages, skills_root=self._skills_root, read_tool_names=self._skill_read_tool_names)",
            explanation: "已读取技能从原始 messages 中解析为结构化引用，保留名称与稳定路径。",
          },
          {
            needle: '        updates["skill_context"] = skills',
            explanation: "技能引用写入独立 state 字段，原 ToolMessage 被压缩后仍可重新构造上下文。",
          },
        ],
        conclusion:
          "DurableContext 把委派与技能引用提取为结构化状态，使摘要不必永久复制完整旧消息。",
      },
    },
    {
      id: "04-tool-output-budget",
      language: "python",
      label: "tool_output_budget_middleware.py · awrap_tool_call",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/middlewares/tool_output_budget_middleware.py",
      code: `result = await handler(request)
if not self._config.enabled:
    return result
if not _needs_budget(result, self._config):
    return result
outputs_path = _resolve_outputs_path(request)
# _resolve_sandbox only touches runtime.state and the provider's
# in-memory sandbox registry, so it is safe to call on the event
# loop. The actual sandbox I/O (mkdir/write/test) happens inside
# _patch_result, which is offloaded to a worker thread below.
sandbox = _resolve_sandbox(request)
return await asyncio.to_thread(_patch_result, result, self._config, outputs_path, sandbox)`,
      guide: {
        question: "工具已经成功返回时，为什么结果仍可能在进入下一轮模型前被改写？",
        focus: [
          {
            needle: "result = await handler(request)",
            explanation:
              "Middleware 先让真实工具完整执行，预算规则不会限制工具生成原始产物的能力。",
          },
          {
            needle: "if not _needs_budget(result, self._config):",
            explanation: "只有结果超过当前预算策略时才进入外置或截断路径，小结果保持原样。",
          },
          {
            needle:
              "return await asyncio.to_thread(_patch_result, result, self._config, outputs_path, sandbox)",
            explanation: "需要处理的大结果在线程中改写其模型可见表示，避免阻塞事件循环。",
          },
        ],
        conclusion:
          "ToolOutputBudget 保留工具的真实执行结果，只在工具与模型的接缝处缩小下一轮可见表示。",
      },
    },
    {
      id: "04-memory-queue",
      language: "python",
      label: "memory_middleware.py · durable memory queue",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/middlewares/memory_middleware.py",
      code: `# Hand raw messages to the manager; the backend filters to user + final-AI
# turns, validates, detects correction/reinforcement, and enqueues.
get_memory_manager().add(
    thread_id,
    messages,
    agent_name=self._agent_name,
    user_id=user_id,
    trace_id=trace_id,
)

return None`,
      guide: {
        question: "MemoryMiddleware 会自己判断哪些句子值得长期保存吗？",
        focus: [
          {
            needle: "get_memory_manager().add(",
            explanation:
              "Middleware 把捕获工作委托给当前 MemoryManager，而不是内置一套事实抽取规则。",
          },
          {
            needle: "    messages,",
            explanation: "提交对象是本轮原始消息，筛选用户输入与最终回答的责任留给后端。",
          },
          {
            needle: "return None",
            explanation: "Hook 不修改 Agent 最终状态；记忆提交与用户回答使用不同的完成路径。",
          },
        ],
        conclusion:
          "MemoryMiddleware 只提交原始消息和身份信息，过滤、去重和持久化语义由选定后端负责。",
      },
    },
  ],
  sections: [
    {
      id: "context-is-built",
      title: "一次模型请求由哪些内容组成",
      eyebrow: "Context 来源",
      paragraphs: [
        "一次模型请求至少有六个来源：稳定的 system prompt、ThreadState.messages、DynamicContextMiddleware 生成的日期和记忆提醒、UploadsMiddleware 生成的 sales-notes.pdf 说明、绑定到模型的工具 schema，以及摘要后的历史表示。",
        "Context Engineering 要解决的是每类信息何时进入、保存多久、超过预算时如何处理。数据库中的 Thread 是原始数据，最终发送给 provider 的请求才是模型本轮实际看到的内容。",
        "上传文件、技能内容、工具 schema 与 Agent 身份并不是 DynamicContextMiddleware 一次性注入的。它们分别来自 uploads 处理、系统提示构建、工具绑定和 runtime config，来源与寿命都不同。把这些路径分开，才能判断某段信息何时进入模型，也不会把“首次会话注入”误写成“每次模型调用都重算”。",
        "不同信息需要不同策略。系统约束保持稳定，用户目标随线程保存，工具结果按需要保留，较大的文件内容使用路径和摘要引用，可以重新加载的信息不必长期占用 token。",
        "DynamicContextMiddleware 接收 state 和 runtime，返回可选的状态补丁。Uploads、工具绑定和 runtime config 走独立路径，因此“模型没有看到文件”应检查上传文件上下文，而不是只检查动态记忆注入。",
        "因此所谓“模型忘了”，至少有四种不同原因：信息从未注入、注入后被摘要、工具结果因预算只留了路径，或长期记忆尚未异步写成。只有最后一种和记忆队列有关；先检查最终消息快照，才能避免把所有问题都归咎于模型能力。",
      ],
      highlights: ["最终发送给 provider 的请求才是模型本轮实际看到的内容。"],
      snippetId: "04-dynamic-context",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "六类信息并非由一个组件在每轮模型调用前全部重算。先查看 DynamicContextMiddleware 实现的是 before_agent 还是 before_model，才能确定日期与记忆注入的实际频率。",
        takeaway:
          "同步和异步入口都属于 before_agent，并把 _inject 的结果作为状态补丁返回。它在 Agent 入口处理一次动态内容，而不是每个模型节点都重新抓取整份 Context。",
      },
    },
    {
      id: "summarization-is-state-transition",
      title: "摘要如何缩短模型上下文",
      eyebrow: "Summarization",
      paragraphs: [
        "生成 sales-review.md 的过程中，消息列会积累 HumanMessage、AIMessage 和 ToolMessage。触发摘要后，较早的消息由一段摘要表示，近期消息和配置要求保留的内容继续以原文进入模型窗口。",
        "长线程迟早碰到 token 上限。DeerFlow 的 SummarizationMiddleware 根据配置的 trigger 判断何时压缩，再用独立模型把较早消息变成摘要，同时按 keep 规则保留最近内容。原始事实由相应持久层保存，模型窗口里使用的是更短表示；摘要不是把数据库历史物理删除。",
        "触发条件与保留条件必须分开。trigger 回答什么时候需要压缩，keep 回答压缩后哪些原文必须留下。只设阈值不设保留策略，最新工具结果可能刚产生就被改写；只保留最近若干条，也可能在一轮包含巨大工具输出时仍超预算。",
        "摘要前还可以运行 hook。若长期记忆开启，memory_flush_hook 会先把值得保存的事实排入记忆更新，避免它们随着旧消息压缩而只剩模糊概括。这个顺序把当前任务的短期上下文和跨线程使用的长期事实分开处理。",
        "摘要模型标记为 middleware:summarize，并避免在模型层重复绑定 tracing callback。成本统计因此能区分摘要调用和 Lead Agent 调用，同时仍把两者归入同一个图级 trace。",
      ],
      snippetId: "04-summary-factory",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "摘要不是简单删除旧消息。构造 SummarizationMiddleware 时传入的参数可以确认，它除了 trigger 与 keep，还需要哪些模型信息和摘要前 Hook。",
        takeaway:
          "工厂把 before_summarization hooks、独立配置模型和本次运行模型一并交给摘要组件。压缩因此是一项可先保存关键事实、再选择模型执行的状态转换，而不是粗暴截断。",
      },
    },
    {
      id: "skills-survive-compression",
      title: "摘要后如何保留技能与委派信息",
      eyebrow: "Durable Context",
      paragraphs: [
        "技能读取和子任务委派原本都以成对的 tool call 与 ToolMessage 出现在消息列里。若摘要把这些旧消息压掉，模型可能还知道‘做过调查’，却不知道调用过哪个技能、委派给谁、产物或终态在哪里。",
        "下一次模型调用时，中间件把 summary_text、delegations 与 skill_context 渲染成隐藏的 durable context data。它解决的是‘控制事实别随消息压缩消失’，不是把所有旧内容无限保真。需要技能完整规则时，模型仍可按稳定路径重新读取文件。",
        "结构化引用更短，可以验证并重新加载。完整 Skill 正文较长，也可能更新或包含不能改写的约束，因此不适合直接写入摘要。",
      ],
      snippetId: "04-skill-preservation",
      snippetAfterParagraph: 1,
      sourceBridge: {
        setup:
          "要让这些控制事实越过摘要边界，系统必须在旧 ToolMessage 还存在时提取它们。下面看 DurableContextMiddleware._capture 分别从哪里取得委派和技能引用。",
        takeaway:
          "代码把 delegations 与从 messages 解析出的 skills 写进独立状态字段，保存的是名称、路径和账本，而不是整份 SKILL.md。旧消息被压缩后，这些结构化引用仍可从 checkpoint 恢复。",
      },
    },
    {
      id: "tool-output-budget",
      title: "如何处理过大的工具结果",
      eyebrow: "Token 预算",
      paragraphs: [
        "搜索工具可能返回二十万字符的网页正文。全部写入 ToolMessage 会导致下一轮超过窗口上限，也会占用原本留给用户目标、Skill 规则和其他证据的空间。",
        "一次 grep、网页抓取或日志查询可能返回几十万字符。工具执行成功不代表输出应该原样喂给模型。ToolOutputBudgetMiddleware 依据配置限制内容，把过大的结果截断或降级，同时保留模型继续工作的必要提示。",
        "预算发生在工具与模型的接缝处。太早限制会让工具无法生成完整文件，太晚限制则 provider 已经收到超长请求。DeerFlow 区分工具的真实产物与 ToolMessage 表示：文件可以完整留在 Sandbox，消息只携带路径、摘要或有限预览。",
        "错误输出同样需要预算。编译失败可能喷出巨大堆栈，网页工具可能返回错误页 HTML。如果错误处理中间件把所有内容塞回上下文，Agent 会在重复重试中迅速耗尽窗口。限制长度并保留错误类型、命令和尾部信息通常更有用。",
        "预算也不能无限缩小。过度截断会丢失关键证据，导致模型猜测或重复调用。搜索、命令和文件读取应使用不同上限，并允许模型根据文件路径分段读取完整结果。",
      ],
      snippetId: "04-tool-output-budget",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "这里需要区分“工具真实执行结果”和“下一轮模型可见表示”。查看 awrap_tool_call 的先后顺序，可以确认预算逻辑是在工具运行前限制产物，还是在成功返回后改写 ToolMessage。",
        takeaway:
          "源码先 await handler 得到完整结果，只在 _needs_budget 命中时调用 _patch_result。工具可以把完整文件留在 Sandbox，Middleware 只缩小送回模型的内容，并把阻塞 I/O 移到工作线程。",
      },
    },
    {
      id: "memory-is-not-history",
      title: "摘要与长期记忆的职责不同",
      eyebrow: "信息寿命",
      paragraphs: [
        "摘要用于控制当前 Thread 的消息长度，长期记忆用于跨 Thread 保存稳定事实。把摘要直接作为长期记忆，会把本次销售复盘的临时状态带到后续无关任务。",
        "因此记忆可靠性也随后端与 failure policy 变化。DeerMem 可以本地抽取候选事实并排队，OpenViking 可以远程 capture/commit；两者都可能在进程退出或网络失败时丢掉尚未确认的更新。下一次运行只能召回已经成功写入并满足检索条件的内容。",
        "摘要与记忆经常被混淆。摘要服务当前 Thread，目标是让同一任务继续；记忆服务未来 Thread，目标是减少用户重复解释。前者保留控制流和近期证据，后者只保留稳定、高价值事实。把摘要直接当记忆，会把旧任务的临时状态带到新任务。",
        "长期记忆还需要可查看、可修正和可删除。记忆存储应与 checkpoint 分离：清理一个线程不应自动删除所有用户偏好，关闭长期记忆也不应影响 Run 的状态恢复。",
      ],
      highlights: ["摘要用于控制当前 Thread 的消息长度，长期记忆用于跨 Thread 保存稳定事实。"],
      snippetId: "04-memory-queue",
      snippetAfterParagraph: 1,
      sourceBridge: {
        setup:
          "长期记忆还要再划清一条边界：哪些句子值得保存，是 MemoryMiddleware 自己判断，还是交给当前后端？after_agent 的提交代码给出了职责分工。",
        takeaway:
          "MemoryMiddleware 把 thread_id、原始 messages、user_id 和 agent_name 交给 MemoryManager 后直接返回，不在这里抽取事实。筛选、纠正识别、去重和持久化都属于 DeerMem、OpenViking 等后端。",
      },
      note: "历史回答过去说过什么；摘要回答当前任务还需要什么；记忆回答未来任务仍值得知道什么。",
    },
    {
      id: "check-understanding",
      title: "本章小结",
      eyebrow: "自测",
      paragraphs: [
        "排查上下文问题时，应先确定信息来源、注入时机和保存期限。下一章将继续分析长期 Memory 的召回、完成后捕获和摘要前 add_nowait 三条路径。",
      ],
      bullets: [
        "Thread 历史里存在 sales-notes.pdf，为什么模型这一轮仍可能完全看不到它？",
        "摘要与长期记忆分别服务哪个时间范围，为什么不能共用一份文本？",
        "超大工具结果被移到 outputs 并只留摘要时，完整数据和模型可见表示分别在哪里？",
      ],
    },
  ],
};

export default chapter;
