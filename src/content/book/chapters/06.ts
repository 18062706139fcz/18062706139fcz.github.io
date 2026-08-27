import type { BookChapter } from "../types";

const chapter: BookChapter = {
  slug: "06",
  title: "什么时候该交给 Sub-agent",
  subtitle: "隔离的是对话，继承的是工作边界",
  dek: "为了完成 sales-review.md，Lead Agent 可以把市场、产品和渠道原因分别交给 Sub-agent 调查。子 Agent 不是第二个完整 DeerFlow，也不是复制父对话的分身；它获得一段自洽任务、受限工具和共享文件边界，在独立循环里工作后只把结果交回父 Agent。",
  englishTitle: "Sub-agents",
  englishSummary:
    "A DeerFlow sub-agent is a bounded agent runtime with its own prompt, tools, skills, turn budget, cancellation state and token accounting. The task tool selects a registered configuration, narrows the assignment, shares only necessary sandbox and thread data, and returns a compact result to the lead agent.",
  diagram: {
    title: "一次受限委派的四个边界",
    caption:
      "父 Agent 交出局部问题；Executor 重建上下文；双方共享线程文件范围；最终字符串回到父循环。",
    kind: "flow",
    steps: [
      { label: "Parent", detail: "写出市场因素的自洽局部任务" },
      { label: "task Tool", detail: "解析类型、限制并创建 Executor" },
      { label: "Child loop", detail: "新消息列中独立调用模型与工具" },
      { label: "Result", detail: "最终文本与文件路径回到父 Agent" },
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
      title: "现场：把市场因素单独交出去调查",
      eyebrow: "现场",
      paragraphs: [
        "Lead Agent 已从 sales-notes.pdf 发现销售、产品和渠道三组线索。市场数据调研相对独立，它可以调用 task 工具，description 写“调查外部市场因素”，prompt 则明确时间范围、需要的证据、可用文件和返回格式。父 Agent 自己继续整理内部访谈。",
        "先给答案：Sub-agent 适合能写成自洽输入、值得独立跑多轮、结果又能压缩回传的局部任务。只需要读一次文件或调一次 API 时，普通 Tool 更便宜；任务严重依赖父对话里的隐含语境时，留在 Lead Agent 更可靠。",
        "Lead Agent 通过 task 工具发起委派。参数包含简短 description、完整 prompt 和 subagent_type。description 用于进度与记录，prompt 是执行者真正收到的任务，type 则从注册表选择配置。三者分开，避免把 UI 标题当作工作说明。",
        "对模型而言，委派仍是一种工具调用，因此会进入普通的参数校验、权限、事件和 ToolMessage 流程。对运行时而言，它比普通工具更重：需要创建 Agent、装配模型与工具、维护取消状态、统计 token，并可能持续多个轮次。",
        "task_tool 代码片段的输入包含 runtime、description、prompt、subagent_type 与注入的 tool_call_id，输出是一段字符串。下一位消费者是父 Agent 的 ToolMessage。虽然调用形式像普通工具，内部却会创建 SubagentExecutor 并运行另一条 Agent 图。",
        "好的委派 prompt 应包含目标、输入、边界和期望输出，而不是只说帮我研究。子 Agent 不自动拥有父 Agent 的全部思考过程；任务写得不自洽，它只能重新探索或返回缺信息。委派质量首先是接口设计问题。",
      ],
      snippetId: "06-task-tool",
    },
    {
      id: "registry-selects-runtime",
      title: "subagent_type 选择的是整套运行配置",
      eyebrow: "配置",
      paragraphs: [
        "SubagentRegistry 保存具名配置，例如 general-purpose 或 bash agent。配置不只是提示词，还包括模型、最大轮次、系统提示、可用工具和技能。Lead Agent 选择一个类型，相当于选择了一组预先审查的执行边界。",
        "通用子 Agent 适合研究、分析和多工具任务；更窄的执行者可以只开放 bash 或特定技能。窄配置减少错误选择和上下文成本，也降低权限面。若所有任务都交给拥有全部工具的通用执行者，多 Agent 只会增加开销，不会增加结构。",
        "注册表把创建逻辑与调用逻辑分开。task 工具不需要知道每种执行者如何配置，Executor 只接收解析后的 SubagentConfig。新增类型时修改配置和注册，不必在 Lead Agent Prompt 里硬编码分支。",
        "片段的查找顺序是先内置类型，再尝试 custom_agents，然后应用每个 Agent 的显式覆盖。自定义 Agent 自己的默认值不会被全局 max_turns 或 timeout 粗暴替换。解析后的 SubagentConfig 下一步交给 Executor，用来构建模型、技能、工具和限制。",
      ],
      snippetId: "06-registry-resolution",
    },
    {
      id: "narrowed-context",
      title: "状态快照：父消息很多，子消息最初只有两层",
      eyebrow: "状态快照",
      paragraphs: [
        "委派前，父 ThreadState.messages 里已有用户目标、sales-notes.pdf 内容、搜索结果和多轮工具调用。子 Agent 的初始 messages 不复制这些历史：第一层是配置 system prompt 与启用 Skill 合并成的 SystemMessage，第二层是“调查市场因素”的 HumanMessage。需要的访谈事实必须写入 prompt 或放入共享文件。",
        "Executor 构建初始 state 时，先加载配置允许的技能，将技能正文与系统提示合并为单个 SystemMessage，再追加 task 的 HumanMessage。部分模型要求系统消息只出现在开头，这个合并步骤同时保持兼容性和指令顺序。",
        "父线程消息不会整段复制。子 Agent 只收到任务描述和被选择的技能，从而避免几十轮历史占满窗口，也减少无关用户信息扩散。确实需要的事实应由 Lead Agent 写进 prompt，或放在双方可访问的工作文件中。",
        "SandboxState、ThreadData 与 thread_id 可以从父运行传入。共享这些边界，让子 Agent 能在同一线程空间读取 sales-notes.pdf 或写调查笔记；但共享的是稳定 id、目录范围和状态数据，不是父 Agent 的消息列、模型对象或内部思考。",
        "技能还可以声明 allowed tools，Executor 在构建初始 state 时据此过滤工具。子 Agent 不会拿到 task 工具，因此不能在内部继续递归委派；这不是靠提示词劝它别做，而是能力列表里根本没有入口。上下文收窄和权限收窄在同一装配阶段完成。",
      ],
      snippetId: "06-initial-state",
    },
    {
      id: "independent-loop",
      title: "失败现场：点击取消，不代表长工具立刻消失",
      eyebrow: "失败现场",
      paragraphs: [
        "Executor 使用 create_agent 构造独立图，再通过 astream 逐步执行。run_config 设置 recursion_limit、callbacks 和调用标签；context 带入 thread_id 与 AppConfig。它不是在主 Agent 当前模型调用里递归生成文字，而是一段真正可观察的子运行。",
        "流式 values 让 Executor 收集每轮状态中的 AIMessage，并保留最终回答。捕获消息时按 id 去重，避免同一状态快照重复追加。最终结果只取最后一条 AIMessage 的可读内容，主 Agent 不需要吞下子循环的全部轨迹。",
        "取消是协作式的。片段明确写出 Executor 只在 astream 迭代边界检查 cancel_event；如果搜索工具内部等待远端服务两分钟，这一轮没有产出 chunk，点击取消不会瞬间强杀它。工具返回、抛错或产生下一个边界后，Executor 才观察到取消并设置 CANCELLED。",
        "最大轮次和超时为每个子 Agent 单独配置。子任务耗尽预算不应让主 Run 无声消失；Executor 返回明确状态与错误，Lead Agent 决定重试、换方法、缩小任务或向用户解释。局部失败需要回到上层决策。",
        "运行期间还会向父侧发送 task_started、task_running、task_completed 等生命周期事件，使页面能把局部进度归到对应 task_id。事件是观察面，不是另一份父消息历史；真正回到父模型继续推理的仍是 task 工具最终字符串。",
        "可以把事件和结果并排：task_started 说明 Executor 已建立，task_running 可以携带阶段性状态，task_completed 说明子循环已经结算；父模型真正收到的 ToolMessage 则是最终文本或错误描述。页面可以用事件画进度，Lead Agent 用 ToolMessage 做下一步判断，两类消费者不必争用同一份完整 transcript。",
        "若三个调查并行，父 Agent 还要为每个 task_id 保存对应问题，等结果回流后再合并。市场结果不能自动覆盖渠道结果，子 Agent 写入同一文件也可能互相踩踏。更安全的约定是每个子任务写独立中间文件，父 Agent 最后统一生成 sales-review.md，并负责调用 present_files。",
      ],
      snippetId: "06-subagent-stream",
    },
    {
      id: "results-not-transcripts",
      title: "如果没有上下文边界，多 Agent 只会复制混乱",
      eyebrow: "如果没有它",
      paragraphs: [
        "如果每个子 Agent 都复制父线程全部历史，三份调查会各自携带相同的长工具结果、用户隐私和无关思考，token 成本成倍增加，子任务反而不清楚。如果它们都能继续调用 task，委派树还能无限展开，父 Agent 很难追踪谁负责最终结论。",
        "子 Agent 完成后，SubagentResult 包含 task_id、状态、最终文本、错误、捕获的 AI 消息与 token 记录。task 工具把适合主 Agent 继续判断的部分转换为 ToolMessage。主 Agent 获得结论和引用路径，而不是被迫重演全部子循环。",
        "大型产物应写入共享 Sandbox。市场子 Agent 可以写一份调查笔记，再在最终文本中说明路径；Lead Agent 按需读取并整合到 sales-review.md。共享文件是稳定交接面，但最终对用户展示仍要由 present_files 登记 Artifact。",
        "并行委派只有在任务互不依赖时才有价值。若 B 必须读取 A 的结论，先后执行更清楚；若多个子 Agent 同时修改同一文件，还需要额外锁或分区。多 Agent 不能自动消除共享状态冲突。",
        "是否委派可以用三个问题判断：任务能否写成自洽输入，是否值得独立消耗多个轮次，结果能否压缩成清楚交付。任一答案为否，Lead Agent 自己调用一两个工具往往更快、更可靠。",
        "还有一个常被忽略的失败：子 Agent 正确完成调查，但最终字符串只写“已完成”，没有结论和文件路径。Executor 虽然 success，父 Agent 仍拿不到可用证据。委派契约必须同时规定输出形状，例如结论、证据 URL、置信度与中间文件路径；技术终态和业务可用性是两次不同检查。",
      ],
      note: "子 Agent 的价值来自边界清楚的独立工作，不来自 Agent 数量本身。",
    },
    {
      id: "check-understanding",
      title: "检查你是否真的懂了",
      eyebrow: "检查理解",
      paragraphs: [
        "判断是否委派时，不要先问“能不能并行”，先问输入和输出边界是否能写清。下一章会沿共享 Sandbox 继续追踪调查笔记和最终报告怎样真正走到用户面前。",
        "一个实用自测是：只把 prompt 和允许读取的文件交给另一位工程师，他能否独立完成？如果仍需要不断追问父 Agent 的隐含想法，就不该委派；如果交付物和验收条件一眼可见，Sub-agent 才真正隔离了复杂度。",
      ],
      bullets: [
        "子 Agent 为什么不直接复制父 Agent 关于 sales-notes.pdf 的全部消息？",
        "父子共享 SandboxState 与 thread_id，究竟共享了什么，又没有共享什么？",
        "长时间工具调用中点击取消，为什么可能要等到下一个 astream 边界才生效？",
      ],
    },
  ],
};

export default chapter;
