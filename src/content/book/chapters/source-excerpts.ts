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
];

export function selectSourceExcerpts(ids: string[]): BookSnippet[] {
  return ids.map((id) => {
    const snippet = sourceExcerpts.find((candidate) => candidate.id === id);
    if (!snippet) throw new Error(`Unknown DeerFlow source excerpt: ${id}`);
    return snippet;
  });
}
