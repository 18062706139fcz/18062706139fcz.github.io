import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";

const commit = "a94b2d88973d9b16ca1e562061fbb7e38c957820";
const source = `https://github.com/bytedance/deer-flow/blob/${commit}/backend/packages/harness/deerflow`;

const chapter: BookChapter = {
  slug: "06",
  title: "DeerFlow 如何读写长期 Memory",
  subtitle: "聊天历史、Checkpoint、摘要和长期记忆解决不同问题",
  dek: "新 Thread 不会自动继承旧 Thread 的全部内容。DeerFlow 在运行开始时召回相关长期记忆，在 Agent 结束后提交本轮消息，并在历史摘要前调用 add_nowait。本章同时说明 DeerMem、OpenViking 自动后端和 OpenViking MCP 的适用边界。",
  englishTitle: "Memory Beyond Chat History",
  englishSummary:
    "DeerFlow separates transcript, checkpointed task state, context summaries, and long-term memory. Recall enters through DynamicContextMiddleware; post-agent capture enters through MemoryMiddleware; pre-compaction capture uses add_nowait. DeerMem is the default backend, while OpenViking is an optional middleware-mode remote backend with a distinct MCP integration surface.",
  commandTrace: teachingCommandTrace(
    "新 Thread：哪些事实可以通过长期 Memory 重新进入 Context",
    "DynamicContextMiddleware recall ↔ MemoryMiddleware capture ↔ memory backend",
  ),
  diagram: {
    title: "长期记忆有三条路径和一个边界",
    caption:
      "运行开始时召回，运行结束后写入，摘要前紧急捕获；后端可以替换，但当前任务状态仍由 Thread/checkpoint 管。",
    kind: "loop",
    steps: [
      { label: "Recall", detail: "后端返回与用户和 Agent 相关的记忆文本" },
      { label: "Inject", detail: "DynamicContext 把它作为隐藏用户层内容加入本轮" },
      { label: "Capture", detail: "MemoryMiddleware 在 Agent 结束后提交原始消息" },
      { label: "Persist", detail: "DeerMem 更新事实，或 OpenViking 提交 Session" },
    ],
  },
  map: ["区分四种保存", "召回进入本轮", "完成后捕获", "后端负责持久化"],
  englishMap: ["Transcript", "Checkpoint", "Summary", "Long-term memory"],
  proseTerms: [
    "DynamicContextMiddleware",
    "_get_memory_context",
    "MemoryManager",
    "injection_enabled",
    "MemoryMiddleware",
    "add_nowait",
    "DeerMem",
    "OpenViking",
    "memory.mode: middleware",
    "OpenViking MCP",
    "fail_open",
    "log_and_drop",
  ],
  snippets: [
    {
      id: "06-recall",
      language: "python",
      label: "middlewares/dynamic_context_middleware.py · memory recall",
      sourceUrl: `${source}/agents/middlewares/dynamic_context_middleware.py`,
      code: `injection_enabled = self._app_config.memory.injection_enabled if self._app_config else True
memory_context = (
    _get_memory_context(
        self._agent_name,
        app_config=self._app_config,
        user_id=resolve_runtime_user_id(runtime),
    )
    if injection_enabled
    else ""
)
current_date = _format_current_date()
date_reminder = _format_current_date_reminder(current_date)

memory_block = memory_context.strip() if memory_context else None

return date_reminder, memory_block`,
      guide: {
        question: "长期记忆已经存进后端时，什么条件决定它会不会进入本轮模型请求？",
        focus: [
          {
            needle:
              "injection_enabled = self._app_config.memory.injection_enabled if self._app_config else True",
            explanation: "召回注入拥有独立开关，后端启用不等于每次运行都自动把记忆送给模型。",
          },
          {
            needle: "        user_id=resolve_runtime_user_id(runtime),",
            explanation: "召回请求使用运行时解析出的用户身份，避免跨用户读取同一份长期记忆。",
          },
          {
            needle: "return date_reminder, memory_block",
            explanation: "日期提醒与记忆块分开返回，调用方可以用不同消息权限处理两类内容。",
          },
        ],
        conclusion:
          "记忆只有在 injection_enabled 开启、身份解析正确且召回成功后，才会作为独立 memory block 进入本轮。",
      },
    },
    {
      id: "06-capture",
      language: "python",
      label: "middlewares/memory_middleware.py · after_agent capture",
      sourceUrl: `${source}/agents/middlewares/memory_middleware.py`,
      code: `@override
def after_agent(self, state: MemoryMiddlewareState, runtime: Runtime) -> dict | None:
    """Queue conversation for memory update after agent completes."""
    add_args = self._resolve_add_args(state, runtime)
    if add_args is None:
        return None
    thread_id, messages, user_id, trace_id = add_args

    # Hand raw messages to the manager; the backend filters to user + final-AI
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
        question: "Agent 已经生成最终回答后，长期记忆的写入从哪里开始？",
        focus: [
          {
            needle:
              "def after_agent(self, state: MemoryMiddlewareState, runtime: Runtime) -> dict | None:",
            explanation: "捕获入口是 after_agent，明确发生在 Agent 循环已经结束之后。",
          },
          {
            needle: "    add_args = self._resolve_add_args(state, runtime)",
            explanation:
              "写入前先统一解析 thread、messages、user 和 trace，缺少必要身份时直接跳过。",
          },
          {
            needle: "    get_memory_manager().add(",
            explanation: "原始消息最终交给当前后端的 add；Middleware 本身不承诺同步持久化完成。",
          },
        ],
        conclusion:
          "最终回答完成后，MemoryMiddleware 才解析身份并调用后端 add；回答成功与记忆写入成功因此是两个状态。",
      },
    },
    {
      id: "06-pre-compaction",
      language: "python",
      label: "memory/summarization_hook.py · add_nowait before compaction",
      sourceUrl: `${source}/agents/memory/summarization_hook.py`,
      code: `def memory_flush_hook(event: SummarizationEvent) -> None:
    """Flush messages about to be summarized into the memory queue.

    Thin, backend-agnostic entry: only the \`\`enabled\`\` + \`\`thread_id\`\` gate
    and \`\`user_id\`\` resolution live here. The backend (via
    \`\`manager.add_nowait\`\`) does the filtering, human/AI validation, and
    correction/reinforcement detection.
    """
    if not get_memory_config().enabled or not event.thread_id:
        return

    user_id = resolve_runtime_user_id(event.runtime)
    get_memory_manager().add_nowait(
        event.thread_id,
        list(event.messages_to_summarize),
        agent_name=event.agent_name,
        user_id=user_id,
    )`,
      guide: {
        question: "消息即将被摘要时，DeerFlow 怎样缩短记忆捕获的等待窗口？",
        focus: [
          {
            needle: "    if not get_memory_config().enabled or not event.thread_id:",
            explanation: "Hook 只检查记忆开关与 thread_id，保持自己不承担后端事实判断。",
          },
          {
            needle: "    get_memory_manager().add_nowait(",
            explanation:
              "即将退出活跃上下文的消息走 add_nowait，表达需要尽快提交而非普通去抖等待。",
          },
          {
            needle: "        list(event.messages_to_summarize),",
            explanation: "提交范围正是本次准备压缩的原始消息，而不是摘要完成后的概括文本。",
          },
        ],
        conclusion:
          "摘要前 Hook 把待压缩原文交给 add_nowait，减少正常压缩流程中的竞争窗口，但不构成持久化事务。",
      },
    },
    {
      id: "06-openviking-boundary",
      language: "python",
      label: "memory/backends/openviking/openviking_manager.py · mode boundary",
      sourceUrl: `${source}/agents/memory/backends/openviking/openviking_manager.py`,
      code: `@classmethod
def from_config(
    cls,
    backend_config: dict[str, Any] | None = None,
    *,
    mode: Literal["middleware", "tool"] = "middleware",
    **host_hooks: Any,
) -> OpenVikingMemoryManager:
    if mode != "middleware":
        raise ValueError("The OpenViking automatic-memory backend supports memory.mode='middleware' only; use OpenViking MCP for explicit model tools")
    instance = cls(backend_config=backend_config or {}, mode=mode)
    hidden_filter = host_hooks.get("should_keep_hidden_message")
    instance._should_keep_hidden_message = hidden_filter if callable(hidden_filter) else None
    return instance`,
      guide: {
        question: "为什么 OpenViking 自动 Memory 不能直接切换到 tool mode？",
        focus: [
          {
            needle: '    mode: Literal["middleware", "tool"] = "middleware",',
            explanation: "工厂签名保留统一后端协议中的 mode 参数，因此能够在边界处显式校验。",
          },
          {
            needle: '    if mode != "middleware":',
            explanation: "任何非 middleware 配置都会进入拒绝分支，而不是静默退化为另一种行为。",
          },
          {
            needle:
              "        raise ValueError(\"The OpenViking automatic-memory backend supports memory.mode='middleware' only; use OpenViking MCP for explicit model tools\")",
            explanation: "错误直接指出显式模型工具属于 OpenViking MCP，避免混淆两条集成面。",
          },
        ],
        conclusion:
          "OpenViking 自动后端只实现 Middleware 式召回与捕获；模型显式操作资源必须配置独立 MCP。",
      },
    },
    {
      id: "06-openviking-config",
      language: "yaml",
      label: "docs/OPENVIKING.md · minimal backend configuration",
      sourceUrl: `https://github.com/bytedance/deer-flow/blob/${commit}/docs/OPENVIKING.md`,
      code: `memory:
  enabled: true
  injection_enabled: true
  shutdown_flush_timeout_seconds: 30
  manager_class: openviking
  mode: middleware
  backend_config:
    base_url: http://127.0.0.1:1933
    owner_user_id: default
    api_key_env: OPENVIKING_API_KEY
    startup_policy: fail_fast
    failure_policy:
      read: fail_open
      write: log_and_drop
    retrieval:
      top_k: 8
      score_threshold: 0.25
      max_injection_chars: 12000
      content_mode: overview
      injection_query: >-
        user profile preferences important entities events ongoing goals
        constraints and prior decisions`,
      guide: {
        question: "OpenViking 自动后端的最小配置同时规定了哪些可靠性边界？",
        focus: [
          {
            needle: "  mode: middleware",
            explanation: "配置明确选择被动召回与捕获路径，与代码中的 mode 校验保持一致。",
          },
          {
            needle: "      read: fail_open",
            explanation: "读取失败时继续运行并使用空记忆，优先保证当前任务可用性。",
          },
          {
            needle: "      write: log_and_drop",
            explanation: "写入失败只记录并丢弃，说明默认方案没有至少一次投递保证。",
          },
        ],
        conclusion:
          "这份配置选择 middleware mode，并把读失败设为降级、写失败设为丢弃；它是 best-effort 记忆而非强一致存储。",
      },
    },
  ],
  sections: [
    {
      id: "four-boxes",
      title: "先区分四种保存机制",
      eyebrow: "概念",
      paragraphs: [
        "第一条教学命令已经在 sales-review Thread 中写出 sales-review.md。几天后，用户换成 --thread next-quarter，再运行类似命令，只补一句‘还是按我习惯的格式写’。如果 DeerFlow 能带回‘先结论、再证据、最后行动项’这条稳定偏好，这才是长期 Memory 发挥作用；原报告写到哪一步，则仍属于旧 Thread 的 checkpoint。",
        "聊天历史保存双方说过什么；ThreadState 和 checkpoint 保存当前任务的执行位置、ToolMessage 与 Artifact；摘要把较旧消息压缩成适合当前窗口的表示；长期 Memory 保存未来 Thread 仍需要的稳定信息。",
        "可以通过保存对象和使用时间区分它们：历史用于回看，checkpoint 用于恢复当前图，摘要用于让同一 Thread 继续推理，长期 Memory 用于在未来 Thread 中减少重复说明。",
        "例如‘本次报告还缺渠道数据’是当前任务状态，适合 todo 或 checkpoint；‘用户偏好报告先给结论、再给证据’可能跨任务稳定，适合长期记忆；sales-notes.pdf 的完整内容属于文件与当前上下文，不应该因为出现过一次就永久注入所有对话。",
        "保存也不等于模型可见。数据库里存在一条历史消息，如果当前 Context builder 没把它放进 provider 请求，模型仍然看不到；OpenViking 服务器里存在一段记忆，如果召回失败或 injection_enabled 关闭，本轮同样不会出现。Memory 要同时解释写入与读取，不能只看存储文件。",
        "模型本轮看到了摘要，也不能证明相同信息已经写入长期 Memory。摘要可以随 checkpoint 帮助当前任务继续，但进程仍可能在异步记忆写入完成前退出。",
        "排查前先确认所需能力：恢复未完成任务检查 Thread 和 checkpoint；跨线程偏好检查长期 Memory；本轮看不到上传文件则检查 Context 和 Uploads。",
      ],
    },
    {
      id: "recall-path",
      title: "读路径：长期记忆如何进入模型请求",
      eyebrow: "召回",
      visual: {
        kind: "memory",
        title: "长期记忆的召回与捕获是两条路",
        caption:
          "运行前 get_context 负责召回，运行后 add 负责捕获；Checkpoint 留在旁边保存当前 Thread 状态，不参与跨线程替代。",
      },
      paragraphs: [
        "假设用户新开 Thread，只说‘按我的惯用格式再做一份销售复盘’。DeerFlow 在 Agent 入口由 DynamicContextMiddleware 获取有效 user_id 和 agent_name，调用 _get_memory_context，后者再通过当前 MemoryManager 取回适合注入的文本。",
        "召回内容不会获得 System 权限。当前实现把框架提供的日期和用户可影响的 Memory 分开：日期留在 SystemMessage，记忆以隐藏的用户层内容进入消息列，避免不可信记忆成为系统规则。",
        "MemoryManager 的 get_context 是后端无关契约。DeerMem 可以从本地结构化事实和检索索引中格式化内容；OpenViking 可以用固定 injection query 查询远程记忆并限制 top_k、score 和最大字符数。Lead Agent 不需要知道后端内部存的是 JSON、Markdown 还是 OpenViking Session。",
        "自动召回使用固定 query，适合带回总体相关的用户和项目背景，不等同于模型针对当前问题自由搜索记忆。需要模型明确选择查询条件时，应评估 tool mode 或 OpenViking MCP。",
        "读失败也有策略。OpenViking 的 read: fail_open 会记录警告并返回空记忆，让销售报告继续生成；read: raise 则把故障抛回 DeerFlow。前者提高可用性，却可能产生‘回答成功但忘了偏好’的静默降级；后者强调一致性，却会让记忆服务故障阻断任务。",
      ],
      snippetId: "06-recall",
      snippetAfterParagraph: 1,
      sourceBridge: {
        setup:
          "后端里存有记忆，不代表本轮一定注入。查看 _get_memory_context 的早退条件，可以分清 memory.enabled 与 injection_enabled 各自控制存储能力还是模型可见性。",
        takeaway:
          "源码把 injection_enabled 作为独立门槛：后端可以继续工作和保存数据，但关闭注入后 get_context 不会把结果加入本轮消息。排查召回缺失时必须分别检查两个开关。",
      },
    },
    {
      id: "write-path",
      title: "写路径：Agent 结束后如何提交消息",
      eyebrow: "捕获",
      paragraphs: [
        "当本轮 Agent 真正结束，MemoryMiddleware 的 after_agent 或 aafter_agent 读取 thread_id、messages、user_id 与 trace_id，然后把原始消息交给 MemoryManager.add/aadd。它本身不在这里把每句话改写成事实，也不承诺同步落盘。",
        "例如“用户负责华东区渠道”或“报告必须分开事实与推测”可能适合长期保存；“把文件写到 sales-review.md”只属于本次任务；工具返回的大段网页也不应原样进入用户记忆。后端过滤和提取规则直接影响记忆质量。",
        "同步路径调用 add，异步图调用 aadd。网络型后端必须在异步边界避免阻塞事件循环；OpenViking 当前把同步 SDK 工作放到线程中。否则一次慢远程写入会拖住 Gateway、SSE 心跳和其他用户请求。",
        "MemoryMiddleware 发生在 Agent 结束后，所以最终回答已生成不代表写入成功。若配置 write: log_and_drop，OpenViking 写失败只记日志，不会把已经完成的 sales-review.md 改成 Run 失败。用户得到报告，但下一条 Thread 可能召回不到本轮新事实。",
        "回答成功和记忆写入成功是两个状态。需要强保证时，应增加可观察的写入状态、重试和 durable outbox。当前 OpenViking 集成不承诺至少一次投递，属于 best-effort 自动记忆。",
      ],
      highlights: ["回答成功和记忆写入成功是两个状态。"],
      snippetId: "06-capture",
      snippetAfterParagraph: 1,
      sourceBridge: {
        setup:
          "after_agent 已经拿到整轮消息，接下来要确认筛选发生在哪一层。下面的 capture 代码是否在 Middleware 中挑选事实，还是把原始 messages 原样交给 MemoryManager？",
        takeaway:
          "代码只收集身份和原始 messages，并调用 manager.add/aadd。用户轮次筛选、最终回复识别、纠正检测、去重与持久化都留给后端，因此 DeerMem 和 OpenViking 可以采用不同流程。",
      },
    },
    {
      id: "pre-compaction-path",
      title: "摘要前为什么调用 add_nowait",
      eyebrow: "压缩前捕获",
      paragraphs: [
        "长 Thread 即将摘要时，较旧 messages 会被压成更短表示。假设最早的 sales-notes.pdf 讨论中包含用户纠正：‘把续费下降与新客下降分开，别合并成销售下滑。’如果记忆队列还没处理这段原文，普通摘要可能只留下‘分析销售下滑’，纠正细节就丢了。",
        "hook 只做 enabled、thread_id 和 user_id 边界，过滤与事实判断仍由后端负责。这保持三条写路径行为一致：正常完成、异步完成与压缩前捕获都不会在 Middleware 层各写一套记忆抽取规则。",
        "OpenViking 对 add_nowait 使用同一 capture/commit 路径，因为它对接受的 capture 都提交；DeerMem 则可以把它当成更急的队列任务。统一接口不保证内部过程相同，只保证调用方能表达‘这批消息即将被压缩’这个意图。",
        "压缩前捕获也不等于写入绝不丢失。进程突然崩溃、远程服务不可达或 log_and_drop 策略仍可能造成损失。它减少正常摘要流程中的竞争窗口，不是事务日志。若错误记忆不可接受，还要设计确认、撤销、版本与审计。",
      ],
      snippetId: "06-pre-compaction",
      snippetAfterParagraph: 1,
      sourceBridge: {
        setup:
          "普通完成写入可能还在去抖窗口里，摘要却马上要替换原文。查看 summarization hook，可以确认它如何表达“这批 messages 即将离开活跃上下文”的紧迫性。",
        takeaway:
          "hook 把 messages_to_summarize 交给 manager.add_nowait，而不是走普通等待路径。它缩短压缩前的竞争窗口，但仍由后端判断事实并完成提交，因此不是事务性持久化保证。",
      },
    },
    {
      id: "openviking-versus-deermem",
      title: "DeerMem、OpenViking 后端与 OpenViking MCP",
      eyebrow: "方案选择",
      paragraphs: [
        "DeerMem 仍是 DeerFlow 默认长期记忆后端。它面向 DeerFlow 自己的结构化事实、用户级摘要、Agent 级事实、检索和管理操作。OpenViking 是可选远程后端，通过维护中的 langchain-openviking adapter 连接独立服务，不需要在 DeerFlow 内复制一套 OpenViking HTTP 协议。",
        "一个 DeerFlow Thread 会稳定映射到一个 OpenViking Session。每次 commit 在同一 Session 内创建归档，而不是每轮新建 Session。用户身份由普通 USER API key 决定，peer 再分隔默认或具名 Agent 的记忆范围；owner_user_id 用来把这把 key 绑定到一个 DeerFlow 用户。",
        "当前集成要求一把 USER key 对应一个 DeerFlow 用户。正常记忆流量不应使用 root key，也不能把任意 account/user header 当作可信身份。第一版自动适配器不负责多用户凭据供应。",
        "OpenViking 自动后端不实现 DeerMem 的 fact CRUD、import/export 或 Settings 记忆文档视图。后端抽象只保证核心 add/get_context 契约，不保证可选管理功能一致。",
        "选择标准如下：需要 DeerFlow 自带的结构化事实和管理能力时使用默认 DeerMem；已有 OpenViking 服务并需要 Session 捕获和远程召回时使用自动后端；需要模型显式浏览或操作 OpenViking 资源时使用 OpenViking MCP。",
      ],
      highlights: ["OpenViking 自动后端当前只接受 memory.mode: middleware。"],
      snippetId: "06-openviking-boundary",
      snippetAfterParagraph: 1,
      sourceBridge: {
        setup:
          "OpenViking 同时出现在自动 Memory 和 MCP 两条集成路径中，最容易被误写成可互换模式。查看 manager.from_config 的校验，确认自动后端是否接受 tool mode。",
        takeaway:
          "OpenViking 自动后端当前只接受 memory.mode: middleware。源码明确拒绝 tool mode，并把显式工具使用指向 OpenViking MCP；supports_search 不能把被动召回路径变成通用 memory tools。",
      },
    },
    {
      id: "openviking-config-and-failure",
      title: "报告成功但 OpenViking 写入失败",
      eyebrow: "故障处理",
      paragraphs: [
        "最小配置需要打开 memory 与 injection，选择 manager_class: openviking，并保持 mode: middleware。backend_config 提供服务地址、owner_user_id、USER key 所在环境变量、启动策略、失败策略与召回预算。配置能启动，只说明边界通过校验，不说明远程服务健康或写入有强保证。",
        "假设用户拿到了 sales-review.md，随后 OpenViking 在 after_agent capture 时短暂断网。write: log_and_drop 会保留已生成回答并记录错误；下一个 Thread 再问‘沿用刚才的口径’，召回中没有新纠正。表面像模型忘记，真实原因是回答结算与记忆写入采用不同成功标准。",
        "若 read: fail_open，召回服务断网也会得到空 context 并继续。诊断时应查看 Memory manager 日志、当前后端、user_id/agent_name/thread_id 映射和注入后的隐藏 memory message。只检查 OpenViking Studio 里有没有 Session 不够：可能写入成功但本轮 owner 或 peer 不同，也可能召回结果低于 score threshold。",
        "top_k、score_threshold、max_injection_chars 和 content_mode 共同限制召回结果。top_k 太小可能漏掉事实，阈值太高可能返回空结果，字符上限太大则会占用当前任务的 token 预算。",
        "OpenViking MCP 是独立的 MCP server 配置，为模型提供显式资源和记忆工具。启用自动 backend 不会注册这些工具；启用 MCP 也不会让 MemoryMiddleware 自动提交每轮对话。",
        "如果业务要求每一条纠正都绝不丢，当前 log_and_drop 与无 durable outbox 的方案不够。应选择 write: raise 评估可用性代价，或在外部增加可靠队列与幂等确认。官方文档已经把这个限制写明，书也必须把它放在主线，而不是藏在部署附录。",
      ],
      snippetId: "06-openviking-config",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "这个故障场景最终由配置决定是降级还是阻断。官方最小配置同时给出 mode、身份凭据、read/write failure policy 和召回预算；下面逐项确认这些可靠性边界。",
        takeaway:
          "配置把自动集成固定在 middleware mode，并显式声明 USER key、owner_user_id、fail_open 与 log_and_drop 等策略。它能完成边界校验，却没有承诺远程健康、可靠投递或每次召回必然命中。",
      },
      note: "自动记忆后端负责被动召回与捕获；OpenViking MCP 负责模型显式调用。名字相同，集成面不同。",
    },
    {
      id: "counterfactual",
      title: "长期 Memory 的适用范围",
      eyebrow: "设计边界",
      paragraphs: [
        "没有长期 Memory，DeerFlow 仍能完成一次 Run、保存 Thread 并恢复 checkpoint；代价是用户在新 Thread 里反复解释稳定偏好和背景。Memory 是跨线程便利与连续性，不是 Agent 循环成立的前提。",
        "把一切都永久保存更糟。临时文件路径、错误假设、某次任务的 todo 和大段网页会污染未来上下文，增加 token、泄露不必要信息，并让旧任务目标干扰新问题。高质量记忆依赖筛选、作用域、可见性和可删除性。",
        "只做写入、不做可观察召回，用户会以为系统记住了却无法确认本轮用了什么；只做召回、不做身份隔离，又可能把另一个用户或 Agent 的事实带进来。Memory 的价值建立在明确的 user、agent、thread 与失败策略上。",
        "历史用于回看，checkpoint 用于恢复当前任务，摘要用于压缩当前上下文，长期 Memory 用于未来 Thread。只有写入成功且后续召回命中，信息才会重新进入模型请求。",
      ],
    },
    {
      id: "check-understanding",
      title: "本章小结",
      eyebrow: "自测",
      paragraphs: [
        "排查“模型忘记了”时，需要分别检查写入、召回、注入和身份作用域。下面三个问题用于确认长期 Memory 的读写路径和后端边界。",
      ],
      bullets: [
        "sales-review.md 已成功生成，为什么下一条 Thread 仍可能完全召回不到本轮新事实？",
        "摘要前调用 add_nowait 解决了哪个时间窗口，又为什么仍不等于至少一次投递？",
        "什么时候应该选 OpenViking 自动 Memory，什么时候应该配置 OpenViking MCP？",
      ],
    },
  ],
};

export default chapter;
