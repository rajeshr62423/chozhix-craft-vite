import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:5173/tests/audit.html";
const PHASE = process.argv[2] || "baseline";
const OUT_DIR = path.resolve("tests/artifacts", PHASE);
const PDF_DIR = path.join(OUT_DIR, "pdfs");
const SHOT_DIR = path.join(OUT_DIR, "screenshots");

fs.mkdirSync(PDF_DIR, { recursive: true });
fs.mkdirSync(SHOT_DIR, { recursive: true });

const EXISTING_TEMPLATES = [
  "ats-professional",
  "minimal-clean",
  "modern-two-column",
  "executive",
  "developer-portfolio",
  "corporate-professional",
];

const NEW_TEMPLATES = [
  "simple-ats",
  "elegant-minimal",
  "timeline-modern",
  "modern-sidebar-dark",
  "professional-grid",
  "senior-leadership",
  "strategy-consultant",
  "software-engineer",
  "data-scientist",
  "cloud-devops",
  "graduate-starter",
  "campus-placement",
  "editorial-creative",
  "uiux-designer",
  "academic-cv",
  "finance-banking",
];

const WAVE2_TEMPLATES = [
  "classic-corporate",
  "modern-minimal",
  "director-profile",
  "fullstack-developer",
  "cybersecurity-pro",
  "internship-resume",
  "graphic-designer",
  "research-scientist",
  "project-manager",
  "healthcare-clinical",
];

const TEMPLATES = PHASE === "wave2" ? WAVE2_TEMPLATES : PHASE === "expanded" ? NEW_TEMPLATES : EXISTING_TEMPLATES;
const SCENARIOS = PHASE === "wave2" || PHASE === "expanded" ? ["A", "B", "E"] : ["A", "B", "C", "D", "E"];

// Additional page size / compact checks
const EXTRA_CHECKS =
  PHASE === "wave2"
    ? [
        { tpl: "classic-corporate", scenario: "B", pageSize: "LETTER", compact: false },
        { tpl: "director-profile", scenario: "C", pageSize: "A4", compact: false },
        { tpl: "cybersecurity-pro", scenario: "D", pageSize: "A4", compact: false },
      ]
    : PHASE === "expanded"
    ? [
        { tpl: "simple-ats", scenario: "B", pageSize: "LETTER", compact: false },
        { tpl: "modern-sidebar-dark", scenario: "B", pageSize: "LETTER", compact: false },
        { tpl: "academic-cv", scenario: "C", pageSize: "A4", compact: false },
        { tpl: "data-scientist", scenario: "D", pageSize: "A4", compact: false },
      ]
    : TEMPLATES.map((tpl) => ({ tpl, scenario: "B", pageSize: "LETTER", compact: false }));

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForDebugger(port, retries = 40) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return await res.json();
    } catch {
      // retry
    }
    await sleep(250);
  }
  throw new Error("Chrome debugging port did not become ready");
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.consoleErrors = [];
    this.exceptions = [];
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve);
      this.ws.addEventListener("error", reject);
    });
    this.ws.addEventListener("message", (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
        this.consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
      } else if (msg.method === "Runtime.exceptionThrown") {
        this.exceptions.push(msg.params.exceptionDetails?.text || "Unknown exception");
      }
    });
  }

  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.ws.close();
  }
}

