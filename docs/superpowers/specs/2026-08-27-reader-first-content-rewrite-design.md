# DeerFlow Book 读者优先内容重写设计

## 结论

保留现有独立站点、视觉系统、代码卡片和八章路由，重写中文正文。全书不再按模块目录依次介绍，而是用同一个真实任务贯穿：用户上传一份资料，要求 DeerFlow 补充调研、完成分析并生成可下载报告。每章沿这次任务的真实控制流继续向下追，使普通工程师能够从可观察现象进入源码，再建立完整心智模型。

内容固定到 DeerFlow commit `8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4`。所有行为描述必须能由该版本源码、测试或配置契约直接支持；不能把请求模型中的兼容字段、预留配置或未来计划写成已实现能力。

## 读者与阅读结果

### 目标读者

- 知道模型、API、前端和后端的大致含义。
- 可以阅读短代码片段，但不了解 LangGraph、SSE、中间件或 Agent runtime。
- 容易被大量类名和目录结构打断，需要先知道“这一层解决什么问题”。
- 希望读完后能解释 DeerFlow，而不是只记住名词。

### 读完以后应能做到

1. 不看文章，画出一次 Run 从浏览器到最终 Artifact 的主链路。
2. 区分 Thread、Run、ThreadState、Checkpoint、RunRecord、事件和 Artifact 保存的事实。
3. 用具体例子解释 Tool、Skill、MCP Tool 和 Sub-agent 的职责与选择标准。
4. 解释模型—工具循环怎样继续、怎样停止，以及中间件为什么会改变行为。
5. 面对“页面一直运行”“消息看不见”“重启后仍显示 running”等现象，知道先检查哪一层。
6. 准确说出固定版本没有提供的能力，包括 enqueue、Redis StreamBridge 和跨 worker task takeover。

## 当前内容的问题

现有文章的事实基础已经较好，但教学结构仍有四个问题。

### 先出现术语，后出现问题

章节按 Gateway、Lead Agent、Context、Tools、Sub-agent、Sandbox 等模块展开。读者尚未看到一次任务发生了什么，就必须同时记住大量组件。

### 代码只是证据，没有成为推理过程

源码卡片能够证明类或函数存在，却很少说明调用前有什么数据、执行后改变了什么、下一步是谁读取这些变化。读者看见真实代码，仍无法复述控制流。

### 缺少状态快照

文章经常说“进入状态”“发布事件”“保存上下文”，但没有把同一个任务在不同边界的数据形状并排展示。ThreadState、RunRecord、Checkpoint 和事件因此容易被理解成同一份聊天记录的不同名字。

### 缺少反事实与故障现场

模块职责多以肯定句描述，没有回答“如果没有这一层会怎样”以及“这一层失败时用户会看到什么”。这使设计取舍显得像功能清单。

## 叙事方案

### 贯穿案例

全书使用同一个任务：

> 用户上传 `sales-notes.pdf`，要求 DeerFlow 结合公开资料分析销售下滑原因，并生成 `/mnt/user-data/outputs/sales-review.md` 供下载。

这是教学用的输入，不声称仓库自带该文件。它能自然触发：

- 前端上传文件并提交 HumanMessage；
- Gateway 创建 Thread 关联的 Run；
- UploadsMiddleware 注入文件路径和提纲；
- Lead Agent 选择搜索、读取和写文件工具；
- 复杂调研可委派 Sub-agent；
- Sandbox 保存工作文件和输出；
- `present_files` 把输出路径写入 `ThreadState.artifacts`；
- StreamBridge 向前端推送进度；
- Checkpoint、RunStore 和 RunEventStore 分别留下状态、管理记录和事件证据。

每章只展开本章需要的部分，不在第一章一次解释完所有模块。

### 讲解顺序

采用“现象 → 最小结论 → 真实调用链 → 状态变化 → 源码 → 设计原因 → 能力边界”的顺序。

例如解释 `present_files` 时，先从“报告已经写入磁盘，为什么界面还看不到”开始，再展示工具如何验证 outputs 路径、返回 `Command(update={artifacts: ...})`，最后解释文件存在与 Artifact 已登记是两个事实。

## 八章设计

### 第 1 章：一个聊天模型为什么还不够

