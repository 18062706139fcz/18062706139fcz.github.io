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

    await page.getByRole("link", { name: /五组职责/ }).click();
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
      ["04", "Middleware 怎样包住模型与工具"],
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
    await expect(trace).toContainText("教学缩写，不是 DeerFlow 已发布的 CLI");
    await expect(page.locator("#chapter-article")).toContainText(
      "thread.submit → POST /runs/stream → start_run → run_agent → agent.astream",
    );
  });

  test("renders the cover and all chapter links", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "读懂 DeerFlow" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "十章，拆开同一条命令" })).toBeVisible();
    await expect(page.locator("[data-book-chapter]")).toHaveCount(10);
    await expect(page.getByRole("link", { name: /这条命令如何变成一次 Run/ })).toHaveAttribute(
      "href",
      "/chapter/02/",
    );
  });

  test("puts Middleware and Memory in the main learning path", async ({ page }) => {
    await page.goto("/chapter/04");
    await expect(page.getByRole("heading", { name: "--mode ultra 怎样改变每一步" })).toBeVisible();
    await expect(page.getByRole("figure", { name: "一条 Run 穿过四类控制关卡" })).toBeVisible();

    await page.goto("/chapter/06");
    await expect(
      page.getByRole("heading", { name: "第二次执行时，Memory 记得什么" }),
    ).toBeVisible();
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
    await expect(page.getByRole("heading", { name: "这条命令如何变成一次 Run" })).toBeVisible();
    await expect(page.getByText("按下回车以后，先登记工作，再启动 Agent")).toBeVisible();

    const tokenColors = await page
      .locator(".book-code .shiki span[style]")
      .evaluateAll((tokens) => [...new Set(tokens.map((token) => getComputedStyle(token).color))]);
    expect(tokenColors.length).toBeGreaterThanOrEqual(4);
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
    await expect(
      page.getByRole("figure", { name: "一轮不是一次回答，而是一次状态变化" }),
    ).toHaveClass(/is-loop/);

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
    await page.getByRole("link", { name: /^下一章 · 03 引号里的目标如何一步步做完$/ }).click();

    await expect(page).toHaveURL(/\/chapter\/03\/?$/, { timeout: 15_000 });
    await expect(
      page.getByRole("heading", { name: "引号里的目标如何一步步做完", exact: true }),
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
    await page.getByRole("link", { name: /^下一章 · 03 引号里的目标如何一步步做完$/ }).click();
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
    await expect(page.getByRole("link", { name: /状态快照：摘要前后/ })).toBeVisible();

    await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("link", { name: /检查你是否真的懂了/ })).toBeFocused();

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
    await expect(page.getByRole("link", { name: /状态快照：摘要前后/ })).toHaveAttribute(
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
