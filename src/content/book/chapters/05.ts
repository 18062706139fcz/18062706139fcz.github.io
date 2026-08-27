import type { BookChapter } from "../types";

const chapter: BookChapter = {
  slug: "05",
  title: "Tools 与 Skills",
  subtitle: "能力如何被发现和调用",
  dek: "工具定义一次可执行动作，技能定义完成一类任务的方法。DeerFlow 把两者分开，再用权限、按需发现和结果预算把能力交给模型，而不是把所有说明一次性塞进 Prompt。",
  englishTitle: "Tools and Skills",
  englishSummary:
    "Tools are executable contracts; skills are task-specific operating instructions. DeerFlow loads a small stable tool surface, discovers deferred capabilities on demand, parses SKILL.md metadata, filters tools through skill policy, and keeps execution results inside explicit security and context budgets.",
  diagram: {
    title: "能力发现链路",
    caption: "能力先成为可验证契约，再经过策略与按需发现进入模型，最后返回受控结果。",
    kind: "layers",
    steps: [
      { label: "Tool contract", detail: "名称、参数与可执行动作" },
      { label: "Policy", detail: "按 Agent、技能与环境过滤" },
      { label: "Skill / MCP", detail: "按任务发现操作方法与外部能力" },
      { label: "Result", detail: "把成功或错误变成有限消息" },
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
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/tools/tools.py",
      code: `def get_available_tools(
    groups: list[str] | None = None,
    include_mcp: bool = True,
    model_name: str | None = None,
    subagent_enabled: bool = False,
    *,
    app_config: AppConfig | None = None,
) -> list[BaseTool]:`,
    },
    {
      id: "05-skill-frontmatter",
      language: "python",
      label: "skills/parser.py · frontmatter",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/skills/parser.py",
      code: `front_matter_match = re.match(r"^---\\s*\\n(.*?)\\n---\\s*\\n", content, re.DOTALL)
if not front_matter_match:
    return None

front_matter_text = front_matter_match.group(1)`,
    },
    {
      id: "05-deferred-filter",
      language: "python",
      label: "deferred_tool_filter_middleware.py · _filter_tools",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/agents/middlewares/deferred_tool_filter_middleware.py",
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
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/agents/middlewares/tool_error_handling_middleware.py",
      code: `try:
    return handler(request)
except GraphBubbleUp:
    # Preserve LangGraph control-flow signals (interrupt/pause/resume).
    raise
except Exception as exc:
    logger.exception("Tool execution failed (sync): name=%s id=%s", request.tool_call.get("name"), request.tool_call.get("id"))
    return self._build_error_message(request, exc)`,
    },
  ],
  sections: [
    {
      id: "tool-is-contract",
      title: "工具首先是一份可验证的调用契约",
      eyebrow: "定义",
      paragraphs: [
        "模型不会直接调用任意 Python 函数。一个工具需要稳定名称、对模型可读的描述、参数 schema 和执行实现。模型产生结构化参数，Harness 负责校验并调用，再把返回值包装成 ToolMessage。这个契约把自然语言意图和实际副作用隔开。",
        "描述决定模型何时选择工具，schema 决定它能传什么，执行器决定真正发生什么。三者都要准确。描述过宽会让模型滥用，schema 过松会把错误推迟到命令内部，执行器若返回含糊字符串，模型无法区分业务失败和系统异常。",
        "DeerFlow 的工具来源不止内置模块。Sandbox 提供文件和命令工具，社区包提供搜索与抓取，MCP 连接外部服务，自定义扩展还能登记额外工具。Lead Agent 在装配时把这些来源归一为 BaseTool 列表，循环只面对统一接口。",
        "工具列表也会去重和过滤。多个来源出现同名能力时，系统必须给出确定优先级；技能声明 allowed tools 后，策略会进一步收窄可见列表。模型只应该看到本次任务真正允许的动作，而不是整个部署的最大权限。",
      ],
      snippetId: "05-load-tools",
    },
    {
      id: "skill-is-method",
      title: "技能不执行动作，它教 Agent 怎样完成任务",
      eyebrow: "方法",
      paragraphs: [
        "一个 Skill 通常以 SKILL.md 为入口。YAML frontmatter 提供 name、description 等元数据，正文写触发条件、步骤、边界和可复用资源。解析器把文件变成类型化 Skill，运行时再按需把指令加入上下文。",
        "工具回答能做什么，技能回答应该怎样做。例如 bash 能运行命令，但部署技能会说明先检查什么、用哪个脚本、哪些输出必须交付、遇到网络限制怎样处理。没有工具，技能无法行动；没有技能，模型可能每次临时发明流程。",
        "技能还能附带 scripts、templates、references 和 assets。确定性的机械步骤应落到脚本，长篇背景应放参考文件，重复产物应复用模板。SKILL.md 只保留导航与关键约束，这样模型读取一次就能选择正确资源，不必把全部资料放进窗口。",
        "解析 frontmatter 时要拒绝缺少名称、格式损坏或路径越界的内容。技能文件来自用户、仓库或安装包，不能因为是 Markdown 就默认可信。DeerFlow 的验证、权限与安全扫描模块共同决定它能否进入运行时。",
      ],
      snippetId: "05-skill-frontmatter",
    },
    {
      id: "deferred-discovery",
      title: "能力按需发现，避免工具列表吞掉上下文",
      eyebrow: "发现",
      paragraphs: [
        "MCP 和大型部署可能提供上百个工具。若每轮都把所有名称、描述和 schema 发给模型，工具说明会先于用户内容耗尽上下文，也会增加错误选择。DeerFlow 因此区分常驻工具与 deferred tools。",
        "tool_search 是一个小而稳定的入口。模型先用关键词搜索能力目录，找到候选后，相关工具才在后续上下文中提升为可调用状态。这与人先查目录再打开章节相似：发现成本固定，细节按需要支付。",
        "延迟发现不是字符串搜索的装饰。系统需要把候选能力与服务器、权限和当前 Agent 关联起来，避免模型通过搜索绕过 allowlist。DeferredToolFilterMiddleware 在模型调用前过滤和提升，确保发现结果仍受同一策略约束。",
        "这个模式也改善模型选择。面对十个高度相似工具，模型容易凭名称猜；先搜索得到少量带解释的候选，再看完整 schema，成功率通常更高。工具数量增长时，应优先改进发现索引，而不是继续扩大静态 Prompt。",
      ],
      snippetId: "05-deferred-filter",
    },
    {
      id: "execution-boundary",
      title: "调用成功不等于任务成功",
      eyebrow: "执行",
      paragraphs: [
        "工具执行层至少要区分参数错误、权限拒绝、环境故障和业务结果为空。前几类需要清楚错误，让模型修正或停止；空结果可能是有效事实。若全部返回同一种异常文本，Agent 会重复搜索、换写法，甚至把系统故障误判成没有数据。",
        "ToolErrorHandlingMiddleware 把可恢复异常转换为 ToolMessage，使模型能在下一轮看到原因。Safety 与 Sandbox 层仍可在执行前拒绝高风险动作。错误进入上下文前还要受输出预算限制，避免长堆栈淹没真正问题。",
        "副作用工具需要幂等性意识。模型可能因超时重试，Run 也可能在恢复后重新走到边界。写文件可以使用稳定路径与原子替换；外部发送、支付或删除则应由工具实现确认、请求键或防重，而不能期待模型永不重复调用。",
        "工具返回应尽量给出结构化事实：状态、标识、路径、计数和下一步。面向用户的长解释留给 Agent，面向模型的结果先保证可判断。返回越清楚，后续轮次越少，工具层也越容易单独测试。",
      ],
      snippetId: "05-tool-error",
    },
    {
      id: "choose-the-extension-point",
      title: "扩展 DeerFlow 时，先选对层级",
      eyebrow: "选择",
      paragraphs: [
        "如果需求是一次原子动作，例如查询内部 API 或转换文件，新增工具最合适。若动作已经存在，但需要稳定流程、模板与判断规则，应新增技能。若任务需要独立上下文、长时间探索或并行执行，再考虑子 Agent。",
        "不要为了让说明看起来智能而把确定性校验写进 Skill。权限检查、路径验证和 schema 约束应在代码里执行；模型指令只能影响行为，不能成为安全边界。反过来，也不要为每种写作风格都新增工具，文字方法更适合技能。",
        "扩展完成后要验证三个视角：模型能否在正确场景发现它，运行时是否拒绝无效或越权输入，用户能否从结果知道发生了什么。只测 Python 函数成功，不代表 Agent 会正确使用；只看一次聊天成功，也不代表边界可靠。",
        "Tools 与 Skills 的分离最终让 DeerFlow 保持小核心：动作契约可测试，方法指令可迭代，能力目录可按需扩展。下一章的子 Agent 会复用它们，但增加新的生命周期与隔离成本。",
      ],
      bullets: ["原子动作：Tool。", "可复用方法：Skill。", "独立上下文与长任务：Sub-agent。"],
    },
  ],
};

export default chapter;
