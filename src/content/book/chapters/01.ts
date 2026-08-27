import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";

const chapter: BookChapter = {
  slug: "01",
  title: "一条命令如何启动 DeerFlow",
  subtitle: "先把复杂系统压成一个看得懂的输入",
  dek: "先把 DeerFlow 想成执行一条命令：选定 Thread 和模式，带上一份文件，再说清最终目标。随后我们再把这条命令逐层还原成真实的 Web/API、Run、Agent 循环、Middleware、Memory、Sandbox 与事件流。",
  englishTitle: "What DeerFlow Is",
  englishSummary:
    "DeerFlow is an open-source super-agent harness rather than a fixed research workflow. This chapter maps the product surface to the runtime underneath it: a lead agent, middleware, tools and skills, sub-agents, a sandbox, persistence, and streaming delivery.",
  commandTrace: teachingCommandTrace(
    "整条命令：为什么一句目标还需要一套 Harness",
    "教学命令 → thread.submit → POST /runs/stream → start_run → run_agent → agent.astream",
  ),
  diagram: {
    title: "从一条教学命令到一份可下载报告",
    caption: "命令只是输入的可读缩写；真实 Harness 负责接住请求、执行动作、保存状态并交付文件。",
    kind: "layers",
    steps: [
      { label: "入口", detail: "保存附件、消息与 Thread" },
      { label: "运行", detail: "创建 Run 并向页面报告进度" },
      { label: "决策", detail: "Lead Agent 在模型与工具之间循环" },
      { label: "交付", detail: "Sandbox 写文件，Artifact 暴露结果" },
    ],
  },
  map: ["教学命令", "Thread + Run", "模型 + 工具", "sales-review.md"],
  englishMap: ["User goal", "Lead agent", "Extensible capabilities", "Durable output"],
  snippets: [
    {
      id: "01-sdk-factory",
      language: "python",
      label: "agents/factory.py · create_deerflow_agent",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/factory.py",
      code: `def create_deerflow_agent(
    model: BaseChatModel,
    tools: list[BaseTool] | None = None,
    *,
    system_prompt: str | None = None,
    middleware: list[AgentMiddleware] | None = None,
    features: RuntimeFeatures | None = None,
    extra_middleware: list[AgentMiddleware] | None = None,
    plan_mode: bool = False,
    state_schema: type | None = None,
    checkpoint_channel_mode: CheckpointChannelMode = "full",
    checkpoint_snapshot_frequency: int | None = None,
    checkpointer: BaseCheckpointSaver | None = None,
    name: str = "default",
    subagent_runtime: SubagentRuntime | None = None,
) -> CompiledStateGraph:`,
    },
    {
      id: "01-agent-factory",
      language: "python",
      label: "lead_agent/agent.py · tool assembly",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/agents/lead_agent/agent.py",
      code: `raw_tools = get_available_tools(model_name=model_name, groups=agent_config.tool_groups if agent_config else None, subagent_enabled=subagent_enabled, app_config=resolved_app_config)
configured_tools = raw_tools + extra_tools
if non_interactive:
    configured_tools = [tool for tool in configured_tools if tool.name not in _NON_INTERACTIVE_DISABLED_TOOL_NAMES]
authorization_candidates = [*configured_tools]
if skill_setup.describe_skill_tool:
    authorization_candidates.append(skill_setup.describe_skill_tool)
if should_use_memory_tools(resolved_app_config.memory):
    _append_memory_tools_without_name_conflicts(authorization_candidates)`,
    },
    {
      id: "01-run-request",
      language: "python",
      label: "gateway/routers/thread_runs.py · RunCreateRequest",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/app/gateway/run_models.py",
      code: `class RunCreateRequest(BaseModel):
    """Validated run request used by both HTTP and internal launch paths."""

    model_config = ConfigDict(extra="forbid")

    assistant_id: str | None = Field(default=None, description="Agent / assistant to use")
    input: dict[str, Any] | None = Field(default=None, description="Graph input (e.g. {messages: [...]})")
    command: dict[str, Any] | None = Field(default=None, description="LangGraph Command")
    metadata: dict[str, Any] | None = Field(default=None, description="Run metadata")`,
    },
    {
      id: "01-run-context",
      language: "python",
      label: "runtime/runs/worker.py · RunContext",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/runtime/runs/worker.py",
      code: `@dataclass(frozen=True)
class RunContext:
    """Infrastructure dependencies for a single agent run.

    Groups checkpointer, store, and persistence-related singletons so that
    \`\`run_agent\`\` (and any future callers) receive one object instead of a
    growing list of keyword arguments.
    """

    checkpointer: Any
    store: Any | None = field(default=None)
    event_store: Any | None = field(default=None)
    run_events_config: Any | None = field(default=None)
    thread_store: Any | None = field(default=None)
    mcp_task_repo: Any | None = field(default=None)
    app_config: AppConfig | None = field(default=None)
    extensions: Any | None = field(default=None)
    checkpoint_channel_mode: CheckpointChannelMode = "full"`,
    },
  ],
  sections: [
    {
      id: "the-scene",
      title: "现场：先把整个系统压成一条命令",
      eyebrow: "现场",
      visual: {
        kind: "system",
        title: "从教学命令到 DeerFlow 运行边界",
        caption:
          "入口先创建可管理的 Run，Agent runtime 再让模型、Middleware 与工具协作；执行文件和持久状态位于不同边界。",
      },
      paragraphs: [
        '为了先获得一张完整地图，我们把贯穿全书的任务写成：deerflow --thread sales-review --mode ultra --file sales-notes.pdf "分析销售下滑并生成 sales-review.md"。读它不需要懂 Agent：在 sales-review 这项工作里，用 ultra 模式，带上 sales-notes.pdf，完成引号里的目标。',
        "这是一条教学缩写，不是 DeerFlow 仓库已经发布、可以直接复制执行的 CLI。真实产品里，用户通常在网页输入框选择模式、上传文件并发送消息；嵌入式应用也可以调用 DeerFlowClient。缩写的价值只是把分散在 UI 和请求体里的选择压回同一行，方便我们逐字追踪。",
        "它对应的真实主链是：thread.submit → POST /runs/stream → start_run → run_agent → agent.astream。前端先把文字、附件和 context 交给 Gateway；Gateway 创建 Run；worker 再执行 Agent 图。第 2 章会把这条链拆开，因此这里不要把教学命令误认成底层真的调用了 shell。",
        "先给答案：模型负责判断下一步做什么，DeerFlow 负责让这个判断有地方执行、有状态可接续、有边界可约束、有结果可交付。这套包在模型外面的运行装备叫 Harness。它不是让模型变聪明的魔法，而是把一次容易中断的模型调用变成一项可以被管理的工作。",
        "所以第一章暂时不背 Gateway、middleware、checkpointer 等类名。只记住这条命令的四部分：--thread 指向工作现场，--mode 选择运行方式，--file 带入材料，引号里的文字说明结果。后面每章都从其中一个部分进入真实源码，而不是重新换例子。",
      ],
      snippetId: "01-sdk-factory",
      note: "最小心智模型：模型给出判断；Harness 把判断变成受管理的行动。",
    },
    {
      id: "one-call-versus-job",
      title: "一次模型调用和一项工作，不是同一种东西",
      eyebrow: "差别",
      paragraphs: [
        "一次普通聊天调用很简单：把消息发给模型，等待一段文字，连接结束，事情也结束。销售复盘却可能经历读取文件、发现缺口、搜索资料、比较数据、写初稿、检查引用、改稿和保存文件。每一步都可能产生新的观察，模型必须看到观察后再决定下一步，无法在第一次请求前把整个路径写死。",
        "这就是 Agent 循环的含义：模型不是直接替系统执行搜索或写文件，而是返回一个工具调用意图；工具执行真实动作，把结果作为新消息送回模型；模型再决定继续调用工具还是给出最终回答。DeerFlow 的 Lead Agent 装配 model、tools、middleware 与 state_schema，代码片段展示的正是四种职责被接到同一个循环上。",
        "注意输入和输出的变化。输入是“用户目标 + 当前消息”；模型输出可能不是报告，而是“调用 read_file 读取 sales-notes.pdf”。工具输出是文件内容或错误；下一位消费者仍是模型。直到模型不再请求工具，循环才可能正常结束。代码卡不是装饰，它说明 DeerFlow 没有把销售复盘硬编码成固定步骤。",
        "如果任务只需要回答“同比下降多少”，一次模型调用或普通函数可能更合适。只有当路径开放、动作多、时间长、还要产生文件时，Harness 的状态、事件和边界才开始值回复杂度。判断是否需要 Agent，应看任务形状，而不是看产品名字是否流行。",
      ],
      snippetId: "01-agent-factory",
    },
    {
      id: "three-visible-objects",
      title: "先认清 Thread、Run、Artifact 三个外部对象",
      eyebrow: "对象",
      paragraphs: [
        "为了不把一切都叫“聊天”，先用三个对象定位。Thread 像一个项目文件夹：同一个销售复盘的消息、线程状态和后续追问都归在里面。Run 是这个项目里的一次开工：第一次生成报告是一条 Run，用户补充条件后再执行是另一条 Run。Artifact 是明确交给用户的文件，例如 sales-review.md。",
        "三者的生命周期不同。关闭网页后，Thread 仍应能被重新打开；某条 Run 可能已经 success、error 或 interrupted；Artifact 则可能在报告生成后继续下载和引用。如果只保存一串消息，系统很难回答“这次执行是否还在跑”“这份文件属于哪次工作”“上一次失败有没有写到一半”。",
        "RunCreateRequest 片段展示 Gateway 接受的是运行请求，而不是直接调用模型的几个字符串。assistant_id 决定使用哪个 Agent 配置，input 承载图输入，metadata 给运行附加管理信息。真正的请求模型还有更多字段，第 2 章会逐一跟踪；这里先看懂：协议入口先创建一个可管理的 Run。",
        "Artifact 也不是聊天里出现一个路径就自动成立。第 7 章会看到，文件先由工具写入 outputs，再通过 present_files 更新 ThreadState.artifacts，前端才有稳定的预览或下载入口。磁盘文件是执行事实，Artifact 是交付事实；把两者分开，系统才能拒绝把临时文件或上传原件误当成最终结果。",
      ],
      snippetId: "01-run-request",
    },
    {
      id: "state-snapshot",
      title: "状态快照：这项任务从一句话长成四份事实",
      eyebrow: "状态快照",
      paragraphs: [
        "发送前，浏览器手里只有目标文本、附件引用和一个 thread_id。Run 创建后，运行层多出 run_id、pending 或 running 状态、配置与元数据。Agent 工作时，图状态继续增加 AIMessage、ToolMessage、待办和 Artifact 列表。报告写完后，outputs 目录里才出现 sales-review.md，Run 最终进入终态。",
        "可以把快照读成四行：Thread 说“这是哪段持续对话”；RunRecord 说“这次工作由谁、何时、以什么状态执行”；ThreadState 说“图当前能继续计算的数据是什么”；Artifact 说“哪些输出已经明确交给用户”。它们有关联，却不是同一份数据库记录的四个别名。",
        "RunContext 代码又展示另一类信息：checkpointer、store、event_store、thread_store 和 app_config 被打包成一次运行的基础设施依赖。它不是模型看到的聊天内容，也不是 RunRecord 的状态字段，而是 worker 执行时需要使用的服务集合。下一位消费者是 run_agent 及它创建的 Agent 图。",
        "初学者常把“上下文”理解成所有东西的大口袋。更稳妥的做法是每次追问：这份数据由谁写、保存多久、下一位消费者是谁。RunContext 给执行代码使用，ThreadState 给图节点使用，消息给模型使用，RunRecord 给管理接口使用。名字相近并不意味着能相互替代。",
      ],
      snippetId: "01-run-context",
    },
    {
      id: "failure-scene",
      title: "失败现场：如果 HTTP handler 直接等模型跑完",
      eyebrow: "失败现场",
      paragraphs: [
        "想象一个更短的实现：收到请求后直接 await 模型循环，等 sales-review.md 写完再返回。演示时可能成功，但只要浏览器刷新、代理超时或进程重启，调用方就只看到连接断了。系统没有独立 run_id，无法可靠回答工作是否仍在继续，也没有统一位置接受停止请求。",
        "更麻烦的是部分成功。搜索已经花了五分钟，报告也写到一半，但 HTTP 连接在最后一步断开。没有 RunRecord，管理接口不知道这次工作存在过；没有事件出口，页面无法区分“正在慢慢执行”和“早已死掉”；没有输出登记，磁盘上即便留下文件，用户也未必能找到。",
        "DeerFlow 先创建 Run，再把 Agent 交给后台 task，正是为了拆开“请求是否还连着”和“工作是否存在”两件事。不过固定 commit 也有边界：活跃 asyncio task 与 abort_event 仍是当前进程内对象，持久化 RunRecord 不会自动变成跨 worker 的执行租约。这一点在第 8 章会展开。",
        "故障定位也因此从猜测变成分层检查：入口没创建 Run，查 Gateway；Run 在但没有事件，查 worker 与 StreamBridge；Run 成功却没有报告，查 Sandbox 和 artifacts；页面没显示但状态存在，查前端消费。Harness 不是消灭故障，而是让故障留下可定位的边界。",
      ],
    },
    {
      id: "counterfactual",
      title: "如果没有 Harness，会失去什么",
      eyebrow: "如果没有它",
      paragraphs: [
        "如果没有运行层，用户的一次点击和模型的一次调用被绑成同一件事：无法单独列出、等待、停止或审计工作。如果没有工具边界，模型只能描述“我会读取文件”，却不能真的读取 sales-notes.pdf。如果没有 Sandbox，写文件的位置和权限只能靠提示词约定，错误路径会直接触碰宿主环境。",
        "如果没有 ThreadState 与 checkpoint，下一轮只能依赖不断膨胀的消息文本，工具和中间件无法共享结构化状态。如果没有事件流，长任务只剩一个转圈图标，用户不知道系统是在搜索、写作还是已经失败。如果没有 Artifact 登记，聊天里的一句“报告已生成”也无法证明 sales-review.md 能下载。",
        "反过来也不要把 Harness 神化。它不会保证报告结论正确，不会自动解决外部搜索源质量，也不会让本地 Sandbox 变成容器级隔离。它提供的是执行结构：哪些动作允许发生、状态如何移动、失败在哪里显现。内容质量仍取决于模型、数据、Skill、工具实现和用户检查。",
        "因此 DeerFlow 更准确的定位不是“更大的聊天机器人”，也不是“销售复盘流水线”，而是 Super Agent Harness：一个把开放目标交给 Agent，同时为长时间、多工具、文件型交付建立运行边界的系统。后续章节所有类名，都应该回到这句话检查它解决了哪个具体问题。",
      ],
    },
    {
      id: "check-understanding",
      title: "检查你是否真的懂了",
      eyebrow: "检查理解",
      paragraphs: [
        "先别背源码。尝试用自己的话回答下面三个问题；如果答不出来，就回到对应的状态快照，而不是重读所有段落。下一章会从浏览器里的发送按钮出发，把 Thread、Run 和当前进程的 task 精确分开。",
      ],
      bullets: [
        "模型已经能生成一篇销售报告，为什么系统仍需要 Run、事件和 Sandbox？",
        "同一个 Thread 里先生成报告、再按新条件修改，为什么应理解成两条 Run？",
        "sales-review.md 已经存在于磁盘时，为什么它还不一定是用户能看到的 Artifact？",
      ],
    },
  ],
};

export default chapter;
