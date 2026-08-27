import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";

const chapter: BookChapter = {
  slug: "08",
  title: "Lead Agent 如何委派给 Sub-agent",
  subtitle: "子任务拥有独立消息和工具，但只共享必要的运行状态",
  dek: "销售复盘可以拆成市场、产品和渠道调查时，Lead Agent 可以通过 task 工具创建 Sub-agent。子 Agent 接收完整任务说明、受限工具和必要的线程文件，在独立循环中执行，并把结果返回父 Agent。本章说明委派的输入、共享范围、取消方式和结果格式。",
  englishTitle: "Sub-agents",
  englishSummary:
    "A DeerFlow sub-agent is a bounded agent runtime with its own prompt, tools, skills, turn budget, cancellation state and token accounting. The task tool selects a registered configuration, narrows the assignment, shares only necessary sandbox and thread data, and returns a compact result to the lead agent.",
  commandTrace: teachingCommandTrace(
    "--mode ultra：复杂目标何时被拆给 Sub-agent 并收回结果",
    "subagent_enabled → task tool → executor → compact result",
  ),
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
  proseTerms: [
    "task",
    "description",
    "prompt",
    "subagent_type",
    "SubagentExecutor",
    "SubagentRegistry",
    "SubagentConfig",
    "SandboxState",
    "ThreadData",
    "cancel_event",
    "SubagentResult",
    "ToolMessage",
  ],
  snippets: [
    {
      id: "06-task-tool",
      language: "python",
      label: "tools/builtins/task_tool.py",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/tools/builtins/task_tool.py",
      code: `@tool("task", parse_docstring=True)
async def task_tool(
    runtime: Runtime,
    description: str,
    prompt: str,
    subagent_type: str,
    tool_call_id: Annotated[str, InjectedToolCallId],
) -> str | Command:`,
      guide: {
        question: "父 Agent 发起一次委派时，task 工具必须提供哪些边界信息？",
        focus: [
          {
            needle: "    description: str,",
            explanation: "简短 description 用于进度和任务记录，不承担完整执行说明。",
          },
          {
            needle: "    prompt: str,",
            explanation: "prompt 是子 Agent 真正收到的自洽任务，必须包含目标、输入和输出要求。",
          },
          {
            needle: "    subagent_type: str,",
            explanation: "subagent_type 从注册表选择整套模型、工具、技能和预算配置。",
          },
        ],
        conclusion: "委派是一个结构化 Tool 调用：显示说明、完整任务和执行者类型各自承担不同职责。",
      },
    },
    {
      id: "06-subagent-stream",
      language: "python",
      label: "subagents/executor.py · _aexecute",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/subagents/executor.py",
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
        )
        return result`,
      guide: {
        question: "为什么点击取消后，正在执行远程工具的 Sub-agent 可能不会立刻停止？",
        focus: [
          {
            needle:
              'async for chunk in agent.astream(state, config=run_config, context=context, stream_mode="values"):  # type: ignore[arg-type]',
            explanation: "Executor 通过 astream 迭代状态，只有循环重新获得控制权时才能执行检查。",
          },
          {
            needle: "    if result.cancel_event.is_set():",
            explanation:
              "取消信号在每个 chunk 边界读取，而不是强制中断工具内部正在等待的系统调用。",
          },
          {
            needle: "        return result",
            explanation:
              "观察到取消后，Executor 写入 CANCELLED 终态并返回已经结算的 SubagentResult。",
          },
        ],
        conclusion:
          "Sub-agent 取消是 astream 边界上的协作式停止；长工具调用要先返回或产出下一个 chunk。",
      },
    },
    {
      id: "06-registry-resolution",
      language: "python",
      label: "subagents/registry.py · get_subagent_config",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/subagents/registry.py",
      code: `# Step 1: Look up built-in, then fall back to custom_agents
config = BUILTIN_SUBAGENTS.get(name)
if config is None:
    config = _build_custom_subagent_config(name, app_config=app_config)
if config is None:
    config = _build_managed_subagent_config(name, app_config=app_config)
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
      guide: {
        question: "subagent_type 如何从一个名称解析成完整执行配置？",
        focus: [
          {
            needle: "config = BUILTIN_SUBAGENTS.get(name)",
            explanation: "解析首先查询经过维护的内置类型，常用执行者拥有确定默认值。",
          },
          {
            needle: "    config = _build_custom_subagent_config(name, app_config=app_config)",
            explanation: "内置未命中后才尝试应用级 custom_agents，扩展不会覆盖已有内置名称。",
          },
          {
            needle: "agent_override = subagents_config.agents.get(name)",
            explanation: "找到基础配置后再读取该 Agent 的显式覆盖，而不是粗暴套用所有全局默认值。",
          },
        ],
        conclusion:
          "Registry 按内置、自定义、托管配置的顺序解析类型，再应用具名覆盖，最终得到完整 SubagentConfig。",
      },
    },
    {
      id: "06-initial-state",
      language: "python",
      label: "subagents/executor.py · _build_initial_state",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/subagents/executor.py",
      code: `messages: list[Any] = []
if system_parts:
    self._assembled_system_prompt = "\\n\\n".join(system_parts)
    messages.append(SystemMessage(content=self._assembled_system_prompt))

# Then the actual task
messages.append(HumanMessage(content=task))

state: dict[str, Any] = {
    "messages": messages,
}`,
      guide: {
        question: "子 Agent 的第一条消息列为什么不复制父线程的完整历史？",
        focus: [
          {
            needle: "messages: list[Any] = []",
            explanation:
              "Executor 从空消息列开始构建子任务上下文，没有继承父 Agent 的 transcript。",
          },
          {
            needle: "    messages.append(SystemMessage(content=self._assembled_system_prompt))",
            explanation: "存在系统片段时只加入重新装配的执行边界和能力说明。",
          },
          {
            needle: "messages.append(HumanMessage(content=task))",
            explanation:
              "随后加入完整 task 作为唯一初始用户任务，需要的事实必须在这里或共享文件中。",
          },
        ],
        conclusion:
          "子 Agent 以重新装配的 SystemMessage 和自洽 task 开始，父消息历史不会自动复制进独立循环。",
      },
    },
  ],
  sections: [
    {
      id: "delegation-is-a-tool-call",
      title: "task 工具如何创建一次委派",
      eyebrow: "委派入口",
      paragraphs: [
        "Lead Agent 已从 sales-notes.pdf 发现销售、产品和渠道三组线索。市场数据调研相对独立，它可以调用 task 工具，description 写“调查外部市场因素”，prompt 则明确时间范围、需要的证据、可用文件和返回格式。父 Agent 自己继续整理内部访谈。",
        "适合委派的任务需要满足三个条件：输入可以独立说明，需要多轮工具调用，结果可以压缩后返回。只读一次文件或调用一次 API 时应使用普通 Tool；高度依赖父对话隐含信息的任务更适合留在 Lead Agent。",
        "对模型而言，委派仍是一种工具调用，因此会进入普通的参数校验、权限、事件和 ToolMessage 流程。对运行时而言，它比普通工具更重：需要创建 Agent、装配模型与工具、维护取消状态、统计 token，并可能持续多个轮次。",
        "task_tool 接收 runtime、description、prompt、subagent_type 和注入的 tool_call_id，返回字符串或携带状态更新的 Command。父 Agent 通过普通工具结果和状态 reducer 接收它；工具内部则创建 SubagentExecutor 并运行独立 Agent 图。",
        "好的委派 prompt 应包含目标、输入、边界和期望输出，而不是只说帮我研究。子 Agent 不自动拥有父 Agent 的全部思考过程；任务写得不自洽，它只能重新探索或返回缺信息。委派质量首先是接口设计问题。",
      ],
      highlights: [
        "适合委派的任务需要满足三个条件：输入可以独立说明，需要多轮工具调用，结果可以压缩后返回。",
      ],
      snippetId: "06-task-tool",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "这项独立工作要通过 task 工具变成可执行委派。查看工具签名，确认父 Agent 必须同时提供哪些描述、任务正文、执行类型和调用身份，运行时才能建立边界。",
        takeaway:
          "task 工具把简短 description、完整 prompt、subagent_type 与 tool_call_id 分开接收。前者服务进度展示，prompt 才是执行输入，type 决定配置；随后工具内部创建 Executor 并返回可归并状态。",
      },
    },
    {
      id: "registry-selects-runtime",
      title: "subagent_type 选择的是整套运行配置",
      eyebrow: "配置",
      paragraphs: [
        "SubagentRegistry 保存具名配置，例如 general-purpose 或 bash agent。配置不只是提示词，还包括模型、最大轮次、系统提示、可用工具和技能。Lead Agent 选择一个类型，相当于选择了一组预先审查的执行边界。",
        "通用子 Agent 适合研究、分析和多工具任务；更窄的执行者可以只开放 bash 或特定技能。窄配置减少错误选择和上下文成本，也降低权限面。若所有任务都交给拥有全部工具的通用执行者，多 Agent 只会增加开销，不会增加结构。",
        "片段的查找顺序是先内置类型，再尝试 config 中的 custom_agents，再查管理员管理的 subagent，最后应用每个 Agent 的显式覆盖。自定义 Agent 自己的默认值不会被全局 max_turns 或 timeout 粗暴替换。解析后的 SubagentConfig 下一步交给 Executor，用来构建模型、技能、工具和限制。",
      ],
      snippetId: "06-registry-resolution",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "subagent_type 只是一个名称，真正的执行边界要靠注册表解析。下面跟踪 get_subagent_config 的查找顺序，看它怎样从内置、自定义和管理员配置得到一份完整 SubagentConfig。",
        takeaway:
          "注册表先查 BUILTIN_SUBAGENTS，再依次尝试自定义与管理员配置，最后应用 agent_override。task 工具因此不必硬编码各类执行者，Executor 只消费解析后的统一配置对象。",
      },
    },
    {
      id: "narrowed-context",
      title: "子 Agent 会收到哪些上下文",
      eyebrow: "上下文隔离",
      paragraphs: [
        "委派前，父 ThreadState.messages 里已有用户目标、sales-notes.pdf 内容、搜索结果和多轮工具调用。子 Agent 的初始 messages 不复制这些历史：第一层是配置 system prompt 与可发现 Skill 的元数据索引，第二层是‘调查市场因素’的 HumanMessage。需要的访谈事实必须写入 prompt 或放入共享文件。",
        "SandboxState、ThreadData 与 thread_id 可以从父运行传入。共享这些边界，让子 Agent 能在同一线程空间读取 sales-notes.pdf 或写调查笔记；但共享的是稳定 id、目录范围和状态数据，不是父 Agent 的消息列、模型对象或内部思考。",
        "Skill 可以通过 allowed tools 收窄工具列表。子 Agent 不会获得 task 工具，因此无法继续递归委派。上下文和权限都在 Executor 装配阶段收窄，而不是依赖提示词约束。",
      ],
      highlights: [
        "共享的是稳定 id、目录范围和状态数据，不是父 Agent 的消息列、模型对象或内部思考。",
      ],
      snippetId: "06-initial-state",
      snippetAfterParagraph: 1,
      sourceBridge: {
        setup:
          "这个隔离结论必须由初始 state 的构造方式证明。查看 _build_initial_state 按什么顺序加入 SystemMessage、技能发现信息和 task，以及它是否复制 parent messages。",
        takeaway:
          "代码重新组装系统边界和可发现技能，最后把完整 task 作为唯一初始 HumanMessage；父消息列没有被复制。需要的事实必须进入 prompt 或共享文件，不能依赖子 Agent 猜测父对话。",
      },
    },
    {
      id: "independent-loop",
      title: "Sub-agent 如何执行和响应取消",
      eyebrow: "运行生命周期",
      paragraphs: [
        "Executor 使用 create_agent 构造独立图，并通过 astream 执行。run_config 设置 recursion_limit、callbacks 和调用标签，context 带入 thread_id 与 AppConfig。这是一段独立、可观察的 Agent 运行，不是父模型调用中的嵌套文本生成。",
        "流式 values 让 Executor 收集每轮状态中的 AIMessage，并保留最终回答。捕获消息时按 id 去重，避免同一状态快照重复追加。最终结果只取最后一条 AIMessage 的可读内容，主 Agent 不需要吞下子循环的全部轨迹。",
        "最大轮次和超时为每个子 Agent 单独配置。子任务耗尽预算不应让主 Run 无声消失；Executor 返回明确状态与错误，Lead Agent 决定重试、换方法、缩小任务或向用户解释。局部失败需要回到上层决策。",
        "运行期间还会向父侧发送 task_started、task_running、task_completed 等生命周期事件，使页面能把局部进度归到对应 task_id。事件是观察面，不是另一份父消息历史；真正回到父模型继续推理的仍是 task 工具最终字符串。",
        "可以把事件和结果并排：task_started 说明 Executor 已建立，task_running 可以携带阶段性状态，task_completed 说明子循环已经结算；父模型真正收到的 ToolMessage 则是最终文本或错误描述。页面可以用事件画进度，Lead Agent 用 ToolMessage 做下一步判断，两类消费者不必争用同一份完整 transcript。",
        "若三个调查并行，父 Agent 还要为每个 task_id 保存对应问题，等结果回流后再合并。市场结果不能自动覆盖渠道结果，子 Agent 写入同一文件也可能互相踩踏。更安全的约定是每个子任务写独立中间文件，父 Agent 最后统一生成 sales-review.md，并负责调用 present_files。",
      ],
      snippetId: "06-subagent-stream",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "独立循环还要回答取消何时生效。查看 _aexecute 的 async for，可以确认 cancel_event 是在远程工具执行期间被强制打断，还是只在 astream 产出新边界时检查。",
        takeaway:
          "Executor 在每个 astream chunk 边界检查 cancel_event，因此取消是协作式的。若远程工具尚未返回且没有新 chunk，点击取消不会瞬间强杀；控制权回来后才会进入 CANCELLED。",
      },
    },
    {
      id: "results-not-transcripts",
      title: "父 Agent 应接收结果，而不是完整轨迹",
      eyebrow: "结果交接",
      paragraphs: [
        "复制父线程全部历史会让每个子任务携带相同的长工具结果和无关信息，增加 token 成本和信息暴露。禁止子 Agent 继续调用 task 也能限制委派层级，使父 Agent 始终负责最终整合。",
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
      title: "本章小结",
      eyebrow: "自测",
      paragraphs: [
        "委派前应先写清输入、允许读取的文件、输出格式和验收条件。如果另一位执行者仅凭这些信息无法完成任务，Sub-agent 也会缺少必要上下文。下一章将继续跟踪共享 Sandbox 中的文件如何成为用户可下载的 Artifact。",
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
