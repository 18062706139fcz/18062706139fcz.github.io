import type { BookChapter } from "../types";

const chapter: BookChapter = {
  slug: "06",
  title: "Sub-agents",
  subtitle: "委派、隔离与结果回流",
  dek: "子 Agent 不是更长的工具调用。它拥有自己的模型循环、技能与轮次预算，却必须继承必要的线程和沙箱边界，并把有限结果交还 Lead Agent。",
  englishTitle: "Sub-agents",
  englishSummary:
    "A DeerFlow sub-agent is a bounded agent runtime with its own prompt, tools, skills, turn budget, cancellation state and token accounting. The task tool selects a registered configuration, narrows the assignment, shares only necessary sandbox and thread data, and returns a compact result to the lead agent.",
  diagram: {
    title: "委派与结果回流",
    caption: "父 Agent 只交出清晰任务与必要边界，子 Agent 在独立循环里工作，再回传有限结果。",
    kind: "flow",
    steps: [
      { label: "Parent", detail: "识别可并行或需专长的子任务" },
      { label: "Task tool", detail: "选择配置并收窄任务说明" },
      { label: "Sub-agent", detail: "在隔离状态和预算中执行" },
      { label: "Result", detail: "向 Lead Agent 返回结论与产物" },
    ],
  },
  map: ["task tool", "Subagent registry", "Executor loop", "Result back to lead"],
  englishMap: ["Task tool", "Subagent registry", "Executor loop", "Result to lead"],
  snippets: [
    {
      id: "06-task-tool",
      language: "python",
      label: "tools/builtins/task_tool.py",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/tools/builtins/task_tool.py",
      code: `@tool("task", parse_docstring=True)
async def task_tool(
    runtime: Runtime,
    description: str,
    prompt: str,
    subagent_type: str,
    tool_call_id: Annotated[str, InjectedToolCallId],
) -> str:`,
    },
    {
      id: "06-subagent-stream",
      language: "python",
      label: "subagents/executor.py · _aexecute",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/subagents/executor.py",
      code: `async for chunk in agent.astream(state, config=run_config, context=context, stream_mode="values"):  # type: ignore[arg-type]
    # Cooperative cancellation: check if parent requested stop.
    # Note: cancellation is only detected at astream iteration boundaries,
    # so long-running tool calls within a single iteration will not be
    # interrupted until the next chunk is yielded.
    if result.cancel_event.is_set():
        logger.info(f"[trace={self.trace_id}] Subagent {self.config.name} cancelled by parent")
        result.try_set_terminal(
            SubagentStatus.CANCELLED,
            error="Cancelled by user",
            token_usage_records=collector.snapshot_records(),
        )`,
    },
    {
      id: "06-registry-resolution",
      language: "python",
      label: "subagents/registry.py · get_subagent_config",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/subagents/registry.py",
      code: `# Step 1: Look up built-in, then fall back to custom_agents
config = BUILTIN_SUBAGENTS.get(name)
if config is None:
    config = _build_custom_subagent_config(name, app_config=app_config)
if config is None:
    return None

# Step 2: Apply per-agent overrides from config.yaml agents section.
# Only explicit per-agent overrides are applied here. Global defaults
# (timeout_seconds, max_turns at the top level) apply to built-in agents
# but must NOT override custom agents' own values — custom agents define
# their own defaults in the custom_agents section.
subagents_config = _resolve_subagents_app_config(app_config)
is_builtin = name in BUILTIN_SUBAGENTS
agent_override = subagents_config.agents.get(name)

overrides = {}`,
    },
    {
      id: "06-initial-state",
      language: "python",
      label: "subagents/executor.py · _build_initial_state",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/subagents/executor.py",
      code: `# Load skills as conversation items (Codex pattern)
skills = await self._load_skills()
filtered_tools = self._apply_skill_allowed_tools(skills)
skill_messages = await self._load_skill_messages(skills)

# Combine system_prompt and skills into a single SystemMessage.
# Some LLM APIs reject multiple SystemMessages with
# "System message must be at the beginning."
system_parts: list[str] = []
if self.config.system_prompt:
    system_parts.append(self.config.system_prompt)
for skill_msg in skill_messages:
    system_parts.append(skill_msg.content)

messages: list[Any] = []
if system_parts:
    messages.append(SystemMessage(content="\\n\\n".join(system_parts)))

# Then the actual task
messages.append(HumanMessage(content=task))`,
    },
  ],
  sections: [
    {
      id: "delegation-is-a-tool-call",
      title: "委派从 task 工具开始",
      eyebrow: "入口",
      paragraphs: [
        "Lead Agent 通过 task 工具发起委派。参数包含简短 description、完整 prompt 和 subagent_type。description 用于进度与记录，prompt 是执行者真正收到的任务，type 则从注册表选择配置。三者分开，避免把 UI 标题当作工作说明。",
        "对模型而言，委派仍是一种工具调用，因此会进入普通的参数校验、权限、事件和 ToolMessage 流程。对运行时而言，它比普通工具更重：需要创建 Agent、装配模型与工具、维护取消状态、统计 token，并可能持续多个轮次。",
        "task 工具会验证类型和全局限制。不存在的 subagent_type 应立即返回可理解错误；总委派数、并发数和嵌套深度也受配置约束。没有这些限制，一个主 Agent 可能在不确定任务上不断派生新执行者，资源消耗呈树状增长。",
        "好的委派 prompt 应包含目标、输入、边界和期望输出，而不是只说帮我研究。子 Agent 不自动拥有父 Agent 的全部思考过程；任务写得不自洽，它只能重新探索或返回缺信息。委派质量首先是接口设计问题。",
      ],
      snippetId: "06-task-tool",
    },
    {
      id: "registry-selects-runtime",
      title: "注册表选择的是一套运行配置",
      eyebrow: "配置",
      paragraphs: [
        "SubagentRegistry 保存具名配置，例如 general-purpose 或 bash agent。配置不只是提示词，还包括模型、最大轮次、系统提示、可用工具和技能。Lead Agent 选择一个类型，相当于选择了一组预先审查的执行边界。",
        "通用子 Agent 适合研究、分析和多工具任务；更窄的执行者可以只开放 bash 或特定技能。窄配置减少错误选择和上下文成本，也降低权限面。若所有任务都交给拥有全部工具的通用执行者，多 Agent 只会增加开销，不会增加结构。",
        "注册表把创建逻辑与调用逻辑分开。task 工具不需要知道每种执行者如何配置，Executor 只接收解析后的 SubagentConfig。新增类型时修改配置和注册，不必在 Lead Agent Prompt 里硬编码分支。",
        "模型选择也可以和主 Agent 不同。复杂规划留给强模型，批量检索或格式整理交给更快模型；但调用方必须能从 token 记录看到成本归属。DeerFlow 用 subagent:name 标签和 collector 单独统计，避免全部记在 Lead Agent 头上。",
      ],
      snippetId: "06-registry-resolution",
    },
    {
      id: "narrowed-context",
      title: "隔离的重点是收窄上下文，不是复制整条线程",
      eyebrow: "上下文",
      paragraphs: [
        "Executor 构建初始 state 时，先加载配置允许的技能，将技能正文与系统提示合并为单个 SystemMessage，再追加 task 的 HumanMessage。部分模型要求系统消息只出现在开头，这个合并步骤同时保持兼容性和指令顺序。",
        "父线程消息不会整段复制。子 Agent 只收到任务描述和被选择的技能，从而避免几十轮历史占满窗口，也减少无关用户信息扩散。确实需要的事实应由 Lead Agent 写进 prompt，或放在双方可访问的工作文件中。",
        "SandboxState 与 ThreadData 可以从父运行传入。共享 sandbox 让子 Agent 能读取父任务已生成的文件，thread_id 让工具使用正确工作目录；但共享的是稳定 id 与范围，不是父 Agent 的内部对象。",
        "技能还可以声明 allowed tools，Executor 在构建初始 state 时据此过滤工具。这样子 Agent 即使加载了通用工具目录，也只能调用当前技能允许的部分。上下文收窄和权限收窄在同一个装配阶段完成。",
      ],
      snippetId: "06-initial-state",
    },
    {
      id: "independent-loop",
      title: "子 Agent 有自己的循环与停止条件",
      eyebrow: "执行",
      paragraphs: [
        "Executor 使用 create_agent 构造独立图，再通过 astream 逐步执行。run_config 设置 recursion_limit、callbacks 和调用标签；context 带入 thread_id 与 AppConfig。它不是在主 Agent 当前模型调用里递归生成文字，而是一段真正可观察的子运行。",
        "流式 values 让 Executor 收集每轮状态中的 AIMessage，并保留最终回答。捕获消息时按 id 去重，避免同一状态快照重复追加。最终结果只取最后一条 AIMessage 的可读内容，主 Agent 不需要吞下子循环的全部轨迹。",
        "取消是协作式的。Executor 在开始前和每次 astream 迭代边界检查 cancel_event；如果一个工具调用长时间不返回，取消要等到下一个 chunk 才能观察。这个限制必须在产品上诚实呈现，不能承诺点击后瞬间终止所有外部副作用。",
        "最大轮次和超时为每个子 Agent 单独配置。子任务耗尽预算不应让主 Run 无声消失；Executor 返回明确状态与错误，Lead Agent 决定重试、换方法、缩小任务或向用户解释。局部失败需要回到上层决策。",
      ],
      snippetId: "06-subagent-stream",
    },
    {
      id: "results-not-transcripts",
      title: "回流的是结果，不是整份逐字稿",
      eyebrow: "回流",
      paragraphs: [
        "子 Agent 完成后，SubagentResult 包含 task_id、状态、最终文本、错误、捕获的 AI 消息与 token 记录。task 工具把适合主 Agent 继续判断的部分转换为 ToolMessage。主 Agent 获得结论和引用路径，而不是被迫重演全部子循环。",
        "大型产物应写入共享 Sandbox。子 Agent 可以生成报告、数据或代码文件，再在最终文本中说明路径。这样结果不受 ToolMessage 长度限制，Lead Agent 也能按需读取或直接 present。文件成为稳定交接面。",
        "并行委派只有在任务互不依赖时才有价值。若 B 必须读取 A 的结论，先后执行更清楚；若多个子 Agent 同时修改同一文件，还需要额外锁或分区。多 Agent 不能自动消除共享状态冲突。",
        "是否委派可以用三个问题判断：任务能否写成自洽输入，是否值得独立消耗多个轮次，结果能否压缩成清楚交付。任一答案为否，Lead Agent 自己调用一两个工具往往更快、更可靠。",
      ],
      note: "子 Agent 的价值来自边界清楚的独立工作，不来自 Agent 数量本身。",
    },
  ],
};

export default chapter;
