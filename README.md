# DeerFlow Book

沿一项真实任务和固定源码快照，读懂 DeerFlow 的运行主链路。

**在线阅读：** [https://18062706139fcz.github.io/](https://18062706139fcz.github.io/)

这是一个独立于 DeerFlow 主仓库的交互式源码读物，不是官方文档，也不修改或嵌入 DeerFlow 前端。全书使用同一项报告任务，把抽象模块放回实际执行顺序中解释。

## 三章读什么

| 章节                    | 回答的问题                                              | 在线阅读                                                   |
| ----------------------- | ------------------------------------------------------- | ---------------------------------------------------------- |
| 00 · 从这里开始         | 教学命令代表什么，这本书应该怎么读                      | [打开导读](https://18062706139fcz.github.io/chapter/00/)   |
| 01 · DeerFlow 是什么    | 模型之外为什么还需要 Run、状态、Sandbox 与 Artifact     | [打开第一章](https://18062706139fcz.github.io/chapter/01/) |
| 02 · 一次任务的完整执行 | `thread.submit` 如何一路走到 `present_files` 和最终交付 | [打开第二章](https://18062706139fcz.github.io/chapter/02/) |

第二章沿真实调用链讲解 `start_run`、`run_agent`、`agent.astream`、Middleware、Memory/OpenViking、Sub-agent、Sandbox、Checkpoint、事件流与 Artifact。它们是同一次执行中的不同环节，不是彼此割裂的功能清单。

书中的 `deerflow --thread ...` 是为了串联概念而写的教学命令，不是 DeerFlow 已发布的 CLI。正文会标出它对应的真实 Web 与 API 调用。

## 源码分析基线

本文基于 DeerFlow `main` 在 2026 年 8 月 27 日的提交：

[`a94b2d88973d9b16ca1e562061fbb7e38c957820`](https://github.com/bytedance/deer-flow/commit/a94b2d88973d9b16ca1e562061fbb7e38c957820)

正文分析、代码摘录和源码链接均以该提交为准。后续 `main` 可能变化，文件位置与运行行为也可能随之调整。升级基线时，需要同时校对章节内容、代码摘录和链接。

## 本地运行

```bash
pnpm install
pnpm dev
```

打开 <http://localhost:3000>。英文概要可从页面右上角进入，也可以直接访问 `/en/chapter/01/`。

## 构建与验证

```bash
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

`pnpm build` 会在 `out/` 生成可部署到静态托管服务的站点文件。

## 线上发布

推送到 `master` 后，GitHub Actions 会自动构建并更新 GitHub Pages；也可以在仓库的 Actions 页面手动运行发布工作流。

## 阅读体验

- 桌面端使用目录、正文、固定源码卡片三栏布局
- 移动端提供抽屉目录和内联代码卡片
- 支持深色/浅色主题、阅读进度、平滑章节定位和页面切换
- 代码使用语法高亮，并可复制、固定或打开对应源码
- 中文提供完整正文，英文提供章节概要和源码入口

设计说明和实施计划位于 `docs/superpowers/`，视觉预览位于 `docs/previews/`。

## 项目边界

本项目只负责解释 DeerFlow 的核心运行模型，不是安装手册、部署手册或完整 API 参考。模型供应商、工具、Memory 后端和 Sandbox provider 仍会随 DeerFlow 演进；遇到实现差异时，以本页标注的源码基线为准。
