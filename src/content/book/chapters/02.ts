import type { BookChapter } from "../types";

const chapter: BookChapter = {
  slug: "02",
  title: "一次任务的全程",
  subtitle: "从请求进入 Gateway 到最终产出",
  dek: "跟着一条消息走完整条控制流：它先成为 Run，再进入 Agent 图，工具结果通过事件流回到界面，最后由持久化状态宣布这次运行真正结束。",
  englishTitle: "The Life of a Task",
  englishSummary:
    "A request becomes a managed Run before it becomes model work. This chapter follows the path through the Gateway, run ownership, LangGraph execution, event storage and SSE delivery, showing why streamed completion and durable completion are related but distinct signals.",
  diagram: {
    title: "一次 Run 的时序",
    caption: "先建立可管理的运行事实，再让 Agent 工作；实时事件与最终状态并行落地。",
    kind: "flow",
    steps: [
      { label: "Request", detail: "消息与运行配置进入 Gateway" },
      { label: "Run record", detail: "登记身份、状态与所有权" },
      { label: "Agent loop", detail: "模型与工具交替推进任务" },
      { label: "Events", detail: "流式交付、存储与重放" },
    ],
  },
  map: ["POST /runs/stream", "RunManager", "Agent Graph", "SSE + durable state"],
  englishMap: ["Gateway", "Run manager", "Agent graph", "Durable state"],
  snippets: [
    {
      id: "02-stream-endpoint",
      language: "python",
      label: "thread_runs.py · stream_run",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/app/gateway/routers/thread_runs.py",
      code: `bridge = get_stream_bridge(request)
    run_mgr = get_run_manager(request)
    record = await start_run(body, thread_id, request)

    return StreamingResponse(
        sse_consumer(bridge, record, request, run_mgr),
        media_type="text/event-stream",`,
    },
    {
      id: "02-create-run",
      language: "python",
      label: "thread_runs.py · create_run",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/app/gateway/routers/thread_runs.py",
      code: `@router.post("/{thread_id}/runs", response_model=RunResponse)
@require_permission("runs", "create", owner_check=True, require_existing=True)
async def create_run(thread_id: str, body: RunCreateRequest, request: Request) -> RunResponse:
    """Create a background run (returns immediately)."""
    record = await start_run(body, thread_id, request)
    return _record_to_response(record)`,
    },
    {
      id: "02-agent-stream",
      language: "python",
      label: "runtime/runs/worker.py · graph stream",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/runtime/runs/worker.py",
      code: `single_mode = lg_modes[0]
async for chunk in agent.astream(graph_input, config=runnable_config, stream_mode=single_mode):
    if record.abort_event.is_set():
        logger.info("Run %s abort requested — stopping", run_id)
        break
    llm_error_fallback_message = llm_error_fallback_message or _extract_llm_error_fallback_message(chunk)
    sse_event = _lg_mode_to_sse_event(single_mode)
    await bridge.publish(run_id, sse_event, serialize(chunk, mode=single_mode))`,
    },
    {
      id: "02-event-contract",
      language: "python",
      label: "runtime/events/store/base.py · RunEventStore",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/runtime/events/store/base.py",
      code: `@abc.abstractmethod
async def put(
    self,
    *,
    thread_id: str,
    run_id: str,
    event_type: str,
    category: str,
    content: str | dict = "",
    metadata: dict | None = None,
    created_at: str | None = None,
) -> dict:
    """Write an event, auto-assign seq, return the complete record."""`,
    },
  ],
  sections: [
    {
      id: "two-ways-in",
      title: "同一个任务，有两种进入方式",
      eyebrow: "入口",
      paragraphs: [
        "Gateway 暴露两类运行入口。POST /runs 创建后台 Run，立刻返回可查询的记录；POST /runs/stream 同样先创建 Run，但把响应保持为 SSE，让调用方边执行边收到事件。两者不是两套 Agent 逻辑，只是同一个运行资源的两种消费方式。",
        "这层兼容 LangGraph Platform 的协议，前端可以直接使用 LangGraph SDK 的 useStream。协议兼容很重要：DeerFlow 不必在浏览器里重写一套专用的消息循环，Gateway 负责把内部记录翻译成 SDK 已理解的事件、状态和 Content-Location。",
        "请求模型不只包含 messages，还暴露 assistant、context、checkpoint、stream mode、断连处理与 multitask strategy 等字段。固定版本的 start_run 会消费 assistant_id、input、config、context、metadata、stream_mode、stream_subgraphs、interrupt_before、interrupt_after、on_disconnect 与 multitask strategy；checkpoint、延迟和完成后处理仍是兼容字段。接口声明和运行时消费必须分别核对。",
        "鉴权也发生在入口。路由装饰器要求 runs:create 权限，并验证 thread 所有权。Agent 能力再强，也不能越过 Gateway 的身份边界；否则线程历史、文件和沙箱都可能被错误用户复用。",
      ],
      snippetId: "02-create-run",
    },
    {
      id: "run-before-agent",
      title: "先登记 Run，再启动 Agent",
      eyebrow: "生命周期",
      paragraphs: [
        "start_run 的职责不是直接 await 模型。它先生成 run_id，应用并发策略，写入 RunStore，再把执行任务交给 RunManager。只有 durable record 建立后，流式消费者才开始等待事件。这个顺序保证即使浏览器马上断开，服务端仍知道刚才启动过什么。",
        "RunRecord 保存状态、时间、模型与调用方 token、消息数量和元数据。运行中它是协调对象，结束后它是审计摘要。前端的正在运行、TUI 的 wait、取消接口和故障恢复都围绕同一个 run_id 工作，而不是各自猜测 Agent 是否还活着。",
        "并发策略在这里变成具体行为。固定版本实现了 reject、interrupt 和 rollback；enqueue 虽然出现在请求协议中，RunManager 会明确返回 501，尚未实现排队执行。策略必须在创建 Run 时决定，因为等 Agent 已写入新 checkpoint 再处理冲突就太晚了。",
        "断连后的 cancel 或 continue 已接入 Run 生命周期；after_seconds 与 on_completion=delete 仍只是兼容字段，尚未实现延迟执行和完成后自动删除。它们适合继续归 Run 管，却不能在文档里提前当作现有能力。",
      ],
      snippetId: "02-stream-endpoint",
    },
    {
      id: "graph-execution",
      title: "进入图以后，一轮由模型和工具交替推进",
      eyebrow: "执行",
      paragraphs: [
        "RunManager 最终调用 Lead Agent 图。初始输入包含用户消息，RunnableConfig 与 runtime context 带入 thread_id、model_name、thinking_enabled、agent_name 等运行参数。LangGraph 用 thread_id 连接 checkpoint，让同一线程的新 Run 能从既有状态继续。",
        "每轮开始前，中间件可以补入动态系统上下文、记忆、上传文件信息或摘要后的消息；模型随后返回普通文本或工具调用。若有工具调用，图进入工具节点，执行结果追加为 ToolMessage，再回到模型。没有新的工具调用或触发停止条件时，图结束。",
        "工具可能产生两类结果：给模型继续推理的数据，以及给用户交付的 Artifact。搜索结果通常回到上下文；生成的报告或图片写入 Sandbox，并由展示工具登记。模型看到的是路径和摘要，界面看到的是可预览的文件对象。",
        "一次 Run 可能包含很多次模型调用和工具调用，但它们共享线程状态与运行记录。长任务不是一个巨大函数，而是状态在图节点间一次次被读取、更新和检查。这个结构给摘要、取消、限制和恢复留下了明确插入点。",
      ],
      snippetId: "02-agent-stream",
    },
    {
      id: "events-have-two-jobs",
      title: "事件同时服务实时体验和可靠恢复",
      eyebrow: "流式",
      paragraphs: [
        "Agent 执行时不断产生 messages、values、自定义事件和状态变化。Gateway 不把这些事件直接从内存写进单个 HTTP socket，而是经过 RunEventStore 与 StreamBridge。前者提供按序记录和回放，后者负责把新事件送到当前订阅者。",
        "SSE 消费者用事件序号构造可续传游标。浏览器短暂断线后，可以携带 Last-Event-ID 重连并回放保留窗口，而不是重新启动 Run。若游标落后于 MemoryStreamBridge 已保留的最早事件，固定版本只记录警告并从当前最早事件继续，不会额外发送 gap 事件；消费者不能据此精确知道漏掉了多长一段。",
        "这里有两个完成信号。事件流的终止标记告诉订阅者不会再有新事件；RunStore 的终态告诉 wait 与 list 接口这次运行已经落定。SQLite Gateway 启动时还有一次有限的孤儿清理，但这不等于任意 worker 都能接管仍在执行的 Run。",
        "这种重复看似啰嗦，却避免把用户体验绑死在单个连接上。页面关闭不等于任务消失，SSE 断开也不等于状态丢失。实时事件负责让人看到过程，durable state 负责让系统知道事实。",
      ],
      snippetId: "02-event-contract",
    },
    {
      id: "stop-and-settle",
      title: "停止不是一个布尔值，而是一段结算过程",
      eyebrow: "边界",
      paragraphs: [
        "用户点击停止时，RunManager 在当前进程中查找 RunRecord，写入 abort_action、设置 abort_event，并取消本地 asyncio task。interrupt 保留当前 checkpoint，rollback 会尝试退回 Run 开始前的快照。第二次取消已经 interrupted 的 Run 会幂等成功。",
        "Agent 停止后还要设置 Run 终态、flush RunJournal、把 token 与消息摘要写回 RunStore、同步线程标题和状态，最后 publish_end 并延迟清理流。模型停止生成只是开始结算，不代表这些后处理已经完成。",
        "这里也有明确限制：持久层可以查到历史 Run，但 task 与 abort_event 只存在于创建它的 RunManager 进程。取消请求落到另一个 worker 时，固定版本会返回当前 worker 无法取消，而不是通过共享租约转发。多 worker 部署需要粘性路由或额外所有权协议。",
        "这条全程最终可以压缩为四段：Gateway 接受意图，Runtime 登记 Run，Agent 图在当前 worker 推进状态，事件与持久化共同结算。后面遇到卡住、重复或丢消息时，先判断问题落在哪一段，也要区分持久记录与仍在运行的进程内 task。",
      ],
      note: "流结束表示不会再推新事件；Run 终态表示系统已完成结算。两者通常同时发生，但语义不同。",
    },
  ],
};

export default chapter;
