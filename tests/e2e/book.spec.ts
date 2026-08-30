import { expect, test } from "@playwright/test";

test.describe("three-chapter DeerFlow Book", () => {
  test("states the exact DeerFlow main revision used by the book", async ({ page }) => {
    await page.goto("/chapter/01");

    const baseline = page.getByRole("complementary", { name: "源码分析基线" });
    await expect(baseline).toContainText("DeerFlow main");
    await expect(baseline).toContainText("a94b2d88973d9b16ca1e562061fbb7e38c957820");
    await expect(baseline).toContainText("2026 年 8 月 27 日");
    await expect(baseline).toContainText("后续 main 可能变化");
    await expect(baseline.getByRole("link", { name: /查看该提交/ })).toHaveAttribute(
      "href",
      "https://github.com/bytedance/deer-flow/commit/a94b2d88973d9b16ca1e562061fbb7e38c957820",
    );
  });

  test("presents exactly one reading map, one mental model, and one end-to-end trace", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "读懂 DeerFlow" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "三章，跟完同一项任务" })).toBeVisible();
    await expect(page.locator("[data-book-chapter]")).toHaveCount(3);
    await expect(page.getByRole("link", { name: /从这里开始/ })).toHaveAttribute(
      "href",
      "/chapter/00/",
    );
    await expect(page.getByRole("link", { name: /DeerFlow 是什么/ })).toHaveAttribute(
      "href",
      "/chapter/01/",
    );
    await expect(page.getByRole("link", { name: /一次任务的完整执行/ })).toHaveAttribute(
      "href",
      "/chapter/02/",
    );
  });

  test("serves all three chapters with a dynamic chapter count", async ({ page }) => {
    const chapters = [
      ["00", "从这里开始"],
      ["01", "DeerFlow 是什么"],
      ["02", "一次任务的完整执行"],
    ] as const;

    for (const [slug, heading] of chapters) {
      await page.goto(`/chapter/${slug}`);
      await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
      await expect(page.getByText(`${slug} / 02`, { exact: true })).toBeVisible();
      await expect(page.locator("#chapter-article")).toContainText("sales-notes.pdf");
      await expect(page.locator("#chapter-article")).toContainText("sales-review.md");
    }

    const missing = await page.request.get("/chapter/03");
    expect(missing.status()).toBe(404);
  });

  test("walks the end-to-end chapter in runtime order", async ({ page }) => {
    await page.goto("/chapter/02");

    const article = (await page.locator("#chapter-article > section").allInnerTexts()).join("\n");
    const terms = [
      "thread.submit",
      "RunRecord",
      "run_agent",
      "agent.astream",
      "present_files",
      "sales-review.md",
    ];
    expect(terms.every((term) => article.includes(term))).toBe(true);
    await expect(page.locator(".book-flow-anchor.is-core code")).toHaveText([
      "thread.submit",
      "stream_run → start_run",
      "run_agent",
      "agent_factory → create_agent",
      "agent.astream",
      "worker settlement → publish_end",
    ]);

    for (const concept of [
      "Middleware",
      "Memory",
      "OpenViking",
      "Sub-agent",
      "Sandbox",
      "Artifact",
      "Checkpoint",
      "RunEventStore",
      "StreamBridge",
    ]) {
      await expect(page.locator("#chapter-article")).toContainText(concept);
    }
  });

  test("shows the real core call stack and attaches details to it", async ({ page }) => {
    await page.goto("/chapter/02");

    const stack = page.locator(".book-core-call-stack");
    await expect(stack).toBeVisible();
    await expect(stack.locator("li")).toHaveCount(12);
    await expect(stack.locator("li").first()).toContainText("thread.submit");
    await expect(stack.locator("li").last()).toContainText("bridge.publish_end");
    await expect(stack.getByRole("link", { name: /agent\.astream/ })).toHaveAttribute(
      "href",
      "#agent-stream-loop",
    );
    await expect(stack.getByRole("link", { name: /_get_runtime_config/ })).toHaveAttribute(
      "href",
      "#agent-factory-builds-graph",
    );

    await expect(page.locator(".book-flow-anchor.is-core").first()).toContainText("阶段 01");
    await expect(page.locator(".book-flow-anchor.is-branch").first()).toContainText("传输边界");
  });

  test("embeds plain source evidence between connected prose", async ({ page }) => {
    await page.goto("/chapter/02");

    await expect(page.locator(".book-source-reading")).toHaveCount(14);
    await expect(page.locator(".book-source-guide, .book-source-conclusion")).toHaveCount(0);

    const section = page.locator("#gateway-admits-run");
    const source = section.locator(".book-source-reading");
    await expect(source.locator("xpath=preceding-sibling::*[1]")).toContainText("create_or_reject");
    await expect(source.locator("xpath=following-sibling::*[1]")).toContainText(
      "idempotency_reused",
    );
    await expect(source.getByRole("link", { name: /services\.py.*源码/ })).toHaveAttribute(
      "href",
      /blob\/a94b2d88973d9b16ca1e562061fbb7e38c957820/,
    );
  });

  test("renders readable syntax colors and compact source line spacing", async ({ page }) => {
    await page.goto("/chapter/02");

    const card = page.locator(".book-code:not(.is-compact)").first();
    const colors = await card
      .locator(".shiki span[style]")
      .evaluateAll((tokens) => [...new Set(tokens.map((token) => getComputedStyle(token).color))]);
    expect(colors.length).toBeGreaterThanOrEqual(4);

    const metrics = await card.evaluate((figure) => {
      const pre = figure.querySelector("pre")!;
      const lines = [...figure.querySelectorAll(".line")].slice(0, 4);
      const tops = lines.map((line) => line.getBoundingClientRect().top);
      return {
        configured: Number.parseFloat(getComputedStyle(pre).lineHeight),
        gaps: tops.slice(1).map((top, index) => top - tops[index]),
      };
    });
    expect(metrics.gaps.length).toBeGreaterThan(0);
    for (const gap of metrics.gaps)
      expect(Math.abs(gap - metrics.configured)).toBeLessThanOrEqual(1);
  });

  test("marks optional asides as nested contents and scrolls to them smoothly", async ({
    page,
  }) => {
    await page.goto("/chapter/02");

    const link = page.getByRole("link", { name: /条件机制只在触发时介入/ });
    await expect(link).toHaveClass(/is-nested/);
    await expect(link).toHaveClass(/is-aside/);
    await link.click();
    await expect(page).toHaveURL(/#conditional-runtime-mechanisms$/);
    await expect
      .poll(() =>
        page.locator("#conditional-runtime-mechanisms").evaluate((node) => {
          const top = Math.round(node.getBoundingClientRect().top);
          return top >= 70 && top <= 110;
        }),
      )
      .toBe(true);

    await expect(link).toHaveClass(/is-active/);
    const activeColor = await link.evaluate((node) => getComputedStyle(node).color);
    const inactiveAsideColor = await page
      .getByRole("link", { name: /SSE 传输事件，不执行模型/ })
      .evaluate((node) => getComputedStyle(node).color);
    expect(activeColor).not.toBe(inactiveAsideColor);
  });

  test("keeps diagrams and source cards inside a narrow mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/chapter/02");

    const fullFlow = page.getByRole("figure", {
      name: "一次 DeerFlow 任务的六阶段执行流程",
    });
    await expect(fullFlow).toBeVisible();
    await expect(fullFlow.locator(".book-execution-flow > li")).toHaveCount(6);
    await expect(page.locator("#conditional-runtime-mechanisms")).toHaveClass(/book-section-aside/);
    const dimensions = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(dimensions.scrollWidth).toBe(dimensions.clientWidth);
  });

  test("opens an accessible mobile contents dialog", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/chapter/02");

    const button = page.getByRole("button", { name: "打开本章目录" });
    await button.click();
    await expect(page.getByRole("dialog", { name: "本章目录" })).toBeFocused();
    const nested = page.getByRole("link", { name: /条件机制只在触发时介入/ });
    await expect(nested).toBeVisible();
    await expect(nested).toHaveClass(/is-nested/);
    expect(
      await nested.evaluate((node) => Number.parseFloat(getComputedStyle(node).paddingLeft)),
    ).toBeGreaterThan(0);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("mobile-toc")).toHaveCount(0);
    await expect(button).toBeFocused();
  });

  test("renders the source-true upload, persistence, delivery, and stream boundaries", async ({
    page,
  }) => {
    await page.goto("/chapter/02");

    const article = page.locator("#chapter-article");
    for (const boundary of [
      "sales-notes.md",
      "glob(pattern='**/*.md'",
      "RunStore",
      "run.delivery",
      "bridge.publish_end",
    ]) {
      await expect(article).toContainText(boundary);
    }

    const overview = page.getByRole("figure", {
      name: "一次 DeerFlow 任务的六阶段执行流程",
    });
    await expect(overview).toContainText("新受理时的 worker");
    await expect(overview).toContainText("pending → running");
    await expect(overview).not.toContainText("取得运行所有权");

    const fileMap = page.getByRole("figure", { name: "文件从输入区走到交付列表" });
    await expect(fileMap).toContainText("sales-notes.pdf → sales-notes.md");
    await expect(fileMap).toContainText("规范化的 output 路径字符串");
    await expect(fileMap).not.toContainText("absolutePath + metadata");

    for (const falseClaim of [
      "Memory 在模型调用前召回",
      "RunStatus.success",
      "终态 + receipt + 可恢复结果",
    ]) {
      await expect(overview).not.toContainText(falseClaim);
    }
  });

  test("animates chapter navigation and preserves pager hover feedback", async ({ page }) => {
    await page.goto("/chapter/01");
    const next = page.getByRole("link", { name: /^下一章 · 02 一次任务的完整执行$/ });
    await next.scrollIntoViewIfNeeded();

    const resting = await next.evaluate((node) => ({
      background: getComputedStyle(node).backgroundColor,
      transform: getComputedStyle(node).transform,
    }));
    await next.hover();
    const hovered = await next.evaluate((node) => ({
      background: getComputedStyle(node).backgroundColor,
      transform: getComputedStyle(node).transform,
    }));
    expect(hovered.background).not.toBe(resting.background);
    expect(hovered.transform).not.toBe("none");

    await next.click();
    await expect(page).toHaveURL(/\/chapter\/02\/?$/);
    await expect(page.getByRole("heading", { name: "一次任务的完整执行" })).toBeVisible();
    expect(
      await page
        .locator(".book-reader-grid")
        .evaluate((node) => getComputedStyle(node).animationName),
    ).toContain("book-route-enter");
  });

  test("respects reduced motion", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/chapter/02");

    expect(
      await page.locator("html").evaluate((node) => getComputedStyle(node).scrollBehavior),
    ).toBe("auto");
    const duration = await page
      .locator(".book-reader-grid")
      .evaluate((node) => Number.parseFloat(getComputedStyle(node).animationDuration) * 1000);
    expect(duration).toBeLessThanOrEqual(1);
    await context.close();
  });

  test("pins and copies real source while keeping the selected theme", async ({ page }) => {
    await page.addInitScript(() => {
      if (!window.localStorage.getItem("deerflow-book-theme")) {
        window.localStorage.setItem("deerflow-book-theme", "dark");
      }
    });
    await page.goto("/chapter/02");

    await expect(page.getByTestId("pinned-code")).toContainText("uploads.py");
    await page
      .locator("#submit-input")
      .getByRole("button", { name: /复制.*thread\.submit.*源码/ })
      .click();
    await expect(page.getByRole("button", { name: "源码已复制" })).toBeVisible();

    await page.getByRole("button", { name: "切换为浅色模式" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-book-theme", "light");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-book-theme", "light");
  });

  test("expands pinned source from anywhere in its rail without creating page overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/chapter/02");

    const pinned = page.getByTestId("pinned-code");
    const before = await pinned.evaluate((node) => node.getBoundingClientRect().toJSON());
    await page.locator(".book-pin-heading").hover();
    await expect
      .poll(() => pinned.evaluate((node) => node.getBoundingClientRect().width))
      .toBeGreaterThan(before.width + 150);

    const expanded = await pinned.evaluate((node) => node.getBoundingClientRect().toJSON());
    expect(Math.abs(expanded.left - before.left)).toBeLessThanOrEqual(1);
    expect(expanded.right).toBeLessThanOrEqual(1896);

    const dimensions = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(dimensions.scrollWidth).toBe(dimensions.clientWidth);

    await page.mouse.move(20, 20);
    await expect
      .poll(() => pinned.evaluate((node) => node.getBoundingClientRect().width))
      .toBeLessThanOrEqual(before.width + 1);
    await pinned.getByRole("button", { name: /复制.*源码/ }).focus();
    await expect
      .poll(() => pinned.evaluate((node) => node.getBoundingClientRect().width))
      .toBeGreaterThan(before.width + 150);
  });

  test("does not gate pinned source expansion on the reported pointer capability", async ({
    browser,
  }, testInfo) => {
    const context = await browser.newContext({
      hasTouch: true,
      viewport: { width: 1728, height: 979 },
    });
    const page = await context.newPage();
    const baseURL = String(testInfo.project.use.baseURL ?? "http://127.0.0.1:3100");
    await page.goto(`${baseURL}/chapter/02`);

    const pinned = page.getByTestId("pinned-code");
    const before = await pinned.evaluate((node) => node.getBoundingClientRect().width);
    await page.locator(".book-pin-heading").hover();
    expect(await page.evaluate(() => matchMedia("(pointer: fine)").matches)).toBe(false);
    expect(await page.locator(".book-pin-rail").evaluate((node) => node.matches(":hover"))).toBe(
      true,
    );
    await expect
      .poll(() => pinned.evaluate((node) => node.getBoundingClientRect().width))
      .toBeGreaterThan(before + 100);

    await context.close();
  });

  test("offers honest English summaries from the three-chapter shell", async ({ page }) => {
    await page.goto("/chapter/01");
    await page.getByRole("link", { name: "Switch to English" }).click();

    await expect(page).toHaveURL(/\/en\/chapter\/01\/?$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { name: "What DeerFlow Is" })).toBeVisible();
    await expect(page.getByText("English summary", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /Previous chapter.*Start Here/ })).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Next chapter.*One Task, End to End/ }),
    ).toBeVisible();
  });
});
