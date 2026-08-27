import type { BookChapter } from "../types";

const chapter: BookChapter = {
  slug: "08",
  title: "长时运行",
  subtitle: "Checkpoint、恢复、事件流与调试",
  dek: "长时任务可靠，不是因为进程永远不崩，而是因为状态、运行所有权和事件都有独立记录。理解这三条时间线，才能解释等待、重连、取消和恢复。",
  englishTitle: "Long-running Work",
  englishSummary:
    "DeerFlow makes long-running work durable through three coordinated timelines: LangGraph checkpoints for conversation state, RunStore records for ownership and terminal status, and ordered run events for live delivery and replay. Recovery reconciles these timelines instead of pretending a process never fails.",
  diagram: {
    title: "恢复闭环",
    caption: "事件解释发生过什么，Checkpoint 保存继续所需状态，租约确认谁能推进下一步。",
    kind: "loop",
    steps: [
      { label: "Event", detail: "按序记录可交付的运行事实" },
      { label: "Checkpoint", detail: "保存 Agent 图的可恢复状态" },
      { label: "Lease", detail: "验证当前执行者仍拥有运行权" },
      { label: "Resume", detail: "从一致边界继续或安全结算" },
    ],
  },
  map: ["Checkpoint", "Run ownership", "Ordered events", "Reconciliation"],
  englishMap: ["Checkpoint", "Run ownership", "Ordered events", "Reconciliation"],
  snippets: [
    {
      id: "08-checkpointer",
      language: "python",
      label: "runtime/checkpointer/async_provider.py",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/runtime/checkpointer/async_provider.py",
      code: `@contextlib.asynccontextmanager
async def make_checkpointer(app_config: AppConfig | None = None) -> AsyncIterator[Checkpointer]:`,
    },
    {
      id: "08-event-store",
      language: "python",
      label: "runtime/events/store/base.py · RunEventStore",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/runtime/events/store/base.py",
      code: `@abc.abstractmethod
async def list_events(
    self,
    thread_id: str,
    run_id: str,
    *,
    event_types: list[str] | None = None,
    limit: int = 500,
) -> list[dict]:`,
    },
  ],
  sections: [
    {
      id: "three-timelines",
      title: "先分清三条时间线",
      eyebrow: "模型",
      paragraphs: [
        "Checkpoint 保存 Agent 图状态：消息、待办、SandboxState 与其他可序列化字段。RunStore 保存一次执行的管理事实：run_id、owner、状态、租约、统计和取消意图。RunEventStore 保存按序对外事件。三者相关，却不能互相替代。",
        "如果只有 checkpoint，系统知道对话走到哪里，却不知道当前是否有 worker 正在执行；如果只有 RunRecord，知道运行状态，却无法恢复模型上下文；如果只有事件流，界面能回放过程，却不能证明最终状态已经持久化。",
        "正常运行时，三条线近似同步：图推进并写 checkpoint，Run 更新 heartbeat 与统计，事件按序发布。故障发生时它们会短暂分叉，因此恢复逻辑必须比较事实，而不是相信最后一条日志。",
        "这也是为什么长时系统看起来比普通请求多出很多表和接口。每份记录回答不同问题：继续从哪里开始，谁有权收尾，订阅者错过了什么。边界清楚后，重复存储不再是浪费，而是可靠性的交叉证据。",
      ],
    },
    {
      id: "checkpoint-backends",
      title: "Checkpoint 后端决定重启后的世界",
      eyebrow: "持久化",
      paragraphs: [
        "make_checkpointer 是异步上下文管理器，支持 memory、sqlite 和 postgres。没有配置时回退 InMemorySaver，适合本地试用；进程退出后状态消失。SQLite 适合单机持久化；Postgres 适合共享服务和多 worker。",
        "工厂优先兼容旧 checkpointer 配置，再读取统一 database 配置，最后才用内存。迁移期间旧部署可以继续工作，新部署把 checkpoint、Store 与应用数据放到一致后端。优先级写在一个入口中，避免不同模块各自解释配置。",
        "SQLite 的路径准备放到 asyncio.to_thread，Postgres 使用异步连接池并设置 keepalive。持久化不是简单 new 一个 saver；连接建立、schema setup 和退出清理都在应用 lifespan 中完成，避免每个 Run 重复打开数据库。",
        "切换后端前要理解一致性边界。多 worker 不能共享进程内 memory；SQLite 也不适合多个容器并发写同一宿主文件。部署规模改变时，数据库、事件后端和 stream bridge 应一起审查，而不是只改一个 type。",
      ],
      snippetId: "08-checkpointer",
    },
    {
      id: "events-and-replay",
      title: "事件必须有顺序，重连才有意义",
      eyebrow: "事件",
      paragraphs: [
        "RunEventStore 为每个 Run 保存单调递增序号。SSE 客户端收到事件 id 后，下次可从 after cursor 继续。没有稳定序号，重连只能猜时间戳，重复与遗漏无法区分。",
        "事件后端可以是内存、JSONL 或数据库，StreamBridge 可以是内存或 Redis。Store 负责 durable list，Bridge 负责实时 publish 和 wait。小部署把二者放在进程内很简单；多 worker 必须使用共享实现，否则订阅请求落到另一台机器就看不到事件。",
        "保留窗口会裁剪旧事件。客户端游标早于窗口时，服务端发 gap 而不是静默返回不完整历史。前端收到 gap 后重新拉 Thread 与 Run 的持久状态，再从当前尾部订阅。这比假装连续更诚实，也避免 UI 基于缺失片段计算错误状态。",
        "终止标记也属于事件协议。它告诉等待者何时可以停止长轮询，但仍应和 RunStore 终态核对。发布失败时，heartbeat 刷新或 wait 接口可从 durable record 发现完成；事件是快速路径，不是唯一事实来源。",
      ],
      snippetId: "08-event-store",
    },
    {
      id: "ownership-and-recovery",
      title: "租约把正在运行变成可验证事实",
      eyebrow: "所有权",
      paragraphs: [
        "单个进程里，RunManager 持有 asyncio task 就能知道谁在运行。多 worker 环境中，这个引用只在本机可见。DeerFlow 因此把 owner_id、lease expiry 和 heartbeat 写入共享 RunStore，让其他 worker 能验证所有权。",
        "活跃 worker 周期续租。取消请求落到非 owner 时，不直接假设任务不存在，而是持久化 interrupt 或 rollback intent；owner 在续租边界观察并执行。这样负载均衡无需粘性会话，也不会让相同按钮随机成功或失败。",
        "若租约过期，reconciler 选择候选并执行原子 takeover claim。原子检查再次确认旧 owner 没有刚刚续租，也确认没有另一名 reconciler 已接管。成功者负责把孤儿 Run 标记错误或恢复，并发布一致的终止信息。",
        "租约不能撤销已经发生的外部副作用。旧 worker 在确认失去租约后会停止本地执行并抑制 checkpoint、回执和状态收尾，但正在远端进行的工具调用可能仍完成。高风险工具仍需自己的幂等键、确认和审计。",
      ],
    },
    {
      id: "debug-from-facts",
      title: "调试长时任务，从事实表开始",
      eyebrow: "排查",
      paragraphs: [
        "遇到页面一直运行中，先查 RunRecord 的状态、owner 和 heartbeat，再查终止事件是否发布，最后看前端游标。若 Run 已 success 而页面没结束，问题多半在事件交付；若 heartbeat 已过期仍 running，问题在恢复与对账。",
        "遇到对话丢步骤，查最新 checkpoint 的 channel values 与 checkpoint id，再对照 Run 的输入和事件序列。不要先从聊天渲染猜测，因为 UI 可能只缺一个 replay 片段，底层状态仍完整。",
        "遇到重复消息，比较事件 seq、delivery receipt 和前端 Last-Event-ID。重连会合法地重放尚未确认的事件，消费者必须按 id 去重；若服务端生成了两个不同 seq，则继续查 owner 与重复执行。",
        "最终原则是把观察映射到三条时间线：Agent 状态是否正确，Run 所有权是否正确，事件交付是否连续。日志用于解释这些事实，不替代它们。做到这一点，分钟到小时的任务即使跨越断连和重启，也仍然可理解。",
      ],
      bullets: [
        "状态错：查 checkpoint。",
        "运行卡：查 owner、lease 与 RunStore。",
        "界面漏：查 event seq、cursor 与 gap。",
      ],
      note: "可靠的长时运行不承诺永不失败；它承诺失败后仍能判断发生了什么，并安全地走到终态。",
    },
  ],
};

export default chapter;
