# DeerFlow Book 阅读排版与内联代码一致性设计

## 目标

解决两个直接影响阅读的问题：正文的中文、英文和代码标识符混排缺少稳定节奏；章节导航卡片虽然可点击，却没有足够的悬停与键盘焦点反馈。

完成后，读者应当能仅凭排版判断一个英文词是代码实体还是普通架构概念，并能清楚感知章节卡片的交互状态。

## 调研结论

- Google 与 MDN 都建议对变量、字段、函数、类名、文件名和路径使用语义化内联代码，而不是凭“重要程度”随机加样式。
- Microsoft 同时提醒，过重或过密的代码样式会破坏正文阅读。因此，语义标注应完整，视觉样式应克制。
- W3C 中文排版需求指出，中文正文常见行距约为字号的 50%–100%；当前 `17px / 33.15px` 已接近上限，在混入带边框代码胶囊后显得松散。
- Apple 建议减少字体种类、避免过轻字重，并在长段落中使用足够但不过量的行距。

参考：

- <https://developers.google.com/style/text-formatting>
- <https://developer.mozilla.org/en-US/docs/MDN/Writing_guidelines/Code_style_guide>
- <https://learn.microsoft.com/en-us/contribute/content/code-in-docs>
- <https://www.w3.org/TR/clreq/>
- <https://developer.apple.com/cn/design/human-interface-guidelines/typography>

## 方案选择

采用“语义统一 + 视觉降噪”的混合方案。

不把所有英文都显示成代码。Agent、Gateway、worker、Memory 等架构角色或产品概念保留正文样式；变量、字段、类名、函数名、HTTP 路径、文件路径和配置值使用内联代码样式。

高置信度代码形态由渲染器自动识别：包含下划线的标识符、点号成员、斜杠路径和带括号的方法名。没有形态特征的简单字段，例如 `input`、`config`、`context`、`metadata` 和 `namespace`，继续由每章 `proseTerms` 明确声明。这样既避免漏标，也不会把普通英文角色全部变成标签。

## 字体与正文层级

- 中文正文优先系统无衬线字体：macOS 使用 PingFang SC，Windows 使用 Microsoft YaHei，Linux 优先 Noto Sans CJK SC/Source Han Sans SC。
- 拉丁正文跟随系统 UI 字体，代码使用 SFMono/JetBrains Mono/Consolas 等宽栈。
- 正文字号维持 `17px`，桌面行高从 `1.95` 收紧到约 `1.78`；移动端使用约 `16.5px / 1.76`。
- 正文颜色略提高对比，字重保持 Regular，避免大面积 Medium 造成发黑。
- 章节主标题可保留少量书籍感；正文二级标题和章节翻页标题改为系统无衬线 Semibold，避免中英文混排时出现宋体与拉丁字形割裂。
- 正文列宽保持约 `610–640px`，不扩大为长行。

## 内联代码

- 仍使用语义化 `<code>`，便于无障碍工具和后续维护。
- 取消明显蓝色描边与高饱和文字色。
- 使用接近正文的颜色、轻微背景和更小的水平内边距。
- 字号约为正文的 `0.88em`，行高继承正文，避免代码块把单行撑高。
- 最长词优先匹配，禁止 `Run` 抢先包住 `RunRecord`。
- 自动识别和显式术语合并后去重；普通英文概念不自动标注。

## 章节导航 Hover

- 支持鼠标的设备上，整张卡片在 Hover 时改变边框、增加浅色背景，并向上移动 2px。
- 标题颜色向强调色轻微过渡，方向提示线产生小幅水平位移。
- `:focus-visible` 提供等价反馈和清晰轮廓，键盘用户不依赖 Hover。
- `prefers-reduced-motion: reduce` 下取消位移和动画。
- 触摸设备不依赖 Hover，也不残留粘滞状态。

## 验收

- 截图中的 `assistant_id`、`input`、`config`、`context`、`metadata`、`checkpoint_id`、`checkpoint`、`stream_mode`、`stream_subgraphs`、`interrupt_before`、`interrupt_after`、`on_disconnect`、`multitask_strategy`、`thread`、`namespace` 和 `RunnableConfig` 全部按代码实体显示。
- `worker` 等架构角色保持普通正文。
- 正文文本内容不因标注发生变化。
- 内联代码不再产生明显蓝色胶囊墙，段落行高不会因代码抬高。
- 上一章/下一章卡片在 Hover、键盘焦点、深浅主题中均有清楚反馈。
- 390px 移动端无横向溢出，减少动态效果设置生效。
