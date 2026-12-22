import { test, expect } from "./fixtures.mjs";

const PAGES = [
  "/",
  "/pricing/",
  "/iaat/",
  "/privacy/",
  "/terms/",
  "/cookie-policy/",
];

for (const path of PAGES) {
  test.describe(path, () => {
    test("loads without errors or broken local assets", async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const broken = [];
      page.on("response", (r) => {
        if (r.url().startsWith("http://localhost") && r.status() >= 400) {
          broken.push(`${r.status()} ${r.url()}`);
        }
      });

      const res = await page.goto(path, { waitUntil: "load" });
      expect(res.status()).toBe(200);
      await expect(page.locator("main h1")).toBeVisible();
      expect(broken, "broken local requests").toEqual([]);
      expect(errors, "uncaught page errors").toEqual([]);
    });

    test("has no horizontal scroll", async ({ page }) => {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test("internal links resolve", async ({ page, request }) => {
      await page.goto(path);
      const hrefs = await page.$$eval("a[href^='/']", (as) =>
        [...new Set(as.map((a) => a.getAttribute("href").split("#")[0]))],
      );
      for (const href of hrefs) {
        const r = await request.get(href);
        expect(r.status(), href).toBe(200);
      }
    });
  });
}

test("retired /founding/ link goes to the homepage and keeps its query", async ({ page }) => {
  await page.goto("/founding/?utm_source=test");
  await expect(page).toHaveURL(/^http:\/\/localhost:\d+\/\?utm_source=test$/);
  await expect(page.locator("#hero-title")).toBeVisible();
});

test("homepage FAQ items open", async ({ page }) => {
  await page.goto("/");
  const items = page.locator("#faq details");
  const count = await items.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const item = items.nth(i);
    await item.locator("summary").click();
    await expect(item).toHaveAttribute("open", "");
    await expect(item.locator("p").first()).toBeVisible();
  }
});

test.describe("first visit", () => {
  test.use({ cookieChoiceMade: false });

  test("shows the cookie banner until a choice is made", async ({ page }) => {
    await page.goto("/");
    const reject = page.getByRole("button", { name: "Reject" });
    await expect(reject).toBeVisible();
    await reject.click();
    await expect(reject).toBeHidden();
    await page.reload();
    await expect(page.getByRole("button", { name: "Reject" })).toBeHidden();
  });
});
