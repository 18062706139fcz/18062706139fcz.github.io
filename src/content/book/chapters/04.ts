import type { BookChapter } from "../types";

const chapter: BookChapter = {
  slug: "04",
  title: "模型每一轮究竟看见了什么",
  subtitle: "Thread 历史不等于发给模型的上下文",
  dek: "Lead Agent 已读完 sales-notes.pdf，正准备调研并写入 /mnt/user-data/outputs/sales-review.md。此刻模型看到的不是数据库聊天记录原样回放，而是静态提示、消息、日期与记忆提醒、上传文件信息、工具 schema 和摘要共同构造的一次运行输入。",
  englishTitle: "Context Engineering",
  englishSummary:
    "DeerFlow treats context as a constructed runtime input rather than a raw transcript. DynamicContextMiddleware injects memory and the date at the agent boundary, while separate mechanisms bind tools and skills, budget tool output, summarize history, and queue durable memory updates.",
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
      title: "现场：先列清模型输入的来源，再谈 Prompt",
      eyebrow: "心智模型",
      paragraphs: [
        "聊天历史只回答发生过什么。当前这一轮真正送给模型的内容至少来自六处：稳定的 system prompt，ThreadState.messages，DynamicContextMiddleware 的日期与记忆提醒，UploadsMiddleware 生成的 sales-notes.pdf 上下文，绑定给模型的工具 schema，以及摘要中间件产生的压缩表示。",
        "先给答案：Context Engineering 不是把所有有用信息拼成一个超长 Prompt，而是决定每类信息何时进入、保存多久、超预算时如何降级。调试错误回答时，数据库里的 Thread 只能提供原材料，最终 provider 请求才是模型真正见到的状态快照。",
        "固定版本的 DynamicContextMiddleware 运行在 before_agent：首次会话会在第一条 HumanMessage 前插入隐藏的 system-reminder，同一天再次进入时不改消息，跨过午夜后只更新日期提醒。它不是每个模型节点都重新抓取全部上下文的总管。",
        "上传文件、技能内容、工具 schema 与 Agent 身份并不是 DynamicContextMiddleware 一次性注入的。它们分别来自 uploads 处理、系统提示构建、工具绑定和 runtime config，来源与寿命都不同。把这些路径分开，才能判断某段信息何时进入模型，也不会把“首次会话注入”误写成“每次模型调用都重算”。",
        "Context Engineering 的重点不是塞入更多文字，而是让每一类信息有来源、有寿命、有优先级。系统约束应稳定；用户目标跟随线程；工具结果只在需要时保留；文件内容优先用路径和摘要引用；可重建的信息不要重复占用 token。",
        "代码片段的输入是 state 与 runtime，输出是一个可选状态补丁。下一位消费者是后续中间件或模型节点。Uploads、工具绑定和 runtime config 走独立路径，不属于 DynamicContextMiddleware；把来源混写，会让排查“模型为什么没看到文件”走错目录。",
        "因此所谓“模型忘了”，至少有四种不同原因：信息从未注入、注入后被摘要、工具结果因预算只留了路径，或长期记忆尚未异步写成。只有最后一种和记忆队列有关；先检查最终消息快照，才能避免把所有问题都归咎于模型能力。",
      ],
      snippetId: "04-dynamic-context",
    },
    {
      id: "summarization-is-state-transition",
      title: "状态快照：摘要前后，历史仍在，模型表示变短",
      eyebrow: "状态快照",
      paragraphs: [
        "在 sales-review.md 写作中，模型可能已经读过访谈、做过多次搜索并检查过数据。摘要前的模型快照包含较长的 HumanMessage、AIMessage 与 ToolMessage 序列；触发后，较早部分换成一条摘要表示，近期消息与必须保真的内容继续原样留在窗口。",
        "长线程迟早碰到 token 上限。DeerFlow 的 SummarizationMiddleware 根据配置的 trigger 判断何时压缩，再用独立模型把较早消息变成摘要，同时按 keep 规则保留最近内容。原始事实由相应持久层保存，模型窗口里使用的是更短表示；摘要不是把数据库历史物理删除。",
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
      title: "失败现场：一次超大搜索结果挤掉了真正目标",
      eyebrow: "失败现场",
      paragraphs: [
        "假设搜索工具返回二十万字符网页正文。如果全部进入 ToolMessage，下一轮可能因为窗口超限失败，也可能把最前面的用户目标和 Skill 规则挤到模型注意力边缘。页面表现为模型突然忘记要生成 sales-review.md，反复总结某一页资料。",
        "一次 grep、网页抓取或日志查询可能返回几十万字符。工具执行成功不代表输出应该原样喂给模型。ToolOutputBudgetMiddleware 依据配置限制内容，把过大的结果截断或降级，同时保留模型继续工作的必要提示。",
        "预算发生在工具与模型的接缝处。太早限制会让工具无法生成完整文件，太晚限制则 provider 已经收到超长请求。DeerFlow 区分工具的真实产物与 ToolMessage 表示：文件可以完整留在 Sandbox，消息只携带路径、摘要或有限预览。",
        "错误输出同样需要预算。编译失败可能喷出巨大堆栈，网页工具可能返回错误页 HTML。如果错误处理中间件把所有内容塞回上下文，Agent 会在重复重试中迅速耗尽窗口。限制长度并保留错误类型、命令和尾部信息通常更有用。",
        "调预算时不要只追求更小。截断过度会让模型看不到关键证据，开始猜测或重复调用。应观察具体工具的返回分布，给搜索、命令和文件读取不同上限，并通过路径让模型能分段读取，而不是一次吞下全部。",
      ],
      snippetId: "04-tool-output-budget",
    },
    {
      id: "memory-is-not-history",
      title: "如果没有摘要与记忆分工，旧任务会污染新任务",
      eyebrow: "记忆",
      paragraphs: [
        "如果没有摘要，当前 Thread 会随着每轮工具调用无限增长；如果把摘要直接当长期记忆，下一次无关任务又会收到本次销售复盘的临时状态。两者解决的时间范围不同，不能用同一份文本偷懒代替。",
        "MemoryMiddleware 处理的是跨线程仍有价值的事实，例如偏好、长期项目背景和稳定约束。它不会把每条消息都永久注入未来对话；那样既昂贵，也会把一次性指令误当成长期身份。",
        "记忆更新会异步进入带去抖的队列，由 updater 从对话中提取候选事实，再写入按用户和 Agent 隔离的存储。它是 best-effort：进程若在定时任务 flush 前退出，最近一次更新可能尚未落盘。下一次运行时，中间件只能读取已经写成功的相关记忆。",
        "摘要与记忆经常被混淆。摘要服务当前 Thread，目标是让同一任务继续；记忆服务未来 Thread，目标是减少用户重复解释。前者保留控制流和近期证据，后者只保留稳定、高价值事实。把摘要直接当记忆，会把旧任务的临时状态带到新任务。",
        "最安全的记忆设计包含可见性和可删除性。用户应能知道系统记住了什么，错误事实应能修正或移除。技术上也要让记忆存储与 checkpoint 分离：清理一个线程不必抹掉全部偏好，关闭记忆也不影响 Run 的恢复能力。",
      ],
      snippetId: "04-memory-queue",
      note: "历史回答过去说过什么；摘要回答当前任务还需要什么；记忆回答未来任务仍值得知道什么。",
    },
    {
      id: "check-understanding",
      title: "检查你是否真的懂了",
      eyebrow: "检查理解",
      paragraphs: [
        "把“上下文”拆成来源和寿命后，很多模型问题都会变得可检查。下一章会继续拆开工具 schema、Skill 指令和 MCP 工具，解释它们为什么都能影响行为，却不是同一种能力。",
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