核心问题：模型已经会生成文字，为什么还需要 DeerFlow？

- 从上传资料并生成报告的任务开始。
- 对比一次模型调用与长时 Agent 任务。
- 给出四层最小地图：Gateway、Agent、Runtime、Sandbox/Artifacts。
- 解释 Harness 的定义：把模型判断包进执行、状态、观察和安全边界。
- 本章只引入 Thread、Run、Artifact 三个外部对象，不展开内部实现。
- 反事实：直接在 HTTP handler 中 await 一个模型循环会失去什么。

读完能回答：DeerFlow 的价值来自模型本身，还是模型周围的运行边界？

### 第 2 章：一条消息如何变成一次 Run

核心问题：点击发送后，服务端按什么顺序开始工作？

- 从前端 `useStream` 的 `thread.submit()` 开始。
- 跟踪 `RunCreateRequest`、`start_run()`、`RunManager.create_or_reject()` 和 `asyncio.create_task(run_agent(...))`。
- 展示创建前后的最小数据快照：HumanMessage、RunRecord、RunnableConfig。
- 解释为什么必须先登记 Run，再启动后台 task。
- 对比 `/runs`、`/runs/stream` 和 `/runs/wait` 的消费方式。
- 明确 reject、interrupt、rollback 已实现；enqueue、checkpoint、delay、on-completion 兼容字段未接入执行。

读完能回答：HTTP 请求、Run 资源和真正执行 Agent 的 task 是不是同一个东西？

### 第 3 章：Lead Agent 如何一步步把事情做完

核心问题：模型说“我要读文件”以后，系统怎样回到模型继续思考？

- 展示 `make_lead_agent()` 如何解析模型、工具、系统提示、中间件和 `ThreadState`。
- 用一轮具体消息变化说明 HumanMessage → AIMessage(tool call) → ToolMessage → AIMessage(final)。
- 解释 `create_agent` 提供的循环，而 DeerFlow 负责装配循环所需的能力。
- 把中间件写成有顺序的控制边界，不按类名逐个罗列。
- 解释正常停止、递归限制、循环检测、澄清中断和错误停止。
- 反事实：工具异常若直接冒泡，为什么会让整个 Run 失败；ToolErrorHandlingMiddleware 如何把异常变成模型可见结果。

读完能回答：决定下一步的是模型，决定还能不能继续的是谁？

### 第 4 章：模型每一轮究竟看见了什么

核心问题：数据库里的聊天历史，是否等于发给模型的消息？

- 并排展示静态 system prompt、HumanMessage、动态日期/记忆提醒、上传文件上下文、工具 schema 和摘要消息的来源。
- 准确解释 DynamicContextMiddleware 在 `before_agent` 首次注入、同日不变、跨日更新时间。
- 解释 UploadsMiddleware、工具绑定和 runtime config 是独立路径，不属于 DynamicContextMiddleware。
- 展示摘要触发前后消息快照，以及技能读取结果为何需要保真。
- 展示工具输出预算怎样把大结果移到文件，只让模型看到摘要和路径。
- 对比线程历史、摘要和长期记忆；说明记忆通过异步去抖队列尽力更新，进程退出前可能尚未落盘。

读完能回答：调试模型行为时，为什么不能只查看 Thread 历史？

### 第 5 章：Tool、Skill 和 MCP 到底有什么区别

核心问题：同样是“让 Agent 会做事”，为什么要有三套机制？

- 用报告任务分别举例：`read_file` 是 Tool，报告写作流程是 Skill，远端搜索服务可以提供 MCP Tool。
- Tool 讲输入 schema、执行函数、ToolMessage 和错误转换。
- Skill 讲 frontmatter、`SKILL.md`、按需读取和 `allowed-tools` 策略。
- MCP 讲配置、缓存和工具对象，不把协议本身写成技能。
- 解释 deferred tool discovery：系统提示只暴露名称，`tool_search` 返回完整 schema，并把 promotion 写入 ThreadState。
- 给出选择表：原子动作选 Tool，可复用方法选 Skill，外部能力协议选 MCP，独立上下文工作选 Sub-agent。

读完能回答：新增“制作销售复盘报告”时，什么时候写 Skill，什么时候新增 Tool？

