# DeerFlow Book

一本独立于 DeerFlow 主仓库的交互式源码读物。它把一次任务压成一条易读的教学命令，再用 10 章沿真实调用链梳理 Lead Agent、Middleware、Context、Memory、工具与 Skills、子 Agent、Sandbox 和长时运行等核心机制。教学命令不是 DeerFlow 已发布的 CLI。

## 本地运行

```bash
pnpm install
pnpm dev
```

打开 <http://localhost:3000>。英文概要可从封面右上角进入，也可以直接访问 `/en/chapter/01/`。

## 构建与验证

```bash
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

`pnpm build` 会在 `out/` 生成可部署到任意静态托管服务的站点文件。

## 线上发布

站点发布在 <https://18062706139fcz.github.io/>。推送到 `master` 后，GitHub Actions 会自动构建并更新 GitHub Pages；也可以在仓库的 Actions 页面手动运行发布工作流。

## 内容与设计

- 10 个中文完整章节，并提供对应英文概要
- 同一条教学命令贯穿十章，每章标出本章焦点与真实源码落点
- Middleware 与 Memory/OpenViking 各自拥有独立重点章节
- 桌面端目录、正文、固定源码卡片三栏阅读
- 移动端抽屉目录和内联代码卡片
- 深色/浅色主题、阅读进度、章节定位、源码复制与固定
- 所有代码卡片链接回 [DeerFlow 官方仓库](https://github.com/bytedance/deer-flow)

设计说明和实施计划位于 `docs/superpowers/`，视觉预览位于 `docs/previews/`。

## 项目边界

本项目是独立站点，不修改、嵌入或依赖 DeerFlow 前端工程。书中源码卡片固定到 DeerFlow 修订版 `a94b2d8`，避免 `main` 演进后出现链接内容与摘录不一致；升级修订版时应同步校对章节与卡片。

Memory 章节区分三种能力：DeerMem 是默认长期记忆后端；OpenViking 可以作为 `memory.mode: middleware` 的可选自动记忆后端；OpenViking MCP 则是模型显式调用资源与记忆工具的另一条集成面，启用其中一个不会自动启用另一个。
