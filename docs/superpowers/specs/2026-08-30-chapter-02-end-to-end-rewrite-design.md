# 第三章端到端执行链重写设计

## 目标

把 `02 · 一次任务的完整执行` 从“运行时机制百科”重写成一条可以连续跟读、可以回到源码验证、也可以用于故障定位的执行链。

正文以 DeerFlow 提交 `a94b2d88973d9b16ca1e562061fbb7e38c957820` 为唯一事实基线。章节只陈述该提交能直接证明的行为；配置相关、条件触发和部署差异必须在句内写明，不能把可选路径写成必经步骤。

## 已确认的方案

采用“双遍叙事”：

1. 第一遍只走控制流，从浏览器提交一路到 worker 发送结束信号。
2. 第二遍比较同一条 Run 在管理、图状态、可查询事件和实时事件四个平面留下的数据。

这能解决当前章节的主要结构问题：`agent.astream` 到 `present_files` 之间被 Middleware、Memory、OpenViking、Sub-agent、Sandbox 等七个专题连续打断，读者无法保持当前调用栈。

## 案例契约

全章继续使用 `sales-review` 报告任务，但在开头明确运行前提：

- 用户已经完成 `sales-notes.pdf` 上传。
- 本例显式假定 `uploads.auto_convert_documents` 已启用、转换成功且不存在同名冲突。真实调用应读取上传响应中的 `markdown_virtual_path`；本例该值为 `/mnt/user-data/uploads/sales-notes.md`。
- 目标文件为 `/mnt/user-data/outputs/sales-review.md`。
- Sandbox、搜索、写文件和 `present_files` 是本章教学链路约定经过的路径。
- Memory、摘要、OpenViking 和 Sub-agent 只作为条件分支说明，不假定它们在每次报告任务中都会触发。

选择转换后的 Markdown 是源码约束：`read_file` 只支持 UTF-8 文本，直接读取 PDF 会返回二进制文件错误；文档自动转换的安全默认值为关闭，因此该前提不能省略。

## 第一遍：控制流

### 1. 限定本次执行

首屏只回答三个问题：从哪里开始、到什么结果结束、哪些能力是本例前提。总览图使用阶段名称，不再把嵌套调用压成七个平级步骤。

### 2. `thread.submit` 提交图输入与运行选项

区分三类数据：

- 上传动作已经完成；本次提交只携带附件 metadata 和路径信息。
- `messages` 表达图输入与任务目标。
- `config`、`context` 和派生开关决定本次 Run 的装配方式。

章节不把教学命令描述成真实 CLI，也不暗示 PDF 二进制进入模型消息。

### 3. Gateway 受理 Run 并启动 worker

沿 `stream_run → start_run → create_or_reject → asyncio.create_task` 展开：

- `create_or_reject` 建立可查询、可取消的 `RunRecord`。
- 配置 `RunStore` 时，记录先持久化再注册到本地；未配置时只有进程内记录。因此正文使用“受理记录”，不无条件写成 “durable admission”。
- 若命中相同的 idempotency key，`create_or_reject` 会复用已有 `RunRecord`；`start_run` 此时直接返回，不再创建新的 worker。
- `record.task` 绑定后台 worker，`start_run` 随后返回，不等待 Run 完成。
- SSE 只消费同一条 Run 的 `StreamBridge` 事件，不拥有 Agent 生命周期。

### 4. `run_agent` 从 Gateway 进入 Harness

`run_after_metadata` 调用 `run_agent` 是 Gateway 管理层与 Harness 执行层的边界。正文交代 `RunRecord`、规范化图输入、运行配置、`RunContext` 与 `StreamBridge` 分别提供什么，不把 `run_agent` 简化成一次模型调用。

### 5. Agent factory 构建可执行图

严格按源码嵌套顺序书写：

```text
run_agent
  └─ agent_factory(initial_runnable_config)
       └─ assemble_lead_agent
            ├─ _get_runtime_config
            ├─ 解析模型、工具、Middleware、提示词与 state schema
            └─ create_agent
```

`_get_runtime_config` 属于默认 Agent factory 内部，不写成 worker 在调用 factory 前执行。worker 负责安装运行上下文、构造初始 `RunnableConfig`、绑定 checkpointer/store，再运行返回的图。

