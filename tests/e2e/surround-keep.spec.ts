/** L'habillage réfrigérateur gardé dans Mes meubles par son caisson : gardé entier, reposé, c'est de nouveau un habillage. */
import { expect, test, type Locator, type Page } from "@playwright/test";
import { newProject } from "./helpers";

const click = (page: Page, selector: string) => page.evaluate((s) => document.querySelector<HTMLElement>(s)?.click(), selector);
const unfold = async (scope: Locator, key: string) => {
  const head = scope.locator(`[data-fold="${key}"]`);
  if ((await head.getAttribute("aria-expanded")) !== "true") await head.click();
};

test("habillage réfrigérateur : gardé par son caisson, il est reposé entier, ses côtés avec lui", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  const api = await newProject(page, "zz-test-habillage-garde");
  await click(page, '[data-ribbon-tab="kitchen"]');
  await click(page, '[data-workshop="kitchen-plan"]');
  const tool = page.getByRole("dialog", { name: "Plan de cuisine" });
  await tool.getByRole("button", { name: "Droite (I)", exact: true }).click();
  await tool.getByRole("button", { name: "Créer le plan" }).click();
  await tool.locator('[data-open-run="A"]').click();
  await unfold(tool, "add");
  await tool.locator("[data-run-as-caissons]").check();
  await tool.getByRole("tab", { name: "Électro." }).click();
  await tool.locator('[data-add^="app-fridge-surround-"]').first().click();
  const held = tool.locator('[data-run-strip="A"] [data-held]');
  await expect(held).toHaveCount(1, { timeout: 60_000 });
  await page.waitForTimeout(2500);
  // Chosen on the strip, kept from « Meuble choisi » under a name.
  await held.click();
  await unfold(tool, "chosen");
  await tool.locator("[data-held-keep]").click();
  await page.locator("[data-caisson-name]").fill("Mon habillage");
  await page.locator("[data-caisson-name]").press("Enter");
  await expect(page.getByText(/« Mon habillage » gardé dans Mes caissons/).first()).toBeVisible();
  // Put again from « Mes meubles »: a second surround, its sides and its caisson with it.
  await unfold(tool, "add");
  await tool.getByRole("tab", { name: "Mes meubles" }).click();
  await tool.getByRole("button", { name: /^Ajouter Mon habillage de / }).click();
  await expect(held).toHaveCount(2, { timeout: 60_000 });
  await tool.locator("[data-run-close]").click();
  await expect(page.getByText("Mur A aménagé").first()).toBeVisible({ timeout: 60_000 });
  await page.keyboard.press("Control+s");
  await expect(page.locator('[data-ref="status-save"]')).toHaveText("Enregistré", { timeout: 30_000 });
  const names = await page.evaluate(async (url) => ((await (await fetch(url, { headers: { Accept: "application/json" } })).json()).document.features as { name: string }[]).map((f) => f.name), api);
  expect(names.filter((n) => n.startsWith("Côté gauche habillage"))).toHaveLength(2);
  expect(names.some((n) => /^Caisson — Mon habillage/.test(n))).toBe(true);
  expect(errors).toEqual([]);
});
