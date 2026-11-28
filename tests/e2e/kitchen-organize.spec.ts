/** Organiser la cuisine : verrouiller un meuble (cadenas, largeur refusée), le navigateur par mur, la barre de la plinthe. */
import { expect, test, type Page } from "@playwright/test";
import { newProject } from "./helpers";

const click = (page: Page, selector: string) => page.evaluate((s) => document.querySelector<HTMLElement>(s)?.click(), selector);

test("verrou sur la bande, navigateur par mur, barre de la plinthe", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  await newProject(page, "zz-test-organiser");
  await click(page, '[data-ribbon-tab="kitchen"]');
  await click(page, '[data-workshop="kitchen-plan"]');
  const tool = page.getByRole("dialog", { name: "Plan de cuisine" });
  await tool.getByRole("button", { name: "Droite (I)", exact: true }).click();
  await tool.getByRole("button", { name: "Créer le plan" }).click();
  await tool.locator('[data-open-run="A"]').click();
  const add = tool.locator('[data-fold="add"]');
  if ((await add.getAttribute("aria-expanded")) !== "true") await add.click();
  await tool.locator('[data-add="base-bas-1-porte-600"]').click();
  await tool.locator('[data-add="base-bas-1-porte-600"]').click();
  const strip = tool.locator('[data-run-strip="A"]');
  const units = strip.locator("[data-item]");
  await expect(units).toHaveCount(2);
  await page.waitForTimeout(1500);

  // Locked by the right click on the strip: a padlock on it.
  await units.first().click({ button: "right" });
  await page.getByRole("menuitem", { name: /Verrouiller/ }).click();
  await expect(strip.locator("[data-item][data-locked]")).toHaveCount(1);
  // Stored (half a second later), then its width typed: refused, named.
  await page.waitForTimeout(2500);
  await units.first().locator("[data-edit-item]").click();
  const field = page.locator("[data-strip-width]");
  const unit = (await field.getAttribute("aria-label"))?.match(/\((\w+)\)/)?.[1] ?? "cm";
  await field.fill(unit === "mm" ? "450" : unit === "m" ? "0,45" : "45");
  await field.press("Enter");
  await expect(page.getByText(/est verrouillé/).first()).toBeVisible();
  await page.keyboard.press("Escape");
  // Unlocked: no padlock.
  await units.first().click({ button: "right" });
  await page.getByRole("menuitem", { name: /Déverrouiller/ }).click();
  await expect(strip.locator("[data-item][data-locked]")).toHaveCount(0);

  // The navigator: the pieces of the kitchen in a folder « Cuisine — Mur A ».
  await expect(page.locator('[data-group^="wall:"]').first()).toContainText("Cuisine — Mur A");

  // A plinth chosen alone in the 3D: its bar, its setback typed, read again once chosen again.
  const plinth = page.getByRole("treeitem", { name: "Plinthe A" }).getByRole("button", { name: "Plinthe A", exact: true });
  await plinth.scrollIntoViewIfNeeded();
  await plinth.click();
  const bar = page.locator("[data-trim-bar]");
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("Plinthe A");
  const back = bar.locator("[data-trim-back]");
  const value = (await back.getAttribute("aria-label"))?.match(/\((\w+)\)/)?.[1] === "mm" ? "40" : "4";
  await back.fill(value);
  await back.press("Enter");
  await page.waitForTimeout(1500);
  await page.keyboard.press("Escape");
  await plinth.click();
  await expect(page.locator("[data-trim-bar] [data-trim-back]")).toHaveValue(value);
  expect(errors).toEqual([]);
});

test("caissons en Répartition : verrouillés par le clic droit sur la bande, leur largeur refusée, un cadenas", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  await newProject(page, "zz-test-organiser-caissons");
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
  await tool.locator('[data-add="base-bas-1-porte-600"]').click();
  const strip = tool.locator('[data-run-strip="A"]');
  const held = strip.locator("[data-held]");
  await expect(held).toHaveCount(2, { timeout: 60_000 });
  await page.waitForTimeout(1500);
  await held.first().click({ button: "right" });
  await page.getByRole("menuitem", { name: /Verrouiller/ }).click();
  await expect(strip.locator("[data-held][data-locked]")).toHaveCount(1);
  await page.waitForTimeout(2500);
  await held.first().locator("[data-edit-item]").click();
  const field = page.locator("[data-strip-width]");
  const unit = (await field.getAttribute("aria-label"))?.match(/\((\w+)\)/)?.[1] ?? "cm";
  await field.fill(unit === "mm" ? "450" : unit === "m" ? "0,45" : "45");
  await field.press("Enter");
  await expect(page.getByText(/est verrouillé/).first()).toBeVisible();
  await expect(strip.locator("[data-held][data-locked]")).toHaveCount(1);
  expect(errors).toEqual([]);
});
