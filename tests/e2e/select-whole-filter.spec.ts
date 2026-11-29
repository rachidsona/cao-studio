/** Le filtre « Meuble entier » : un simple clic sur une pièce d'un caisson en Répartition le sélectionne en entier. */
import { expect, test, type Page } from "@playwright/test";
import { newProject } from "./helpers";

const click = (page: Page, selector: string) => page.evaluate((s) => document.querySelector<HTMLElement>(s)?.click(), selector);

test("« Meuble entier » : un clic sur une pièce prend tout le caisson ; « Corps » : pas le caisson entier", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  await newProject(page, "zz-test-meuble-entier");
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
  await tool.locator("[data-run-close]").click();
  // The caisson framed in the view, from its folder in the navigator, then nothing chosen.
  await page.locator('[data-head^="group:"]').filter({ hasText: /Bas 1 porte 600/ }).first().click();
  await page.keyboard.press("f");
  await page.keyboard.press("Escape");
  const status = page.locator('[data-ref="status-selection"]');
  const view = (await page.locator("canvas.cad-view").boundingBox())!;
  const count = async () => Number(/(\d+) corps/.exec((await status.textContent()) ?? "")?.[1] ?? 0);
  // « Meuble entier »: a point of the view where a click takes a whole unit (not a wall of the room: one body).
  await click(page, '[data-select-filter="whole"]');
  let at: [number, number] | null = null;
  for (let y = 0.25; y <= 0.75 && !at; y += 0.05) for (let x = 0.25; x <= 0.75 && !at; x += 0.05) {
    await page.mouse.click(view.x + view.width * x, view.y + view.height * y);
    if ((await count()) > 3) at = [view.x + view.width * x, view.y + view.height * y];
  }
  expect(at).not.toBeNull();
  // « Corps » at the same point: not the whole unit (the piece, or the Répartition's sketch).
  await click(page, '[data-select-filter="body"]');
  await page.waitForTimeout(600);
  await page.mouse.click(...at!);
  await page.waitForTimeout(300);
  expect(await count()).toBeLessThanOrEqual(1);
  await click(page, '[data-select-filter="whole"]');
  await expect(page.locator('[data-select-filter="whole"]')).toHaveAttribute("aria-pressed", "true");
  // Clicked again: off, back to « Auto ».
  await click(page, '[data-select-filter="whole"]');
  await expect(page.locator('[data-select-filter="whole"]')).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator('[data-select-filter="auto"]')).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});
