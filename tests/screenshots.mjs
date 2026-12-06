// Full-page screenshots of every page at desktop and mobile widths.
// Usage: npm run screenshots  (writes to screenshots/)
import { chromium, devices } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { blockExternal, dismissCookieBanner } from "./fixtures.mjs";

const PORT = Number(process.env.PORT || 4318);
const BASE = `http://localhost:${PORT}`;
const PAGES = ["/", "/pricing/", "/founding/", "/iaat/", "/privacy/", "/terms/", "/cookie-policy/"];
const VIEWPORTS = { desktop: devices["Desktop Chrome"], mobile: devices["Pixel 7"] };

const server = spawn("python3", ["-m", "http.server", String(PORT)], { stdio: "ignore" });
try {
  for (let i = 0; i < 50; i++) {
    try { await fetch(BASE); break; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
  await mkdir("screenshots", { recursive: true });
  const browser = await chromium.launch();
  for (const [name, device] of Object.entries(VIEWPORTS)) {
    const context = await browser.newContext(device);
    await blockExternal(context);
    await dismissCookieBanner(context);
    const page = await context.newPage();
    for (const path of PAGES) {
      await page.goto(BASE + path, { waitUntil: "load" });
      const slug = path === "/" ? "home" : path.replaceAll("/", "");
      const file = `screenshots/${slug}-${name}.png`;
      await page.screenshot({ path: file, fullPage: true });
      console.log(file);
    }
    await context.close();
  }
  await browser.close();
} finally {
  server.kill();
}
