import type { BookSnippet } from "../types";

export const DEERFLOW_SOURCE_COMMIT = "a94b2d88973d9b16ca1e562061fbb7e38c957820";
export const DEERFLOW_SOURCE_COMMIT_URL = `https://github.com/bytedance/deer-flow/commit/${DEERFLOW_SOURCE_COMMIT}`;
const github = `https://github.com/bytedance/deer-flow/blob/${DEERFLOW_SOURCE_COMMIT}`;

const sourceExcerpts: BookSnippet[] = [
  {
    id: "agent-factory",
    language: "python",
    label: "agents/factory.py · create_deerflow_agent",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/factory.py`,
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
    id: "run-request",
    language: "python",
    label: "gateway/run_models.py · RunCreateRequest",
    sourceUrl: `${github}/backend/app/gateway/run_models.py`,
    code: `class RunCreateRequest(BaseModel):
    """Validated run request used by both HTTP and internal launch paths."""

    model_config = ConfigDict(extra="forbid")

    assistant_id: str | None = Field(default=None, description="Agent / assistant to use")
    input: dict[str, Any] | None = Field(default=None, description="Graph input (e.g. {messages: [...]})")
    command: dict[str, Any] | None = Field(default=None, description="LangGraph Command")
    metadata: dict[str, Any] | None = Field(default=None, description="Run metadata")`,
  },
  {
    id: "run-context",
    language: "python",
    label: "runtime/runs/worker.py · RunContext",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/runs/worker.py`,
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
    checkpoint_channel_mode: CheckpointChannelMode = "full"
    # Delta snapshot cadence frozen at startup; \`\`None\`\` means "not frozen in
    # this process" (embedded/tests) and resolves to the config default.
    checkpoint_snapshot_frequency: int | None = None
    on_run_completed: Any | None = field(default=None)`,
  },
  {
    id: "thread-state",
    language: "python",
    label: "agents/thread_state.py · ThreadState",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/thread_state.py`,
    code: `class ThreadState(AgentState):
    sandbox: SandboxStateField
    thread_data: NotRequired[ThreadDataState | None]
    title: NotRequired[str | None]
    artifacts: Annotated[list[str], merge_artifacts]
    todos: Annotated[list | None, merge_todos]
    goal: Annotated[GoalState | None, merge_goal]
    uploaded_files: NotRequired[list[dict] | None]
    viewed_images: Annotated[dict[str, ViewedImageData], merge_viewed_images]  # image_path -> metadata (no base64)
    promoted: Annotated[PromotedTools | None, merge_promoted]
    delegations: Annotated[list[DelegationEntry], merge_delegations]
    skill_context: Annotated[list[SkillEntry], merge_skill_context]
    summary_text: NotRequired[str | None]
    background_tasks: NotRequired[list[BackgroundTaskState]]`,
  },
  {
    id: "sandbox-interface",
    language: "python",
    label: "sandbox/sandbox.py · Sandbox",
    sourceUrl: `${github}/backend/packages/harness/deerflow/sandbox/sandbox.py`,
    code: `class Sandbox(ABC):
    """Abstract base class for sandbox environments"""

    _id: str

    def __init__(self, id: str):
        self._id = id

    @property
    def id(self) -> str:
        return self._id

    @abstractmethod
    def execute_command(
        self,
        command: str,
        env: dict[str, str] | None = None,
        timeout: float | None = None,
    ) -> str:`,
  },
  {
    id: "artifact-update",
    language: "python",
    label: "present_file_tool.py · artifact update",
    sourceUrl: `${github}/backend/packages/harness/deerflow/tools/builtins/present_file_tool.py`,
    code: `# The merge_artifacts reducer will handle merging and deduplication
return Command(
    update={
        "artifacts": normalized_paths,
        "messages": [ToolMessage("Successfully presented files", tool_call_id=tool_call_id)],
    },
)`,
  },
  {
    id: "thread-submit",
    language: "typescript",
    label: "frontend/core/threads/hooks.ts · thread.submit",
    sourceUrl: `${github}/frontend/src/core/threads/hooks.ts`,
    code: `const filesForSubmit: FileInMessage[] = uploadedFileInfo.map(
  (info) => ({
    filename: info.filename,
    size: info.size,
    path: info.virtual_path,
    status: "uploaded" as const,
  }),
);

await thread.submit(
  {
    messages: buildThreadSubmitMessages({
      text,
      additionalKwargs: options?.additionalKwargs,
      additionalInputMessages: options?.additionalInputMessages,
      filesForSubmit,
    }),
  },
  {
    threadId: threadId,
    // No streamSubgraphs: subtask progress arrives via root-namespace
    // custom events, while subgraph frames would leak a delegated
    // subagent's values/messages into the thread view (#4399).
    streamResumable: true,`,
  },
  {
    id: "create-run",
    language: "python",
    label: "thread_runs.py · create_run",
    sourceUrl: `${github}/backend/app/gateway/routers/thread_runs.py`,
    code: `@router.post("/{thread_id}/runs", response_model=RunResponse)
@require_permission("runs", "create", owner_check=True, require_existing=True)
async def create_run(thread_id: ThreadId, body: RunCreateRequest, request: Request) -> RunResponse:
    """Create a background run (returns immediately)."""
    record = await start_run(body, thread_id, request)
    return _record_to_response(record)`,
  },
  {
    id: "stream-endpoint",
    language: "python",
    label: "thread_runs.py · stream_run",
    sourceUrl: `${github}/backend/app/gateway/routers/thread_runs.py`,
    code: `bridge = get_stream_bridge(request)
run_mgr = get_run_manager(request)
record = await start_run(body, thread_id, request)

return StreamingResponse(
    sse_consumer(bridge, record, request, run_mgr),
    media_type="text/event-stream",
    headers={
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",
        # LangGraph Platform includes run metadata in this header.
        # The SDK uses a greedy regex to extract the run id from this path,
        # so it must point at the canonical run resource without extra suffixes.
        "Content-Location": f"/api/threads/{thread_id}/runs/{record.run_id}",
    },
)`,
  },
  {
    id: "start-run-worker",
    language: "python",
    label: "gateway/services.py · Run admission and worker task",
    sourceUrl: `${github}/backend/app/gateway/services.py`,
    code: `record = await run_mgr.create_or_reject(
    thread_id,
    body.assistant_id,
    on_disconnect=disconnect,
    metadata=body.metadata or {},
    # Persist a secret-redacted copy of the config: the run record is
    # written to runs.kwargs_json and echoed by the run API, so a
    # request-scoped secret (#3861) must not ride along. The live
    # config built above keeps the secrets for the actual run.
    kwargs={"input": body.input, "config": redact_config_secrets(body.config)},
    multitask_strategy=body.multitask_strategy,
    model_name=model_name,
    user_id=owner_user_id,
    idempotency_key=idempotency_key,
)

if record.idempotency_reused:
    return record

worker = run_after_metadata(record)
try:
    # No await is allowed between durable admission and task
    # attachment. Metadata setup runs inside the attached
    # worker so a pending cancellation can bypass stalled
    # thread-store IO and still reach run_agent's startup
    # barrier / stream finalization.
    record.task = asyncio.create_task(worker)`,
  },
  {
    id: "run-admission-owner",
    language: "python",
    label: "runtime/runs/manager.py · _admit_thread_operation",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/runs/manager.py`,
    code: `create_kwargs = {
    "run_id": run_id,
    "thread_id": thread_id,
    "owner_worker_id": self._worker_id,
    "lease_expires_at": lease_expires_at,
    "operation_kind": operation_kind.value,
    "multitask_strategy": "reject",
    "assistant_id": assistant_id,
    "user_id": user_id,
    "model_name": model_name,
    "metadata": metadata,
    "kwargs": kwargs,
    "created_at": now,
    "grace_seconds": grace_seconds,
}
if idempotency_key is not None:
    create_kwargs["idempotency_key"] = idempotency_key
try:
    await self._call_store_with_retry(
        "create_thread_operation_atomic",
        run_id,
        lambda: self._store.create_thread_operation_atomic(**create_kwargs),
    )`,
  },
  {
    id: "run-try-start",
    language: "python",
    label: "runtime/runs/manager.py · try_start",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/runs/manager.py`,
    code: `async def try_start(self, run_id: str) -> RunStartOutcome:
    """Transition an uncancelled pending run to running before building the agent."""
    async with self._lock:
        record = self._runs.get(run_id)
    if record is None:
        raise RunStartupError(f"Cannot start unknown run {run_id}")

    async with record.start_lock:
        async with self._lock:
            if record.abort_event.is_set() or record.status != RunStatus.pending:
                return RunStartOutcome.cancelled

        if self._store is not None:
            try:
                updated = await self._call_store_with_retry(
                    "start_run",
                    run_id,
                    lambda: self._store.start_run(run_id),
                )
            except Exception as exc:
                raise RunStartupError(f"Failed to start run {run_id}: {exc}") from exc
            if updated is False:
                async with self._lock:
                    if record.status == RunStatus.pending:
                        record.status = RunStatus.interrupted
                        record.abort_event.set()
                        record.updated_at = _now_iso()
                return RunStartOutcome.cancelled

        async with self._lock:
            if record.abort_event.is_set() or record.status != RunStatus.pending:
                restore_status = record.status
                restore_error = record.error
                restore_stop_reason = record.stop_reason
            else:
                record.status = RunStatus.running
                record.updated_at = _now_iso()
                logger.info("Run %s -> %s", run_id, RunStatus.running.value)
                return RunStartOutcome.started`,
  },
  {
    id: "run-agent-call",
    language: "python",
    label: "gateway/services.py · enter run_agent",
    sourceUrl: `${github}/backend/app/gateway/services.py`,
    code: `await run_agent(
    bridge,
    run_mgr,
    record,
    ctx=run_ctx,
    agent_factory=agent_factory,
    graph_input=graph_input,
    config=config,
    stream_modes=stream_modes,
    stream_subgraphs=body.stream_subgraphs,
    interrupt_before=body.interrupt_before,
    interrupt_after=body.interrupt_after,
)`,
  },
  {
    id: "worker-agent-build",
    language: "python",
    label: "runtime/runs/worker.py · build agent graph",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/runs/worker.py`,
    code: `agent_factory_kwargs: dict[str, Any] = {"config": initial_runnable_config}
if ctx.app_config is not None and _agent_factory_supports_app_config(agent_factory):
    agent_factory_kwargs["app_config"] = ctx.app_config
from deerflow.extensions import bind_agent_build_extensions

with bind_agent_build_extensions(extensions):
    agent = _agent_graph(agent_factory(**agent_factory_kwargs))`,
  },
  {
    id: "agent-stream",
    language: "python",
    label: "runtime/runs/worker.py · graph stream",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/runs/worker.py`,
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
    id: "runtime-config",
    language: "python",
    label: "lead_agent/agent.py · _get_runtime_config",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/lead_agent/agent.py`,
    code: `def _get_runtime_config(config: RunnableConfig) -> dict:
    """Merge legacy configurable options with LangGraph runtime context."""
    cfg = dict(config.get("configurable", {}) or {})
    context = config.get("context", {}) or {}
    if isinstance(context, dict):
        cfg.update(context)
    return cfg`,
  },
  {
    id: "agent-assembly",
    language: "python",
    label: "lead_agent/agent.py · create_agent",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/lead_agent/agent.py`,
    code: `graph = create_agent(
    model=create_chat_model(name=model_name, thinking_enabled=thinking_enabled, reasoning_effort=reasoning_effort, app_config=resolved_app_config, attach_tracing=False, model_overrides=agent_model_overrides),
    tools=final_tools,
    middleware=normalize_middleware_state_schemas(middlewares, mode),
    system_prompt=system_prompt,
    state_schema=get_thread_state_schema(mode),
)`,
  },
  {
    id: "tool-order",
    language: "python",
    label: "middlewares · tool wrapper order",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/middlewares/tool_error_handling_middleware.py`,
    code: `tool_progress_config = app_config.tool_progress
if tool_progress_config.enabled:
    from deerflow.agents.middlewares.tool_progress_middleware import ToolProgressMiddleware

    tail.append(ToolProgressMiddleware.from_config(tool_progress_config))

tail.append(ToolErrorHandlingMiddleware(app_config=app_config))`,
  },
  {
    id: "summarization",
    language: "python",
    label: "summarization_middleware.py · factory",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/middlewares/summarization_middleware.py`,
    code: `return DeerFlowSummarizationMiddleware(
    **kwargs,
    before_summarization=hooks,
    app_config=resolved_app_config,
    configured_model_name=config.model_name,
    run_model_name=run_model_name,
    anchor_model_name=anchor_name,
    extensions=extensions,
)`,
  },
  {
    id: "memory-recall",
    language: "python",
    label: "dynamic_context_middleware.py · recall",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/middlewares/dynamic_context_middleware.py`,
    code: `injection_enabled = self._app_config.memory.injection_enabled if self._app_config else True
memory_context = (
    _get_memory_context(
        self._agent_name,
        app_config=self._app_config,
        user_id=resolve_runtime_user_id(runtime),
    )
    if injection_enabled
    else ""
)
current_date = _format_current_date()
date_reminder = _format_current_date_reminder(current_date)

memory_block = memory_context.strip() if memory_context else None

return date_reminder, memory_block`,
  },
  {
    id: "memory-capture",
    language: "python",
    label: "memory_middleware.py · after_agent",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/middlewares/memory_middleware.py`,
    code: `@override
def after_agent(self, state: MemoryMiddlewareState, runtime: Runtime) -> dict | None:
    """Queue conversation for memory update after agent completes."""
    add_args = self._resolve_add_args(state, runtime)
    if add_args is None:
        return None
    thread_id, messages, user_id, trace_id = add_args

    # Hand raw messages to the manager; the backend filters to user + final-AI
    # turns, validates, detects correction/reinforcement, and enqueues.
    get_memory_manager().add(
        thread_id,
        messages,
        agent_name=self._agent_name,
        user_id=user_id,
        trace_id=trace_id,
    )

    return None`,
  },
  {
    id: "openviking-config",
    language: "yaml",
    label: "docs/OPENVIKING.md · backend configuration",
    sourceUrl: `${github}/docs/OPENVIKING.md`,
    code: `memory:
  enabled: true
  injection_enabled: true
  shutdown_flush_timeout_seconds: 30
  manager_class: openviking
  mode: middleware
  backend_config:
    base_url: http://127.0.0.1:1933
    owner_user_id: default
    api_key_env: OPENVIKING_API_KEY
    startup_policy: fail_fast
    failure_policy:
      read: fail_open
      write: log_and_drop
    retrieval:
      top_k: 8
      score_threshold: 0.25
      max_injection_chars: 12000
      content_mode: overview
      injection_query: >-
        user profile preferences important entities events ongoing goals
        constraints and prior decisions`,
  },
  {
    id: "task-tool",
    language: "python",
    label: "tools/builtins/task_tool.py · task",
    sourceUrl: `${github}/backend/packages/harness/deerflow/tools/builtins/task_tool.py`,
    code: `@tool("task", parse_docstring=True)
async def task_tool(
    runtime: Runtime,
    description: str,
    prompt: str,
    subagent_type: str,
    tool_call_id: Annotated[str, InjectedToolCallId],
) -> str | Command:`,
  },
  {
    id: "subagent-state",
    language: "python",
    label: "subagents/executor.py · _build_initial_state",
    sourceUrl: `${github}/backend/packages/harness/deerflow/subagents/executor.py`,
    code: `messages: list[Any] = []
if system_parts:
    self._assembled_system_prompt = "\\n\\n".join(system_parts)
    messages.append(SystemMessage(content=self._assembled_system_prompt))

# Then the actual task
messages.append(HumanMessage(content=task))

state: dict[str, Any] = {
    "messages": messages,
}`,
  },
  {
    id: "lazy-sandbox",
    language: "python",
    label: "sandbox/middleware.py · acquire",
    sourceUrl: `${github}/backend/packages/harness/deerflow/sandbox/middleware.py`,
    code: `def _acquire_sandbox(self, thread_id: str, *, user_id: str) -> str:
    provider = get_sandbox_provider()
    sandbox_id = provider.acquire(thread_id, user_id=user_id)
    logger.info(f"Acquiring sandbox {sandbox_id}")
    return sandbox_id`,
  },
  {
    id: "run-journal",
    language: "python",
    label: "runtime/journal.py · RunJournal",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/journal.py`,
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
    id: "run-success",
    language: "python",
    label: "runtime/runs/worker.py · settle Run status",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/runs/worker.py`,
    code: `delivery_error = _delivery_error(delivery_content)
cancel_action = await run_manager.set_status_if_not_cancelled(
    run_id,
    RunStatus.error if delivery_error else RunStatus.success,
    error=delivery_error,
    stop_reason=stop_reason,
    **terminal_status_kwargs,
)
if cancel_action is not None:
    await _finish_cancellation(cancel_action)`,
  },
  {
    id: "checkpointer",
    language: "python",
    label: "runtime/checkpointer/async_provider.py · make_checkpointer",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/checkpointer/async_provider.py`,
    code: `@contextlib.asynccontextmanager
async def make_checkpointer(app_config: AppConfig | None = None) -> AsyncIterator[Checkpointer]:`,
  },
  {
    id: "event-store",
    language: "python",
    label: "runtime/events/store/base.py · RunEventStore",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/events/store/base.py`,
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
    id: "stream-bridge",
    language: "python",
    label: "stream_bridge/async_provider.py · backend",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/stream_bridge/async_provider.py`,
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
  {
    id: "upload-conversion",
    language: "python",
    label: "gateway/routers/uploads.py · optional document conversion",
    sourceUrl: `${github}/backend/app/gateway/routers/uploads.py`,
    code: `file_ext = file_path.suffix.lower()
if auto_convert_documents and file_ext in CONVERTIBLE_EXTENSIONS:
    # Reserve the companion .md name in this request's seen set
    # before writing so conversion cannot silently truncate another
    # uploaded or derived file (same invariant as form-part dedupe).
    provisional_md_name = Path(safe_filename).with_suffix(".md").name
    unique_md_name = claim_unique_filename(provisional_md_name, seen_filenames)
    md_output = file_path.with_name(unique_md_name)
    md_path = await convert_file_to_markdown(file_path, output_path=md_output)
    if md_path:
        written_paths.append(md_path)
        md_virtual_path = upload_virtual_path(md_path.name)

        if sync_to_sandbox:
            sandbox_sync_targets.append((md_path, md_virtual_path))

        file_info["markdown_file"] = md_path.name
        file_info["markdown_path"] = str(sandbox_uploads / md_path.name)
        file_info["markdown_virtual_path"] = md_virtual_path
        file_info["markdown_artifact_url"] = upload_artifact_url(thread_id, md_path.name)`,
  },
  {
    id: "read-file-text-only",
    language: "python",
    label: "sandbox/tools.py · binary file boundary",
    sourceUrl: `${github}/backend/packages/harness/deerflow/sandbox/tools.py`,
    code: `except UnicodeDecodeError:
    return (
        f"Error: cannot read '{requested_path}' as text — it appears to be a binary file "
        "(e.g. .xlsx, .pdf, or an image). read_file only supports UTF-8 text. Use bash with a "
        "suitable library instead (pandas/openpyxl for spreadsheets), or view_image for images."
    )`,
  },
  {
    id: "upload-glob-guidance",
    language: "python",
    label: "uploads_middleware.py · discover converted uploads",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/middlewares/uploads_middleware.py`,
    code: `lines.append("To work with these files:")
lines.append("- Read from the file first — use the outline line numbers and \`read_file\` to locate relevant sections.")
lines.append("- Use \`grep\` to search for keywords when you are not sure which section to look at")
lines.append("  (e.g. \`grep(pattern='revenue', path='/mnt/user-data/uploads/')\`).")
lines.append("- Use \`glob\` to find files by name pattern")
lines.append("  (e.g. \`glob(pattern='**/*.md', path='/mnt/user-data/uploads/')\`).")
lines.append("- Only fall back to web search if the file content is clearly insufficient to answer the question.")`,
  },
  {
    id: "goal-continuation",
    language: "python",
    label: "runtime/runs/worker.py · optional goal continuation",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/runs/worker.py`,
    code: `await _stream_once(graph_input, initial_runnable_config)
while not record.abort_event.is_set() and not llm_error_fallback_message and (journal is None or not journal.had_llm_error_fallback):
    continuation_input = await _prepare_goal_continuation_input(
        bridge=bridge,
        accessor=accessor,
        checkpointer=checkpointer,
        thread_id=thread_id,
        run_id=run_id,
        model_name=record.model_name,
        app_config=ctx.app_config,
        evaluator_model_factory=_get_goal_evaluator_model,
        abort_event=record.abort_event,
        user_id=resolve_runtime_user_id(runtime),
        deerflow_trace_id=deerflow_trace_id,
        task_store=task_store,
        extensions=extensions,
    )
    if continuation_input is None or record.abort_event.is_set():
        break
    await _stream_once(continuation_input, _continuation_runnable_config())`,
  },
  {
    id: "delivery-verification",
    language: "python",
    label: "runtime/runs/worker.py · match produced and presented outputs",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/runs/worker.py`,
    code: `presented_paths = content.get("by_tool", {}).get("present_files", [])
matched_paths = [produced_path for produced_path in produced_paths if any(_presented_path_covers_output(presented_path, produced_path) for presented_path in presented_paths)]
satisfied = bool(matched_paths)
return {
    **content,
    "verification": {
        "source": "outputs_changed",
        "requirement": "present_files_matches_produced_output",
    },
    "produced_paths": produced_paths,
    "presented_paths": presented_paths,
    "matched_paths": matched_paths,
    "stage": "presented" if satisfied else ("mismatched" if presented_paths else "not_started"),
    "satisfied": satisfied,
}`,
  },
  {
    id: "delivery-receipt",
    language: "python",
    label: "runtime/runs/worker.py · persist the delivery receipt",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/runs/worker.py`,
    code: `if delivery_content is None:
    if produced_output_paths is None:
        produced_output_paths = await _produced_output_paths(
            pre_run_workspace_snapshot,
            thread_id=thread_id,
            user_id=workspace_changes_user_id,
            extra_excluded_dir_names=workspace_excluded_dir_names,
        )
    delivery_content = _delivery_content_with_outputs(journal.get_delivery_content(), produced_output_paths)
receipt_persisted = await _persist_delivery_receipt(
    event_store,
    thread_id=thread_id,
    run_id=run_id,
    content=delivery_content,
)
if produced_output_paths and record.status == RunStatus.success and not receipt_persisted:
    await run_manager.set_status(
        run_id,
        RunStatus.error,
        error=_DELIVERY_RECEIPT_FAILED_ERROR,
        persist=False,
    )`,
  },
  {
    id: "stream-end",
    language: "python",
    label: "runtime/runs/worker.py · clear finalizing and end the stream",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/runs/worker.py`,
    code: `if record.finalizing:
    await run_manager.set_finalizing(run_id, False)

await bridge.publish_end(run_id)
asyncio.create_task(bridge.cleanup(run_id, delay=60))`,
  },
  {
    id: "terminal-owner-fence",
    language: "python",
    label: "runtime/runs/worker.py · terminal ownership fence",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/runs/worker.py`,
    code: `if not record.ownership_lost and event_store is not None:
    try:
        # Even after bounded receipt retries are exhausted, persist the
        # real worker outcome. Leaving a successful row inflight would
        # let lease recovery rewrite it as an error with a synthetic
        # zero receipt.
        if record.abort_event.is_set():
            await run_manager.persist_current_status(run_id)
        else:
            cancel_action = await run_manager.set_status_if_not_cancelled(
                run_id,
                record.status,
                error=record.error,
                stop_reason=record.stop_reason,
            )
            if cancel_action is not None:
                await _finish_cancellation(cancel_action)
                await run_manager.persist_current_status(run_id)
    except Exception:
        logger.warning("Failed to persist terminal status for run %s after delivery receipt attempts", run_id, exc_info=True)`,
  },
  {
    id: "assemble-lead-agent",
    language: "python",
    label: "lead_agent/agent.py · assemble_lead_agent",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/lead_agent/agent.py`,
    code: `def assemble_lead_agent(
    config: RunnableConfig,
    *,
    app_config: AppConfig | None = None,
) -> LeadAgentAssembly:
    """Return the compiled lead graph together with its assembly descriptor.

    Gateway workers use this explicit assembly result so what the agent was
    built from does not have to be recovered from LangGraph private runtime
    keys or mutable graph attributes. \`\`make_lead_agent\`\` remains the
    graph-only LangGraph Server ABI declared in \`\`langgraph.json\`\`.
    """
    runtime_config = _get_runtime_config(config)
    runtime_app_config = app_config or runtime_config.get("app_config")
    if not isinstance(runtime_app_config, AppConfig):
        runtime_app_config = get_app_config()
    # Mode selection precedence, pinned by test_checkpoint_mode.py:
    # - First freeze: the app config owns the process mode; a client-supplied
    #   configurable key is ignored so a direct LangGraph request cannot
    #   reconfigure (or crash) a fresh process.
    # - Once frozen: an internally injected key (run worker / gateway) or the
    #   app config must match the frozen mode; \`\`freeze_checkpoint_channel_mode\`\`
    #   fails closed on any mismatch, so neither a forged key nor a config.yaml
    #   change can silently reconfigure the process.
    frozen_mode = frozen_checkpoint_channel_mode()
    if frozen_mode is None:
        requested_mode = runtime_app_config.database.checkpoint_channel_mode
    else:
        requested_mode = (config.get("configurable", {}) or {}).get(
            INTERNAL_CHECKPOINT_MODE_KEY,
            runtime_app_config.database.checkpoint_channel_mode,
        )
    mode = freeze_checkpoint_channel_mode(requested_mode)
    # The snapshot cadence travels with the mode: restart-required, frozen
    # from the app config, and deliberately not client-injectable (a forged
    # configurable key must not recompile the channel table either).
    freeze_checkpoint_snapshot_frequency(runtime_app_config.database.checkpoint_delta.snapshot_frequency)
    inject_checkpoint_mode(config, mode)
    return _assemble_lead_agent(config, app_config=runtime_app_config)`,
  },
  {
    id: "lead-agent-components",
    language: "python",
    label: "lead_agent/agent.py · final lead components",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/lead_agent/agent.py`,
    code: `final_tools, setup = assemble_deferred_tools(configured_tools, enabled=resolved_app_config.tool_search.enabled)
final_tools.extend(late_tools)
mcp_routing_middleware = build_mcp_routing_middleware(
    final_tools,
    setup,
    top_k=resolved_app_config.tool_search.auto_promote_top_k,
)
mcp_routing_hints_section = get_mcp_routing_hints_prompt_section(authorized_tools, deferred_names=setup.deferred_names)
middlewares = build_middlewares(
    config,
    model_name=model_name,
    agent_name=agent_name,
    available_skills=available_skills,
    app_config=resolved_app_config,
    deferred_setup=setup,
    mcp_routing_middleware=mcp_routing_middleware,
    user_id=resolved_user_id,
    authorization_provider=_authz_provider,
    subagent_execution_capacity=subagent_execution_capacity,
)
system_prompt = apply_prompt_template(
    subagent_enabled=subagent_enabled,
    max_concurrent_subagents=max_concurrent_subagents,
    max_total_subagents=max_total_subagents,
    agent_name=agent_name,
    available_skills=available_skills,
    app_config=resolved_app_config,
    deferred_names=setup.deferred_names,
    mcp_routing_hints_section=mcp_routing_hints_section,
    user_id=resolved_user_id,
    skill_names=skill_setup.skill_names or None,
    allowed_subagents=allowed_subagents,
    subagent_execution_capacity=subagent_execution_capacity,
)
graph = create_agent(
    model=create_chat_model(name=model_name, thinking_enabled=thinking_enabled, reasoning_effort=reasoning_effort, app_config=resolved_app_config, attach_tracing=False, model_overrides=agent_model_overrides),
    tools=final_tools,
    middleware=normalize_middleware_state_schemas(middlewares, mode),
    system_prompt=system_prompt,
    state_schema=get_thread_state_schema(mode),
)`,
  },
  {
    id: "middleware-base-stack",
    language: "python",
    label: "middlewares/tool_error_handling_middleware.py · shared base",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/middlewares/tool_error_handling_middleware.py`,
    code: `# Layer 1 — outermost wrap_model_call wrappers (listed outer→inner).
# InputSanitizationMiddleware is first so it becomes the outermost
# wrapper — sanitised messages are what every inner middleware sees.
# ToolResultSanitizationMiddleware mirrors that guardrail for the other
# untrusted-content entry point: remote tool results (web_fetch /
# web_search) get the same framework/injection-tag neutralization. It sits
# inner of ToolOutputBudgetMiddleware (listed after it) so it neutralizes
# the raw tool output first; the budget wrapper then truncates the already
# neutralized text.
outer_wrappers: list[AgentMiddleware] = [
    InputSanitizationMiddleware(),
    ToolOutputBudgetMiddleware.from_app_config(app_config),
    ToolResultSanitizationMiddleware(),
]

# Layer 2 — before_agent hooks that read/annotate thread-scoped data.
thread_hooks: list[AgentMiddleware] = [
    ThreadDataMiddleware(lazy_init=lazy_init),
]
if include_uploads:
    from deerflow.agents.middlewares.uploads_middleware import UploadsMiddleware

    thread_hooks.append(UploadsMiddleware())
thread_hooks.append(SandboxMiddleware(lazy_init=lazy_init))

# Layer 3 — post-processing append-only middlewares.
tail: list[AgentMiddleware] = []
if include_dangling_tool_call_patch:
    from deerflow.agents.middlewares.dangling_tool_call_middleware import DanglingToolCallMiddleware

    tail.append(DanglingToolCallMiddleware())
tail.append(LLMErrorHandlingMiddleware(app_config=app_config))

# ToolReceiptMiddleware is the outermost wrap_tool_call layer: Guardrail,
# SandboxAudit, ReadBeforeWrite, and ToolProgress can all short-circuit a
# call with their own ToolMessage, and SandboxAudit rebuilds medium-risk
# results — an inner receipt layer would miss those results and silently
# gap the ledger. Stamping out here still sees deerflow_tool_meta on
# normal results (ToolErrorHandling stamps it on the inner return path)
# and on self-stamped short-circuit messages; the remainder fall back to
# message.status (see make_tool_receipt).
verification_config = app_config.verification
if verification_config.receipts_enabled:
    from deerflow.agents.middlewares.tool_receipt_middleware import ToolReceiptMiddleware

    tail.append(ToolReceiptMiddleware(render_mode=receipts_render_mode))

# Authorization uses the existing GuardrailMiddleware so execution-time
# deny, audit, and fail-closed handling stay in one proven implementation.
# It is appended before an explicit guardrail provider, making authorization
# the outer guard and avoiding an unnecessary external policy call for an
# already-denied tool.
authorization_config = app_config.authorization
if authorization_config.enabled is True:
    if authorization_provider is None:
        from deerflow.authz.runtime import resolve_authorization_provider

        authorization_provider = resolve_authorization_provider(authorization_config)
    if authorization_provider is not None:
        from deerflow.authz.adapter import GuardrailAuthorizationAdapter
        from deerflow.guardrails.middleware import GuardrailMiddleware

        tail.append(
            GuardrailMiddleware(
                GuardrailAuthorizationAdapter(
                    authorization_provider,
                    default_role=authorization_config.default_role,
                    infrastructure_tool_names=authorization_infrastructure_tool_names,
                ),
                fail_closed=authorization_config.fail_closed,
            )
        )

# Explicit guardrail middleware remains independently active when configured.
guardrails_config = app_config.guardrails
if guardrails_config.enabled and guardrails_config.provider:
    import inspect

    from deerflow.guardrails.middleware import GuardrailMiddleware
    from deerflow.reflection import resolve_variable

    provider_cls = resolve_variable(guardrails_config.provider.use)
    provider_kwargs = dict(guardrails_config.provider.config) if guardrails_config.provider.config else {}
    # Pass framework hint if the provider accepts it (e.g. for config discovery).
    # Built-in providers like AllowlistProvider don't need it, so only inject
    # when the constructor accepts 'framework' or '**kwargs'.
    if "framework" not in provider_kwargs:
        try:
            sig = inspect.signature(provider_cls.__init__)
            if "framework" in sig.parameters or any(p.kind == inspect.Parameter.VAR_KEYWORD for p in sig.parameters.values()):
                provider_kwargs["framework"] = "deerflow"
        except (ValueError, TypeError):
            pass
    provider = provider_cls(**provider_kwargs)
    tail.append(GuardrailMiddleware(provider, fail_closed=guardrails_config.fail_closed, passport=guardrails_config.passport))

from deerflow.agents.middlewares.sandbox_audit_middleware import SandboxAuditMiddleware

tail.append(SandboxAuditMiddleware())

# ReadBeforeWriteMiddleware is the outermost write gate: it blocks writes to files
# the model hasn't read in their current version.  It must sit outside ToolProgress
# and ToolErrorHandling so that a blocked write returns immediately without consuming
# a ToolProgress slot.  The middleware stamps deerflow_tool_meta on the blocked
# ToolMessage itself so downstream callers receive a well-formed result.
if app_config.read_before_write.enabled:
    from deerflow.agents.middlewares.read_before_write_middleware import ReadBeforeWriteMiddleware

    tail.append(ReadBeforeWriteMiddleware())

# ToolProgressMiddleware must be outer (lower index) so its wrap_tool_call handler
# chain includes ToolErrorHandlingMiddleware (inner), which stamps deerflow_tool_meta
# on every result before ToolProgressMiddleware reads it in _update_state_from_result.
# Framework rule: first in list = outermost (types.py: "compose with first in list as outermost layer").
tool_progress_config = app_config.tool_progress
if tool_progress_config.enabled:
    from deerflow.agents.middlewares.tool_progress_middleware import ToolProgressMiddleware

    tail.append(ToolProgressMiddleware.from_config(tool_progress_config))

tail.append(ToolErrorHandlingMiddleware(app_config=app_config))

middlewares = [*outer_wrappers, *thread_hooks, *tail]

# Ordering invariants are declared in deerflow.extensions.ordering and
# validated once at the end of the composing builder, after extension
# contributions are merged in — otherwise a contribution could silently
# reverse an invariant this builder had already checked.
return middlewares`,
  },
  {
    id: "middleware-lead-stack",
    language: "python",
    label: "lead_agent/agent.py · lead-specific middleware stack",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/lead_agent/agent.py`,
    code: `middlewares = build_lead_runtime_middlewares(**runtime_middleware_kwargs)

# Always inject current date (and optionally memory) as <system-reminder> into the
# first HumanMessage to keep the system prompt fully static for prefix-cache reuse.
from deerflow.agents.middlewares.dynamic_context_middleware import DynamicContextMiddleware

middlewares.append(DynamicContextMiddleware(agent_name=agent_name, app_config=resolved_app_config))

# Deterministically load a full SKILL.md when the user starts the turn with
# /skill-name. This keeps the base system prompt metadata-only while giving
# explicit user activation priority over model-side relevance guessing.
from deerflow.agents.middlewares.skill_activation_middleware import SkillActivationMiddleware

slash_source_owner_token = secrets.token_urlsafe(24)
middlewares.append(
    SkillActivationMiddleware(
        available_skills=available_skills,
        app_config=resolved_app_config,
        user_id=user_id,
        slash_source_owner_token=slash_source_owner_token,
    )
)

# Enabled skills are only discoverable metadata. Apply allowed-tools at
# runtime after explicit slash activation or an actual skill-file load.
from deerflow.agents.middlewares.skill_tool_policy_middleware import SkillToolPolicyMiddleware

middlewares.append(
    SkillToolPolicyMiddleware(
        available_skills=available_skills,
        app_config=resolved_app_config,
        user_id=user_id,
        slash_source_owner_token=slash_source_owner_token,
    )
)

# Capture completed task delegations and loaded skill files before
# summarization can compact them, then inject durable context channels
# (summary + ledger + skills) into model calls.
from deerflow.agents.middlewares.durable_context_middleware import DurableContextMiddleware

middlewares.append(
    DurableContextMiddleware(
        skills_container_path=resolved_app_config.skills.container_path,
        skill_file_read_tool_names=resolved_app_config.summarization.skill_file_read_tool_names,
    )
)

# Add summarization middleware if enabled
summarization_middleware = _create_summarization_middleware(
    app_config=resolved_app_config,
    run_model_name=model_name,
    extensions=resolved_extensions,
)
if summarization_middleware is not None:
    middlewares.append(summarization_middleware)

# Add TodoList middleware if plan mode is enabled
cfg = _get_runtime_config(config)
is_plan_mode = cfg.get("is_plan_mode", False)
todo_list_middleware = _create_todo_list_middleware(is_plan_mode)
if todo_list_middleware is not None:
    middlewares.append(todo_list_middleware)

# Add TokenUsageMiddleware when token_usage tracking is enabled
if resolved_app_config.token_usage.enabled:
    middlewares.append(TokenUsageMiddleware())

# Add TitleMiddleware
middlewares.append(
    TitleMiddleware(
        app_config=resolved_app_config,
        extensions=resolved_extensions,
    )
)

# Add MemoryMiddleware after TitleMiddleware. Tool mode normally skips it;
# conversation-extraction backends may explicitly retain passive writes.
if should_use_memory_tools(resolved_app_config.memory):
    from deerflow.agents.memory.manager import backend_requires_passive_writes_in_tool_mode

    if backend_requires_passive_writes_in_tool_mode(resolved_app_config.memory.manager_class):
        middlewares.append(MemoryMiddleware(agent_name=agent_name, memory_config=resolved_app_config.memory))
else:
    if resolved_app_config.memory.mode == "tool" and not resolved_app_config.memory.enabled:
        logger.warning("memory.mode is 'tool' but memory.enabled is false; memory tools will not be registered.")
    middlewares.append(MemoryMiddleware(agent_name=agent_name, memory_config=resolved_app_config.memory))

# Add ViewImageMiddleware only if the current model supports vision.
# Use the resolved runtime model_name from make_lead_agent to avoid stale config values.
model_config = resolved_app_config.get_model_config(model_name) if model_name else None
if model_config is not None and model_config.supports_vision:
    middlewares.append(ViewImageMiddleware())

# Auto-promote deferred MCP schemas from PR1 routing metadata before the
# deferred filter decides which schemas to hide for this model call.
if mcp_routing_middleware is not None:
    middlewares.append(mcp_routing_middleware)

# Hide deferred tool schemas from model binding until tool_search promotes them.
# The lead deferred set + catalog hash come from the full build-time MCP
# catalog; SkillToolPolicyMiddleware separately filters model visibility,
# tool_search results, and execution for the active skill at runtime.
if deferred_setup is not None and deferred_setup.deferred_names:
    from deerflow.agents.middlewares.deferred_tool_filter_middleware import DeferredToolFilterMiddleware

    middlewares.append(DeferredToolFilterMiddleware(deferred_setup.deferred_names, deferred_setup.catalog_hash))
    from deerflow.agents.middlewares.mcp_routing_middleware import assert_mcp_routing_before_deferred_filter

    assert_mcp_routing_before_deferred_filter(middlewares)

# Coalesce every SystemMessage into a single leading one before the request
# reaches the provider. Strict backends (vLLM, SGLang, Qwen, Anthropic)
# reject non-leading SystemMessages. See system_message_coalescing_middleware.py.
from deerflow.agents.middlewares.system_message_coalescing_middleware import SystemMessageCoalescingMiddleware

middlewares.append(SystemMessageCoalescingMiddleware())`,
  },
  {
    id: "extension-placement",
    language: "python",
    label: "extensions/stack.py · semantic placement anchors",
    sourceUrl: `${github}/backend/packages/harness/deerflow/extensions/stack.py`,
    code: `return {
    # Outer of the retry loop, so one logical decision stays one event even
    # when LLMErrorHandlingMiddleware retries underneath.
    Placement.MODEL_LOGICAL: outer_of(LLMErrorHandlingMiddleware),
    # Inner of every lead-agent request transform. Deliberately NOT
    # innermost(): ClarificationMiddleware sits inner of this point today,
    # and moving the anchor past it would change what "the final request"
    # means.
    Placement.MODEL_PHYSICAL: PlacementAnchor.of(
        inner_of_last_after(
            SafetyFinishReasonMiddleware,
            after=(TerminalResponseMiddleware,),
        ),
        inner_of_last(TerminalResponseMiddleware),
        outer_of_last(ClarificationMiddleware),
        innermost(),
    ),
    Placement.TOOL_VISIBLE: outermost(),
    # As close to the tool callable as the chain allows. Deliberately NOT
    # inner_of(ToolErrorHandlingMiddleware): SkillToolPolicyMiddleware and
    # ClarificationMiddleware are appended later and also wrap tool calls,
    # so anchoring there left two wrappers inner of "raw" and the placement
    # silently stopped meaning what it says.
    #
    # ClarificationMiddleware remains the one carve-out, the same shape as
    # MODEL_PHYSICAL's above: it must stay last (it short-circuits the tool
    # loop with Command(goto=END)), and it only ever intercepts
    # ask_clarification — it does not transform the result of any tool that
    # actually executes, so TOOL_RAW still sees raw results.
    Placement.TOOL_RAW: PlacementAnchor.of(
        outer_of_last(ClarificationMiddleware),
        innermost(),
    ),
    Placement.STANDARD: PlacementAnchor.of(
        outer_of(LLMErrorHandlingMiddleware),
        innermost(),
    ),
}`,
  },
  {
    id: "middleware-order-assertion",
    language: "python",
    label: "extensions/ordering.py · core_ordering_constraints",
    sourceUrl: `${github}/backend/packages/harness/deerflow/extensions/ordering.py`,
    code: `return (
    OrderingConstraint(
        outer=ToolProgressMiddleware,
        inner=ToolErrorHandlingMiddleware,
        reason=("ToolProgressMiddleware reads deerflow_tool_meta in _update_state_from_result, so its wrap_tool_call chain must enclose the ToolErrorHandlingMiddleware step that stamps it"),
    ),
    OrderingConstraint(
        outer=ToolReceiptMiddleware,
        inner=ToolErrorHandlingMiddleware,
        reason=("ToolReceiptMiddleware reads the deerflow_tool_meta status stamped by ToolErrorHandlingMiddleware when building each receipt, so its wrap_tool_call chain must enclose the stamping step"),
    ),
    *(
        OrderingConstraint(
            outer=ToolReceiptMiddleware,
            inner=short_circuiter,
            reason=(f"{short_circuiter.__name__} can return or rebuild a ToolMessage without invoking its handler; ToolReceiptMiddleware must wrap it or those results never get a receipt and the ledger silently gaps"),
        )
        for short_circuiter in (
            GuardrailMiddleware,
            SandboxAuditMiddleware,
            ReadBeforeWriteMiddleware,
            ToolProgressMiddleware,
        )
    ),
)`,
  },
  {
    id: "available-tool-deduplication",
    language: "python",
    label: "tools/tools.py · candidate aggregation and name priority",
    sourceUrl: `${github}/backend/packages/harness/deerflow/tools/tools.py`,
    code: `logger.info(f"Total tools loaded: {len(loaded_tools)}, built-in tools: {len(builtin_tools)}, MCP tools: {len(mcp_tools)}, ACP tools: {len(acp_tools)}")

# Deduplicate by tool name — config-loaded tools take priority, followed by
# built-ins, MCP tools, and ACP tools.  Duplicate names cause the LLM to
# receive ambiguous or concatenated function schemas (issue #1803).
all_tools = [_ensure_sync_invocable_tool(t) for t in loaded_tools + builtin_tools + mcp_tools + acp_tools]
seen_names: set[str] = set()
unique_tools: list[BaseTool] = []
for t in all_tools:
    if t.name not in seen_names:
        unique_tools.append(t)
        seen_names.add(t.name)
    else:
        logger.warning(
            "Duplicate tool name %r detected and skipped — check your config.yaml and MCP server registrations (issue #1803).",
            t.name,
        )
return unique_tools`,
  },
  {
    id: "tool-search-promotion",
    language: "python",
    label: "tools/builtins/tool_search.py · catalog-scoped promotion",
    sourceUrl: `${github}/backend/packages/harness/deerflow/tools/builtins/tool_search.py`,
    code: `def build_tool_search_tool(catalog: DeferredToolCatalog) -> BaseTool:
    catalog_hash = catalog.hash

    @tool
    def tool_search(query: str, tool_call_id: Annotated[str, InjectedToolCallId]) -> Command:
        """Fetches full schema definitions for deferred tools so they can be called.

        Deferred tools appear by name in <available-deferred-tools> in the system
        prompt. Until fetched, only the name is known. This tool matches a query
        against the deferred tools and returns the matched tools complete schemas;
        once returned, a tool becomes callable.

        Query forms:
          - "select:Read,Edit" -- fetch these exact tools by name
          - "notebook jupyter" -- keyword search, up to max_results best matches
          - "+slack send" -- require "slack" in the name, rank by remaining terms
        """
        matched = catalog.search(query)
        if not matched:
            content, names = f"No tools found matching: {query}", []
        else:
            content = json.dumps([convert_to_openai_function(t) for t in matched], indent=2, ensure_ascii=False)
            names = [t.name for t in matched]
        return Command(
            update={
                "promoted": {"catalog_hash": catalog_hash, "names": names},
                "messages": [ToolMessage(content=content, tool_call_id=tool_call_id, name="tool_search")],
            }
        )

    return tool_search`,
  },
  {
    id: "skill-policy-both-boundaries",
    language: "python",
    label: "skill_tool_policy_middleware.py · visible schema and execution policy",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/middlewares/skill_tool_policy_middleware.py`,
    code: `@override
def wrap_model_call(
    self,
    request: ModelRequest,
    handler: Callable[[ModelRequest], ModelResponse],
) -> ModelCallResult:
    policy = self._active_policy(request)
    return handler(self._filter_model_request(request, policy=policy, refresh_decision=True))

@override
async def awrap_model_call(
    self,
    request: ModelRequest,
    handler: Callable[[ModelRequest], Awaitable[ModelResponse]],
) -> ModelCallResult:
    policy = self._active_policy(request)
    _, paths = policy
    if not paths:
        self._store_policy_decision(request, policy, None)
        return await handler(request)
    filtered = await asyncio.to_thread(
        self._filter_model_request,
        request,
        policy=policy,
        refresh_decision=True,
    )
    return await handler(filtered)

@override
def wrap_tool_call(
    self,
    request: ToolCallRequest,
    handler: Callable[[ToolCallRequest], ToolMessage | Command],
) -> ToolMessage | Command:
    policy = self._active_policy(request)
    if not policy[1]:
        return handler(request)
    allowed = self._allowed_names(request, policy=policy)
    blocked = self._blocked_tool_message(request, allowed=allowed)
    if blocked is not None:
        return blocked
    return self._filter_tool_search_result(request, handler(request), allowed=allowed)`,
  },
  {
    id: "sandbox-state-update",
    language: "python",
    label: "sandbox/middleware.py · persist lazy sandbox identity",
    sourceUrl: `${github}/backend/packages/harness/deerflow/sandbox/middleware.py`,
    code: `@staticmethod
def _attach_sandbox_update(result: ToolMessage | Command, sandbox_id: str) -> ToolMessage | Command:
    """Wrap or merge \`\`result\`\` so that \`\`sandbox.sandbox_id\`\` is persisted.

    - \`\`ToolMessage\`\` -> \`\`Command(update={"sandbox": ..., "messages": [msg]})\`\`
    - \`\`Command\`\` with dict update -> merge \`\`sandbox\`\` key, preserve all
      existing fields (\`\`messages\`\`, \`\`goto\`\`, \`\`graph\`\`, \`\`resume\`\`, ...).
    - \`\`Command\`\` with non-dict / None update -> leave it untouched to
      avoid silent data loss on unknown update shapes.
    """
    sandbox_update = {"sandbox": {"sandbox_id": sandbox_id}}

    if isinstance(result, ToolMessage):
        return Command(update={**sandbox_update, "messages": [result]})

    existing_update = result.update
    if isinstance(existing_update, dict):
        merged_update = {**existing_update, **sandbox_update}
        return dc_replace(result, update=merged_update)
    return result`,
  },
  {
    id: "subagent-one-shot-graph",
    language: "python",
    label: "subagents/executor.py · fresh graph without child checkpoint",
    sourceUrl: `${github}/backend/packages/harness/deerflow/subagents/executor.py`,
    code: `# system_prompt is included in initial state messages (see _build_initial_state)
# to avoid multiple SystemMessages which some LLM APIs don't support.
bound_tools = list(tools if tools is not None else self.tools)
agent = create_agent(
    model=model,
    tools=bound_tools,
    middleware=middlewares,
    system_prompt=None,
    state_schema=ThreadState,
    checkpointer=False,
)
self._describe_assembly(
    app_config=app_config,
    tools=bound_tools,
    middlewares=middlewares,
    deferred_setup=deferred_setup,
    extensions=extensions if extensions is not None else self.extensions,
)
return agent`,
  },
  {
    id: "subagent-no-recursion",
    language: "python",
    label: "tools/builtins/task_tool.py · selective inheritance and no nesting",
    sourceUrl: `${github}/backend/packages/harness/deerflow/tools/builtins/task_tool.py`,
    code: `# Inherit parent agent's tool_groups so subagents respect the same restrictions
parent_tool_groups = metadata.get("tool_groups")
resolved_app_config = runtime_app_config
if config.model == "inherit" and parent_model is None and resolved_app_config is None:
    resolved_app_config = get_app_config()
effective_model = resolve_subagent_model_name(config, parent_model, app_config=resolved_app_config)

# Subagents should not have subagent tools enabled (prevent recursive nesting).
# Subagents also must not get list_uploaded_files — they have an independent
# ThreadState where runtime.state["uploaded_files"] is absent, so the
# current-run file exclusion would not work.
available_tools_kwargs = {
    "model_name": effective_model,
    "groups": parent_tool_groups,
    "subagent_enabled": False,
    "include_upload_tool": False,
}
if resolved_app_config is not None:
    available_tools_kwargs["app_config"] = resolved_app_config
tools = get_available_tools(**available_tools_kwargs)`,
  },
  {
    id: "thread-state-sandbox-reducer",
    language: "python",
    label: "agents/thread_state.py · idempotent sandbox identity reducer",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/thread_state.py`,
    code: `def merge_sandbox(existing: SandboxState | None, new: SandboxState | None) -> SandboxState | None:
    """Reducer for sandbox state - accepts idempotent writes only.

    Multiple sandbox tools can initialize lazily in the same graph step and
    emit the same sandbox_id via Command(update=...). LangGraph needs an
    explicit reducer for that shared state key. Different sandbox ids in the
    same thread indicate a lifecycle/isolation bug, so fail closed instead of
    choosing one silently.
    """
    if new is None:
        return existing
    if existing is None:
        return new

    existing_id = existing.get("sandbox_id")
    new_id = new.get("sandbox_id")
    if existing_id == new_id:
        return existing
    raise ValueError(f"Conflicting sandbox state updates: {existing_id!r} != {new_id!r}")


SandboxStateField = Annotated[NotRequired[SandboxState | None], merge_sandbox]`,
  },
  {
    id: "checkpoint-state-accessor",
    language: "python",
    label: "runtime/checkpoint_state.py · mode-aware state access",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/checkpoint_state.py`,
    code: `@dataclass
class CheckpointStateAccessor:
    graph: Any
    checkpointer: Any
    mode: CheckpointChannelMode

    @classmethod
    def bind(
        cls,
        graph: Any,
        checkpointer: Any,
        *,
        store: Any | None = None,
        mode: CheckpointChannelMode = "full",
    ) -> CheckpointStateAccessor:
        graph.checkpointer = checkpointer
        if store is not None:
            graph.store = store
        return cls(graph=graph, checkpointer=checkpointer, mode=mode)

    def _prepare_config(self, config: dict[str, Any]) -> dict[str, Any]:
        prepared = {
            **config,
            "configurable": dict(config.get("configurable", {})),
            "metadata": dict(config.get("metadata", {})),
        }
        inject_checkpoint_mode(prepared, self.mode)
        return prepared

    def get(self, config: dict[str, Any]) -> Any:
        prepared = self._prepare_config(config)
        snapshot = self.graph.get_state(prepared)
        raise_if_snapshot_incompatible(snapshot, self.mode)
        return snapshot

    async def aget(self, config: dict[str, Any]) -> Any:
        prepared = self._prepare_config(config)
        snapshot = await self.graph.aget_state(prepared)
        raise_if_snapshot_incompatible(snapshot, self.mode)
        return snapshot`,
  },
  {
    id: "summary-commit-order",
    language: "python",
    label: "summarization_middleware.py · summarize before replacement",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/middlewares/summarization_middleware.py`,
    code: `async def acompact_state(
    self,
    state: AgentState,
    runtime: Runtime,
    *,
    force: bool = False,
    raise_on_failure: bool = False,
) -> ContextCompactionResult | None:
    """Async counterpart of :meth:\`compact_state\` (see it for \`\`raise_on_failure\`\`)."""
    prepared = self._prepare_compaction(state, force=force)
    if prepared is None:
        return None
    messages_to_summarize, preserved_messages, previous_summary, total_tokens = prepared
    from deerflow_extension_api import task_store_from_runtime

    source_content_hashes = self._freeze_compaction_sources(messages_to_summarize)
    summary = await self._asummarize_with(
        messages_to_summarize,
        previous_summary=previous_summary,
        task_store=task_store_from_runtime(runtime),
    )
    if summary is None:
        if raise_on_failure:
            raise SummaryGenerationError("summary generation failed")
        return None
    # Fire hooks only once a replacement summary exists (see compact_state).
    self._fire_hooks(messages_to_summarize, preserved_messages, runtime)
    self._record_compaction(
        source_content_hashes,
        summary=summary,
        compacted_message_count=len(messages_to_summarize),
        kept_message_count=len(preserved_messages),
    )
    return ContextCompactionResult(
        summary_text=summary,
        messages_to_summarize=tuple(messages_to_summarize),
        preserved_messages=tuple(preserved_messages),
        total_tokens=total_tokens,
    )

def _maybe_summarize(self, state: AgentState, runtime: Runtime) -> dict | None:
    result = self.compact_state(state, runtime, force=False)
    if result is None:
        return None
    return {
        "messages": [
            RemoveMessage(id=REMOVE_ALL_MESSAGES),
            *result.preserved_messages,
        ],
        "summary_text": result.summary_text,
    }

async def _amaybe_summarize(self, state: AgentState, runtime: Runtime) -> dict | None:
    result = await self.acompact_state(state, runtime, force=False)
    if result is None:
        return None
    return {
        "messages": [
            RemoveMessage(id=REMOVE_ALL_MESSAGES),
            *result.preserved_messages,
        ],
        "summary_text": result.summary_text,
    }`,
  },
  {
    id: "dynamic-context-before-agent",
    language: "python",
    label: "dynamic_context_middleware.py · one agent-entry snapshot",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/middlewares/dynamic_context_middleware.py`,
    code: `@override
def before_agent(self, state, runtime: Runtime) -> dict | None:
    result = self._inject(state, runtime)
    self._record_effective_memory(state, result, runtime)
    return result

@override
async def abefore_agent(self, state, runtime: Runtime) -> dict | None:
    # _inject() performs synchronous file I/O (memory JSON loading) and
    # potentially blocking network calls (tiktoken encoding download on
    # first use).  Offload to a thread so the event loop is never blocked
    # — a blocking call here starves all concurrent HTTP handlers (auth,
    # SSE heartbeats, etc.).  See issue #3402.
    #
    # Bounded timeout: if startup warm-up failed silently (e.g. network
    # blip during deploy), the first request's cold tiktoken download can
    # block for tens of minutes (OS TCP timeout).  Time-box injection so
    # the request degrades gracefully (no new dynamic-context update)
    # rather than hanging. Frozen context already in state remains active.
    try:
        result = await asyncio.wait_for(
            asyncio.to_thread(self._inject, state, runtime),
            timeout=_INJECT_TIMEOUT_SECONDS,
        )
    except TimeoutError:
        logger.warning(
            "DynamicContextMiddleware: injection timed out (%.1fs); skipping new memory/date injection for this turn",
            _INJECT_TIMEOUT_SECONDS,
        )
        self._record_effective_memory(state, None, runtime)
        return None
    self._record_effective_memory(state, result, runtime)
    return result`,
  },
  {
    id: "memory-after-agent",
    language: "python",
    label: "memory_middleware.py · async manager boundary",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/middlewares/memory_middleware.py`,
    code: `@override
async def aafter_agent(self, state: MemoryMiddlewareState, runtime: Runtime) -> dict | None:
    """Use the manager's async boundary on LangGraph's async execution path."""
    add_args = self._resolve_add_args(state, runtime)
    if add_args is None:
        return None
    thread_id, messages, user_id, trace_id = add_args
    manager = await asyncio.to_thread(get_memory_manager)
    await manager.aadd(
        thread_id,
        messages,
        agent_name=self._agent_name,
        user_id=user_id,
        trace_id=trace_id,
    )
    return None`,
  },
  {
    id: "memory-queue-backpressure",
    language: "python",
    label: "deermem/core/queue.py · selective backpressure",
    sourceUrl: `${github}/backend/packages/harness/deerflow/agents/memory/backends/deermem/deermem/core/queue.py`,
    code: `max_depth = self._config.queue_max_depth
if max_depth > 0 and not bypass_watermark and not signals and existing is None and len(self._items) >= max_depth:
    raise QueueFull(f"memory update queue is full (depth {len(self._items)} >= {max_depth}); non-signal update for thread {thread_id} rejected")

# Merge by signal union: a signal seen on any update for this key stays.
merged_signals = signals | (existing.signals if existing is not None else frozenset())
context = ConversationContext(
    thread_id=thread_id,
    messages=messages,
    agent_name=agent_name,
    user_id=user_id,
    trace_id=trace_id,
    signals=merged_signals,
    bypass_watermark=bypass_watermark,
)
if existing is not None:
    self._items = [c for c in self._items if not (queue_key(c.thread_id, c.user_id, c.agent_name) == key and c.bypass_watermark == bypass_watermark)]
self._items.append(context)
return context`,
  },
  {
    id: "stream-gap-recovery",
    language: "typescript",
    label: "frontend/core/api/api-client.ts · reload durable state on a replay gap",
    sourceUrl: `${github}/frontend/src/core/api/api-client.ts`,
    code: `// The SDK would otherwise ignore an unknown \`gap\` event and report a
// normal finish. Surface a custom control event to DeerFlow's hook, reload
// durable values, then explicitly follow only events newer than the
// retained tail captured by the server.
clearReconnectRun(threadId, runId);
yield {
  event: "custom",
  data: { type: "stream_replay_gap", ...gap },
};

const durableState = await client.threads
  .getState(threadId)
  .catch((error: unknown) => {
    throw new StreamReplayGapError(gap, recoveryAttempts, error);
  });
if (durableState.values != null) {
  yield { event: "values", data: durableState.values };
}

rememberReconnectRun(threadId, runId);
stream = resume(runId, gap.latest_available_event_id);`,
  },
  {
    id: "run-journal-flush",
    language: "python",
    label: "runtime/journal.py · restore failed batches before raising",
    sourceUrl: `${github}/backend/packages/harness/deerflow/runtime/journal.py`,
    code: `async def flush(self) -> None:
    """Force flush remaining buffer. Called in worker's finally block."""
    if self._pending_flush_tasks:
        await asyncio.gather(*tuple(self._pending_flush_tasks), return_exceptions=True)
    while self._pending_progress_task is not None and not self._pending_progress_task.done():
        if self._pending_progress_delayed:
            self._pending_progress_task.cancel()
            await asyncio.gather(self._pending_progress_task, return_exceptions=True)
            self._progress_dirty = False
            self._pending_progress_delayed = False
            break
        await asyncio.gather(self._pending_progress_task, return_exceptions=True)

    while self._buffer:
        batch = self._buffer[: self._flush_threshold]
        del self._buffer[: self._flush_threshold]
        try:
            await self._store.put_batch(batch)
        except Exception:
            self._buffer = batch + self._buffer
            raise`,
  },
];

export function selectSourceExcerpts(ids: string[]): BookSnippet[] {
  return ids.map((id) => {
    const snippet = sourceExcerpts.find((candidate) => candidate.id === id);
    if (!snippet) throw new Error(`Unknown DeerFlow source excerpt: ${id}`);
    return snippet;
  });
}
