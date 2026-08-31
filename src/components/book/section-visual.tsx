import type { BookSectionVisual } from "@/content/book/types";

export function SectionVisual({ visual }: { visual: BookSectionVisual }) {
  const titleId = `section-visual-${visual.kind}`;

  return (
    <figure
      aria-labelledby={titleId}
      className={`book-section-visual is-${visual.kind}`}
      data-visual-kind={visual.kind}
    >
      <figcaption>
        <span>DEERFLOW MAP · {visual.kind.replaceAll("-", " ").toUpperCase()}</span>
        <strong id={titleId}>{visual.title}</strong>
        <p>{visual.caption}</p>
      </figcaption>
      {visual.kind === "system" ? <SystemVisual /> : null}
      {visual.kind === "run-sequence" ? <RunSequenceVisual /> : null}
      {visual.kind === "agent-loop" ? <AgentLoopVisual /> : null}
      {visual.kind === "middleware" ? <MiddlewareVisual /> : null}
      {visual.kind === "memory" ? <MemoryVisual /> : null}
      {visual.kind === "filesystem" ? <FilesystemVisual /> : null}
      {visual.kind === "runtime-facts" ? <RuntimeFactsVisual /> : null}
      {visual.kind === "execution-flow" ? <ExecutionFlowVisual /> : null}
    </figure>
  );
}