async function inspectPageDOM(cdp) {
  const expr = `(() => {
    const sheets = Array.from(document.querySelectorAll('.resume-sheet'));
    const sheetReports = sheets.map((sheet, idx) => {
      const sRect = sheet.getBoundingClientRect();
      const sStyle = window.getComputedStyle(sheet);
      const padTop = parseFloat(sStyle.paddingTop) || 0;
      const padBottom = parseFloat(sStyle.paddingBottom) || 0;
      const padLeft = parseFloat(sStyle.paddingLeft) || 0;
      const padRight = parseFloat(sStyle.paddingRight) || 0;
      const innerTop = sRect.top + padTop;
      const innerBottom = sRect.bottom - padBottom;
      const innerLeft = sRect.left + padLeft;
      const innerRight = sRect.right - padRight;
      const availHeight = innerBottom - innerTop;

      const textOverflows = [];
      let maxContentBottom = innerTop;
      let minContentTop = innerBottom;
      const allEls = Array.from(sheet.querySelectorAll('*'));
      for (const el of allEls) {
        const tag = el.tagName.toLowerCase();
        if (['style', 'script'].includes(tag)) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const txt = (el.textContent || '').trim();
        if (txt.length > 0 && el.children.length === 0) {
          if (r.bottom > maxContentBottom) maxContentBottom = r.bottom;
          if (r.top < minContentTop) minContentTop = r.top;
          if (r.right > innerRight + 2) {
            textOverflows.push({ type: 'right', text: txt.slice(0, 60), overPx: Math.round((r.right - innerRight) * 10) / 10, tag });
          }
          if (r.bottom > innerBottom + 2) {
            textOverflows.push({ type: 'bottom', text: txt.slice(0, 60), overPx: Math.round((r.bottom - innerBottom) * 10) / 10, tag });
          }
          if (r.left < innerLeft - 2) {
            textOverflows.push({ type: 'left', text: txt.slice(0, 60), overPx: Math.round((innerLeft - r.left) * 10) / 10, tag });
          }
        }
      }

      // Check phantom empty sidebar box (bordered/tinted empty container on page 2+)
      let emptySidebarBox = false;
      const flexKids = Array.from(sheet.querySelectorAll('div')).filter((d) => {
        const st = window.getComputedStyle(d);
        return parseFloat(st.borderTopWidth) > 0 && st.backgroundColor && st.backgroundColor !== 'rgba(0, 0, 0, 0)' && d.getBoundingClientRect().width > 100;
      });
      for (const box of flexKids) {
        const txt = (box.textContent || '').trim();
        if (txt.length === 0) {
          emptySidebarBox = true;
        }
      }

      // Check scrollWidth / scrollHeight clipping
      const scrollOverflowX = sheet.scrollWidth - sheet.clientWidth;
      const scrollOverflowY = sheet.scrollHeight - sheet.clientHeight;

      const headings = Array.from(sheet.querySelectorAll('h2')).map((h) => ({
        text: h.textContent.trim(),
        topOffset: Math.round(h.getBoundingClientRect().top - innerTop),
        bottomFromSheetBottom: Math.round(innerBottom - h.getBoundingClientRect().bottom),
      }));

      // Top offset of first real content element relative to innerTop
      const firstTopOffset = minContentTop < innerBottom ? Math.round(minContentTop - innerTop) : 0;
      const usedHeight = Math.max(0, maxContentBottom - innerTop);
      const fillRatio = availHeight > 0 ? Math.round((usedHeight / availHeight) * 100) : 0;

      // Check extracted raw text order (for ATS check)
      const h1 = sheet.querySelector('h1');
      return {
        pageIndex: idx + 1,
        sheetWidthPx: Math.round(sRect.width * 10) / 10,
        sheetHeightPx: Math.round(sRect.height * 10) / 10,
        scrollOverflowX,
        scrollOverflowY,
        firstTopOffset,
        fillRatio,
        emptySidebarBox,
        rightOverflows: textOverflows.filter((o) => o.type === 'right'),
        bottomOverflows: textOverflows.filter((o) => o.type === 'bottom'),
        leftOverflows: textOverflows.filter((o) => o.type === 'left'),
        headings,
        orphanedHeadings: headings.filter((h) => h.bottomFromSheetBottom < 36),
        h1Text: h1 ? h1.textContent.trim() : null,
      };
    });

    const fullText = sheets.map((s) => s.innerText).join('\\n---PAGE---\\n');
    return {
      pagination: window.__QA_PAGINATION,
      sheetCount: sheets.length,
      sheetReports,
      extractedSnippet: fullText.slice(0, 600),
      fullTextLen: fullText.length,
      hasDoubleSlashPrefix: /(^|\\n)\\s*\\/\\//.test(fullText),
    };
  })()`;

  const res = await cdp.send("Runtime.evaluate", { expression: expr, returnByValue: true });
  return res.result?.value;
}