### 6. `agent.astream` 驱动模型与工具循环

先连续讲完一次真实闭环：

```text
模型读取状态
  → 提出 tool call
  → Middleware 可修改、拒绝、执行或记录调用
  → 工具返回 ToolMessage / Command.update
  → 新状态进入下一轮模型调用
```

本例的证据链为：

1. 第一次需要文件系统的工具调用会按当前 Agent state 执行 Sandbox lazy initialization；provider 可能创建新环境，也可能复用上传阶段已经取得的环境。
2. `read_file` 读取转换后的 `sales-notes.md`。
3. 搜索工具补充外部证据，结果作为工具消息回到图状态。
4. 写文件工具生成 `outputs/sales-review.md`。
5. `present_files` 规范化 outputs 路径，并通过 `Command.update` 登记 `artifacts`。

`present_files` 只证明路径通过 outputs 边界校验并进入状态；它本身不检查文件是否存在。正文必须区分“文件系统已有字节”“图状态已登记路径”“worker 已完成交付校验”三个时刻。

### 7. worker 校验交付并完成 Run

本例的一次可见 `agent.astream` 结束后，worker 先检查是否需要继续执行。普通 Run 直接进入结算；goal mode 可能通过 `_prepare_goal_continuation_input` 生成隐藏续跑输入，并再次调用同一个 `_stream_once`。只有续跑条件不成立、运行被取消或模型失败后，worker 才进入终态分支。

正常结算路径包括：

- 比较 Run 前后的 workspace snapshot，得到本次新增或修改的 output 路径；若快照不可用或比较失败，结果为空，正文不得声称检测必然成功。
- 标准 Gateway 总会安装 `RunEventStore`，并从 `RunJournal` 取得由 `present_files` 产生的登记记录；worker 同时保留 `event_store is None` 的兼容路径。
- 判断至少一个本次 output 是否被已登记路径覆盖。
- 先形成 success/error/interrupted 候选状态，并通过 `set_status_if_not_cancelled` 处理取消竞争。
- 标准 Gateway 中，flush journal 并幂等写入 `run.delivery` receipt；若本次产生了 output、候选状态为 success，但 receipt 无法写入，状态降级为 error。receipt 是否跨重启保留取决于 EventStore backend。
- 写入 completion progress；成功 Run 随后写 duration checkpoint。
- 提交 Run 终态和 completion convenience fields，再更新 thread 状态、执行完成回调与 extension task-stop observer、清理 finalizing barrier，最后 `bridge.publish_end`。

因此流程图最后一个阶段命名为“Settlement”，结果为“终态写入 + END”，不把 `RunStatus.success` 画成无条件、唯一的末端节点；这些数据能否跨重启保留取决于各 backend。

## 第二遍：四种运行数据

使用一张对照表，不再伪装成结算后的时间步骤：

| 数据平面        | 保存内容                                    | 主要写入时机               | 持久性边界                                                  | 主要用途                   |
| --------------- | ------------------------------------------- | -------------------------- | ----------------------------------------------------------- | -------------------------- |
| `RunRecord`     | run_id、状态、取消、owner、错误、完成信息   | 受理、启动、结算           | 取决于是否配置 `RunStore`                                   | 管理、查询、并发与取消     |
| Checkpoint      | messages、artifacts、todos 等图状态         | 图节点边界                 | 取决于 checkpointer backend                                 | 继续执行、回放与恢复图状态 |
| `RunEventStore` | 消息、工具、进度、错误、delivery 等有序事件 | Run 全生命周期             | 标准 Gateway 总会安装；memory / DB / JSONL 的跨重启能力不同 | 历史查询、审计与 receipt   |
| `StreamBridge`  | 面向 SSE 的实时事件与 END                   | worker 产生 chunk 和收尾时 | memory / Redis 的跨进程与保留边界不同                       | 实时显示与短期断线续传     |

刷新恢复不能被写成四类数据都必然持久。正文必须说明实际恢复能力由所选 backend 决定。

## 条件机制的处理

当前独立专题不再夹在控制流中：

