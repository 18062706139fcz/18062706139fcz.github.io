# 读懂 DeerFlow

**DeerFlow Book** 是一份六章源码导读。它始终跟着同一项报告任务，解释 DeerFlow 怎样创建 Run、装配 Agent、安排 Middleware、执行工具，并在中断后继续工作。

[在线阅读](https://18062706139fcz.github.io/) · [DeerFlow 官方仓库](https://github.com/bytedance/deer-flow) · [本书使用的源码提交](https://github.com/bytedance/deer-flow/commit/a94b2d88973d9b16ca1e562061fbb7e38c957820)

> 本项目独立于 DeerFlow 主仓库，不是官方文档，也不会修改或嵌入 DeerFlow 前端。

## 为什么不按模块讲

只沿目录逐个介绍类和配置，很容易知道“仓库里有什么”，却仍然说不清“一项任务究竟怎样跑完”。这本书换了一条路线：固定一个输入，从用户提交开始，跟到最终文件可以下载为止。

- 输入：用户上传 `sales-notes.pdf`，要求补充调研并生成 `sales-review.md`
- 执行：Gateway 建立 Run，worker 驱动 Agent，模型与工具反复协作
- 旁支：Middleware、Memory、Sub-agent、Sandbox、Checkpoint 和事件流回到各自出现的位置解释
- 交付：`present_files` 把选定文件登记为 Artifact，页面再提供下载入口

读完后，应该能沿源码回答四个问题：Run 如何取得所有权并结算，Agent 如何按本次身份装配，能力如何受控执行，以及任务怎样跨时间继续和被解释。

## 阅读路线

| 章节                                                                 | 目的                         | 读完应该知道                                                        |
| -------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------- |
| [00 · 从这里开始](https://18062706139fcz.github.io/chapter/00/)      | 认识教学任务和阅读方法       | 命令只是路线标记，真实入口仍是 Web 与 API                           |
| [01 · DeerFlow 是什么](https://18062706139fcz.github.io/chapter/01/) | 建立最小系统地图             | Model、Agent、Run、ThreadState、Sandbox 与 Artifact 的边界          |
| [02 · 一次 Run](https://18062706139fcz.github.io/chapter/02/)        | 跟完提交、所有权、执行与结算 | graph 结束为何不等于 Run success，交付如何在 owner fence 内结算     |
| [03 · Agent 装配](https://18062706139fcz.github.io/chapter/03/)      | 读懂 Middleware 策略顺序     | 每次 Run 如何编译工具目录、状态 schema 与不可交换的 wrapper 顺序    |
| [04 · 能力如何运行](https://18062706139fcz.github.io/chapter/04/)    | 跟踪一项能力的六个状态       | Tool、MCP、Skill、Sandbox、Subagent 与 Artifact 各自改变哪一层      |
| [05 · 连续性](https://18062706139fcz.github.io/chapter/05/)          | 分清四类恢复问题             | Checkpoint、Summary、Memory、StreamBridge 与 RunEventStore 如何协作 |

中文页面提供完整正文；英文页面提供章节概要和对应源码入口。

## 一条任务贯穿六章

```text
deerflow --thread sales-review --mode ultra --file sales-notes.pdf \
  "分析销售下滑并生成 sales-review.md"
```

这不是 DeerFlow 已发布的 CLI，不能直接复制到终端运行。它只是把网页中的输入压成一行，方便后文始终使用同一组名字。

| 教学写法                 | 真实落点                        |
| ------------------------ | ------------------------------- |
| `--thread sales-review`  | 持续保存消息和工作状态的 Thread |
| `--mode ultra`           | 提交请求中的模型与运行配置      |
| `--file sales-notes.pdf` | 用户上传到 Thread 的附件        |
| 引号中的目标             | 进入 Agent 图的用户输入         |

## 核心运行主线

```text
thread.submit
  → start_run
  → RunRecord + worker
  → run_agent
  → assemble_lead_agent
  → agent.astream
  → model / tools / middleware
  → present_files
  → delivery receipt + terminal attempt
```

第 02 章按照这条 Run 链路组织正文；第 03–05 章分别放大装配策略、能力执行和连续性。Middleware、Memory、Subagent、Sandbox、Checkpoint 与 StreamBridge 不会变成互不相干的功能清单，而是回到它们实际改变语义的位置。

## 源码分析基线

| 项目     | 内容                                                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 仓库     | [`bytedance/deer-flow`](https://github.com/bytedance/deer-flow)                                                                      |
| 分支     | `main`                                                                                                                               |
| 提交日期 | 2026 年 8 月 27 日                                                                                                                   |
| 提交     | [`a94b2d88973d9b16ca1e562061fbb7e38c957820`](https://github.com/bytedance/deer-flow/commit/a94b2d88973d9b16ca1e562061fbb7e38c957820) |

正文分析、代码摘录和源码链接均以该提交为准。后续 `main` 可能改变文件位置、配置结构或运行行为。升级基线时，需要同时校对章节、摘录和链接。

## 本地开发

```bash
pnpm install
pnpm dev
```

打开 <http://localhost:3000>。

常用检查：

```bash
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

`pnpm build` 会在 `out/` 生成静态站点文件。

## 仓库结构

```text
src/content/book/chapters/   六章正文与固定源码摘录
src/components/book/        阅读器、目录、图示和代码卡片
src/app/                    页面路由与全局样式
tests/e2e/                  关键阅读行为的浏览器测试
.github/workflows/          GitHub Pages 发布流程
docs/superpowers/           设计记录与实施计划
```

## 发布

线上站点由 GitHub Pages 托管。推送到 `master` 后，[部署工作流](.github/workflows/deploy-pages.yml) 会构建静态站点并自动发布。

## 项目边界

- 这是一份源码读物，不是 DeerFlow 安装、部署或完整 API 手册
- 教学命令用于串联概念，不代表 DeerFlow 提供了同名终端入口
- 模型供应商、工具、Memory 后端和 Sandbox provider 会继续演进
- 当正文与最新 `main` 不一致时，应先检查上方标注的源码基线

## License

[MIT](LICENSE)