async function main() {
  const port = 9333;
  const userDataDir = path.join(os.tmpdir(), "resucraft-qa-chrome");
  fs.mkdirSync(userDataDir, { recursive: true });

  const chrome = spawn(
    CHROME_PATH,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      "--window-size=1280,1400",
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  try {
    await waitForDebugger(port);
    const targetRes = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" });
    const target = await targetRes.json();
    const cdp = new CDPClient(target.webSocketDebuggerUrl);
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1000,
      height: 1400,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const runs = [];
    for (const tpl of TEMPLATES) {
      for (const scenario of SCENARIOS) {
        runs.push({ tpl, scenario, pageSize: "A4", compact: false });
      }
    }
    for (const extra of EXTRA_CHECKS) {
      runs.push(extra);
    }

    const report = [];
    for (const run of runs) {
      cdp.consoleErrors = [];
      cdp.exceptions = [];
      const url = `${BASE_URL}?tpl=${run.tpl}&scenario=${run.scenario}&pageSize=${run.pageSize}&compact=${run.compact ? 1 : 0}`;
      await cdp.send("Page.navigate", { url });

      // Wait for QA_READY
      let ready = false;
      for (let t = 0; t < 40; t++) {
        await sleep(150);
        const r = await cdp.send("Runtime.evaluate", {
          expression: "Boolean(window.__QA_READY)",
          returnByValue: true,
        });
        if (r.result?.value) {
          ready = true;
          break;
        }
      }
      // Extra settle for web fonts + rAF
      await sleep(300);

      const domAudit = await inspectPageDOM(cdp);
      const tag = `${run.tpl}__${run.scenario}__${run.pageSize}`;

      // Export real PDF via Chrome vector print engine
      const pdfRes = await cdp.send("Page.printToPDF", {
        preferCSSPageSize: true,
        printBackground: true,
        marginTop: 0,
        marginBottom: 0,
        marginLeft: 0,
        marginRight: 0,
      });
      const pdfPath = path.join(PDF_DIR, `${tag}.pdf`);
      fs.writeFileSync(pdfPath, Buffer.from(pdfRes.data, "base64"));

      // Save screenshots for representative visual audits
      let screenshotPath = null;
      if (run.pageSize === "A4" && (["expanded", "wave2"].includes(PHASE) ? run.scenario === "B" : ["A", "B", "E"].includes(run.scenario))) {
        const shot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
        screenshotPath = path.join(SHOT_DIR, `${tag}.png`);
        fs.writeFileSync(screenshotPath, Buffer.from(shot.data, "base64"));
      }

      report.push({
        tag,
        ...run,
        ready,
        consoleErrors: [...cdp.consoleErrors],
        exceptions: [...cdp.exceptions],
        domAudit,
        pdfPath,
        pdfSizeBytes: fs.statSync(pdfPath).size,
        screenshotPath,
      });

      const issuesCount = (domAudit?.sheetReports || []).reduce(
        (acc, s) =>
          acc +
          s.rightOverflows.length +
          s.bottomOverflows.length +
          s.leftOverflows.length +
          (s.emptySidebarBox ? 1 : 0) +
          (s.scrollOverflowX > 1 ? 1 : 0) +
          (s.scrollOverflowY > 1 ? 1 : 0),
        0
      );
      console.log(
        `[${PHASE}] ${tag.padEnd(42)} sheets=${domAudit?.sheetCount ?? "?"} issues=${issuesCount} errors=${cdp.consoleErrors.length + cdp.exceptions.length}`
      );
    }

    const reportPath = path.join(OUT_DIR, "dom-audit.json");
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`\nSaved DOM audit report to ${reportPath}`);
    cdp.close();
  } finally {
    chrome.kill("SIGKILL");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
