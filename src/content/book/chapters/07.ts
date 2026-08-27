import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";

const chapter: BookChapter = {
  slug: "07",
  title: "命令里的“读、查、写”从哪里来",
  subtitle: "Tool、Skill 和 MCP 分别提供动作、方法与外部连接",
  dek: "目标里没有写具体函数，却要求 Agent 读取 sales-notes.pdf、调研公开资料并写出 sales-review.md。Tool 负责一次可执行动作，Skill 提供完成一类任务的方法，MCP 把外部服务接成能力。这里用同三个动词辨清它们的职责和信任边界。",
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
    },
  ],
  sections: [
    {
      id: "tool-is-contract",
      title: "现场：read_file 是动作，不是销售复盘方法",
      eyebrow: "现场",
      paragraphs: [
        "同一个案例里，read_file 可以读取 sales-notes.pdf，搜索工具可以取得网页，write_file 可以写 sales-review.md。这些都是 Tool：模型按 schema 给参数，运行时执行一次明确动作，再把结果变成 ToolMessage。工具不知道“销售复盘应该先看渠道还是产品”，也不负责决定整篇报告结构。",
        "先给答案：Tool 是可执行接口；Skill 是给 Agent 阅读的可复用操作方法；MCP 是外部服务向客户端暴露工具的协议。MCP 连接成功后，Lead Agent 最终拿到的仍是工具对象，不是一个自动替你写好流程的 Skill。",
        "模型不会直接调用任意 Python 函数。一个工具需要稳定名称、对模型可读的描述、参数 schema 和执行实现。模型产生结构化参数，Harness 负责校验并调用，再把返回值包装成 ToolMessage。这个契约把自然语言意图和实际副作用隔开。",
        "描述决定模型何时选择工具，schema 决定它能传什么，执行器决定真正发生什么。三者都要准确。描述过宽会让模型滥用，schema 过松会把错误推迟到命令内部，执行器若返回含糊字符串，模型无法区分业务失败和系统异常。",
        "get_available_tools 的输入是工具组、模型名、是否包含 MCP、是否启用子 Agent 等选择，输出是统一的 BaseTool 列表。下一位消费者是 Skill allowed-tools 策略和 deferred 装配，而不是模型立即执行所有工具。来源不同的能力先被归一，再接受同一套过滤。",
        "工具列表也会去重和过滤。多个来源出现同名能力时，系统必须给出确定优先级；技能声明 allowed tools 后，策略会进一步收窄可见列表。模型只应该看到本次任务真正允许的动作，而不是整个部署的最大权限。",
      ],
      snippetId: "05-load-tools",
    },
    {
      id: "skill-is-method",
      title: "Skill 不执行动作，它教 Agent 怎样组合动作",
      eyebrow: "方法",
      paragraphs: [
        "一个 Skill 通常以 SKILL.md 为入口。YAML frontmatter 提供 name、description 等元数据，正文写触发条件、步骤、边界和可复用资源。解析器把文件变成类型化 Skill，运行时再按需把指令加入上下文。",
        "工具回答能做什么，技能回答应该怎样做。例如销售复盘 Skill 可以要求先提取内部访谈事实，再区分市场、产品和渠道假设，给每个结论配证据，最后使用固定模板写入 outputs。没有 read_file、搜索和 write_file，Skill 无法行动；没有 Skill，模型只能每次临时发明方法。",
        "技能还能附带 scripts、templates、references 和 assets。确定性的机械步骤应落到脚本，长篇背景应放参考文件，重复产物应复用模板。SKILL.md 只保留导航与关键约束，这样模型读取一次就能选择正确资源，不必把全部资料放进窗口。",
        "片段先用正则识别 frontmatter，缺失时返回 None。解析结果的下一位消费者是技能加载与提示构建；allowed-tools 还会进入工具策略，收窄 Agent 能调用的动作。Markdown 指令可以影响选择，但路径校验和权限拒绝仍必须由 Tool 与 Sandbox 代码强制执行。",
      ],
      snippetId: "05-skill-frontmatter",
    },
    {
      id: "deferred-discovery",
      title: "状态快照：deferred MCP Tool 被发现前后",
      eyebrow: "状态快照",
      paragraphs: [
        "假设远端搜索 MCP server 提供二百个工具。发现前，模型请求只绑定常驻工具和 tool_search，ThreadState.promoted 为空；系统提示可以列出延迟能力的简要名称，却不把二百份完整 schema 都塞进去。模型搜索“行业销量数据”后，候选工具的完整 schema 被提升，promoted 状态记录本线程已发现的能力。",
        "MCP 和大型部署可能提供上百个工具。若每轮都把所有名称、描述和 schema 发给模型，工具说明会先于用户内容耗尽上下文，也会增加错误选择。DeerFlow 因此区分常驻工具与 deferred tools。",
        "tool_search 是一个小而稳定的入口。模型先用关键词搜索能力目录，找到候选后，相关工具才在后续上下文中提升为可调用状态。这与人先查目录再打开章节相似：发现成本固定，细节按需要支付。",
        "片段展示 DeferredToolFilterMiddleware 在模型调用前找出仍应隐藏的 deferred schema，并用 request.override(tools=active) 生成新请求。下一位消费者是模型 provider。工具发现和工具执行是两步：搜索结果只让 schema 可见，随后模型还要发起结构化 tool call。",
        "这个模式也改善模型选择。面对十个高度相似工具，模型容易凭名称猜；先搜索得到少量带解释的候选，再看完整 schema，成功率通常更高。工具数量增长时，应优先改进发现索引，而不是继续扩大静态 Prompt。",
      ],
      snippetId: "05-deferred-filter",
    },
    {
      id: "execution-boundary",
      title: "失败现场：Skill 允许了搜索，Tool 仍可能拒绝参数",
      eyebrow: "失败现场",
      paragraphs: [
        "销售复盘 Skill 即使声明允许搜索，也不保证任何搜索调用都会成功。模型可能漏传必填参数、请求无权访问的数据源，或远端 MCP server 断开。Skill 只表达“方法允许用什么”，Tool schema、执行器和外部服务才决定这一次动作能否完成。",
        "工具执行层至少要区分参数错误、权限拒绝、环境故障和业务结果为空。前几类需要清楚错误，让模型修正或停止；空结果可能是有效事实。若全部返回同一种异常文本，Agent 会重复搜索、换写法，甚至把系统故障误判成没有数据。",
        "ToolErrorHandlingMiddleware 会保留 GraphBubbleUp 这类图控制信号，对普通 Exception 则记录日志并构造错误 ToolMessage。下一位消费者仍是模型。Safety 与 Sandbox 层可以在执行前拒绝高风险动作；错误进入上下文前也要受输出预算限制。",
        "副作用工具需要幂等性意识。模型可能因超时重试，Run 也可能在恢复后重新走到边界。写文件可以使用稳定路径与原子替换；外部发送、支付或删除则应由工具实现确认、请求键或防重，而不能期待模型永不重复调用。",
        "工具返回应尽量给出结构化事实：状态、标识、路径、计数和下一步。面向用户的长解释留给 Agent，面向模型的结果先保证可判断。返回越清楚，后续轮次越少，工具层也越容易单独测试。",
      ],
      snippetId: "05-tool-error",
    },
    {
      id: "choose-the-extension-point",
      title: "如果没有分层，所有能力都会变成一团 Prompt",
      eyebrow: "如果没有它",
      paragraphs: [
        "如果把 read_file 的路径验证写进 Skill，模型可以忽略它，安全边界只剩愿望。如果把完整销售复盘方法硬编码成一个 generate_report Tool，任何判断变化都要改代码，模型也看不见中间证据。如果把所有 MCP schema 常驻上下文，用户目标还没开始就被工具说明占满窗口。",
        "如果需求是一次原子动作，例如查询内部 API 或转换文件，新增工具最合适。若动作已经存在，但需要稳定流程、模板与判断规则，应新增技能。若任务需要独立上下文、长时间探索或并行执行，再考虑子 Agent。",
        "不要为了让说明看起来智能而把确定性校验写进 Skill。权限检查、路径验证和 schema 约束应在代码里执行；模型指令只能影响行为，不能成为安全边界。反过来，也不要为每种写作风格都新增工具，文字方法更适合技能。",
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
      title: "检查你是否真的懂了",
      eyebrow: "检查理解",
      paragraphs: [
        "选择扩展点时，先问变化发生在动作、方法、连接协议还是上下文边界。下一章会把最后一种情况展开。",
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
