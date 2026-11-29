/** « Sans portes » du Plan de cuisine : les portes d'un caisson en Répartition disparaissent aussi de la 3D, et reviennent. */
import { expect, test, type Page } from "@playwright/test";
import { newProject } from "./helpers";

const click = (page: Page, selector: string) => page.evaluate((s) => document.querySelector<HTMLElement>(s)?.click(), selector);

test("« Sans portes » coché : la 3D sans les portes du caisson ; décoché : elles reviennent", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  await newProject(page, "zz-test-sans-portes-3d");
  await click(page, '[data-ribbon-tab="kitchen"]');
  await click(page, '[data-workshop="kitchen-plan"]');
  const tool = page.getByRole("dialog", { name: "Plan de cuisine" });
  await tool.getByRole("button", { name: "Droite (I)", exact: true }).click();
  await tool.getByRole("button", { name: "Créer le plan" }).click();
  await tool.locator('[data-open-run="A"]').click();
  const add = tool.locator('[data-fold="add"]');
  if ((await add.getAttribute("aria-expanded")) !== "true") await add.click();
  await tool.locator("[data-run-as-caissons]").check();
  await tool.locator('[data-add="base-bas-1-porte-600"]').click();
  await expect(tool.locator('[data-run-strip="A"] [data-held]')).toHaveCount(1, { timeout: 60_000 });
  await page.waitForTimeout(2500);
  const view = page.locator("canvas.cad-view");
  const before = await view.screenshot();
  const box = tool.locator("[data-strip-no-doors]");
  await box.check();
  await expect.poll(async () => (await view.screenshot()).equals(before), { timeout: 10_000 }).toBe(false);
  await box.uncheck();
  await expect.poll(async () => (await view.screenshot()).equals(before), { timeout: 10_000 }).toBe(true);
  expect(errors).toEqual([]);
});
