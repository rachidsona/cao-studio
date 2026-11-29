/** « Mes meubles » : un caisson modifié (côtés de 3 cm) gardé sous un nom tapé, puis posé : il revient tel qu'il était. */
import { expect, test, type Page } from "@playwright/test";
import { newProject } from "./helpers";

const SHOTS = process.env.SHOTS;
const click = (page: Page, selector: string) => page.evaluate((s) => document.querySelector<HTMLElement>(s)?.click(), selector);

test("Mes meubles : un caisson modifié gardé comme nouveau revient avec ses réglages", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  const api = await newProject(page, "zz-mes-meubles-etat");
  await click(page, '[data-action="cabinet"]');
  const tool = page.getByRole("dialog", { name: "Caisson" });
  await tool.getByRole("combobox", { name: "Modèle" }).selectOption("wall");
  await tool.getByRole("combobox", { name: "Portes" }).selectOption("none");
  const side = tool.getByRole("textbox", { name: "Ép. des côtés" });
  await side.fill("3");
  await side.press("Enter");
  await page.waitForTimeout(800);
  await tool.getByRole("button", { name: "Terminer", exact: true }).click();
  await expect(tool).toHaveCount(0);
  await page.locator('[data-head^="group:"]').filter({ hasText: "Caisson 1" }).first().click();

  await page.getByRole("tab", { name: "Cuisine", exact: true }).click();
  await click(page, '[data-workshop="kitchen-units"]');
  await page.getByRole("tablist", { name: "Familles de meubles" }).getByRole("tab").filter({ hasText: "Mes meubles" }).click();
  const mine = page.locator("[data-my-units]");
  await mine.getByLabel("Nom du meuble gardé").fill("Niche côtés épais");
  const keep = mine.locator("[data-own-from-selection]");
  await expect(keep).toHaveText("Garder « Niche côtés épais » comme nouveau");
  await keep.click();
  await expect(mine.locator("[data-own-unit]")).toHaveCount(1);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/mes-meubles-garde.png` });
  await mine.locator("[data-own-unit]").click();
  await page.waitForTimeout(1000);
  await page.keyboard.press("Control+s");
  await expect(page.locator('[data-ref="status-save"]')).toHaveText("Enregistré", { timeout: 30_000 });
  const project = await page.evaluate(async (url) => (await fetch(url, { headers: { Accept: "application/json" } })).json(), api);
  const cabinets = (project.document.features as { type: string; name: string; sideThickness?: number }[]).filter((f) => f.type === "cabinet");
  expect(cabinets.find((c) => c.name.startsWith("Niche côtés épais"))).toMatchObject({ sideThickness: 30 });
  expect(errors).toEqual([]);
});