### 第 6 章：什么时候该交给 Sub-agent

核心问题：Sub-agent 是第二个完整 DeerFlow，还是一个受限的局部执行者？

- 从“并行调查市场、产品和渠道因素”开始。
- 跟踪 `task` tool 如何选择配置、继承模型/工具组限制并创建 `SubagentExecutor`。
- 展示子 Agent 的初始消息只有 system/skill 内容和局部任务，不复制父线程历史。
- 说明它可以继承 SandboxState、ThreadData 和 thread_id，因此能访问同一任务文件边界。
- 说明子 Agent 不获得 `task` tool，避免递归嵌套；取消在流迭代边界合作完成，长工具调用不会被瞬间强杀。
- 展示 task_started、task_running、task_completed 事件和最终字符串结果如何回到父 Agent。
- 反事实：把整段父对话复制给每个 Sub-agent 会带来什么上下文和协调成本。

读完能回答：Sub-agent 隔离了什么，又共享了什么？

### 第 7 章：报告文件如何走到用户面前

核心问题：文件已经写成功，为什么还必须调用 `present_files`？

- 解释 ThreadData 的 workspace、uploads、outputs 三个目录。
- 展示 `/mnt/user-data/...` 虚拟路径如何映射到当前用户和线程的真实目录。
- 解释 Sandbox 是接口，Local 与 AIO 是 Provider；本地模式不等于容器隔离。
- 跟踪 read/write/bash 工具的按需 Sandbox 获取、路径验证和执行。
- 展示 `present_files` 只接受 outputs 内文件，并通过 reducer 更新 artifacts。
- 跟踪前端从 `thread.values.artifacts` 到预览/下载接口。
- 说明 HTML、XHTML 和 SVG 会强制下载以降低同源脚本风险。

读完能回答：磁盘文件、虚拟路径和 Artifact 为什么不能合并成一个概念？

### 第 8 章：任务跑十分钟后，系统如何知道发生了什么

核心问题：页面显示 running，但当前进程已经没有 task，应当相信哪份记录？

- 用同一 Run 对比四份事实：Checkpoint、RunRecord、RunEventStore、StreamBridge。
- 解释 Checkpoint 保存图状态，RunRecord 保存管理状态，RunEventStore 保存可查询事件，StreamBridge 服务实时连接。
- 解释 Last-Event-ID、内存保留窗口、heartbeat 和 end sentinel。
- 明确 MemoryStreamBridge 找不到旧游标时只告警并从最早保留事件继续，不发送 gap 事件。
- 解释 cancel/rollback、pre-run checkpoint snapshot 和 finally 结算顺序。
- 解释 SQLite Gateway 启动时的 `reconcile_orphaned_inflight_runs`，并区分“把孤儿 Run 标为 error”和“恢复/接管执行”。
- 给出按现象分类的排查表，覆盖状态卡住、消息缺失、重复消息、文件不可见和跨 worker 取消失败。

读完能回答：持久化为什么仍然不等于高可用执行？

## 每章统一写作单元

统一的是读者获得信息的顺序，不是段落数量。

1. **现场**：用 100–200 字描述当前任务发生了什么。
2. **先给答案**：三句话以内给出本章最小心智模型。
3. **流程图**：只画本章主关系，不把全系统缩成一张图。
4. **走一遍**：按调用顺序解释 3–6 个关键步骤。
5. **状态快照**：至少展示一次调用前/调用后的数据形状。
6. **源码证据**：4–5 个完整、连续、可在固定 commit 中匹配的片段。
7. **代码解读**：代码后必须解释输入、输出、下一位消费者和异常路径。
8. **如果没有它**：用反事实说明该设计存在的原因。
9. **固定版本边界**：区分已实现、条件实现、兼容字段和未实现。
10. **检查理解**：用三个可直接回答的问题结束，不使用空泛总结。

## 表达规则

