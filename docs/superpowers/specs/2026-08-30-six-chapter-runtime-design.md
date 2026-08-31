# DeerFlow 六章运行机制重构设计

## 结论

全书保持 **6 章**，不再按源码模块拆章：

1. `00` 只建立阅读契约。
2. `01` 只建立最小系统地图。
3. `02` 沿一次 Run 讲清提交、所有权、执行与交付结算。
4. `03` 解释一次 Agent 如何按 Run 装配，以及 Middleware 的顺序为什么是策略语义。
5. `04` 沿能力生命周期解释 Tools、MCP、Skills、Sandbox、Subagent 与 Artifact。
6. `05` 按四类连续性区分 Checkpoint、Summary、Memory、Event 与 Stream。

正文事实只来自 DeerFlow 提交
`a94b2d88973d9b16ca1e562061fbb7e38c957820`。外部框架只用于短对比，不能替代 DeerFlow 源码证据。

## 为什么不再增加章节

用户的目标不是获得一份模块参考手册，而是能在项目交流或面试中讲清 DeerFlow 的设计。章节因此必须回答读者问题，而不是对应目录名。

单独给 Memory、Sandbox、Subagent、Extensions 各写一章，会产生三个问题：

- 同一条 Run 在每章重复开始，调用关系被拆散。
- 读者记住模块名，却说不清这些机制共同解决什么问题。
- 章节数量增加，但 Checkpoint、Summary、Memory、Event、Stream 的边界仍可能混淆。

六章结构把丰富度留在章内，把认知入口限制为五个问题：系统是什么、Run 怎样完成、Agent 怎样装配、能力怎样运行、状态怎样连续。

## 读者与阅读结果

目标读者已了解 Python、API 与 LLM Agent 的基本概念，但未读过 DeerFlow 源码。读完后应能完成三类表达：

- **项目介绍**：一分钟说明 DeerFlow 不是“会调用工具的聊天模型”，而是带运行控制、策略装配、受控执行、交付协议与多种连续性的 Agent 系统。
- **源码讲解**：从 Gateway 的 `start_run` 跟到 worker、Agent graph、工具执行、终态提交，并指出关键状态落在哪里。
- **架构答辩**：解释 Middleware 顺序、Memory 与 Checkpoint 的差别、Sandbox 与 Artifact 的差别、Subagent 的隔离边界，以及失败时系统保留什么。

## 全书统一案例

全书继续使用 `sales-review` 报告任务：

- 输入：已上传并转换为 Markdown 的 `sales-notes.pdf`。
- 任务：读取销售材料，补充外部证据，生成 `/mnt/user-data/outputs/sales-review.md`。
- 交付：调用 `present_files` 登记产物，worker 再验证本次 workspace 变化是否被覆盖并写入 receipt。

案例不是伪造的 DeerFlow CLI。它是教学命令，用于固定每章的输入、当前状态与预期输出。配置相关机制必须写明条件，不能把 Memory、Subagent、摘要或某个 Sandbox provider 写成每次都执行。

## 章节设计

### 00 导读：用五个问题读懂 DeerFlow

唯一问题：怎样读这本书，才不会迷失在源码目录里？

保留：

- 同一个报告任务贯穿全书。
- 源码用于证明行为，固定提交是事实边界。
- 每章先讲问题，再讲代码。

修改：

- 删除“三章”承诺，改为六章。
- 不按 Middleware、Memory 等模块预列目录；只列五个读者问题。
- 明确标准 Gateway 路径是主线，Harness 仍可独立使用。

不得展开：服务端口、调用栈、provider、失败算法。

### 01 最小系统地图：服务边界与四套状态面

唯一问题：DeerFlow 是什么，各层分别负责什么？

正文只建立：

- Web、IM、scheduler、durable MCP notification 等入口最终进入统一 Run 生命周期。
- Gateway 管理请求、运行与外部协议；Harness 装配和执行 Agent；Sandbox 承接受控副作用；持久层保存不同种类的运行事实。
- Thread、Run、ThreadState、RunContext、Artifact 的最小定义。
- RunStore、Checkpoint、RunEventStore、StreamBridge 的第一张地图。

01 只说“它们是什么”，不解释算法。Middleware、Sandbox、Artifact 从完整小节压缩为地图上的预告卡，正式解释分别留给 03、04、02。

### 02 一次 Run：提交、所有权、执行与交付结算

唯一问题：一次请求怎样成为一条有所有权、能取消、能结算的 Run？

固定六阶段：

