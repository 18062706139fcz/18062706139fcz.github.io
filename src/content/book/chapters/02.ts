import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";

const chapter: BookChapter = {
  slug: "02",
  title: "这条命令如何变成一次 Run",
  subtitle: "按下回车以后，先登记工作，再启动 Agent",
  dek: "教学命令里的参数不会直接喂给模型。真实入口会把目标、附件和运行选择装进 thread.submit，再经过 /runs/stream、RunCreateRequest 与 start_run。这里按时间顺序看一次输入怎样获得 run_id，变成可等待、可停止、可观察的一项工作。",
  englishTitle: "The Life of a Task",
  englishSummary:
    "A request becomes a managed Run before it becomes model work. This chapter follows the path through the Gateway, run ownership, LangGraph execution, event storage and SSE delivery, showing why streamed completion and durable completion are related but distinct signals.",
  commandTrace: teachingCommandTrace(
    "按下回车：整条命令怎样先变成一个可管理的 Run",
    "thread.submit → RunCreateRequest → start_run → RunRecord",
  ),
  diagram: {
    title: "发送按钮后的五段接力",
    caption: "HTTP 请求只负责把工作交进来；Run、后台 task 与事件连接各有自己的生命周期。",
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
    },
  ],
  sections: [
    {
      id: "browser-submit",
      title: "现场：浏览器提交的不是一句裸文本",
      eyebrow: "现场",
      visual: {
        kind: "run-sequence",
        title: "一条 Run 的创建与事件返回时序",
        caption: "先登记 run_id，再启动 worker；SSE 只负责观察同一条 Run，不拥有也不替代执行协程。",
      },
      paragraphs: [
        "上一章的 sales-notes.pdf 已经成为线程附件。用户点击发送，请求生成 /mnt/user-data/outputs/sales-review.md。前端通过 useStream 管理线程流，再调用 thread.submit；提交内容除了 HumanMessage，还带有 config、context、streamSubgraphs 和 streamResumable 等运行选项。它们决定服务端怎样执行和怎样把过程送回来。",
        "HumanMessage 可以理解成图输入里的用户消息，而不是 HTTP body 的全部。context 里会携带 mode、thinking_enabled、subagent_enabled 等运行选择；config 里包括 recursion_limit 等图配置；thread_id 把这次输入接到已有线程。前端随后消费流式事件，并不自己执行 Agent 循环。",
        "先给答案：一次点击依次产生三种不同对象。HTTP 请求是一次短暂交接；RunRecord 是可查询的管理事实；asyncio task 是当前 worker 内真正跑代码的对象。SSE 又是第四条独立连接，只负责把 run_id 对应的事件交给当前读者。",
        "create_run 代码表明普通 POST /runs 调用 start_run 后立即返回 RunResponse。它没有等待销售报告写完。下一位消费者可以通过 run_id 查询、等待或取消该 Run。把“请求返回”和“工作完成”拆开，是理解后续所有状态问题的第一步。",
      ],
      snippetId: "02-create-run",
    },
    {
      id: "normalize-and-register",
      title: "第一段接力：Gateway 先把请求变成稳定输入",
      eyebrow: "入口",
      paragraphs: [
        "start_run 收到请求后，会规范化 input 里的消息、config 和 context，补充 thread_id 等运行信息，再交给 RunManager。这里的“规范化”不是重新写用户问题，而是把 SDK 可能传来的消息结构整理成后端能稳定处理的 HumanMessage 和图输入。",
        "当前执行路径会实际消费 assistant_id、input、config、context、metadata、checkpoint_id/checkpoint、stream_mode、stream_subgraphs、interrupt_before、interrupt_after、on_disconnect 与 multitask_strategy。比如 checkpoint 会先被校验确实属于当前 thread，再把 checkpoint_id 和 namespace 写入 RunnableConfig；delta checkpoint mode 还会在 worker 中把分叉恢复线性化。",
        "after_seconds 和 on_completion 仍是诚实的兼容占位：模型只接受 None，其他值在创建 Run 前返回 422。stream_resumable 也只接受 SDK 默认的 null/false，表示当前提供的是非 resumable stream。能在字段列表中看到名字，不等于任意取值都已经有行为。",
        "这条验证边界很重要：它让客户端在工作尚未登记前就得到清楚错误，不会留下一个永远无法执行、却已经占用 run_id 的假任务。",
        "入口也先做权限和线程存在性检查。代码上的 owner_check 并非文档装饰：如果用户无权使用这个 thread_id，请求应在创建 Run 前失败。sales-notes.pdf 所属的上传空间、线程状态和后续 Artifact 都依赖同一个身份边界，不能等 Agent 开始读文件后才补做验证。",
      ],
      snippetId: "02-stream-endpoint",
    },
    {
      id: "run-before-task",
      title: "第二段接力：先写 RunRecord，再创建本地 task",
      eyebrow: "顺序",
      paragraphs: [
        "RunManager.create_or_reject 先处理同一线程已有活跃 Run 的情况，再创建并保存新的 RunRecord。初始状态通常从 pending 走向 running，记录里有 run_id、thread_id、创建时间、配置和元数据。只有这份管理事实建立后，服务端才通过 asyncio.create_task(run_agent(...)) 启动真正执行。",
        "为什么顺序不能反过来？假如先启动模型，模型可能已经读取 sales-notes.pdf，RunStore 却还没有对应记录。此时页面订阅、取消请求或进程异常都找不到统一身份。先登记意味着后续事件、checkpoint 与最终状态都有 run_id 可以关联，即使执行在很早阶段失败，也能留下“这次工作曾经存在”。",
        "并发策略也在这里落地。当前请求模型只允许 reject、interrupt 和 rollback：拒绝新工作、请求旧 Run 中断，或把线程恢复到旧 Run 开始前快照。enqueue 不在 Literal 允许集合中，提交它会在 Pydantic 边界直接 422；这比先创建 Run 再返回 501 更早、更清楚。",
        "需要再强调一次：RunRecord 不是 task。task 和 abort_event 仍属于 owner 进程，但持久记录现在还包含 owner_worker_id 与 lease_expires_at。数据库里看到 running 时，应同时检查租约是否在续期；过期记录会由 peer 原子接管结算权并标成 error，而不是从 checkpoint 自动续跑。",
      ],
      snippetId: "02-agent-stream",
    },
    {
      id: "state-snapshot",
      title: "状态快照：创建前后到底多了什么",
      eyebrow: "状态快照",
      paragraphs: [
        "创建前可以把数据想成三块：input.messages 里有“请分析 sales-notes.pdf”的 HumanMessage；config 里有 configurable.thread_id 等图配置；context 里有模型、模式、思考和子 Agent 开关。它们描述“想让 Agent 如何工作”，但还没有任何 run_id。",
        "start_run 成功后，多出一条 RunRecord：它把新 run_id 关联到 thread_id，状态进入 pending 或 running，并保存这次运行的配置摘要。RunManager 的内存表里还会关联 task 与 abort_event。流式路由拿到 record 后，才让 sse_consumer 订阅 bridge；因此 SSE 连接追踪的是已经存在的 Run，而不是边读 socket 边临时猜身份。",
        "worker 接手后，run_agent 创建 runtime context、Lead Agent 和 runnable_config，再调用 agent.astream。代码片段中每个 chunk 先检查 abort_event，然后被序列化并发布到 bridge。chunk 的下一位消费者是 SSE；与此同时 journal 和事件存储会记录另一类可查询事实，第 8 章会把两条通道分开。",
        "到了报告生成阶段，图状态可能出现 ToolMessage 和 artifacts，但 RunRecord 不会因此变成整份 ThreadState。RunRecord 只需要保存管理状态和摘要；图的细粒度消息由 checkpoint 体系管理；事件由事件存储或 StreamBridge 管理。不同数据分开，查询“有哪些 Run”才不必加载全部模型上下文。",
        "再看一次最容易混淆的字段方向。input.messages 会成为 graph_input，config 会形成 RunnableConfig，context 会成为运行时选择；metadata 既保存为 RunRecord 的管理信息，也会由 build_run_config 合并进 RunnableConfig.metadata。stream_mode 则决定 astream 产出的 chunk 类型。它们虽然都在同一个 HTTP body 里，却不会被整包当作消息发送给模型；每一部分都有不同消费者。",
        "把时序写成钟表更直观：零毫秒时 Gateway 收到请求；先完成鉴权和规范化；随后 RunRecord 落入 Store；create_task 只安排协程，事件循环下一次调度才真正进入 run_agent；SSE consumer 则已经可以等待这个 run_id。任何一步失败，都应更新同一 Run 的状态，而不是再造一条看似成功的响应。",
      ],
      snippetId: "02-event-contract",
    },
    {
      id: "three-consumption-modes",
      title: "同一条 Run，可以被三种方式消费",
      eyebrow: "接口",
      paragraphs: [
        "POST /runs 适合只想拿到 run_id 的调用方：创建后立即返回，客户端稍后 list 或 get。POST /runs/stream 仍然先调用同一个 start_run，但返回 StreamingResponse，让 sse_consumer 边等 bridge 边输出事件。POST /runs/wait 则替调用方等待终态，再返回结果。三种方式共享运行事实，不是三套 Agent。",
        "流式模式最容易造成误会。浏览器收到一段 AIMessage，并不代表 Run 已完成；它可能只是模型说明即将搜索。收到工具事件也不等于 sales-review.md 已登记。只有执行循环停止、worker 完成结算、RunRecord 写入终态，并向 bridge 发布 end 后，调用方才得到完整的结束语义。",
        "stream_mode 决定 chunk 的形状，stream_subgraphs 决定是否包含子图路径；前端启用 streamSubgraphs 后，Sub-agent 的子图事件才有机会沿同一条流呈现。当前 stream_resumable=false 只是 SDK 的非可恢复默认值；页面自己的 SSE Last-Event-ID 重放属于 StreamBridge 协议，不能用这个请求字段虚构另一套恢复能力。",
        "如果页面断开而 on_disconnect 选择 continue，owner worker 的后台 task 可以继续；选择 cancel 时会触发本地或持久取消请求。共享 RunStore 与 lease 能让非 owner 安全请求取消或结算过期 Run，但不会把活的 asyncio task 迁移到另一个进程。接口消费方式改变的是等待和观察，不改变执行对象。",
        "/runs/wait 也不应被理解成同步执行模型。它仍然先创建后台 Run，再由等待逻辑观察终态；区别只是 HTTP 调用方愿意把连接保持到结算完成。这样 cancel、事件、RunStore 和 Agent 图仍共用同一条主链，不会因为客户端选择等待方式而产生另一套生命周期。",
      ],
    },
    {
      id: "failure-and-counterfactual",
      title: "失败现场：页面一直 running，但进程里没有 task",
      eyebrow: "失败现场 · 如果没有它",
      paragraphs: [
        "设想 RunRecord 已写成 running，worker 随后被系统终止。浏览器重连能查到这条记录，却收不到新的 chunk；另一个 worker 的 RunManager 也没有对应 task。此时“数据库持久化了 Run”是真的，“工作仍在执行”却是假的。两句话并不矛盾，因为它们描述不同层的事实。",
        "启用持久 RunStore 与 ownership 后，owner 周期性续租；peer 只对过期或 NULL lease 的 pending/running 记录做原子 takeover，并把它们结算为 error。它修正的是管理状态与终止收据，不会从 checkpoint 恢复图执行。第 10 章会把租约、Redis 流和两套游标分开。",
        "如果没有先登记 Run，故障后甚至没有 run_id 可查，只剩一条断掉的 HTTP 请求。如果没有独立事件连接，页面必须一直占着创建请求才能看进度；如果没有终态结算，最后一个文本 chunk 会被误当成全部工作成功，文件登记或 journal flush 失败会被隐藏。",
        "正确的故障问题不是笼统问“Agent 活着吗”，而是分别问：RunRecord 最后状态是什么？当前 worker 是否有 task？StreamBridge 是否还有该 run_id 的事件？checkpoint 是否留下图状态？sales-review.md 是否写入 outputs 并登记 Artifact？问题一拆开，running 卡住就不再是一团雾。",
      ],
    },
    {
      id: "check-understanding",
      title: "检查你是否真的懂了",
      eyebrow: "检查理解",
      paragraphs: [
        "这一章最重要的不是记住路由名，而是能按时间顺序说出数据如何换手。下一章进入 run_agent 内部，解释模型调用工具后为什么还会再回到模型。",
        "复述时请刻意使用四个主语：浏览器提交、Gateway 登记、当前 worker 执行、SSE consumer 观察。不要说成“前端启动 Agent”或“RunRecord 在后台运行”；精确主语能直接暴露你是否把协议资源和进程内对象混在了一起。",
        "能画出这四者之间的箭头，并标明每一步写入的新事实，比记住任何一个函数签名都更重要。",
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
