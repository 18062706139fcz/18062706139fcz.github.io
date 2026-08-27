# Source Reading Continuity Design

## Goal

把 DeerFlow Book 中的 45 段源码从“相关代码展示”改成真正可学习的证据链。读者在每段代码前知道要回答什么问题，在代码中知道应该看哪一行，看完后能把源码事实还原为本节结论。

同时修正中文正文中的西文混排：正文使用适合技术文章的中英无衬线字体，标题保留衬线风格；程序标识符由作者显式指定，并以克制的等宽行内样式呈现。

## Root cause

当前 `BookSnippet` 只有 `label`、`sourceUrl` 和 `code`，没有教学关系数据。`BookReader` 固定把代码放在 section 前两段之后，导致第 2 章实际阅读顺序成为“介绍 → 图 → 裸代码 → 关键解释”。代码卡无法回答它为什么出现在这里，也没有指出前文结论对应哪一行。

正文统一继承 `Songti SC`，而全部 paragraph 都是纯字符串，没有任何行内 `code` 节点。`RunRecord`、`thread_id` 和 `start_run` 因此既使用不适合混排的宋体西文字形，也失去程序标识符语义。

## Source reading contract

每个 `BookSnippet` 必须增加 `guide`：

```ts
type BookSourceGuide = {
  question: string;
  focus: Array<{
    needle: string;
    explanation: string;
  }>;
  conclusion: string;
};
```

- `question`：承接本节前文，说明为什么此处要读源码。使用具体问题，不写“下面看代码”之类空提示。
- `focus`：1–3 个精确源码片段。`needle` 必须在当前 snippet 中恰好出现一次、不得跨行；渲染层据此计算行号。`explanation` 只解释该行直接证明的事实，不扩张到片段外的行为。
- `conclusion`：读完代码后得到的结论。它必须回答 `question`，并为代码后的正文提供落点。

全部 45 段源码都必须拥有这个结构。内容测试负责完整性、唯一命中和字符串质量，避免后续新增源码时退回裸代码卡。

## Reading flow

非 compact 的代码卡按以下顺序呈现：

1. `SOURCE READING / 源码阅读` 标签；
2. 一个具体问题；
3. 1–3 个观察点，每项显示计算得到的 `Lxx`、等宽源码片段和解释；
4. 原始源码，左侧显示行号；
5. `从代码得到` 结论。

置顶源码栏继续使用 compact 代码卡，不重复整套阅读提示。它只承担滚动时的源码对照，不承担第一次教学。

源码行号由 CSS counter 生成。阅读提示中的行号由 `needle` 在原始 `code` 中的位置计算。两者使用同一份字符串，因此无需手工维护行号，也不会因片段前面增加一行而失配。

## Prose typography and inline identifiers

`BookChapter` 增加显式的 `proseTerms: string[]`。这些词是本章正文中应按程序标识符阅读的内容，例如 `RunRecord`、`thread_id`、`start_run` 和 `/runs/stream`。

富文本渲染器同时处理两类编辑标记：

- `highlights` 继续生成 `mark.book-key-point`；
- `proseTerms` 生成 `code.book-inline-code`。

匹配使用原始字符串的精确子串，较长词优先，避免 `Run` 抢先切开 `RunRecord`。重点短句内部允许出现行内代码；最终 DOM 仍保持原始文本顺序，复制、搜索和朗读不受影响。

正文段落与列表改为中英友好的无衬线字体栈：`Inter`、系统 UI 字体、`PingFang SC`、`Hiragino Sans GB`、`Microsoft YaHei`、`Noto Sans SC`。章节标题继续使用 `Songti SC` / `Noto Serif SC` / `Georgia`。这与参考站的“无衬线正文 + 衬线标题 + 等宽代码”层级一致。

## Components

- `source-reading-guide.tsx`：只负责问题、观察点、动态行号和结论。
- `rich-text.tsx`：只负责重点短句与行内代码的精确组合。
- `code-excerpt.tsx`：组合 reading guide、现有源码工具栏、Shiki 结果与结论；compact 模式保持简洁。
- `book-reader.tsx`：把 chapter 的 `proseTerms` 交给正文渲染器，不再直接输出纯字符串。

## Responsive and accessibility behavior

- 阅读提示使用结构化标题与列表，不依赖颜色表达顺序。
- 移动端观察点从“行号 / 标识符 / 解释”三列收为单列，行号与标识符仍在解释前出现。
- 长标识符允许横向滚动或按安全位置断行，不扩大页面宽度。
- 行号使用 `aria-hidden`，避免朗读器把每一行都读成数字。
- 源码链接、复制与置顶按钮保持现有可访问名称。

## Verification

- 内容测试：45/45 snippets 拥有 guide；问题与结论非空；每个 focus needle 单行且在代码中恰好出现一次；每章 prose term 至少在正文中出现一次。
- 渲染测试：第 2 章在源码前显示问题和带行号观察点，源码后显示结论；正文产生行内 code，原始段落文本不变。
- 样式测试：正文 computed font 不再以 `Songti SC` 开头，章节标题仍使用衬线字体；代码行号存在；移动端无横向页面溢出。
- 完整回归：单元测试、类型检查、静态构建和全部 Playwright 测试通过后再部署。