1. 入口规范化：验证 thread/model/config/context，删除客户端不能声明的内部字段。
2. 历史与 checkpoint 准备：迁移旧历史，准备图输入。
3. durable admission：`create_or_reject` 取得 thread operation、owner、lease；`try_start` 只做 `pending → running`。
4. worker preflight 与装配调用：安装 RunContext、journal、tracing，调用 `assemble_lead_agent`。
5. `agent.astream`：执行模型—工具循环，goal mode 可能发生隐藏 continuation。
6. 交付结算：workspace diff、artifact coverage、delivery receipt、duration checkpoint、terminal status、observer、`publish_end`。

本章必须明确：

- 本地锁不等于 durable admission。
- SSE 观察 Run，不拥有 Agent 生命周期；断开 SSE 不等于取消。
- graph 正常结束不等于 Run success。
- `present_files` 登记路径，不检查文件存在；worker 才验证本次 output 是否被覆盖。
- owner 丢失后，旧 worker 不能继续提交 terminal 状态。

本章只把 Agent 装配、工具调用、checkpoint/event/bridge 当作可展开节点；内部机制留给 03–05。

### 03 Agent 装配：Middleware 的策略顺序

唯一问题：同一套代码为什么能在每次 Run 装配出边界不同的 Agent？

主线：

```text
assistant / run config
  → assemble_lead_agent
  → model + static prompt + state schema
  → authorized tools + deferred schemas + enabled skills
  → ordered middleware
  → create_agent
  → executable graph
```

正文按四层讲 Middleware，不枚举几十个类：

1. **输入与上下文边界**：输入清洗、ThreadData、Sandbox 初始化、动态上下文。
2. **模型边界**：summarization、system message coalescing、length/safety/clarification。
3. **工具边界**：认证、guardrail、Skill policy、error、progress、receipt、audit。
4. **终止边界**：terminal response、goal/预算/循环限制。

核心设计结论：Middleware 是围绕固定 model-tool loop 编译出来的有序策略面，不是“功能插件列表”。列表第一项是更外层 wrapper；`after_model` 方向反转；部分顺序由 Extensions 的语义 placement 和 ordering assertions 保护。

正文举两个顺序例子：

- Receipt 必须包在会短路工具执行的策略外层，才能观察最终结局。
- Progress 与 ToolErrorHandling 的前后关系决定读者看到“失败中的进度”还是被提前吞掉的异常。

侧栏：assembly descriptor/fingerprint、custom agent 路由、non-interactive 排除 clarification、Extension 的 trusted-host 信任级别。

### 04 能力如何运行：Tools、Sandbox 与 Delegation

唯一问题：能力从候选目录进入模型视野后，怎样安全执行并返回可验证结果？

主线不是模块列表，而是能力生命周期：

```text
Available
  → Authorized
  → Visible / Activated
  → Executed
  → Returned
  → Delivered
```

各机制只在进入生命周期时定义：

- Tool：模型可调用的能力单元。
- MCP：Tool 的远程来源和协议，不等于所有 MCP 调用都具有 durable task 语义。
- Skill：程序性上下文，以及激活后收紧工具和 secret 的政策；enabled 不等于 activated。
- Sandbox：工具副作用的执行环境与 per-user/thread 隔离边界。
- Subagent：一种特殊委派工具；新建一次性 Agent graph，选择性继承运行身份和资源，不复制完整父对话，也没有 child checkpoint。
- Artifact：`present_files` 写入 ThreadState 的规范化交付声明。

必须讲清五个 DeerFlow 特点：

1. 工具来源会去重，并在装配时做第一次授权过滤。
2. deferred MCP 先隐藏完整 schema，`tool_search` 按需晋升；catalog hash 防止旧晋升跨目录生效。
3. SkillToolPolicy 同时约束模型可见 schema、真实工具执行和 `tool_search` 返回，防止只做 prompt 级权限。
4. Sandbox lazy initialization 产生的状态必须通过 `Command(update={"sandbox": ...})` 回写；稳定身份与挂载契约提供连续性，`release` 不等于所有 provider 都销毁环境。
5. Subagent 是否值得创建取决于独立性、并行收益与协调成本；它不是“多开一个可恢复 Thread”。

Artifact 在 04 只讲“怎样登记”；Run 是否成功、receipt 怎样提交仍属于 02。

### 05 连续性：继续执行、继续对话、重连与审计

唯一问题：刷新、崩溃、上下文增长和跨 Thread 之后，系统分别依靠什么继续？

正文按四类连续性组织：

| 连续性   | 核心对象                          | 回答的问题                                           |
| -------- | --------------------------------- | ---------------------------------------------------- |
| 继续执行 | ThreadState + Checkpoint          | 图状态精确停在哪里，怎样恢复或回放                   |
| 继续对话 | DurableContext + Summary + Memory | 同一 Thread 怎样压缩，跨 Thread 怎样保留筛选后的语义 |
| 断线重连 | StreamBridge + durable reload     | 当前订阅者怎样续接；replay 有缺口时怎样重建          |
| 事后追溯 | RunEventStore + RunJournal        | 已发生过什么，交付与错误怎样审计                     |

