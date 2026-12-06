import { test as base, expect } from "@playwright/test";

// Block requests that leave localhost so tests never send analytics hits
// or submit the founding form to the live endpoint.
export async function blockExternal(target) {
  await target.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.abort());
}

// Record a "necessary only" cookie choice so the consent banner and its
// overlay stay out of the way. Set `cookieChoiceMade: false` to test the banner.
export async function dismissCookieBanner(target) {
  await target.addInitScript(() => {
    localStorage.setItem("silktideCookieBanner_InitialChoice", "1");
    localStorage.setItem("silktideCookieChoice_necessary", "true");
    localStorage.setItem("silktideCookieChoice_analytics", "false");
  });
}

export const test = base.extend({
  cookieChoiceMade: [true, { option: true }],
  page: async ({ page, cookieChoiceMade }, use) => {
    await blockExternal(page);
    if (cookieChoiceMade) await dismissCookieBanner(page);
    await use(page);
  },
});

export { expect };
