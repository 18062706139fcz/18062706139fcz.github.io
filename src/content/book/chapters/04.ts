import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";

const commit = "a94b2d88973d9b16ca1e562061fbb7e38c957820";
const source = `https://github.com/bytedance/deer-flow/blob/${commit}/backend/packages/harness/deerflow`;

const chapter: BookChapter = {
  slug: "04",
  title: "Middleware 如何控制 Agent 的每一步",
  subtitle: "运行配置决定启用哪些 Hook，以及它们的执行顺序",
  dek: "教学命令中的 --mode ultra 会在真实请求中展开为 thinking、plan mode 和 sub-agent 等选项，后端据此装配 Middleware。本章按照生命周期 Hook、模型 wrapper 和工具 wrapper 的实际顺序，说明一次调用如何被修改、拒绝、记录和结算。",
  englishTitle: "Middleware as the Control Plane",
  englishSummary:
    "DeerFlow middleware is an ordered control plane around the agent loop. Runtime builders assemble model wrappers, thread hooks, tool guards, budgets, memory capture, terminal handling, and optional extensions. Registration order is behavior: wrappers nest, while after-model hooks execute in reverse order.",
  commandTrace: teachingCommandTrace(
    "--mode ultra：运行选项如何改变 Middleware 链",
    "context options → lead_agent.make_lead_agent → ordered middleware hooks",
  ),
  diagram: {
    title: "Middleware 介入一次 Run 的四个位置",
    caption:
      "同一条用户消息先关联运行环境，再被整理成模型输入；工具调用经过检查和包装，最终回答还要完成结算。",
    kind: "flow",
    steps: [
      { label: "准备环境", detail: "线程目录、上传文件与 Sandbox 可用" },
      { label: "塑造输入", detail: "日期、记忆、技能、摘要进入本轮请求" },
      { label: "约束动作", detail: "授权、审计、预算与错误处理包住工具" },
      { label: "可靠收尾", detail: "终态、安全、澄清与记忆写入完成" },
    ],
  },
  map: ["准备运行环境", "构造模型请求", "包装工具调用", "结算最终状态"],
  englishMap: ["Thread hooks", "Model wrappers", "Tool wrappers", "Terminal tail"],
  proseTerms: [
    "before_agent",
    "before_model",
    "wrap_model_call",
    "wrap_tool_call",
    "after_model",
    "after_agent",
    "ReadBeforeWrite",
    "ToolProgress",
    "ToolErrorHandling",
    "MemoryMiddleware",
    "ClarificationMiddleware",
  ],
  snippets: [
    {
      id: "04-runtime-layers",
      language: "python",
      label: "middlewares/tool_error_handling_middleware.py · runtime layers",
      sourceUrl: `${source}/agents/middlewares/tool_error_handling_middleware.py`,
      code: `outer_wrappers: list[AgentMiddleware] = [
    InputSanitizationMiddleware(),
    ToolOutputBudgetMiddleware.from_app_config(app_config),
    ToolResultSanitizationMiddleware(),
]

# Layer 2 — before_agent hooks that read/annotate thread-scoped data.
thread_hooks: list[AgentMiddleware] = [
    ThreadDataMiddleware(lazy_init=lazy_init),
]
if include_uploads:
    from deerflow.agents.middlewares.uploads_middleware import UploadsMiddleware

    thread_hooks.append(UploadsMiddleware())
thread_hooks.append(SandboxMiddleware(lazy_init=lazy_init))`,
      guide: {
        question: "公共 Middleware 为什么先分成外层清洗与线程级准备，而不是随意排成列表？",
        focus: [
          {
            needle: "outer_wrappers: list[AgentMiddleware] = [",
            explanation: "输入与工具结果清洗被明确放入外层 wrapper，先形成跨调用的保护边界。",
          },
          {
            needle: "    ThreadDataMiddleware(lazy_init=lazy_init),",
            explanation:
              "ThreadData 位于线程 hook 起点，后续上传和 Sandbox 才能使用已经解析的目录。",
          },
          {
            needle: "thread_hooks.append(SandboxMiddleware(lazy_init=lazy_init))",
            explanation: "Sandbox 在上传处理之后加入，运行环境建立依赖于同一线程的数据边界。",
          },
        ],
        conclusion:
          "Middleware 分层表达依赖顺序：外层先清洗，线程 hook 再依次准备目录、上传信息和 Sandbox。",
      },
    },
    {
      id: "04-context-assembly",
      language: "python",
      label: "lead_agent/agent.py · context middleware assembly",
      sourceUrl: `${source}/agents/lead_agent/agent.py`,
      code: `middlewares = build_lead_runtime_middlewares(**runtime_middleware_kwargs)

# Always inject current date (and optionally memory) as <system-reminder> into the
# first HumanMessage to keep the system prompt fully static for prefix-cache reuse.
from deerflow.agents.middlewares.dynamic_context_middleware import DynamicContextMiddleware

middlewares.append(DynamicContextMiddleware(agent_name=agent_name, app_config=resolved_app_config))`,
      guide: {
        question: "DynamicContextMiddleware 在完整 Lead Agent 链中处于什么位置？",
        focus: [
          {
            needle: "middlewares = build_lead_runtime_middlewares(**runtime_middleware_kwargs)",
            explanation: "公共 runtime middlewares 先完成装配，动态上下文并不替代它们的职责。",
          },
          {
            needle:
              "middlewares.append(DynamicContextMiddleware(agent_name=agent_name, app_config=resolved_app_config))",
            explanation: "日期和可选记忆随后作为单独组件加入，来源与上传、工具绑定保持分离。",
          },
        ],
        conclusion:
          "DynamicContext 只在公共链之后补充会变化的上下文；模型最终输入仍由多种 Middleware 共同构造。",
      },
    },
    {
      id: "04-tool-order",
      language: "python",
      label: "middlewares/tool_error_handling_middleware.py · tool wrapper order",
      sourceUrl: `${source}/agents/middlewares/tool_error_handling_middleware.py`,
      code: `if app_config.read_before_write.enabled:
    from deerflow.agents.middlewares.read_before_write_middleware import ReadBeforeWriteMiddleware

    tail.append(ReadBeforeWriteMiddleware())

# ToolProgressMiddleware must be outer (lower index) so its wrap_tool_call handler
# chain includes ToolErrorHandlingMiddleware (inner), which stamps deerflow_tool_meta
# on every result before ToolProgressMiddleware reads it in _update_state_from_result.
# Framework rule: first in list = outermost (types.py: "compose with first in list as outermost layer").
tool_progress_config = app_config.tool_progress
if tool_progress_config.enabled:
    from deerflow.agents.middlewares.tool_progress_middleware import ToolProgressMiddleware

    tail.append(ToolProgressMiddleware.from_config(tool_progress_config))

tail.append(ToolErrorHandlingMiddleware(app_config=app_config))`,
      guide: {
        question: "为什么 ToolProgress 必须放在 ToolErrorHandling 的外层？",
        focus: [
          {
            needle: "    tail.append(ReadBeforeWriteMiddleware())",
            explanation: "读前写检查先进入 tail，可以在真正执行前短路不满足条件的文件修改。",
          },
          {
            needle: "    tail.append(ToolProgressMiddleware.from_config(tool_progress_config))",
            explanation: "ToolProgress 先注册为外层，返回阶段才能读取内层已经标准化的结果元数据。",
          },
          {
            needle: "tail.append(ToolErrorHandlingMiddleware(app_config=app_config))",
            explanation: "ToolErrorHandling 最后加入内层，把异常或结果转换后再交回外层进度组件。",
          },
        ],
        conclusion:
          "工具 wrapper 的列表前项包住后项；Progress 位于 ErrorHandling 外层，才能观察标准化后的成功或失败。",
      },
    },
    {
      id: "04-memory-condition",
      language: "python",
      label: "lead_agent/agent.py · MemoryMiddleware condition",
      sourceUrl: `${source}/agents/lead_agent/agent.py`,
      code: `if should_use_memory_tools(resolved_app_config.memory):
    from deerflow.agents.memory.manager import backend_requires_passive_writes_in_tool_mode

    if backend_requires_passive_writes_in_tool_mode(resolved_app_config.memory.manager_class):
        middlewares.append(MemoryMiddleware(agent_name=agent_name, memory_config=resolved_app_config.memory))
else:
    if resolved_app_config.memory.mode == "tool" and not resolved_app_config.memory.enabled:
        logger.warning("memory.mode is 'tool' but memory.enabled is false; memory tools will not be registered.")
    middlewares.append(MemoryMiddleware(agent_name=agent_name, memory_config=resolved_app_config.memory))`,
      guide: {
        question: "tool mode 与 middleware mode 为什么会装配不同的 Memory 行为？",
        focus: [
          {
            needle: "if should_use_memory_tools(resolved_app_config.memory):",
            explanation: "条件首先判断是否由模型显式调用记忆工具，工具式路径不会默认被动写入。",
          },
          {
            needle:
              "    if backend_requires_passive_writes_in_tool_mode(resolved_app_config.memory.manager_class):",
            explanation: "只有后端明确声明需要被动捕获时，tool mode 才额外保留 MemoryMiddleware。",
          },
        ],
        conclusion:
          "Memory mode 决定由模型主动调用工具还是由生命周期被动捕获；后端能力只在明确条件下改变默认装配。",
      },
    },
    {
      id: "04-terminal-tail",
      language: "python",
      label: "lead_agent/agent.py · terminal middleware tail",
      sourceUrl: `${source}/agents/lead_agent/agent.py`,
      code: `middlewares.append(TerminalResponseMiddleware())

# A provider may also cap the final assistant response at the model output
# limit. Preserve the assistant content unchanged, but stamp a run-level
# stop_reason so Gateway consumers can tell a length-capped completion from
# a clean one.
middlewares.append(ModelLengthFinishReasonMiddleware())

# SafetyFinishReasonMiddleware — suppress tool execution when the provider
# safety-terminated the response. Registered after the terminal-response
# and custom/configured middlewares so LangChain's reverse-order after_model
# dispatch runs Safety first; cleared tool_calls then flow through the
# remaining accounting/terminal guards without firing extra alarms.
safety_config = resolved_app_config.safety_finish_reason
if safety_config.enabled:
    middlewares.append(SafetyFinishReasonMiddleware.from_config(safety_config))

# ClarificationMiddleware should always be last
middlewares.append(ClarificationMiddleware())`,
      guide: {
        question: "为什么 terminal tail 的注册顺序与实际 after_model 执行顺序相反？",
        focus: [
          {
            needle: "middlewares.append(TerminalResponseMiddleware())",
            explanation:
              "TerminalResponse 较早注册，因此在逆序 after_model 链中较晚看到清理后的消息。",
          },
          {
            needle:
              "    middlewares.append(SafetyFinishReasonMiddleware.from_config(safety_config))",
            explanation: "Safety 较后注册，会先清除安全终止响应里不应继续执行的 tool calls。",
          },
          {
            needle: "middlewares.append(ClarificationMiddleware())",
            explanation: "Clarification 固定在尾部，使澄清中断在预期的最外层收尾位置处理。",
          },
        ],
        conclusion:
          "after_model 逆序派发使后注册的 Safety 先执行；注册位置本身就是终态行为的一部分。",
      },
    },
  ],
  sections: [
    {
      id: "control-plane-not-plugin-list",
      title: "工具调用为什么不会立即执行",
      eyebrow: "调用边界",
      visual: {
        kind: "middleware",
        title: "Middleware 如何包装模型与工具调用",
        caption:
          "生命周期 Hook、模型 wrapper 与工具 wrapper 不是一条简单直线；尤其 after_model 会按注册顺序逆序收尾。",
      },
      paragraphs: [
        "用户要求分析 sales-notes.pdf 并交付 sales-review.md。模型返回 read_file 工具调用时，只产生了工具名、参数和 tool_call_id。系统仍需验证路径、权限和预算，然后才会执行 I/O。",
        "Middleware 在预定的 Hook 中读取状态、补充上下文、修改请求、拒绝动作、包装结果或记录运行信息。它既可以作用于整条 Agent Run，也可以包住单次模型调用或工具调用。",
        "before_agent 在整条 Agent 运行前执行，before_model 在每次模型调用前执行，wrap_model_call 包住 provider 调用，wrap_tool_call 包住工具调用，after_model 和 after_agent 负责后处理。一个中间件只需实现与其职责相关的 Hook。",
        "列表顺序会改变行为。wrapper 列表中靠前的组件通常位于外层：先接收请求，后接收返回。after_model 则按注册顺序的逆序执行。因此判断先后关系时必须先确认 Hook 类型。",
        "DeerFlow 没有固定不变的中间件清单。基础 builder 组装输入清洗、工具结果预算、线程目录、上传和 Sandbox；Lead builder 再根据模型能力、plan mode、Memory mode、MCP 延迟发现、循环限制、token budget 和扩展配置追加组件。",
        "调试时先问两个问题：异常发生在模型之前、工具周围还是最终回答之后？相关组件这次是否真的被条件启用？这比从几十个类名里猜一个更有效。",
      ],
      highlights: ["列表顺序会改变行为。", "after_model 则按注册顺序的逆序执行。"],
      snippetId: "04-runtime-layers",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "Hook 名称说明了可介入的位置，但还没有说明整条链怎样分层。下面的 runtime layers 源码把公共 Middleware 拆成外层输入清洗与线程级准备；先确认这两层各自包住什么。",
        takeaway:
          "代码先让外层组件处理输入、预算和工具结果，再让 thread-scoped 组件准备目录、上传与 Sandbox。这个分组固定了依赖方向，因此中间件不能只按类名随意排成一列。",
      },
    },
    {
      id: "five-groups-one-run",
      title: "五类 Middleware 职责",
      eyebrow: "职责",
      paragraphs: [
        "第一类准备运行环境。ThreadDataMiddleware 根据 user_id 和 thread_id 建立隔离目录；UploadsMiddleware 登记本轮上传的 sales-notes.pdf；SandboxMiddleware 获取可执行环境。准备失败时，后续文件工具无法正常工作。",
        "第二组塑造模型输入。DynamicContextMiddleware 加入当前日期和长期记忆，SkillActivation 与 SkillToolPolicy 决定本轮真正启用的技能和工具边界，DurableContext 保存委派与技能引用，Summarization 在窗口太长时压缩历史，SystemMessageCoalescing 则把多个系统消息整理成 provider 接受的形状。它们共同回答‘模型这一轮到底看见什么’。",
        "第三类包住工具执行。授权与 Guardrail 可以在调用前拒绝请求；SandboxAudit 记录风险动作；ReadBeforeWrite 检查目标文件是否已经读取；ToolProgress 更新阶段状态；ToolErrorHandling 把可恢复异常转换为 ToolMessage；ToolReceipt 保存执行收据。",
        "第四类限制循环和成本。SubagentLimit 限制并行与总委派量，LoopDetection 识别没有进展的重复调用，TokenBudget 限制一次 Run 的 token 消耗，TokenUsage 记录实际用量。",
        "第五组可靠收尾。TerminalResponse 处理工具后空回答，ModelLength 记录输出被截断，SafetyFinishReason 清除安全终止时不应执行的 tool call，ClarificationMiddleware 把 ask_clarification 变成人类输入中断；MemoryMiddleware 则在 Agent 结束后把值得处理的对话交给记忆后端。",
        "基础链和 Lead 专属链分两段装配。DynamicContext 追加在公共 runtime middlewares 之后，只负责自己的 Context 注入；上传、Sandbox 和工具绑定由其他组件处理。最终行为由整条链的组合顺序决定。",
      ],
      snippetId: "04-context-assembly",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "前两组职责最终要落到一条实际装配链。查看 Lead Agent 的 context middleware assembly，可以确定 DynamicContext 位于哪些公共组件之后，以及它是否顺便承担上传或 Sandbox 工作。",
        takeaway:
          "源码先取得公共 runtime middlewares，再单独追加 DynamicContextMiddleware。它只补充本次会话的日期与记忆上下文；线程目录、上传和 Sandbox 已由前面的组件准备。",
      },
    },
    {
      id: "tool-call-state-snapshot",
      title: "write_file 如何穿过工具 Wrapper",
      eyebrow: "工具调用",
      paragraphs: [
        "假设模型准备把初稿写到 /mnt/user-data/outputs/sales-review.md。进入工具链时，请求至少包含工具名、路径、内容、tool_call_id 和 runtime。ReadBeforeWrite 先检查模型是否读过这个文件的当前版本；新文件通常允许创建，但覆盖已存在文件时，旧版本未读就可能被挡住。",
        "检查通过后，ToolProgress 先把“正在写报告”加入运行状态，write_file 再访问 Sandbox。内层 ToolErrorHandling 对结果或异常进行标准化并附加元数据，外层 ToolProgress 据此更新完成或失败状态。ToolReceipt 位于更外层，因此能记录被提前拒绝和正常执行两种结果。",
        "顺序不正确会改变结果。ToolProgress 位于 ToolErrorHandling 内侧时，可能先收到缺少标准元数据的原始异常；ToolReceipt 位于会提前返回的检查器内侧时，无法记录被拒绝的调用；远程内容在清洗前被截断时，还可能留下不完整的危险文本。",
        "源码注释声明了 wrapper 规则：列表中靠前的是外层。这里 ReadBeforeWrite 位于 ToolProgress 外层，ToolProgress 又位于 ToolErrorHandling 外层。判断嵌套关系时，可以从哪个组件需要读取另一个组件的处理结果开始分析。",
        "一次工具调用完成后，messages 通常多出 ToolMessage；但旁边还可能更新 tool progress、receipt、artifact 或审计记录。模型下一轮主要消费 ToolMessage，页面和运维系统消费旁路状态。只盯聊天气泡，会漏掉系统真正用来判断可靠性的证据。",
      ],
      snippetId: "04-tool-order",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "这条 write_file 调用能否正确显示“进行中”和“失败”，取决于 Wrapper 的嵌套方向。下面的列表与注释可以验证 ToolProgress 为什么必须位于 ToolErrorHandling 的外层。",
        takeaway:
          "列表中靠前的 Wrapper 位于外层，所以 ToolProgressMiddleware 先标记开始，内层 ToolErrorHandlingMiddleware 再把异常标准化，最后控制权回到进度层更新终态。调换二者会让进度层直接看到原始异常。",
      },
    },
    {
      id: "conditional-and-extensible",
      title: "Middleware 如何按配置装配",
      eyebrow: "条件装配",
      paragraphs: [
        "并非所有中间件每次都存在。模型支持 vision 才追加 ViewImage；plan mode 开启才有 Todo；MCP 延迟发现开启且存在 deferred tools 才有对应过滤器；循环检测和 token budget 也由配置控制。所谓‘当前链’只能从这次解析后的 AppConfig 与 runtime config 得出。",
        "Memory 的装配取决于 mode 和后端能力。middleware mode 使用 MemoryMiddleware，在 after_agent 阶段提交对话。tool mode 通常由模型显式调用 memory_search、memory_add 等工具，并跳过被动写入；需要对话级抽取的后端可以声明保留 passive writes。",
        "DeerFlow 还允许程序传入 custom middlewares，并从受信任的 operator 配置加载类路径。它们被放在终态、安全与澄清尾部之前。更完整的 extension system 会在整条内置链形成后，按语义位置合并 contribution。这个扩展点很强，因为加载的类可以执行任意 Python；它属于部署信任边界，不应让普通用户通过页面随意写入。",
        "排查某个扩展‘没生效’，先确认它是否成功实例化，再看贡献的是 model、tool 还是生命周期位置，最后看外层是否在它之前短路。例如授权已经拒绝工具时，内层业务审计可能根本不会被调用；这不是丢事件，而是你的观测点放在了拒绝之后。",
        "因此，分析一次 Run 的行为需要同时查看基础 Agent 循环和本次实际装配的 Middleware。只查看 Lead Agent Prompt 无法解释工具拒绝、预算、终态和记忆写入。",
      ],
      snippetId: "04-memory-condition",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "Memory 正好说明“配置启用”不等于“总会追加同一个中间件”。下面的条件分支要确认：tool mode 与 middleware mode 分别通过什么路径提供记忆能力。",
        takeaway:
          "代码只在 middleware mode，或后端明确要求 passive writes 时追加 MemoryMiddleware；普通 tool mode 把读写决定交给模型显式调用的记忆工具。两种模式不能同时按同一方式被动写入。",
      },
    },
    {
      id: "reverse-after-model-failure",
      title: "after_model 顺序错误会发生什么",
      eyebrow: "故障排查",
      paragraphs: [
        "假设 provider 因安全策略结束响应，但返回对象里仍残留一个 tool call。正确行为是先由 SafetyFinishReasonMiddleware 清掉不应执行的调用，再让 TerminalResponse 和其他统计组件看到清理后的消息。如果统计先把残留调用当成正常动作，页面会显示一个永远等不到结果的工具；更糟时路由还可能尝试执行它。",
        "出现模型消息存在、工具没有执行、UI 一直显示进行中时，应依次比较原始 AIMessage、各个 after_model 返回的状态补丁和最终路由结果。这样可以确认哪个 Hook 没有按预期删除或修改字段。",
        "另一个常见故障是异常被内层转成 ToolMessage 后，外层又把 status 当 success。解决它需要统一元数据契约，而不是在每个页面猜文本是否包含 Error。Middleware 的价值不仅是拆模块，也是在模块接缝上固定可机器判断的输入输出。",
        "当 sales-review.md 没生成时，可以按四层查：线程和 Sandbox 是否准备好；模型是否真的发出 write_file；工具门卫在哪一层拒绝或异常；最终 Run 是否因澄清、安全或预算进入另一种终态。这样即使读者记不住类名，也能定位负责边界。",
      ],
      snippetId: "04-terminal-tail",
      snippetAfterParagraph: 1,
      sourceBridge: {
        setup:
          "要判断残留 tool call 会先被谁处理，不能只看列表从上到下的顺序。查看 terminal tail 的注册代码，重点确认 Safety、TerminalResponse 与 Clarification 在列表中的相对位置。",
        takeaway:
          "源码把 Safety 注册在 TerminalResponse 与 configured middlewares 后面，因为 after_model 逆序派发：列表越靠后反而越早执行。Clarification 固定在尾部，也让澄清中断先于普通结束逻辑取得控制权。",
      },
      note: "注册顺序不是执行顺序的同义词。先看 hook 类型，再判断正序、逆序或 wrapper 嵌套。",
    },
    {
      id: "counterfactual",
      title: "为什么这些规则不能只写进 Prompt 或 Tool",
      eyebrow: "设计取舍",
      paragraphs: [
        "如果所有规则都塞进系统提示，模型可以答应遵守，却无法形成确定性的路径隔离、授权拒绝、token 计数和异常包装。Prompt 能影响选择，不能替代操作系统边界和机器可验证状态。",
        "如果把所有逻辑都写进每个工具，上传、记忆、摘要、终态和 tracing 会在几十个工具里重复，行为难以保持一致。Middleware 把横跨多个模型或工具调用的规则放到共同接缝，让单个工具只实现自己的能力。",
        "如果有中间件却没有顺序契约，系统仍会产生隐蔽错误：清洗发生得太晚、收据漏掉短路、记忆在压缩后才看见残缺历史、安全终止被普通完成覆盖。可组合只有在输入、输出和顺序都清楚时才成立。",
        "Agent loop 负责选择下一步，Middleware 负责规定这一步执行前后的条件。下一章将单独分析 Middleware 如何构造模型实际收到的 Context。",
      ],
      highlights: ["Agent loop 负责选择下一步，Middleware 负责规定这一步执行前后的条件。"],
    },
    {
      id: "check-understanding",
      title: "本章小结",
      eyebrow: "自测",
      paragraphs: [
        "分析 Middleware 时，先确认问题发生在 Agent、模型还是工具调用，再根据 Hook 类型判断正序、逆序或 wrapper 嵌套。下面三个问题覆盖本章最重要的执行边界。",
      ],
      bullets: [
        "模型已经返回 write_file 调用，为什么 sales-review.md 仍可能完全没有被写入？",
        "某个中间件在列表里排得更后，为什么它的 after_model 反而可能先执行？",
        "工具被 ReadBeforeWrite 拒绝时，模型、页面和审计系统分别应看到什么证据？",
      ],
    },
  ],
};

export default chapter;
