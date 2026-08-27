import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";

const chapter: BookChapter = {
  slug: "02",
  title: "请求如何创建并启动一条 Run",
  subtitle: "Gateway 先保存运行记录，再由 Worker 执行 Agent",
  dek: "前端不会把教学命令直接交给模型。它通过 thread.submit 提交消息和配置，Gateway 校验请求、创建 RunRecord，再启动 worker 中的 Agent task。本章按实际调用顺序说明 HTTP 请求、RunRecord、asyncio task 和 SSE 连接各自负责什么。",
  englishTitle: "The Life of a Task",
  englishSummary:
    "A request becomes a managed Run before it becomes model work. This chapter follows the path through the Gateway, run ownership, LangGraph execution, event storage and SSE delivery, showing why streamed completion and durable completion are related but distinct signals.",
  commandTrace: teachingCommandTrace(
    "提交任务：前端输入如何获得 run_id",
    "thread.submit → RunCreateRequest → start_run → RunRecord",
  ),
  diagram: {
    title: "Run 的创建与执行流程",
    caption:
      "HTTP 请求创建 Run；worker task 执行 Agent；SSE 连接负责传递事件。三者的生命周期彼此独立。",
    kind: "flow",
    steps: [
      { label: "Submit", detail: "前端发送消息、配置与上下文" },
      { label: "RunRecord", detail: "Gateway 先保存管理事实" },
      { label: "Local task", detail: "当前 worker 启动 run_agent" },
      { label: "SSE", detail: "消费者按 run_id 接收事件" },
    ],
  },
  map: ["thread.submit", "start_run", "run_agent", "StreamBridge"],
  englishMap: ["Gateway", "Run manager", "Agent graph", "Durable state"],
  proseTerms: [
    "thread.submit",
    "HumanMessage",
    "input",
    "config",
    "context",
    "metadata",
    "start_run",
    "RunRecord",
    "asyncio task",
    "SSE",
    "checkpoint_id",
    "checkpoint",
    "thread",
    "namespace",
    "RunnableConfig",
    "RunnableConfig.metadata",
    "stream_mode",
    "Last-Event-ID",
  ],
  snippets: [
    {
      id: "02-stream-endpoint",
      language: "python",
      label: "thread_runs.py · stream_run",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/app/gateway/routers/thread_runs.py",
      code: `bridge = get_stream_bridge(request)
run_mgr = get_run_manager(request)
record = await start_run(body, thread_id, request)

return StreamingResponse(
    sse_consumer(bridge, record, request, run_mgr),
    media_type="text/event-stream",`,
      guide: {
        question: "流式接口创建的是另一套执行，还是观察同一条后台 Run？",
        focus: [
          {
            needle: "record = await start_run(body, thread_id, request)",
            explanation: "接口先通过统一入口创建 Run，并取得可供后续组件引用的运行记录。",
          },
          {
            needle: "sse_consumer(bridge, record, request, run_mgr)",
            explanation: "SSE consumer 接收已经创建的 record；它消费事件，而不是执行 Agent 图。",
          },
        ],
        conclusion: "流式路由仍然创建同一类后台 Run，StreamingResponse 只是这条 Run 的观察通道。",
      },
    },
    {
      id: "02-create-run",
      language: "python",
      label: "thread_runs.py · create_run",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/app/gateway/routers/thread_runs.py",
      code: `@router.post("/{thread_id}/runs", response_model=RunResponse)
@require_permission("runs", "create", owner_check=True, require_existing=True)
async def create_run(thread_id: ThreadId, body: RunCreateRequest, request: Request) -> RunResponse:
    """Create a background run (returns immediately)."""
    record = await start_run(body, thread_id, request)
    return _record_to_response(record)`,
      guide: {
        question: "为什么 POST /runs 返回成功，仍不能说明销售报告已经生成？",
        focus: [
          {
            needle: "record = await start_run(body, thread_id, request)",
            explanation: "路由等待的是 start_run 建立运行记录并安排后台执行，不是等待 Agent 完成。",
          },
          {
            needle: "return _record_to_response(record)",
            explanation: "返回值由 RunRecord 转换而来，响应内容描述运行身份和管理状态。",
          },
        ],
        conclusion:
          "这个接口创建并返回 RunRecord；HTTP 200 表示运行已受理，不表示后台 task 已经完成。",
      },
    },
    {
      id: "02-agent-stream",
      language: "python",
      label: "runtime/runs/worker.py · graph stream",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/runtime/runs/worker.py",
      code: `single_mode = lg_modes[0]
async for chunk in agent.astream(input_payload, config=stream_config, stream_mode=single_mode):
    if record.abort_event.is_set():
        logger.info("Run %s abort requested — stopping", run_id)
        break
    llm_error_fallback_message = llm_error_fallback_message or _extract_llm_error_fallback_message(chunk, pre_existing_message_ids)
    sse_event = _lg_mode_to_sse_event(single_mode)
    await bridge.publish(run_id, sse_event, serialize(chunk, mode=single_mode))
    if single_mode == "custom":
        await subagent_events.add(chunk)`,
      guide: {
        question: "Worker 怎样把 Agent 图的每个结果交给前端，同时响应取消？",
        focus: [
          {
            needle:
              "async for chunk in agent.astream(input_payload, config=stream_config, stream_mode=single_mode):",
            explanation: "Worker 在异步循环中持续取得 Agent 图输出，而不是一次等待最终文本。",
          },
          {
            needle: "if record.abort_event.is_set():",
            explanation: "每次获得 chunk 后都会检查当前进程内的取消信号，并在命中时退出循环。",
          },
          {
            needle: "await bridge.publish(run_id, sse_event, serialize(chunk, mode=single_mode))",
            explanation: "序列化后的 chunk 按 run_id 发布到 StreamBridge，供独立 SSE 消费者读取。",
          },
        ],
        conclusion:
          "Agent 图负责产生 chunk，Worker 负责检查取消并发布事件；SSE 只消费 Bridge 中的结果。",
      },
    },
    {
      id: "02-event-contract",
      language: "python",
      label: "runtime/events/store/base.py · RunEventStore",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/runtime/events/store/base.py",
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
      guide: {
        question: "持久事件为什么必须同时记录 thread_id 和 run_id？",
        focus: [
          {
            needle: "thread_id: str,",
            explanation: "thread_id 把事件放回持续对话范围，支持按线程查询完整历史。",
          },
          {
            needle: "run_id: str,",
            explanation: "run_id 再把同一线程里的多次执行分开，避免事件混入另一条 Run。",
          },
          {
            needle: '"""Write an event, auto-assign seq, return the complete record."""',
            explanation: "存储层自动分配 seq 并返回完整记录，调用方不用自行维护持久历史顺序。",
          },
        ],
        conclusion:
          "RunEventStore 用 thread_id 确定会话范围、用 run_id 确定执行范围，并用 seq 维护查询顺序。",
      },
    },
  ],
  sections: [
    {
      id: "browser-submit",
      title: "浏览器提交哪些数据",
      eyebrow: "请求内容",
      visual: {
        kind: "run-sequence",
        title: "一条 Run 的创建与事件返回时序",
        caption: "先登记 run_id，再启动 worker；SSE 只负责观察同一条 Run，不拥有也不替代执行协程。",
      },
      paragraphs: [
        "上一章的 sales-notes.pdf 已经成为线程附件。用户点击发送，请求生成 /mnt/user-data/outputs/sales-review.md。前端通过 useStream 管理线程流，再调用 thread.submit；提交内容除了 HumanMessage，还带有 config、context、streamSubgraphs 和 streamResumable 等运行选项。它们决定服务端怎样执行和怎样把过程送回来。",
        "HumanMessage 可以理解成图输入里的用户消息，而不是 HTTP body 的全部。context 里会携带 mode、thinking_enabled、subagent_enabled 等运行选择；config 里包括 recursion_limit 等图配置；thread_id 把这次输入接到已有线程。前端随后消费流式事件，并不自己执行 Agent 循环。",
        "一次提交涉及四个不同对象。HTTP 请求负责提交数据；RunRecord 保存可查询的运行状态；asyncio task 在当前 worker 中执行代码；SSE 连接按 run_id 把事件发送给客户端。RunRecord 存在并不等于 task 一定仍在运行。",
        "普通 POST /runs 调用 start_run 后立即返回 RunResponse，并不等待销售报告生成。客户端拿到 run_id 后可以查询、等待或取消这条 Run。因此，HTTP 200 只表示运行已创建，不表示任务完成。",
      ],
      highlights: [
        "RunRecord 存在并不等于 task 一定仍在运行。",
        "HTTP 200 只表示运行已创建，不表示任务完成。",
      ],
      snippetId: "02-create-run",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "提交内容已经明确，下一步要区分“请求受理”和“任务完成”。create_run 路由的返回路径能直接回答：POST /runs 等待的是 sales-review.md，还是只等待 start_run 建立运行记录？",
        takeaway:
          "路由调用 start_run 后立即把 RunRecord 转成响应，没有等待 Agent 最终消息或 Artifact。HTTP 200 因而只证明后台 Run 已创建，页面仍需用 run_id 继续观察执行。",
      },
    },
    {
      id: "normalize-and-register",
      title: "Gateway 校验并整理请求",
      eyebrow: "请求校验",
      paragraphs: [
        "start_run 收到请求后，会规范化 input 里的消息、config 和 context，补充 thread_id 等运行信息，再交给 RunManager。这里的“规范化”不是重新写用户问题，而是把 SDK 可能传来的消息结构整理成后端能稳定处理的 HumanMessage 和图输入。",
        "当前执行路径会实际消费 assistant_id、input、config、context、metadata、checkpoint_id/checkpoint、stream_mode、stream_subgraphs、interrupt_before、interrupt_after、on_disconnect 与 multitask_strategy。比如 checkpoint 会先被校验确实属于当前 thread，再把 checkpoint_id 和 namespace 写入 RunnableConfig；delta checkpoint mode 还会在 worker 中把分叉恢复线性化。",
        "after_seconds 和 on_completion 仍是诚实的兼容占位：模型只接受 None，其他值在创建 Run 前返回 422。stream_resumable 也只接受 SDK 默认的 null/false，表示当前提供的是非 resumable stream。能在字段列表中看到名字，不等于任意取值都已经有行为。",
        "这些字段在创建 Run 前完成校验。无效参数直接返回 422，不会先生成一条无法执行的 RunRecord。",
        "入口还会检查线程是否存在以及调用者是否拥有权限。sales-notes.pdf 的上传空间、线程状态和后续 Artifact 都依赖同一个用户与 thread_id，因此权限检查必须早于 Agent 执行。",
      ],
      snippetId: "02-stream-endpoint",
      snippetAfterParagraph: 5,
      sourceBridge: {
        setup:
          "请求完成校验后，流式接口并不会进入另一套模型逻辑。查看 stream_run 的最后几行，可以确认 StreamingResponse 与普通 POST 是否共享同一个 start_run。",
        takeaway:
          "源码先取得 record，再把它交给 sse_consumer；SSE consumer 只订阅 Bridge 中属于这条 Run 的事件。流式与非流式接口改变的是观察方式，不是执行对象。",
      },
    },
    {
      id: "run-before-task",
      title: "RunRecord 先于 Worker task 创建",
      eyebrow: "创建顺序",
      paragraphs: [
        "RunManager.create_or_reject 先处理同一线程已有活跃 Run 的情况，再创建并保存新的 RunRecord。初始状态通常从 pending 走向 running，记录里有 run_id、thread_id、创建时间、配置和元数据。只有这份管理事实建立后，服务端才通过 asyncio.create_task(run_agent(...)) 启动真正执行。",
        "如果先启动模型再保存记录，页面订阅、取消请求和异常处理都暂时没有可引用的 run_id。先写 RunRecord 后，事件、checkpoint 和最终状态从执行开始就能关联到同一标识，即使 task 立即失败也能查询到结果。",
        "当前请求模型只接受 reject、interrupt 和 rollback 三种并发策略：拒绝新 Run、请求旧 Run 中断，或把线程恢复到旧 Run 开始前的快照。enqueue 不在 Literal 允许集合中，提交后会在 Pydantic 校验阶段返回 422。",
        "RunRecord 与 task 仍然是两类对象。task 和 abort_event 属于 owner 进程；持久记录保存 owner_worker_id 和 lease_expires_at。数据库显示 running 时还要检查租约是否续期。peer 可以接管过期记录的结算权并将其标为 error，但不会从 checkpoint 自动续跑。",
      ],
      snippetId: "02-agent-stream",
      snippetAfterParagraph: 4,
      sourceBridge: {
        setup:
          "RunRecord 与本地 task 的边界建立后，才能看 worker 如何执行它。下面这段 graph stream 循环回答三个连续问题：chunk 从哪来、何时检查取消、又怎样送到前端。",
        takeaway:
          "worker 逐个消费 agent.astream 的 chunk，在迭代边界检查 abort_event，再按 run_id 发布到 StreamBridge。也就是说，Agent 图产生结果，worker 管取消与转发，SSE 连接只负责消费。",
      },
    },
    {
      id: "state-snapshot",
      title: "创建 Run 前后的数据变化",
      eyebrow: "运行状态",
      paragraphs: [
        "创建前可以把数据想成三块：input.messages 里有“请分析 sales-notes.pdf”的 HumanMessage；config 里有 configurable.thread_id 等图配置；context 里有模型、模式、思考和子 Agent 开关。它们描述“想让 Agent 如何工作”，但还没有任何 run_id。",
        "start_run 成功后，多出一条 RunRecord：它把新 run_id 关联到 thread_id，状态进入 pending 或 running，并保存这次运行的配置摘要。RunManager 的内存表里还会关联 task 与 abort_event。流式路由拿到 record 后，才让 sse_consumer 订阅 bridge；因此 SSE 连接追踪的是已经存在的 Run，而不是边读 socket 边临时猜身份。",
        "worker 接手后，run_agent 创建 runtime context、Lead Agent 和 runnable_config，再调用 agent.astream。每个 chunk 发布前都会检查 abort_event，然后序列化到 bridge 供 SSE 消费；journal 和事件存储则负责保存可查询的运行历史。",
        "到了报告生成阶段，图状态可能出现 ToolMessage 和 artifacts，但 RunRecord 不会因此变成整份 ThreadState。RunRecord 只需要保存管理状态和摘要；图的细粒度消息由 checkpoint 体系管理；事件由事件存储或 StreamBridge 管理。不同数据分开，查询“有哪些 Run”才不必加载全部模型上下文。",
        "各字段进入不同位置：input.messages 形成 graph_input，config 形成 RunnableConfig，context 提供运行时选择；metadata 既进入 RunRecord，也由 build_run_config 合并到 RunnableConfig.metadata；stream_mode 决定 astream 的 chunk 类型。HTTP body 不会作为一个整体发送给模型。",
        "实际顺序是：Gateway 接收请求，完成鉴权和参数整理，保存 RunRecord，再调用 create_task 安排 run_agent。协程在事件循环后续调度中开始执行，SSE consumer 此时已经可以按 run_id 等待事件。后续错误都应结算到这条 Run。",
      ],
      snippetId: "02-event-contract",
      snippetAfterParagraph: 6,
      sourceBridge: {
        setup:
          "实时 chunk 送出后，还需要一份可查询的历史。RunEventStore.put 的参数可以验证持久事件靠什么同时归属到持续 Thread 和本次 Run，而不是混进一条公共日志。",
        takeaway:
          "事件写入同时要求 thread_id 与 run_id，并由存储层分配 seq。前者支持按会话回看，后者区分同一 Thread 的多次执行；这也解释了事件历史为什么不能由 SSE 连接本身代替。",
      },
    },
    {
      id: "three-consumption-modes",
      title: "创建、流式和等待接口共享同一条 Run",
      eyebrow: "接口",
      paragraphs: [
        "POST /runs 适合只想拿到 run_id 的调用方：创建后立即返回，客户端稍后 list 或 get。POST /runs/stream 仍然先调用同一个 start_run，但返回 StreamingResponse，让 sse_consumer 边等 bridge 边输出事件。POST /runs/wait 则替调用方等待终态，再返回结果。三种方式共享运行事实，不是三套 Agent。",
        "浏览器收到 AIMessage 或工具事件时，Run 可能仍在执行。完整结束需要 Agent 循环停止、worker 完成后处理、RunRecord 写入终态，并由 bridge 发布 end。sales-review.md 是否已经登记为 Artifact 还需单独检查。",
        "stream_mode 决定 chunk 的形状，stream_subgraphs 决定是否包含子图路径；前端启用 streamSubgraphs 后，Sub-agent 的子图事件才有机会沿同一条流呈现。当前 stream_resumable=false 只是 SDK 的非可恢复默认值；页面自己的 SSE Last-Event-ID 重放属于 StreamBridge 协议，不能用这个请求字段虚构另一套恢复能力。",
        "如果页面断开而 on_disconnect 选择 continue，owner worker 的后台 task 可以继续；选择 cancel 时会触发本地或持久取消请求。共享 RunStore 与 lease 能让非 owner 安全请求取消或结算过期 Run，但不会把活的 asyncio task 迁移到另一个进程。接口消费方式改变的是等待和观察，不改变执行对象。",
        "/runs/wait 也不应被理解成同步执行模型。它仍然先创建后台 Run，再由等待逻辑观察终态；区别只是 HTTP 调用方愿意把连接保持到结算完成。这样 cancel、事件、RunStore 和 Agent 图仍共用同一条主链，不会因为客户端选择等待方式而产生另一套生命周期。",
      ],
    },
    {
      id: "failure-and-counterfactual",
      title: "Run 显示 running，但 Worker 已经退出",
      eyebrow: "故障排查",
      paragraphs: [
        "设想 RunRecord 已写成 running，worker 随后被系统终止。浏览器重连能查到这条记录，却收不到新的 chunk；另一个 worker 的 RunManager 也没有对应 task。此时“数据库持久化了 Run”是真的，“工作仍在执行”却是假的。两句话并不矛盾，因为它们描述不同层的事实。",
        "启用持久 RunStore 与 ownership 后，owner 周期性续租；peer 只对过期或 NULL lease 的 pending/running 记录做原子 takeover，并把它们结算为 error。它修正的是管理状态与终止收据，不会从 checkpoint 恢复图执行。第 10 章会把租约、Redis 流和两套游标分开。",
        "先登记 Run 可以在连接中断或 worker 退出后继续查询状态。独立事件连接让客户端无需依赖创建请求读取进度。终态结算则避免把最后一个文本 chunk 误判为完整成功，因为文件登记或 journal flush 仍可能失败。",
        "排查这类问题时分别检查：RunRecord 的最后状态、owner worker 中是否存在 task、StreamBridge 是否还有事件、checkpoint 是否保存图状态，以及 sales-review.md 是否写入 outputs 并登记为 Artifact。每项检查对应不同的存储或进程对象。",
      ],
    },
    {
      id: "check-understanding",
      title: "本章小结",
      eyebrow: "自测",
      paragraphs: [
        "本章的执行顺序是：浏览器提交，Gateway 校验并登记，当前 worker 执行，SSE consumer 观察。RunRecord 是管理记录，asyncio task 才是在进程中执行的对象。下一章将进入 run_agent 内部，继续分析模型和工具的循环。",
      ],
      bullets: [
        "HTTP 创建请求已经返回 200，为什么 sales-review.md 仍可能完全没有开始生成？",
        "RunRecord 在数据库里显示 running，为什么还必须检查 owner_worker_id 与 lease_expires_at？",
        "checkpoint_id 已经能选择恢复点，而 after_seconds 仍只能是 None；为什么同在请求模型里却不能按同一种方式理解？",
      ],
    },
  ],
};

export default chapter;
