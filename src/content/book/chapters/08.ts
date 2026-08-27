import type { BookChapter } from "../types";

const chapter: BookChapter = {
  slug: "08",
  title: "长时运行",
  subtitle: "Checkpoint、恢复、事件流与调试",
  dek: "长时任务可理解，不是因为进程永远不崩，而是因为图状态、Run 记录和有序事件分别留下证据。也必须看清边界：记录可以持久化，活跃执行却仍可能只属于一个进程。",
  englishTitle: "Long-running Work",
  englishSummary:
    "DeerFlow separates long-running facts into LangGraph checkpoints, RunStore status records, and ordered events for delivery and replay. SQLite gateway startup marks persisted active runs without a local task as errors, but each live asyncio task still belongs to one RunManager process; cross-worker leasing and takeover are not implemented.",
  diagram: {
    title: "长时运行的四个观察面",
    caption: "输入、图状态、运行记录和有序事件分别回答不同问题；持久化不等于自动接管。",
    kind: "layers",
    steps: [
      { label: "Input", detail: "记录本次 Run 从什么目标开始" },
      { label: "Checkpoint", detail: "保存 Agent 图可继续读取的状态" },
      { label: "Run record", detail: "保存状态、统计与最终摘要" },
      { label: "Ordered events", detail: "支持实时交付与按序回看" },
    ],
  },
  map: ["Run input", "Checkpoint", "Run record", "Ordered events"],
  englishMap: ["Run input", "Checkpoint", "Run record", "Ordered events"],
  snippets: [
    {
      id: "08-run-journal",
      language: "python",
      label: "runtime/journal.py · RunJournal",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/runtime/journal.py",
      code: `def __init__(
    self,
    run_id: str,
    thread_id: str,
    event_store: RunEventStore,
    *,
    track_token_usage: bool = True,
    flush_threshold: int = 20,
    progress_reporter: Callable[[dict], Awaitable[None]] | None = None,
    progress_flush_interval: float = 5.0,
):`,
    },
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
    {
      id: "08-run-record",
      language: "python",
      label: "runtime/runs/manager.py · RunRecord",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/runtime/runs/manager.py",
      code: `@dataclass
class RunRecord:
    """Mutable record for a single run."""

    run_id: str
    thread_id: str
    assistant_id: str | None
    status: RunStatus
    on_disconnect: DisconnectMode
    multitask_strategy: str = "reject"
    metadata: dict = field(default_factory=dict)
    kwargs: dict = field(default_factory=dict)
    created_at: str = ""
    updated_at: str = ""
    task: asyncio.Task | None = field(default=None, repr=False)
    abort_event: asyncio.Event = field(default_factory=asyncio.Event, repr=False)`,
    },
  ],
  sections: [
    {
      id: "three-timelines",
      title: "先分清三条时间线",
      eyebrow: "模型",
      paragraphs: [
        "Checkpoint 保存 Agent 图状态：消息、待办、SandboxState 与其他可序列化字段。RunStore 保存一次执行的管理事实：run_id、状态、时间、模型、统计和最终消息摘要。RunEventStore 保存按序对外事件。三者相关，却不能互相替代。",
        "如果只有 checkpoint，系统知道图走到哪里，却无法快速列出一次 Run 的管理状态；如果只有 RunRecord，知道 success 或 error，却无法还原模型上下文；如果只有事件流，界面能回看过程，却不能继续 LangGraph 状态。",
        "正常运行时，图推进并写 checkpoint，RunJournal 捕获消息与 token，RunManager 更新进度和终态，事件按序发布。进程异常退出时这些记录可能停在不同边界；SQLite Gateway 启动会运行一次 reconcile_orphaned_inflight_runs，把没有本地 task 的持久化活跃 Run 标为 error。",
        "因此这里的正确心智模型不是三条时间线自动互相修复，而是三份可核对证据：Checkpoint 回答图保存了什么，RunRecord 回答管理层最后写了什么，事件回答订阅者看到了什么。先分清问题，再决定恢复或人工结算。",
      ],
      snippetId: "08-run-journal",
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
        "事件 Store 可以使用内存、JSONL 或数据库，负责 durable list；固定版本实际可用的 Bridge 只有 MemoryStreamBridge，负责实时 publish 和 wait。配置中的 Redis 类型只是预留，工厂会抛出 NotImplementedError，因此它还没有解决多 worker 的实时扇出。",
        "保留窗口会裁剪旧事件。客户端游标早于 MemoryStreamBridge 的窗口时，服务端记录警告，再从当前最早事件继续；它不会发送显式 gap 事件。客户端仍应按事件 id 去重，但仅凭这条流无法精确判断缺失区间，必要时要重新读取 Thread 与 Run 的持久状态。",
        "终止标记也属于事件协议。它告诉流式订阅者不会再有新事件；wait 接口则查询 RunRecord 的终态。两条路径通常由同一个 worker 结算，却仍应分别检查，因为连接结束与状态成功不是同一个事实。",
      ],
      snippetId: "08-event-store",
    },
    {
      id: "ownership-and-recovery",
      title: "RunRecord 持久化状态，但执行所有权仍在进程内",
      eyebrow: "所有权",
      paragraphs: [
        "RunRecord 同时含有可持久化字段和进程内字段。status、时间、模型与统计可以写进 RunStore；task、abort_event 和 abort_action 则只在当前 Python 进程有效。看到数据库中一条 running 记录，不能反推出仍有活跃 asyncio task。",
        "取消也遵循这个边界。RunManager.cancel 只能设置本机 record 的 abort_event 并取消本机 task；路由若从持久层读到记录、却在当前 worker 找不到活跃对象，会返回 cannot be cancelled 的冲突，而不是远程接管。",
        "共享数据库和数据库事件存储可以改善多进程的持久化可见性，但当前进程内 MemoryStreamBridge 不提供跨 worker 扇出，它们也不会自动生成 owner lease、heartbeat 或 takeover。若部署需要跨 worker 的可靠取消与孤儿恢复，还要增加粘性路由、外部队列，或实现显式的所有权协议。",
        "诚实写出这个缺口比画一个不存在的恢复闭环更重要。Checkpoint 让后续 Run 能继续线程状态，RunStore 让历史可查询；但正在执行的函数是否能跨进程恢复，是另一项尚未由这些接口单独解决的能力。",
      ],
      snippetId: "08-run-record",
    },
    {
      id: "debug-from-facts",
      title: "调试长时任务，从事实表开始",
      eyebrow: "排查",
      paragraphs: [
        "遇到页面一直运行中，先查 RunRecord 的状态和 updated_at，再看当前 worker 是否仍持有同一 run_id 的内存记录与 task，最后查终止事件和前端游标。SQLite Gateway 启动时，reconcile_orphaned_inflight_runs 会把没有本地 task 的 pending 或 running 记录自动结算为 error；其他后端与跨 worker 接管仍需部署层处理。",
        "遇到对话丢步骤，查最新 checkpoint 的 channel values 与 checkpoint id，再对照 Run 的输入和事件序列。不要先从聊天渲染猜测，因为 UI 可能只缺一个 replay 片段，底层状态仍完整。",
        "遇到重复消息，比较事件 seq 与前端 Last-Event-ID。重连会合法地回放尚未消费的事件，消费者必须按 id 去重；若服务端生成了两个不同 seq，再检查是否启动了重复 Run 或重复发布。",
        "最终原则是把观察映射到三份事实：Agent checkpoint 是否正确，Run 管理状态是否正确，事件交付是否连续。日志用于解释这些事实，不替代它们；当前实现的进程内所有权缺口也必须作为部署约束记录下来。",
      ],
      bullets: [
        "状态错：查 checkpoint。",
        "运行卡：查 RunStore，再核对当前进程里的 task。",
        "界面漏：查 event seq、Last-Event-ID 与保留窗口。",
      ],
      note: "可靠的长时运行不承诺永不失败；它承诺失败后仍能判断发生了什么，并安全地走到终态。",
    },
  ],
};

export default chapter;
