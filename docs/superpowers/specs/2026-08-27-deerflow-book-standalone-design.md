# DeerFlow Book 独立项目设计

## 结论

Book 是独立 Next.js 静态站点，位于 `Playground/deerflow-book`。它只把 DeerFlow GitHub 主分支作为内容引用来源，不安装、不修改、不运行 DeerFlow 项目。

## 路由与内容

- `/`：封面、系统地图和八章目录。
- `/chapter/01`–`/chapter/08`：中文完整章节。
- `/chapter/:id?lang=en`：英文标题、摘要、系统地图和源码入口，并明确链接回中文全文。

八章依次解释定位、一次任务全程、Lead Agent、Context Engineering、Tools/Skills、Sub-agents、Sandbox 与长时运行。章节内容是类型化静态数据，源码短引文全部链接到 `github.com/bytedance/deer-flow/blob/main/...`。

## 阅读体验

桌面端采用固定顶部栏、左侧本章目录、720px 正文和右侧代码钉板；移动端改为目录抽屉和正文内代码。支持深浅主题、滚动进度、活动标题、代码复制/钉住、章节前后导航和无动画偏好。

视觉借鉴参考 Book 的编辑感，但使用 DeerFlow 的墨黑绿、暖纸白、荧光绿和抽象鹿角路径。所有视觉与交互均为新实现，不复制参考站资源。

## 架构

- Next.js 16 App Router 负责静态生成与 metadata。
- React client reader 负责主题、目录、钉住、复制和语言查询参数。
- CSS 自定义属性负责主题与响应式，不依赖 UI 框架。
- Vitest 验证内容完整性；Playwright 验证真实路由、交互和移动端布局。
- `output: "export"` 产出 `out/`，可部署到任意静态托管。

## 验收

- 八章路由均可静态构建，未知章节无生成产物。
- 每章至少四节、两段真实源码、900 个中文字符和一个四节点系统地图。
- 1440×900 与 390×844 下无页面横向溢出。
- JavaScript 可用时交互完整；无 JavaScript 时正文、锚点、源码链接和章节导航仍可读。
- `pnpm test`、`pnpm typecheck`、`pnpm format`、`pnpm build` 和 Book E2E 全部通过。
