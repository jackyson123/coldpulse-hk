import { expect, test, type Page } from "@playwright/test";

function collectProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
  return problems;
}

async function openApp(page: Page) {
  const response = await page.goto("/", { waitUntil: "domcontentloaded" });
  expect(response?.status()).toBe(200);
  await expect(page.getByTestId("hero-temp")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(".stn").first()).toBeVisible();
}

test("renders live HKO data with no console errors and no horizontal overflow", async ({ page }) => {
  const problems = collectProblems(page);
  await openApp(page);

  const temp = Number(await page.getByTestId("hero-temp").innerText());
  expect(Number.isFinite(temp)).toBe(true);
  expect(temp).toBeGreaterThan(-5);
  expect(temp).toBeLessThan(45);

  await expect(page.getByTestId("countdown")).toBeVisible();
  const days = await page.getByTestId("countdown-days").innerText();
  expect(days).toMatch(/^\d{2}$|^--$/);

  expect(await page.locator(".stn").count()).toBeGreaterThanOrEqual(20);
  await expect(page.getByTestId("surge-curve")).toBeVisible();
  await expect(page.getByTestId("day-detail")).toBeVisible();
  await expect(page.getByTestId("chill-value")).toBeVisible();
  await expect(page.locator(".layer").first()).toBeVisible();
  await expect(page.getByTestId("extreme-alert")).toBeVisible();

  const metrics = await page.evaluate(() => ({
    docScroll: document.documentElement.scrollWidth,
    docClient: document.documentElement.clientWidth,
    bodyScroll: document.body.scrollWidth,
  }));
  expect(metrics.docScroll).toBeLessThanOrEqual(metrics.docClient + 1);
  expect(metrics.bodyScroll).toBeLessThanOrEqual(metrics.docClient + 1);

  await page.waitForTimeout(600);
  expect(problems).toEqual([]);
});

test("API route serves the Observatory payload with cache headers", async ({ page }) => {
  const response = await page.request.get("/api/coldpulse");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toContain("s-maxage=300");

  const snapshot = await response.json();
  expect(snapshot.days.length).toBeGreaterThanOrEqual(9);
  expect(snapshot.stations.length).toBeGreaterThanOrEqual(20);
  expect(snapshot.hkoStation.place).toBe("香港天文台");
  expect(typeof snapshot.situation).toBe("string");
  expect(["live", "cached"]).toContain(snapshot.source);
  expect(snapshot.coldFront).toBeTruthy();
  expect(snapshot.coldFront.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(snapshot.coldFront.severity).toBeGreaterThan(0);
  expect(snapshot.coldFront.troughMin).toBeLessThanOrEqual(20);
});

test("day cards drive the curve detail and district filters narrow the grid", async ({ page }) => {
  await openApp(page);
  const api = await (await page.request.get("/api/coldpulse")).json();
  const target = api.days[api.coldFront.index];

  await page.getByTestId(`day-${target.date}`).click();
  await expect(page.getByTestId("day-detail")).toContainText(target.weekday);
  await expect(page.getByTestId("day-detail")).toContainText(target.label);

  const all = await page.locator(".stn").count();

  await page.getByTestId("region-離島").click();
  await expect.poll(async () => page.locator(".stn").count()).toBeLessThan(all);
  const regions = await page.locator(".stn__dist").allInnerTexts();
  expect(regions.length).toBeGreaterThan(0);
  regions.forEach((text) => expect(text).toContain("離島"));

  await page.getByTestId("region-全部").click();
  await page.getByRole("button", { name: "最暖優先" }).click();
  const temps = await page.locator(".stn__temp").allInnerTexts();
  const numbers = temps.map((text) => Number(text.replace(/[^\d-]/g, "")));
  expect(numbers[0]).toBeGreaterThanOrEqual(numbers[numbers.length - 1]);
});

test("wind chill calculator reacts to temperature and wind", async ({ page }) => {
  await openApp(page);
  const initial = await page.getByTestId("chill-value").innerText();

  await page.getByTestId("chill-temp").fill("12");
  await page.getByTestId("chill-wind").fill("40");

  const cold = await page.getByTestId("chill-value").innerText();
  expect(cold).not.toBe(initial);
  const value = Number(cold.replace(/[^\d.-]/g, ""));
  expect(value).toBeLessThan(12);
  await expect(page.getByTestId("chill-delta")).toContainText("風寒");

  await page.getByTestId("chill-temp").fill("32");
  await page.getByTestId("chill-wind").fill("5");
  const hot = await page.getByTestId("chill-value").innerText();
  expect(Number(hot.replace(/[^\d.-]/g, ""))).toBeGreaterThan(32);
});

test("favourite district and elderly outfit mode persist in localStorage", async ({ page }) => {
  await openApp(page);

  // Star the first station card as 「我嘅地區」.
  const firstFav = page.locator('[data-testid^="fav-"]').first();
  const favTestId = await firstFav.getAttribute("data-testid");
  const place = favTestId!.replace("fav-", "");
  await firstFav.click();
  await expect(page.getByTestId("my-district")).toBeVisible();
  await expect(page.getByTestId("my-district")).toContainText(place);
  await expect(page.getByTestId("my-district-temp")).toBeVisible();
  await expect(firstFav).toHaveAttribute("aria-pressed", "true");

  // Switch the outfit guide to elderly mode; the adjustment must be labelled.
  await page.getByTestId("audience-elderly").click();
  await expect(page.getByTestId("audience-elderly")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("audience-note")).toContainText("長者模式");

  const stored = await page.evaluate(() => ({
    favourite: window.localStorage.getItem("coldpulse-hk:favourite-station"),
    audience: window.localStorage.getItem("coldpulse-hk:audience-mode"),
  }));
  expect(stored.favourite).toBe(place);
  expect(stored.audience).toBe("elderly");

  // Both survive a reload.
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("hero-temp")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("my-district")).toContainText(place);
  await expect(page.getByTestId("audience-elderly")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("audience-note")).toContainText("長者模式");

  // Clearing the star removes the pinned card and the stored value.
  await page.getByTestId("my-district-clear").click();
  await expect(page.getByTestId("my-district")).toHaveCount(0);
  expect(
    await page.evaluate(() => window.localStorage.getItem("coldpulse-hk:favourite-station")),
  ).toBeNull();
});

test("refresh button re-reads the API without breaking the page", async ({ page }) => {
  await openApp(page);
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/coldpulse")) requests.push(request.url());
  });
  await page.getByTestId("refresh").click();
  await expect.poll(() => requests.length, { timeout: 15_000 }).toBeGreaterThan(0);
  await expect(page.getByTestId("hero-temp")).toBeVisible();
  await expect(page.getByTestId("live-chip")).toContainText(/實時|快取/);
});