- Middleware 顺序：保留一张短注，只解释“模型提出调用，Middleware 可以改变、拒绝或记录执行”，不声称模型始终拥有最终调用权。
- Summarization：一句条件说明，只有达到触发条件时才在 `before_model` 压缩早期消息。
- Memory recall：纠正为 `DynamicContextMiddleware.before_agent` 的注入路径，不写成每次模型调用前都重新召回。
- Memory capture：说明 `after_agent` 不再触发新的模型或工具轮次；异步执行会等待 backend 的 `aadd`，是否只入队、是否增加延迟由 Memory backend 决定。
- OpenViking：只作为 Memory backend 的配置注释。
- Sub-agent：合并为“触发条件—隔离输入—结果返回”一张卡；强调它共享选定的运行资源，但不会复制完整主对话，也不会递归获得 `task` 工具。

这些内容如果无法在两段或一张卡内说清，就从第三章正文移出，不以“回到主线”等元叙事维持阅读顺序。

## 语言风格

采用以下统一规则：

1. 标题使用“调用 → 直接结果”，并复用总览中的阶段名。
2. 每节首句先给结论，随后按“输入—动作—输出—失败边界”展开。
3. 代码摘录紧跟它证明的结论；示例推演明确写成“本例”。
4. 所有条件落在句内：使用“当……时”“若配置……”“仅在……后”。
5. 术语固定：`RunRecord` 是运行记录，`ThreadState` 是图状态，`artifacts` 是登记路径，receipt 是 worker 写入 EventStore 的交付记录。
6. 删除大量“主链、挂在、回到、真正、只是、当然、事实”等导航或强调词。
7. 避免拟人、口号和稻草人式纠偏；直接说明约束、条件和代价。
8. 图负责顺序与位置，正文负责状态变化、触发条件和失败边界。
9. 全章只保留一个结尾，用“症状 → 检查点”排障映射收束，不第三次复述调用栈。

## 页面与代码改动范围

- `src/content/book/chapters/02.ts`：重写章节元数据、目录、正文和核心调用栈。
- `src/content/book/chapters/source-excerpts.ts`：补充或替换能证明上传转换、Sandbox 初始化、delivery receipt 和终态写入的固定摘录。
- `src/components/book/section-visual.tsx`：把硬编码的七步流程改为真实的阶段/嵌套关系，修正 Memory 与 Settlement 文案。
- `tests/unit/book-content.test.ts`：更新内容契约，增加源码事实与条件语句断言。
- `tests/e2e/book.spec.ts`：更新流程节点数量和终点断言，验证新目录、调用栈与四类数据表。

不修改 DeerFlow 主仓库，不升级源码基线，不重写第 00/01 章。若第三章为解释 PDF 转换而引用前章案例，只在本章声明本次运行前提。

## 验收标准

- 第一遍从 `thread.submit` 到 `bridge.publish_end` 连续可读，中间不插入超过两段的条件专题。
- 正文不再出现“七个核心调用”与“9 个真实调用点”的矛盾。
- 调用层级准确表达 `agent_factory → assemble_lead_agent → _get_runtime_config → create_agent`。
- 不再声称 `read_file` 可以直接读取 PDF。
- 不再无条件声称 Run admission、EventStore、Checkpoint 或 StreamBridge 一定持久化。
- 不再把 `present_files` 写成文件存在性检查，也不把其成功等同于 Run 成功。
- 结算覆盖 output detection、delivery verification、receipt write、completion progress、duration checkpoint、terminal status、observer/finalizing cleanup 与 `publish_end`。
- Memory recall 的 hook 时机和 Sub-agent 的状态边界与固定提交源码一致。
- 全部源码摘录仍链接到 `a94b2d8` 固定提交。
- 单元测试、类型检查、E2E、生产构建通过。
- 桌面和移动端浏览器检查目录层级、代码卡、流程图、四类数据图与结尾排障表，无溢出、断裂或错误定位。

## 外部写作参考

结构只借鉴公开技术文档的组织方式，不借用其技术内容：

- Envoy “Life of a Request”：先限定配置，再给完整 overview，最后按同一编号展开。
- React “Render and Commit”：用少量稳定阶段建立首屏心智模型。
- LangGraph “Thinking in LangGraph”：用一个案例贯穿 state、node、tool 与 error strategy。
- Temporal “Workflow Execution”：先定义相邻概念，再说明 durability 与 recovery 的边界。

DeerFlow 的具体行为、术语和代码顺序全部来自固定源码提交。
