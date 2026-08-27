import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";

const commit = "a94b2d88973d9b16ca1e562061fbb7e38c957820";
const source = `https://github.com/bytedance/deer-flow/blob/${commit}/backend/packages/harness/deerflow`;

const chapter: BookChapter = {
  slug: "04",
  title: "--mode ultra 怎样改变每一步",
  subtitle: "Middleware 是模式落地后的运行规则，不是装饰层",
  dek: "教学命令把复杂选择写成 --mode ultra；真实前端会把它展开成 thinking、plan mode、sub-agent 等 context 开关，后端再据此装配 Middleware。这里沿 Hook 顺序看这些规则怎样准备现场、塑造模型请求、包住工具执行并完成收尾。",
  englishTitle: "Middleware as the Control Plane",
  englishSummary:
    "DeerFlow middleware is an ordered control plane around the agent loop. Runtime builders assemble model wrappers, thread hooks, tool guards, budgets, memory capture, terminal handling, and optional extensions. Registration order is behavior: wrappers nest, while after-model hooks execute in reverse order.",
  commandTrace: teachingCommandTrace(
    "--mode ultra：它展开的运行开关怎样改变 Middleware 控制链",
    "context options → lead_agent.make_lead_agent → ordered middleware hooks",
  ),
  diagram: {
    title: "一条 Run 穿过四类控制关卡",
    caption:
      "同一条用户消息先获得运行现场，再被整理成模型输入；工具调用经过检查和包装，最终回答还要完成结算。",
    kind: "flow",
    steps: [
      { label: "准备现场", detail: "线程目录、上传文件与 Sandbox 可用" },
      { label: "塑造输入", detail: "日期、记忆、技能、摘要进入本轮请求" },
      { label: "约束动作", detail: "授权、审计、预算与错误处理包住工具" },
      { label: "可靠收尾", detail: "终态、安全、澄清与记忆写入完成" },
    ],
  },
  map: ["准备运行现场", "构造模型请求", "包住工具执行", "结算最终状态"],
  englishMap: ["Thread hooks", "Model wrappers", "Tool wrappers", "Terminal tail"],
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
    },
  ],
  sections: [
    {
      id: "control-plane-not-plugin-list",
      title: "现场：模型说‘读文件’，动作为什么还没发生",
      eyebrow: "先看现场",
      visual: {
        kind: "middleware",
        title: "Middleware 怎样包住模型与工具",
        caption:
          "生命周期 Hook、模型 wrapper 与工具 wrapper 不是一条简单直线；尤其 after_model 会按注册顺序逆序收尾。",
      },
      paragraphs: [
        "用户要求分析 sales-notes.pdf 并交付 sales-review.md。模型第一次返回一个 read_file 工具调用。此时只是出现了一个结构化意图：工具名、参数和 tool_call_id。它还没有证明路径属于当前线程，也没有证明用户被允许读取，更没有执行任何 I/O。Middleware 就站在这个意图与真实世界之间。",
        "先给结论：Middleware 是 Agent 的控制层。模型负责提出下一步，工具负责执行某种能力，中间件负责在固定时机读状态、补信息、改请求、拒绝动作、包装结果或记录旁路事实。它不等于 Prompt 插件，也不是只在请求前跑一次的过滤器。",
        "可以把一次 Run 想成穿过多个检查站，但不要误解成每个站都按列表从上到下只执行一次。before_agent 在整段 Agent 运行前工作，before_model 在每次模型调用前工作，wrap_model_call 像套娃一样包住 provider 调用，wrap_tool_call 包住每次工具调用，after_model 和 after_agent 又在对应动作之后收尾。一个中间件可以只实现其中一种时机。",
        "因此列表顺序本身就是程序。对 wrapper 来说，排在前面的通常是外层：它先看到请求，最后看到返回。对 after_model 来说，框架按注册顺序的逆序派发。若只看文件名、不看 hook 类型，就很容易以为 A 在 B 前注册，所以所有阶段都先执行 A；这个推断是错的。",
        "当前 DeerFlow 也不存在一个永远固定长度的‘九中间件清单’。基础 builder 先组装输入清洗、工具结果预算、线程目录、上传和 Sandbox 等公共层；Lead builder 再根据模型能力、plan mode、Memory mode、MCP 延迟发现、循环限制、token budget 和扩展配置追加组件。配置一变，活的链也会变。",
        "调试时先问两个问题：异常发生在模型之前、工具周围还是最终回答之后？相关组件这次是否真的被条件启用？这比从几十个类名里猜一个更有效。",
      ],
      snippetId: "04-runtime-layers",
    },
    {
      id: "five-groups-one-run",
      title: "五组职责：别背三十个名字，先找它们管哪一段",
      eyebrow: "心智地图",
      paragraphs: [
        "第一组准备运行现场。ThreadDataMiddleware 根据 user_id 与 thread_id 建立隔离目录；UploadsMiddleware 把本轮新上传的 sales-notes.pdf 变成可追踪上下文；SandboxMiddleware 获取可执行环境。若这一组失败，后面模型再聪明也只能对不存在的路径发号施令。",
        "第二组塑造模型输入。DynamicContextMiddleware 加入当前日期和长期记忆，SkillActivation 与 SkillToolPolicy 决定本轮真正启用的技能和工具边界，DurableContext 保存委派与技能引用，Summarization 在窗口太长时压缩历史，SystemMessageCoalescing 则把多个系统消息整理成 provider 接受的形状。它们共同回答‘模型这一轮到底看见什么’。",
        "第三组包住工具执行。授权与 Guardrail 可以在执行前拒绝；SandboxAudit 记录风险动作；ReadBeforeWrite 要求模型先看过目标文件的当前版本；ToolProgress 把阶段写进状态；ToolErrorHandling 把可恢复异常变成 ToolMessage；ToolReceipt 为执行留下收据。它们共同回答‘模型想做的事是否真的允许、怎样留下证据’。",
        "第四组限制循环和成本。SubagentLimit 限制并行和总委派量，LoopDetection 识别无进展重复，TokenBudget 控制一次 Run 最多花多少 token，TokenUsage 记录实际消费。模型仍做判断，但 Harness 保留停止失控行为的权力。",
        "第五组可靠收尾。TerminalResponse 处理工具后空回答，ModelLength 记录输出被截断，SafetyFinishReason 清除安全终止时不应执行的 tool call，ClarificationMiddleware 把 ask_clarification 变成人类输入中断；MemoryMiddleware 则在 Agent 结束后把值得处理的对话交给记忆后端。",
        "源码片段显示基础链和 Lead 专属链是两段装配。DynamicContext 被追加在公共 runtime middlewares 之后，并不意味着它承担上传、Sandbox 或全部工具绑定。每个组件只拥有自己的边界，组合后的顺序才形成完整行为。",
      ],
      snippetId: "04-context-assembly",
    },
    {
      id: "tool-call-state-snapshot",
      title: "状态快照：同一次 write_file 穿过外层门卫与内层执行者",
      eyebrow: "状态快照",
      paragraphs: [
        "假设模型准备把初稿写到 /mnt/user-data/outputs/sales-review.md。进入工具链时，请求至少包含工具名、路径、内容、tool_call_id 和 runtime。ReadBeforeWrite 先检查模型是否读过这个文件的当前版本；新文件通常允许创建，但覆盖已存在文件时，旧版本未读就可能被挡住。",
        "若门卫放行，ToolProgress 可以把‘正在写报告’加入运行状态，真正的 write_file 才接触 Sandbox。成功后，内层结果被 ToolErrorHandling 标准化并附上工具元数据，外层 ToolProgress 再读取这个已经整理好的结果，更新完成或失败状态。ToolReceipt 最外层因此还能看到门卫短路和正常执行两类结果。",
        "这解释了为什么顺序不是审美。若 ToolProgress 放在 ToolErrorHandling 内侧，它可能先看到没有标准元数据的原始异常；若 receipt 放在某个会短路的门卫内侧，被拒绝的动作就没有收据；若预算在清洗之前截断远程网页，恶意标签可能在截断边界留下不完整逃逸文本。",
        "代码注释直接声明了 wrapper 规则：列表中更靠前的是外层。这里 ReadBeforeWrite 比 ToolProgress 外，ToolProgress 又比 ToolErrorHandling 外。读者不必记住所有顺序，只需要养成从‘谁必须看到谁处理后的结果’倒推嵌套关系。",
        "一次工具调用完成后，messages 通常多出 ToolMessage；但旁边还可能更新 tool progress、receipt、artifact 或审计记录。模型下一轮主要消费 ToolMessage，页面和运维系统消费旁路状态。只盯聊天气泡，会漏掉系统真正用来判断可靠性的证据。",
      ],
      snippetId: "04-tool-order",
    },
    {
      id: "conditional-and-extensible",
      title: "同一套 DeerFlow，为什么两次 Run 的中间件不一样",
      eyebrow: "条件装配",
      paragraphs: [
        "并非所有中间件每次都存在。模型支持 vision 才追加 ViewImage；plan mode 开启才有 Todo；MCP 延迟发现开启且存在 deferred tools 才有对应过滤器；循环检测和 token budget 也由配置控制。所谓‘当前链’只能从这次解析后的 AppConfig 与 runtime config 得出。",
        "Memory 的条件尤其容易写错。普通 middleware mode 会保留 MemoryMiddleware，在 after_agent 阶段被动提交对话。tool mode 通常改成让模型显式调用 memory_search、memory_add 等工具，因此默认跳过被动写中间件；但某些后端仍依赖对话级抽取，可以声明在 tool mode 下保留 passive writes。不要把 mode 名称当成统一实现细节。",
        "DeerFlow 还允许程序传入 custom middlewares，并从受信任的 operator 配置加载类路径。它们被放在终态、安全与澄清尾部之前。更完整的 extension system 会在整条内置链形成后，按语义位置合并 contribution。这个扩展点很强，因为加载的类可以执行任意 Python；它属于部署信任边界，不应让普通用户通过页面随意写入。",
        "排查某个扩展‘没生效’，先确认它是否成功实例化，再看贡献的是 model、tool 还是生命周期位置，最后看外层是否在它之前短路。例如授权已经拒绝工具时，内层业务审计可能根本不会被调用；这不是丢事件，而是你的观测点放在了拒绝之后。",
        "本章的重点不是让你自己新增中间件，而是让你知道 DeerFlow 的行为来自‘基础循环 + 当前装配出来的控制链’。只读 Lead Agent Prompt，永远解释不完整。",
      ],
      snippetId: "04-memory-condition",
    },
    {
      id: "reverse-after-model-failure",
      title: "失败现场：组件都在，却因为 after_model 顺序做错了",
      eyebrow: "失败现场",
      paragraphs: [
        "假设 provider 因安全策略结束响应，但返回对象里仍残留一个 tool call。正确行为是先由 SafetyFinishReasonMiddleware 清掉不应执行的调用，再让 TerminalResponse 和其他统计组件看到清理后的消息。如果统计先把残留调用当成正常动作，页面会显示一个永远等不到结果的工具；更糟时路由还可能尝试执行它。",
        "源码故意把 Safety 注册在 TerminalResponse 与 configured middlewares 后面，因为 after_model 会逆序派发：列表越靠后，after_model 越早执行。‘后注册’在这里恰好是‘先清理’。ClarificationMiddleware 必须最后，也是为了让澄清中断在预期位置拦截，而不被普通结束逻辑误判。",
        "这类故障的表象通常很迷惑：工具实现没被调用，模型消息也存在，UI 却一直显示进行中。正确排查不是给模型换 Prompt，而是把原始 AIMessage、每个 after_model 补丁、最终路由决定按顺序比较。找到哪一步应该删除或改写字段却没有做，问题就从‘Agent 玄学’变成普通控制流错误。",
        "另一个常见故障是异常被内层转成 ToolMessage 后，外层又把 status 当 success。解决它需要统一元数据契约，而不是在每个页面猜文本是否包含 Error。Middleware 的价值不仅是拆模块，也是在模块接缝上固定可机器判断的输入输出。",
        "当 sales-review.md 没生成时，可以按四层查：线程和 Sandbox 是否准备好；模型是否真的发出 write_file；工具门卫在哪一层拒绝或异常；最终 Run 是否因澄清、安全或预算进入另一种终态。这样即使读者记不住类名，也能定位负责边界。",
      ],
      snippetId: "04-terminal-tail",
      note: "注册顺序不是执行顺序的同义词。先看 hook 类型，再判断正序、逆序或 wrapper 嵌套。",
    },
    {
      id: "counterfactual",
      title: "如果没有 Middleware，Agent 会失去什么",
      eyebrow: "如果没有它",
      paragraphs: [
        "如果所有规则都塞进系统提示，模型可以答应遵守，却无法形成确定性的路径隔离、授权拒绝、token 计数和异常包装。Prompt 能影响选择，不能替代操作系统边界和机器可验证状态。",
        "如果把所有逻辑都写进每个工具，上传、记忆、摘要、终态和 tracing 会在几十个工具里重复，行为难以保持一致。Middleware 把横跨多个模型或工具调用的规则放到共同接缝，让单个工具只实现自己的能力。",
        "如果有中间件却没有顺序契约，系统仍会产生隐蔽错误：清洗发生得太晚、收据漏掉短路、记忆在压缩后才看见残缺历史、安全终止被普通完成覆盖。可组合只有在输入、输出和顺序都清楚时才成立。",
        "最短的心智模型是：Agent loop 决定下一步是什么，Middleware 决定这一步在现实系统里以什么条件发生。下一章再把其中‘塑造输入’这一组拆开，看看模型真正收到的 Context。",
      ],
    },
    {
      id: "check-understanding",
      title: "检查你是否真的懂了",
      eyebrow: "检查理解",
      paragraphs: [
        "不用背中间件清单，只要能把现象放回正确接缝，并根据 hook 类型推断顺序，你就掌握了这章最重要的能力。",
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
