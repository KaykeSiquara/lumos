import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The first screen comes in with GSAP; wait until it has fully arrived.
const entered = (page: Page) =>
  page.waitForFunction(() => [...document.querySelectorAll("[data-enter]")].every((el) => getComputedStyle(el).opacity === "1"));

for (const lang of ["pt", "en"] as const) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`landing has no axe violations, /${lang}, ${colorScheme} theme`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(`/${lang}`);
      await entered(page);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}

test("explains in three steps, then leads to the demo", async ({ page }) => {
  await page.goto("/pt");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Assistente visual para pessoas cegas ou com baixa visão");
  const how = page.getByRole("region", { name: "Como funciona, em três passos" });
  await expect(how.getByRole("heading", { level: 3 })).toHaveCount(3);
  const close = page.getByRole("region", { name: "Teste com quatro fotos de exemplo" });
  await close.getByRole("link", { name: "Testar a demo" }).click();
  await expect(page).toHaveURL(/\/pt\/demo$/);
  await expect(page.getByRole("button", { name: "Caixa de remédio" })).toBeVisible();
});

test("shows every step and its picture when motion is reduced", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const how = page.getByRole("region", { name: "How it works, in three steps" });
  for (const panel of await how.locator("[data-step-panel]").all()) await expect(panel).toBeVisible();
});