- 第一次出现术语时先用一句普通语言定义，再给真实类名或字段名。
- 只在第一次使用类比：Thread 是项目文件夹，Run 是一次工作，Checkpoint 是存档，事件流是现场解说，Artifact 是交付文件。后文使用真实术语。
- 一个段落只承担一个推理动作；超过四行时优先拆成步骤、对比或状态快照。
- 不用“强大、灵活、完备、企业级”等不可验证形容词。
- 不说“支持某能力”而不说明触发条件、后端要求和失败结果。
- 代码前提出问题，代码后给答案；不放没有被正文解释的装饰性片段。
- 解释源码时优先写变量如何变化，而不是复述函数名。
- 每个章节必须至少出现一个具体失败现场。

## 源码研究与事实约束

### 固定研究范围

- Frontend：`frontend/src/core/threads/hooks.ts`、API client、Artifact 状态消费。
- Gateway：`thread_runs.py`、`services.py`、`deps.py`、uploads/artifacts routers。
- Agent：`lead_agent/agent.py`、prompt、ThreadState 和关键 middleware。
- Capability：tools、skills、MCP deferred search、subagents、sandbox。
- Runtime：RunManager、worker、RunJournal、RunStore、RunEventStore、StreamBridge、checkpointer。

### 事实分级

| 级别     | 允许写法                         | 证据要求                         |
| -------- | -------------------------------- | -------------------------------- |
| 已实现   | “会”“执行”“写入”                 | 固定 commit 的实际调用路径或测试 |
| 条件实现 | “当配置为……时”                   | 配置判断和对应实现同时存在       |
| 兼容字段 | “请求模型可以接收，但当前未消费” | schema 中存在，执行路径中不存在  |
| 预留能力 | “配置已预留，工厂会报未实现”     | 明确的异常或未实现分支           |
| 设计推论 | “因此可以推断……”                 | 明确标注为推论，不伪装成源码事实 |

代码卡片继续链接固定 GitHub commit。验证脚本应把片段按行去除展示缩进后，与 `git show 8fca56c:<path>` 的连续内容匹配。

## 站点与数据结构边界

- 不修改 DeerFlow 源码仓库。
- 不改变现有八章 URL、目录导航、主题、响应式布局和页面切换动画。
- 沿用现有 `BookChapter`、`BookSection`、`BookDiagram` 与 `BookSnippet` 数据模型，除非正文表达确实无法落入这些结构。
- 英文页面保持概要性质，中文正文是本轮重写范围；英文概要只同步纠正重大事实，不扩写为完整英文书。
- 现有图形组件继续使用，但图文内容要随新叙事重画；不增加为装饰而存在的插图。

## 验收标准

### 内容

- 八章都使用同一个贯穿案例，并清楚标明教学示例与仓库事实的边界。
- 每章中文正文不少于 2,500 个汉字；建议范围 3,500–5,500 个汉字，以讲清控制流为准，不为字数重复。
- 每章包含 4–5 个源码片段、至少一个状态快照、一个反事实和一个失败现场。
- 每个源码片段都被正文解释其输入、输出、下一位消费者或异常路径。
- 第 2、4、6、8 章必须显式写出固定版本的能力限制。

### 正确性

- 所有片段匹配 commit `8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4`。
- 自动测试防止把 enqueue、Redis StreamBridge、gap event、checkpoint request fields、跨 worker takeover 等写成现有能力。
- 内容评审至少检查一遍八章调用链是否前后连贯，并抽查所有行为断言的源码依据。

### 可读性

- 读者无需提前知道 LangGraph、SSE 或 middleware 即可进入第一章。
- 每章开头 30 秒内能知道本章解决的问题和结论。
- 标题能表达结论或问题，不使用只有作者知道含义的抽象名词。
- 任何连续三段都不能只描述概念而没有例子、状态或代码支撑。

### 工程验证

- `npm run format`
- `npm run typecheck`
- `npm run test`
- `npm run build`
- `npm run test:e2e`
- 390px 移动端无横向溢出，代码和状态快照可阅读。
- 桌面端代码固定、章节跳转、主题切换和页面动画行为不回归。

## 不在本轮范围

- 不增加新的产品功能、搜索、评论、登录或内容管理后台。
- 不升级 DeerFlow commit，也不追随其 `main` 分支的后续变化。
- 不把文章改成安装部署教程或 API 参考大全。
- 不承诺完整覆盖 DeerFlow 的每个中间件、IM 渠道、配置项和社区 Tool。
- 不为了达到篇幅目标重复解释同一概念。
