import type { BookChapter } from "../types";
import { teachingCommandTrace } from "../teaching-command";

const chapter: BookChapter = {
  slug: "09",
  title: "文件如何进入 Sandbox 并交付给用户",
  subtitle: "写入磁盘不等于已经交付 Artifact",
  dek: "sales-notes.pdf 会进入线程的 uploads 目录，Agent 在 workspace 中处理中间文件，并把 sales-review.md 写入 outputs。文件写入后还要通过 present_files 登记到 ThreadState.artifacts，前端才能提供下载入口。",
  englishTitle: "The Sandbox",
  englishSummary:
    "The sandbox is DeerFlow's execution boundary for files and commands. A provider maps each thread to an isolated environment, middleware acquires and propagates its stable identifier, tools operate on virtual paths, and security checks prevent path traversal and sensitive-host access from becoming prompt-level concerns.",
  commandTrace: teachingCommandTrace(
    "--file 和 sales-review.md：输入文件如何进入、输出文件如何交付",
    "uploads → sandbox workspace → outputs → present_files → Artifact",
  ),
  diagram: {
    title: "一个文件从上传到交付的四段路",
    caption: "Sandbox 管文件操作和路径边界，present_files 管交付登记，前端只消费已登记 Artifact。",
    kind: "layers",
    steps: [
      { label: "Uploads", detail: "sales-notes.pdf 进入线程输入目录" },
      { label: "Workspace", detail: "Agent 读写中间材料与命令结果" },
      { label: "Outputs", detail: "sales-review.md 进入可交付目录" },
      { label: "Artifact", detail: "present_files 登记后由前端下载" },
    ],
  },
  map: ["uploads", "workspace", "outputs", "ThreadState.artifacts"],
  englishMap: ["Thread id", "Sandbox provider", "Virtual workspace", "Files and commands"],
  proseTerms: [
    "uploads",
    "workspace",
    "outputs",
    "/mnt/user-data/outputs",
    "ThreadState.artifacts",
    "present_files",
    "SandboxProvider",
    "sandbox_id",
    "lazy_init",
    "ToolMessage",
    "Artifact API",
    "thread.values.artifacts",
  ],
  snippets: [
    {
      id: "07-sandbox-interface",
      language: "python",
      label: "sandbox/sandbox.py · Sandbox interface",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/sandbox/sandbox.py",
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
      guide: {
        question: "Sandbox 抽象保证了哪些共同能力，又没有保证哪一种隔离实现？",
        focus: [
          {
            needle: "class Sandbox(ABC):",
            explanation: "Sandbox 是抽象接口，业务工具依赖共同契约而不是某个容器或本地实现。",
          },
          {
            needle: "    def id(self) -> str:",
            explanation: "稳定 id 允许 ThreadState 保存可序列化引用，再由 provider 查找真实环境。",
          },
          {
            needle: "    def execute_command(",
            explanation: "命令执行是最小能力之一，但接口本身没有声明进程位于容器还是宿主机。",
          },
        ],
        conclusion:
          "Sandbox 统一 id 与执行接口；实际隔离强度由 provider 实现决定，不能从抽象类名称推断。",
      },
    },
    {
      id: "07-lazy-acquire",
      language: "python",
      label: "sandbox/middleware.py · lazy acquisition",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/sandbox/middleware.py",
      code: `def _acquire_sandbox(self, thread_id: str, *, user_id: str) -> str:
    provider = get_sandbox_provider()
    sandbox_id = provider.acquire(thread_id, user_id=user_id)
    logger.info(f"Acquiring sandbox {sandbox_id}")
    return sandbox_id`,
      guide: {
        question: "首次文件工具调用时，Sandbox 如何绑定到正确用户和 Thread？",
        focus: [
          {
            needle: "    provider = get_sandbox_provider()",
            explanation: "Middleware 从服务层取得当前 provider，工具无需知道本地、容器或远程实现。",
          },
          {
            needle: "    sandbox_id = provider.acquire(thread_id, user_id=user_id)",
            explanation: "租用同时传入 thread_id 和 user_id，把工作目录归属固定到线程与用户。",
          },
          {
            needle: "    return sandbox_id",
            explanation: "状态层只接收可序列化 id，provider 客户端和进程句柄继续留在服务层。",
          },
        ],
        conclusion:
          "SandboxProvider 按用户和线程获取环境，再把稳定 sandbox_id 写回运行状态供后续工具复用。",
      },
    },
    {
      id: "07-present-files",
      language: "python",
      label: "present_file_tool.py · artifact update",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/tools/builtins/present_file_tool.py",
      code: `# The merge_artifacts reducer will handle merging and deduplication
return Command(
    update={
        "artifacts": normalized_paths,
        "messages": [ToolMessage("Successfully presented files", tool_call_id=tool_call_id)],
    },
)`,
      guide: {
        question: "文件已经写入 outputs 后，present_files 还要更新哪两类消费者？",
        focus: [
          {
            needle: '        "artifacts": normalized_paths,',
            explanation: "规范化路径写入 artifacts，由 reducer 合并去重并供前端稳定读取。",
          },
          {
            needle:
              '        "messages": [ToolMessage("Successfully presented files", tool_call_id=tool_call_id)],',
            explanation: "同一个 Command 还写入配对 ToolMessage，让模型知道本次登记已经成功。",
          },
        ],
        conclusion:
          "present_files 同时更新结构化 artifacts 和模型消息；磁盘文件只有经过这一步才成为可交付事实。",
      },
    },
    {
      id: "07-path-traversal",
      language: "python",
      label: "sandbox/tools.py · _reject_path_traversal",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/backend/packages/harness/deerflow/sandbox/tools.py",
      code: `def _reject_path_traversal(path: str) -> None:
    """Reject paths that contain '..' segments to prevent directory traversal."""
    # Normalise to forward slashes, then check for '..' segments.
    normalised = path.replace("\\\\", "/")
    for segment in normalised.split("/"):
        if segment == "..":
            raise PermissionError("Access denied: path traversal detected")`,
      guide: {
        question: "为什么提示模型不要使用 ../ 不能替代路径安全检查？",
        focus: [
          {
            needle: '    normalised = path.replace("\\\\", "/")',
            explanation: "检查前统一 Windows 与 Unix 分隔符，避免用反斜杠绕开同一规则。",
          },
          {
            needle: '    for segment in normalised.split("/"):',
            explanation: "路径按真实 segment 检查，不会把文件名中无害的两个点误判为目录跳转。",
          },
          {
            needle: '            raise PermissionError("Access denied: path traversal detected")',
            explanation: "命中父目录 segment 时由工具代码确定性拒绝，即使模型坚持调用也无法越界。",
          },
        ],
        conclusion:
          "路径遍历防护在执行层规范化并逐段检查输入；安全边界不依赖 Prompt 是否被模型遵守。",
      },
    },
    {
      id: "07-frontend-artifacts",
      language: "typescript",
      label: "frontend/core/artifacts/utils.ts · artifact URL",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/a94b2d88973d9b16ca1e562061fbb7e38c957820/frontend/src/core/artifacts/utils.ts",
      code: `export function extractArtifactsFromThread(thread: {
  values: Pick<AgentThreadState, "artifacts">;
}) {
  return thread.values.artifacts ?? EMPTY_ARTIFACT_PATHS;
}

export function resolveArtifactURL(absolutePath: string, threadId: string) {
  if (isStaticWebsiteOnly()) {
    return staticDemoArtifactURL({ filepath: absolutePath, threadId });
  }
  return \`\${getBackendBaseURL()}/api/threads/\${encodeURIComponent(threadId)}/artifacts\${encodeArtifactPath(absolutePath)}\`;
}`,
      guide: {
        question: "前端为什么读取 ThreadState.artifacts，而不是扫描 Sandbox 或解析聊天文本？",
        focus: [
          {
            needle: "  return thread.values.artifacts ?? EMPTY_ARTIFACT_PATHS;",
            explanation: "界面从结构化线程状态读取交付路径，空值也使用稳定的只读空集合。",
          },
          {
            needle: "export function resolveArtifactURL(absolutePath: string, threadId: string) {",
            explanation: "下载地址同时要求绝对虚拟路径和 threadId，保留每次读取的线程归属检查。",
          },
          {
            needle:
              "  return `${getBackendBaseURL()}/api/threads/${encodeURIComponent(threadId)}/artifacts${encodeArtifactPath(absolutePath)}`;",
            explanation: "路径与线程标识分别编码后交给 Artifact API，而不是直接暴露宿主文件地址。",
          },
        ],
        conclusion:
          "前端只消费已登记 artifacts，并通过 threadId 构造受控 API 地址；ToolMessage 和目录扫描都不是交付接口。",
      },
    },
  ],
  sections: [
    {
      id: "provider-boundary",
      title: "文件存在为什么还不算 Artifact",
      eyebrow: "Sandbox 与 Artifact",
      visual: {
        kind: "filesystem",
        title: "一个线程里的三类文件空间",
        caption:
          "uploads 保存输入，workspace 保存中间文件，outputs 保存候选交付物；present_files 负责登记 Artifact。",
      },
      paragraphs: [
        "sales-notes.pdf 从 uploads 被读取，Agent 在 workspace 留下调查笔记，最后 write_file 成功写入 /mnt/user-data/outputs/sales-review.md。此时磁盘上已经有报告，但 ThreadState.artifacts 仍可能是空数组，所以前端没有稳定路径知道哪一个文件是最终交付物。",
        "Sandbox 规定动作在哪里执行以及可以访问哪些路径；Artifact 表示哪些输出已经明确交给用户。present_files 只登记选定文件，避免缓存、日志和中间草稿出现在用户界面。",
        "DeerFlow 把边界分成两层：Sandbox 抽象命令和文件操作，SandboxProvider 抽象 acquire、get、release 与 shutdown。开发环境可以使用本地实现，完整部署可以使用 Docker/AIO 或远程提供方。Agent 与工具依赖统一接口，不把容器命令写进业务循环。",
        "Provider 以 thread_id 为主要租用键。相同线程的多个 Run 可以复用工作目录，子 Agent 也能通过共享 SandboxState 访问父任务文件。不同线程则获得不同边界，避免临时文件和命令进程互相污染。",
        "抽象并不消除实现差异。Local Provider 在宿主目录执行，并不等于容器隔离；AIO Provider 才把运行放进相应环境。面向不可信输入时不能因为类名叫 Sandbox 就推断拥有强隔离，必须检查实际 provider、权限和部署方式。",
        "Sandbox 接口定义 id、execute_command 等最小能力，具体实现由 provider 提供。工具节点调用这些接口并把结果转换为 ToolMessage；模型不需要知道宿主机的绝对路径。",
        "工具层不需要知道当前实现，却必须尊重它的能力声明。某些 provider 支持后台进程、端口映射或异步文件 API，另一些只提供基本命令。统一最小契约，让可选能力显式探测，比假设所有环境等价更可靠。",
      ],
      highlights: [
        "Sandbox 规定动作在哪里执行以及可以访问哪些路径；Artifact 表示哪些输出已经明确交给用户。",
      ],
      snippetId: "07-sandbox-interface",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "“Sandbox”这个名字本身不能证明隔离强度。查看抽象接口实际要求的属性和方法，先确定所有 provider 必须提供哪些共同能力，以及哪些实现细节根本不在契约内。",
        takeaway:
          "接口只规定 id、命令与文件等最小操作，不承诺容器、虚拟机或远程隔离。具体环境由 SandboxProvider 提供，因此安全判断必须落到实际 provider，而不能从抽象类名推断。",
      },
    },
    {
      id: "lazy-lifecycle",
      title: "ThreadData 把三个目录固定到同一用户与线程",
      eyebrow: "生命周期",
      paragraphs: [
        "ThreadData 为同一用户与 thread_id 解析 workspace、uploads 和 outputs。uploads 放用户输入，workspace 放 Agent 中间工作，outputs 只放准备交付的文件。模型使用 /mnt/user-data/... 虚拟路径，底层路径服务再映射到当前用户和线程的真实目录。",
        "如果配置关闭 lazy init，中间件在 before_agent 阶段提前获取。这适合确定每次都要访问工作目录、且希望隐藏首次工具延迟的场景。同步和异步路径分别调用 provider.acquire 与 acquire_async，避免阻塞 Gateway 事件循环。",
        "SandboxState 只保存 sandbox_id。Provider 客户端、锁和进程句柄留在服务层，需要时根据 id 查找。这个边界让 checkpoint 可序列化，但能否由新 worker 重新连接，仍取决于具体 provider 是否共享相同环境，不能从 sandbox_id 字段自动推断。",
        "生命周期的难点是复用与回收平衡。中间件在 Agent 结束时调用 release，但 release 的实际语义由 provider 决定：本地实现可以保留缓存，AIO 实现可以把容器放回 warm pool，应用关闭时再由 shutdown 统一清理。调用方不应把 release 等同于立即删除工作区。",
      ],
      snippetId: "07-lazy-acquire",
      snippetAfterParagraph: 1,
      sourceBridge: {
        setup:
          "目录已按 Thread 固定，但执行环境可以延迟创建。查看 SandboxMiddleware 的首次工具路径，确认它用哪些身份取得环境，又把什么写回可持久化状态。",
        takeaway:
          "lazy_init 路径根据 user_id 与 thread_id 调用 provider.acquire，把返回的 sandbox_id 写入 SandboxState；后续工具再凭 id 调用 provider.get。纯问答因此不必提前创建环境。",
      },
    },
    {
      id: "virtual-paths",
      title: "present_files 如何更新 ThreadState",
      eyebrow: "Artifact 登记",
      paragraphs: [
        "调用 present_files 前，outputs 已有 sales-review.md，messages 也包含 write_file 的成功结果，但 artifacts 仍为空。present_files 将路径规范化后返回 Command，同时更新 artifacts 和 ToolMessage。reducer 合并去重；父 Agent 读取消息，前端读取 thread.values.artifacts。",
        "Prompt 和工具统一使用 /mnt/user-data/uploads、/mnt/user-data/workspace 与 /mnt/user-data/outputs 等虚拟路径。模型不应该知道宿主机绝对路径，也不能通过 ../../ 逃出允许根目录。路径解析发生在工具或路径服务层，先规范化，再验证授权范围。",
        "虚拟路径还让部署可迁移。同一技能可以在本地、Docker 与远程 Sandbox 中使用相同命令，不必把每台机器目录写进 SKILL.md。Provider 负责挂载和映射，Artifact 层负责把内部文件转换成可下载资源。",
        "present_files 还额外要求文件位于 outputs。传入 uploads/sales-notes.pdf 或 workspace/notes.md 会得到错误 ToolMessage，而不是把输入资料或临时文件展示出去。这条路径约束由代码执行，不依赖模型记住提示。",
        "并发写文件时还要考虑锁。Lead Agent 与多个子 Agent 可能共享同一工作目录，单纯依靠最后写入会导致损坏。文件操作锁、分目录约定或原子替换可以把冲突变成可观察行为，而不是偶发的半文件。",
      ],
      snippetId: "07-present-files",
      snippetAfterParagraph: 1,
      sourceBridge: {
        setup:
          "write_file 成功只更新了磁盘与工具消息，交付还缺最后一步。查看 present_files 返回的 Command，可以确认它必须同时通知模型侧和前端侧哪两类消费者。",
        takeaway:
          "Command 一边追加对应的 ToolMessage，让父 Agent 知道登记结果；另一边更新 ThreadState.artifacts，让前端按结构化路径展示文件。两份表示共享一次动作，却服务不同消费者。",
      },
    },
    {
      id: "security-outside-prompt",
      title: "为什么 uploads 文件不能直接展示",
      eyebrow: "路径安全",
      paragraphs: [
        "假设模型把 /mnt/user-data/uploads/sales-notes.pdf 直接传给 present_files。规范化函数会检查真实路径是否属于 outputs_dir，不属于就返回“只能展示 outputs 内文件”的错误。Agent 可以按需要复制经过处理的交付版本到 outputs，但不能绕过边界直接登记上传原件。",
        "系统提示可以告诉模型不要读取密钥，但不能把它当作安全边界。模型可能被提示注入，也可能误判路径。DeerFlow 在 Sandbox 工具和 security 模块中验证路径、命令能力和网络目标，即使模型坚持调用也能拒绝。",
        "本地私网、loopback、Docker 内部主机与公共域名的处理也不同。控制平面访问本地 Sandbox 时不应意外继承外部代理；外部请求又要遵循部署的代理策略。网络边界若只靠一条通用环境变量，很容易造成 SSRF 或连接故障。",
        "Bash 与文件写入应按配置显式开启。只需要研究网页的部署可以关闭命令执行；需要代码能力的可信环境再开放。最小权限不只保护宿主，也缩小模型的选择空间，让工具调用更稳定。",
        "日志与错误不能泄露宿主真实路径、环境变量或命令中的凭据。错误对模型要足够可行动，对用户要足够可解释，对运维则可在受控日志中保留详细证据。三个受众不应该共享同一段原始异常。",
      ],
      snippetId: "07-path-traversal",
      snippetAfterParagraph: 2,
      sourceBridge: {
        setup:
          "Prompt 已经提醒模型不要越界，但安全结论必须由代码给出。下面的 _reject_path_traversal 在执行前检查哪些路径形态，为什么即使模型坚持传入 ../ 也无法绕过？",
        takeaway:
          "_reject_path_traversal 先统一路径分隔符，再逐段识别 .. 并抛出 PermissionError；它不依赖模型是否遵守文字规则。提示词负责减少误调用，Sandbox 与 security 代码才是可强制的边界。",
      },
    },
    {
      id: "failure-and-recovery",
      title: "前端如何读取已登记的 Artifact",
      eyebrow: "文件交付",
      paragraphs: [
        "present_files 让 Agent 可以生成多个中间版本，再只登记最终报告。前端无需扫描工作目录，也不会把搜索缓存、命令日志或未完成草稿误认为交付物。",
        "页面切换线程时也依赖这个数组重新选择文件：thread_id 决定请求哪个线程的 Artifact 路由，absolutePath 决定 outputs 内的目标。若只保存一个公共下载 URL，线程权限和路径归属会被揉在一起；由后端按 thread_id 再解析文件，可以在每次读取时重新执行所有权检查。",
        "这也解释了为什么 ToolMessage 不能替代 artifacts。ToolMessage 是给模型继续推理和给聊天展示的执行反馈，可能被摘要；artifacts 是结构化线程状态，由 reducer 合并去重，前端可以稳定读取。两个字段在同一个 Command 中更新，是为了让模型和界面同时得知成功，却各自使用适合自己的表示。",
        "Sandbox 可能启动超时、镜像缺失、磁盘写满、后台进程退出或远程连接中断。Provider 应把这些情况转换为类型清楚的异常，工具层再决定能否返回模型重试。把所有故障压成 command failed，会让 Agent 在错误层面反复尝试。",
        "环境丢失后是否重建取决于任务。纯生成任务可能创建新 Sandbox 继续；依赖未持久化文件的任务则必须明确失败或从 Artifact 恢复。自动重建不能假装旧工作区仍存在，否则模型会基于不存在的文件继续推理。",
        "多 worker 部署还要额外审查 provider 的共享语义。固定版本的核心接口没有提供跨 worker 的 Sandbox 所有权租约；如果远程实现会从多个进程执行回收，锁、幂等 release 与孤儿清理策略必须由该 provider 或部署层补齐，不能从抽象接口自动推导。",
        "sales-review.md 不可见时依次检查：ThreadData 是否属于正确用户和线程、provider 是否可用、outputs 文件是否存在、present_files 是否更新 artifacts，以及前端 Artifact API 是否能读取。确认具体失败位置后再决定是否重跑。",
      ],
      highlights: [
        "ToolMessage 是给模型继续推理和给聊天展示的执行反馈，可能被摘要；artifacts 是结构化线程状态，由 reducer 合并去重，前端可以稳定读取。",
      ],
      snippetId: "07-frontend-artifacts",
      snippetAfterParagraph: 1,
      sourceBridge: {
        setup:
          "文件登记后，前端仍要决定从哪里读路径、怎样构造下载地址。查看 artifacts 工具函数，确认它是否扫描 Sandbox、解析聊天文本，还是只消费 ThreadState 的结构化数组。",
        takeaway:
          "前端只遍历 thread.values.artifacts，并用 thread_id 与 absolutePath 构造受控 Artifact API。它既不扫描目录，也不相信 ToolMessage 中的自然语言路径；每次读取都能重新执行线程所有权检查。",
      },
      note: "Sandbox 的目标不是让危险消失，而是把危险动作放进可限制、可观察、可回收的边界。",
    },
    {
      id: "check-understanding",
      title: "本章小结",
      eyebrow: "自测",
      paragraphs: [
        "文件从 uploads 进入线程空间，经 workspace 和 outputs 处理后，由 present_files 登记为 Artifact。下一章将说明长任务、页面断线和进程重启时系统会保留哪些运行事实。",
      ],
      bullets: [
        "sales-review.md 已写进 outputs，为什么前端仍可能看不到它？",
        "Local Sandbox 为什么不能仅凭名称就被理解为容器级隔离？",
        "present_files 为什么只允许 outputs，而不允许直接展示 sales-notes.pdf？",
      ],
    },
  ],
};

export default chapter;