function ExecutionFlowVisual() {
  const steps = [
    {
      stage: "入口规范化",
      call: "thread.submit → start_run",
      result: "validated request + normalized input",
      branches: ["附件已由上传接口处理", "过滤客户端无权声明的内部 context"],
    },
    {
      stage: "历史 / checkpoint 准备",
      call: "prepare graph input",
      result: "checkpoint selector + seeded legacy history",
      branches: ["resume 构造 Command 并校验 checkpoint", "空事件 feed 按需植入旧 checkpoint 历史"],
    },
    {
      stage: "Admission",
      call: "create_or_reject",
      result: "pending RunRecord + one owner",
      branches: [
        "共享持久 backend 的原子 operation 才跨 worker",
        "幂等复用不再绑定第二个 worker；SSE 只观察 Run",
      ],
    },
    {
      stage: "Worker preflight / Agent 装配",
      call: "run_agent → agent_factory",
      result: "running Run + executable graph",
      branches: [
        "try_start 只确认 pending → running",
        "安装 RunContext；create_agent 连接组件与状态 schema",
      ],
    },
    {
      stage: "agent.astream",
      call: "agent.astream",
      result: "model ↔ tools ↔ state",
      branches: [
        "worker 检查 abort 并发布每个 chunk",
        "goal continuation 仅在条件满足时续跑同一 Run",
        "文件写入 outputs，再由 present_files 登记",
      ],
    },
    {
      stage: "交付结算",
      call: "worker finalization",
      result: "settlement attempts + terminal outcome + END",
      branches: [
        "workspace diff / declaration coverage / run.delivery",
        "写入尝试依次发生；失败各自记录，不阻断 END",
        "正常路径 terminal outcome 后运行可用 observer，再 publish_end",
        "取消、回滚或 edit-replay 等隔离路径才持有 finalizing barrier",
      ],
    },
  ] as const;

  return (
    <ol className="book-execution-flow">
      {steps.map((step, index) => (
        <li key={step.call}>
          <div className="book-execution-core">
            <span>{String(index + 1).padStart(2, "0")}</span>
            <div>
              <small>{step.stage}</small>
              <code>{step.call}</code>
              <p>{step.result}</p>
            </div>
          </div>
          <ul aria-label={`${step.call} 的支撑机制`}>
            {step.branches.map((branch) => (
              <li key={branch}>{branch}</li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

function Node({ detail, label, tone }: { detail: string; label: string; tone?: "accent" }) {
  return (
    <div className={`book-visual-node${tone ? ` is-${tone}` : ""}`}>
      <strong>{label}</strong>
      <span>{detail}</span>
    </div>
  );
}

function Arrow({ label }: { label?: string }) {
  return (
    <div aria-hidden="true" className="book-visual-arrow">
      {label ? <span>{label}</span> : null}
      <i />
    </div>
  );
}

function SystemVisual() {
  return (
    <div className="book-system-architecture">
      <Node detail="Thread、模式、附件、目标" label="教学命令 / Web UI" />
      <Arrow label="thread.submit · HTTP" />
      <div className="book-visual-pair">
        <Node detail="鉴权、规范化、创建 Run" label="Gateway" tone="accent" />
        <Node detail="run_id、状态、owner lease" label="RunStore" />
      </div>
      <Arrow label="start_run → run_agent" />
      <div className="book-visual-boundary">
        <span>AGENT RUNTIME</span>
        <div className="book-visual-triplet">
          <Node detail="决定下一步" label="Model" />
          <Node detail="控制每个接缝" label="Middleware" tone="accent" />
          <Node detail="执行真实动作" label="Tools" />
        </div>
      </div>
      <Arrow label="状态、事件与文件" />
      <div className="book-visual-pair">
        <Node detail="uploads / workspace / outputs" label="Sandbox + Artifact" />
        <Node detail="checkpoint / event / memory" label="Persistence" />
      </div>
    </div>
  );
}

function RunSequenceVisual() {
  const steps = [
    ["Browser", "Gateway", "POST /runs/stream", "消息、附件 metadata、context"],
    ["Gateway", "RunStore", "create_or_reject", "先获得 run_id 与管理状态"],
    ["Gateway", "Worker", "create_task(run_agent)", "再启动当前进程内协程"],
    ["Worker", "StreamBridge", "publish(run_id, chunk)", "模型与工具事件持续发布"],
    ["StreamBridge", "Browser", "SSE", "页面观察事件，不拥有执行权"],
  ] as const;

  return (
    <ol className="book-run-sequence">
      {steps.map(([from, to, call, detail], index) => (
        <li key={call}>
          <span className="book-sequence-index">{String(index + 1).padStart(2, "0")}</span>
          <div className="book-sequence-route">
            <strong>{from}</strong>
            <i aria-hidden="true" />
            <strong>{to}</strong>
          </div>
          <code>{call}</code>
          <p>{detail}</p>
        </li>
      ))}
    </ol>
  );
}

function AgentLoopVisual() {
  return (
    <div className="book-agent-loop-visual">
      <svg
        aria-label="Agent 循环：模型决定、工具执行、结果回到状态，再进入下一轮"
        role="img"
        viewBox="0 0 720 410"
      >
        <defs>
          <marker
            id="book-loop-arrow"
            markerHeight="7"
            markerWidth="7"
            orient="auto"
            refX="6"
            refY="3.5"
          >
            <path className="book-loop-arrow-head" d="M0 0 L7 3.5 L0 7 Z" />
          </marker>
        </defs>
        <text className="book-loop-entry" x="26" y="42">
          graph_input.messages → agent.astream
        </text>
        <path
          className="book-loop-entry-line"
          d="M255 48 H360 V82"
          markerEnd="url(#book-loop-arrow)"
        />
        <circle className="book-loop-ring" cx="360" cy="210" r="118" />
        <path
          className="book-loop-arc"
          d="M360 92 A118 118 0 0 1 478 210"
          markerEnd="url(#book-loop-arrow)"
        />
        <path
          className="book-loop-arc"
          d="M478 210 A118 118 0 0 1 360 328"
          markerEnd="url(#book-loop-arrow)"
        />
        <path
          className="book-loop-arc"
          d="M360 328 A118 118 0 0 1 242 210"
          markerEnd="url(#book-loop-arrow)"
        />
        <path
          className="book-loop-arc"
          d="M242 210 A118 118 0 0 1 360 92"
          markerEnd="url(#book-loop-arrow)"
        />
        <circle className="book-loop-bead" cx="360" cy="92" r="6" />
        <circle className="book-loop-dot" cx="478" cy="210" r="5" />
        <circle className="book-loop-dot" cx="360" cy="328" r="5" />
        <circle className="book-loop-dot" cx="242" cy="210" r="5" />
        <text className="book-loop-label" x="360" y="70" textAnchor="middle">
          Model
        </text>
        <text className="book-loop-label" x="505" y="207">
          tool_calls
        </text>
        <text className="book-loop-label" x="360" y="363" textAnchor="middle">
          ToolMessage
        </text>
        <text className="book-loop-label" x="214" y="207" textAnchor="end">
          state update
        </text>
        <text className="book-loop-center" x="360" y="205" textAnchor="middle">
          Agent loop
        </text>
        <text className="book-loop-sub" x="360" y="226" textAnchor="middle">
          一圈 = 一次新的观察
        </text>
        <path className="book-loop-exit" d="M360 328 V390 H594" markerEnd="url(#book-loop-arrow)" />
        <text className="book-loop-entry" x="474" y="382">
          无 tool call → final
        </text>
      </svg>
    </div>
  );
}

function MiddlewareVisual() {
  return (
    <div className="book-middleware-visual">
      <div className="book-middleware-lifecycle">
        <Node detail="一次 Run 开始" label="before_agent" />
        <Arrow />
        <Node detail="每次模型调用" label="before_model" />
      </div>
      <div className="book-wrapper-stack">
        <span>WRAPPERS · 前注册在外层</span>
        <div className="book-wrapper is-outer">
          <b>wrap_model_call</b>
          <div className="book-wrapper is-middle">
            <b>Provider / AIMessage</b>
            <div className="book-wrapper is-inner">
              <b>wrap_tool_call</b>
              <span>Guard → Sandbox tool → ToolMessage</span>
            </div>
          </div>
        </div>
      </div>
      <div className="book-middleware-return">
        <strong>after_model</strong>
        <span>按注册顺序逆序回收</span>
        <i aria-hidden="true" />
        <strong>after_agent</strong>
        <span>Run 结束后捕获与结算</span>
      </div>
    </div>
  );
}

function MemoryVisual() {
  return (
    <div className="book-memory-visual">
      <div className="book-memory-column">
        <span>NEW RUN</span>
        <Node detail="user_id + agent_name" label="DynamicContext" tone="accent" />
        <Node detail="隐藏用户层 Memory 文本" label="Model Context" />
        <Node detail="原始 messages" label="MemoryMiddleware" />
      </div>
      <div className="book-memory-paths">
        <div>
          <b>RECALL</b>
          <i aria-hidden="true" />
          <span>get_context</span>
        </div>
        <div>
          <span>add / add_nowait</span>
          <i aria-hidden="true" />
          <b>CAPTURE</b>
        </div>
      </div>
      <div className="book-memory-column">
        <span>LONG-TERM BACKEND</span>
        <Node detail="默认结构化事实" label="DeerMem" />
        <Node detail="可选远程 Session" label="OpenViking" tone="accent" />
        <Node detail="read / write failure policy" label="Backend contract" />
      </div>
      <aside>
        <strong>Checkpoint</strong>
        <span>保存当前 Thread 的任务状态；不等于跨线程长期记忆。</span>
      </aside>
    </div>
  );
}

function FilesystemVisual() {
  return (
    <div className="book-filesystem-visual">
      <div className="book-filesystem-boundary">
        <span>THREAD SANDBOX · /mnt/user-data</span>
        <div className="book-filesystem-folders">
          <Node detail="sales-notes.pdf → sales-notes.md" label="uploads/" />
          <Arrow label="glob → read_file" />
          <Node detail="调查笔记、临时脚本" label="workspace/" />
          <Arrow label="write_file" />
          <Node detail="sales-review.md · 可交付" label="outputs/" tone="accent" />
        </div>
      </div>
      <Arrow label="present_files 校验 outputs 边界" />
      <div className="book-visual-pair">
        <Node detail="规范化的 output 路径字符串" label="ThreadState.artifacts" />
        <Node detail="预览或下载入口" label="Frontend" tone="accent" />
      </div>
    </div>
  );
}

function RuntimeFactsVisual() {
  const facts = [
    ["Checkpoint", "图状态", "messages、todo、sandbox、artifacts"],
    ["RunRecord", "管理事实", "status、owner、lease、终止摘要"],
    ["RunEventStore", "事件历史", "按 seq 查询的 message 与 trace"],
    ["StreamBridge", "实时现场", "SSE chunk、重放窗口与 StreamGap"],
  ] as const;

  return (
    <div className="book-runtime-facts">
      <div className="book-runtime-center">
        <span>IDENTITY</span>
        <strong>run_id</strong>
        <small>四份事实的关联键，不是执行本身</small>
      </div>
      <div className="book-runtime-fact-grid">
        {facts.map(([label, role, detail]) => (
          <div className="book-runtime-fact" key={label}>
            <span>{role}</span>
            <strong>{label}</strong>
            <p>{detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
