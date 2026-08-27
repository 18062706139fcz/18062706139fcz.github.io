import { expect, test } from "@playwright/test";

test.describe("standalone DeerFlow Book", () => {
  test("smoothly follows chapter contents while respecting reduced motion", async ({
    browser,
    page,
  }) => {
    await page.goto("/chapter/04");
    await expect(page.locator("html")).toHaveAttribute("data-scroll-behavior", "smooth");
    expect(
      await page.locator("html").evaluate((node) => getComputedStyle(node).scrollBehavior),
    ).toBe("smooth");

    await page.getByRole("link", { name: /五类 Middleware 职责/ }).click();
    await expect(page).toHaveURL(/#five-groups-one-run$/);
    await expect
      .poll(() =>
        page.locator("#five-groups-one-run").evaluate((node) => {
          const top = Math.round(node.getBoundingClientRect().top);
          return top >= 70 && top <= 110;
        }),
      )
      .toBe(true);

    const reduced = await browser.newContext({ reducedMotion: "reduce" });
    const reducedPage = await reduced.newPage();
    await reducedPage.goto("/chapter/04");
    expect(
      await reducedPage.locator("html").evaluate((node) => getComputedStyle(node).scrollBehavior),
    ).toBe("auto");
    await reduced.close();
  });

  test("renders relationship-specific architecture diagrams without mobile overflow", async ({
    page,
  }) => {
    const diagrams = [
      ["01", "从教学命令到 DeerFlow 运行边界"],
      ["02", "一条 Run 的创建与事件返回时序"],
      ["03", "模型与工具怎样形成一轮又一轮"],
      ["04", "Middleware 如何包装模型与工具调用"],
      ["06", "长期记忆的召回与捕获是两条路"],
      ["09", "一个线程里的三类文件空间"],
      ["10", "同一个 run_id 周围的四份事实"],
    ] as const;

    await page.setViewportSize({ width: 390, height: 844 });
    for (const [chapter, name] of diagrams) {
      await page.goto(`/chapter/${chapter}`);
      await expect(page.getByRole("figure", { name })).toBeVisible();
      const dimensions = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      expect(dimensions.scrollWidth).toBe(dimensions.clientWidth);
    }
  });

  test("follows one teaching command into the real DeerFlow runtime", async ({ page }) => {
    await page.goto("/chapter/01");

    const trace = page.getByRole("region", { name: "本章命令追踪" });
    await expect(trace).toBeVisible();
    await expect(trace).toContainText("deerflow --thread sales-review --mode ultra");
    await expect(trace).toContainText("这是贯穿全书的教学写法，并非 DeerFlow 提供的 CLI");
    await expect(page.locator("#chapter-article")).toContainText(
      "thread.submit → POST /runs/stream → start_run → run_agent → agent.astream",
    );
  });

  test("renders the cover and all chapter links", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "读懂 DeerFlow" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "十章，拆开同一条命令" })).toBeVisible();
    await expect(page.locator("[data-book-chapter]")).toHaveCount(10);
    await expect(page.getByRole("link", { name: /请求如何创建并启动一条 Run/ })).toHaveAttribute(
      "href",
      "/chapter/02/",
    );
  });

  test("serves the official DeerFlow favicon", async ({ page }) => {
    await page.goto("/chapter/03");

    const icon = page.locator('link[rel="icon"]');
    await expect(icon).toHaveCount(1);
    const href = await icon.getAttribute("href");
    expect(href).toMatch(/^\/favicon\.ico(?:\?.*)?$/);

    const response = await page.request.get(href!);
    expect(response.ok()).toBe(true);
    const body = await response.body();
    expect([...body.subarray(0, 4)]).toEqual([0, 0, 1, 0]);
  });

  test("puts Middleware and Memory in the main learning path", async ({ page }) => {
    await page.goto("/chapter/04");
    await expect(
      page.getByRole("heading", { name: "Middleware 如何控制 Agent 的每一步" }),
    ).toBeVisible();
    await expect(
      page.getByRole("figure", { name: "Middleware 介入一次 Run 的四个位置" }),
    ).toBeVisible();

    await page.goto("/chapter/06");
    await expect(page.getByRole("heading", { name: "DeerFlow 如何读写长期 Memory" })).toBeVisible();
    await expect(page.getByText("06 / 10", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("link", { name: /查看.*openviking_manager\.py.*源码/ }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /^上一章 · 05 / })).toBeVisible();
    await expect(page.getByRole("link", { name: /^下一章 · 07 / })).toBeVisible();
  });

  test("switches theme and enters English summaries from the cover", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("deerflow-book-theme", "dark");
    });
    await page.goto("/");

    await page.getByRole("button", { name: "切换为浅色模式" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-book-theme", "light");
    await expect(page.getByRole("link", { name: "Read English summaries" })).toHaveAttribute(
      "href",
      "/en/chapter/01/",
    );
  });

  test("renders a complete chapter route", async ({ page }) => {
    await page.goto("/chapter/02");
    await expect(page.getByRole("heading", { name: "请求如何创建并启动一条 Run" })).toBeVisible();
    await expect(page.getByText("Gateway 先保存运行记录，再由 Worker 执行 Agent")).toBeVisible();

    const tokenColors = await page
      .locator(".book-code .shiki span[style]")
      .evaluateAll((tokens) => [...new Set(tokens.map((token) => getComputedStyle(token).color))]);
    expect(tokenColors.length).toBeGreaterThanOrEqual(4);
  });

  test("renders source lines at the configured code line height", async ({ page }) => {
    await page.goto("/chapter/02");

    const metrics = await page
      .locator(".book-code:not(.is-compact)")
      .first()
      .evaluate((figure) => {
        const pre = figure.querySelector("pre")!;
        const lines = [...figure.querySelectorAll(".line")].slice(0, 4);
        const tops = lines.map((line) => line.getBoundingClientRect().top);
        return {
          configuredLineHeight: Number.parseFloat(getComputedStyle(pre).lineHeight),
          renderedLineGaps: tops.slice(1).map((top, index) => top - tops[index]),
        };
      });

    expect(metrics.renderedLineGaps.length).toBeGreaterThan(0);
    for (const gap of metrics.renderedLineGaps) {
      expect(Math.abs(gap - metrics.configuredLineHeight)).toBeLessThanOrEqual(1);
    }
  });

  test("renders editorial key points without looking or behaving like links", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("deerflow-book-theme", "dark");
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/chapter/02");

    const keyPoint = page.locator("mark.book-key-point").first();
    await expect(keyPoint).toBeVisible();
    const darkStyle = await keyPoint.evaluate((node) => ({
      backgroundImage: getComputedStyle(node).backgroundImage,
      cursor: getComputedStyle(node).cursor,
    }));
    expect(darkStyle.backgroundImage).not.toBe("none");
    expect(darkStyle.cursor).not.toBe("pointer");

    await page.getByRole("button", { name: "切换为浅色模式" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-book-theme", "light");
    expect(await keyPoint.evaluate((node) => getComputedStyle(node).backgroundImage)).not.toBe(
      "none",
    );

    const dimensions = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(dimensions.scrollWidth).toBe(dimensions.clientWidth);
  });

  test("connects prose claims to exact source lines", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("deerflow-book-theme", "dark");
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/chapter/02");

    const section = page.locator("#browser-submit");
    const sourceReading = section.locator(".book-source-reading");
    await expect(sourceReading.getByRole("region", { name: "源码阅读提示" })).toBeVisible();
    await expect(sourceReading.locator(".book-source-guide li")).toHaveCount(2);
    await expect(sourceReading.locator(".book-source-guide li").first()).toContainText(/^L\d+/);
    await expect(sourceReading.locator(".book-source-conclusion")).toContainText("从代码得到");

    const firstLineNumber = await sourceReading
      .locator(".book-code .line")
      .first()
      .evaluate((line) => getComputedStyle(line, "::before").content);
    expect(firstLineNumber).not.toBe("none");
    expect(firstLineNumber).not.toBe('""');

    const firstParagraph = section.locator(":scope > p").first();
    await expect(firstParagraph.locator("code.book-inline-code")).not.toHaveCount(0);
    await expect(firstParagraph).toContainText(
      "上一章的 sales-notes.pdf 已经成为线程附件。用户点击发送，请求生成 /mnt/user-data/outputs/sales-review.md。",
    );

    const typography = await section.evaluate((node) => ({
      heading: getComputedStyle(node.querySelector("h2")!).fontFamily,
      paragraph: getComputedStyle(node.querySelector(":scope > p")!).fontFamily,
    }));
    expect(typography.heading).toMatch(/PingFang|Microsoft YaHei|Noto Sans|system-ui|Segoe UI/);
    expect(typography.paragraph).not.toMatch(/^"?Songti SC/);

    const dimensions = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(dimensions.scrollWidth).toBe(dimensions.clientWidth);
  });

  test("connects every chapter three source excerpt to the execution narrative", async ({
    page,
  }) => {
    await page.goto("/chapter/03");

    const runtimeConfig = page.locator("#factory-not-singleton .book-source-reading");
    await expect(runtimeConfig.locator("xpath=preceding-sibling::*[1]")).toContainText(
      "_get_runtime_config",
    );
    await expect(runtimeConfig.locator("xpath=following-sibling::*[1]")).toContainText(
      "合并后的 cfg",
    );

    const modelSelection = page.locator("#model-selection .book-source-reading");
    await expect(modelSelection.locator("xpath=preceding-sibling::*[1]")).toContainText(
      "不存在的模型名称",
    );
    await expect(modelSelection.locator("xpath=following-sibling::*[1]")).toContainText(
      "requested_model_name",
    );
    await expect(modelSelection.locator("xpath=following-sibling::*[1]")).toContainText(
      "default_model_name",
    );

    const loop = page.locator("#agent-loop .book-source-reading");
    await expect(loop).toContainText("create_agent");
    await expect(loop.locator("xpath=preceding-sibling::*[1]")).toContainText("真正的装配点");
    await expect(loop.locator("xpath=following-sibling::*[1]")).toContainText("这五项输入");

    await expect(page.getByRole("heading", { name: "中间件顺序如何影响执行" })).toHaveCount(0);
  });

  test("wraps every source excerpt in a source narrative bridge", async ({ page }) => {
    const sourceCounts = [4, 4, 4, 5, 5, 5, 4, 4, 5, 5];

    for (const [index, sourceCount] of sourceCounts.entries()) {
      const slug = String(index + 1).padStart(2, "0");
      await page.goto(`/chapter/${slug}`);

      const sources = page.locator(".book-source-reading");
      await expect(sources).toHaveCount(sourceCount);

      for (let sourceIndex = 0; sourceIndex < sourceCount; sourceIndex += 1) {
        const source = sources.nth(sourceIndex);
        await expect(source.locator("xpath=preceding-sibling::*[1]")).toHaveAttribute(
          "data-source-bridge",
          "setup",
        );
        await expect(source.locator("xpath=following-sibling::*[1]")).toHaveAttribute(
          "data-source-bridge",
          "takeaway",
        );
      }
    }
  });

  test("uses readable mixed-language typography", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("deerflow-book-theme", "dark");
    });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/chapter/02");

    const metrics = await page.locator("#normalize-and-register").evaluate((section) => {
      const paragraph = section.querySelector(":scope > p:nth-of-type(2)")!;
      const inlineCode = paragraph.querySelector("code.book-inline-code")!;
      const heading = section.querySelector("h2")!;
      const paragraphStyle = getComputedStyle(paragraph);
      const codeStyle = getComputedStyle(inlineCode);
      const headingStyle = getComputedStyle(heading);

      return {
        codeBorder: codeStyle.borderTopWidth,
        codeFont: codeStyle.fontFamily,
        codeFontSize: Number.parseFloat(codeStyle.fontSize),
        codeLineHeight: Number.parseFloat(codeStyle.lineHeight),
        headingFont: headingStyle.fontFamily,
        paragraphFontSize: Number.parseFloat(paragraphStyle.fontSize),
        paragraphLineHeight: Number.parseFloat(paragraphStyle.lineHeight),
      };
    });

    expect(metrics.paragraphLineHeight / metrics.paragraphFontSize).toBeGreaterThanOrEqual(1.7);
    expect(metrics.paragraphLineHeight / metrics.paragraphFontSize).toBeLessThanOrEqual(1.82);
    expect(metrics.headingFont).toMatch(
      /PingFang|Microsoft YaHei|Noto Sans|Source Han Sans|system-ui|Segoe UI/,
    );
    expect(metrics.codeFont).toMatch(/SFMono|JetBrains Mono|Consolas|Liberation Mono|Menlo/);
    expect(metrics.codeFontSize / metrics.paragraphFontSize).toBeGreaterThanOrEqual(0.86);
    expect(metrics.codeFontSize / metrics.paragraphFontSize).toBeLessThanOrEqual(0.9);
    expect(metrics.codeBorder).toBe("0px");
    expect(metrics.codeLineHeight / metrics.codeFontSize).toBeGreaterThanOrEqual(1.7);
    expect(metrics.codeLineHeight).toBeLessThanOrEqual(metrics.paragraphLineHeight);
  });

  test("renders an accessible four-step concept diagram", async ({ page }) => {
    await page.goto("/chapter/05");

    const diagram = page.getByRole("figure", { name: "同一轮模型请求的六个来源" });
    await expect(diagram).toBeVisible();
    await expect(diagram.locator("li")).toHaveCount(4);
    await expect(diagram).toContainText("稳定层");
    await expect(diagram).toContainText("预算层");
  });

  test("renders loop and layered concept diagrams", async ({ page }) => {
    await page.goto("/chapter/03");
    await expect(page.getByRole("figure", { name: "模型—工具循环中的状态变化" })).toHaveClass(
      /is-loop/,
    );

    await page.goto("/chapter/10");
    const layers = page.getByRole("figure", { name: "同一个 run_id 的四份事实" });
    await expect(layers).toHaveClass(/is-layers/);
    await expect(layers.getByRole("list")).toBeVisible();
  });

  test("backs every chapter four section with real source", async ({ page }) => {
    await page.goto("/chapter/04");

    await expect(page.locator("#chapter-article .book-code")).toHaveCount(5);
    await expect(
      page.getByRole("link", { name: /查看.*tool_error_handling_middleware\.py.*源码/ }).first(),
    ).toBeVisible();
  });

  test("switches every syntax token to the matching theme palette", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("deerflow-book-theme", "dark");
    });
    await page.goto("/chapter/02");

    const colors = () =>
      page
        .locator(".book-code .shiki span[style]")
        .evaluateAll((tokens) => [
          ...new Set(tokens.map((token) => getComputedStyle(token).color)),
        ]);

    const darkColors = await colors();
    await page.getByRole("button", { name: "切换为浅色模式" }).click();
    const lightColors = await colors();

    expect(darkColors.length).toBeGreaterThanOrEqual(4);
    expect(lightColors.length).toBeGreaterThanOrEqual(4);
    expect(lightColors).not.toEqual(darkColors);
  });

  test("animates route changes without delaying chapter navigation", async ({ page }) => {
    await page.goto("/chapter/02");
    await page.evaluate(() => {
      const animationNames: string[] = [];
      document.addEventListener("animationstart", (event) =>
        animationNames.push(event.animationName),
      );
      Object.assign(window, { __bookRouteAnimations: animationNames });
    });
    await page.getByRole("link", { name: /^下一章 · 03 模型与工具如何完成一项任务$/ }).click();

    await expect(page).toHaveURL(/\/chapter\/03\/?$/, { timeout: 15_000 });
    await expect(
      page.getByRole("heading", { name: "模型与工具如何完成一项任务", exact: true }),
    ).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as typeof window & { __bookRouteAnimations?: string[] })
              .__bookRouteAnimations ?? [],
        ),
      )
      .toContain("book-route-enter");
  });

  test("keeps fixed reading controls anchored after a route transition", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/chapter/02");
    await page.getByRole("link", { name: /^下一章 · 03 模型与工具如何完成一项任务$/ }).click();
    await expect(page).toHaveURL(/\/chapter\/03\/?$/, { timeout: 15_000 });

    await page.evaluate(() => window.scrollTo(0, 1200));
    const progressPosition = await page.locator(".book-progress").evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        expectedTop: Number.parseFloat(style.top),
        renderedTop: Math.round(element.getBoundingClientRect().top),
      };
    });
    expect(progressPosition.renderedTop).toBe(progressPosition.expectedTop);

    await page.getByRole("button", { name: "打开本章目录" }).click();
    const layerTop = await page
      .getByTestId("mobile-toc")
      .evaluate((element) => Math.round(element.getBoundingClientRect().top));
    expect(layerTop).toBe(0);
  });

  test("chapter cards respond to hover and keyboard focus", async ({ browser, page }) => {
    await page.goto("/chapter/02");
    const card = page.getByRole("link", {
      name: /^上一章 · 01 DeerFlow 如何执行一项任务$/,
    });
    await card.scrollIntoViewIfNeeded();

    const style = () =>
      card.evaluate((element) => {
        const computed = getComputedStyle(element);
        return {
          background: computed.backgroundColor,
          border: computed.borderTopColor,
          outline: computed.outlineStyle,
          transform: computed.transform,
        };
      });
    const rest = await style();
    await card.hover();
    const hovered = await style();

    expect(hovered.background).not.toBe(rest.background);
    expect(hovered.border).not.toBe(rest.border);
    expect(hovered.transform).not.toBe("none");

    await card.focus();
    expect((await style()).outline).not.toBe("none");

    const reduced = await browser.newContext({ reducedMotion: "reduce" });
    const reducedPage = await reduced.newPage();
    await reducedPage.goto("/chapter/02");
    const reducedCard = reducedPage.getByRole("link", {
      name: /^上一章 · 01 DeerFlow 如何执行一项任务$/,
    });
    await reducedCard.hover();
    const reducedStyle = await reducedCard.evaluate((element) => {
      const computed = getComputedStyle(element);
      return {
        duration: Number.parseFloat(computed.transitionDuration) * 1000,
        transform: computed.transform,
      };
    });
    expect(reducedStyle.duration).toBeLessThanOrEqual(1);
    expect(reducedStyle.transform).toBe("none");
    await reduced.close();
  });

  test("lets the only chapter destination fill the pager", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/chapter/01");

    const pager = page.getByRole("navigation", { name: "章节导航" });
    const destinations = pager.getByRole("link");
    await expect(destinations).toHaveCount(1);
    await expect(pager.locator(":scope > span:empty")).toHaveCount(0);

    const pagerBox = await pager.boundingBox();
    const destinationBox = await destinations.first().boundingBox();
    expect(pagerBox).not.toBeNull();
    expect(destinationBox).not.toBeNull();
    expect(Math.abs(destinationBox!.width - pagerBox!.width)).toBeLessThanOrEqual(1);

    await page.goto("/chapter/02");
    await expect(page.getByRole("navigation", { name: "章节导航" }).getByRole("link")).toHaveCount(
      2,
    );

    await page.goto("/chapter/10");
    await expect(page.getByRole("navigation", { name: "章节导航" }).getByRole("link")).toHaveCount(
      2,
    );
  });

  test("disables page transition motion when reduced motion is requested", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/chapter/02");

    const durations = await page.locator(".book-route-transition").evaluate((element) => {
      const route = getComputedStyle(element.querySelector(".book-reader-grid")!);
      const sweep = getComputedStyle(element, "::before");
      return [route.animationDuration, sweep.animationDuration].map(
        (duration) => Number.parseFloat(duration) * 1000,
      );
    });
    expect(durations.every((duration) => duration <= 1)).toBe(true);
    await context.close();
  });

  test("pins and copies source while keeping theme preference", async ({ page }) => {
    await page.addInitScript(() => {
      if (!window.localStorage.getItem("deerflow-book-theme")) {
        window.localStorage.setItem("deerflow-book-theme", "dark");
      }
    });
    await page.goto("/chapter/02");

    await page
      .getByRole("button", { name: /钉住.*源码/ })
      .first()
      .click();
    await expect(page.getByTestId("pinned-code")).toBeVisible();
    await expect(page.getByTestId("pinned-code")).toContainText("thread_runs.py");
    await expect(page.getByTestId("pinned-code").locator(".shiki span[style]")).not.toHaveCount(0);

    await page
      .getByRole("button", { name: /复制.*源码/ })
      .first()
      .click();
    await expect(page.getByRole("button", { name: "源码已复制" }).first()).toBeVisible();

    await page.getByRole("button", { name: "切换为浅色模式" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-book-theme", "light");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-book-theme", "light");
  });

  test("opens an accessible mobile contents dialog without page overflow", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/chapter/05");

    const menuButton = page.getByRole("button", { name: "打开本章目录" });
    await menuButton.click();
    await expect(page.getByTestId("mobile-toc")).toBeVisible();
    await expect(page.getByRole("dialog", { name: "本章目录" })).toBeFocused();
    await expect(page.getByRole("link", { name: /摘要如何缩短模型上下文/ })).toBeVisible();

    await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("link", { name: /本章小结/ })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(page.getByTestId("mobile-toc")).toHaveCount(0);
    await expect(menuButton).toBeFocused();

    const dimensions = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(dimensions.scrollWidth).toBe(dimensions.clientWidth);
  });

  test("keeps the article readable at tablet widths", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto("/chapter/02");

    const articleWidth = await page
      .locator("#chapter-article")
      .evaluate((element) => Math.round(element.getBoundingClientRect().width));
    expect(articleWidth).toBeGreaterThanOrEqual(680);
  });

  test("offers an honest English summary and accessible reading navigation", async ({ page }) => {
    await page.goto("/chapter/01");
    await page.getByRole("link", { name: "Switch to English" }).click();

    await expect(page).toHaveURL(/\/en\/chapter\/01\/?$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { name: "What DeerFlow Is" })).toBeVisible();
    await expect(page.getByText("English summary", { exact: true })).toBeVisible();
    await expect(
      page.getByText("DeerFlow is an open-source super-agent harness", { exact: false }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: /先改掉一个旧印象/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "阅读完整中文章节" })).toHaveAttribute(
      "href",
      "/chapter/01/",
    );
    await expect(
      page.getByRole("link", { name: /Next chapter.*The Life of a Task/ }),
    ).toBeVisible();

    await page.keyboard.press("Home");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "跳到正文" })).toBeFocused();
  });

  test("keeps chapter anchors available without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/chapter/05");

    await expect(page.getByRole("navigation", { name: "本章目录" })).toBeVisible();
    await expect(page.getByRole("link", { name: /摘要如何缩短模型上下文/ })).toHaveAttribute(
      "href",
      "#summarization-is-state-transition",
    );

    const codeColors = await page
      .locator(".book-code")
      .first()
      .evaluate((card) => {
        const token = card.querySelector<HTMLElement>(".shiki span[style]");
        return {
          background: getComputedStyle(card).backgroundColor,
          token: token ? getComputedStyle(token).color : null,
        };
      });
    expect(codeColors).toEqual({
      background: "rgb(25, 25, 28)",
      token: "rgb(126, 169, 232)",
    });
    await context.close();
  });
});
