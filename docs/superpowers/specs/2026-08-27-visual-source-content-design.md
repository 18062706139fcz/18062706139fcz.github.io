# DeerFlow Book 图解与源码内容升级设计

## 结论

把中文章节从“连续长文 + 少量尾部代码”改成“主题图解 → 问题说明 → 真实代码 → 代码解读”的阅读节奏。每章增加一张主题控制流图，至少 4 个小节绑定真实 DeerFlow 源码；第 04 章覆盖全部 5 个小节。

## 当前问题

- 每章有 5 个正文小节，但只有 2 段代码，超过一半小节没有技术证据。
- 代码统一出现在 4 段文字之后，读者在看到实现前已经需要消化大段抽象描述。
- 首屏 `SystemMap` 只有 4 个标签，没有解释节点职责、输入输出或状态变化。
- 当前第 04 章的技能保真、工具输出预算和长期记忆都没有对应源码。

## 内容结构

### 每章一张主题图

| 章节 | 图解主题         | 关键路径                                                |
| ---- | ---------------- | ------------------------------------------------------- |
| 01   | Harness 总览     | UI → Gateway → Lead Agent → Runtime                     |
| 02   | Run 时序         | Request → Run record → Agent loop → Events              |
| 03   | Agent 循环       | Runtime config → Middleware → Model/Tools → ThreadState |
| 04   | 上下文生命周期   | Dynamic context → Budget → Summary → Memory             |
| 05   | 能力发现         | Tool contract → Policy → Skill/MCP → Tool result        |
| 06   | 委派回流         | Parent → Task tool → Sub-agent → Result                 |
| 07   | Sandbox 生命周期 | Acquire → Virtual path → Execute → Release              |
| 08   | 恢复链           | Event → Checkpoint → Lease → Resume                     |

图解使用可复用 `BookConceptDiagram` 组件。内容数据包括标题、说明、布局类型和 4 个节点；节点包含短标签与一句职责说明。组件用 HTML/CSS 绘制，不依赖 Mermaid、Canvas 或静态图片。

### 代码进入解释中间

绑定源码的小节按以下顺序渲染：

1. 前两段说明问题与边界。
2. 显示可复制、可固定、可跳转 GitHub 的高亮代码卡。
3. 后续段落解释代码为何这样写、如何调试和有哪些取舍。
4. 最后显示列表或结论注记。

每章至少 4 个小节绑定代码。所有新增片段必须来自本地 `deer-flow` 源码树，并继续链接到固定 commit `8fca56cf434bf0a70cc6b195b5a6074c7ee22eb4`。

## 数据结构

`BookChapter` 新增：

```ts
type BookDiagram = {
  title: string;
  caption: string;
  kind: "flow" | "loop" | "layers";
  steps: Array<{
    label: string;
    detail: string;
  }>;
};
```

中文 Hero 使用 `diagram`；英文摘要继续使用精简 `englishMap`，避免把中文图文直接混入英文页面。

## 视觉规则

- 图解位于章节导语之后、第一节之前。
- 桌面端 4 节点横向排列；`loop` 与 `layers` 通过边框、编号和连接线表达不同关系。
- 小屏改为纵向流程，连接线不制造横向滚动。
- 节点说明保持 1–2 行，图解只解释关系，不复述正文。
- 深浅主题沿用现有纸张色、墨色和绿色强调色。
- `prefers-reduced-motion` 下不增加新的循环动画。

## 验证标准

- 单测要求每章有 4 节点图、至少 4 个源码片段、至少 4 个小节绑定源码。
- 单测继续验证所有源码链接指向固定 DeerFlow commit，且代码不含省略占位符。
- E2E 要求第 04 章显示主题图和至少 5 张代码卡。
- 320px 移动端图解与代码卡不能造成页面横向溢出。
- 完整格式、类型、单测、E2E 和静态构建全部通过。
