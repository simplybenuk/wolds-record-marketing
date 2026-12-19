import { test, expect } from "./fixtures.mjs";

test.use({ cookieChoiceMade: false });

const GOOGLE = /https:\/\/www\.googletagmanager\.com\/gtag\/js/;
const POSTHOG = /https:\/\/eu-assets\.i\.posthog\.com\/static\/array\.js/;

// Use the actual banner and intercept vendor scripts. No hits go to either vendor.
async function analyticsStubs(page, waitForPostHog = Promise.resolve()) {
  const requested = [];
  await page.route(GOOGLE, (route) => {
    requested.push("google");
    return route.fulfill({ contentType: "application/javascript", body: "/* Google SDK intercepted */" });
  });
  await page.route(POSTHOG, async (route) => {
    requested.push("posthog");
    await waitForPostHog;
    return route.fulfill({
      contentType: "application/javascript",
      body: `
        var config = window.posthog._i[0][1];
        var denied = config.opt_out_capturing_by_default;
        window.posthogTest = { config, events: [], get denied() { return denied; } };
        config.loaded({
          has_opted_out_capturing: () => denied,
          opt_in_capturing: (options) => {
            denied = false;
            if (options?.captureEventName !== false) window.posthogTest.events.push('$opt_in');
          },
          opt_out_capturing: () => { denied = true; },
          capture: (event) => { if (!denied) window.posthogTest.events.push(event); }
        });
      `,
    });
  });
  return requested;
}

async function expectNoSdk(page, requested) {
  await page.evaluate(() => window.woldsAnalytics.capture("not_allowed"));
  await expect(page.locator("script[src*='googletagmanager'], script[src*='eu-assets.i.posthog.com']")).toHaveCount(0);
  expect(requested).toEqual([]);
  expect(await page.evaluate(() => [typeof window.gtag, typeof window.posthog])).toEqual(["undefined", "undefined"]);
}

for (const path of ["/", "/pricing/", "/founding/", "/iaat/"]) {
  test(`${path} blocks both analytics SDKs before consent and after Reject`, async ({ page }) => {
    const requested = await analyticsStubs(page);
    await page.goto(path);
    await expect(page.locator(".reject-all")).toBeVisible();
    await expectNoSdk(page, requested);
    await page.locator(".reject-all").click();
    await expectNoSdk(page, requested);
    await page.reload();
    await expect(page.locator(".reject-all")).toBeHidden();
    await expectNoSdk(page, requested);
  });
}

test("Accept allows explicit IAAT events; withdrawal blocks new events and survives reload", async ({ page }) => {
  const requested = await analyticsStubs(page);
  await page.goto("/iaat/");
  await page.locator(".accept-all").click();
  await expect.poll(() => page.evaluate(() => window.posthogTest?.events)).toEqual(["$pageview"]);
  await expect.poll(() => requested.slice().sort()).toEqual(["google", "posthog"]);
  expect(await page.evaluate(() => window.posthogTest.config)).toMatchObject({
    opt_out_capturing_by_default: true,
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    capture_dead_clicks: false,
    disable_session_recording: true,
    enable_heatmaps: false,
  });
  await page.evaluate(() => {
    const cta = document.querySelector("[onclick*=iaat_cta_free]");
    // Exercise the real CTA click handler without navigating to production.
    cta.addEventListener("click", (event) => event.preventDefault(), { once: true });
    cta.click();
  });
  expect(await page.evaluate(() => window.posthogTest.events)).toEqual(["$pageview", "iaat_cta_free"]);
  expect(await page.evaluate(() => window.dataLayer.filter((event) => event[0] === "event").map((event) => event[1]))).toEqual(["iaat_cta_free"]);
  await page.locator("#silktide-cookie-icon").click();
  await page.locator(".preferences-reject-all").click();
  const state = await page.evaluate(() => {
    window.woldsAnalytics.capture("not_allowed");
    return {
      denied: window.posthogTest.denied,
      posthog: window.posthogTest.events,
      google: window.dataLayer.filter((event) => event[0] === "event").map((event) => event[1]),
      gaDisabled: window["ga-disable-G-N82QYB8HRH"],
    };
  });
  expect(state).toEqual({
    denied: true, posthog: ["$pageview", "iaat_cta_free"], google: ["iaat_cta_free"], gaDisabled: true,
  });
  requested.length = 0;
  await page.reload();
  await expectNoSdk(page, requested);
});

test("withdrawal while the PostHog SDK is loading still blocks events", async ({ page }) => {
  let finish;
  const delayedSdk = new Promise((resolve) => { finish = resolve; });
  const requested = await analyticsStubs(page, delayedSdk);
  await page.goto("/");
  try {
    await page.locator(".accept-all").click();
    await expect.poll(() => requested.includes("posthog")).toBe(true);
    await page.locator("#silktide-cookie-icon").click();
    await page.locator(".preferences-reject-all").click();
  } finally {
    finish();
  }
  await expect.poll(() => page.evaluate(() => window.posthogTest?.denied)).toBe(true);
  await page.evaluate(() => window.woldsAnalytics.capture("not_allowed"));
  expect(await page.evaluate(() => window.posthogTest.events)).toEqual([]);
});
