import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";

const chapter: BookChapter = {
  slug: "07",
  title: "Tool、Skill 和 MCP 分别解决什么问题",
  subtitle: "Tool、Skill 和 MCP 分别提供动作、方法与外部连接",
  dek: "读取 sales-notes.pdf、查询外部资料和写入 sales-review.md 都需要可执行能力。Tool 定义单次动作，Skill 提供完成一类任务的方法，MCP 负责接入外部工具服务。本章比较三者的接口、加载方式和安全边界。",
  englishTitle: "Tools and Skills",
  englishSummary:
    "Tools are executable contracts; skills are task-specific operating instructions. DeerFlow loads a small stable tool surface, discovers deferred capabilities on demand, parses SKILL.md metadata, filters tools through skill policy, and keeps execution results inside explicit security and context budgets.",
  commandTrace: teachingCommandTrace(
    "命令要求‘读、查、写’：这些动词分别从哪里获得执行能力",
    "Skill guidance + Tool schema + optional MCP server → bound model tools",
  ),
  diagram: {
    title: "三种能力扩展，各回答一个问题",
    caption:
      "Tool 回答怎么执行一次动作，Skill 回答一类任务怎么做，MCP 回答外部服务怎样把工具接进来。",
    kind: "layers",
    steps: [
      { label: "Tool", detail: "schema + 执行函数 + ToolMessage" },
      { label: "Skill", detail: "SKILL.md + 方法 + allowed-tools" },
      { label: "MCP", detail: "远端协议连接后产出 Tool 对象" },
      { label: "Policy", detail: "过滤、发现、提升与错误边界" },
    ],
  },
  map: ["Skill metadata", "Tool discovery", "Policy filter", "ToolMessage"],
  englishMap: ["Skill metadata", "Tool discovery", "Policy filter", "Tool result"],
  proseTerms: [
    "read_file",
    "write_file",
    "ToolMessage",
    "BaseTool",
    "allowed-tools",
    "SKILL.md",
    "deferred tools",
    "tool_search",
    "DeferredToolFilterMiddleware",
    "GraphBubbleUp",
  ],
  snippets: [
    {
      id: "05-load-tools",
      language: "python",
      label: "tools/tools.py · get_available_tools",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/tools/tools.py",
      code: `def get_available_tools(
    groups: list[str] | None = None,
    include_mcp: bool = True,
    model_name: str | None = None,
    subagent_enabled: bool = False,
    *,
    include_upload_tool: bool = True,
    app_config: AppConfig | None = None,
) -> list[BaseTool]:`,
      guide: {
        question: "一个 Tool 进入模型请求前，会受到哪些运行条件影响？",
        focus: [
          {
            needle: "    groups: list[str] | None = None,",
            explanation: "工具组可以收窄能力集合，不需要把整个部署的工具全部暴露给模型。",
          },
          {
            needle: "    include_mcp: bool = True,",
            explanation: "MCP 工具是否参与装配是显式选择，外部连接不会天然进入每次运行。",
          },
          {
            needle: "    app_config: AppConfig | None = None,",
            explanation: "最终列表依赖应用配置，工具发现与权限边界可以随部署策略变化。",
          },
        ],
        conclusion:
          "get_available_tools 根据工具组、MCP 开关、模型和应用配置生成 BaseTool 列表，而不是返回固定全集。",
      },
    },
    {
      id: "05-skill-frontmatter",
      language: "python",
      label: "skills/parser.py · frontmatter",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/skills/parser.py",
      code: `front_matter_match = re.match(r"^---\\s*\\n(.*?)\\n---\\s*\\n?", content, re.DOTALL)
if not front_matter_match:
    return None
front_matter_text = front_matter_match.group(1)`,
      guide: {
        question: "Skill 为什么需要严格的 frontmatter 边界，而不能把任意 Markdown 当成技能？",
        focus: [
          {
            needle:
              'front_matter_match = re.match(r"^---\\s*\\n(.*?)\\n---\\s*\\n?", content, re.DOTALL)',
            explanation: "解析器只接受文档开头由分隔线包围的元数据块，入口格式具有确定边界。",
          },
          {
            needle: "    return None",
            explanation: "缺少合法 frontmatter 时解析直接失败，不会猜测名称或触发条件。",
          },
          {
            needle: "front_matter_text = front_matter_match.group(1)",
            explanation: "后续类型化解析只使用捕获的元数据区域，正文仍作为操作方法单独处理。",
          },
        ],
        conclusion:
          "Skill 解析先验证稳定的元数据入口；不符合格式的 Markdown 不会被静默当成可发现技能。",
      },
    },
    {
      id: "05-deferred-filter",
      language: "python",
      label: "deferred_tool_filter_middleware.py · _filter_tools",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/middlewares/deferred_tool_filter_middleware.py",
      code: `def _filter_tools(self, request: ModelRequest) -> ModelRequest:
    if not self._deferred:
        return request
    hide = self._hidden(request.state)
    if not hide:
        return request
    active = [t for t in request.tools if getattr(t, "name", None) not in hide]
    if len(active) < len(request.tools):
        logger.debug("Filtered %d deferred tool schema(s) from model binding", len(request.tools) - len(active))
    return request.override(tools=active)`,
      guide: {
        question: "Deferred Tool 在被发现之前，怎样避免完整 schema 占用模型上下文？",
        focus: [
          {
            needle: "    hide = self._hidden(request.state)",
            explanation: "过滤器根据当前 ThreadState 计算尚未提升的 deferred 工具名称。",
          },
          {
            needle:
              '    active = [t for t in request.tools if getattr(t, "name", None) not in hide]',
            explanation: "模型请求只保留常驻工具和已经提升的能力，其余 schema 暂时移除。",
          },
          {
            needle: "    return request.override(tools=active)",
            explanation: "过滤通过新的 ModelRequest 生效，不会删除运行时工具目录中的真实能力。",
          },
        ],
        conclusion:
          "Deferred 发现改变的是本轮 provider 请求携带的 schema；工具仍存在于目录，提升后才能进入模型可见列表。",
      },
    },
    {
      id: "05-tool-error",
      language: "python",
      label: "tool_error_handling_middleware.py · wrap_tool_call",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/middlewares/tool_error_handling_middleware.py",
      code: `try:
    result = handler(request)
except GraphBubbleUp:
    # Preserve LangGraph control-flow signals (interrupt/pause/resume).
    raise
except Exception as exc:
    logger.exception("Tool execution failed (sync): name=%s id=%s", request.tool_call.get("name"), request.tool_call.get("id"))
    return self._build_error_message(request, exc)
return normalize_tool_result(self._maybe_stamp(result, request))`,
      guide: {
        question: "工具抛错后，哪些异常应继续控制图，哪些应变成模型可见结果？",
        focus: [
          {
            needle: "except GraphBubbleUp:",
            explanation: "LangGraph 控制信号被单独识别，不能包装成普通工具失败后继续循环。",
          },
          {
            needle: "    return self._build_error_message(request, exc)",
            explanation: "普通异常被转换为带 tool_call 关系的错误消息，模型下一轮可以修正。",
          },
          {
            needle: "return normalize_tool_result(self._maybe_stamp(result, request))",
            explanation: "成功结果也统一加元数据并标准化，让外层 Middleware 使用同一结果契约。",
          },
        ],
        conclusion:
          "控制流异常继续上抛，普通异常返回错误 ToolMessage，正常结果则标准化；三种路径不能混成一个字符串。",
      },
    },
  ],
  sections: [
    {
      id: "tool-is-contract",
      title: "Tool 定义一次可执行动作",
      eyebrow: "Tool",
      paragraphs: [
        "同一个案例里，read_file 可以读取 sales-notes.pdf，搜索工具可以取得网页，write_file 可以写 sales-review.md。这些都是 Tool：模型按 schema 给参数，运行时执行一次明确动作，再把结果变成 ToolMessage。工具不知道“销售复盘应该先看渠道还是产品”，也不负责决定整篇报告结构。",
        "Tool 是可执行接口，Skill 是供 Agent 阅读的可复用方法，MCP 是外部服务暴露工具的协议。MCP 连接成功后，Lead Agent 得到的仍是 Tool 对象，具体工作方法需要由 Agent 或 Skill 提供。",
        "模型不会直接调用任意 Python 函数。一个工具需要稳定名称、对模型可读的描述、参数 schema 和执行实现。模型产生结构化参数，Harness 负责校验并调用，再把返回值包装成 ToolMessage。这个契约把自然语言意图和实际副作用隔开。",
        "描述决定模型何时选择工具，schema 决定它能传什么，执行器决定真正发生什么。三者都要准确。描述过宽会让模型滥用，schema 过松会把错误推迟到命令内部，执行器若返回含糊字符串，模型无法区分业务失败和系统异常。",
        "get_available_tools 根据工具组、模型名、MCP 和子 Agent 配置生成统一的 BaseTool 列表。随后，Skill 的 allowed-tools 策略和 deferred 装配会继续过滤列表，最终只有允许且已启用的工具进入模型请求。",
        "工具列表也会去重和过滤。多个来源出现同名能力时，系统必须给出确定优先级；技能声明 allowed tools 后，策略会进一步收窄可见列表。模型只应该看到本次任务真正允许的动作，而不是整个部署的最大权限。",
      ],
      highlights: [
        "Tool 是可执行接口，Skill 是供 Agent 阅读的可复用方法，MCP 是外部服务暴露工具的协议。",
      ],
      snippetId: "05-load-tools",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "概念边界明确后，还要追踪一个 Tool 怎样真正进入模型请求。查看 get_available_tools 的装配路径，可以确认内置工具、MCP、子 Agent 开关和运行配置分别如何影响候选集合。",
        takeaway:
          "函数把多个来源统一成 BaseTool 列表，并按模型、工具组、MCP 与子 Agent 配置条件装配。后续策略仍会继续收窄它，所以“部署中存在某个工具”不等于“本次模型能调用它”。",
      },
    },
    {
      id: "skill-is-method",
      title: "Skill 描述如何组合多个动作",
      eyebrow: "方法",
      paragraphs: [
        "一个 Skill 通常以 SKILL.md 为入口。YAML frontmatter 提供 name、description 等元数据，正文写触发条件、步骤、边界和可复用资源。解析器把文件变成类型化 Skill，运行时再按需把指令加入上下文。",
        "Tool 说明可执行的动作，Skill 说明完成任务的方法。例如销售复盘 Skill 可以要求先提取访谈事实，再分别验证市场、产品和渠道假设，为结论提供证据，最后按固定模板写入 outputs。执行这些步骤仍依赖 read_file、搜索和 write_file。",
        "技能还能附带 scripts、templates、references 和 assets。确定性的机械步骤应落到脚本，长篇背景应放参考文件，重复产物应复用模板。SKILL.md 只保留导航与关键约束，这样模型读取一次就能选择正确资源，不必把全部资料放进窗口。",
        "解析器先识别 frontmatter，缺失时返回 None。解析结果用于技能加载和提示构建，allowed-tools 还会进入工具策略以限制 Agent 可调用的动作。Markdown 指令可以影响选择，但路径与权限仍由 Tool 和 Sandbox 强制校验。",
      ],
      snippetId: "05-skill-frontmatter",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "Skill 要能参与发现和工具收窄，首先必须从 Markdown 得到可靠元数据。下面看解析器如何识别 frontmatter 边界，以及缺少边界时为什么不把普通文档误当技能。",
        takeaway:
          "解析器只在明确的 YAML frontmatter 中读取 name、description 和 allowed-tools；边界缺失或格式无效时返回 None。正文仍是方法说明，权限与可执行动作不会因此凭空增加。",
      },
    },
    {
      id: "deferred-discovery",
      title: "Deferred Tool 如何按需进入模型上下文",
      eyebrow: "MCP 与发现",
      paragraphs: [
        "假设远端搜索 MCP server 提供二百个工具。发现前，模型请求只绑定常驻工具和 tool_search，ThreadState.promoted 为空；系统提示可以列出延迟能力的简要名称，却不把二百份完整 schema 都塞进去。模型搜索“行业销量数据”后，候选工具的完整 schema 被提升，promoted 状态记录本线程已发现的能力。",
        "MCP 和大型部署可能提供上百个工具。若每轮都把所有名称、描述和 schema 发给模型，工具说明会先于用户内容耗尽上下文，也会增加错误选择。DeerFlow 因此区分常驻工具与 deferred tools。",
        "DeferredToolFilterMiddleware 在模型调用前移除尚未提升的 deferred schema，并通过 request.override(tools=active) 生成请求。工具发现只让 schema 进入 provider 请求；模型还需要另行发起结构化 tool call 才会执行工具。",
        "这个模式也改善模型选择。面对十个高度相似工具，模型容易凭名称猜；先搜索得到少量带解释的候选，再看完整 schema，成功率通常更高。工具数量增长时，应优先改进发现索引，而不是继续扩大静态 Prompt。",
      ],
      snippetId: "05-deferred-filter",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "发现前的关键问题是：未提升工具是否真的从 provider 请求中消失，而不只是从提示文字里隐藏。查看 _filter_tools 如何组合常驻、搜索与 promoted 工具即可验证。",
        takeaway:
          "过滤器只保留常驻工具、tool_search 和 ThreadState.promoted 中已提升的 schema。模型先搜索目录，再在后续请求中获得候选的完整契约；发现本身不会执行目标工具。",
      },
    },
    {
      id: "execution-boundary",
      title: "Skill 允许使用，不代表 Tool 调用有效",
      eyebrow: "执行错误",
      paragraphs: [
        "销售复盘 Skill 即使声明允许搜索，也不保证任何搜索调用都会成功。模型可能漏传必填参数、请求无权访问的数据源，或远端 MCP server 断开。Skill 只表达“方法允许用什么”，Tool schema、执行器和外部服务才决定这一次动作能否完成。",
        "工具执行层至少要区分参数错误、权限拒绝、环境故障和业务结果为空。前几类需要清楚错误，让模型修正或停止；空结果可能是有效事实。若全部返回同一种异常文本，Agent 会重复搜索、换写法，甚至把系统故障误判成没有数据。",
        "副作用工具需要幂等性意识。模型可能因超时重试，Run 也可能在恢复后重新走到边界。写文件可以使用稳定路径与原子替换；外部发送、支付或删除则应由工具实现确认、请求键或防重，而不能期待模型永不重复调用。",
        "工具返回应尽量给出结构化事实：状态、标识、路径、计数和下一步。面向用户的长解释留给 Agent，面向模型的结果先保证可判断。返回越清楚，后续轮次越少，工具层也越容易单独测试。",
      ],
      highlights: [
        "Skill 只表达“方法允许用什么”，Tool schema、执行器和外部服务才决定这一次动作能否完成。",
      ],
      snippetId: "05-tool-error",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "异常进入 Wrapper 后还要区分业务失败与图控制信号。查看 ToolErrorHandlingMiddleware 的分支，可以确认哪些异常必须继续上抛，哪些会变成模型可见的 ToolMessage。",
        takeaway:
          "GraphBubbleUp 等控制流异常原样上抛，普通 Exception 才会记录并包装成错误 ToolMessage，正常结果则走标准化路径。这样模型能修正一般调用错误，又不会吞掉中断与路由信号。",
      },
    },
    {
      id: "choose-the-extension-point",
      title: "如何选择扩展方式",
      eyebrow: "设计选择",
      paragraphs: [
        "路径验证必须由 read_file 和 Sandbox 执行，不能只写在 Skill 中。销售复盘方法如果被硬编码进 generate_report Tool，判断流程的任何变化都需要改代码，模型也无法检查中间证据。MCP schema 数量很多时，应使用 deferred discovery，避免长期占用上下文。",
        "如果需求是一次原子动作，例如查询内部 API 或转换文件，新增工具最合适。若动作已经存在，但需要稳定流程、模板与判断规则，应新增技能。若任务需要独立上下文、长时间探索或并行执行，再考虑子 Agent。",
        "权限检查、路径验证和 schema 约束应在代码中执行。Skill 可以影响模型的选择，但不能作为安全边界。写作风格、分析步骤和模板更适合放进 Skill，而不是为每种方法新增工具。",
        "扩展完成后要验证三个视角：模型能否在正确场景发现它，运行时是否拒绝无效或越权输入，用户能否从结果知道发生了什么。只测 Python 函数成功，不代表 Agent 会正确使用；只看一次聊天成功，也不代表边界可靠。",
        "Tools 与 Skills 的分离最终让 DeerFlow 保持小核心：动作契约可测试，方法指令可迭代，能力目录可按需扩展。下一章的子 Agent 会复用它们，但增加新的生命周期与隔离成本。",
        "拿销售复盘做一次完整选择：读取 PDF 和写 Markdown 使用现有文件 Tool；“先列假设、再找反证、最后给行动建议”写成 Skill；公司数据平台如果已经通过 MCP 暴露查询接口，就接入它提供的 Tool，而不是重写一套客户端；若市场调查需要独立跑很多轮，再把它交给 Sub-agent。四层可以组合，但每层只承担自己能验证的责任。",
        "还要检查 allowed-tools 的方向。它是 Skill 对当前方法所需动作的收窄，不是给 Tool 增加权限，也不是 MCP server 的认证。远端凭据、用户授权和路径检查仍由连接器与执行层负责。即使模型通过 tool_search 发现某个名字，策略过滤后不可见的 schema 仍不应进入 provider 请求。",
      ],
      bullets: [
        "原子、可校验动作：选择 Tool。",
        "可复用步骤、模板和判断方法：选择 Skill。",
        "外部系统已有工具服务：通过 MCP 接入 Tool。",
        "需要独立上下文完成局部工作：下一章选择 Sub-agent。",
      ],
    },
    {
      id: "check-understanding",
      title: "本章小结",
      eyebrow: "自测",
      paragraphs: [
        "选择扩展点时，先判断需求属于可执行动作、可复用方法、外部工具协议还是独立上下文。下一章将讨论需要独立上下文时如何使用 Sub-agent。",
      ],
      bullets: [
        "为什么“读取 sales-notes.pdf”适合 Tool，而“如何写销售复盘”适合 Skill？",
        "MCP server 接入 DeerFlow 后，模型最终调用的是协议本身还是协议提供的 Tool？",
        "tool_search 找到能力后，为什么仍不等于这个工具已经执行成功？",
      ],
    },
  ],
};

export default chapter;