必须讲清的边界：

- ThreadState 不是普通 dict；reducers 保护 sandbox identity、artifact 去重、delegation terminal state、skill refs 等不变量。
- Checkpoint 是 ThreadState 的可恢复版本；full/delta 模式有非对称兼容，读取必须经过 materialization choke point。
- rollback 恢复图状态和 pending writes，不能撤销外部副作用。
- DynamicContext 的 Memory 召回在 `before_agent` 冻结，不在每次 model call 重读；日期跨日可以更新。
- Summary 是同一 Thread 的压缩上下文；Memory 是跨 Thread 选择后的用户/Agent 事实。summary 成功后才替换旧消息，pre-summary memory capture 在替换前发生。
- DeerMem 的普通写入可在队列满时降级并在后续重试；进程内队列不是强 durable 日志。
- StreamBridge 只提供有限 replay；发现 gap 后，前端必须重新读取 durable state，而不是假装补齐丢失事件。

Extensions 不独立成章。其 middleware placement 放 03；Skill/MCP/Extension 信任级别对比放 04；lifecycle observer 和失败语义在 02/05 的侧栏收束。

## 外部框架对比规则

每个对比最多一张短卡，只回答“上游抽象是什么，DeerFlow 在固定提交里增加了什么约束”。

- **LangChain Middleware**：上游提供 Agent graph hooks；DeerFlow 的重点是具体顺序、策略组合、双层授权和 extension placement。
- **LangGraph Persistence**：上游提供 thread checkpoint 与 Store；DeerFlow 另外区分 RunStore、RunEventStore、StreamBridge 和交付 receipt。
- **OpenAI Agents SDK**：DeerFlow `task` 更接近 manager 保留控制的 agents-as-tools，而不是 specialist 接管后续对话的 handoff。
- **AutoGen Memory**：上游展示 pluggable memory/context update；DeerFlow 需要进一步区分 frozen recall、summary、write queue、authority role 与 failure policy。

不能写“只有 DeerFlow 才有”。应写“DeerFlow 在这个实现中选择……”“固定提交额外施加……”。

## 语言与页面规则

1. 每章开头先给一句结论和本章唯一问题。
2. 每节按“输入—动作—输出—失败边界”组织。
3. 标题描述设计问题或状态变化，不使用纯模块名清单。
4. 示例写“本例”；源码行为写确定句；配置分支写“当……时”。
5. 每个概念只在一章正式定义，其他章用链接或一句回指。
6. 主文不列 provider、class 或事件大全；实现变体进入侧栏。
7. 图只画一个关系：顺序、层次、生命周期或对比。避免大而全。
8. 每章结尾给两种收束：90 秒项目表达，以及三条常见误解。
9. 中英文内容保持语义对齐；英文版可以压缩，不另造技术事实。
10. 所有 GitHub 源码链接锁定完整 commit，不指向会漂移的分支。

## 文件范围

- 重写：`src/content/book/chapters/00.ts`、`01.ts`、`02.ts`。
- 新增：`src/content/book/chapters/03.ts`、`04.ts`、`05.ts`。
- 扩充：`src/content/book/chapters/source-excerpts.ts`。
- 注册：`src/content/book/chapters/index.ts`。
- 必要时扩展：`src/content/book/types.ts`、`src/components/book/section-visual.tsx`。
- 更新内容契约：`tests/unit/book-content.test.ts`、`tests/source/book-source.test.ts`、`tests/e2e/book.spec.ts`。

不修改 DeerFlow 源码，不改变站点的视觉语言，不引入新依赖。

## 验收标准

- 全书恰好 6 章；每章能用一句话说出唯一问题。
- 02 的控制链从 `start_run` 连续到 terminal + END，所有权与交付语义没有降级为旁注。
- 03 能解释至少两个 Middleware 顺序为何不可交换，并区分装配时过滤与执行时 guardrail。
- 04 沿一条能力生命周期串起 Tool/MCP/Skill/Sandbox/Subagent/Artifact，不把它们写成六个并列产品功能。
- 05 用四类连续性明确区分 RunRecord、ThreadState、Checkpoint、Summary、Memory、RunEventStore、StreamBridge。
- 不出现“Memory 每次模型调用前重读”“release 必然销毁 sandbox”“Subagent 是 child thread”“present_files 保证文件存在”“SSE 断开即取消”等错误。
- 关键结论都能在固定提交找到代码摘录或精确链接。
- 官方框架对比只引用官方文档，且不夸大独特性。
- 内容测试、源码摘录测试、类型检查、格式检查、生产构建和 E2E 通过。
- 桌面与移动端检查六章目录、流程图、代码卡、对比表和章节导航，无溢出或断裂。
