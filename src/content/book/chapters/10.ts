import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";

const chapter: BookChapter = {
  slug: "10",
  title: "命令跑十分钟后，怎样证明它还活着",
  subtitle: "同一个 run_id 留下状态、管理、历史与现场四份事实",
  dek: "教学命令看起来像前台等待的一次调用，真实 DeerFlow 已把它登记成独立 Run。页面重连时，Checkpoint、RunRecord、RunEventStore 与 StreamBridge 分别回答‘做到哪、谁在跑、发生过什么、还能重放什么’；任何一份都不能单独证明 worker 仍活着。",
  englishTitle: "Long-running Work",
  englishSummary:
    "DeerFlow separates long-running facts into LangGraph checkpoints, durable RunStore records with worker leases, queryable RunEventStore history, and memory or Redis stream bridges. Redis supports cross-process SSE replay, while expired run leases are atomically reclaimed and finalized as errors rather than silently resumed from checkpoints.",
  commandTrace: teachingCommandTrace(
    "命令跑了十分钟：run_id 怎样证明它执行到哪、是否仍活着",
    "Checkpoint + RunRecord + RunEventStore + StreamBridge",
  ),
  diagram: {
    title: "同一个 run_id 的四份事实",
    caption:
      "图状态、管理状态、可查询事件和实时连接相互关联，但任何一份都不能单独证明工作仍在执行。",
    kind: "layers",
    steps: [
      { label: "Checkpoint", detail: "图下一次能读取的 ThreadState" },
      { label: "RunRecord", detail: "pending、running、success 或 error" },
      { label: "RunEventStore", detail: "可按 run_id 查询的消息与 trace 事件" },
      { label: "StreamBridge", detail: "当前 SSE 订阅者收到的实时事件" },
    ],
  },
  map: ["图状态", "管理事实", "事件历史", "实时连接"],
  englishMap: ["Run input", "Checkpoint", "Run record", "Ordered events"],
  snippets: [
    {
      id: "08-run-journal",
      language: "python",
      label: "runtime/journal.py · RunJournal",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/runtime/journal.py",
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
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/runtime/checkpointer/async_provider.py",
      code: `@contextlib.asynccontextmanager
async def make_checkpointer(app_config: AppConfig | None = None) -> AsyncIterator[Checkpointer]:`,
    },
    {
      id: "08-event-store",
      language: "python",
      label: "runtime/events/store/base.py · RunEventStore",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/runtime/events/store/base.py",
      code: `@abc.abstractmethod
async def list_events(
    self,
    thread_id: str,
    run_id: str,
    *,
    event_types: list[str] | None = None,
    task_id: str | None = None,
    limit: int = 500,
    after_seq: int | None = None,
) -> list[dict]:`,
    },
    {
      id: "08-run-record",
      language: "python",
      label: "runtime/runs/manager.py · RunRecord",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/runtime/runs/manager.py",
      code: `@dataclass
class RunRecord:
    """Mutable record for a single run."""

    run_id: str
    thread_id: str
    assistant_id: str | None
    status: RunStatus
    on_disconnect: DisconnectMode
    operation_kind: ThreadOperationKind = ThreadOperationKind.run
    multitask_strategy: str = "reject"
    metadata: dict = field(default_factory=dict)
    kwargs: dict = field(default_factory=dict)
    user_id: str | None = None
    created_at: str = ""
    updated_at: str = ""
    task: asyncio.Task | None = field(default=None, repr=False)
    # Serializes startup if an admitted run is ever handed to more than one worker path.
    start_lock: asyncio.Lock = field(default_factory=asyncio.Lock, repr=False)
    abort_event: asyncio.Event = field(default_factory=asyncio.Event, repr=False)`,
    },
    {
      id: "08-stream-bridge",
      language: "python",
      label: "stream_bridge/async_provider.py · backend boundary",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/runtime/stream_bridge/async_provider.py",
      code: `if config is None or config.type == "memory":
    from deerflow.runtime.stream_bridge.memory import MemoryStreamBridge

    maxsize = config.queue_maxsize if config is not None else 256
    bridge = MemoryStreamBridge(queue_maxsize=maxsize)
    logger.info("Stream bridge initialised: memory (queue_maxsize=%d)", maxsize)
    try:
        yield bridge
    finally:
        await bridge.close()
    return

if config.type == "redis":
    from deerflow.runtime.stream_bridge.redis import RedisStreamBridge

    redis_url = _resolve_redis_url(config)
    bridge = RedisStreamBridge(
        redis_url=redis_url,
        queue_maxsize=config.queue_maxsize,
        max_connections=config.max_connections,
        stream_ttl_seconds=config.stream_ttl_seconds,
    )`,
    },
  ],
  sections: [
    {
      id: "three-timelines",
      title: "现场：页面说 running，当前 worker 却找不到 task",
      eyebrow: "现场",
      visual: {
        kind: "runtime-facts",
        title: "同一个 run_id 周围的四份事实",
        caption:
          "图状态、管理状态、事件历史与实时流相互关联，却各自回答不同问题；run_id 只负责把它们对应起来。",
      },
      paragraphs: [
        "销售复盘已运行十分钟。Agent 已读取 sales-notes.pdf，最后一个页面事件说正在搜索，刷新后 Run API 仍返回 running。这个状态可能由仍然存活的 owner worker 持续续租，也可能只是一个刚过期、尚未被 peer 对账的租约。用户最自然的问题是‘它到底还在不在跑’，而系统必须先说清自己查的是哪一份事实。",
        "先给答案：Checkpoint 保存图状态；RunRecord 保存管理状态与 owner_worker_id、lease_expires_at；RunEventStore 保存可查询的消息和 trace 事件；StreamBridge 服务正在连接或重连的 SSE 消费者。前两者不是事件流，后两者也不是图 checkpoint。四份事实可以核对，但只有明确的租约和对账逻辑能改变管理终态。",
        "Checkpoint 包含消息、待办、SandboxState、artifacts 等可序列化 ThreadState。RunStore 中的记录包含 run_id、状态、时间、统计和最终摘要。RunJournal 把运行中观察到的内容整理后写入 RunEventStore，并可定期报告进度。StreamBridge 则把当前 chunk 交给订阅者。",
        "如果只有 checkpoint，系统知道图走到哪里，却无法快速列出一次 Run 的管理状态；如果只有 RunRecord，知道 success 或 error，却无法还原模型上下文；如果只有事件流，界面能回看过程，却不能继续 LangGraph 状态。",
        "RunJournal 片段的输入是 run_id、thread_id、event_store 和 flush 配置，输出不是图状态，而是一批可查询事件与统计。下一位消费者是事件查询、进度同步或调试工具。它和向浏览器实时推送的 bridge 使用场景不同，即使二者内容有关联。",
        "因此这里的正确心智模型不是几条时间线自动互相修复，而是四份可核对证据：Checkpoint 回答图保存了什么，RunRecord 回答谁拥有执行权和最后终态，RunEventStore 回答历史留下什么，StreamBridge 回答订阅者正在看到什么。先分清问题，再判断 owner 是否续租、peer 是否完成对账。",
      ],
      snippetId: "08-run-journal",
    },
    {
      id: "checkpoint-backends",
      title: "状态快照：四份事实在一次崩溃后可能不同步",
      eyebrow: "状态快照",
      paragraphs: [
        "崩溃前一刻，Checkpoint 可能已保存‘正在搜索渠道数据’的 messages；RunRecord 最后一次写成 running，并带有即将过期的 lease；RunEventStore 已有前 42 条事件；MemoryStreamBridge 随进程退出消失，而 RedisStreamBridge 仍可能保留带 TTL 的最近窗口。重启后这些结果可以同时成立，不能用一条 running 覆盖其他证据。",
        "make_checkpointer 是异步上下文管理器，支持 memory、sqlite 和 postgres。没有配置时回退 InMemorySaver，适合本地试用；进程退出后状态消失。SQLite 适合单机持久化；Postgres 适合共享服务和多 worker。",
        "工厂优先兼容旧 checkpointer 配置，再读取统一 database 配置，最后才用内存。迁移期间旧部署可以继续工作，新部署把 checkpoint、Store 与应用数据放到一致后端。优先级写在一个入口中，避免不同模块各自解释配置。",
        "SQLite 的路径准备放到 asyncio.to_thread，Postgres 使用异步连接池并设置 keepalive。持久化不是简单 new 一个 saver；连接建立、schema setup 和退出清理都在应用 lifespan 中完成，避免每个 Run 重复打开数据库。",
        "切换后端前要理解一致性边界。多 worker 不能共享进程内 memory；SQLite 也不适合多个容器并发写同一宿主文件。多 worker 应使用共享 Postgres、开启 run ownership heartbeat，并为实时流选择 Redis。asyncio task 与 abort_event 仍属于 owner 进程，数据库租约负责 fencing，不会把 Python 对象变成共享对象。",
      ],
      snippetId: "08-checkpointer",
    },
    {
      id: "events-and-replay",
      title: "Last-Event-ID 恢复的是读取位置，不是 Agent task",
      eyebrow: "事件",
      paragraphs: [
        "这里存在两套独立游标。RunEventStore 为同一 Thread 的事件分配递增整数 seq，查询时可按 run_id、task_id 和 after_seq 翻页；StreamBridge 为每条 Run 的实时事件生成字符串 id，SSE 客户端把它作为 Last-Event-ID 带回。二者来源、范围和格式都不同，不能直接比较。",
        "Last-Event-ID 只表示这个 SSE 消费者在当前 Bridge 流里看到哪里。它能请求重放保留窗口，却不会创建新的 run_agent，也不会恢复已经死亡的 asyncio task。RunEventStore.seq 服务持久历史查询，Bridge id 服务实时重连，各自只在自己的通道内去重和翻页。",
        "事件 Store 负责可查询历史；StreamBridge 当前有 Memory 和 Redis 两种实现。Memory 适合单进程，Redis Streams 让生产者与 SSE 消费者跨 Gateway 进程工作，并保留 Last-Event-ID 语义。二者仍不是同一存储：Redis Bridge 的 TTL 与 maxlen 面向短期交付，RunEventStore 面向可查询运行历史。",
        "保留窗口会裁剪旧事件。客户端游标早于最早可用事件时，当前 StreamBridge 协议会产出明确的 StreamGap，携带请求游标、最早与最新可用 id，然后停止这次订阅。客户端应重新读取 durable Thread、Run 与事件历史，而不是把不完整 replay 当成连续现场。",
        "没有新事件时，订阅器会定期得到 heartbeat sentinel；流结束时得到 end sentinel。心跳只证明连接等待逻辑仍在工作，不证明模型节点正在进步。end 只说明该实时流不会再发新事件，RunRecord 是否 success 仍要看终态。",
        "终止标记也属于事件协议。它告诉流式订阅者不会再有新事件；wait 接口则查询 RunRecord 的终态。两条路径通常由同一个 worker 结算，却仍应分别检查，因为连接结束与状态成功不是同一个事实。",
      ],
      snippetId: "08-event-store",
    },
    {
      id: "ownership-and-recovery",
      title: "失败现场：取消请求落到了另一个 worker",
      eyebrow: "失败现场",
      paragraphs: [
        "RunRecord 同时含有可持久化字段和进程内字段。status、owner_worker_id、lease_expires_at、模型与统计写进 RunStore；task、start_lock 和 abort_event 只在当前 Python 进程有效。看到数据库中一条 running 记录，必须再判断租约是否有效，不能直接推断本机存在 asyncio task。",
        "多 worker 取消不再只靠碰巧路由到 owner。共享 RunStore 支持持久取消请求：非 owner 可以在租约仍有效时通知 owner，owner heartbeat 或执行路径观察请求后停止；若租约已经过期，peer 通过原子 takeover claim 把孤儿 Run 结算为 error。条件更新防止旧 owner 在失去所有权后覆盖 peer 的终态。",
        "这里的 takeover 是接管‘结算权’，不是从 checkpoint 重新启动 Agent。当前代码会把失联 owner 的 Run 标为明确 error，写入 orphan_recovered stop reason 和终止收据；它不调用 agent.astream 续跑 sales-review.md。想做可恢复执行，还需要重新入队、幂等工具与业务级恢复策略。",
        "interrupt 与 rollback 也要区分：interrupt 请求停止并保留当前进度，rollback 使用 Run 开始前快照恢复线程状态。取消请求可以跨 worker 持久传递，但真正正在运行的 owner 仍负责协作式停止；peer 只有在租约过期后才能安全 fencing 旧 owner。",
        "无论 success、error 还是取消，worker 的 finally 路径都还要 flush journal、同步 Run 状态和线程摘要、发布 end，并按策略延迟清理实时流。模型最后一条 AIMessage 已出现，只代表图接近结束；这些结算动作失败时，用户可能看见正文却仍查到不一致终态，所以排障必须把 finally 也算进 Run。",
      ],
      snippetId: "08-run-record",
    },
    {
      id: "debug-from-facts",
      title: "如果没有四份事实分工，恢复就只剩猜测",
      eyebrow: "如果没有它",
      paragraphs: [
        "如果只保存聊天消息，系统无法快速判断 Run 是 pending 还是 error；如果只保存 RunRecord，模型下一次不知道工具已经做过什么；如果只有实时 SSE，页面关闭后现场全部消失；如果把 StreamBridge 当持久事件库，内存保留窗口一裁剪就丢掉历史。",
        "遇到页面一直运行中，先查 RunRecord 的状态、owner_worker_id 与 lease_expires_at，再看 owner heartbeat 是否仍在续租，最后查终止收据、StreamGap 与前端游标。reconcile_orphaned_inflight_runs 只扫描过期或 NULL lease，并用原子 claim_for_takeover 防止与刚续租的 owner 竞态。",
        "这个函数名里的 recovered 仍容易误导。它接管过期记录的结算权，把歧义状态安全写成 error，并通过 delivery receipt 让终态可追踪。它没有调用 agent.astream、没有从 checkpoint 重新创建 task；这里的 recovery 是恢复管理一致性，不是恢复业务执行。",
        "遇到对话丢步骤，查最新 checkpoint 的 channel values 与 checkpoint id，再对照 Run 的输入和事件序列。不要先从聊天渲染猜测，因为 UI 可能只缺一个 replay 片段，底层状态仍完整。",
        "遇到重复消息，要在两条通道内分别查。持久历史用 RunEventStore.seq 判断是否写入了重复事件；实时页面用 Last-Event-ID 和 Bridge 事件 id 判断是否重放。不能把整数 seq 与字符串 Last-Event-ID 直接比较；若各自通道都出现新标识，再检查是否启动了重复 Run 或重复发布。",
        "最终原则是把观察映射到四份事实：Checkpoint 是否正确，Run 租约与管理终态是否正确，RunEventStore 是否留下可查询历史，Memory/Redis StreamBridge 交付是否连续。日志用于解释这些事实，不替代它们；多 worker 还必须同时满足共享数据库、heartbeat、DB 事件和 Redis 等部署约束。",
      ],
      bullets: [
        "状态错：查 Checkpoint，而不是只看最后一条页面消息。",
        "运行卡：查 RunRecord，再核对当前 worker 的 task 与 abort_event。",
        "消息漏：对照 RunEventStore、Last-Event-ID 与 Bridge 保留窗口。",
        "文件不可见：回到 outputs 与 ThreadState.artifacts 的交付链。",
      ],
      snippetId: "08-stream-bridge",
      note: "可靠的长时运行不承诺永不失败；它承诺失败后仍能判断发生了什么，并安全地走到终态。",
    },
    {
      id: "check-understanding",
      title: "检查你是否真的懂了",
      eyebrow: "检查理解",
      paragraphs: [
        "到这里，同一条 sales-review.md 任务已经从浏览器走到 Run、Agent、上下文、能力、Sub-agent、Sandbox 和运行时事实。能回答下面的问题，就已经拥有一张可用于读源码和排故的 DeerFlow 地图。",
        "最后请保留一个判断习惯：看到“持久化”“恢复”“流式”这些词时，继续追问持久化的是什么、恢复到哪一层、流给谁看。DeerFlow 固定版本留下了很多可靠证据，但证据、重新执行和高可用接管是三种不同能力。",
        "分清它们，才不会把 Redis 重放或租约 takeover 误解成 Agent 已经从 checkpoint 自动续跑。",
      ],
      bullets: [
        "RunRecord 显示 running，但 lease_expires_at 已经过期时，为什么不能只相信 status 字段？",
        "Redis 的 Last-Event-ID 能恢复什么，为什么它不能接管已经死亡的 Agent task？",
        "reconcile_orphaned_inflight_runs 为什么接管的是结算权，而不是执行恢复？",
      ],
    },
  ],
};

export default chapter;
