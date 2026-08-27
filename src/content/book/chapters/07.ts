import type { BookChapter } from "../types";

const chapter: BookChapter = {
  slug: "07",
  title: "Sandbox",
  subtitle: "文件系统、命令执行与安全边界",
  dek: "当模型能运行命令和写文件，Sandbox 就不再是附加功能。它把线程映射到隔离环境，统一路径与工具语义，并把访问控制、生命周期和故障降级留在模型之外。",
  englishTitle: "The Sandbox",
  englishSummary:
    "The sandbox is DeerFlow's execution boundary for files and commands. A provider maps each thread to an isolated environment, middleware acquires and propagates its stable identifier, tools operate on virtual paths, and security checks prevent path traversal and sensitive-host access from becoming prompt-level concerns.",
  diagram: {
    title: "Sandbox 生命周期",
    caption: "线程获得稳定的隔离环境，工具只面对虚拟路径；执行边界由 Provider 落到真实资源。",
    kind: "layers",
    steps: [
      { label: "Acquire", detail: "按线程获取或复用隔离环境" },
      { label: "Virtual path", detail: "向模型暴露稳定工作区语义" },
      { label: "Execute", detail: "校验后运行文件与命令操作" },
      { label: "Release", detail: "结算状态并回收环境资源" },
    ],
  },
  map: ["Thread id", "Sandbox provider", "Virtual workspace", "Files + commands"],
  englishMap: ["Thread id", "Sandbox provider", "Virtual workspace", "Files and commands"],
  snippets: [
    {
      id: "07-sandbox-interface",
      language: "python",
      label: "sandbox/sandbox.py · Sandbox interface",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/sandbox/sandbox.py",
      code: `class Sandbox(ABC):
    """Abstract base class for sandbox environments"""

    _id: str

    def __init__(self, id: str):
        self._id = id

    @property
    def id(self) -> str:
        return self._id

    @abstractmethod
    def execute_command(self, command: str) -> str:`,
    },
    {
      id: "07-lazy-acquire",
      language: "python",
      label: "sandbox/middleware.py · lazy acquisition",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/sandbox/middleware.py",
      code: `def _acquire_sandbox(self, thread_id: str) -> str:
    provider = get_sandbox_provider()
    sandbox_id = provider.acquire(thread_id)
    logger.info(f"Acquiring sandbox {sandbox_id}")
    return sandbox_id`,
    },
    {
      id: "07-sandbox-state",
      language: "python",
      label: "sandbox/middleware.py · state schema",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/sandbox/middleware.py",
      code: `class SandboxMiddlewareState(AgentState):
    """Compatible with the \`ThreadState\` schema."""

    sandbox: NotRequired[SandboxState | None]
    thread_data: NotRequired[ThreadDataState | None]`,
    },
    {
      id: "07-path-traversal",
      language: "python",
      label: "sandbox/tools.py · _reject_path_traversal",
      sourceUrl:
        "https://github.com/bytedance/deer-flow/blob/8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4/backend/packages/harness/deerflow/sandbox/tools.py",
      code: `def _reject_path_traversal(path: str) -> None:
    """Reject paths that contain '..' segments to prevent directory traversal."""
    # Normalise to forward slashes, then check for '..' segments.
    normalised = path.replace("\\\\", "/")
    for segment in normalised.split("/"):
        if segment == "..":
            raise PermissionError("Access denied: path traversal detected")`,
    },
  ],
  sections: [
    {
      id: "provider-boundary",
      title: "Sandbox 是接口，容器只是其中一种实现",
      eyebrow: "抽象",
      paragraphs: [
        "DeerFlow 把边界分成两层：Sandbox 抽象命令和文件操作，SandboxProvider 抽象 acquire、get、release 与 shutdown。开发环境可以使用本地实现，完整部署可以使用 Docker/AIO 或远程提供方。Agent 与工具依赖统一接口，不把容器命令写进业务循环。",
        "Provider 以 thread_id 为主要租用键。相同线程的多个 Run 可以复用工作目录，子 Agent 也能通过共享 SandboxState 访问父任务文件。不同线程则获得不同边界，避免临时文件和命令进程互相污染。",
        "抽象并不消除实现差异。本地模式依赖宿主权限，容器模式需要镜像和挂载，远程模式还要处理网络、租约和启动延迟。配置选择应匹配风险：个人试用可接受本地，面向不可信用户的服务应使用强隔离提供方。",
        "工具层不需要知道当前实现，却必须尊重它的能力声明。某些 provider 支持后台进程、端口映射或异步文件 API，另一些只提供基本命令。统一最小契约，让可选能力显式探测，比假设所有环境等价更可靠。",
      ],
      snippetId: "07-sandbox-interface",
    },
    {
      id: "lazy-lifecycle",
      title: "按需获取，按线程复用",
      eyebrow: "生命周期",
      paragraphs: [
        "SandboxMiddleware 默认 lazy_init。一次纯问答如果从未调用文件或命令工具，就不创建环境，避免为短请求支付容器启动成本。首次真正需要 Sandbox 时，工具或中间件根据 thread_id 获取 sandbox_id，并写回可 checkpoint 的状态。",
        "如果配置关闭 lazy init，中间件在 before_agent 阶段提前获取。这适合确定每次都要访问工作目录、且希望隐藏首次工具延迟的场景。同步和异步路径分别调用 provider.acquire 与 acquire_async，避免阻塞 Gateway 事件循环。",
        "SandboxState 只保存 sandbox_id。Provider 客户端、锁和进程句柄留在服务层，需要时根据 id 查找。这个边界让 LangGraph checkpoint 可序列化，也让新的 worker 能重新连接已有环境，而不是依赖原进程内对象。",
        "生命周期的难点是复用与回收平衡。中间件在 Agent 结束时调用 release，但 release 的实际语义由 provider 决定：本地实现可以保留缓存，AIO 实现可以把容器放回 warm pool，应用关闭时再由 shutdown 统一清理。调用方不应把 release 等同于立即删除工作区。",
      ],
      snippetId: "07-lazy-acquire",
    },
    {
      id: "virtual-paths",
      title: "模型看到虚拟路径，Provider 解析真实位置",
      eyebrow: "文件",
      paragraphs: [
        "Prompt 和工具统一使用工作区路径，例如 /mnt/data 或线程工作目录。模型不应该知道宿主机的绝对路径，也不能通过 ../../ 逃出允许根目录。路径解析发生在 Sandbox 层，先规范化，再验证是否仍位于授权范围。",
        "虚拟路径还让部署可迁移。同一技能可以在本地、Docker 与远程 Sandbox 中使用相同命令，不必把每台机器目录写进 SKILL.md。Provider 负责挂载和映射，Artifact 层负责把内部文件转换成可下载资源。",
        "上传文件进入线程后，中间件把它们放到当前 Sandbox 可见位置，并把稳定路径告诉模型。文件名来自用户，必须处理重复、非法字符和编码；不能直接拼接到 shell 命令。文件工具应使用结构化参数，bash 需要明确引用。",
        "并发写文件时还要考虑锁。Lead Agent 与多个子 Agent 可能共享同一工作目录，单纯依靠最后写入会导致损坏。文件操作锁、分目录约定或原子替换可以把冲突变成可观察行为，而不是偶发的半文件。",
      ],
      snippetId: "07-sandbox-state",
    },
    {
      id: "security-outside-prompt",
      title: "安全规则必须在代码里生效",
      eyebrow: "安全",
      paragraphs: [
        "系统提示可以告诉模型不要读取密钥，但不能把它当作安全边界。模型可能被提示注入，也可能误判路径。DeerFlow 在 Sandbox 工具和 security 模块中验证路径、命令能力和网络目标，即使模型坚持调用也能拒绝。",
        "本地私网、loopback、Docker 内部主机与公共域名的处理也不同。控制平面访问本地 Sandbox 时不应意外继承外部代理；外部请求又要遵循部署的代理策略。网络边界若只靠一条通用环境变量，很容易造成 SSRF 或连接故障。",
        "Bash 与文件写入应按配置显式开启。只需要研究网页的部署可以关闭命令执行；需要代码能力的可信环境再开放。最小权限不只保护宿主，也缩小模型的选择空间，让工具调用更稳定。",
        "日志与错误不能泄露宿主真实路径、环境变量或命令中的凭据。错误对模型要足够可行动，对用户要足够可解释，对运维则可在受控日志中保留详细证据。三个受众不应该共享同一段原始异常。",
      ],
      snippetId: "07-path-traversal",
    },
    {
      id: "failure-and-recovery",
      title: "环境会失败，Run 需要知道失败在哪一层",
      eyebrow: "故障",
      paragraphs: [
        "Sandbox 可能启动超时、镜像缺失、磁盘写满、后台进程退出或远程连接中断。Provider 应把这些情况转换为类型清楚的异常，工具层再决定能否返回模型重试。把所有故障压成 command failed，会让 Agent 在错误层面反复尝试。",
        "环境丢失后是否重建取决于任务。纯生成任务可能创建新 Sandbox 继续；依赖未持久化文件的任务则必须明确失败或从 Artifact 恢复。自动重建不能假装旧工作区仍存在，否则模型会基于不存在的文件继续推理。",
        "多 worker 部署还要额外审查 provider 的共享语义。固定版本的核心接口没有提供跨 worker 的 Sandbox 所有权租约；如果远程实现会从多个进程执行回收，锁、幂等 release 与孤儿清理策略必须由该 provider 或部署层补齐，不能从抽象接口自动推导。",
        "排查时按四层看：Thread 是否持有正确 sandbox_id，Provider 是否能解析该 id，工具参数与虚拟路径是否有效，环境内部命令是否成功。这个顺序把控制面、映射、契约和业务错误分开，避免一开始就进入容器翻日志。",
      ],
      note: "Sandbox 的目标不是让危险消失，而是把危险动作放进可限制、可观察、可回收的边界。",
    },
  ],
};

export default chapter;
