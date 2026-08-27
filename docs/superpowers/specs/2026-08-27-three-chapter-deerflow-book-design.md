# 三章讲明白 DeerFlow：内容重构设计

## 目标

把目前按模块拆分的十章缩成三章：一页导读、一章建立整体模型、一章跟完真实执行链。读者不需要先对 Middleware、Memory、Sub-agent、Sandbox 等模块分别产生兴趣；这些机制只在同一项任务实际走到它们时出现。

UI 风格、代码高亮、钉住源码、目录滚动和页面切换保留。重构重点是内容数量、章节边界和源码进入正文的方式。

## 参考文章如何层层引入

本设计对照了以下原文：

- [π-agent book](https://books.antinomie.org/pi/)：预览只有 `00 从这里开始`、`01 它是什么`、`02 一次 prompt 的全程`。第一章先用嵌入 Agent 的具体场景定义边界，再谈组合与依赖；第二章只跟一条 `prompt()` 调用，必要时用明确标注的“插叙”展开难点，然后回到调用链。
- [The Rust Book · Programming a Guessing Game](https://doc.rust-lang.org/book/ch02-00-guessing-game-tutorial.html)：先给读者一个能运行的最小程序，运行成功后才逐步增加输入、随机数和比较逻辑；每一层都建立在上一层已经可工作的结果上。
- [Anthropic · Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)：先区分 workflow 与 agent，再从 augmented LLM 开始逐步增加复杂度；每种模式紧跟“何时使用”和例子，不按框架模块罗列。
- [Stripe · Online migrations at scale](https://stripe.com/blog/online-migrations)：先量化规模、可用性和准确性三个约束，再给四阶段总图；后文每一阶段都从前一阶段已经达到的数据状态继续。
- [Cloudflare · How we built Pingora](https://blog.cloudflare.com/how-we-built-pingora-the-proxy-that-connects-cloudflare-to-the-internet/)：从 NGINX 的具体限制推导设计选择，再用生产数据验证结果；技术细节由前一个矛盾引出，不靠“接下来介绍某模块”。

这些文章共同使用五个方法：

1. 先给具体场景或约束，再给术语。
2. 先展示总图或最小可运行骨架，让读者知道细节挂在哪里。
3. 每一层只解决上一层暴露出的一个缺口。
4. 代码是论证材料，不单独做成一道题。
5. 必要的旁支明确标成插叙、边界或“为什么不”，读者可以跳过而不丢主线。

## 当前结构为什么难读

十章结构把一个 Run 切成十个模块主题。每章又给四至五段源码配置“阅读问题、观察点、结论”，于是读者不断经历：暂停任务、回答局部问题、重新寻找任务位置。即使每个局部解释正确，组合起来仍像源码索引。

当前内容模型也强化了这种写法：`BookSnippet.guide.question` 把源码卡变成问答卡；`BookSection.sourceBridge` 要求每段源码再配一组前后说明；一节只能放一段源码，作者更容易为了安放代码而新开小节。

## 三章结构

### 00 从这里开始

篇幅保持短。只完成四件事：

1. 说明这本书要用一条教学命令理解 DeerFlow；
2. 说明命令不是官方 CLI，而是把网页输入集中写在一行；
3. 给出三章地图；
4. 说明源码钉住、出处链接和阅读方式。

这一章不承担 DeerFlow 概念教学，只让读者知道怎么走。

### 01 DeerFlow 是什么

标题方向：`一个把模型循环变成可运行任务的 Harness`。

从场景开始：用户上传 `sales-notes.pdf`，要求补充调研并生成 `sales-review.md`。先比较一次模型调用与这项任务的差别，再给 DeerFlow 的最小定义。

正文按以下顺序展开：

1. 模型能决定动作，但不能自己读文件、保留运行状态或交付文件；
2. DeerFlow 在模型外增加 Run、工具、Middleware、状态、Sandbox 与 Artifact；
3. Thread、Run、ThreadState、Artifact 各回答什么问题；
4. 一张系统图把 Gateway、worker、Agent loop、Sandbox 和存储放到同一画面；
5. 代码边界证明 Agent 是按配置装配的，不是一个固定 Prompt；
6. “为什么不”集中回答：为什么不是一次模型调用、为什么 Run 不能依附 HTTP、为什么文件存在不等于 Artifact。

这一章只建立地图，不展开每个模块的全部实现。

### 02 一次任务的全程

标题方向：`从 thread.submit 到 sales-review.md`。

章首钉住一段简化后的真实控制流骨架。正文始终回到这一骨架，按运行时顺序推进：

1. 前端提交文字、附件和运行选项；
2. Gateway 校验请求并先创建 `RunRecord`；
3. worker 进入 `run_agent`，解析模型、工具和 Middleware；
4. Lead Agent 进入 `agent.astream`，模型与工具通过消息循环；
5. Middleware 在模型前、工具周围和结束后介入；
6. Context 过长时摘要，跨 Thread 的稳定事实才进入 Memory；
7. 任务确实可独立时，Lead Agent 通过 `task` 委派给 Sub-agent；
8. 文件在 Sandbox 中从 uploads 走到 outputs，再由 `present_files` 登记；
9. worker 发布事件、结算 Run；页面最终拿到 Artifact；
10. 插叙解释断线与崩溃：Checkpoint、RunRecord、RunEventStore、StreamBridge 分别保留什么。

Middleware、Memory 和 Sub-agent 保留足够深度，但它们不再拥有独立章节。每个机制都从当前任务出现的实际需要引出。

## 内容模型简化

### 源码不再是一张问答卡

删除 `BookSourceGuide`、`SourceReadingGuide` 和 `SourceReadingConclusion`。源码卡只保留：文件与符号标签、真实 GitHub 链接、语法高亮、复制和钉住。

源码前后的解释直接放进 `section.paragraphs`，由 `snippetAfterParagraph` 决定插入位置。前一段建立当前调用位置，后一段解释可见代码并继续推进。删除 `sourceBridge`，避免作者为了满足模板重复写一组“现在看什么 / 从代码得到什么”。

### 一章可以有主线和插叙

`BookSection` 增加可选 `level: 2 | 3` 和 `aside?: boolean`：

- H2 承担主线阶段；
- H3 只展开当前阶段内的必要细节；
- `aside` 用于 Memory、断线恢复等不影响主线继续的边界说明。

目录仍列出所有可导航标题，但用层级和样式区分主线与插叙。

### 章首控制流取代模块清单

保留教学命令卡，但文案改成“这一章从哪里开始 / 走到哪里”。第二章的第一段源码默认钉住，作为整章路标；后续正文反复使用同一批变量名：`thread_id`、`run_id`、`messages`、`sales-notes.pdf`、`sales-review.md`。

## 源码取舍

不保留现有 45 段源码的数量指标。选择源码只看它是否推进核心模型。

- 第 00 章：0 至 1 段演示源码；
- 第 01 章：5 至 7 段，用于证明边界与核心对象；
- 第 02 章：12 至 18 段，按控制流顺序出现。

同一个结论只给一段最直接的源码。配置枚举、兼容字段和后端实现细节，如果不改变读者对主链的理解，就移到“为什么不”或删除。

## 验证标准

### 内容

- 目录只有 `00`、`01`、`02` 三章；
- 第 01 章从具体任务场景开始，第 02 章从第 01 章的系统图进入真实调用；
- 第 02 章的主要源码顺序与真实控制流一致；
- Middleware、Memory、Sub-agent、Sandbox、Artifact、Checkpoint 与事件仍有明确解释；
- 正文不存在固定的“源码阅读问题 / 从代码得到”模板；
- 每段源码前后都能在普通正文中找到直接引用其符号的解释；
- 三章都保留真实源码链接和教学命令声明。

### 页面

- 首页只显示三张章节卡；
- 页头计数显示 `00 / 02`、`01 / 02`、`02 / 02`，不再写 `/ 10`；
- H2/H3 目录、滚动定位和移动目录可用；
- 代码高亮、复制、钉住、主题、页面切换和 GitHub Pages 静态导出通过；
- 删除的 `/chapter/03` 至 `/chapter/10` 不再进入静态参数或章节导航。

## 非目标

- 不逐项覆盖 DeerFlow 全部配置和扩展点；
- 不把文章改成 API 文档或安装手册；
- 不照抄 π-agent book 的措辞、章节细节或视觉实现；
- 不为保留旧测试而维持十章结构；
- 不用更多过渡句掩盖结构问题。
