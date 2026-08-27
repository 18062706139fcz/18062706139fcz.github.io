# DeerFlow Book 单命令叙事设计

## 结论

全书改用一条可读的“教学命令”作为主线：

```bash
deerflow --thread sales-review --mode ultra --file sales-notes.pdf \
  "分析销售下滑并生成 sales-review.md"
```

它是 DeerFlow Web/API 调用的心智模型，不冒充仓库已经发布的 CLI。第一章必须立即给出真实等价链路：`thread.submit → POST /api/threads/{thread_id}/runs/stream → start_run → run_agent → agent.astream`。后续章节都回答“这条命令此刻走到哪里、哪个参数开始起作用、状态多了什么”。

## 读者

读者会使用命令行，能看懂函数调用，但不了解 Agent、LangGraph 或 DeerFlow 内部结构。读者需要先抓住一个具体输入，再逐层建立术语，而不是先记组件清单。

## 内容结构

每章 Hero 下方显示同一条命令，并包含三项信息：

- 本章焦点：命令中的某个参数或执行阶段。
- 真实落点：对应的 DeerFlow 函数、协议或状态对象。
- 边界说明：教学命令不是可复制执行的官方 CLI。

十章依次拆解：

1. 整条命令为什么需要 Harness。
2. 命令怎样变成 Run。
3. 引号中的目标怎样驱动 Agent 循环。
4. `--mode ultra` 和运行规则怎样装配 Middleware。
5. `--thread`、附件和历史怎样构造本轮 Context。
6. 下一次命令怎样通过 Memory 召回跨线程事实。
7. 命令需要的动作怎样由 Tool、Skill、MCP 提供。
8. `--mode ultra` 何时允许委派 Sub-agent。
9. `--file` 和输出文件怎样经过 Sandbox、Artifact。
10. 长任务怎样用 run_id、checkpoint、事件和流留下证据。

## 准确性约束

- 不声称 DeerFlow 提供 `deerflow ...` 命令。
- 同页展示真实 Python SDK 或 HTTP 请求形态。
- 不把前端 `mode` 当成后端单一字段；它会展开为 thinking、plan mode、sub-agent 等 context 选项。
- 每个源码卡继续引用固定提交 `a94b2d88973d9b16ca1e562061fbb7e38c957820` 的连续原文。
- Memory、Middleware、运行恢复等现有边界保持不变。

## UI

新增紧凑的 `CommandTrace` 卡片，放在章节标题和概念图之间。命令采用终端外观和语法分色；焦点、真实落点和边界说明使用普通文本。移动端允许命令换行，不产生横向溢出。英文摘要不增加这块中文教学 UI。

## 验证

- 单元测试要求十章都声明 command trace，且共享同一教学命令。
- 单元测试要求教学命令明确标注非官方 CLI，并包含每章不同焦点。
- E2E 检查命令卡可见、真实链路可见、移动端无溢出。
- 保留源码一致性、类型、构建、代码高亮和页面切换测试。
