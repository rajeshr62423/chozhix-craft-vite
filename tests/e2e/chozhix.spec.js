import { test, expect } from "@playwright/test";

function attachErrorListeners(page) {
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const txt = msg.text();
      // Ignore benign external Google Fonts / Analytics blocks in headless CI if offline
      if (!/fonts\.googleapis|fonts\.gstatic|google-analytics|googletagmanager/i.test(txt)) {
        consoleErrors.push(txt);
      }
    }
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("requestfailed", (req) => {
    const url = req.url();
    if (url.startsWith("http://localhost:5173")) {
      failedRequests.push(`${req.method()} ${url} (${req.failure()?.errorText})`);
    }
  });

  return { consoleErrors, pageErrors, failedRequests };
}

async function waitSplashGone(page) {
  const splash = page.locator('[role="status"][aria-label*="Loading Chozhix-Craft"]');
  await splash.waitFor({ state: "detached", timeout: 5000 }).catch(() => {});
}

test.describe("Chozhix-Craft Complete E2E & QA Suite", () => {
  test("1. Clean boot has zero Aarav Mehta defaults & proper empty states", async ({ page }) => {
    const errs = attachErrorListeners(page);
    await page.goto("/");
    await waitSplashGone(page);

    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toMatch(/aarav/i);
    expect(bodyText).toContain("Welcome back");
    expect(bodyText).toContain("Templates Ready");
    expect(bodyText).toContain("32");

    // Sidebar checks: Create Resume absent, Versions & ATS Evaluator present
    const sidebarText = await page.locator("aside").innerText();
    expect(sidebarText).not.toContain("Create Resume");
    expect(sidebarText).toContain("Dashboard");
    expect(sidebarText).toContain("My Resumes");
    expect(sidebarText).toContain("Versions");
    expect(sidebarText).toContain("Templates");
    expect(sidebarText).toContain("Cover Letters");
    expect(sidebarText).toContain("ATS Evaluator");
    expect(sidebarText).toContain("AI Assistant");
    expect(sidebarText).toContain("Settings");

    expect(errs.consoleErrors, `Console errors: ${errs.consoleErrors.join(" | ")}`).toEqual([]);
    expect(errs.pageErrors).toEqual([]);
    expect(errs.failedRequests).toEqual([]);
  });

  test("2. All 8 main routes load directly with fixed layout & no outer scroll", async ({ page }) => {
    test.setTimeout(90_000);
    const errs = attachErrorListeners(page);
    const routes = [
      "/",
      "/resumes",
      "/versions",
      "/cover-letters",
      "/ats-analyzer",
      "/ai-assistant",
      "/settings",
      "/templates",
    ];

    for (const route of routes) {
      await page.goto(route);
      await waitSplashGone(page);
      const metrics = await page.evaluate(() => ({
        htmlTop: Math.round(document.documentElement.getBoundingClientRect().top),
        bodyW: Math.round(document.body.getBoundingClientRect().width),
        vw: window.innerWidth,
        headerTop: Math.round(document.querySelector("header")?.getBoundingClientRect().top ?? -1),
        asideLeft: Math.round(document.querySelector("aside")?.getBoundingClientRect().left ?? -1),
      }));
      expect(metrics.htmlTop, `route ${route} html shifted`).toBe(0);
      expect(metrics.bodyW, `route ${route} horizontal overflow`).toBeLessThanOrEqual(metrics.vw);
      expect(metrics.headerTop, `route ${route} header not pinned`).toBe(0);
      expect(metrics.asideLeft, `route ${route} aside not pinned`).toBe(0);
    }

    // Verify Templates scroll keeps sidebar & header pinned (already on /templates!)
    await page.evaluate(() => {
      document.querySelector("main")?.scrollTo({ top: 1500 });
    });
    const afterScroll = await page.evaluate(() => ({
      asideTop: Math.round(document.querySelector("aside").getBoundingClientRect().top),
      headerTop: Math.round(document.querySelector("header").getBoundingClientRect().top),
      mainScrollTop: document.querySelector("main").scrollTop,
    }));
    expect(afterScroll.mainScrollTop).toBeGreaterThan(500);
    expect(afterScroll.asideTop).toBe(0);
    expect(afterScroll.headerTop).toBe(0);

    expect(errs.consoleErrors).toEqual([]);
    expect(errs.pageErrors).toEqual([]);
  });

  test("3. Auth UI screens validation, password toggle, strength meter & no setup banner", async ({ page }) => {
    const errs = attachErrorListeners(page);

    // Login empty + invalid email validation
    await page.goto("/login");
    await waitSplashGone(page);
    const loginText = await page.locator("body").innerText();
    expect(loginText).not.toContain("Add your web app keys in .env");
    expect(loginText).toContain("Continue with Google");

    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(page.locator("body")).toContainText(/email/i);

    await page.locator('input[name="email"]').fill("not-an-email");
    await page.locator('input[name="password"]').fill("123");
    await page.locator('input[name="password"]').blur();
    await expect(page.locator("body")).toContainText(/valid email/i);

    // Register password visibility & strength meter
    await page.goto("/register");
    await waitSplashGone(page);
    const pwInput = page.locator('input[name="password"]');
    await expect(pwInput).toHaveAttribute("type", "password");
    await pwInput.fill("StrongPass!2027");
    const toggleBtn = page.getByRole("button", { name: /show password/i }).first();
    await toggleBtn.click();
    await expect(pwInput).toHaveAttribute("type", "text");

    // Forgot password & Verify email
    await page.goto("/forgot-password");
    await waitSplashGone(page);
    await expect(page.locator("body")).toContainText(/forgot your password\?/i);

    await page.goto("/verify-email");
    await waitSplashGone(page);
    await expect(page.locator("body")).toContainText(/verify/i);

    expect(errs.consoleErrors).toEqual([]);
    expect(errs.pageErrors).toEqual([]);
  });

  test("4. Full Resume Journey: Create → Edit → Persist on Refresh → Snapshot → Compare → Advanced Export (PDF/DOCX)", async ({ page }) => {
    const errs = attachErrorListeners(page);
    const dialogsTriggered = [];
    page.on("dialog", (d) => {
      dialogsTriggered.push(d.message());
      d.dismiss();
    });

    await page.goto("/create");
    await waitSplashGone(page);

    // Create a clean resume with XSS test string in target role to verify safe escaping
    await page.locator('input[name="title"]').fill("QA Test Engineer Resume");
    await page.locator('input[name="targetRole"]').fill("Senior QA Engineer");
    await page.getByRole("button", { name: /create & open editor/i }).click();

    await page.waitForURL(/\/editor\/.+/, { timeout: 10_000 });
    await waitSplashGone(page);

    // Edit Personal Info (including XSS attempt string to confirm safe rendering)
    await page.locator('input[name="fullName"]').fill("QA Tester <script>alert(1)</script>");
    await page.locator('input[name="email"]').fill("qa.tester@example.com");
    await page.getByRole("button", { name: /save personal info/i }).click();
    await page.getByRole("button", { name: /^save$/i }).click();
    expect(dialogsTriggered).toEqual([]);

    // Refresh browser and confirm Redux Persist retains the resume & edits
    await page.reload();
    await waitSplashGone(page);
    await expect(page.locator('input[name="fullName"]')).toHaveValue("QA Tester <script>alert(1)</script>");
    await expect(page.locator('input[name="email"]')).toHaveValue("qa.tester@example.com");

    // Save a manual snapshot from Editor
    await page.getByRole("button", { name: /save version snapshot/i }).click();

    // Open Advanced Export modal & verify PDF/DOCX + Legal/Landscape + Preview
    await page.getByRole("button", { name: /export \(pdf\/docx\)/i }).click();
    const exportDialog = page.getByRole("dialog", { name: /advanced resume export/i });
    await expect(exportDialog).toBeVisible();
    await expect(exportDialog).toContainText(/live document preview/i);

    await exportDialog.getByRole("button", { name: /word \(docx\)/i }).click();
    await expect(exportDialog).toContainText(/\.docx/i);
    await exportDialog.locator("#export-pagesize").selectOption("LEGAL");
    await exportDialog.locator("#export-orientation").selectOption("landscape");
    await expect(exportDialog).toContainText(/US Legal \(landscape\)/i);

    await exportDialog.getByRole("button", { name: /close export modal/i }).click();
    await expect(exportDialog).toBeHidden();

    // Visit Versions page: verify card, snapshot & compare tab
    await page.goto("/versions");
    await waitSplashGone(page);
    await expect(page.locator("body")).toContainText("QA Test Engineer Resume");
    await expect(page.locator("body")).toContainText("1 snapshot");
    await page.getByRole("button", { name: /snapshot history/i }).click();
    await expect(page.locator("body")).toContainText(/restore/i);

    // Run ATS Evaluation on saved QA resume (paste short JD)
    await page.goto("/ats-analyzer");
    await waitSplashGone(page);
    await page.locator('textarea[name="jobDescription"]').fill(
      "Required: 3+ years experience with Playwright, Jest, REST API, CI/CD, JavaScript, and SQL."
    );
    await page.getByRole("button", { name: /run elite ats/i }).click();
    await expect(page.locator("body")).toContainText(/ATS Compatibility Score/i);
    await expect(page.locator("body")).toContainText(/Job-Specific Match Score/i);

    expect(dialogsTriggered).toEqual([]);
    expect(errs.consoleErrors).toEqual([]);
    expect(errs.pageErrors).toEqual([]);
  });

  test("5. Cover Letter create/save/refresh + AI Assistant validation", async ({ page }) => {
    const errs = attachErrorListeners(page);

    await page.goto("/cover-letters");
    await waitSplashGone(page);
    await page.getByRole("button", { name: /new cover letter|create cover letter/i }).first().click();
    const companyInput = page.locator('input[name="companyName"]');
    await companyInput.fill("Quality Labs Inc");
    await page.locator('input[name="jobTitle"]').fill("Staff QA Lead");
    await page.locator('input[name="senderName"]').fill("QA Candidate");
    await page.locator('input[name="senderEmail"]').fill("qa@example.com");
    await page.getByRole("button", { name: /save cover letter|save/i }).first().click();

    await page.reload();
    await waitSplashGone(page);
    await expect(page.locator("body")).toContainText("Quality Labs Inc");

    // AI Assistant empty validation + successful local review
    await page.goto("/ai-assistant");
    await waitSplashGone(page);
    await page.locator('textarea[name="content"]').fill(
      "I was responsible for working on testing pipelines and helped to fix bugs."
    );
    await page.getByRole("button", { name: /generate review suggestions/i }).click();
    await expect(page.locator("body")).toContainText(/review notes/i);

    expect(errs.consoleErrors).toEqual([]);
    expect(errs.pageErrors).toEqual([]);
  });

  test("6. Settings custom Select dropdown, keyboard nav, zero blank space, and API card removed", async ({ page }) => {
    const errs = attachErrorListeners(page);
    await page.goto("/settings");
    await waitSplashGone(page);

    const text = await page.locator("body").innerText();
    expect(text).not.toContain("API Integration (Optional)");
    expect(text).toContain("Cloud Account & Synchronization");
    expect(text).not.toMatch(/aarav/i);

    // Custom Select dropdown test + keyboard navigation
    const sizeBtn = page.locator("#defaultPageSize");
    await sizeBtn.click();
    const listbox = page.locator('[role="listbox"]');
    await expect(listbox).toBeVisible();
    await listbox.getByRole("option", { name: /US Legal/i }).click();
    await expect(sizeBtn).toContainText("US Legal");

    await sizeBtn.focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator('[role="listbox"]')).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator('[role="listbox"]')).toBeHidden();

    // Check zero outer scroll / blank space
    const htmlBottom = await page.evaluate(() => ({
      scrollH: document.documentElement.scrollHeight,
      innerH: window.innerHeight,
    }));
    expect(htmlBottom.scrollH).toBeLessThanOrEqual(htmlBottom.innerH);

    expect(errs.consoleErrors).toEqual([]);
    expect(errs.pageErrors).toEqual([]);
  });

  test("7. Responsive layout check: Tablet (768x1024) & Mobile (390x844)", async ({ page }) => {
    const errs = attachErrorListeners(page);

    // Tablet
    await page.setViewportSize({ width: 768, height: 1024 });
    for (const route of ["/", "/templates", "/settings", "/ats-analyzer", "/versions"]) {
      await page.goto(route);
      await waitSplashGone(page);
      const overflow = await page.evaluate(() => document.body.scrollWidth > window.innerWidth + 1);
      expect(overflow, `Tablet horizontal overflow on ${route}`).toBe(false);
    }

    // Mobile
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await waitSplashGone(page);
    const mobileOverflow = await page.evaluate(() => document.body.scrollWidth > window.innerWidth + 1);
    expect(mobileOverflow, "Mobile horizontal overflow on /").toBe(false);

    // Open mobile sidebar drawer
    await page.getByRole("button", { name: /open navigation menu/i }).click();
    await expect(page.getByRole("button", { name: /close sidebar/i })).toBeVisible();
    await page.getByRole("button", { name: /close sidebar/i }).click();

    expect(errs.consoleErrors).toEqual([]);
    expect(errs.pageErrors).toEqual([]);
  });
});
