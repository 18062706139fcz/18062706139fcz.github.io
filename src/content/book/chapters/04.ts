import type { BookChapter } from "../types";

const chapter: BookChapter = {
  slug: "04",
  title: "Context Engineering",
  subtitle: "中间件、压缩与记忆",
  dek: "模型看到的上下文不是聊天记录的原样回放。DeerFlow 用不同机制注入日期与记忆、绑定工具和技能、约束工具输出，并在预算逼近时压缩旧历史；这些机制有各自的触发时点，不能混成一个“每轮动态上下文”。",
  englishTitle: "Context Engineering",
  englishSummary:
    "DeerFlow treats context as a constructed runtime input rather than a raw transcript. DynamicContextMiddleware injects memory and the date at the agent boundary, while separate mechanisms bind tools and skills, budget tool output, summarize history, and queue durable memory updates.",
  diagram: {
    title: "上下文生命周期",
    caption: "不同运行边界分别注入、约束和压缩信息；跨过窗口边界的内容再送往摘要与长期记忆。",
    kind: "flow",
    steps: [
      { label: "动态上下文", detail: "首次注入日期与记忆，跨日更新日期" },
      { label: "输出预算", detail: "限制工具结果进入模型的体积" },
      { label: "摘要", detail: "压缩旧历史并保留关键指令" },
      { label: "长期记忆", detail: "跨线程保存稳定且高价值的事实" },
    ],
  },
  map: ["Thread messages", "Dynamic context", "Summarization", "Long-term memory"],
  englishMap: ["Thread messages", "Dynamic context", "Summarization", "Long-term memory"],
  snippets: [
    {
      id: "04-dynamic-context",
      language: "python",
      label: "dynamic_context_middleware.py",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/agents/middlewares/dynamic_context_middleware.py",
      code: `@override
def before_agent(self, state, runtime: Runtime) -> dict | None:
    return self._inject(state)

@override
async def abefore_agent(self, state, runtime: Runtime) -> dict | None:
    return self._inject(state)`,
    },
    {
      id: "04-summary-factory",
      language: "python",
      label: "lead_agent/agent.py · summarization",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/agents/lead_agent/agent.py",
      code: `return DeerFlowSummarizationMiddleware(
    **kwargs,
    skills_container_path=skills_container_path,
    skill_file_read_tool_names=config.skill_file_read_tool_names,
    before_summarization=hooks,
    preserve_recent_skill_count=config.preserve_recent_skill_count,
    preserve_recent_skill_tokens=config.preserve_recent_skill_tokens,
    preserve_recent_skill_tokens_per_skill=config.preserve_recent_skill_tokens_per_skill,
)`,
    },
    {
      id: "04-skill-preservation",
      language: "python",
      label: "summarization_middleware.py · preserve skills",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/agents/middlewares/summarization_middleware.py",
      code: `for bundle in reversed(bundles):
    if kept >= self._preserve_recent_skill_count:
        break
    if bundle.skill_key in seen_skill_keys:
        continue
    if bundle.skill_tool_tokens > self._preserve_recent_skill_tokens_per_skill:
        continue
    if total_tokens + bundle.skill_tool_tokens > self._preserve_recent_skill_tokens:
        continue

    selected.append(bundle)
    total_tokens += bundle.skill_tool_tokens
    kept += 1
    seen_skill_keys.add(bundle.skill_key)`,
    },
    {
      id: "04-tool-output-budget",
      language: "python",
      label: "tool_output_budget_middleware.py · awrap_tool_call",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/agents/middlewares/tool_output_budget_middleware.py",
      code: `result = await handler(request)
if not self._config.enabled:
    return result
if not _needs_budget(result, self._config):
    return result
outputs_path = _resolve_outputs_path(request)
return await asyncio.to_thread(_patch_result, result, self._config, outputs_path)`,
    },
    {
      id: "04-memory-queue",
      language: "python",
      label: "memory_middleware.py · durable memory queue",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/agents/middlewares/memory_middleware.py",
      code: `user_id = get_effective_user_id()
queue = get_memory_queue()
queue.add(
    thread_id=thread_id,
    messages=filtered_messages,
    agent_name=self._agent_name,
    user_id=user_id,
    correction_detected=correction_detected,
    reinforcement_detected=reinforcement_detected,
)

return None`,
    },
  ],
  sections: [
    {
      id: "context-is-built",
      title: "上下文不是历史的同义词，而是分层注入的运行输入",
      eyebrow: "心智模型",
      paragraphs: [
        "聊天历史只回答发生过什么，模型真正需要的上下文还包括现在是什么日期，以及哪些长期记忆与当前用户有关。固定版本的 DynamicContextMiddleware 运行在 before_agent：首次会话会在第一条 HumanMessage 前插入隐藏的 system-reminder，同一天再次进入时不改消息，跨过午夜后只更新日期提醒。",
        "上传文件、技能内容、工具 schema 与 Agent 身份并不是 DynamicContextMiddleware 一次性注入的。它们分别来自 uploads 处理、系统提示构建、工具绑定和 runtime config，来源与寿命都不同。把这些路径分开，才能判断某段信息何时进入模型，也不会把“首次会话注入”误写成“每次模型调用都重算”。",
        "Context Engineering 的重点不是塞入更多文字，而是让每一类信息有来源、有寿命、有优先级。系统约束应稳定；用户目标跟随线程；工具结果只在需要时保留；文件内容优先用路径和摘要引用；可重建的信息不要重复占用 token。",
        "当模型表现异常时，应先打印最终送入 provider 的消息，而不是只看数据库里的 Thread。中间件可能已经摘要、过滤、插入或重写内容。你调试的是模型看见的快照，而不是产品保存的全部事实。",
      ],
      snippetId: "04-dynamic-context",
    },
    {
      id: "summarization-is-state-transition",
      title: "摘要不是删聊天，而是一次状态迁移",
      eyebrow: "压缩",
      paragraphs: [
        "长线程迟早碰到 token 上限。DeerFlow 的 SummarizationMiddleware 根据配置的 trigger 判断何时压缩，再用独立模型把较早消息变成摘要，同时按 keep 规则保留最近内容。原始消息仍可在持久层用于审计，模型窗口里换成更短表示。",
        "触发条件与保留条件必须分开。trigger 回答什么时候需要压缩，keep 回答压缩后哪些原文必须留下。只设阈值不设保留策略，最新工具结果可能刚产生就被改写；只保留最近若干条，也可能在一轮包含巨大工具输出时仍超预算。",
        "摘要前还可以运行 hook。若长期记忆开启，memory_flush_hook 会先把值得保存的事实排入记忆更新，避免它们随着旧消息压缩而只剩模糊概括。这个顺序把当前任务的短期上下文和跨线程使用的长期事实分开处理。",
        "摘要模型被标记为 middleware:summarize，并且不在模型层重复绑定 tracing callback。这样成本统计能把它与 Lead Agent 调用区分开，同时整个摘要过程仍属于同一个图级 trace。可观测性也属于上下文工程，因为没有调用归属就无法优化预算。",
      ],
      snippetId: "04-summary-factory",
    },
    {
      id: "skills-survive-compression",
      title: "技能指令不能被普通摘要悄悄改写",
      eyebrow: "保真",
      paragraphs: [
        "技能通常以系统消息或读取后的 SKILL.md 内容进入上下文。它们包含执行规则、资源路径和安全边界，不是普通对话事实。如果摘要模型把必须先检查文件压成建议检查文件，行为契约就改变了。",
        "DeerFlow 的摘要中间件识别技能文件读取，并配置 preserve_recent_skill_count、总 token 与单技能 token 上限。最近使用的技能内容可以原样跨过摘要边界，较旧技能则按预算淘汰。这个策略在保真与窗口大小之间做显式取舍。",
        "技能保留仍有上限，因为完整复制所有 SKILL.md 会让压缩失去意义。合理做法是保留当前任务真正启用的最近技能，并让模型在需要时重新读取其他技能。技能系统提供按需加载，摘要系统提供有限保真，两者必须配合。",
        "自定义技能作者也应减少无关篇幅，把不可违反的约束放在清楚标题下，并用稳定路径引用大段参考材料。上下文系统能保护重要内容，却无法替作者判断每一句都同等重要。写得越聚焦，跨多轮运行越可靠。",
      ],
      snippetId: "04-skill-preservation",
    },
    {
      id: "tool-output-budget",
      title: "工具输出先预算，再进入模型窗口",
      eyebrow: "预算",
      paragraphs: [
        "一次 grep、网页抓取或日志查询可能返回几十万字符。工具执行成功不代表输出应该原样喂给模型。ToolOutputBudgetMiddleware 依据配置限制内容，把过大的结果截断或降级，同时保留模型继续工作的必要提示。",
        "预算发生在工具与模型的接缝处。太早限制会让工具无法生成完整文件，太晚限制则 provider 已经收到超长请求。DeerFlow 区分工具的真实产物与 ToolMessage 表示：文件可以完整留在 Sandbox，消息只携带路径、摘要或有限预览。",
        "错误输出同样需要预算。编译失败可能喷出巨大堆栈，网页工具可能返回错误页 HTML。如果错误处理中间件把所有内容塞回上下文，Agent 会在重复重试中迅速耗尽窗口。限制长度并保留错误类型、命令和尾部信息通常更有用。",
        "调预算时不要只追求更小。截断过度会让模型看不到关键证据，开始猜测或重复调用。应观察具体工具的返回分布，给搜索、命令和文件读取不同上限，并通过路径让模型能分段读取，而不是一次吞下全部。",
      ],
      snippetId: "04-tool-output-budget",
    },
    {
      id: "memory-is-not-history",
      title: "长期记忆不是无限聊天记录",
      eyebrow: "记忆",
      paragraphs: [
        "MemoryMiddleware 处理的是跨线程仍有价值的事实，例如偏好、长期项目背景和稳定约束。它不会把每条消息都永久注入未来对话；那样既昂贵，也会把一次性指令误当成长期身份。",
        "记忆更新通常异步排队，由 updater 从对话中提取候选事实，再写入按用户和 Agent 隔离的存储。下一次运行时，中间件读取相关记忆并注入提示。写入与读取都带身份范围，避免同名线程或不同自定义 Agent 共享不该共享的事实。",
        "摘要与记忆经常被混淆。摘要服务当前 Thread，目标是让同一任务继续；记忆服务未来 Thread，目标是减少用户重复解释。前者保留控制流和近期证据，后者只保留稳定、高价值事实。把摘要直接当记忆，会把旧任务的临时状态带到新任务。",
        "最安全的记忆设计包含可见性和可删除性。用户应能知道系统记住了什么，错误事实应能修正或移除。技术上也要让记忆存储与 checkpoint 分离：清理一个线程不必抹掉全部偏好，关闭记忆也不影响 Run 的恢复能力。",
      ],
      snippetId: "04-memory-queue",
      note: "历史回答过去说过什么；摘要回答当前任务还需要什么；记忆回答未来任务仍值得知道什么。",
    },
  ],
};

export default chapter;
