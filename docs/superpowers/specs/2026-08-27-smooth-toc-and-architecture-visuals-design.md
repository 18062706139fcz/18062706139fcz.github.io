# 平滑目录与正文架构图设计

## 结论

目录点击改为浏览器原生平滑滚动，保留锚点 URL、浏览器前进后退、键盘访问和 reduced-motion 降级。正文新增七张语义图，分别呈现系统分层、Run 时序、Agent 循环、Middleware 控制链、Memory 读写、文件边界和长任务事实；不再用同一组四格卡片替代所有关系。

## 参考结论

参考站点 `https://books.antinomie.org/pi/chapter/02` 使用三项值得吸收的模式：

- `scroll-behavior: smooth` 与标题 `scroll-margin-top` 组合，目录链接仍是普通锚点。
- 图紧贴解释它的正文，而不是全部堆在章首。
- 文件图、依赖图和运行循环图使用不同布局；视觉形式服从关系类型。

本项目保留自己的字体、颜色和三栏布局，不逐像素复制参考站点。

## 平滑滚动

根因是当前样式只在 `prefers-reduced-motion: reduce` 中声明 `scroll-behavior: auto !important`，正常模式没有 `smooth`。修复放在根文档样式：

- 正常模式：`html { scroll-behavior: smooth; }`
- reduced motion：保持现有 `auto !important`
- 章节继续使用原生 `<a href="#id">`，不增加 JS 拦截
- 目标继续使用 `scroll-margin-top` 避开固定 Header

## 正文图

`BookSection` 增加可选 `visual` 字段。字段只保存 `kind`、标题与说明；图内部是针对 DeerFlow 概念设计的固定语义结构，避免章节文件塞入坐标。

七种图：

1. `system`: 教学命令到 Gateway、Run、Agent、执行与持久化的分层架构。
2. `run-sequence`: 浏览器、Gateway、RunStore、worker、StreamBridge 之间的时序。
3. `agent-loop`: model、tool call、tool result、state update 的循环。
4. `middleware`: before/around/after hooks 与 after_model 逆序回收。
5. `memory`: recall 与 capture 双向路径，checkpoint 保持独立。
6. `filesystem`: uploads、workspace、outputs、present_files、Artifact 的边界。
7. `runtime-facts`: run_id 周围的 Checkpoint、RunRecord、RunEventStore、StreamBridge。

每张图使用原生 HTML/CSS 或内联 SVG，提供 `figure`、可访问名称和文字节点；不引入 Mermaid 或客户端图表依赖。桌面保持关系方向，手机转为单列但不丢箭头和标签。

## 放置

- 01 `the-scene`: system
- 02 `browser-submit`: run-sequence
- 03 第一节: agent-loop
- 04 `control-plane-not-plugin-list`: middleware
- 06 `recall-path`: memory
- 09 `provider-boundary`: filesystem
- 10 `three-timelines`: runtime-facts

图出现在引出关系的段落之后、源码卡之前。章首概念图继续承担摘要，不与正文详图重复职责。

## 验证

- E2E：正常模式根节点 computed `scrollBehavior` 为 `smooth`；reduced-motion 为 `auto`。
- E2E：点击目录后，滚动位置在动画中发生变化，最终标题落在固定 Header 下方且 URL hash 正确。
- 内容测试：七种图各出现一次并绑定指定章节。
- E2E：七张图具有可访问名称，移动端无横向溢出。
- 保留现有源码、主题、路由动画、构建与类型验证。
