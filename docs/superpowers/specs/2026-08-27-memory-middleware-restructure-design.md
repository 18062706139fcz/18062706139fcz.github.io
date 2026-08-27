# DeerFlow Book：Memory / Middleware 重点改版设计

## 问题

当前版本把 Middleware 放在 Lead Agent 一章里顺带解释，把 Memory 放在 Context 一章里顺带解释。读者能看到名词，却无法回答三个关键问题：一次运行为什么会被中间件改变、长期记忆何时读写、切换到 OpenViking 后哪些能力变了。更严重的是，全书代码基线仍停在 `8fca56c…`，而 DeerFlow 当前 `main` 已到 `a94b2d8…`，Memory 与 Middleware 都已经明显演进。

## 已核对的当前事实

- DeerFlow 的完整 Lead Agent 中间件不是固定“九个模块”。基础运行中间件与 Lead 专属中间件分两段组装；可选项、配置式扩展和 extension contribution 会让实际链长度变化。
- 中间件注册顺序会影响 `before_*`、`after_*` 和 `wrap_*` 的实际执行顺序；尤其 `after_model` 逆序执行，末尾的 Safety / Clarification 等组件有明确位置约束。
- `MemoryMiddleware` 负责在 Agent 完成后把原始消息交给后端；后端再过滤、抽取或持久化。记忆读取则由 `DynamicContextMiddleware` 在运行入口注入，两条路径不能混成“一个 Memory 模块”。
- DeerMem 仍是默认后端。OpenViking 已是官方可选远程后端，使用 `langchain-openviking`，当前自动记忆只支持 `memory.mode: middleware`。
- OpenViking 记忆后端与 OpenViking MCP 是两条独立集成面：前者自动召回/写入，后者提供显式资源与记忆工具，启用一个不会自动启用另一个。
- OpenViking 后端不提供 DeerMem 的事实 CRUD、导入导出和 Settings 记忆文档视图；默认失败策略可能让回答成功但本轮记忆写入丢失，而且当前不承诺至少一次投递。

## 目标读者与验收标准

目标读者是会看一点代码、但没有 Agent 框架背景的普通工程师或产品技术人员。读完后，他应当能：

1. 用自己的话区分聊天历史、Thread State、摘要和长期记忆。
2. 沿着一次 `sales-notes.pdf` → `sales-review.md` 任务，指出关键中间件何时读状态、改状态或拦截调用。
3. 解释 Memory 的读路径、写路径和压缩前兜底路径。
4. 根据需求判断 DeerMem、OpenViking 自动记忆和 OpenViking MCP 分别解决什么问题。
5. 面对“模型没记住”“工具没执行”“回答成功但记忆没写入”时，知道先查哪一层。

每章继续采用同一教学模板：真实任务开场 → 四步概念图 → 关键状态快照 → 4–5 段可追溯短代码 → 失败现场 → “如果没有它” → 三道自测。术语只在读者先看到现象后再命名。

## 信息架构

全书扩为十章，并按依赖顺序重排：

| 章  | 主题                 | 本章只回答的核心问题                   |
| --- | -------------------- | -------------------------------------- |
| 01  | Harness              | 为什么模型本身不等于能完成任务的系统？ |
| 02  | Run                  | 一条消息怎样成为可追踪的一次运行？     |
| 03  | Agent loop           | 模型、工具和状态怎样形成循环？         |
| 04  | Middleware           | 谁能在循环前后修改、阻止或补充行为？   |
| 05  | Context              | 当前这一轮模型究竟看到了什么？         |
| 06  | Memory               | 跨线程仍有用的信息怎样被记住和找回？   |
| 07  | Tools / Skills / MCP | 能力从哪里来，三者边界是什么？         |
| 08  | Subagents            | 什么工作值得委派，结果怎样回到主线程？ |
| 09  | Sandbox / Artifacts  | 文件在哪里执行，产物怎样交给用户？     |
| 10  | Checkpoints / Events | 长任务怎样恢复、追踪与证明完成？       |

原 04–08 依次后移。数字路由仍保持最简单的 `/chapter/NN/`，不额外引入兼容跳转；这是尚未发布的独立读物，教学顺序优先于旧草稿书签语义。

## Chapter 04：Middleware

用“流水线上的检查站”作唯一类比，但马上落到一次真实 Run：上传识别 → 工作区/沙箱准备 → 动态上下文 → 模型调用 → 工具拦截 → 结果清洗与预算 → 最终回答 → 记忆排队。

不罗列三十多个名字，而是分成五组：

1. 准备运行现场：ThreadData、Uploads、Sandbox。
2. 塑造模型输入：DynamicContext、Skill、DurableContext、Summarization、SystemMessageCoalescing。
3. 管工具执行：授权/Guardrail、SandboxAudit、ReadBeforeWrite、Progress、ErrorHandling、Receipt。
4. 限制循环与成本：SubagentLimit、LoopDetection、TokenBudget、TokenUsage。
5. 收尾与人工接管：TerminalResponse、ModelLength、Safety、Clarification、Memory。

代码重点不是“类定义长什么样”，而是 `build_lead_runtime_middlewares()` 与 `build_middlewares()` 如何决定顺序、条件和扩展插槽。状态快照展示同一条工具调用在拦截前、执行后、错误包装后的变化。失败现场解释为何“组件都存在”仍可能因顺序错误产生安全或可观测性漏洞。

## Chapter 06：Memory / OpenViking

先用四个盒子拆误区：

- 聊天历史：发生过什么。
- Thread State / checkpoint：当前任务走到哪。
- 摘要：为了塞进模型窗口而压缩的表示。
- 长期记忆：未来线程仍值得召回的稳定信息。

再画三条真实链路：

1. 读：MemoryManager `get_context` → DynamicContextMiddleware → 隐藏 memory message → 本轮模型。
2. 写：Agent 结束 → MemoryMiddleware → 后端 `add/aadd` → DeerMem 抽取或 OpenViking Session capture/commit。
3. 压缩前兜底：Summarization hook → `add_nowait`，避免被压缩的消息还没进入长期记忆。

OpenViking 以对比表讲清：什么时候该用、怎样配置、单线程如何映射 Session、失败策略是什么、与 MCP 有何区别。配置只展示能跑通认知模型的最小片段，安全边界明确说明只能使用普通 USER API key，不能把 root key 交给 DeerFlow。

## 源码与版本策略

- 全书统一升级到当前核对提交 `a94b2d88973d9b16ca1e562061fbb7e38c957820`，不混用旧版本片段。
- 每个展示片段必须是该提交中某个文件的连续原文，不使用省略号伪造连续性。
- 其余八章逐章做事实审计；只保留在新提交仍成立的叙述，路径或行为改变时同步改文案和片段。
- 自动测试验证十章顺序、教学模板、关键 Memory/OpenViking/Middleware 事实、源码 URL 固定提交以及本地参考仓库中的连续片段。

## UI 边界

保留现有阅读器、代码高亮、主题切换和翻页动画。只调整封面目录、章节总数、前后章导航与新概念图内容，不做视觉重构。这样本轮精力集中在用户指出的内容质量，而不是重新装饰页面。
